# Ravi Dubey Portfolio

Production portfolio for [ravidubey.in](https://ravidubey.in) — Software Engineer specializing in web and mobile experiences.

Built with Next.js (App Router), TypeScript, and Tailwind CSS. Professional copy and metrics live in `content/`; UI reads from that module instead of hardcoding facts in components.

## Stack

- Next.js 16 · React 19 · TypeScript
- Tailwind CSS 4
- GSAP + ScrollTrigger for the career journey and the DFC + AptiBooster case-study stories
- React Three Fiber + Drei for the screenshot-gated mobile showcase
- Google Gemini Interactions API (`@google/genai`, free-tier only) for the fact-grounded public Portfolio Assistant and private Job-Prep Workbench

The work section lazy-loads the WebGL phone when DFC and AptiBooster
have real screenshot files, the viewport is desktop-width, WebGL is
available, and reduced motion is off. Otherwise the same screenshots
render as a static product presentation.

SEO, robots, sitemap, homepage Open Graph preview (`app/opengraph-image.png`),
and route-level generated Open Graph images live in `app/`.
Canonical domain is `https://ravidubey.in`.

## Local development

```bash
npm install
npm run dev
```

`npm install` runs `husky` via `prepare` and enables pre-commit checks (TypeScript + ESLint on staged files).

Open [http://localhost:3000](http://localhost:3000).

### Windows note

If `npm install` skips Tailwind native bindings, run:

```bash
npm install --os win32 --cpu x64
```

Production builds use Webpack (`npm run build`) on this setup; for local dev on Windows without native Lightning CSS bindings, run `npx next dev --webpack`. See `AGENTS.md` for details.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript (`tsc --noEmit`) |
| `npm test` | Unit & component tests (Vitest) |
| `npm run test:watch` | Vitest watch mode |
| `npm run test:e2e` | End-to-end browser tests (Playwright; run `npm run build` first) |
| `npm run test:e2e:ui` | Playwright interactive UI mode |
| `npm run build:phone-model` | Rebuild `public/models/android-phone.glb` |

## Repository layout

```text
app/                 Public routes (/, /work, /work/[projectId], /feedback, /resume), SEO/OG, and globals
app/admin/           Auth.js-protected feedback dashboard, resume manager, visitor analytics, and Job-Prep Workbench
app/api/             Route handlers (/api/contact, /api/assistant, /api/analytics/visit, /api/admin/*, /api/auth/*)
components/          UI primitives, page sections, forms, layout chrome, admin UI, analytics, and Portfolio Assistant
content/             Typed profile, projects, metrics, experience, skills, and achievements
e2e/                 Playwright end-to-end browser tests (public routes, /resume PDF, /admin auth, contact & feedback)
lib/                 Shared helpers (ai/*, analytics/*, auth/*, contact/*, feedback/*, hooks/*)
public/              Static assets (optimized 3D phone GLB, studio HDRI, WebP screenshots, resume PDFs)
scripts/             Asset build/optimization scripts (android-phone.glb builder, HDRI downsampler)
supabase/migrations/ SQL migrations (feedback submissions, assistant rate limits, portfolio analytics)
.cursor/rules/       Cursor Agent rules for this repo
AGENTS.md            Architecture, PR plan, agent prompts
```

## Content

Edit verified facts in `content/*.ts`. Search `TODO_` for any remaining explicit placeholders. Never invent metrics, dates, or employers in components.

## Testing

Unit and component tests run with **Vitest** (`vitest.config.mts`). Pure logic (`*.test.ts`) runs in the fast Node environment across `lib/` and `components/admin/job-prep/jobPrep.logic.ts`, while interactive components (`*.test.tsx`) opt into `jsdom` + **React Testing Library** (`// @vitest-environment jsdom`, covering `FeedbackForm`, `InquiryForm`, and `ResumeManager`). End-to-end browser tests run with **Playwright** (`playwright.config.ts`, `e2e/*.spec.ts`) against a production Next.js server on port `3100`. A later PR adds GitHub Actions CI.

```bash
npm test
npm run test:watch
npm run build && npm run test:e2e
```

## Roadmap

### Initial Foundation (PR 1–6)
* [x] **PR 1: Foundation** — Next.js, theme, content module, primitives
* [x] **PR 2: Core portfolio** — hero, navigation, CTA
* [x] **PR 3: Professional story** — experience, impact, skills, education
* [x] **PR 4: Projects** — selected work and case studies
* [x] **PR 5: Creative interaction** — GSAP storytelling and 3D mobile showcase
* [x] **PR 6: Production polish** — SEO, accessibility, performance, QA

### Product Polish Pass (PR A–H)
* [x] **PR A: Header & Hero** — header navigation, resume utilities, hero identity, skills copy
* [x] **PR B: DFC Storytelling** — on-demand Zoom Dynamic Feature Module scroll story
* [x] **PR C: AptiBooster & Cert Generator** — test client story, constrained device lab, reading aids
* [x] **PR D: Contact & Feedback** — Resend email routing for inquiries and feedback
* [x] **PR E: Admin Dashboard** — Auth.js Google sign-in, Supabase feedback storage, dynamic testimonials, inline edits, and infinite marquee
* [x] **PR F: Work Archive** — all projects archive, category filters, global search, and achievement integration
* [x] **PR G: Evidence Interactions** — purposeful animation polish and evidence interactions
* [x] **PR H: Final QA** — final responsive, accessibility, and performance QA

### React Architecture & Refactoring Pass
* [x] **PR 1–4** — `PortfolioAssistant` split + `useLayoutEffect`, `useMediaQuery`/`usePresencePhase`, `JobPrepWorkbench` modularization, `FeedbackCard` (`useOptimistic`/`useActionState`) + `WorkArchive` (`useDeferredValue`)
* [x] **PR 5** — `FeedbackFilters` & `AdminNavLinks` `useTransition` + `useOptimistic` on `force-dynamic` routes
* [x] **PR 6** — Shared modal focus trap (`useDialogFocusTrap`), lazy `TestimonialModal`, and shared `lib/initials.ts`
* [x] **PR 7** — `SiteHeader` separation of concerns and pure RSC section barrel
* [x] **PR 8** — Admin feedback folder tidy and repo-wide Tailwind v4 cleanup

## Contact form (Resend)

Inquiry submissions go through `POST /api/contact` and email Ravi. They stay email-only.

1. Create a Resend account and API key.
2. Verify `ravidubey.in` at [resend.com/domains](https://resend.com/domains).
3. Copy `.env.example` to `.env.local` and set `RESEND_API_KEY` plus `CONTACT_FROM_EMAIL` (must be on the verified domain).
4. On Vercel (or your host), add the same server env vars. Never prefix them with `NEXT_PUBLIC_`.

Until those vars exist, the inquiry form returns an error and the Email CTA remains the fallback.

## Feedback admin (Auth.js + Supabase)

Private feedback is emailed and stored as `pending`. The public “What collaborators say” section reads **published** rows only and stays hidden when that list is empty. The form checkbox is intent — never auto-publish. `content/testimonials.ts` remains an optional seed/legacy source.

1. Create a Google Cloud OAuth client (Web). Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google` and `https://ravidubey.in/api/auth/callback/google`.
2. Generate `AUTH_SECRET` (`npx auth secret`). Set `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, and `ADMIN_EMAIL_ALLOWLIST` (comma-separated Google emails).
3. Create a Supabase project. Run the SQL migrations in `supabase/migrations/` (`20261012_feedback_submissions.sql`, `20261205_assistant_rate_limits.sql`, and `20261206_portfolio_analytics.sql`) in the SQL editor.
4. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Do **not** prefix these with `NEXT_PUBLIC_`.
5. Open `/admin` and sign in with an allowlisted Google account.

Sessions are httpOnly JWTs (8 hours). Login attempts are rate-limited. Every publish / archive / delete checks the allowlist on the server.

## Dynamic resume (`/admin/resume`)

Public resume links point to `GET /resume`, which streams the active PDF inline (`Content-Disposition: inline; filename="Ravi-Dubey-Resume.pdf"`) with conditional SHA-256 `ETag` revalidation. Upload or replace the live PDF (up to 4 MB, PDF magic-byte checked) anytime in `/admin/resume` using the private free-tier Supabase Storage bucket `portfolio-assets` (`ravi-dubey-resume.pdf`) — no git commit or redeploy required. If no file has been uploaded (or Supabase is unconfigured), `/resume` automatically falls back to `public/resume/ravi-dubey-resume.pdf`.

## Private visitor analytics (`/admin/analytics`)

Production visits on `ravidubey.in` are recorded privately in Supabase (`POST /api/analytics/visit`) using a one-way salted hash (`VISITOR_HASH_SALT` optional; falls back to `AUTH_SECRET`) — no raw IPs or user-agents are stored, and nothing is shown on public pages. Non-production hosts, crawlers, signed-in admins, and any browser that has visited `/admin` (1-year `httpOnly` cookie + `localStorage` flag, plus `?no_track=1` for Incognito) are automatically excluded.

## AI features (Gemini Developer API — free tier)

Both AI surfaces use `@google/genai` against the Gemini Interactions API (`v1beta`) with structured JSON schemas and strictly free-tier models (`gemini-3.8-flash` default, with automatic failover to `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite` on `503` / `429` / `14 s` attempt timeout). Paid-tier models are never auto-selected.

1. Create a free-tier API key in [Google AI Studio](https://aistudio.google.com/).
2. Set `GEMINI_API_KEY` and optional `GEMINI_MODEL` in `.env.local` (and server environment variables on Vercel). Never prefix them with `NEXT_PUBLIC_`.

Surfaces included:

- **Public Portfolio Assistant (`POST /api/assistant`):** Route-aware and chapter-scoped (`"Ask about this chapter"`) Q&A drawer across public pages, grounded strictly in verified public facts from `lib/ai/context/portfolioFacts.ts` and `lib/ai/context/chapterContext.ts` with server-resolved evidence links, cross-instance Supabase rate limiting (`12 / 10 min` per IP, `400 / 24 h` daily cap), in-flight request cancellation, and inline turn retry.
- **Admin Job-Prep Workbench (`/admin/job-prep`, `POST /api/admin/job-prep`):** Protected by the same Auth.js Google email allowlist (`requireAdmin()`). Supports pasted job descriptions, server-side job URL extraction, multimodal JD/form screenshots, JD requirement mapping, application Q&A drafting, tailored 1-page ATS resume + Overleaf `.tex` export, and printable 1-page resume, formal cover letter, and interview Q&A PDF exports.

Full agent workflow, model usage, and copy-paste prompts: **`AGENTS.md`**.

## Author

**Ravi Dubey** — [GitHub](https://github.com/rd273001) · [LinkedIn](https://www.linkedin.com/in/ravidubeys-profile)