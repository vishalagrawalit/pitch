import type {
  LandingPageThemeInput,
  LandingThemePreset,
  LandingThemePresetName,
  ResolvedLandingTheme,
} from "@/src/landing/engine/types";
import { landingThemePresets } from "@/src/landing/themes/presets";
import {
  designPrincipleOverrides,
  motionPrincipleOverrides,
} from "@/src/landing/themes/principles";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

type DeepPartial<T> = {
  [Key in keyof T]?: T[Key] extends object ? DeepPartial<T[Key]> : T[Key];
};

function deepMerge<T extends Record<string, unknown>>(base: T, ...layers: Array<DeepPartial<T> | undefined>): T {
  return layers.reduce<T>((accumulator, layer) => {
    if (!layer) return accumulator;

    const next = { ...accumulator };

    for (const [key, value] of Object.entries(layer)) {
      if (
        isObject(value) &&
        isObject(next[key]) &&
        !Array.isArray(value) &&
        !Array.isArray(next[key])
      ) {
        next[key as keyof T] = deepMerge(
          next[key] as Record<string, unknown>,
          value as Record<string, unknown>,
        ) as T[keyof T];
        continue;
      }

      next[key as keyof T] = value as T[keyof T];
    }

    return next;
  }, base);
}

function getPreset(preset?: string) {
  if (preset && preset in landingThemePresets) {
    return landingThemePresets[preset as LandingThemePresetName];
  }

  return landingThemePresets.startupPitch;
}

export function resolveLandingTheme(themeInput: LandingPageThemeInput): ResolvedLandingTheme {
  const fallbackTheme = landingThemePresets.startupPitch;
  const preset = getPreset(themeInput.preset);
  const designOverride = designPrincipleOverrides[themeInput.designPrinciple];
  const motionOverride = motionPrincipleOverrides[themeInput.motionPrinciple];
  const theme = deepMerge<LandingThemePreset>(
    fallbackTheme,
    preset,
    designOverride,
    motionOverride,
    {
      colors: themeInput.overrides?.colors,
      typography: themeInput.overrides?.typography,
      sectionVariants: themeInput.overrides?.sectionVariants as DeepPartial<
        LandingThemePreset["sectionVariants"]
      >,
    },
  );

  return {
    ...fallbackTheme,
    ...theme,
    colors: {
      ...fallbackTheme.colors,
      ...theme.colors,
    },
    typography: {
      ...fallbackTheme.typography,
      ...theme.typography,
    },
    layout: {
      ...fallbackTheme.layout,
      ...theme.layout,
    },
    spacing: {
      ...fallbackTheme.spacing,
      ...theme.spacing,
    },
    motion: {
      ...fallbackTheme.motion,
      ...theme.motion,
    },
    effects: {
      ...fallbackTheme.effects,
      ...theme.effects,
    },
    sectionVariants: {
      ...fallbackTheme.sectionVariants,
      ...theme.sectionVariants,
    },
    designPrinciple: themeInput.designPrinciple,
    motionPrinciple: themeInput.motionPrinciple,
  };
}
