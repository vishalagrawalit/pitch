---
name: pr-copy-writer
description: Generate pull request descriptions and concise conventional commit messages from diff/summary notes, including testing steps and risk callouts.
---

# PR Copy Writer

## Overview
- use when asked to write or polish a PR description or commit message for any repo.
- inputs: what changed, why, any tickets/links, tests run, known risks, deployment steps.

## Quick start
1) collect inputs (above). if anything is missing, infer lightly and mark as TODO.
2) draft PR description:
   - Title: 6-10 words, clear outcome.
   - Summary bullets: 2-4 bullets covering what/why/impact.
   - Testing: list commands or manual steps; if not provided, add `- TODO: add tests`.
   - Risks/rollout: note breaking changes, migrations, flags, or say "Low".
   - Tickets: include link/id if given.
3) draft commit message:
   - format: `<type>: <short summary>` (feat/fix/chore/docs/test/refactor/ci).
   - keep subject ≤72 chars; add blank line then optional wrapped body with key bullets.
4) offer both outputs clearly labeled.

## Tone and style
- be concise, non-marketing, active voice.
- avoid future tense promises; describe what code does.
- match team conventions if provided (types, ticket prefixes).

## References
- open references/pr-templates.md for checklist cues when crafting copy.
