import { createBrowserClient } from "@supabase/ssr";

export function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

// Returns null when Supabase env vars aren't set yet, so the login UI can
// show a "not configured" state instead of crashing during Phase 1.
export function createBrowserSupabaseClient() {
  if (!hasSupabaseConfig()) return null;
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
