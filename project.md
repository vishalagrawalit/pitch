# Pitch MVP Frontend Plan (mocked data, no backend)

## Summary
- Stand up Next.js app-dir frontend with Tailwind v4, HeroUI, framer-motion; apply Pitch branding (purple primary, glassmorphic chrome, gradients, loaded fonts).
- Implement all routes/pages per spec using mocked data plus localStorage-backed store to persist leads, pitches, analytics across refreshes.
- Build reusable layout primitives (Navbar, AuthSplit, DashboardShell, Sidebar, Cards, Tabs, Wizard, Templates, PreviewFrame) and data helpers (mock services with artificial latency).

## Key Implementation
- **Project setup:** Convert package to Next.js TypeScript app; configure Tailwind v4 + HeroUI theme (purple primary, glass blur), load Space Grotesk + Manrope; global gradient background + page transitions.
- **Data layer:** Define TS types for Profile, Lead, Pitch, PreviewVisit, Feedback, EmailTemplate; create `lib/mockApi.ts` returning Promises with setTimeout + localStorage persistence; seed starter data for leads, pitches, visits, feedback.
- **Routing:** `/` landing; `/auth` split-screen faux auth; `/dashboard` shell with sidebar + topbar; child routes Overview, Find Leads, My Pitches, Analytics, Settings; `/dashboard/new` wizard; `/dashboard/previews`; `/manage/:id`; public preview `/:userPrefix/:clientSlug` with legacy `/preview/:slug` redirect.
- **Pages & flows:** Overview stats cards + recent pitches grid; Find Leads tabs with mock SerpAPI Places results, Save/Save All, Create Pitch; wizard (Input → animated Scan → Template choose 5 with AI badge) creating mock pitch; My Pitches searchable list with actions; Manage page with sidebar controls, live PreviewFrame, feedback drawer, quick-edit JSON; Public Preview renders sections and logs mock visit, feedback modal; Analytics charts for views/device/recents; Settings profile form + Gmail connected badge, Outlook coming soon.
- **Components/UX:** Magnetic buttons, motion variants, glass cards, gradient hero, testimonial stripe; loader phases animation; CTA + toasts via sonner; template cards for 5 styles.
- **Edge-function stubs (Supabase):** Placeholder Supabase edge functions: `firecrawl-scrape` (Firecrawl, FIRECRAWL_API_KEY), `process-content` (OpenAI, OPENAI_API_KEY), `serpapi-places` (SerpAPI, SERPAPI_API_KEY), `track-visit` (hash IP, geo/device), `get-oauth-url` + `oauth-callback` (Gmail/Outlook OAuth), `send-email` (Gmail/Graph). UI shows “connected (mock)” badges; secrets live in Supabase config.

## Test Plan
- Manual happy paths: sign up (mock) → dashboard → create pitch from scratch; create pitch from a lead; open manage page and switch templates/viewport; submit feedback from public preview and see it in manage panel; delete pitch and ensure lists update; settings save persists after refresh.
- Edge cases: empty states for leads/pitches; filter combinations on My Leads; bulk status change; template selection without finishing wizard; mobile views (navbar collapse, auth branding hidden); copy link buttons produce correct URL.
- Visual/UX: animations stay interactive; gradients readable; glass overlays meet contrast; modals/drawers trap focus.
- Analytics mock: visit logging increments counts and charts respond; device breakdown sums to total.

## Assumptions
- Guardrails set to advanced; no real Supabase/auth/APIs in this MVP (all data mocked in localStorage).
- Supabase is the target backend for real wiring (Postgres + RLS + storage + edge functions); current plan keeps mock layer but aligns naming to Supabase.
- Using Next.js app router + TypeScript, HeroUI, Tailwind v4, framer-motion, sonner, lightweight chart lib (e.g., Recharts) added during build.
- URL patterns match spec; legacy `/preview/:slug` redirects client-side to public preview.
