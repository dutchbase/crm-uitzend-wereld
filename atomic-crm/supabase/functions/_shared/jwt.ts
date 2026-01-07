import { createClient, SupabaseClient } from "jsr:@supabase/supabase-js@2";

/**
 * Get a Supabase admin client for server-side operations
 * Uses the service role key for full access
 */
function getSupabaseAdmin(): SupabaseClient {
  return createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

/**
 * Verify a JWT token and extract the user_id
 * Uses Supabase Auth API to verify the token (works with any algorithm: HS256, ES256, etc.)
 * 
 * @param token - The JWT token (with or without "Bearer " prefix)
 * @returns The user_id from the verified token, or null if invalid
 */
export async function verifyJWT(token: string): Promise<string | null> {
  try {
    // Remove "Bearer " prefix if present
    const cleanToken = token.replace(/^Bearer\s+/i, "").trim();
    
    if (!cleanToken) {
      console.error("JWT verification: Empty token after cleanup");
      return null;
    }

    // Use Supabase Admin client to verify the token
    // This works with any JWT algorithm (HS256, ES256, etc.)
    const supabaseAdmin = getSupabaseAdmin();
    
    // Get user from the token - this verifies the token with Supabase Auth
    const { data, error } = await supabaseAdmin.auth.getUser(cleanToken);
    
    if (error) {
      console.error("JWT verification failed via Supabase Auth:", {
        code: error.status,
        message: error.message,
      });
      return null;
    }

    if (!data?.user) {
      console.error("JWT verification: No user returned from Supabase Auth");
      return null;
    }

    // Log success info for debugging
    console.log("JWT verification: Success", {
      userId: data.user.id,
      email: data.user.email,
      role: data.user.role,
    });

    return data.user.id;
  } catch (error) {
    // Log the specific error for debugging
    console.error("JWT verification failed:", {
      name: error.name,
      message: error.message,
    });
    return null;
  }
}

/**
 * Extract basic info from a JWT without verifying it
 * Useful for debugging - DO NOT use for authorization!
 */
export function decodeJWTPayload(token: string): Record<string, unknown> | null {
  try {
    const cleanToken = token.replace(/^Bearer\s+/i, "").trim();
    const parts = cleanToken.split(".");
    
    if (parts.length !== 3) {
      return null;
    }

    // Decode the payload (middle part)
    const payload = JSON.parse(atob(parts[1]));
    return payload;
  } catch {
    return null;
  }
}
