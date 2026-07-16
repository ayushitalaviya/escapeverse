import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { hasSupabaseConfig } from "./client";

// Returns null when Supabase env vars aren't set yet (Phase 1). Once
// NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are configured,
// real auth starts working with no other code changes.
//
// Phase 2 TODO: once real sessions exist, add a `proxy.ts` (Next 16's
// renamed middleware) that refreshes the Supabase session cookie on every
// request, per the Supabase SSR guide — omitting it causes random logouts.
export async function createServerSupabaseClient() {
  if (!hasSupabaseConfig()) return null;

  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component render, where cookies can't be
            // written — safe to ignore since a Route Handler/Action will.
          }
        },
      },
    },
  );
}
