export type ProcessRequest = {
  scrapedContent?: {
    markdown?: string;
    html?: string;
    metadata?: Record<string, unknown>;
    links?: string[];
    images?: string[];
    branding?: {
      colors?: string[];
      logo?: string | null;
      favicon?: string | null;
    };
  } | string;
  brandColors?: string[];
  customInput?: string;
  creativeBrief?: string;
  prompt?: string;
  existingCode?: string;
  companyName?: string;
  originalUrl?: string;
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

export type StreamEvent =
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
        code?: string;
        brandColors: string[];
        notes: string[];
      };
    }
  | {
      type: "error";
      message: string;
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
const CREATIVE_BRIEF_MODEL = "gpt-5.4";
const CODE_MODEL = "gpt-5.4";
const TARGET_RENDERER_FILENAME = "components/public-preview-renderer.tsx";

export const PROCESS_STREAM_HEADERS = {
  "Content-Type": "application/x-ndjson; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
};

function normalizeScrapedContent(input: ProcessRequest["scrapedContent"]) {
  if (!input) {
    return {
      markdown: "",
      html: "",
      metadata: {},
      links: [],
      images: [],
      branding: { colors: [] as string[], logo: null as string | null },
    };
  }

  if (typeof input === "string") {
    return {
      markdown: input,
      html: "",
      metadata: {},
      links: [],
      images: [],
      branding: { colors: [] as string[], logo: null as string | null },
    };
  }

  return {
    markdown: input.markdown ?? "",
    html: input.html ?? "",
    metadata: input.metadata ?? {},
    links: input.links ?? [],
    images: input.images ?? [],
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
    `Source images found: ${content.images.length}`,
    `Brand asset available: ${content.branding.logo ? "yes" : "no"}`,
  ].join("\n");
}

export function buildCreativeBriefRequest(
  body: ProcessRequest,
) {
  const content = normalizeScrapedContent(body.scrapedContent ?? body.customInput ?? "");
  const brandColors = [
    ...(body.brandColors ?? []),
    ...(content.branding.colors ?? []),
  ].filter(Boolean);
  const designPreferences = body.designPreferences;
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

Source images:
${JSON.stringify(content.images.slice(0, 12), null, 2)}

Source content:
${trimLargeInput(content.markdown)}
`;
}

function buildLandingPageCodePrompt(creativeBrief: string) {
  return `
Build the landing page as complete React + TypeScript TSX code.
Return code only. No markdown fences. No explanation. No notes before or after the code.

Hard requirements:
- output a full TSX module
- export a default React component
- the component name should be GeneratedLandingPage
- write code that can run inside this preview runtime
- use React + TypeScript, shadcn/ui-style components, Tailwind utility classes, lucide-react, and framer-motion
- do not import arbitrary project files
- do not return plain English creative direction
- do not return JSON

Component contract:
- default export function GeneratedLandingPage({ preview, profile, scope })
- use Tailwind-style utility classes for styling
- prefer shadcn/ui-style imports and patterns for composable UI blocks
- allowed imports are only:
  - react
  - framer-motion
  - lucide-react
  - "@/components/ui/button"
  - "@/components/ui/card"
  - "@/components/ui/input"
  - "@/components/ui/textarea"
  - "@/components/ui/accordion"
  - "@/components/ui/badge"
  - "@/lib/utils"
- do not import anything else
- you may also use the runtime scope passed in props
- keep everything self-contained in one file

Content rules:
- stay grounded in the creative brief
- do not invent business facts that are not supported by the brief
- if a detail is missing, handle it elegantly in the UI instead of making it up
- when the brief includes source image urls from the original website, use them in the layout instead of generic placeholders
- build the composition around those real images where it improves the page
- use standard img tags for source images and keep alt text grounded in the business context

Creative brief:
${creativeBrief}
`;
}

function buildPromptUpdateCodePrompt(body: ProcessRequest) {
  const prompt = body.prompt?.trim();
  const existingCode = body.existingCode?.trim();

  if (!prompt) {
    throw new Error("prompt is required.");
  }

  if (!existingCode) {
    throw new Error("existingCode is required.");
  }

  const designPreferences = body.designPreferences;

  return `
You are updating an existing React + TypeScript landing page implementation.
Return the full updated code only. Do not wrap it in markdown fences. Do not add commentary.

Project context:
- Company: ${body.companyName?.trim() || "unknown"}
- Original URL: ${body.originalUrl?.trim() || "unknown"}
- Palette: ${designPreferences?.paletteName ?? "not provided"}
- Typography: ${designPreferences?.fontFamilyName ?? "not provided"}
- Design philosophy: ${designPreferences?.designPhilosophyName ?? "not provided"}
- Motion principle: ${designPreferences?.motionPrincipleName ?? "not provided"}
- User notes: ${designPreferences?.userNotes?.trim() || "none"}

User change request:
${prompt}

Requirements:
- preserve any strong visual direction already present unless the user explicitly asks to change it
- keep the result compatible with the existing project structure
- keep the implementation in React + TypeScript using shadcn/ui-style components, Tailwind utility classes, lucide-react, and framer-motion
- allowed imports are only: react, framer-motion, lucide-react, "@/components/ui/button", "@/components/ui/card", "@/components/ui/input", "@/components/ui/textarea", "@/components/ui/accordion", "@/components/ui/badge", "@/lib/utils"
- return complete code, not a diff
- do not invent business facts that were not provided

Current code:
${existingCode}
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

async function callOpenAIForText(prompt: string, model = CREATIVE_BRIEF_MODEL) {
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
      model,
      temperature: 0.2,
      max_output_tokens: 20000,
      truncation: "disabled",
      input: [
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
    const incompleteDetails =
      payload.incomplete_details && typeof payload.incomplete_details === "object"
        ? JSON.stringify(payload.incomplete_details)
        : "none";
    throw new Error(`OpenAI returned an empty response. status: ${status}. incomplete_details: ${incompleteDetails}`);
  }

  return outputText.trim();
}

function stripCodeFences(value: string) {
  return value
    .replace(/^```(?:tsx|ts|jsx|js)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function looksLikeGeneratedCode(value: string) {
  const normalized = value.trim();
  return (
    /export\s+default/.test(normalized) ||
    /function\s+GeneratedLandingPage/.test(normalized) ||
    /const\s+GeneratedLandingPage\s*=/.test(normalized)
  );
}

function hasBalancedPairs(value: string, openChar: string, closeChar: string) {
  let depth = 0;
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inTemplate = false;
  let escaped = false;

  for (const char of value) {
    if (escaped) {
      escaped = false;
      continue;
    }

    if (char === "\\") {
      escaped = true;
      continue;
    }

    if (!inDoubleQuote && !inTemplate && char === "'") {
      inSingleQuote = !inSingleQuote;
      continue;
    }

    if (!inSingleQuote && !inTemplate && char === "\"") {
      inDoubleQuote = !inDoubleQuote;
      continue;
    }

    if (!inSingleQuote && !inDoubleQuote && char === "`") {
      inTemplate = !inTemplate;
      continue;
    }

    if (inSingleQuote || inDoubleQuote || inTemplate) {
      continue;
    }

    if (char === openChar) {
      depth += 1;
    } else if (char === closeChar) {
      depth -= 1;
      if (depth < 0) {
        return false;
      }
    }
  }

  return depth === 0 && !inSingleQuote && !inDoubleQuote && !inTemplate;
}

function looksCompleteEnoughForRuntime(value: string) {
  const normalized = value.trim();
  if (!looksLikeGeneratedCode(normalized)) return false;
  if (!hasBalancedPairs(normalized, "{", "}")) return false;
  if (!hasBalancedPairs(normalized, "(", ")")) return false;
  if (!hasBalancedPairs(normalized, "[", "]")) return false;

  return (
    /export\s+default\s+GeneratedLandingPage/.test(normalized) ||
    /export\s+default\s+function\s+GeneratedLandingPage/.test(normalized) ||
    /return\s*\(/.test(normalized) ||
    /return\s+[A-Z_a-z<]/.test(normalized)
  );
}

async function callOpenAIForCode(prompt: string) {
  const firstPass = stripCodeFences(await callOpenAIForText(prompt, CODE_MODEL));
  if (looksCompleteEnoughForRuntime(firstPass)) {
    return firstPass;
  }

  const retryPrompt = `${prompt}

Your previous response was invalid because it did not return complete runnable TSX component code.
Try again and return only the full React + TypeScript TSX module for GeneratedLandingPage using shadcn/ui-style components, Tailwind utility classes, lucide-react, and framer-motion.
The module must be complete, with balanced brackets and a finished default export.`;
  const secondPass = stripCodeFences(await callOpenAIForText(retryPrompt, CODE_MODEL));

  if (!looksCompleteEnoughForRuntime(secondPass)) {
    throw new Error("OpenAI returned incomplete landing page code.");
  }

  return secondPass;
}

export async function generateCreativeBrief(body: ProcessRequest) {
  const content = normalizeScrapedContent(body.scrapedContent ?? body.customInput ?? "");
  const sourceBrandColors = [
    ...(body.brandColors ?? []),
    ...(content.branding.colors ?? []),
  ].filter(Boolean);

  if (!content.markdown && !body.customInput) {
    throw new Error("scrapedContent markdown or customInput is required.");
  }

  const creativeBriefRequest = buildCreativeBriefRequest(body);
  const creativeBrief = await callOpenAIForText(creativeBriefRequest, CREATIVE_BRIEF_MODEL);

  return {
    success: true as const,
    model: CREATIVE_BRIEF_MODEL,
    creativeBriefRequest,
    creativeBrief,
    brandColors: sourceBrandColors.slice(0, 4),
    notes: [] as string[],
  };
}

export async function generateLandingPageFromBrief(body: ProcessRequest) {
  const creativeBrief = body.creativeBrief?.trim();
  if (!creativeBrief) {
    throw new Error("creativeBrief is required.");
  }

  const code = await callOpenAIForCode(buildLandingPageCodePrompt(creativeBrief));

  return {
    success: true as const,
    model: CODE_MODEL,
    creativeBriefRequest: "reused the saved creative brief from the previous step",
    creativeBrief,
    code,
    brandColors: [],
    notes: [],
  };
}

export async function updateLandingPageFromPrompt(body: ProcessRequest) {
  const prompt = body.prompt?.trim();
  const existingCode = body.existingCode?.trim();

  if (!prompt) {
    throw new Error("prompt is required.");
  }

  if (!existingCode) {
    throw new Error("existingCode is required.");
  }

  const code = await callOpenAIForText(buildPromptUpdateCodePrompt(body));

  return {
    success: true as const,
    model: CODE_MODEL,
    prompt,
    code,
    notes: [],
  };
}
