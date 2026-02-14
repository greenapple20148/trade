
// Follow Supabase Edge Function conventions
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const url = new URL(req.url);
    // The target path is passed as a query param or part of the URL
    // For simplicity, we'll expect the frontend to pass the full target URL as a header or query
    const targetPath = url.searchParams.get('path') || '';
    const publicApiUrl = `https://api.public.com/v1${targetPath}`;

    const method = req.method;
    const headers = new Headers();
    
    // Forward the Authorization header from our frontend
    const authHeader = req.headers.get('Authorization');
    if (authHeader) {
      headers.set('Authorization', authHeader);
    }
    headers.set('Accept', 'application/json');
    headers.set('Content-Type', 'application/json');

    const body = method !== 'GET' && method !== 'HEAD' ? await req.text() : undefined;

    console.log(`Proxying ${method} request to: ${publicApiUrl}`);

    const response = await fetch(publicApiUrl, {
      method,
      headers,
      body,
    });

    const responseData = await response.text();
    
    return new Response(responseData, {
      status: response.status,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
})
