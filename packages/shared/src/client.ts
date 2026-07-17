import { createClient, SupabaseClient } from "@supabase/supabase-js";

let supabaseInstance: SupabaseClient | null = null;

/**
 * Returns a shared Supabase client. Reads SUPABASE_URL and SUPABASE_ANON_KEY
 * from environment variables. Returns null gracefully if they are not set
 * (the app will still boot; operations will throw at runtime instead).
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (supabaseInstance) return supabaseInstance;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;

  if (!url || !key) {
    console.warn(
      "[@acquire/shared] SUPABASE_URL and/or SUPABASE_ANON_KEY not set. " +
        "Supabase client unavailable — database calls will fail at runtime."
    );
    return null;
  }

  supabaseInstance = createClient(url, key, {
    auth: { persistSession: false },
    db: { schema: "public" },
  });

  return supabaseInstance;
}
