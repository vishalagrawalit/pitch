/// <reference path="../_shared/deno-types.d.ts" />

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";

type SendEmailRequest = {
  to?: string;
  toName?: string;
  subject?: string;
  bodyHtml?: string;
  previewId?: string;
  leadId?: string;
};

const TEST_PREVIEW_ID = "00000000-0000-0000-0000-000000000000";

type GoogleRefreshResponse = {
  access_token?: string;
  expires_in?: number;
};

function base64UrlEncode(value: string) {
  return btoa(unescape(encodeURIComponent(value)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function refreshGoogleToken(refreshToken: string) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: Deno.env.get("GOOGLE_CLIENT_ID") ?? "",
      client_secret: Deno.env.get("GOOGLE_CLIENT_SECRET") ?? "",
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as GoogleRefreshResponse;
}

async function sendViaGmail(accessToken: string, to: string, subject: string, bodyHtml: string) {
  const email = [
    `To: ${to}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/html; charset=utf-8",
    "",
    bodyHtml,
  ].join("\r\n");

  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: base64UrlEncode(email) }),
  });

  const payload = await response.json();
  if (!response.ok) {
    return { success: false as const, error: payload.error?.message ?? "Failed to send" };
  }

  return { success: true as const, messageId: payload.id as string | undefined };
}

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

    const { to, toName, subject, bodyHtml, previewId, leadId } =
      (await request.json()) as SendEmailRequest;

    if (!to || !subject || !bodyHtml || !previewId) {
      return jsonResponse({ error: "Missing required fields" }, { status: 400 });
    }

    const adminSupabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { data: connection, error: connectionError } = await adminSupabase
      .from("email_connections")
      .select("*")
      .eq("user_id", claimsData.claims.sub)
      .eq("is_active", true)
      .eq("provider", "gmail")
      .maybeSingle();

    if (connectionError || !connection) {
      return jsonResponse(
        { error: "No email connection found. Connect Gmail in settings first." },
        { status: 400 },
      );
    }

    if (
      connection.deliverability_score !== null &&
      connection.deliverability_score < 50
    ) {
      return jsonResponse(
        {
          error: `Sending paused: deliverability score is ${connection.deliverability_score}%`,
          deliverability_blocked: true,
        },
        { status: 400 },
      );
    }

    const now = new Date();
    const lastReset = connection.last_send_count_reset
      ? new Date(connection.last_send_count_reset)
      : new Date(0);
    const isNewDay = lastReset.toDateString() !== now.toDateString();

    let sentToday = connection.emails_sent_today ?? 0;
    if (isNewDay) {
      sentToday = 0;
      await adminSupabase
        .from("email_connections")
        .update({
          emails_sent_today: 0,
          last_send_count_reset: now.toISOString(),
        })
        .eq("id", connection.id);
    }

    const dailyLimit = connection.daily_send_limit ?? 5;
    if (sentToday >= dailyLimit) {
      return jsonResponse(
        {
          error: `Daily limit reached (${dailyLimit}). Sending resumes tomorrow.`,
          daily_limit_reached: true,
        },
        { status: 400 },
      );
    }

    let accessToken = connection.access_token;
    const isExpired =
      Boolean(connection.token_expires_at) &&
      new Date(connection.token_expires_at as string) < now;

    if (isExpired) {
      if (!connection.refresh_token) {
        await adminSupabase
          .from("email_connections")
          .update({ is_active: false })
          .eq("id", connection.id);
        return jsonResponse({ error: "Token expired. Please reconnect Gmail." }, { status: 401 });
      }

      const refreshResult = await refreshGoogleToken(connection.refresh_token);
      if (!refreshResult?.access_token || !refreshResult.expires_in) {
        await adminSupabase
          .from("email_connections")
          .update({ is_active: false })
          .eq("id", connection.id);
        return jsonResponse({ error: "Token expired. Please reconnect Gmail." }, { status: 401 });
      }

      accessToken = refreshResult.access_token;
      await adminSupabase
        .from("email_connections")
        .update({
          access_token: refreshResult.access_token,
          token_expires_at: new Date(
            Date.now() + refreshResult.expires_in * 1000,
          ).toISOString(),
        })
        .eq("id", connection.id);
    }

    const sendResult = await sendViaGmail(accessToken, to, subject, bodyHtml);
    if (!sendResult.success) {
      if (previewId !== TEST_PREVIEW_ID) {
        await adminSupabase.from("outreach_emails").insert({
          user_id: claimsData.claims.sub,
          preview_id: previewId,
          lead_id: leadId ?? null,
          recipient_email: to,
          recipient_name: toName ?? null,
          subject,
          status: "failed",
          sent_at: now.toISOString(),
        });
      }

      return jsonResponse({ error: sendResult.error }, { status: 500 });
    }

    await adminSupabase
      .from("email_connections")
      .update({ emails_sent_today: sentToday + 1 })
      .eq("id", connection.id);

    if (previewId !== TEST_PREVIEW_ID) {
      await adminSupabase.from("outreach_emails").insert({
        user_id: claimsData.claims.sub,
        preview_id: previewId,
        lead_id: leadId ?? null,
        recipient_email: to,
        recipient_name: toName ?? null,
        subject,
        status: "sent",
        sent_at: now.toISOString(),
      });
    }

    return jsonResponse({
      success: true,
      messageId: sendResult.messageId,
      sent_today: sentToday + 1,
      daily_limit: dailyLimit,
      remaining_today: dailyLimit - (sentToday + 1),
    });
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
});
