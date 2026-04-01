# Staged AI Codegen Plan For Landing Pages

## Summary
Replace the current one-shot `creative brief -> full TSX` flow with a DB-backed staged generator that keeps the public entrypoint name `generate-landing-page` but runs a 12-prompt pipeline internally: prompt `0`, prompt `1`, prompts `2–8`, prompt `9`, prompt `10` on failure, and prompt `11` at the end.

The goal is still AI-generated code, not schema rendering. The final artifact remains a single runnable TSX module compatible with the current preview runtime. The major changes are orchestration, persistence of intermediate artifacts, partial-preview support, stage-specific validation/retry, and a vertical stage progress UI.

## Key Changes
### 1. Generation architecture
- Keep `generate-landing-page` as the product-facing entrypoint, but change it to create or resume an async generation job instead of doing the whole build inline.
- Add a worker-style generation loop that processes stages from persisted job state and updates progress/status after every stage.
- Run prompts `2–8` in parallel once prompt `0` and prompt `1` have succeeded.
- Treat prompt `10` as a generic repair step for any failed stage, not only section generation.
- Restrict prompt `11` to safe polish only: import cleanup, prop wiring, consistency fixes, and small presentation cleanup. It must not replace working sections wholesale.

### 2. Prompt pipeline
- **Prompt 0: shared runtime contract**
  - Generate once system-wide and cache/version it.
  - Content: allowed imports, generated component contract, shared helpers API, section component interface, assembly rules, forbidden patterns, compile/runtime guardrails.
- **Prompt 1: page plan JSON**
  - Output: ordered page plan with up to 7 concrete section slots, section ids, required vs optional sections, file names, and assembly order.
  - Validation: JSON schema validation, max 7 section slots, unique ids.
- **Prompts 2–8: section file generation**
  - Generate one section artifact per planned slot in parallel.
  - Validation: TSX parse, allowed-import check, named export contract, no forbidden imports.
- **Prompt 9: page assembly**
  - Assemble all completed section artifacts plus placeholders for pending/failed sections into one runnable TSX module.
  - Rerun whenever section state changes so the preview can show a partial page.
- **Prompt 10: repair**
  - Retry any failed stage using prior input/output plus machine validation errors.
  - One automatic repair attempt per failed stage.
- **Prompt 11: final polish**
  - Runs only after all required sections and prompt `9` succeed.
  - Safe polish only; must preserve the page plan structure and section order.

### 3. Persistence and runtime behavior
- Add a versioned `landing_runtime_contracts` store for prompt `0`.
- Add a `landing_generation_jobs` table keyed by preview id with status, current stage, progress summary, retry counters, and timestamps.
- Add a `landing_generation_artifacts` table keyed by job + step with prompt input/output, validator result, retry count, timings, and failure details.
- Keep the final user-facing artifact as a single TSX string in `client_previews.generated_landing_page_code`.
- Keep the latest runnable partial assembly in the preview record during generation so users can see progress before completion.

### 4. Progress UI
- Replace the current horizontal/inline generation indicators with a vertical stage rail in the manage preview flow.
- The vertical progress rail should list every stage in fixed order:
  - Prompt 0 `Runtime contract`
  - Prompt 1 `Page plan`
  - Prompt 2 `Section 1`
  - Prompt 3 `Section 2`
  - Prompt 4 `Section 3`
  - Prompt 5 `Section 4`
  - Prompt 6 `Section 5`
  - Prompt 7 `Section 6`
  - Prompt 8 `Section 7`
  - Prompt 9 `Assembly`
  - Prompt 10 `Repair`
  - Prompt 11 `Polish`
- Each stage row should have one of these visual states:
  - `pending`
  - `running`
  - `completed`
  - `failed`
  - `skipped`
- A stage is marked `completed` as soon as that stage finishes successfully once.
- Unused section slots from the page plan are marked `skipped`, not failed.
- If prompt `10` is used, it gets its own stage row and does not reset previously completed stages.
- The rail should remain visible during partial-page rendering and after completion so the generation path is inspectable.
- The top-level job summary can still show a single status label, but the vertical rail is the primary progress UI.

## Important Interfaces / Types
- `generate-landing-page` response changes from final-code payload to async-job payload: `{ jobId, previewId, status, currentStage }`.
- New internal artifact contracts:
  - `RuntimeContractArtifact`
  - `PagePlanArtifact`
  - `SectionArtifact`
  - `AssemblyArtifact`
  - `RepairArtifact`
  - `PolishArtifact`
- `landing_generation_jobs.status` enum:
  - `queued`
  - `planning`
  - `generating_sections`
  - `assembling`
  - `retrying`
  - `polishing`
  - `partial`
  - `complete`
  - `failed`
- Add a derived UI-facing stage model with:
  - `stepNumber`
  - `label`
  - `status`
  - `startedAt`
  - `completedAt`
  - `errorMessage?`

## Test Plan
- Start a fresh generation job and verify:
  - prompt `0` is reused from cache
  - prompt `1` creates a valid plan
  - prompts `2–8` run in parallel and persist separate artifacts
  - prompt `9` emits a runnable TSX module before the whole job completes
  - prompt `11` preserves section order and component contract
- Verify the vertical progress rail:
  - shows all stages in order
  - marks a stage completed immediately after success
  - marks unused section slots skipped
  - keeps completed stages completed even if later stages fail
- Force a section failure and verify:
  - prompt `10` retries only the failed stage
  - completed stages remain completed in the rail
  - partial preview still renders
- Force an assembly or polish failure and verify:
  - prompt `10` reflects its own running/completed/failed state
  - latest runnable assembly remains visible if available
- Verify old previews with only `generated_landing_page_code` still render unchanged.

## Assumptions And Defaults
- Use the literal 12-prompt sequence you described, not a compressed 10-prompt variant.
- Prompt `0` is system-wide cached, not per-preview.
- The final output stays a single TSX module for compatibility with the current runtime.
- New staged generation fully replaces the current one-shot path for new jobs.
- Intermediate artifacts for every stage are persisted and inspectable.
- Section generation is fully parallel after plan creation.
- Prompt `10` handles any failed stage.
- Prompt `11` is a safe polish pass only, not a full rewrite.
- Partial pages are intentionally visible during generation via placeholder-backed assembly.
- The stage UI is vertical and stage completion is sticky once a stage succeeds.
