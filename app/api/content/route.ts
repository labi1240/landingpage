import { NextResponse, NextRequest } from "next/server"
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

export async function GET(request: NextRequest) {
  const requestId = Math.random().toString(36).substring(2, 9);
  
  const log = (message: string, data?: unknown) => {
    console.log(`[${requestId}] ${message}`, data || '');
  };
  
  log("=== API Route: Content Request Started ===");
  log("Environment:", process.env.NODE_ENV);
  
  // Log request headers safely
  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });
  log("Request Headers:", headers);
  
  // Handle CORS preflight
  if (request.method === 'OPTIONS') {
    log("Handling CORS preflight request");
    return new NextResponse(null, {
      status: 204,
      headers: {
        ...corsHeaders,
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'X-Request-ID': requestId,
      },
    });
  }
  
  try {
    // Verify environment variables
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    log("Environment Variables Check:", {
      hasSupabaseUrl: !!supabaseUrl,
      hasServiceRoleKey: !!serviceRoleKey,
      supabaseUrl: supabaseUrl ? `${supabaseUrl.substring(0, 20)}...` : 'Not set',
      serviceRoleKey: serviceRoleKey ? '***' + serviceRoleKey.slice(-4) : 'Not set'
    });
    
    if (!supabaseUrl || !serviceRoleKey) {
      const error = new Error('Missing required environment variables');
      log("Configuration Error:", error.message);
      return new NextResponse(
        JSON.stringify({ 
          requestId,
          error: 'Server configuration error',
          details: 'Missing required environment variables',
          hasEnvVars: {
            hasSupabaseUrl: !!supabaseUrl,
            hasServiceRoleKey: !!serviceRoleKey
          },
          timestamp: new Date().toISOString()
        }), 
        { 
          status: 500, 
          headers: {
            ...corsHeaders,
            'X-Request-ID': requestId,
          } 
        }
      );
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
      console.error("Unexpected error in API route:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      
      // Return default content with error information
      const errorResponse = {
        ...defaultContent,
        _debug: {
          error: 'Failed to fetch content from database',
          details: errorMessage,
          type: 'UNEXPECTED_ERROR',
          requestId,
          timestamp: new Date().toISOString()
        }
      };
      
      console.error("Error response:", errorResponse);
      
      return NextResponse.json(errorResponse, {
        status: 200,
        headers: {
          ...corsHeaders,
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
          'Content-Type': 'application/json'
        }
      });
    }
  } catch (error) {
    console.error("API error:", error);
    
    // Return default content with error details
    return NextResponse.json(
      { 
        ...defaultContent,
        _debug: { 
          error: error instanceof Error ? error.message : "Unknown error",
          stack: error instanceof Error ? error.stack : undefined,
          name: error instanceof Error ? error.name : "UnknownError",
          requestId,
          timestamp: new Date().toISOString()
        }
      },
      { 
        status: 200, // Still return 200 to prevent client-side errors
        headers: {
          ...corsHeaders,
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
          'Content-Type': 'application/json'
        }
      }
    );
  }
}
