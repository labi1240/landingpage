#!/usr/bin/env tsx

import { createClient } from "@supabase/supabase-js"
import * as fs from "fs"
import * as path from "path"
import * as dotenv from "dotenv"

// Load environment variables
dotenv.config()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing required environment variables:")
  console.error("- NEXT_PUBLIC_SUPABASE_URL:", !!supabaseUrl ? "✓" : "✗")
  console.error("- SUPABASE_SERVICE_ROLE_KEY:", !!supabaseServiceKey ? "✓" : "✗")
  console.error("\nPlease add the missing variables to your .env file")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function setupDatabase() {
  console.log("🚀 Setting up database...")

  try {
    // Read the SQL file
    const sqlPath = path.join(__dirname, "create-tables.sql")
    const sql = fs.readFileSync(sqlPath, "utf8")

    // Split SQL by semicolon and execute each statement
    const statements = sql
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.startsWith("--"))

    console.log(`📝 Executing ${statements.length} SQL statements...`)

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i]
      if (statement.trim()) {
        console.log(`   ${i + 1}/${statements.length}: ${statement.substring(0, 50)}...`)
        
        const { error } = await supabase.rpc("exec_sql", { sql_query: statement + ";" })
        
        if (error) {
          console.error(`   ❌ Error in statement ${i + 1}:`, error.message)
          // Continue with next statement instead of failing
        } else {
          console.log(`   ✅ Statement ${i + 1} completed`)
        }
      }
    }

    // Verify tables were created
    console.log("\n🔍 Verifying table creation...")
    
    const { data: tables, error: tableError } = await supabase
      .from("information_schema.tables")
      .select("table_name")
      .eq("table_schema", "public")
      .in("table_name", ["landing_page_content", "landing_page_templates"])

    if (tableError) {
      console.error("❌ Error checking tables:", tableError.message)
    } else {
      console.log("✅ Tables found:", tables?.map(t => t.table_name) || [])
    }

    // Test inserting default content
    console.log("\n🧪 Testing content insertion...")
    
    const { data: defaultContentModule } = await import("../lib/default-content")
    const defaultContent = defaultContentModule.defaultContent

    const { data, error } = await supabase
      .from("landing_page_content")
      .insert({
        content: defaultContent,
        is_active: true,
        user_id: "00000000-0000-0000-0000-000000000000", // System user
      })
      .select()

    if (error) {
      console.error("❌ Error inserting default content:", error.message)
    } else {
      console.log("✅ Default content inserted successfully")
    }

    console.log("\n🎉 Database setup completed!")
    
  } catch (error) {
    console.error("❌ Setup failed:", error)
    process.exit(1)
  }
}

// Alternative method: Use direct SQL execution if RPC doesn't work
async function setupDatabaseDirect() {
  console.log("🚀 Setting up database with direct SQL...")

  try {
    // Create tables directly
    const createContentTable = `
      CREATE TABLE IF NOT EXISTS landing_page_content (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        content JSONB NOT NULL,
        is_active BOOLEAN DEFAULT false,
        user_id UUID DEFAULT '00000000-0000-0000-0000-000000000000',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `

    const createTemplatesTable = `
      CREATE TABLE IF NOT EXISTS landing_page_templates (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        content JSONB NOT NULL,
        is_public BOOLEAN DEFAULT false,
        user_id UUID DEFAULT '00000000-0000-0000-0000-000000000000',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `

    console.log("📝 Creating landing_page_content table...")
    const { error: contentError } = await supabase.rpc("exec_sql", { 
      sql_query: createContentTable 
    })

    if (contentError) {
      console.error("❌ Error creating content table:", contentError.message)
    } else {
      console.log("✅ Content table created")
    }

    console.log("📝 Creating landing_page_templates table...")
    const { error: templatesError } = await supabase.rpc("exec_sql", { 
      sql_query: createTemplatesTable 
    })

    if (templatesError) {
      console.error("❌ Error creating templates table:", templatesError.message)
    } else {
      console.log("✅ Templates table created")
    }

    console.log("\n🎉 Basic database setup completed!")
    
  } catch (error) {
    console.error("❌ Direct setup failed:", error)
    process.exit(1)
  }
}

// Run the setup
if (require.main === module) {
  setupDatabase().catch((error) => {
    console.error("Setup failed:", error)
    console.log("\nTrying direct method...")
    setupDatabaseDirect()
  })
}