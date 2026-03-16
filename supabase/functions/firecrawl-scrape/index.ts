/// <reference path="../_shared/deno-types.d.ts" />

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";

type ScrapeRequest = {
  url?: string;
  options?: {
    formats?: string[];
    onlyMainContent?: boolean;
    waitFor?: number;
    timeout?: number;
  };
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");
    if (!firecrawlKey) {
      return jsonResponse({ error: "Missing FIRECRAWL_API_KEY." }, { status: 500 });
    }

    const { url, options = {} } = (await request.json()) as ScrapeRequest;
    if (!url) {
      return jsonResponse({ error: "A url is required." }, { status: 400 });
    }

    const response = await fetch("https://api.firecrawl.dev/v2/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${firecrawlKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        formats: options.formats ?? ["markdown", "html"],
        onlyMainContent: options.onlyMainContent ?? true,
        waitFor: options.waitFor ?? 0,
        timeout: options.timeout ?? 30000,
        blockAds: true,
        removeBase64Images: true,
      }),
    });

    const payload = await response.json();
    if (!response.ok) {
      return jsonResponse(
        {
          error: payload.error ?? "Firecrawl scrape failed.",
          details: payload,
        },
        { status: response.status },
      );
    }

    const data = payload.data ?? {};
    const branding = data.branding ?? {};

    return jsonResponse({
      success: true,
      url,
      markdown: data.markdown ?? "",
      html: data.html ?? "",
      metadata: data.metadata ?? {},
      links: data.links ?? [],
      screenshot: data.screenshot ?? null,
      branding: {
        colors: branding.colors ?? [],
        logo: branding.logo ?? data.metadata?.ogImage ?? null,
        favicon: branding.favicon ?? data.metadata?.favicon ?? null,
      },
      raw: data,
    });
  } catch (error) {
    return jsonResponse(
      {
        error: error instanceof Error ? error.message : "Unexpected scrape failure.",
      },
      { status: 500 },
    );
  }
});
