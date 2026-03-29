# Pitch MVP Frontend Plan (mocked data, no backend)

## Summary
- Stand up Next.js app-dir frontend with Tailwind v4, HeroUI, framer-motion; apply Pitch branding (purple primary, glassmorphic chrome, gradients, loaded fonts).
- Implement all routes/pages per spec using mocked data plus localStorage-backed store to persist leads, pitches, analytics across refreshes.
- Build reusable layout primitives (Navbar, AuthSplit, DashboardShell, Sidebar, Cards, Tabs, Wizard, Templates, PreviewFrame) and data helpers (mock services with artificial latency).

## Key Implementation
- **Project setup:** Convert package to Next.js TypeScript app; configure Tailwind v4 + HeroUI theme (purple primary, glass blur), load Space Grotesk + Manrope; global gradient background + page transitions.
- **Data layer:** Define TS types for Profile, Lead, Pitch, PreviewVisit, Feedback, EmailTemplate; create `lib/mockApi.ts` returning Promises with setTimeout + localStorage persistence; seed starter data for leads, pitches, visits, feedback.
- **Routing:** `/` landing; `/auth` split-screen faux auth; `/dashboard` shell with sidebar + topbar; child routes Overview, Find Leads, My Pitches, Analytics, Settings; `/dashboard/new` wizard; `/dashboard/previews`; `/manage/:id`; public preview `/:userPrefix/:clientSlug` with legacy `/preview/:slug` redirect.
- **Pages & flows:** Overview stats cards + recent pitches grid; Find Leads tabs with mock Apify results, Save/Save All, Create Pitch; wizard (Input → animated Scan → Template choose 5 with AI badge) creating mock pitch; My Pitches searchable list with actions; Manage page with sidebar controls, live PreviewFrame, feedback drawer, quick-edit JSON; Public Preview renders sections and logs mock visit, feedback modal; Analytics charts for views/device/recents; Settings profile form + Gmail connected badge, Outlook coming soon.
- **Components/UX:** Magnetic buttons, motion variants, glass cards, gradient hero, testimonial stripe; loader phases animation; CTA + toasts via sonner; template cards for 5 styles.
- **Edge-function stubs:** Placeholder functions (firecrawl-scrape, process-content, apify-google-maps, track-visit, get-oauth-url, oauth-callback, send-email) returning mocked data and “connected (mock)” UI badges for future wiring.

## Test Plan
- Manual happy paths: sign up (mock) → dashboard → create pitch from scratch; create pitch from a lead; open manage page and switch templates/viewport; submit feedback from public preview and see it in manage panel; delete pitch and ensure lists update; settings save persists after refresh.
- Edge cases: empty states for leads/pitches; filter combinations on My Leads; bulk status change; template selection without finishing wizard; mobile views (navbar collapse, auth branding hidden); copy link buttons produce correct URL.
- Visual/UX: animations stay interactive; gradients readable; glass overlays meet contrast; modals/drawers trap focus.
- Analytics mock: visit logging increments counts and charts respond; device breakdown sums to total.

## Assumptions
- Guardrails set to advanced; no real Supabase/auth/APIs in this MVP (all data mocked in localStorage).
- Using Next.js app router + TypeScript, HeroUI, Tailwind v4, framer-motion, sonner, lightweight chart lib (e.g., Recharts) added during build.
- URL patterns match spec; legacy `/preview/:slug` redirects client-side to public preview.

## Async AI Generation Approach
- Move landing-page generation out of the request/response path. The browser should never wait for the full creative-brief plus page-generation pipeline to finish.
- Keep Supabase as the source of truth for previews, jobs, and final generated payloads.
- Use a `generation_jobs` table instead of trying to do long AI work inside a single edge function request.

## Why This Approach
- It is the best tradeoff between cost, simplicity, and scalability for this product stage.
- The main cost driver is OpenAI usage, not the worker itself, so we want queue control, retries, and concurrency limits more than fancy infra.
- A small Node worker on Railway, Render, Fly.io, or a similar low-cost host is enough to process jobs reliably.
- Supabase Edge Functions stay useful for short tasks, but the heavy two-step AI pipeline should run in the background worker.

## Proposed Data Model
- `client_previews`
  - keep preview identity, user ownership, generated payloads, and public preview state
  - add/standardize preview lifecycle status: `generating`, `draft`, `sent`, `feedback_received`
- `generation_jobs`
  - `id`
  - `preview_id`
  - `user_id`
  - `status` with values like `queued`, `running`, `completed`, `failed`
  - `attempt_count`
  - `input_payload`
  - `result_payload`
  - `error_message`
  - `started_at`
  - `completed_at`

## Runtime Flow
1. User clicks generate landing page.
2. App creates or updates the preview row with `status = generating`.
3. App inserts a `generation_jobs` row with the source content, design choices, and any notes.
4. App returns immediately and shows a generating state.
5. Background worker picks the next queued job.
6. Worker marks job `running`.
7. Worker performs the AI pipeline:
   - generate the creative brief
   - generate the landing-page JSON from that brief
   - save `generated_landing_page_data`
   - save `processed_schema`
   - save `saved_landing_page_prompt`
8. Worker marks the job `completed` and updates preview `status = draft`.
9. If generation fails, worker marks job `failed`, stores the error, and keeps the preview recoverable for retry.

## Frontend UX
- On `/dashboard/new`, save enough data to start generation and then move the user to a waiting state instead of blocking on the full result.
- On `/dashboard/previews` and `/manage/[id]`, show clear generating, ready, and failed states.
- Start with polling every 3 to 5 seconds because it is simple and cheap.
- Add Supabase Realtime later for nicer live updates once the job flow is stable.
- Optional follow-up notification:
  - in-app toast when preview is ready
  - badge on the previews list
  - email notification for long-running jobs

## Worker Responsibilities
- Claim one queued job at a time or claim a limited batch with a concurrency cap.
- Reuse cached scrape results whenever possible to cut token cost.
- Keep prompts smaller than the current synchronous flow where possible.
- Store enough logs and error detail for retries without exposing raw provider failures to users.
- Respect retries with backoff for transient OpenAI or network failures.

## Cost And Scalability Notes
- Cheapest viable version:
  - Supabase Postgres for jobs
  - one small background worker
  - frontend polling
- This scales well because more workers can be added later without changing the app contract.
- Concurrency should be capped intentionally to control OpenAI spend.
- This avoids edge-function timeout and compute-limit failures while staying much cheaper than introducing a dedicated queue platform too early.

## Implementation Order
- Add preview `generating` state and the `generation_jobs` table.
- Update the frontend to enqueue generation instead of waiting synchronously.
- Add the Node worker that processes queued jobs and writes back to Supabase.
- Add polling on manage/previews pages.
- Add retry and failure UI.
- Add Realtime or email notifications only after the basic queue flow is reliable.
