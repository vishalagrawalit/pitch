/// <reference path="../_shared/deno-types.d.ts" />

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import {
  processedPitchSchema,
  templateGuide,
  type ProcessedPitchSchema,
} from "../_shared/pitch-schema.ts";

type ProcessRequest = {
  scrapedContent?: {
    markdown?: string;
    html?: string;
    metadata?: Record<string, unknown>;
    links?: string[];
    branding?: {
      colors?: string[];
      logo?: string | null;
      favicon?: string | null;
    };
  } | string;
  brandColors?: string[];
  customInput?: string;
};

const OPENAI_API_URL = "https://api.openai.com/v1/responses";
const MODEL = "gpt-5-mini";

function normalizeScrapedContent(input: ProcessRequest["scrapedContent"]) {
  if (!input) {
    return {
      markdown: "",
      html: "",
      metadata: {},
      links: [],
      branding: { colors: [] as string[], logo: null as string | null },
    };
  }

  if (typeof input === "string") {
    return {
      markdown: input,
      html: "",
      metadata: {},
      links: [],
      branding: { colors: [] as string[], logo: null as string | null },
    };
  }

  return {
    markdown: input.markdown ?? "",
    html: input.html ?? "",
    metadata: input.metadata ?? {},
    links: input.links ?? [],
    branding: {
      colors: input.branding?.colors ?? [],
      logo: input.branding?.logo ?? null,
    },
  };
}

function trimLargeInput(value: string, limit = 16000) {
  return value.length > limit ? `${value.slice(0, limit)}\n\n[truncated]` : value;
}

function buildPrompt(content: ReturnType<typeof normalizeScrapedContent>, brandColors: string[]) {
  return `
You are restructuring a scraped website into a premium redesign proposal for Pitch.

Goals:
- identify the business type
- recommend the best pitch template
- rewrite the site into clearer proposal-ready sections
- extract contact and image hints
- stay grounded in the actual scraped content

Template guide:
${templateGuide.map((template) => `- ${template.id}: ${template.bestFor}`).join("\n")}

Rules:
- do not invent pricing, testimonials, or guarantees
- if information is missing, keep it concise and say so through notes
- output services as 3 to 6 items max
- create a sharp hero headline and subheadline suitable for a redesign proposal
- confidence is 0 to 1
- preserve any obvious contact details from the source

Provided brand colors:
${brandColors.length ? brandColors.join(", ") : "none"}

Metadata:
${JSON.stringify(content.metadata, null, 2)}

Links:
${JSON.stringify(content.links.slice(0, 40), null, 2)}

Markdown:
${trimLargeInput(content.markdown)}
`;
}

async function callOpenAI(prompt: string) {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) {
    throw new Error("Missing OPENAI_API_KEY.");
  }

  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      input: [
        {
          role: "system",
          content: [
            {
              type: "input_text",
              text: "You turn scraped website content into structured redesign proposal data.",
            },
          ],
        },
        {
          role: "user",
          content: [{ type: "input_text", text: prompt }],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: processedPitchSchema.name,
          strict: true,
          schema: processedPitchSchema.schema,
        },
      },
    }),
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error?.message ?? "OpenAI request failed.");
  }

  const outputText = payload.output_text;
  if (!outputText) {
    throw new Error("OpenAI returned no structured output.");
  }

  return JSON.parse(outputText) as ProcessedPitchSchema;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await request.json()) as ProcessRequest;
    const content = normalizeScrapedContent(body.scrapedContent ?? body.customInput ?? "");
    const sourceBrandColors = [
      ...(body.brandColors ?? []),
      ...(content.branding.colors ?? []),
    ].filter(Boolean);

    if (!content.markdown && !body.customInput) {
      return jsonResponse(
        { error: "scrapedContent markdown or customInput is required." },
        { status: 400 },
      );
    }

    const schema = await callOpenAI(buildPrompt(content, sourceBrandColors));

    return jsonResponse({
      success: true,
      model: MODEL,
      schema,
      recommendedTemplate: schema.recommendedTemplate,
      brandColors: sourceBrandColors.slice(0, 4),
      notes: schema.notes,
    });
  } catch (error) {
    return jsonResponse(
      {
        error: error instanceof Error ? error.message : "Unexpected AI processing failure.",
      },
      { status: 500 },
    );
  }
});
