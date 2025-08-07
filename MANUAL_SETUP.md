# Manual Database Setup

Since the automated setup script had issues, follow these steps to manually set up your database:

## Step 1: Set Up Database Tables

1. Go to your [Supabase Dashboard](https://app.supabase.com)
2. Select your project: `ydbbjsjpgmhxbelturlk`
3. Go to **SQL Editor**
4. Create a new query and paste this SQL:

```sql
-- Create landing_page_content table
CREATE TABLE IF NOT EXISTS landing_page_content (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  content JSONB NOT NULL,
  is_active BOOLEAN DEFAULT false,
  user_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create landing_page_templates table
CREATE TABLE IF NOT EXISTS landing_page_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  content JSONB NOT NULL,
  is_public BOOLEAN DEFAULT false,
  user_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE landing_page_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE landing_page_templates ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for landing_page_content
CREATE POLICY IF NOT EXISTS "Anyone can view active content" ON landing_page_content
  FOR SELECT USING (is_active = true);

CREATE POLICY IF NOT EXISTS "Authenticated users can insert content" ON landing_page_content
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY IF NOT EXISTS "Authenticated users can update content" ON landing_page_content
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY IF NOT EXISTS "Users can delete their own content" ON landing_page_content
  FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for landing_page_templates
CREATE POLICY IF NOT EXISTS "Users can view public templates and their own" ON landing_page_templates
  FOR SELECT USING (is_public = true OR auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Authenticated users can insert templates" ON landing_page_templates
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY IF NOT EXISTS "Users can update their own templates" ON landing_page_templates
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can delete their own templates" ON landing_page_templates
  FOR DELETE USING (auth.uid() = user_id);

-- Create storage bucket for images (if not exists)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('landing-page-images', 'landing-page-images', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies
DROP POLICY IF EXISTS "Anyone can view images" ON storage.objects;
CREATE POLICY "Anyone can view images" ON storage.objects
  FOR SELECT USING (bucket_id = 'landing-page-images');

DROP POLICY IF EXISTS "Authenticated users can upload images" ON storage.objects;
CREATE POLICY "Authenticated users can upload images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'landing-page-images' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users can update images" ON storage.objects;
CREATE POLICY "Authenticated users can update images" ON storage.objects
  FOR UPDATE USING (bucket_id = 'landing-page-images' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users can delete images" ON storage.objects;
CREATE POLICY "Authenticated users can delete images" ON storage.objects
  FOR DELETE USING (bucket_id = 'landing-page-images' AND auth.role() = 'authenticated');
```

5. Click **Run** to execute the SQL

## Step 2: Insert Default Content

After creating tables, insert some default content:

```sql
-- Insert default content (this will make the site work immediately)
INSERT INTO landing_page_content (content, is_active, user_id)
VALUES ('{
  "hero": {
    "badge": "Now Selling",
    "title": "The Crescents",
    "subtitle": "Luxury Freehold Townhomes & Singles",
    "location": "Kennedy & Mayfield, Brampton",
    "description": "Discover an exclusive enclave of luxury freehold townhomes and single-family homes in one of Brampton''s most prestigious locations.",
    "heroImage": "/placeholder.svg?height=1080&width=1920"
  },
  "stats": {
    "homes": "150+",
    "categories": "3",
    "experience": "25+",
    "moveIn": "2025"
  }
}', true, '00000000-0000-0000-0000-000000000000');
```

## Step 3: Test Your Setup

1. Start your development server:
   ```bash
   pnpm dev
   ```

2. Visit the main page: http://localhost:3000
   - Should load without errors
   - Should display "The Crescents" content

3. Test the API: http://localhost:3000/api/content
   - Should return JSON data
   - Should not show any errors in browser console

4. Visit the dashboard: http://localhost:3000/dashboard
   - Should show login form
   - After signing up/in, should show content editor

## Step 4: Verify Everything Works

After completing the manual setup:

1. **Test Content Loading**: Main page loads properly
2. **Test API Route**: `/api/content` returns data
3. **Test Authentication**: Dashboard login works
4. **Test Content Editing**: Can edit and save content in dashboard
5. **Test Real-time Updates**: Changes in dashboard appear on main page

## What Was Fixed

1. ✅ **Added Service Role Key**: Required for API route to access database
2. ✅ **Fixed Table Names**: Corrected mismatch between storage class and schema
3. ✅ **Fixed Column Names**: Changed `created_by` to `user_id`
4. ✅ **Added Proper Permissions**: Set up RLS policies for content management

## Your Environment Variables

Your `.env` file should now have:
```
NEXT_PUBLIC_SUPABASE_URL=https://ydbbjsjpgmhxbelturlk.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## If You Still Have Issues

1. Check browser console for errors
2. Check terminal console for server errors
3. Verify all environment variables are set
4. Make sure you ran the SQL in Supabase dashboard
5. Try restarting the development server