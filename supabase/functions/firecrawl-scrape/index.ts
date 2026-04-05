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

function extractImageUrlsFromHtml(html: string, origin: string) {
  const matches = Array.from(html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi));
  const urls = matches
    .map((match) => match[1]?.trim())
    .filter(Boolean)
    .map((value) => {
      try {
        return new URL(value!, origin).toString();
      } catch {
        return null;
      }
    })
    .filter((value): value is string => Boolean(value));

  return Array.from(new Set(urls)).slice(0, 12);
}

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
    const metadata = data.metadata ?? {};
    const imageUrls = extractImageUrlsFromHtml(data.html ?? "", url);
    const metadataImages = [
      branding.logo ?? null,
      branding.favicon ?? null,
      metadata.ogImage ?? null,
      metadata.twitterImage ?? null,
    ]
      .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      .map((value) => {
        try {
          return new URL(value, url).toString();
        } catch {
          return value;
        }
      });
    const images = Array.from(new Set([...metadataImages, ...imageUrls])).slice(0, 12);

    return jsonResponse({
      success: true,
      url,
      markdown: data.markdown ?? "",
      html: data.html ?? "",
      metadata,
      links: data.links ?? [],
      images,
      screenshot: data.screenshot ?? null,
      branding: {
        colors: branding.colors ?? [],
        logo: branding.logo ?? metadata.ogImage ?? null,
        favicon: branding.favicon ?? metadata.favicon ?? null,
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
