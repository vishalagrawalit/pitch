import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

import { appEnv, isSupabaseConfigured } from "@/lib/env";
import type { Database } from "@/types/database";

export async function createSupabaseServerClient() {
  if (!isSupabaseConfigured()) return null;

  const cookieStore = await cookies();

  return createServerClient<Database>(appEnv.supabaseUrl, appEnv.supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          try {
            cookieStore.set(name, value, options);
          } catch {
            // Server Components can read auth cookies here, but only middleware / route handlers
            // are allowed to persist refreshed cookies back to the browser.
          }
        });
      },
    },
  });
}
