# Content Management Troubleshooting Guide

## Issues Fixed

### 1. Missing Service Role Key
**Problem**: The API route couldn't connect to Supabase because `SUPABASE_SERVICE_ROLE_KEY` was missing.

**Solution**: Added the environment variable to `.env`:
```bash
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

**How to get it**:
1. Go to your Supabase project dashboard
2. Navigate to Settings > API
3. Copy the `service_role` secret key
4. Replace `your_service_role_key_here` in `.env`

### 2. Table Name Mismatch
**Problem**: Storage class was using `content_templates` but the schema uses `landing_page_templates`.

**Fixed**: Updated all references in `lib/supabase-storage.ts` to use the correct table names.

### 3. Column Name Mismatch
**Problem**: Storage was using `created_by` but the schema uses `user_id`.

**Fixed**: Updated the column reference in the template insertion.

## Setup Instructions

### 1. Get Your Service Role Key
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project: `ydbbjsjpgmhxbelturlk`
3. Go to Settings > API
4. Copy the `service_role` secret key
5. Add it to your `.env` file:
   ```bash
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.your_actual_service_key_here...
   ```

### 2. Set Up Database Tables
Run the database setup script:
```bash
pnpm db:setup
```

This will:
- Create the required tables (`landing_page_content`, `landing_page_templates`)
- Set up proper permissions
- Insert default content

### 3. Test the Application
1. Start the development server:
   ```bash
   pnpm dev
   ```

2. Visit the dashboard:
   ```
   http://localhost:3000/dashboard
   ```

3. Sign up/sign in with any email
4. Try editing content and saving

## Verification Steps

### Check Database Connection
```bash
curl http://localhost:3000/api/content
```
Should return JSON content, not an error.

### Check Authentication
1. Go to `/dashboard`
2. You should see a login form
3. After logging in, you should see the content editor

### Check Content Updates
1. Edit any field in the dashboard
2. Click Save
3. Refresh the main page (`/`) to see changes

## Common Issues

### Issue: "Missing required environment variables"
- Make sure `SUPABASE_SERVICE_ROLE_KEY` is set in `.env`
- Restart your development server after adding the key

### Issue: "Table doesn't exist" errors
- Run `pnpm db:setup` to create tables
- Check your Supabase project has the correct database

### Issue: Content not updating on main page
- Check browser console for API errors
- Verify the API route returns data: `/api/content`
- Make sure you're logged in when saving content

### Issue: Authentication not working
- Check that Supabase URL and anon key are correct
- Make sure RLS policies are set up correctly

## Manual Database Setup (if script fails)

If the automated setup doesn't work, you can manually create tables:

1. Go to Supabase Dashboard > SQL Editor
2. Run this SQL:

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

-- RLS Policies
CREATE POLICY "Anyone can view active content" ON landing_page_content
  FOR SELECT USING (is_active = true);

CREATE POLICY "Authenticated users can insert content" ON landing_page_content
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update content" ON landing_page_content
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Users can delete their own content" ON landing_page_content
  FOR DELETE USING (auth.uid() = user_id);
```

## File Structure
```
/scripts
  ├── setup-database.ts     # Automated database setup
  ├── create-tables.sql     # SQL schema
  └── apply-supabase-schema.sql # Additional schema updates

/lib
  ├── supabase.ts          # Client-side Supabase client
  ├── supabase/
  │   └── server.ts        # Server-side Supabase client
  ├── supabase-storage.ts  # Storage operations (FIXED)
  └── content-context.tsx  # Content management context

/app/api/content/route.ts  # API endpoint for content (needs service key)
```

## Next Steps After Setup

1. **Test Content Editing**: Try editing text, images, and other content
2. **Test Templates**: Save and load content templates
3. **Test Image Uploads**: Upload and manage images
4. **Deploy**: When ready, deploy to production with proper environment variables