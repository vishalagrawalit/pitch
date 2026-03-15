---
name: nextjs-test-writer
description: Design and write unit test plans and code for Next.js/TypeScript business logic (helpers, services, API utilities), covering happy flows and edge cases with Vitest/Jest-style testing.
---

# Next.js Test Writer

## Overview
- use when asked to create or refine unit tests for upcoming Next.js/TypeScript business logic (pure functions, domain services, api utilities).
- default to Vitest syntax; adapt to Jest if the project already uses it.

## Quick start
1) gather the function/feature inputs: signature, expected outputs, side effects, dependencies, error shapes, invariants.
2) sketch cases: one happy flow, then edges using heuristics (see references/test-heuristics.md).
3) choose runner: Vitest (preferred) or Jest; keep imports relative to `src/` or `app/` paths; avoid Next runtime globals in unit tests.
4) write tests in TypeScript with arrange-act-assert; mock external boundaries (fetch, db, env) with `vi.fn/vi.mock` or `jest.fn/jest.mock`.
5) add coverage for error and guard branches; assert messages/codes where applicable.

## Output expectations
- present a short test plan (bullet list of cases) before code unless user says otherwise.
- when code is requested, output a `*.test.ts` snippet only; place alongside source or in `__tests__/`.
- include setup/teardown helpers when needed; avoid leaking state between cases.

## Patterns
- pure functions: table-driven tests (array of inputs/expected) to cover variants.
- async flows: await results; use fake timers for time-based logic; assert resolved/rejected values.
- error branches: expect specific error types/messages; verify no side effects occurred.
- config/flags: test defaults vs overrides.
- api utilities: mock network calls; assert request shape, headers, and parsed response/transform.

## References
- open references/test-heuristics.md for edge-case prompts when designing cases.
