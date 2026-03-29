/// <reference path="../_shared/deno-types.d.ts" />

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";

interface SearchRequest {
  query: string;
  maxResults?: number;
}

interface SerpApiPlace {
  title?: string;
  website?: string;
  phone?: string;
  address?: string;
  city?: string;
  categoryName?: string;
  totalScore?: number;
  email?: string;
  url?: string;
  place_id?: string;
  rating?: number;
  type?: string;
  description?: string;
  snippet?: string;
  reviews?: Array<{ snippet?: string; summary?: string; text?: string }>;
  user_reviews?: Array<{ snippet?: string; summary?: string; text?: string }>;
  service_options?: string[];
  hours?: string;
  open_state?: string;
  extensions?: string[];
}

function deriveCity(query: string, address?: string) {
  const match = query.match(/\bin\s+(.+)$/i);
  if (match?.[1]) return match[1].trim();
  if (address) {
    const chunks = address.split(",").map((chunk) => chunk.trim());
    return chunks.at(-2) ?? chunks.at(-1) ?? null;
  }
  return null;
}

function compact(values: Array<unknown>) {
  return values
    .map((value) => (typeof value === "string" ? value.trim() : null))
    .filter(Boolean) as string[];
}

function asArray<T>(value: T[] | null | undefined) {
  return Array.isArray(value) ? value : [];
}

function formatMapsContext(
  query: string,
  place: SerpApiPlace,
  googleMapsUrl: string | null,
  city: string | null,
) {
  const bio = place.description ?? place.snippet ?? null;
  const reviews = compact(
    [...asArray(place.reviews), ...asArray(place.user_reviews)].map(
      (review) => review.snippet ?? review.summary ?? review.text,
    ),
  ).slice(0, 3);

  const details = compact([
    place.categoryName ?? place.type ?? null,
    city,
    place.address ?? null,
    place.phone ?? null,
    place.hours ?? place.open_state ?? null,
    ...asArray(place.service_options),
    ...asArray(place.extensions),
  ]);

  const sourceText = [
    `google maps search: ${query}`,
    `business: ${place.title ?? "Unknown business"}`,
    place.categoryName || place.type ? `category: ${place.categoryName ?? place.type}` : null,
    city ? `city: ${city}` : null,
    place.address ? `address: ${place.address}` : null,
    place.phone ? `phone: ${place.phone}` : null,
    place.website ? `website: ${place.website}` : null,
    place.rating || place.totalScore ? `rating: ${place.totalScore ?? place.rating}` : null,
    bio ? `bio: ${bio}` : null,
    details.length ? `details:\n- ${details.join("\n- ")}` : null,
    reviews.length ? `reviews:\n- ${reviews.join("\n- ")}` : null,
    googleMapsUrl ? `google maps: ${googleMapsUrl}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return {
    bio,
    details,
    reviews,
    google_maps_url: googleMapsUrl,
    source_text: sourceText,
  };
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("SERPAPI_API_KEY");
    if (!apiKey) {
      return jsonResponse({ success: false, error: "Missing SERPAPI_API_KEY" }, { status: 500 });
    }

    const { query, maxResults = 20 } = (await request.json()) as SearchRequest;
    if (!query?.trim()) {
      return jsonResponse({ success: false, error: "Query is required" }, { status: 400 });
    }

    const response = await fetch(
      `https://serpapi.com/search.json?engine=google_maps&q=${encodeURIComponent(
        query,
      )}&type=search&hl=en&api_key=${apiKey}`,
    );

    const payload = await response.json();
    if (!response.ok) {
      return jsonResponse(
        {
          success: false,
          error: payload.error ?? "SerpAPI request failed",
        },
        { status: response.status },
      );
    }

    const results = ((payload.local_results ?? payload.places_results ?? []) as SerpApiPlace[])
      .slice(0, maxResults)
      .map((place) => {
        const googleMapsUrl =
          place.url ??
          (place.place_id
            ? `https://www.google.com/maps/search/?api=1&query_place_id=${place.place_id}`
            : null);
        const city = place.city ?? deriveCity(query, place.address ?? undefined);

        return {
          business_name: place.title ?? "Unknown business",
          website_url: place.website ?? null,
          email: place.email ?? null,
          phone: place.phone ?? null,
          address: place.address ?? null,
          city,
          category: place.categoryName ?? place.type ?? null,
          rating: place.totalScore ?? place.rating ?? null,
          google_maps_url: googleMapsUrl,
          maps_context: formatMapsContext(query, place, googleMapsUrl, city),
        };
      });

    return jsonResponse({
      success: true,
      data: results,
    });
  } catch (error) {
    return jsonResponse(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unexpected SerpAPI failure",
      },
      { status: 500 },
    );
  }
});
