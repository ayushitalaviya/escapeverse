import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const GUEST_COOKIE = "ev_guest_id";

export type CurrentUser = { id: string; isGuest: boolean };

// Call only from Route Handlers or Server Actions — it may write the guest
// cookie, which Next.js forbids during a plain Server Component render.
export async function getCurrentUser(): Promise<CurrentUser> {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) return { id: data.user.id, isGuest: false };
  }

  const cookieStore = await cookies();
  const existing = cookieStore.get(GUEST_COOKIE)?.value;
  if (existing) return { id: existing, isGuest: true };

  const id = `guest_${randomUUID()}`;
  cookieStore.set(GUEST_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
  return { id, isGuest: true };
}
