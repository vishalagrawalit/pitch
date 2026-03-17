/// <reference path="../_shared/deno-types.d.ts" />

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";

type OAuthUrlRequest = {
  provider?: "gmail" | "outlook";
  redirect_uri?: string;
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return jsonResponse({ error: "Unauthorized" }, { status: 401 });
    }

    const { provider, redirect_uri } = (await request.json()) as OAuthUrlRequest;
    if (!provider || !redirect_uri) {
      return jsonResponse(
        { error: "Missing required fields: provider, redirect_uri" },
        { status: 400 },
      );
    }

    if (provider !== "gmail") {
      return jsonResponse({ error: "Invalid provider" }, { status: 400 });
    }

    const googleClientId = Deno.env.get("GOOGLE_CLIENT_ID");
    if (!googleClientId) {
      return jsonResponse({ error: "Google OAuth not configured" }, { status: 500 });
    }

    const scope = encodeURIComponent(
      "https://mail.google.com/ https://www.googleapis.com/auth/userinfo.email",
    );

    const url =
      "https://accounts.google.com/o/oauth2/v2/auth" +
      `?client_id=${googleClientId}` +
      `&redirect_uri=${encodeURIComponent(redirect_uri)}` +
      "&response_type=code" +
      `&scope=${scope}` +
      "&access_type=offline" +
      "&prompt=consent";

    return jsonResponse({ url });
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
});
