# Ravi Dubey Portfolio

Personal Software Engineer portfolio for [ravidubey.in](https://ravidubey.in).

This is a hiring product for recruiters, HR, engineering managers, founders, and references. It must show engineering capability, production ownership, and measurable impact — not a generic developer template.

## Knowledge layers

Do not dump a giant portfolio brief into chat. Read only what the current task needs.

| Layer | Path | Role |
| --- | --- | --- |
| Agent operating system | `.cursor/rules/portfolio-agent.mdc` | Always-on workflow, model use, verified facts, constraints |
| Project specification | `AGENTS.md` | Architecture, PR plan, prompts, current status |
| Polish pass (full brief) | `docs/product-polish-pass.md` | Numbered sections 1–36; PR order in **this file** wins if the doc’s §34 still lists A–G only |
| Professional data | `content/*` | Typed source of truth for UI |
| Implementation | `app/`, `components/`, `lib/` | Next.js code that consumes content |

If a fact is missing, use an explicit `TODO_*` placeholder or `status: "placeholder"`. Never invent metrics, companies, dates, testimonials, or results.

## How to use Cursor on this repo

### Conversations

One focused Agent conversation per PR (or per major feature). Do not grow one chat across the whole site.

At the start of a new chat, the Agent should:

1. Read this file and the always-applied rule.
2. Read only the relevant `content/*` files.
3. Inspect only the relevant existing implementation.
4. State understanding briefly, then implement.

### Models

Use the cheapest model that can finish the task reliably.

| Model class | Use for |
| --- | --- |
| Fast / low-cost | Content edits, metrics, copy, small CSS, renames, formatting, cleanup |
| Standard strong coding model (default) | Sections, layouts, case studies, SEO, a11y, normal refactors |
| Frontier / highest capability | First architecture, RSC/client boundaries, GSAP + ScrollTrigger, R3F, hydration, hard performance, large refactors |

Do not open a frontier model for a metric tweak.

### Prompt style

Keep prompts small. Example:

```text
Read AGENTS.md and content/projects.ts + content/metrics.ts.
Implement the DFC case-study page.
Focus on the Zoom Dynamic Feature Module story and verified Play Console metrics.
Do not describe 161 MB as simple compression.
Keep the change scoped to the DFC case study.
```

### Modes

- **Learning mode** (user asks to learn): explain architecture, trade-offs, and Next.js / GSAP / R3F concepts. Do not only dump code.
- **Production mode** (user asks for quick / one-shot / urgent): implement first, then briefly explain important decisions.

## Stack

- Next.js App Router + TypeScript
- Tailwind CSS
- Server Components by default; Client Components only for browser APIs, state, animation, WebGL
- Framer Motion: micro-interactions
- GSAP + ScrollTrigger: career journey and pinned storytelling (PR 5)
- React Three Fiber + Drei: 3D mobile showcase (PR 5)
- Content lives in `/content`, never hardcoded in components

## Directory map

```text
.cursor/rules/portfolio-agent.mdc
AGENTS.md
content/                 Professional data + types
app/                     Routes, layout, globals
app/admin/               Auth.js-protected feedback dashboard
components/primitives/   Reusable UI used across sections
components/sections/     Page sections (added per PR)
lib/                     Shared helpers, cn(), metadata helpers
supabase/migrations/     Feedback table SQL
public/                  Images, screenshots, favicon
```

## Content contract

UI reads from `content/`. Metrics are defined once in `content/metrics.ts` and referenced by `id` from hero, impact, projects, and achievements.

Priority / visual weight:

1. DFC (Play Store listing: Dnyandeep Foundation Centre; do not brand it “DFC App”)
2. AptiBooster
3. Inkyst (independent contribution — do not claim ownership)
4. IKIOR internship (concise, not flagship)
5. Certificate Generator (personal/learning, not employment)

Identity: Software Engineer specializing in Web & Mobile Experiences. Do not reduce this to “React Native Developer”.

Impact dashboard: production DFC and AptiBooster metrics only. Do not put Certificate Generator, IKIOR, GLB/HDR, or Lighthouse scores there. Those site numbers use the `site` metric surface (`SiteMetrics`).

Do not invent a debugging-effort percentage. The Crashlytics contextual logger is a verified narrative achievement until Crashlytics history can support a measured range.

DFC delivery (Play production): feature_zoom **161 MB** on-demand (not in **15.9 MB** base). Prior Zoom-in-base production **177 MB** new-install → **161.1 MB** Release delivery reduction (177 − 15.9). Earlier production base bundle **21.02 → 15.9 MB** (**5.12 MB** / **24.36%**). Download time **9 s**, **94 s** faster vs prior prod; crash **10.36% lower** (0.1% current). Never publish app version names or version codes on the public site. Never say the app was “compressed by 161 MB”.

## Design

- Mobile-first. Base styles are the phone layout; enhance upward.
- Target feel: ~70% Vercel + Stripe, ~20% storytelling, ~10% Apple product presentation.
- Premium, clean, technical. No neon, particles, random 3D, or animation for its own sake.
- Test widths: 320, 360, 375, 390, 414, 768, 1024, 1280, 1440, 1920, plus in-between.

## PR plan

Each PR is its own conversation. Do not combine unrelated features.

### PR 1 — Foundation (this conversation)

Next.js, TypeScript, Tailwind, fonts, theme tokens, base architecture, content module, primitive UI.

**Model:** standard strong coding model. Frontier only if the App Router / content boundary design is still open.

**Starter prompt (later chats should not rebuild this):**

```text
Read AGENTS.md.
Continue only if foundation files are missing.
Do not start hero, experience, or projects.
```

### PR 2 — Core portfolio

Navigation, hero, profile, CTA, mobile nav, responsive foundation.

**Model:** standard.

```text
Read AGENTS.md, content/profile.ts, content/site.ts, content/socials.ts, content/metrics.ts.
Implement hero + navigation + mobile nav + CTA.
Consume content only. Mobile-first. No GSAP or R3F.
```

### PR 3 — Professional story

Experience, impact dashboard, career journey structure (static is fine), metrics, skills, education.

**Model:** standard. Frontier only if the journey layout has real architectural risk.

```text
Read AGENTS.md, content/experience.ts, content/metrics.ts, content/skills.ts, content/education.ts.
Implement experience + impact + skills + education.
Hide empty placeholder sections. No invented metrics.
```

### PR 4 — Projects + case studies

DFC, AptiBooster, Certificate Generator, project architecture, case-study routes.

**Model:** standard.

```text
Read AGENTS.md and only the project + metrics content you need.
Implement the case-study system and the requested project page.
Keep visual prominence aligned with project priority.
```

### PR 5 — Creative interaction

GSAP + ScrollTrigger storytelling, 3D mobile showcase with real DFC / AptiBooster screenshots.

**Model:** frontier / highest capability.

```text
Read AGENTS.md and the existing journey + project sections.
Plan GSAP/ScrollTrigger and R3F boundaries first.
Lazy-load 3D. Static + reduced-motion fallbacks required.
Do not animate properties already owned by another system.
```

### PR 6 — Production polish

SEO, accessibility, performance, loading/error states, testing, responsive QA.

**Model:** standard. Frontier only for a real performance or hydration incident.

```text
Read AGENTS.md and the current app routes.
Implement Metadata, sitemap, robots, OG, a11y, and measured performance work.
Canonical domain is https://ravidubey.in.
```

## GitHub discipline

- About 5–6 meaningful PRs for the initial build.
- No filler commits, fake issues, or activity for contribution graphs.
- Stay under ~20 portfolio GitHub events in a day when practical.
- Do not push unless the user reviews the branch / message / commands and approves.

### Branches

Use short, kebab-case names with a [Conventional Commits](https://www.conventionalcommits.org/) type prefix:

| PR | Suggested branch |
| --- | --- |
| 1 Foundation | `chore/foundation` |
| 2 Core UI | `feat/hero-and-navigation` |
| 3 Story | `feat/experience-and-impact` |
| 4 Projects | `feat/projects-and-case-studies` |
| 5 Interaction | `feat/gsap-and-3d-showcase` |
| 6 Polish | `chore/production-polish` |

Do not push feature work directly to `main`; open a PR from the feature branch.

### Product polish phase (PR A–H)

PR 1–6 are **done**. Further work is the **evidence-driven storytelling / product polish** pass (one focused Agent chat per PR). Do not rebuild the site or replace Career Journey / 3D showcase.

Full numbered brief (sections 1–36): `docs/product-polish-pass.md` (also referenced from `.cursor/rules/product-polish-pass.mdc`).

| PR | Scope | Suggested branch | Status |
| --- | --- | --- | --- |
| A | Header + Resume + Hero photo + Skills copy | `feat/header-resume-and-hero` | merged |
| B | Case-study content model + DFC scroll storytelling | `feat/case-study-storytelling` | merged |
| C | AptiBooster + Certificate Generator storytelling + case-study navigation | `feat/aptibooster-case-study` | merged |
| D | Contact form + feedback collection (Resend; no DB) | `feat/contact-and-feedback` | merged |
| E | Admin feedback dashboard + dynamic testimonials | `feat/admin-feedback` | merged |
| F | All projects / archive + achievement integration | `feat/work-archive` | merged |
| G | Purposeful animation polish + evidence-driven interactions | `feat/evidence-interactions` | merged |
| H | Final responsive / a11y / performance QA | `chore/final-qa` | merged |

**PR C notes:** AptiBooster pin story, Certificate Generator static how-it-works (`story.narrative` only; empty `chapters`), and case-study reading aids are done. Arc: timed test → telemetry → API-backed analysis/report UX (no Gemini / backend AI ownership claims), then constrained-device Home lab figures and selective TanStack Query persistence from `content/metrics.ts` / achievements, then the verified release-size metric. Do not treat the Home lab as the cause of the 23.7 MB → 20.4 MB release change. Certificate Generator is personal/learning, not a flagship pin—no heavy TOC. Verified 400+ pending / 466+ issued stay in `content/metrics.ts` on the standard metrics section. Reading aids: prev/next between case studies at the end of Scope (tight bottom padding). Do not add a sticky chapter TOC or “Chapters” chrome in the pin story—scroll and the progress bar carry the beats. The site header stays sticky on case studies with the same homepage nav; `/#` links use hash scroll (`HashScroll` + `SiteHeader`) so sections land correctly from `/work/*`.

**PR D notes:** Next.js Route Handler + Resend emails submissions to Ravi. **No database in this PR.** Public testimonials render only from verified `content/testimonials.ts` rows; empty list hides the section. `RESEND_API_KEY` and `CONTACT_FROM_EMAIL` (verified `ravidubey.in` domain in Resend) are required in production. Direct Email remains the fallback. Field-level validation + form-level send errors. **Do not** add `/admin`, OAuth, or DB here— that is PR E.

**PR E notes:** Protected `/admin/feedback` with **Auth.js** Google sign-in + `ADMIN_EMAIL_ALLOWLIST`. JWT httpOnly session (8h). Rate-limit `/admin/login` and `/api/auth`. Authorize `requireAdmin()` on every publish / archive / unpublish / delete. Supabase `feedback_submissions`: inserts are always `pending` (checkbox is intent only). Homepage “What collaborators say” reads published DB rows plus optional `content/testimonials.ts` seed; empty list hides the section. Inquiry form stays Resend email-only. No admin secrets in `NEXT_PUBLIC_*`. Do not add `/admin` to the sitemap.

**Source of truth:** `content/*`, `portfolio-agent.mdc`, and this file—not old chat prompts. Verified DFC/AptiBooster figures may differ from an early polish brief; never invent metrics.

**Also shipped (beyond A–H):** Android showcase asset & runtime perf (`perf/android-showcase-assets`), Gemini AI public Portfolio Assistant + chapter-scoped Q&A, private `/admin/job-prep` workbench, and private `/admin/analytics` visitor tracking. DFC metric-only refreshes can be a small commit inside a content PR or a short `chore/content-metrics` PR if scoped to `content/metrics.ts` only.

### When the user says "merged"

A merged PR means **sync local git and open the next PR branch** — not only a text handoff.

The Agent must run: `git fetch origin` → `git checkout main` → `git pull origin main` → `git checkout -B <next-branch> main` (next branch from **PR A–H** if polish phase is active, else the PR 1–6 table). Then reply with **four numbered handoffs** (what to do next; commit/push readiness; full next-chat prompt including the same four-question closing; model for next PR). See `.cursor/rules/post-merge-workflow.mdc`.

Feature PR chats should end the starter prompt with: *When you finish, tell me: (1) what to do next, (2) commit/push ready, (3) next new-chat prompt, (4) model.*

### Commits inside a PR

Split a PR into multiple commits when it helps review (logical layers, not arbitrary chunks). Use Conventional Commits, imperative mood, ~72 char subject when practical.

Example for PR 1 (`chore/foundation`):

1. `docs: add AGENTS.md, README, and cursor portfolio rules`
2. `feat(content): add typed portfolio content module`
3. `feat(app): scaffold Next.js foundation with theme and primitives`
4. `chore: add husky pre-commit hooks with lint-staged`

Keep `README.md` updated when setup, scripts, structure, or roadmap change.

Remote for this repo: `https://github.com/rd273001/rd-portfolio.git` (empty origin; first push from `chore/foundation`).

## Validation

Before finishing a substantial task: TypeScript, lint, `npm test`, production build when applicable, affected routes, links, images, animation cleanup, console errors.

## Formatting

For `.md`, `.mdc`, `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, and `.css`: do not leave a trailing blank/empty line at EOF (the file ends immediately after the last non-empty line).

## Current status

- [x] Cursor rule: `.cursor/rules/portfolio-agent.mdc`
- [x] `AGENTS.md`
- [x] Typed `content/` with verified facts and explicit placeholders
- [x] PR 1 foundation app (Next.js, theme, primitives, content module)
- [x] PR 2 hero + navigation
- [x] PR 3 professional story
- [x] PR 4 projects + case studies
- [x] PR 5 GSAP + 3D
- [x] PR 6 production polish
- [x] PR A header, resume utilities, hero identity, skills copy
- [x] PR B DFC case-study scroll story (`project.story`, GSAP pin)
- [x] PR C AptiBooster pin + Certificate Generator how-it-works + case-study reading aids
- [x] PR D contact form + private feedback (`feat/contact-and-feedback`)
- [x] PR E admin feedback dashboard + dynamic testimonials (plus admin edit & testimonials polish)
- [x] PR F all projects / archive + achievement integration (`feat/work-archive`)
- [x] PR G purposeful animation polish + evidence-driven interactions (`feat/evidence-interactions`)
- [x] AI Portfolio Assistant + chapter-scoped Q&A + free-tier fallback + Supabase rate limits
- [x] Private Admin Job-Prep Workbench (`/admin/job-prep`) with archive project swap & 1-page budget
- [x] Private Visitor Analytics (`/admin/analytics`) with salted hashes & 4-layer owner exclusion
- [x] Android showcase asset & runtime perf (`perf/android-showcase-assets`)
- [x] React optimization PRs 1–4 (`PortfolioAssistant`, `useMediaQuery`/`usePresencePhase`, `JobPrepWorkbench`, `FeedbackCard`/`WorkArchive`)
- [x] PR 5 — Admin navigation transitions (`FeedbackFilters` + `AdminNavLinks` `useTransition` + `useOptimistic` on `force-dynamic` routes)
- [x] PR 6 — Shared modal focus trap (`lib/hooks/useDialogFocusTrap.ts`), lazy-loaded `TestimonialModal`, shared `lib/initials.ts`, and remove dead `ConfirmDeleteButton.tsx`
- [x] PR 7 — `SiteHeader` separation of concerns (`components/sections/site-header/`) and pure RSC `components/sections/index.ts` barrel
- [x] PR 8 — Admin feedback folder tidy (`components/admin/feedback/`) and repo-wide Tailwind v4 canonical/conflict warning sweep
- [x] PR H final responsive / a11y / performance QA (`chore/final-qa`)
- [x] Dynamic public resume route (`/resume`) + private `/admin/resume` Supabase Storage manager (`feat/dynamic-resume`)
- [x] Testing PR 1 — Vitest setup + pure lib unit tests (`test/vitest-setup`)
- [x] Testing PR 2 — Pure logic unit tests (auth, rate-limit, analytics, initials, job-prep) (`test/pure-logic-coverage`)
- [x] Testing PR 3 — Component tests with React Testing Library (FeedbackForm, InquiryForm, ResumeManager) (`test/component-tests`)
- [x] Testing PR 4 — Playwright E2E browser tests (`e2e/`, `playwright.config.ts`) (`test/playwright-e2e`)

PR 6 ships Metadata/Open Graph (canonical `https://ravidubey.in`), robots,
sitemap, icons, skip-to-content, and route loading/error/not-found states.
Reduced-motion and 3D fallbacks remain as shipped in PR 5.

### Case-study scroll story

Optional `project.story` in `content/types.ts`: narrative blocks stay in normal flow; chapters can pin. Chapter `metricIds` resolve through `content/metrics.ts`. Do not hardcode those values in UI. Citing Google Play Console or Play delivery in copy is fine. Do not publish Play Console **dashboard** screenshots in the UI—state verified figures in `content/metrics.ts` only. DFC’s story is the Zoom Meeting SDK moved to an Android Dynamic Feature Module / on-demand delivery. 161 MB is the on-demand feature_zoom module; 161.1 MB is Release delivery reduction vs 177 MB Zoom-in-base production—not compression. AptiBooster’s story is the live test client, API-backed analysis and report UX, the constrained-device Home lab, selective query persistence, and the verified release-size metric. Certificate Generator uses `story.narrative` only (static how-it-works: request → approval → pdf-lib → Google Drive); do not pin it. Personal/learning, not employment; verified 400+ pending / 466+ issued stay on the standard metrics section. All case studies get prev/next. Do not add a sticky chapter TOC in the pin story. Other case studies keep the standard layout until they have `story` content.

GSAP for that story lives in `components/sections/case-study/CaseStudyStoryMotion.tsx` and only targets `[data-case-story-*]` on `/work/[projectId]`. Scroll progress is the story. Desktop pins one beat at a time beside one phone: the screen stays blank on the short Before beat, the download UI fades in on Architecture, and Product flow crossfades download → restart → join inside the same frame. Later beats keep the last screen. Below 1024px the beats stack and that same single phone sits above them (no per-chapter frames). `prefers-reduced-motion: reduce` shows every beat at once with the last screen visible. Do not call `ScrollTrigger.getAll()` — the career journey uses the same plugin on the homepage.

Do not add post-DFM challenge beats or version-specific failure copy until Ravi verifies it in `content/`. DFC gallery includes cancel-download and returning-to-lecture shots; the pinned story still crossfades download → restart → join unless PR scope extends the motion. `TODO_` screenshot srcs do not render.

### Local Windows note

This machine’s npm config currently reports `os=linux`, so optional Tailwind / Lightning CSS Windows bindings are skipped unless you install with:

```bash
npm install --os win32 --cpu x64
```

Production build uses Webpack (`next build --webpack`) because Turbopack still fails to load the Lightning CSS native binding on this setup.

`next.config.ts` sets `agentRules: false` so `next dev` does not rewrite this file.

PR 5 keeps the R3F scene behind complete DFC App and AptiBooster screenshot
sets. Both apps now have real `/screenshots/...` WebP paths, so the work
section can request the lazy Three.js chunk (with static / reduced-motion /
WebGL fallbacks still in place).

### Android showcase visual contract

Do not re-ask Ravi for these. Keep them unless he changes them.

- No G logo on the back. Keep silhouette, camera bar, and marks original enough for possible commercial use / licensing. Camera bar must read as a generic premium Android slab, not a retail OEM clone.
- Back **RD** mark (`BackLogoRD`): original lettering shipped on the rear glass, not a G-style OEM mark. No OEM brand colors, no G geometry.
- Back glass: charcoal `#1e1e1e`, even satin sheen. Not void black, not light/blue grey, not HDRI blobs/circles/zig-zags.
- Back metal rim: same side-frame metal wrapping over the rear curve. Visible as a thin reflecting lip (not a second color, not a thick bezel). Glass sits on the back cap so that wrap is not covered.
- Corner radii are concentric CSS-style: inner = outer − inset. Frame → glass → screen, and frame → back glass. Never pick an inner radius independently.
- Front display bezel: keep very thin; only nudge it, never a thick black frame.
- Camera island: true stadium. Left and right ends must match. No metal crescent on the left (side antenna must not wrap onto the back at the island).
- Lenses: dark glass with real reflection. Do not wash them to blue-grey.
- Volume and power: raised nubs, readable even from a straight-on back view.
- Mic on top only. Bottom: USB-C + two speakers. No extra bottom pin.
- Side metal must stay readable. Buttons sit on the rail face.

### Android showcase — later PRs (do not implement until asked)

- Front **notch / punch-hole**: change or refine the selfie cutout.
- **USB-C** charging port: more realistic cavity, contacts, and edge detail.
- **Speakers and mics**: tighter grille / hole detailing (bottom speakers + top mic).
- **Camera lens holes and layout**: refine wells, rings, and spacing on the island.
- Other small chassis/notch/port/grille refinements as they come up (do not start these unless Ravi asks). Note: `BackLogoRD` and `LimelightLamp` are already shipped.

### Android showcase — performance optimization PR (shipped)

Dedicated PR only. **Goal:** reduce first-visit jank and main-thread cost while keeping the showcase **visually the same** at desktop Work size (no softer metal, no mushy screenshots, no visible LOD). Do not trade quality for bytes without a side-by-side check at 1280px+ on the Work panel.

**Showcase modes (no video hero):** Desktop uses live WebGL 3D when viable. The 2D `AndroidPhoneFrame` is the **only** fallback — loading cover, mobile layout, `prefers-reduced-motion`, missing WebGL, or scene error (`SceneErrorBoundary` / context lost). Do **not** add pre-rendered video or image-sequence replacements for the 3D phone. Once WebGL is ready on desktop, **always** reveal 3D and keep it — do not leave users on the 2D frame forever after fast scrolling.

**3D assets (showcase on `SiteMetrics`; keep out of Impact/hero):**

Measured 2026-09-26 from disk / GLB JSON. Fill After in the perf PR, then set `previous` / `reduction` on `site-phone-glb`, `site-studio-hdr`, and `site-3d-payload`.

| What | Before | After |
| --- | --- | --- |
| `public/models/android-phone.glb` | 9,363,152 bytes (8.93 MiB) | 2,454,136 bytes (2.34 MiB, −73.8%) |
| GLB topology | 120 meshes, 269,207 vertices, 135,275 triangles | 109 meshes, 61,283 indexed vertices (−77.2%), 45,839 triangles (−66.1%) |
| `public/hdri/studio_small_08_512.hdr` (was `1k.hdr`) | 1,508,872 bytes (1.44 MiB) | 389,497 bytes (0.37 MiB / 380 KiB, −74.2%) |
| 3D critical-path download (GLB + HDR) | 10,872,024 bytes (10.37 MiB) | 2,843,633 bytes (2.71 MiB, −73.8%) |

Builder tessellation in `scripts/build-android-phone-glb.mjs`: main extrude `curveSegments` **64→28**, `bevelSegments` **12→6**; screen/ring `ShapeGeometry` segments **64→28**; camera-bar extrude `curveSegments` **48→24** / `bevelSegments` **16→6**; side buttons `curveSegments` **28→14** / `bevelSegments` **8→4**; lens cylinders/polar optics halved (`64→32`) + `mergeVertices` indexing across all meshes.

Screen map: `SCREEN_MAP_MAX_WIDTH` **720** in `MobileShowcaseScene.tsx`. 2D frame uses full WebP.

Screenshot WebPs (7 files, DFC + AptiBooster): 305,482 bytes (0.29 MiB). Not a primary optimization target.

**Portfolio site — Lighthouse (showcase on `SiteMetrics`; re-run after perf work):**

Lighthouse 12.8.2, production `next start` at `http://127.0.0.1:3001` (`next build --webpack`), homepage `/`, 2026-09-26. Single lab run (not PageSpeed Insights on ravidubey.in). Re-run after perf work with the same CLI flags before updating `site-lighthouse-*` metrics.

| Category | Mobile before | Desktop before | After |
| --- | --- | --- | --- |
| Performance | **93** | **100** | |
| Accessibility | **96** | **96** | |
| Best Practices | **100** | **100** | |
| SEO | **100** | **100** | |

Core Web Vitals (same runs):

| Metric | Mobile before | Desktop before | After |
| --- | --- | --- | --- |
| FCP | 1.2 s | 0.3 s | |
| LCP | 3.3 s | 0.6 s | |
| TBT | 40 ms | 6 ms | |
| CLS | 0 | 0 | |
| Transfer | 300 KB | 3.2 MB (3D assets load on desktop) | |

Notes from this run: a11y **96** is a `<dl>` structure fail; mobile Performance is pulled by LCP (~3.3 s); desktop transfer is large because the GLB + HDR load. Do not invent a public “Lighthouse 100” claim from this localhost lab.

**Optimization backlog (priority order):**

1. **Geometry in the builder** — Lower tessellation in `build-android-phone-glb.mjs` (e.g. extrude `curveSegments` 64→~24, bevel segments, screen shape segments). Rebuild GLB; compare silhouette and camera bar at Work panel size before accepting.
2. **GLB transport compression** — Post-process export with `@gltf-transform/cli` (quantize + **meshopt** or **draco**). Wire decoder in `MobileShowcaseScene` / `useGLTF` if needed. Target much smaller download + faster parse; verify materials still match after `applyBackGlassFinish`.
3. **Lighting / IBL** — Replace or supplement runtime HDR with a **small pre-baked cubemap** or lighter preset so first frame avoids heavy HDR decode + PMREM on the critical path. Match current metal/glass look; keep `Android showcase visual contract` colors.
4. **Shader warm-up** — Keep `compileAsync` + yield-to-input (`sceneScheduler.ts`); extend only if profiling shows remaining hitches.
5. **Load scheduling** — Background preload on desktop (`MobileShowcaseEnhancement.tsx`) is in place; tune `rootMargin` / idle yielding only with Performance panel evidence — no “wait for scroll pause” before revealing 3D.
6. **Screenshots** — Keep source WebPs; only raise 3D screen-map resolution if a blind A/B shows softness **on the 3D plane** (not the 2D frame).

**Out of scope for this PR:** video or image-sequence heroes, removing desktop WebGL, or cosmetic chassis items listed under “later PRs” above.

**Validation:** hard refresh → scroll from hero through Work with short pauses and continuous scroll; 3D must appear when ready. Lighthouse / Performance recording on Work section; compare GLB transfer size and long tasks before vs after. `npm run build:phone-model` + production build on Windows webpack path.

**Suggested branch:** `perf/android-showcase-assets` (or similar). **Model:** frontier only if decoder + material regressions are hard; otherwise standard.

## Placeholders that still need Ravi

Search `TODO_` in `content/`. Do not fill these from conversation memory. Examples:

- B.Tech start / end dates
- Location
- Testimonials
- Headshot / photo OG image (typographic OG cards are in place until then)
- Preferred public email if `ravidubey.personal@gmail.com` should not be the canonical contact