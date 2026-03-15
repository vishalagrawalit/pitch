---
name: secret-safety
description: Prevent hardcoded secrets by guiding agents to keep API keys, tokens, and credentials in references or secret stores; use whenever code edits touch config, third-party APIs, or sensitive strings.
---

# Secret Safety

Use this skill whenever a task involves API keys, tokens, passwords, webhooks, signing secrets, database URLs, or any string that could grant access.

## Quick rules
- never paste secrets into code, git, test fixtures, or logs.
- if a secret appears in the diff, stop and replace it with a reference.
- prefer environment variables or the platform’s secret manager; fall back to a local `.env` only if allowed for the project and `.env` is gitignored.
- for frontend/public code, do not expose private keys at all; use server-side proxy or public-scope keys supplied by the user.

## How to proceed safely
1) **Scan first:** search for obvious secrets (`key=`, `token`, `secret`, `Bearer`, long base64 strings, `pk_live`, `sk_live`, `-----BEGIN`). Remove or redact before continuing.
2) **Create references instead of literals:**  
   - replace inline secrets with env lookups like `process.env.MY_API_KEY` (or the framework equivalent).  
   - if envs are disallowed, ask the user where the secret should live and block until they provide a storage method.  
   - add clear placeholder names that explain the purpose (e.g., `THIRDWEB_ACCESS_TOKEN`, not `API_KEY`).
3) **Config surfaces:** ensure configs, sample requests, and documentation show placeholders (`YOUR_API_KEY_HERE`) and mention where the real value comes from (secret manager, env var, injected runtime config).
4) **Git hygiene:** confirm `.env` and any secret files are listed in `.gitignore`; never commit secret material or `.env` contents.
5) **Testing:** mock secrets in tests using env placeholders or fixtures that resemble the shape but not the real value.
6) **Cleanup:** if a secret was visible, rewrite with a placeholder and note that the original value must be rotated.

## If blocked
- when the user tries to provide a real secret, warn them not to share it; ask for a placeholder instead.
- if the required storage mechanism is absent (no envs/secret manager allowed), propose a non-secret-safe alternative only after explicit user consent and document the risk.
