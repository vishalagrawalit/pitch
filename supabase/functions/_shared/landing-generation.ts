import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { jsonResponse } from "./cors.ts";

export type ProcessRequest = {
  previewId?: string;
  creativeBrief?: string;
};

type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type ArtifactRecord = {
  id: string;
  job_id: string;
  step: string;
  step_label: string;
  slot_index: number;
  target_step: string;
  status: StageStatus;
  prompt_input: string | null;
  output_text: string | null;
  validator_result: Json;
  retry_count: number;
  duration_ms: number | null;
  error_message: string | null;
  metadata: Json;
  started_at: string | null;
  completed_at: string | null;
  updated_at: string;
};

type JobRecord = {
  id: string;
  preview_id: string;
  user_id: string;
  runtime_contract_version: string;
  status: JobStatus;
  current_stage: string;
  progress_summary: Json;
  repair_count: number;
  failure_message: string | null;
  started_at: string | null;
  completed_at: string | null;
};

type PreviewRecord = {
  id: string;
  user_id: string;
  client_name: string;
  original_url: string;
  scraped_content: Json | null;
  style_brief: string | null;
  brand_colors: Json | null;
  generated_landing_page_code: string | null;
};

type RuntimeContractRecord = {
  id: string;
  version: string;
  contract_text: string;
  source_model: string | null;
};

type StageStatus = "pending" | "running" | "completed" | "failed" | "skipped";
type JobStatus =
  | "queued"
  | "planning"
  | "generating_sections"
  | "assembling"
  | "retrying"
  | "polishing"
  | "partial"
  | "complete"
  | "failed";

type RuntimeContractArtifact = {
  version: string;
  rules: string[];
  allowedImports: string[];
  forbiddenImports: string[];
  assemblyRules: string[];
  forbiddenPatterns: string[];
  repairGuardrails: string[];
};

type PagePlanSection = {
  id: string;
  label: string;
  fileName: string;
  componentName: string;
  purpose: string;
  required: boolean;
};

type PagePlanArtifact = {
  pageTitle: string;
  summary: string;
  sections: PagePlanSection[];
  compactBuildContext: {
    brand_core: string[];
    visual_direction: string[];
    layout_system: string[];
    motion_system: string[];
    tone_rules: string[];
    fact_bank: string[];
    do_not_invent: string[];
    section_specific_notes: Array<{
      sectionId: string;
      notes: string[];
    }>;
  };
};

type RepairArtifact = {
  targetStep: string;
  repairedOutput: string;
  validationNotes: string[];
};

type StageView = {
  stepNumber: number;
  stepKey: string;
  label: string;
  status: StageStatus;
  startedAt: string | null;
  completedAt: string | null;
  errorMessage?: string;
};

type JobSnapshot = {
  jobId: string;
  previewId: string;
  status: JobStatus;
  currentStage: string;
  stages: StageView[];
  latestCode: string | null;
  failureMessage: string | null;
};

type ValidatorResult = {
  ok: boolean;
  errors: string[];
  normalizedOutput?: string;
  parsedJson?: unknown;
};

const OPENAI_API_URL = "https://api.openai.com/v1/responses";
const MODEL = "gpt-5.4";
const RUNTIME_CONTRACT_VERSION = "v1";
const MAX_SECTION_SLOTS = 7;
const STAGE_DEFINITIONS = [
  { stepNumber: 0, stepKey: "prompt_0", label: "Runtime contract" },
  { stepNumber: 1, stepKey: "prompt_1", label: "Page plan" },
  { stepNumber: 2, stepKey: "prompt_2", label: "Section 1" },
  { stepNumber: 3, stepKey: "prompt_3", label: "Section 2" },
  { stepNumber: 4, stepKey: "prompt_4", label: "Section 3" },
  { stepNumber: 5, stepKey: "prompt_5", label: "Section 4" },
  { stepNumber: 6, stepKey: "prompt_6", label: "Section 5" },
  { stepNumber: 7, stepKey: "prompt_7", label: "Section 6" },
  { stepNumber: 8, stepKey: "prompt_8", label: "Section 7" },
  { stepNumber: 9, stepKey: "prompt_9", label: "Assembly" },
  { stepNumber: 10, stepKey: "prompt_10", label: "Repair" },
  { stepNumber: 11, stepKey: "prompt_11", label: "Polish" },
] as const;
const STAGE_KEY_TO_LABEL = Object.fromEntries(STAGE_DEFINITIONS.map((stage) => [stage.stepKey, stage.label]));
const ALLOWED_IMPORTS = [
  "react",
  "framer-motion",
  "lucide-react",
  "@/components/ui/button",
  "@/components/ui/card",
  "@/components/ui/input",
  "@/components/ui/textarea",
  "@/components/ui/accordion",
  "@/components/ui/badge",
  "@/lib/utils",
] as const;
const FORBIDDEN_IMPORT_PATTERNS = ["@/app/", "@/lib/supabase", "next/"];
const FORBIDDEN_IMPORT_SPECIFIERS = ["fs", "path", "process", "child_process"];

function getEnv(name: string) {
  return Deno.env.get(name) ?? "";
}

function createUserClient(authHeader: string) {
  return createClient(getEnv("SUPABASE_URL"), getEnv("SUPABASE_ANON_KEY"), {
    global: { headers: { Authorization: authHeader } },
  });
}

function createAdminClient() {
  return createClient(getEnv("SUPABASE_URL"), getEnv("SUPABASE_SERVICE_ROLE_KEY"));
}

function nowIso() {
  return new Date().toISOString();
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stripCodeFences(value: string) {
  return value
    .replace(/^```(?:tsx|ts|jsx|js|json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function normalizeText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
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
      const candidate = content as { text?: string; json?: unknown };
      if (typeof candidate.text === "string" && candidate.text.trim()) {
        return candidate.text;
      }
      if (candidate.json) {
        return JSON.stringify(candidate.json);
      }
    }
  }

  return null;
}

async function callOpenAI(prompt: string) {
  const apiKey = getEnv("OPENAI_API_KEY");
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
    throw new Error(errorPayload?.message ?? "OpenAI request failed.");
  }

  const output = extractStructuredOutput(payload);
  if (!output) {
    throw new Error("OpenAI returned an empty response.");
  }

  return stripCodeFences(output);
}

function normalizeScrapedContent(value: Json | null) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {
      markdown: "",
      metadata: {},
      links: [] as string[],
    };
  }

  const record = value as Record<string, unknown>;
  return {
    markdown: normalizeText(record.markdown),
    metadata: (record.metadata && typeof record.metadata === "object" && !Array.isArray(record.metadata)
      ? record.metadata
      : {}) as Record<string, unknown>,
    links: Array.isArray(record.links) ? record.links.filter((item): item is string => typeof item === "string") : [],
  };
}

function compactJson(value: unknown) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function trimLargeInput(value: string, limit = 12000) {
  return value.length > limit ? `${value.slice(0, limit)}\n\n[truncated]` : value;
}

function inferCompanySummary(preview: PreviewRecord) {
  const scraped = normalizeScrapedContent(preview.scraped_content);
  const metadata = scraped.metadata;
  const title =
    typeof metadata.title === "string" && metadata.title.trim()
      ? metadata.title.trim()
      : preview.client_name;
  const description =
    typeof metadata.description === "string" && metadata.description.trim()
      ? metadata.description.trim()
      : typeof metadata.ogDescription === "string" && metadata.ogDescription.trim()
        ? metadata.ogDescription.trim()
        : `Landing page for ${preview.client_name}.`;

  return {
    title,
    description,
    sourceText: trimLargeInput(scraped.markdown),
    metadata: compactJson(metadata),
    links: compactJson(scraped.links.slice(0, 30)),
    brandColors: Array.isArray(preview.brand_colors) ? preview.brand_colors.map((item) => String(item)) : [],
  };
}

function extractJsonObject(raw: string) {
  const trimmed = stripCodeFences(raw);
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Expected a JSON object.");
  }

  return trimmed.slice(start, end + 1);
}

function validateRuntimeContract(output: string): ValidatorResult {
  try {
    const parsed = JSON.parse(extractJsonObject(output)) as RuntimeContractArtifact;
    const errors: string[] = [];
    if (!parsed.version) errors.push("version is required");
    if (!Array.isArray(parsed.allowedImports) || parsed.allowedImports.length === 0) {
      errors.push("allowedImports must be a non-empty array");
    }
    if (!Array.isArray(parsed.forbiddenImports)) errors.push("forbiddenImports must be an array");
    if (!Array.isArray(parsed.rules) || parsed.rules.length < 4) errors.push("rules must have at least 4 items");

    return {
      ok: errors.length === 0,
      errors,
      normalizedOutput: JSON.stringify(parsed, null, 2),
      parsedJson: parsed,
    };
  } catch (error) {
    return {
      ok: false,
      errors: [error instanceof Error ? error.message : "invalid runtime contract json"],
    };
  }
}

function validatePagePlan(output: string): ValidatorResult {
  try {
    const parsed = JSON.parse(extractJsonObject(output)) as PagePlanArtifact;
    const errors: string[] = [];
    if (!parsed.pageTitle?.trim()) errors.push("pageTitle is required");
    if (!parsed.compactBuildContext || typeof parsed.compactBuildContext !== "object") {
      errors.push("compactBuildContext is required");
    } else {
      const context = parsed.compactBuildContext;
      const requiredKeys = [
        "brand_core",
        "visual_direction",
        "layout_system",
        "motion_system",
        "tone_rules",
        "fact_bank",
        "do_not_invent",
        "section_specific_notes",
      ] as const;

      for (const key of requiredKeys) {
        if (!(key in context)) {
          errors.push(`compactBuildContext.${key} is required`);
        }
      }

      const arrayKeys = [
        "brand_core",
        "visual_direction",
        "layout_system",
        "motion_system",
        "tone_rules",
        "fact_bank",
        "do_not_invent",
      ] as const;

      for (const key of arrayKeys) {
        if (!Array.isArray(context[key]) || context[key].length === 0) {
          errors.push(`compactBuildContext.${key} must be a non-empty array`);
        }
      }

      if (!Array.isArray(context.section_specific_notes)) {
        errors.push("compactBuildContext.section_specific_notes must be an array");
      }
    }
    if (!Array.isArray(parsed.sections)) {
      errors.push("sections must be an array");
    } else {
      if (parsed.sections.length === 0) errors.push("at least one section is required");
      if (parsed.sections.length > MAX_SECTION_SLOTS) errors.push("sections must not exceed seven slots");
      const seenIds = new Set<string>();
      parsed.sections.forEach((section, index) => {
        if (!section.id?.trim()) errors.push(`section ${index + 1} id is required`);
        if (!section.componentName?.trim()) errors.push(`section ${index + 1} componentName is required`);
        if (!section.fileName?.trim()) errors.push(`section ${index + 1} fileName is required`);
        if (!section.label?.trim()) errors.push(`section ${index + 1} label is required`);
        if (section.id && seenIds.has(section.id)) errors.push(`section id ${section.id} must be unique`);
        if (section.id) seenIds.add(section.id);
      });

      if (Array.isArray(parsed.compactBuildContext?.section_specific_notes)) {
        parsed.compactBuildContext.section_specific_notes.forEach((entry, index) => {
          if (!entry.sectionId?.trim()) {
            errors.push(`section_specific_notes ${index + 1} sectionId is required`);
          } else if (!seenIds.has(entry.sectionId)) {
            errors.push(`section_specific_notes ${index + 1} sectionId must match a section`);
          }

          if (!Array.isArray(entry.notes) || entry.notes.length === 0) {
            errors.push(`section_specific_notes ${index + 1} notes must be a non-empty array`);
          }
        });
      }
    }

    return {
      ok: errors.length === 0,
      errors,
      normalizedOutput: JSON.stringify(parsed, null, 2),
      parsedJson: parsed,
    };
  } catch (error) {
    return {
      ok: false,
      errors: [error instanceof Error ? error.message : "invalid page plan json"],
    };
  }
}

function checkAllowedImports(code: string) {
  const imports = [...code.matchAll(/from\s+["']([^"']+)["']/g)].map((match) => match[1]);
  const errors: string[] = [];

  for (const importPath of imports) {
    if (!ALLOWED_IMPORTS.includes(importPath as (typeof ALLOWED_IMPORTS)[number])) {
      errors.push(`import ${importPath} is not allowed`);
    }
  }

  for (const pattern of FORBIDDEN_IMPORT_PATTERNS) {
    if (code.includes(pattern)) {
      errors.push(`forbidden import pattern detected: ${pattern}`);
    }
  }

  for (const importSpecifier of FORBIDDEN_IMPORT_SPECIFIERS) {
    if (imports.includes(importSpecifier)) {
      errors.push(`forbidden import detected: ${importSpecifier}`);
    }
  }

  return errors;
}

function validateSectionOutput(output: string, section: PagePlanSection): ValidatorResult {
  const code = stripCodeFences(output);
  const errors: string[] = [];
  if (!code.includes(`export function ${section.componentName}`)) {
    errors.push(`expected named export ${section.componentName}`);
  }
  if (!code.includes("return")) {
    errors.push("section component must return JSX");
  }
  errors.push(...checkAllowedImports(code));

  return {
    ok: errors.length === 0,
    errors,
    normalizedOutput: code,
  };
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

    if (inSingleQuote || inDoubleQuote || inTemplate) continue;
    if (char === openChar) depth += 1;
    if (char === closeChar) depth -= 1;
    if (depth < 0) return false;
  }

  return depth === 0 && !inSingleQuote && !inDoubleQuote && !inTemplate;
}

function validateAssemblyOutput(output: string): ValidatorResult {
  const code = stripCodeFences(output);
  const errors: string[] = [];
  if (!/export\s+default\s+function\s+GeneratedLandingPage/.test(code)) {
    errors.push("expected default export function GeneratedLandingPage");
  }
  if (!hasBalancedPairs(code, "{", "}")) errors.push("unbalanced curly braces");
  if (!hasBalancedPairs(code, "(", ")")) errors.push("unbalanced parentheses");
  if (!hasBalancedPairs(code, "[", "]")) errors.push("unbalanced square brackets");
  errors.push(...checkAllowedImports(code));

  return {
    ok: errors.length === 0,
    errors,
    normalizedOutput: code,
  };
}

function validateRepairOutput(output: string): ValidatorResult {
  try {
    const parsed = JSON.parse(extractJsonObject(output)) as RepairArtifact;
    const errors: string[] = [];
    if (!parsed.targetStep?.trim()) errors.push("targetStep is required");
    if (!parsed.repairedOutput?.trim()) errors.push("repairedOutput is required");
    if (!Array.isArray(parsed.validationNotes)) errors.push("validationNotes must be an array");

    return {
      ok: errors.length === 0,
      errors,
      normalizedOutput: JSON.stringify(parsed, null, 2),
      parsedJson: parsed,
    };
  } catch (error) {
    return {
      ok: false,
      errors: [error instanceof Error ? error.message : "invalid repair json"],
    };
  }
}

function buildRuntimeContractPrompt() {
  return `
Create the shared runtime contract for a staged landing page codegen system.
Return JSON only. No markdown fences.

Required keys:
- version
- rules
- allowedImports
- forbiddenImports
- assemblyRules
- forbiddenPatterns
- repairGuardrails

Constraints:
- version must be "${RUNTIME_CONTRACT_VERSION}"
- allowedImports must exactly match this list:
${compactJson(ALLOWED_IMPORTS)}
- forbiddenImports must mention server-side, filesystem, next/server, and project-internal data imports
- rules must focus on a generated TSX module that exports default function GeneratedLandingPage({ preview, profile, scope })
- assemblyRules must explain how section components are assembled into one file
- forbiddenPatterns must include invented facts, env vars, api calls, and arbitrary project imports
- repairGuardrails must keep repairs small and preserve working code
`;
}

function buildPagePlanPrompt(preview: PreviewRecord, runtimeContract: RuntimeContractArtifact) {
  const summary = inferCompanySummary(preview);
  return `
Create the page plan for a staged landing page generator.
Return JSON only. No markdown fences.

Required output shape:
{
  "pageTitle": "string",
  "summary": "string",
  "compactBuildContext": {
    "brand_core": ["short bullets"],
    "visual_direction": ["short bullets"],
    "layout_system": ["short bullets"],
    "motion_system": ["short bullets"],
    "tone_rules": ["short bullets"],
    "fact_bank": ["verified facts only"],
    "do_not_invent": ["hard constraints"],
    "section_specific_notes": [
      {
        "sectionId": "matches one section id",
        "notes": ["slot-specific guidance"]
      }
    ]
  },
  "sections": [
    {
      "id": "short-kebab-id",
      "label": "human label",
      "fileName": "section-name.tsx",
      "componentName": "PascalCaseSectionName",
      "purpose": "what the section should do",
      "required": true
    }
  ]
}

Rules:
- include between 4 and 7 sections
- preserve a believable landing-page rhythm
- do not invent unsupported case studies, testimonials, or stats
- section ids must be unique
- component names must be unique
- at least 3 sections must be required
- the final section should usually be a contact or conversion-focused section
- compactBuildContext should be around 40-80 short lines total when pretty-printed
- keep each bullet concrete and compact
- fact_bank must only include verified facts
- section_specific_notes.sectionId must match a section id from sections

Runtime contract:
${compactJson(runtimeContract)}

Preview business:
Name: ${summary.title}
URL: ${preview.original_url}
Description: ${summary.description}
Brand colors: ${summary.brandColors.join(", ") || "none"}
Creative brief:
${preview.style_brief ?? ""}

Source metadata:
${summary.metadata}

Source links:
${summary.links}

Source text:
${summary.sourceText}
`;
}

function summarizeSectionCode(code: string | null) {
  const normalized = normalizeText(code);
  if (!normalized) return "";

  const compact = normalized
    .replace(/\s+/g, " ")
    .replace(/className=/g, " className=")
    .slice(0, 900);

  return compact;
}

function summarizePlan(plan: PagePlanArtifact) {
  return plan.sections.map((item, index) => ({
    slot: index + 1,
    id: item.id,
    label: item.label,
    purpose: item.purpose,
    required: item.required,
  }));
}

function getSectionSpecificNotes(plan: PagePlanArtifact, sectionId: string) {
  return (
    plan.compactBuildContext.section_specific_notes.find((entry) => entry.sectionId === sectionId)?.notes ?? []
  );
}

function buildSectionPromptWithContext(
  runtimeContract: RuntimeContractArtifact,
  plan: PagePlanArtifact,
  section: PagePlanSection,
  slotIndex: number,
  previousSectionContext: string | null,
) {
  const runtimeSummary = {
    version: runtimeContract.version,
    allowedImports: runtimeContract.allowedImports,
    assemblyRules: runtimeContract.assemblyRules.slice(0, 4),
    forbiddenPatterns: runtimeContract.forbiddenPatterns.slice(0, 6),
  };
  const planSummary = summarizePlan(plan);
  const compactBuildContext = {
    ...plan.compactBuildContext,
    section_specific_notes: getSectionSpecificNotes(plan, section.id),
  };

  return `
Write one landing page section as React + TypeScript TSX.
Return code only. No markdown fences.

You are generating slot ${slotIndex + 1} for this page plan.
Export a named component exactly as:
export function ${section.componentName}({ preview, profile, scope }: { preview: any; profile: any; scope: any })

Rules:
- use only these imports: ${ALLOWED_IMPORTS.join(", ")}
- keep the section self-contained
- no default export
- no data fetching
- no environment variables
- do not invent unsupported business facts
- if content is missing, use tasteful generic structure without fake specifics
- keep the section visually rich and production-ready
- visually connect to the prior section without repeating it

Runtime summary:
${compactJson(runtimeSummary)}

Page outline:
${compactJson(planSummary)}

Current section:
${compactJson(section)}

Previous completed section context:
${previousSectionContext ?? "none"}

Compact build context:
${compactJson(compactBuildContext)}
`;
}

function buildAssemblyPrompt(
  runtimeContract: RuntimeContractArtifact,
  plan: PagePlanArtifact,
  sectionOutputs: Array<{ section: PagePlanSection; output: string | null; status: StageStatus; error?: string | null }>,
) {
  return `
Assemble a single runnable TSX module for the landing page.
Return code only. No markdown fences.

Hard requirements:
- output a full TSX module
- default export must be function GeneratedLandingPage({ preview, profile, scope })
- use only these imports: ${ALLOWED_IMPORTS.join(", ")}
- preserve the planned section order
- when a section is missing or failed, render a graceful placeholder card instead of dropping the slot
- keep the result runnable in a preview iframe

Runtime contract:
${compactJson(runtimeContract)}

Page plan:
${compactJson({
    pageTitle: plan.pageTitle,
    summary: plan.summary,
    sections: summarizePlan(plan),
  })}

Compact build context:
${compactJson(plan.compactBuildContext)}

Section artifacts:
${compactJson(sectionOutputs)}
`;
}

function buildRepairPrompt(targetArtifact: ArtifactRecord) {
  return `
Repair a failed staged landing page generation artifact.
Return JSON only. No markdown fences.

Required output shape:
{
  "targetStep": "${targetArtifact.step}",
  "repairedOutput": "full repaired output as a string",
  "validationNotes": ["short notes"]
}

The repair must stay narrowly scoped to the validator errors.
Do not rewrite unrelated working content.

Target artifact metadata:
${compactJson({
    step: targetArtifact.step,
    label: targetArtifact.step_label,
    targetStep: targetArtifact.target_step,
    promptInput: targetArtifact.prompt_input,
    outputText: targetArtifact.output_text,
    validatorResult: targetArtifact.validator_result,
    errorMessage: targetArtifact.error_message,
  })}
`;
}

function buildPolishPrompt(
  preview: PreviewRecord,
  runtimeContract: RuntimeContractArtifact,
  plan: PagePlanArtifact,
  code: string,
) {
  return `
Polish this landing page TSX module without changing the page plan structure or section order.
Return code only. No markdown fences.

Allowed polish:
- import cleanup
- tiny consistency fixes
- prop wiring cleanup
- small presentation cleanup
- restoring global visual coherence from the full creative brief
- tightening section transitions, rhythm, and consistency without changing structure

Forbidden:
- replacing whole sections
- changing section order
- changing the default export contract
- inventing new business facts
- dropping required sections
- re-planning the page from scratch
- deleting working sections and rebuilding them wholesale

Runtime contract:
${compactJson(runtimeContract)}

Page plan:
${compactJson({
    pageTitle: plan.pageTitle,
    summary: plan.summary,
    sections: summarizePlan(plan),
  })}

Compact build context:
${compactJson(plan.compactBuildContext)}

Full creative brief:
${preview.style_brief ?? ""}

Current code:
${code}

Important:
- preserve the existing section order exactly
- preserve factual claims exactly unless you are removing unsupported wording
- make this feel like a final global creative-direction pass, not a rewrite
`;
}

async function upsertArtifact(
  admin: ReturnType<typeof createAdminClient>,
  payload: Partial<ArtifactRecord> & {
    job_id: string;
    step: string;
    step_label: string;
    slot_index?: number | null;
    target_step?: string;
  },
) {
  const { data, error } = await admin
    .from("landing_generation_artifacts")
    .upsert(
      {
        job_id: payload.job_id,
        step: payload.step,
        step_label: payload.step_label,
        slot_index: payload.slot_index ?? -1,
        target_step: payload.target_step ?? "",
        status: payload.status ?? "pending",
        prompt_input: payload.prompt_input ?? null,
        output_text: payload.output_text ?? null,
        validator_result: payload.validator_result ?? null,
        retry_count: payload.retry_count ?? 0,
        duration_ms: payload.duration_ms ?? null,
        error_message: payload.error_message ?? null,
        metadata: payload.metadata ?? {},
        started_at: payload.started_at ?? null,
        completed_at: payload.completed_at ?? null,
      },
      { onConflict: "job_id,step,slot_index,target_step" },
    )
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as ArtifactRecord;
}

async function updateJob(
  admin: ReturnType<typeof createAdminClient>,
  jobId: string,
  updates: Partial<JobRecord>,
) {
  const { data, error } = await admin
    .from("landing_generation_jobs")
    .update(updates)
    .eq("id", jobId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as JobRecord;
}

async function loadJobState(admin: ReturnType<typeof createAdminClient>, jobId: string) {
  const [{ data: jobData, error: jobError }, { data: artifactData, error: artifactError }] = await Promise.all([
    admin.from("landing_generation_jobs").select("*").eq("id", jobId).single(),
    admin
      .from("landing_generation_artifacts")
      .select("*")
      .eq("job_id", jobId)
      .order("step", { ascending: true })
      .order("slot_index", { ascending: true }),
  ]);

  if (jobError) throw new Error(jobError.message);
  if (artifactError) throw new Error(artifactError.message);

  return {
    job: jobData as JobRecord,
    artifacts: (artifactData as ArtifactRecord[] | null) ?? [],
  };
}

function getArtifact(
  artifacts: ArtifactRecord[],
  step: string,
  slotIndex?: number | null,
  targetStep = "",
) {
  return artifacts.find(
    (artifact) =>
      artifact.step === step &&
      artifact.slot_index === (slotIndex ?? -1) &&
      artifact.target_step === targetStep,
  );
}

async function ensureRuntimeContract(admin: ReturnType<typeof createAdminClient>) {
  const { data, error } = await admin
    .from("landing_runtime_contracts")
    .select("*")
    .eq("version", RUNTIME_CONTRACT_VERSION)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (data) return data as RuntimeContractRecord;

  const prompt = buildRuntimeContractPrompt();
  const rawOutput = await callOpenAI(prompt);
  const validation = validateRuntimeContract(rawOutput);
  if (!validation.ok) {
    throw new Error(validation.errors.join("; "));
  }

  const { data: inserted, error: insertError } = await admin
    .from("landing_runtime_contracts")
    .insert({
      version: RUNTIME_CONTRACT_VERSION,
      contract_text: validation.normalizedOutput,
      source_model: MODEL,
      updated_at: nowIso(),
    })
    .select("*")
    .single();

  if (insertError) throw new Error(insertError.message);
  return inserted as RuntimeContractRecord;
}

function parseRuntimeContract(contract: RuntimeContractRecord) {
  return JSON.parse(contract.contract_text) as RuntimeContractArtifact;
}

function parsePagePlan(artifact: ArtifactRecord) {
  return JSON.parse(artifact.output_text ?? "{}") as PagePlanArtifact;
}

async function runPrompt0(
  admin: ReturnType<typeof createAdminClient>,
  job: JobRecord,
) {
  const startedAt = nowIso();
  await upsertArtifact(admin, {
    job_id: job.id,
    step: "prompt_0",
    step_label: STAGE_KEY_TO_LABEL.prompt_0,
    status: "running",
    started_at: startedAt,
  });
  await updateJob(admin, job.id, {
    status: "planning",
    current_stage: "prompt_0",
    started_at: job.started_at ?? startedAt,
  });

  const runtime = await ensureRuntimeContract(admin);
  const parsed = parseRuntimeContract(runtime);

  await upsertArtifact(admin, {
    job_id: job.id,
    step: "prompt_0",
    step_label: STAGE_KEY_TO_LABEL.prompt_0,
    status: "completed",
    output_text: JSON.stringify(parsed, null, 2),
    validator_result: { ok: true, errors: [] },
    completed_at: nowIso(),
    started_at: startedAt,
  });

  return runtime;
}

async function runPrompt1(
  admin: ReturnType<typeof createAdminClient>,
  job: JobRecord,
  preview: PreviewRecord,
  runtimeContract: RuntimeContractArtifact,
) {
  const startedAt = Date.now();
  const prompt = buildPagePlanPrompt(preview, runtimeContract);

  await upsertArtifact(admin, {
    job_id: job.id,
    step: "prompt_1",
    step_label: STAGE_KEY_TO_LABEL.prompt_1,
    status: "running",
    prompt_input: prompt,
    started_at: nowIso(),
  });

  await updateJob(admin, job.id, {
    status: "planning",
    current_stage: "prompt_1",
  });

  try {
    const rawOutput = await callOpenAI(prompt);
    const validation = validatePagePlan(rawOutput);
    if (!validation.ok) {
      throw new Error(validation.errors.join("; "));
    }

    const output = validation.normalizedOutput ?? rawOutput;
    await upsertArtifact(admin, {
      job_id: job.id,
      step: "prompt_1",
      step_label: STAGE_KEY_TO_LABEL.prompt_1,
      status: "completed",
      prompt_input: prompt,
      output_text: output,
      validator_result: {
        ok: true,
        errors: [],
      },
      duration_ms: Date.now() - startedAt,
      started_at: nowIso(),
      completed_at: nowIso(),
    });
  } catch (error) {
    await upsertArtifact(admin, {
      job_id: job.id,
      step: "prompt_1",
      step_label: STAGE_KEY_TO_LABEL.prompt_1,
      status: "failed",
      prompt_input: prompt,
      output_text: null,
      validator_result: {
        ok: false,
        errors: [error instanceof Error ? error.message : "prompt 1 failed"],
      },
      duration_ms: Date.now() - startedAt,
      error_message: error instanceof Error ? error.message : "prompt 1 failed",
      started_at: nowIso(),
      completed_at: nowIso(),
    });
  }
}

async function runSectionPrompt(
  admin: ReturnType<typeof createAdminClient>,
  job: JobRecord,
  runtimeContract: RuntimeContractArtifact,
  plan: PagePlanArtifact,
  section: PagePlanSection,
  slotIndex: number,
  previousSectionContext: string | null,
) {
  const stepKey = `prompt_${slotIndex + 2}`;
  const startedAt = Date.now();
  const prompt = buildSectionPromptWithContext(
    runtimeContract,
    plan,
    section,
    slotIndex,
    previousSectionContext,
  );

  await upsertArtifact(admin, {
    job_id: job.id,
    step: stepKey,
    step_label: STAGE_KEY_TO_LABEL[stepKey as keyof typeof STAGE_KEY_TO_LABEL],
    slot_index: slotIndex,
    status: "running",
    prompt_input: prompt,
    started_at: nowIso(),
    metadata: {
      sectionId: section.id,
      componentName: section.componentName,
      previousSectionContext,
    },
  });

  try {
    const rawOutput = await callOpenAI(prompt);
    const validation = validateSectionOutput(rawOutput, section);
    if (!validation.ok) {
      throw new Error(validation.errors.join("; "));
    }

    await upsertArtifact(admin, {
      job_id: job.id,
      step: stepKey,
      step_label: STAGE_KEY_TO_LABEL[stepKey as keyof typeof STAGE_KEY_TO_LABEL],
      slot_index: slotIndex,
      status: "completed",
      prompt_input: prompt,
      output_text: validation.normalizedOutput ?? rawOutput,
      validator_result: { ok: true, errors: [] },
      duration_ms: Date.now() - startedAt,
      started_at: nowIso(),
      completed_at: nowIso(),
      metadata: {
        sectionId: section.id,
        componentName: section.componentName,
        previousSectionContext,
      },
    });
  } catch (error) {
    await upsertArtifact(admin, {
      job_id: job.id,
      step: stepKey,
      step_label: STAGE_KEY_TO_LABEL[stepKey as keyof typeof STAGE_KEY_TO_LABEL],
      slot_index: slotIndex,
      status: "failed",
      prompt_input: prompt,
      output_text: null,
      validator_result: {
        ok: false,
        errors: [error instanceof Error ? error.message : "section generation failed"],
      },
      retry_count: 0,
      duration_ms: Date.now() - startedAt,
      error_message: error instanceof Error ? error.message : "section generation failed",
      started_at: nowIso(),
      completed_at: nowIso(),
      metadata: {
        sectionId: section.id,
        componentName: section.componentName,
        previousSectionContext,
      },
    });
  }
}

async function runPrompt9(
  admin: ReturnType<typeof createAdminClient>,
  job: JobRecord,
  preview: PreviewRecord,
  runtimeContract: RuntimeContractArtifact,
  plan: PagePlanArtifact,
  artifacts: ArtifactRecord[],
) {
  const startedAt = Date.now();
  const sectionOutputs = plan.sections.map((section, slotIndex) => {
    const artifact = getArtifact(artifacts, `prompt_${slotIndex + 2}`, slotIndex);
    return {
      section,
      output: artifact?.output_text ?? null,
      status: artifact?.status ?? "pending",
      error: artifact?.error_message ?? null,
    };
  });
  const prompt = buildAssemblyPrompt(runtimeContract, plan, sectionOutputs);

  await upsertArtifact(admin, {
    job_id: job.id,
    step: "prompt_9",
    step_label: STAGE_KEY_TO_LABEL.prompt_9,
    status: "running",
    prompt_input: prompt,
    started_at: nowIso(),
  });

  await updateJob(admin, job.id, {
    status: "assembling",
    current_stage: "prompt_9",
  });

  try {
    const rawOutput = await callOpenAI(prompt);
    const validation = validateAssemblyOutput(rawOutput);
    if (!validation.ok) {
      throw new Error(validation.errors.join("; "));
    }

    const code = validation.normalizedOutput ?? rawOutput;
    await upsertArtifact(admin, {
      job_id: job.id,
      step: "prompt_9",
      step_label: STAGE_KEY_TO_LABEL.prompt_9,
      status: "completed",
      prompt_input: prompt,
      output_text: code,
      validator_result: { ok: true, errors: [] },
      duration_ms: Date.now() - startedAt,
      started_at: nowIso(),
      completed_at: nowIso(),
    });

    const { error } = await admin
      .from("client_previews")
      .update({
        generated_landing_page_code: code,
      })
      .eq("id", preview.id);

    if (error) throw new Error(error.message);

    await updateJob(admin, job.id, {
      status: "partial",
      current_stage: "prompt_9",
      progress_summary: {
        lastAssemblyAt: nowIso(),
      },
      failure_message: null,
    });
  } catch (error) {
    await upsertArtifact(admin, {
      job_id: job.id,
      step: "prompt_9",
      step_label: STAGE_KEY_TO_LABEL.prompt_9,
      status: "failed",
      prompt_input: prompt,
      output_text: null,
      validator_result: {
        ok: false,
        errors: [error instanceof Error ? error.message : "assembly failed"],
      },
      duration_ms: Date.now() - startedAt,
      error_message: error instanceof Error ? error.message : "assembly failed",
      started_at: nowIso(),
      completed_at: nowIso(),
    });
  }
}

function resolveTargetValidator(targetStep: string, targetArtifact: ArtifactRecord, plan: PagePlanArtifact | null) {
  if (targetStep === "prompt_0") return validateRuntimeContract;
  if (targetStep === "prompt_1") return validatePagePlan;
  if (targetStep === "prompt_9" || targetStep === "prompt_11") return validateAssemblyOutput;
  if (targetStep.startsWith("prompt_") && targetArtifact.slot_index >= 0 && plan) {
    const section = plan.sections[targetArtifact.slot_index];
    if (section) {
      return (output: string) => validateSectionOutput(output, section);
    }
  }

  return null;
}

async function runPrompt10(
  admin: ReturnType<typeof createAdminClient>,
  job: JobRecord,
  artifacts: ArtifactRecord[],
  plan: PagePlanArtifact | null,
) {
  const repairable = artifacts
    .filter((artifact) => artifact.status === "failed" && artifact.step !== "prompt_10" && artifact.retry_count < 1)
    .sort((left, right) => left.step.localeCompare(right.step))[0];

  if (!repairable) {
    return false;
  }

  const startedAt = Date.now();
  const prompt = buildRepairPrompt(repairable);
  await upsertArtifact(admin, {
    job_id: job.id,
    step: "prompt_10",
    step_label: STAGE_KEY_TO_LABEL.prompt_10,
    target_step: repairable.step,
    slot_index: repairable.slot_index,
    status: "running",
    prompt_input: prompt,
    started_at: nowIso(),
  });

  await updateJob(admin, job.id, {
    status: "retrying",
    current_stage: "prompt_10",
    repair_count: job.repair_count + 1,
  });

  try {
    const rawOutput = await callOpenAI(prompt);
    const repairValidation = validateRepairOutput(rawOutput);
    if (!repairValidation.ok) {
      throw new Error(repairValidation.errors.join("; "));
    }

    const repairArtifact = repairValidation.parsedJson as RepairArtifact;
    const targetValidator = resolveTargetValidator(repairable.step, repairable, plan);
    if (!targetValidator) {
      throw new Error(`no validator found for ${repairable.step}`);
    }

    const targetValidation = targetValidator(repairArtifact.repairedOutput);
    if (!targetValidation.ok) {
      throw new Error(targetValidation.errors.join("; "));
    }

    await upsertArtifact(admin, {
      job_id: job.id,
      step: "prompt_10",
      step_label: STAGE_KEY_TO_LABEL.prompt_10,
      target_step: repairable.step,
      slot_index: repairable.slot_index,
      status: "completed",
      prompt_input: prompt,
      output_text: JSON.stringify(repairArtifact, null, 2),
      validator_result: { ok: true, errors: [] },
      duration_ms: Date.now() - startedAt,
      started_at: nowIso(),
      completed_at: nowIso(),
    });

    await upsertArtifact(admin, {
      job_id: job.id,
      step: repairable.step,
      step_label: repairable.step_label,
      slot_index: repairable.slot_index,
      status: "completed",
      prompt_input: repairable.prompt_input,
      output_text: targetValidation.normalizedOutput ?? repairArtifact.repairedOutput,
      validator_result: { ok: true, errors: [] },
      retry_count: repairable.retry_count + 1,
      error_message: null,
      started_at: repairable.started_at,
      completed_at: nowIso(),
      metadata: repairable.metadata,
    });

    return true;
  } catch (error) {
    await upsertArtifact(admin, {
      job_id: job.id,
      step: "prompt_10",
      step_label: STAGE_KEY_TO_LABEL.prompt_10,
      target_step: repairable.step,
      slot_index: repairable.slot_index,
      status: "failed",
      prompt_input: prompt,
      output_text: null,
      validator_result: {
        ok: false,
        errors: [error instanceof Error ? error.message : "repair failed"],
      },
      error_message: error instanceof Error ? error.message : "repair failed",
      duration_ms: Date.now() - startedAt,
      started_at: nowIso(),
      completed_at: nowIso(),
    });

    await upsertArtifact(admin, {
      job_id: job.id,
      step: repairable.step,
      step_label: repairable.step_label,
      slot_index: repairable.slot_index,
      status: "failed",
      prompt_input: repairable.prompt_input,
      output_text: repairable.output_text,
      validator_result: repairable.validator_result,
      retry_count: repairable.retry_count + 1,
      error_message: error instanceof Error ? error.message : "repair failed",
      started_at: repairable.started_at,
      completed_at: nowIso(),
      metadata: repairable.metadata,
    });

    return true;
  }
}

async function runPrompt11(
  admin: ReturnType<typeof createAdminClient>,
  job: JobRecord,
  preview: PreviewRecord,
  runtimeContract: RuntimeContractArtifact,
  plan: PagePlanArtifact,
  assemblyCode: string,
) {
  const startedAt = Date.now();
  const prompt = buildPolishPrompt(preview, runtimeContract, plan, assemblyCode);

  await upsertArtifact(admin, {
    job_id: job.id,
    step: "prompt_11",
    step_label: STAGE_KEY_TO_LABEL.prompt_11,
    status: "running",
    prompt_input: prompt,
    started_at: nowIso(),
  });

  await updateJob(admin, job.id, {
    status: "polishing",
    current_stage: "prompt_11",
  });

  try {
    const rawOutput = await callOpenAI(prompt);
    const validation = validateAssemblyOutput(rawOutput);
    if (!validation.ok) {
      throw new Error(validation.errors.join("; "));
    }

    const finalCode = validation.normalizedOutput ?? rawOutput;
    await upsertArtifact(admin, {
      job_id: job.id,
      step: "prompt_11",
      step_label: STAGE_KEY_TO_LABEL.prompt_11,
      status: "completed",
      prompt_input: prompt,
      output_text: finalCode,
      validator_result: { ok: true, errors: [] },
      duration_ms: Date.now() - startedAt,
      started_at: nowIso(),
      completed_at: nowIso(),
    });

    const { error } = await admin
      .from("client_previews")
      .update({
        generated_landing_page_code: finalCode,
      })
      .eq("id", preview.id);

    if (error) throw new Error(error.message);

    await updateJob(admin, job.id, {
      status: "complete",
      current_stage: "prompt_11",
      completed_at: nowIso(),
      failure_message: null,
    });
  } catch (error) {
    await upsertArtifact(admin, {
      job_id: job.id,
      step: "prompt_11",
      step_label: STAGE_KEY_TO_LABEL.prompt_11,
      status: "failed",
      prompt_input: prompt,
      output_text: null,
      validator_result: {
        ok: false,
        errors: [error instanceof Error ? error.message : "polish failed"],
      },
      error_message: error instanceof Error ? error.message : "polish failed",
      duration_ms: Date.now() - startedAt,
      started_at: nowIso(),
      completed_at: nowIso(),
    });
  }
}

async function runNextPendingSection(
  admin: ReturnType<typeof createAdminClient>,
  job: JobRecord,
  runtimeContract: RuntimeContractArtifact,
  plan: PagePlanArtifact,
  artifacts: ArtifactRecord[],
  slotIndex: number,
) {
  let previousSectionContext: string | null = null;
  for (let previousIndex = slotIndex - 1; previousIndex >= 0; previousIndex -= 1) {
    const previousArtifact = getArtifact(artifacts, `prompt_${previousIndex + 2}`, previousIndex);
    if (previousArtifact?.status === "completed") {
      previousSectionContext = summarizeSectionCode(previousArtifact.output_text);
      break;
    }
  }

  await updateJob(admin, job.id, {
    status: "generating_sections",
    current_stage: `prompt_${slotIndex + 2}`,
  });

  await runSectionPrompt(
    admin,
    job,
    runtimeContract,
    plan,
    plan.sections[slotIndex],
    slotIndex,
    previousSectionContext,
  );
}

function hasPendingRepairableFailure(artifacts: ArtifactRecord[]) {
  return artifacts.some(
    (artifact) => artifact.status === "failed" && artifact.step !== "prompt_10" && artifact.retry_count < 1,
  );
}

function shouldRunAssembly(plan: PagePlanArtifact, artifacts: ArtifactRecord[]) {
  const assemblyArtifact = getArtifact(artifacts, "prompt_9");
  const completedSectionArtifacts = plan.sections
    .map((_, index) => getArtifact(artifacts, `prompt_${index + 2}`, index))
    .filter((artifact): artifact is ArtifactRecord => Boolean(artifact && artifact.status === "completed"));

  if (!completedSectionArtifacts.length) {
    return false;
  }

  if (!assemblyArtifact || assemblyArtifact.status !== "completed" || !assemblyArtifact.completed_at) {
    return true;
  }

  return completedSectionArtifacts.some(
    (artifact) => (artifact.completed_at ?? "") > (assemblyArtifact.completed_at ?? ""),
  );
}

function deriveStages(artifacts: ArtifactRecord[], plan: PagePlanArtifact | null): StageView[] {
  return STAGE_DEFINITIONS.map((definition) => {
    if (definition.stepKey >= "prompt_2" && definition.stepKey <= "prompt_8") {
      const slotIndex = definition.stepNumber - 2;
      const artifact = getArtifact(artifacts, definition.stepKey, slotIndex);
      if (plan && slotIndex >= plan.sections.length) {
        return {
          stepNumber: definition.stepNumber,
          stepKey: definition.stepKey,
          label: definition.label,
          status: "skipped" as const,
          startedAt: null,
          completedAt: null,
        };
      }

      return {
        stepNumber: definition.stepNumber,
        stepKey: definition.stepKey,
        label: definition.label,
        status: artifact?.status ?? "pending",
        startedAt: artifact?.started_at ?? null,
        completedAt: artifact?.completed_at ?? null,
        errorMessage: artifact?.error_message ?? undefined,
      };
    }

    if (definition.stepKey === "prompt_10") {
      const repairs = artifacts.filter((artifact) => artifact.step === "prompt_10");
      const latestRepair = repairs.sort((left, right) => (left.updated_at ?? "").localeCompare(right.updated_at ?? ""))[repairs.length - 1];
      return {
        stepNumber: definition.stepNumber,
        stepKey: definition.stepKey,
        label: definition.label,
        status: latestRepair?.status ?? "pending",
        startedAt: latestRepair?.started_at ?? null,
        completedAt: latestRepair?.completed_at ?? null,
        errorMessage: latestRepair?.error_message ?? undefined,
      };
    }

    const artifact = getArtifact(artifacts, definition.stepKey);
    return {
      stepNumber: definition.stepNumber,
      stepKey: definition.stepKey,
      label: definition.label,
      status: artifact?.status ?? "pending",
      startedAt: artifact?.started_at ?? null,
      completedAt: artifact?.completed_at ?? null,
      errorMessage: artifact?.error_message ?? undefined,
    };
  });
}

async function buildSnapshot(admin: ReturnType<typeof createAdminClient>, job: JobRecord) {
  const { artifacts } = await loadJobState(admin, job.id);
  const planArtifact = getArtifact(artifacts, "prompt_1");
  const plan = planArtifact?.status === "completed" && planArtifact.output_text ? parsePagePlan(planArtifact) : null;
  const latestCodeArtifact = getArtifact(artifacts, "prompt_11")?.output_text ?? getArtifact(artifacts, "prompt_9")?.output_text ?? null;

  return {
    jobId: job.id,
    previewId: job.preview_id,
    status: job.status,
    currentStage: job.current_stage,
    stages: deriveStages(artifacts, plan),
    latestCode: latestCodeArtifact,
    failureMessage: job.failure_message,
  } satisfies JobSnapshot;
}

function hasUnrepairedFailure(artifacts: ArtifactRecord[]) {
  return artifacts.some(
    (artifact) => artifact.status === "failed" && artifact.step !== "prompt_10" && artifact.retry_count >= 1,
  );
}

function countRequiredSectionsComplete(plan: PagePlanArtifact, artifacts: ArtifactRecord[]) {
  return plan.sections.filter((section, slotIndex) => {
    if (!section.required) return false;
    const artifact = getArtifact(artifacts, `prompt_${slotIndex + 2}`, slotIndex);
    return artifact?.status === "completed";
  }).length;
}

async function createOrLoadJob(
  admin: ReturnType<typeof createAdminClient>,
  preview: PreviewRecord,
) {
  const { data, error } = await admin
    .from("landing_generation_jobs")
    .select("*")
    .eq("preview_id", preview.id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (data) return data as JobRecord;

  const { data: created, error: createError } = await admin
    .from("landing_generation_jobs")
    .insert({
      preview_id: preview.id,
      user_id: preview.user_id,
      runtime_contract_version: RUNTIME_CONTRACT_VERSION,
      status: "queued",
      current_stage: "prompt_0",
      started_at: nowIso(),
    })
    .select("*")
    .single();

  if (createError) throw new Error(createError.message);
  return created as JobRecord;
}

export async function createOrContinueLandingGenerationJob(request: Request, body: ProcessRequest) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return jsonResponse({ error: "Unauthorized" }, { status: 401 });
  }

  if (!body.previewId?.trim()) {
    return jsonResponse({ error: "previewId is required" }, { status: 400 });
  }

  const userClient = createUserClient(authHeader);
  const admin = createAdminClient();
  const token = authHeader.replace("Bearer ", "");
  const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
  if (claimsError || !claimsData?.claims?.sub) {
    return jsonResponse({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: previewData, error: previewError } = await admin
    .from("client_previews")
    .select("id, user_id, client_name, original_url, scraped_content, style_brief, brand_colors, generated_landing_page_code")
    .eq("id", body.previewId)
    .eq("user_id", claimsData.claims.sub)
    .single();

  if (previewError || !previewData) {
    return jsonResponse({ error: "Preview not found." }, { status: 404 });
  }

  const preview = previewData as PreviewRecord;
  const creativeBrief = normalizeText(body.creativeBrief) || normalizeText(preview.style_brief);
  if (!creativeBrief) {
    return jsonResponse({ error: "creativeBrief is required." }, { status: 400 });
  }

  if (creativeBrief !== preview.style_brief) {
    const { error } = await admin
      .from("client_previews")
      .update({
        style_brief: creativeBrief,
      })
      .eq("id", preview.id);
    if (error) {
      return jsonResponse({ error: error.message }, { status: 500 });
    }
    preview.style_brief = creativeBrief;
  }

  try {
    let job = await createOrLoadJob(admin, preview);
    let state = await loadJobState(admin, job.id);
    let runtimeRecord: RuntimeContractRecord | null = null;

    if (!getArtifact(state.artifacts, "prompt_0") || getArtifact(state.artifacts, "prompt_0")?.status !== "completed") {
      runtimeRecord = await runPrompt0(admin, job);
      job = (await loadJobState(admin, job.id)).job;
      const snapshot = await buildSnapshot(admin, job);
      return jsonResponse(snapshot);
    }

    if (!runtimeRecord) {
      runtimeRecord = await ensureRuntimeContract(admin);
    }
    const runtimeContract = parseRuntimeContract(runtimeRecord);

    state = await loadJobState(admin, job.id);
    const prompt1Artifact = getArtifact(state.artifacts, "prompt_1");
    if (!prompt1Artifact || prompt1Artifact.status === "pending" || prompt1Artifact.status === "running") {
      await runPrompt1(admin, state.job, preview, runtimeContract);
      job = (await loadJobState(admin, job.id)).job;
      const snapshot = await buildSnapshot(admin, job);
      return jsonResponse(snapshot);
    }

    state = await loadJobState(admin, job.id);
    const refreshedPlanArtifact = getArtifact(state.artifacts, "prompt_1");
    const plan = refreshedPlanArtifact?.status === "completed" && refreshedPlanArtifact.output_text
      ? parsePagePlan(refreshedPlanArtifact)
      : null;

    if (!plan) {
      const repaired = await runPrompt10(admin, state.job, state.artifacts, null);
      if (!repaired) {
        await updateJob(admin, job.id, {
          status: "failed",
          current_stage: "prompt_1",
          failure_message: refreshedPlanArtifact?.error_message ?? "page plan failed",
        });
      }
      job = (await loadJobState(admin, job.id)).job;
      const snapshot = await buildSnapshot(admin, job);
      return jsonResponse(snapshot);
    }

    if (hasPendingRepairableFailure(state.artifacts)) {
      await runPrompt10(admin, state.job, state.artifacts, plan);
      job = (await loadJobState(admin, job.id)).job;
      const snapshot = await buildSnapshot(admin, job);
      return jsonResponse(snapshot);
    }

    if (shouldRunAssembly(plan, state.artifacts)) {
      await runPrompt9(admin, state.job, preview, runtimeContract, plan, state.artifacts);
      job = (await loadJobState(admin, job.id)).job;
      const snapshot = await buildSnapshot(admin, job);
      return jsonResponse(snapshot);
    }

    const pendingSectionIndexes = plan.sections
      .map((_, index) => index)
      .filter((index) => {
        const artifact = getArtifact(state.artifacts, `prompt_${index + 2}`, index);
        return !artifact || artifact.status === "pending" || artifact.status === "running";
      });

    if (pendingSectionIndexes.length > 0) {
      await runNextPendingSection(
        admin,
        state.job,
        runtimeContract,
        plan,
        state.artifacts,
        pendingSectionIndexes[0],
      );
      job = (await loadJobState(admin, job.id)).job;
      const snapshot = await buildSnapshot(admin, job);
      return jsonResponse(snapshot);
    }

    state = await loadJobState(admin, job.id);
    const assemblyArtifact = getArtifact(state.artifacts, "prompt_9");

    if (!assemblyArtifact || assemblyArtifact.status !== "completed") {
      await runPrompt9(admin, state.job, preview, runtimeContract, plan, state.artifacts);
      job = (await loadJobState(admin, job.id)).job;
      const snapshot = await buildSnapshot(admin, job);
      return jsonResponse(snapshot);
    }

    const requiredCompleted = countRequiredSectionsComplete(plan, state.artifacts);
    const requiredTotal = plan.sections.filter((section) => section.required).length;
    const polishArtifact = getArtifact(state.artifacts, "prompt_11");

    if (requiredCompleted === requiredTotal && (!polishArtifact || polishArtifact.status === "pending" || polishArtifact.status === "running")) {
      await runPrompt11(admin, state.job, preview, runtimeContract, plan, assemblyArtifact.output_text ?? "");
      job = (await loadJobState(admin, job.id)).job;
      const snapshot = await buildSnapshot(admin, job);
      return jsonResponse(snapshot);
    }

    if (hasUnrepairedFailure(state.artifacts)) {
      job = await updateJob(admin, job.id, {
        status: "failed",
        failure_message: state.artifacts.find((artifact) => artifact.status === "failed")?.error_message ?? "generation failed",
      });
      const snapshot = await buildSnapshot(admin, job);
      return jsonResponse(snapshot, { status: 500 });
    }

    if (polishArtifact?.status === "completed") {
      job = await updateJob(admin, job.id, {
        status: "complete",
        current_stage: "prompt_11",
        completed_at: job.completed_at ?? nowIso(),
      });
    } else {
      job = await updateJob(admin, job.id, {
        status: "partial",
        current_stage: "prompt_9",
      });
    }

    await sleep(50);
    const snapshot = await buildSnapshot(admin, job);
    return jsonResponse(snapshot);
  } catch (error) {
    return jsonResponse(
      {
        error: error instanceof Error ? error.message : "Unexpected staged generation failure.",
      },
      { status: 500 },
    );
  }
}
