import { NextResponse } from "next/server"
import { supabaseServer } from "@/lib/supabase/server"
import { defaultContent } from "@/lib/default-content"

// Revalidate every 60 seconds
export const revalidate = 60

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

// Disable realtime for the API route
const disableRealtime = true

export async function GET() {
  console.log("=== API Route: Content Request Started ===")
  console.log("Environment:", process.env.NODE_ENV)
  
  // Handle CORS preflight
  if (process.env.NODE_ENV === 'production') {
    return new NextResponse(null, {
      status: 204,
      headers: {
        ...corsHeaders,
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    })
  }
  
  try {
    // Verify environment variables
    const hasAllEnvVars = process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    
    if (!hasAllEnvVars) {
      console.error("Missing required environment variables")
      return new NextResponse(
        JSON.stringify({ 
          error: 'Server configuration error',
          details: 'Missing required environment variables',
          hasEnvVars: {
            hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
            hasServiceRoleKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY
          },
          timestamp: new Date().toISOString()
        }), 
        { 
          status: 500, 
          headers: corsHeaders 
        }
      )
    }
    
    // Verify Supabase client
    if (!supabaseServer) {
      const error = new Error("Supabase client not initialized")
      console.error(error.message)
      return new NextResponse(
        JSON.stringify({ 
          error: 'Server error',
          details: error.message,
          type: 'SUPABASE_CLIENT_INIT_ERROR',
          timestamp: new Date().toISOString()
        }),
        { 
          status: 500, 
          headers: corsHeaders 
        }
      )
    }

    console.log("Supabase client initialized, making query...")
    
    try {
      // Fetch the latest active content from Supabase using the server client
      console.log("Executing Supabase query...")
      
      const { data: contentData, error: queryError } = await supabaseServer
        .from("landing_page_content")
        .select("*")
        .eq("is_active", true)
        .order("updated_at", { ascending: false })
        .limit(1)
        .single()
      
      if (queryError) {
        console.error("Query error:", queryError)
        return new NextResponse(
          JSON.stringify({ 
            error: 'Database error',
            details: queryError.message,
            type: 'SUPABASE_QUERY_ERROR',
            timestamp: new Date().toISOString()
          }),
          { 
            status: 500, 
            headers: corsHeaders 
          }
        )
      }
      
      console.log("Query successful. Data received:", contentData ? 'Yes' : 'No')
      
      return new NextResponse(
        JSON.stringify(contentData || defaultContent),
        { 
          status: 200, 
          headers: corsHeaders 
        }
      )
      
    } catch (error) {
      console.error("Unexpected error in API route:", error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      return new NextResponse(
        JSON.stringify({ 
          error: 'Internal server error',
          details: errorMessage,
          type: 'UNEXPECTED_ERROR',
          timestamp: new Date().toISOString()
        }),
        { 
          status: 500, 
          headers: corsHeaders 
        }
      )
    }

    if (error) {
      console.error("Error fetching content:", error)
      // Return default content if there's an error
      const errorResponse = {
        ...defaultContent,
        _debug: {
          error: 'Failed to fetch content from database',
          details: String(error)
        }
      }
      
      console.error("Error response:", errorResponse)
      return NextResponse.json(errorResponse,
        { 
          status: 200,
          headers: {
            ...corsHeaders,
            "Cache-Control": "no-cache, no-store, must-revalidate",
            "Pragma": "no-cache",
            "Expires": "0",
            "Content-Type": "application/json"
          },
        }
      )
    }

    // If no data found, return default content
    if (!data) {
      console.log("No active content found, returning default content")
      return NextResponse.json(
        { 
          ...defaultContent,
          _debug: { message: 'No active content found' }
        },
        { 
          status: 200,
          headers: {
            ...corsHeaders,
            "Cache-Control": "no-cache, no-store, must-revalidate",
            "Pragma": "no-cache",
            "Expires": "0",
            "Content-Type": "application/json"
          },
        }
      )
    }

    console.log("Content found, returning data")
    
    // Return the content from the database
    return NextResponse.json(
      data.content,
      { 
        status: 200,
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          "Pragma": "no-cache",
          "Expires": "0",
          "Content-Type": "application/json"
        },
      }
    )
  } catch (error) {
    console.error("API error:", error)
    
    // Return default content with error details
    return NextResponse.json(
      { 
        ...defaultContent,
        _debug: { 
          error: error instanceof Error ? error.message : "Unknown error",
          stack: error instanceof Error ? error.stack : undefined,
          name: error instanceof Error ? error.name : "UnknownError"
        }
      },
      { 
        status: 200, // Still return 200 to prevent client-side errors
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          "Pragma": "no-cache",
          "Expires": "0",
          "Content-Type": "application/json"
        },
      }
    )
  }
}
