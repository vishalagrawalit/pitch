import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

import { buildAuthSnapshotFromSession } from "@/lib/auth/shared";
import { appEnv, isSupabaseConfigured } from "@/lib/env";
import type { Database } from "@/types/database";

export async function updateSession(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    appEnv.supabaseUrl,
    appEnv.supabasePublishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const authSnapshot = buildAuthSnapshotFromSession(session);
  const pathname = request.nextUrl.pathname;
  const redirectTo = `${pathname}${request.nextUrl.search}`;

  if ((pathname.startsWith("/dashboard") || pathname.startsWith("/manage")) && !authSnapshot.isAuthenticated) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth";
    url.search = "";
    url.searchParams.set("mode", "signin");
    url.searchParams.set("redirectTo", redirectTo);
    return NextResponse.redirect(url);
  }

  if (pathname === "/auth" && authSnapshot.isAuthenticated) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (pathname === "/pitch") {
    const url = request.nextUrl.clone();
    url.pathname = authSnapshot.isAuthenticated ? "/dashboard" : "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
