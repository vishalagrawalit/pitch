/// <reference path="../_shared/deno-types.d.ts" />

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import {
  processedPitchSchema,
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
  designPreferences?: {
    paletteName?: string;
    fontFamilyName?: string;
    designPhilosophyName?: string;
    cursorDesignName?: string;
    motionPrincipleName?: string;
    userNotes?: string;
  };
  stream?: boolean;
};

const CURSOR_PROMPT_OPTIONS = [
  "Soft Glow: subtle glow and smooth trailing motion.",
  "Magnetic Ring: ring cursor that pulls toward interactive elements.",
  "Minimal Dot: small precise dot with tiny hover expansion.",
  "Glass Orbit: soft ring with a frosted hover state around targets.",
  "Trailing Comet: small head with a light trail that follows movement.",
  "Snap Outline: quick outline that locks onto interactive blocks.",
  "Soft Square: rounded-square cursor for graphic layouts and cards.",
  "Halo Pulse: subtle pulsing glow for high-end motion systems.",
  "Magnetic Fill: cursor gently fills buttons and chips on hover.",
  "Editorial Underline: underline-led hover accent for text-heavy pages.",
  "Pixel Blink: tiny digital cursor with blinking hover feedback.",
  "Ripple Dot: minimal dot with expanding ripples on interaction.",
] as const;

const OPENAI_API_URL = "https://api.openai.com/v1/responses";
const MODEL = "gpt-5-mini";
const TARGET_RENDERER_FILENAME = "components/public-preview-renderer.tsx";
const STREAM_HEADERS = {
  ...corsHeaders,
  "Content-Type": "application/x-ndjson; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
};

type StreamEvent =
  | {
      type: "status";
      stage: "brief_request" | "creative_brief" | "code_preview" | "structured_schema" | "complete";
      message: string;
    }
  | {
      type: "creativeBriefRequest";
      value: string;
    }
  | {
      type: "creativeBrief";
      value: string;
    }
  | {
      type: "previewCodeChunk";
      value: string;
    }
  | {
      type: "result";
      payload: {
        success: true;
        model: string;
        creativeBriefRequest: string;
        creativeBrief: string;
        schema: ProcessedPitchSchema;
        brandColors: string[];
        notes: string[];
      };
    }
  | {
      type: "error";
      message: string;
    };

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

function formatCompanyBlock(content: ReturnType<typeof normalizeScrapedContent>) {
  const metadata = content.metadata ?? {};
  const title = typeof metadata.title === "string" ? metadata.title : "Unknown company";
  const description =
    typeof metadata.description === "string"
      ? metadata.description
      : typeof metadata.ogDescription === "string"
        ? metadata.ogDescription
        : "No summary found in the source.";

  return [
    `Name: ${title}`,
    `Website summary: ${description}`,
    `Source links found: ${content.links.length}`,
    `Brand asset available: ${content.branding.logo ? "yes" : "no"}`,
  ].join("\n");
}

function buildCreativeBriefRequest(
  content: ReturnType<typeof normalizeScrapedContent>,
  brandColors: string[],
  designPreferences?: ProcessRequest["designPreferences"],
) {
  const randomCursorDesign =
    designPreferences?.cursorDesignName ??
    CURSOR_PROMPT_OPTIONS[Math.floor(Math.random() * CURSOR_PROMPT_OPTIONS.length)];

  return `
You are writing a world-class creative direction prompt for a premium landing page.
You are building an Awwwards Site of the Year winner for 2027.
Build this. Make it feel like the future already happened.

Your job:
- produce a detailed prompt in the exact tagged structure below
- make it feel like an "Awwwards Site of the Year winner for 2027"
- tailor it to the business content and the user-selected design choices
- stay grounded in the source material
- this brief will be consumed by ${TARGET_RENDERER_FILENAME}, so keep decisions compatible with that renderer's structured landing page system

Do not invent case studies, stats, testimonials, team members, founders, pricing, or guarantees.
If something is missing, explicitly say it is not available and describe how the design should handle that absence.

Return plain text only. Do not return JSON. Do not add commentary before or after the prompt.

Required structure:
<company></company>
<design_philosophy></design_philosophy>
<color_system></color_system>
<typography></typography>
<cursor_design></cursor_design>
<hero_section></hero_section>
<services_section></services_section>
<case_studies_section></case_studies_section>
<stats_section></stats_section>
<philosophy_section></philosophy_section>
<contact_section></contact_section>
<footer></footer>
<global_interactions></global_interactions>
<motion_principles></motion_principles>
<technical_architecture></technical_architecture>
<quality_checklist></quality_checklist>
<build_directive></build_directive>

Creative standard:
- premium, obsessive, publication-worthy, zero-generic
- detailed like a senior creative director writing for a top-tier design/dev team
- use the user's selected palette, font, philosophy, and motion choices as hard constraints
- use the provided random cursor direction as a hard constraint
- make each section exhaustive and visually specific
- in <build_directive>, explicitly instruct the next model to build the landing page from this brief
- in <build_directive>, explicitly say not to use a predefined template
- in <build_directive>, explicitly say to generate a unique structure, section rhythm, and visual composition for this business
- in <build_directive>, include the exact lines:
  - "You are building an Awwwards Site of the Year winner for 2027."
  - "Build this. Make it feel like the future already happened."

Business source:
<source_business>
${formatCompanyBlock(content)}
</source_business>

User-selected design input:
<selected_design>
Palette: ${designPreferences?.paletteName ?? "not provided"}
Colors: ${brandColors.length ? brandColors.join(", ") : "none"}
Typography: ${designPreferences?.fontFamilyName ?? "not provided"}
Design philosophy: ${designPreferences?.designPhilosophyName ?? "not provided"}
Random cursor design: ${randomCursorDesign}
Motion principle: ${designPreferences?.motionPrincipleName ?? "not provided"}
Extra user notes: ${designPreferences?.userNotes?.trim() ? designPreferences.userNotes.trim() : "none"}
</selected_design>

Source metadata:
${JSON.stringify(content.metadata, null, 2)}

Source links:
${JSON.stringify(content.links.slice(0, 40), null, 2)}

Source content:
${trimLargeInput(content.markdown)}
`;
}

function buildStructuredPrompt(creativeBrief: string) {
  return `
You are turning a creative brief into the JSON blueprint for a bespoke landing page in Pitch.
The JSON will be rendered by ${TARGET_RENDERER_FILENAME}.

Below is the creative brief for the landing page:
${creativeBrief}

Treat the <build_directive> section inside the brief as the primary instruction for how the page should be generated.

Using that brief, especially the <build_directive>, output valid JSON matching the provided schema.

Rules:
- this is not a predefined template selection task
- build a one-off landing page system that feels custom to this business
- optimize for the fields and section system expected by ${TARGET_RENDERER_FILENAME}
- decide the page rhythm, section order, visual system, and section variants from the brief
- follow the <build_directive> as the source of truth for page generation intent
- stay grounded in the source-backed parts of the brief
- do not invent pricing, testimonials, case studies, founders, guarantees, or stats
- if something is missing, reflect that in notes
- make the hero feel premium and visually specific
- output 4 to 7 sections total
- each section should have a clear role and distinct feel
- preserve obvious contact details from the brief when available
- map the selected font choices into the typography fields when the brief provides them
- confidence must be between 0 and 1
`;
}

function summarizeTagContent(creativeBrief: string, tag: string, fallback: string) {
  const match = creativeBrief.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, "i"));
  if (!match) return fallback;

  return match[1]
    .replace(/\s+/g, " ")
    .replace(/["`]/g, "'")
    .trim()
    .slice(0, 220) || fallback;
}

function escapeTemplateString(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
}

function buildStreamingPreviewCode(creativeBrief: string) {
  const company = summarizeTagContent(creativeBrief, "company", "A premium service business");
  const design = summarizeTagContent(
    creativeBrief,
    "design_philosophy",
    "A premium visual system with distinct rhythm and restrained confidence.",
  );
  const colors = summarizeTagContent(
    creativeBrief,
    "color_system",
    "High-contrast neutrals with a precise accent color and soft supporting tones.",
  );
  const hero = summarizeTagContent(
    creativeBrief,
    "hero_section",
    "A cinematic hero with a strong headline, clear proof points, and a decisive CTA.",
  );
  const services = summarizeTagContent(
    creativeBrief,
    "services_section",
    "Service cards with concise value statements and premium spacing.",
  );
  const contact = summarizeTagContent(
    creativeBrief,
    "contact_section",
    "A final CTA block that makes the next step obvious and low-friction.",
  );
  const motion = summarizeTagContent(
    creativeBrief,
    "motion_principles",
    "Motion should feel calm, cinematic, and supportive instead of noisy.",
  );

  return `"use client";

import { Button, Card, CardBody, Chip } from "@heroui/react";
import { motion } from "framer-motion";

export default function GeneratedLandingPage() {
  return (
    <main className="min-h-screen bg-[#08111f] text-white">
      {/* source direction: ${escapeTemplateString(company)} */}
      {/* design system: ${escapeTemplateString(design)} */}
      {/* color notes: ${escapeTemplateString(colors)} */}

      <section className="relative overflow-hidden px-6 py-24 md:px-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.18),transparent_48%)]" />
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="relative mx-auto max-w-6xl"
        >
          <Chip variant="flat" className="border border-white/15 bg-white/10 text-white">
            custom landing page concept
          </Chip>
          <h1 className="mt-6 max-w-4xl text-5xl font-semibold tracking-tight md:text-7xl">
            build a landing page that feels unmistakably bespoke.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-white/76">
            ${escapeTemplateString(hero)}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button color="primary" radius="full">book the walkthrough</Button>
            <Button radius="full" variant="bordered" className="border-white/20 text-white">
              see the concept
            </Button>
          </div>
        </motion.div>
      </section>

      <section className="px-6 pb-8 md:px-10">
        <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
          {["positioning", "services", "contact"].map((item, index) => (
            <Card key={item} className="border border-white/10 bg-white/6 text-white shadow-none">
              <CardBody className="gap-3 p-6">
                <p className="text-xs uppercase tracking-[0.24em] text-white/45">{item}</p>
                <p className="text-sm leading-7 text-white/72">
                  {index === 0
                    ? \`${escapeTemplateString(design)}\`
                    : index === 1
                      ? \`${escapeTemplateString(services)}\`
                      : \`${escapeTemplateString(contact)}\`}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>

      <section className="px-6 py-16 md:px-10">
        <div className="mx-auto max-w-6xl rounded-[32px] border border-white/10 bg-white/6 p-8">
          <p className="text-xs uppercase tracking-[0.24em] text-white/45">motion notes</p>
          <p className="mt-4 max-w-3xl text-base leading-8 text-white/76">
            ${escapeTemplateString(motion)}
          </p>
        </div>
      </section>
    </main>
  );
}
`;
}

function extractStructuredOutput(payload: Record<string, unknown>) {
  if (typeof payload.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text;
  }

  const outputItems = Array.isArray(payload.output) ? payload.output : [];

  for (const item of outputItems) {
    if (!item || typeof item !== "object") continue;

    const contentItems = Array.isArray((item as { content?: unknown[] }).content)
      ? ((item as { content: unknown[] }).content)
      : [];

    for (const content of contentItems) {
      if (!content || typeof content !== "object") continue;

      const candidate = content as {
        type?: string;
        text?: string;
        json?: unknown;
      };

      if (typeof candidate.text === "string" && candidate.text.trim()) {
        return candidate.text;
      }

      if (candidate.type === "output_json" && candidate.json) {
        return JSON.stringify(candidate.json);
      }
    }
  }

  return null;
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
              text: "You turn creative briefs into structured bespoke landing page systems.",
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

  const payload = (await response.json()) as Record<string, unknown>;
  if (!response.ok) {
    const errorPayload =
      payload.error && typeof payload.error === "object"
        ? (payload.error as { message?: string })
        : null;
    throw new Error(errorPayload?.message ?? "OpenAI request failed.");
  }

  const outputText = extractStructuredOutput(payload);
  if (!outputText) {
    const status = typeof payload.status === "string" ? payload.status : "unknown";
    throw new Error(`OpenAI returned no structured output. status: ${status}`);
  }

  return JSON.parse(outputText) as ProcessedPitchSchema;
}

async function callOpenAIForText(prompt: string) {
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
              text: "You write exhaustive premium creative briefs for high-end landing pages.",
            },
          ],
        },
        {
          role: "user",
          content: [{ type: "input_text", text: prompt }],
        },
      ],
    }),
  });

  const payload = (await response.json()) as Record<string, unknown>;
  if (!response.ok) {
    const errorPayload =
      payload.error && typeof payload.error === "object"
        ? (payload.error as { message?: string })
        : null;
    throw new Error(errorPayload?.message ?? "OpenAI creative brief request failed.");
  }

  const outputText = extractStructuredOutput(payload);
  if (!outputText) {
    const status = typeof payload.status === "string" ? payload.status : "unknown";
    throw new Error(`OpenAI returned no creative brief. status: ${status}`);
  }

  return outputText.trim();
}

function createStreamResponse(body: ProcessRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: StreamEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };

      try {
        const content = normalizeScrapedContent(body.scrapedContent ?? body.customInput ?? "");
        const sourceBrandColors = [
          ...(body.brandColors ?? []),
          ...(content.branding.colors ?? []),
        ].filter(Boolean);

        if (!content.markdown && !body.customInput) {
          throw new Error("scrapedContent markdown or customInput is required.");
        }

        send({
          type: "status",
          stage: "brief_request",
          message: "building the detailed request we send to openai",
        });

        const creativeBriefRequest = buildCreativeBriefRequest(
          content,
          sourceBrandColors,
          body.designPreferences,
        );

        send({ type: "creativeBriefRequest", value: creativeBriefRequest });
        send({
          type: "status",
          stage: "creative_brief",
          message: "openai is writing the long-form landing page brief",
        });

        const creativeBrief = await callOpenAIForText(creativeBriefRequest);

        send({ type: "creativeBrief", value: creativeBrief });
        send({
          type: "status",
          stage: "code_preview",
          message: "turning that brief into a live landing page code preview",
        });

        const previewCode = buildStreamingPreviewCode(creativeBrief);
        for (let index = 0; index < previewCode.length; index += 180) {
          send({
            type: "previewCodeChunk",
            value: previewCode.slice(index, index + 180),
          });
          await new Promise((resolve) => setTimeout(resolve, 20));
        }

        send({
          type: "status",
          stage: "structured_schema",
          message: "building the structured landing page data from the brief",
        });

        const schema = await callOpenAI(buildStructuredPrompt(creativeBrief));
        const payload = {
          success: true as const,
          model: MODEL,
          creativeBriefRequest,
          creativeBrief,
          schema,
          brandColors: sourceBrandColors.slice(0, 4),
          notes: schema.notes,
        };

        send({
          type: "status",
          stage: "complete",
          message: "landing page direction is ready",
        });
        send({ type: "result", payload });
      } catch (error) {
        send({
          type: "error",
          message: error instanceof Error ? error.message : "Unexpected AI processing failure.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: STREAM_HEADERS });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await request.json()) as ProcessRequest;
    if (body.stream) {
      return createStreamResponse(body);
    }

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

    const creativeBriefRequest = buildCreativeBriefRequest(
      content,
      sourceBrandColors,
      body.designPreferences,
    );

    const creativeBrief = await callOpenAIForText(creativeBriefRequest);

    const schema = await callOpenAI(buildStructuredPrompt(creativeBrief));

    return jsonResponse({
      success: true,
      model: MODEL,
      creativeBriefRequest,
      creativeBrief,
      schema,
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
