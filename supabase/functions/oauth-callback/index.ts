/// <reference path="../_shared/deno-types.d.ts" />

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";

type OAuthCallbackRequest = {
  provider?: "gmail" | "outlook";
  code?: string;
  redirect_uri?: string;
};

type GoogleTokenResponse = {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  error?: string;
  error_description?: string;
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
    if (claimsError || !claimsData?.claims?.sub) {
      return jsonResponse({ error: "Unauthorized" }, { status: 401 });
    }

    const { provider, code, redirect_uri } = (await request.json()) as OAuthCallbackRequest;
    if (!provider || !code || !redirect_uri) {
      return jsonResponse({ error: "Missing required fields" }, { status: 400 });
    }

    if (provider !== "gmail") {
      return jsonResponse({ error: "Invalid provider" }, { status: 400 });
    }

    const googleClientId = Deno.env.get("GOOGLE_CLIENT_ID");
    const googleClientSecret = Deno.env.get("GOOGLE_CLIENT_SECRET");
    if (!googleClientId || !googleClientSecret) {
      return jsonResponse({ error: "Google OAuth not configured" }, { status: 500 });
    }

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: googleClientId,
        client_secret: googleClientSecret,
        redirect_uri,
        grant_type: "authorization_code",
      }),
    });

    const tokenPayload = (await tokenResponse.json()) as GoogleTokenResponse;
    if (!tokenResponse.ok || tokenPayload.error || !tokenPayload.access_token) {
      return jsonResponse(
        {
          error: `Google OAuth failed: ${tokenPayload.error_description ?? tokenPayload.error ?? "unknown error"}`,
        },
        { status: 400 },
      );
    }

    const userInfoResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenPayload.access_token}` },
    });
    const userInfo = (await userInfoResponse.json()) as { email?: string };

    if (!userInfoResponse.ok || !userInfo.email) {
      return jsonResponse({ error: "Failed to read Google account email" }, { status: 400 });
    }

    const expiresAt = tokenPayload.expires_in
      ? new Date(Date.now() + tokenPayload.expires_in * 1000).toISOString()
      : null;

    const adminSupabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { error: upsertError } = await adminSupabase.from("email_connections").upsert(
      {
        user_id: claimsData.claims.sub,
        provider,
        email_address: userInfo.email,
        access_token: tokenPayload.access_token,
        refresh_token: tokenPayload.refresh_token ?? null,
        token_expires_at: expiresAt,
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,provider" },
    );

    if (upsertError) {
      return jsonResponse({ error: "Failed to save connection" }, { status: 500 });
    }

    return jsonResponse({
      success: true,
      email: userInfo.email,
      provider,
    });
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
});
