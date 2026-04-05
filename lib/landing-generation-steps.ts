export const landingGenerationSteps = [
  { stepNumber: 0, stepKey: "prompt_0", label: "set the build rules" },
  { stepNumber: 1, stepKey: "prompt_1", label: "map the page flow" },
  { stepNumber: 2, stepKey: "prompt_2", label: "shape section 1" },
  { stepNumber: 3, stepKey: "prompt_3", label: "shape section 2" },
  { stepNumber: 4, stepKey: "prompt_4", label: "shape section 3" },
  { stepNumber: 5, stepKey: "prompt_5", label: "shape section 4" },
  { stepNumber: 6, stepKey: "prompt_6", label: "shape section 5" },
  { stepNumber: 7, stepKey: "prompt_7", label: "shape section 6" },
  { stepNumber: 8, stepKey: "prompt_8", label: "shape section 7" },
  { stepNumber: 9, stepKey: "prompt_9", label: "stitch the page together" },
  { stepNumber: 10, stepKey: "prompt_10", label: "repair rough edges" },
  { stepNumber: 11, stepKey: "prompt_11", label: "final creative pass" },
] as const;

export type LandingGenerationStep = (typeof landingGenerationSteps)[number];
export type LandingGenerationStepKey = LandingGenerationStep["stepKey"];

export const landingGenerationStepLabelByKey = Object.fromEntries(
  landingGenerationSteps.map((stage) => [stage.stepKey, stage.label]),
) as Record<LandingGenerationStepKey, LandingGenerationStep["label"]>;

const longRunningStageKeys = new Set<LandingGenerationStepKey>(["prompt_2", "prompt_9", "prompt_11"]);

export function getLandingGenerationStepDurationMs(stepKey: LandingGenerationStepKey) {
  return longRunningStageKeys.has(stepKey) ? 120_000 : 60_000;
}
