import type { Project } from "./types";

export const projects: Project[] = [
  {
    id: "dfc-app",
    name: "DFC",
    kind: "production-app",
    prominence: 1,
    year: "2024 – 2026",
    category: "production",
    tagline: "Production education app with on-demand Zoom delivery.",
    summary:
      "Production application with 10K+ downloads, listed on Google Play as Dnyandeep Foundation Centre. Owned the revamp on the existing listing — a new TypeScript codebase with onboarding, deep links, offline usage, role-based access, Kotlin/Android native modules where needed, and Android delivery architecture.",
    role: "Software Engineer 1 (Mobile) · production ownership",
    downloads: "10K+",
    storeUrl:
      "https://play.google.com/store/apps/details?id=com.qkclass.dfc",
    technologies: [
      "React Native",
      "TypeScript",
      "Firebase",
      "OneSignal",
      "TanStack Query",
      "Kotlin",
      "Android (native)",
      "Zoom Meeting SDK",
      "Google Play In-App Updates",
      "Axios",
      "Context API",
      "Formik",
      "Yup",
    ],
    highlights: [
      "Led the DFC mobile revamp on the existing Play listing: new TypeScript and TanStack Query codebase with auth/API integration and the full student onboarding flow built from scratch.",
      "Shipped a Firebase Crashlytics logger for fatal and non-fatal exceptions, with stack trace, API URL, and component context, plus selective axios interceptors that report actionable failures without flooding Crashlytics.",
      "One Play listing for students, teachers, and admins—role-based access in the same product, not separate apps.",
      "Shipped lazy-loaded navigators and startup-path refactors: p90 app start ~894 ms → 794 ms on production Android (~100 ms / 11.2% faster). Internal profiling showed ~5 MB less JS heap at Home idle after the same work. Deep-link navigation and offline usage for core flows.",
      "Optimized the production Android App Bundle on Google Play from 21.02 MB on an earlier production release to 15.9 MB new-install size today (5.12 MB / 24.36%) on the same listing.",
      "Delivered Zoom via an on-demand Android Dynamic Feature Module (161 MB on Play) with download progress, cancel, and seamless post-install restart—cutting base download from 177 MB to 15.9 MB (9 s download, 94 s faster).",
      "Production stability: 0.1% user-perceived crash rate on current production (Google Play)—10.36% lower than baseline, achieved through structured crash monitoring, defensive error boundaries, and proactive stability fixes.",
    ],
    caseStudyHighlights: [
      "Built form management and schema-based client validation using Formik and Yup across multi-step student onboarding, auth, and profile workflows with role-based routing.",
      "Engineered centralized Axios request interceptors to bridge dual API token conventions across legacy and modern endpoints without UI coupling.",
      "Consolidated duplicate empty and error state screens into shared status components — eliminating ~30 redundant files and cutting 700+ lines of duplicate code to prevent UI drift.",
      "Integrated OneSignal for push notifications and in-app messaging on the production app.",
      "Shipped Google Play in-app updates so users can install new releases from inside the app.",
      "Upgraded React Native from 0.76.5 to 0.81.0 to comply with Google Play target API policies and add support for modern Android versions (Android 15 and 16), updating dependencies, configuring edge-to-edge layouts, and validating cross-version behavior.",
    ],
    metricIds: [
      "dfc-bundle-optimization",
      "dfc-zoom-delivery",
      "dfc-zoom-new-install-size",
      "dfc-zoom-download-time",
      "dfc-zoom-time-improvement",
      "dfc-crash-rate-improvement",
      "dfc-app-start-p90",
      "dfc-js-heap-home-idle",
    ],
    story: {
      eyebrow: "On-demand Zoom delivery",
      title: "The meeting SDK left the base download.",
      lead: "Live lectures in the new app use the Zoom Meeting SDK. On Google Play it ships in an on-demand module so the first install stays small (15.9 MB); meeting tools download when a student joins a live lecture.",
      narrative: [],
      chapters: [
        {
          id: "dfc-zoom-before",
          eyebrow: "Before",
          title: "From external links to an embedded SDK",
          body: "The legacy app redirected students out to external Zoom links in a browser or the Zoom app. Bringing live lectures fully into the new app with the Zoom Meeting SDK solved the fragmented UX, but bundling it directly in the base build resulted in a 177 MB initial download before any student joined a lecture.",
          metricIds: [],
          ai: {
            notes: [
              "Legacy DFC redirected students to external browser or Zoom app links for live lectures.",
              "Embedding the Zoom Meeting SDK directly into the base build pushed the prior production new-install size to 177 MB.",
              "Moving Zoom to an Android Dynamic Feature Module kept the base APK/AAB download at 15.9 MB (a 161.1 MB release delivery reduction on that install path, not code compression).",
            ],
            suggestedQuestions: [
              "Why did embedding Zoom push the base download to 177 MB?",
              "Why is the 161.1 MB reduction not code compression?",
            ],
          },
        },
        {
          id: "dfc-zoom-architecture",
          eyebrow: "Architecture",
          title: "On-demand meeting tools",
          body: "On Google Play, the Meeting SDK ships as an on-demand module. The first install stays small; meeting tools download when a student joins a live lecture.",
          metricIds: [],
          screenshots: [
            {
              src: "/screenshots/dfc-app/zoom-on-demand.webp",
              alt: "DFC live lectures with on-demand Zoom module download in progress",
            },
          ],
          ai: {
            notes: [
              "Zoom Meeting SDK is packaged as an Android Dynamic Feature Module (feature_zoom, 161 MB) delivered on-demand via Google Play.",
              "First install downloads only the 15.9 MB base bundle; feature_zoom is fetched only when a student taps to join a live lecture.",
            ],
            suggestedQuestions: [
              "How does the feature_zoom Dynamic Feature Module stay out of the 15.9 MB base install?",
              "When does Google Play download the 161 MB Zoom module?",
            ],
          },
        },
        {
          id: "dfc-zoom-download",
          eyebrow: "On-demand flow",
          title: "Download progress and cancel",
          body: "First join initiates the on-demand module download with live progress tracking and cancel capability, ensuring students on cellular data have full control before large asset transfers proceed.",
          metricIds: [],
          screenshots: [
            {
              src: "/screenshots/dfc-app/zoom-on-demand.webp",
              alt: "DFC live lectures with on-demand Zoom module download in progress",
            },
          ],
          ai: {
            notes: [
              "Play Core / Play Feature Delivery state listener tracks module download progress in real time.",
              "Students on cellular connections can cancel the 161 MB transfer mid-download without breaking the lecture screen.",
            ],
            suggestedQuestions: [
              "How did Ravi handle download progress and cancellation for students on cellular data?",
            ],
          },
        },
        {
          id: "dfc-zoom-restart",
          eyebrow: "Restart & join",
          title: "Clean runtime reload, seamless join",
          body: "Once downloaded, the app prompts for a quick restart so native symbols load cleanly into the runtime. It persists the lecture target, requests camera and microphone permissions, and navigates straight into the join preview.",
          metricIds: [],
          screenshots: [
            {
              src: "/screenshots/dfc-app/zoom-restart-after-download.webp",
              alt: "DFC prompt to restart after meeting tools are downloaded",
            },
            {
              src: "/screenshots/dfc-app/zoom-join-preview.webp",
              alt: "DFC Zoom join preview before entering a live lecture",
            },
          ],
          ai: {
            notes: [
              "After feature_zoom finishes downloading, the app prompts a quick restart so native symbols load cleanly into the Android runtime.",
              "The target lecture ID is persisted across the restart, followed by camera/microphone permission checks and direct navigation into the Zoom join preview.",
            ],
            suggestedQuestions: [
              "Why does DFC prompt for a restart after feature_zoom finishes downloading?",
              "How does it return the student to the right lecture after restarting?",
            ],
          },
        },
        {
          id: "dfc-zoom-engineering",
          eyebrow: "Under the hood",
          title: "Native splits, older versions, and low-end devices",
          body: "Moving a 161 MB native SDK out of the base build introduced complex runtime challenges. Dynamic feature modules require SplitCompat classloader handling on older Android versions where dynamic .so libraries aren't automatically in path. On memory-constrained devices, loading heavy C++ binaries in-flight risked native link failures and memory pressure. Resolved these through isolated split loading, defensive runtime fallbacks, and lifecycle patches so host and student video streams worked reliably across both low-end phones and modern Android releases—not just a better store listing.",
          metricIds: [],
          ai: {
            notes: [
              "Zoom's SDK calls System.loadLibrary(), which does not reliably search SplitCompat paths after on-demand DFM install.",
              "API-gated native preload: Android 12+ (API 31+) stays on the proven 16-lib SplitInstallHelper list; Android 10–11 (API <= 30) uses an expanded legacy preload (including zNetUtils, zMsgUI, and TFLite CPU/GPU) plus absolute-path loading.",
              "To prevent OOM on 4 GB RAM devices (e.g., Redmi Note 7 Pro) and splash-screen ANRs, heavy video libs (viper, viper_neon, usb-1.0, uvc) are skipped at cold start, cold-start preloading runs off the main thread, and viper is deferred off the UI thread right before Preview Join.",
              "On Android 10, plain addAssetPath was wiped when WebView rebuilt ResourcesImpl during Preparing meeting; registering all feature_zoom split APKs directly onto the process ResourcesKey kept Zoom UI resources intact without resource-lock ANRs.",
              "Delivered Play's REQUIRES_USER_CONFIRMATION dialog via MainActivity's ActivityResultLauncher (since RN drops startActivityForResult), hardened SoLoader.init() against stale SplitCompat ghost paths after Clear Data, and tightened Preview/Recents/logout lifecycle handling.",
            ],
            suggestedQuestions: [
              "How did SplitCompat and native .so loading issues show up on Android 10 / low-end devices?",
              "How were 4 GB device OOMs, WebView resource wipes, and Play confirmation loops resolved?",
            ],
          },
        },
        {
          id: "dfc-zoom-result",
          eyebrow: "Verified result",
          title: "What Google Play recorded",
          body: "Play lists a 15.9 MB base install and a 161 MB on-demand Zoom module. Prior production with Zoom in the base download was 177 MB → 15.9 MB now (161.1 MB less on that path), 9 seconds to download, and 94 seconds faster than the prior release.",
          metricIds: [
            "dfc-zoom-delivery",
            "dfc-zoom-new-install-size",
            "dfc-zoom-download-time",
            "dfc-zoom-time-improvement",
          ],
          ai: {
            notes: [
              "Google Play Console production figures: 15.9 MB base install + 161 MB on-demand feature_zoom module.",
              "177 MB prior Zoom-in-base new install -> 15.9 MB base now = 161.1 MB release delivery reduction.",
              "Base download time measured at 9 s (94 s faster than prior production).",
              "Separate R8/ProGuard/App Bundle work reduced the base bundle itself from 21.02 MB to 15.9 MB (5.12 MB / 24.36%).",
            ],
            suggestedQuestions: [
              "What is the difference between the 161.1 MB delivery reduction and the 24.36% base bundle reduction?",
              "What download time improvement did Google Play record?",
            ],
          },
        },
      ],
    },
    caseStudyHref: "/work/dfc-app",
    workShowcaseScreenshots: [
      "/screenshots/dfc-app/student-onboarding.webp",
      "/screenshots/dfc-app/zoom-on-demand.webp",
      "/screenshots/dfc-app/zoom-restart-after-download.webp",
      "/screenshots/dfc-app/zoom-join-preview.webp",
    ],
    screenshots: [
      "/screenshots/dfc-app/student-onboarding.webp",
      "/screenshots/dfc-app/zoom-on-demand.webp",
      "/screenshots/dfc-app/zoom-cancel-download.webp",
      "/screenshots/dfc-app/zoom-dfm-preparing.webp",
      "/screenshots/dfc-app/zoom-restart-after-download.webp",
      "/screenshots/dfc-app/zoom-returning-to-lecture.webp",
      "/screenshots/dfc-app/zoom-starting-lecture.webp",
      "/screenshots/dfc-app/zoom-join-preview.webp",
      "/screenshots/dfc-app/student-batches.webp",
    ],
  },
  {
    id: "aptibooster",
    name: "AptiBooster",
    kind: "production-app",
    prominence: 2,
    year: "2024 – 2025",
    category: "production",
    tagline:
      "Live test telemetry is the source of truth; the mobile app integrates APIs for analysis and reports.",
    summary:
      "Production aptitude app with 1K+ downloads, built substantially from scratch. Scoring, peer comparison, and structured analysis data come from one live test client; the mobile app surfaces API-backed insights (including backend-generated analysis and reports).",
    role: "Software Engineer 1 (Mobile) · substantial development from scratch",
    downloads: "1K+",
    storeUrl:
      "https://play.google.com/store/apps/details?id=com.aptibooster",
    technologies: [
      "React Native",
      "TypeScript",
      "Firebase",
      "Razorpay React Native SDK",
      "Gifted Charts",
      "TanStack Query",
      "MathJax",
      "Microsoft Clarity",
      "Google Play In-App Updates",
      "Context API",
      "Axios",
      "Formik",
      "Yup",
    ],
    highlights: [
      "Built the live test client so revisits, option changes, and countdown time stay consistent enough to power scoring, peer comparison, and structured analysis data.",
      "In-app subscription payments via Razorpay.",
      "Integrated API-backed analysis UX: insight callouts on full test analysis, personalized suggestions on Analytics, and downloadable performance reports from Profile—the backend produces the content; the app renders and ships the flows.",
      "Engineered a multi-step student onboarding flow with step-level persistence, allowing users to safely exit and resume registration without losing progress.",
      "Built an adaptive flashcard review system with 3-tier mastery tracking (Learning, Reviewing, Mastered) and spaced repetition — repeating questions until mastered twice, with instant verification and haptic feedback.",
      "Enforced a chapter-based trial (first 2 chapters per subject) across tests, flashcards, and search; subscriptions unlock the rest of the syllabus and full analysis.",
      "Rendered exam content with HTML + LaTeX (MathJax when math-tex is present) so tables, formulae, and explanations stay readable in live test, review, and flashcards.",
      "Release optimization from 23.7 MB to 20.4 MB (3.3 MB / ~13.9%).",
      "On constrained Android devices with limited memory and storage, cold-start Home could scroll while taps stayed unresponsive for a long stretch—an issue that did not surface on mid-range or high-end devices, or on the same hardware under a newer Android version. Deferred navigation stacks with lazy loading and streamlined startup and Home content load so taps register as soon as Home is shown.",
      "Migrated to TanStack Query’s official MMKV persist client: throttled disk writes, selective dehydrate (Home, profile, and analytics summaries persist; large test and analysis payloads stay in memory only), and removed a legacy unbounded on-disk cache blob.",
      "Engineered multi-entity Global Search across tests, chapters, subjects, flashcard decks, and core screens using TanStack Query infinite pagination (15 items/page), 500ms input debounce, MMKV-persisted recent searches, and direct deep linking into target screens.",
    ],
    caseStudyHighlights: [
      "Shipped Google Play in-app updates so users can install new releases from inside the app.",
    ],
    metricIds: [
      "aptibooster-downloads",
      "aptibooster-bundle-optimization",
      "aptibooster-home-js-cpu-lab",
      "aptibooster-home-js70-samples-lab",
      "aptibooster-home-pss-lab",
    ],
    story: {
      eyebrow: "Live test client",
      title: "The timed attempt is the source of truth.",
      lead: "Scoring, peer comparison, and structured analysis all read from one live test client. The app integrates the APIs for analysis and reports, and the production release stays usable on constrained Android devices.",
      narrative: [],
      chapters: [
        {
          id: "aptibooster-test-source",
          eyebrow: "Source of truth",
          title: "One timed attempt",
          body: "The live test client records the attempt. Revisits, option changes, and countdown time stay consistent enough to power scoring, peer comparison, and structured analysis data.",
          metricIds: [],
          ai: {
            notes: [
              "The AptiBooster mobile test client captures question revisits, option changes, and countdown timing during each attempt.",
              "Keeping that attempt telemetry consistent on-device powers downstream scoring, peer comparison, and analysis.",
            ],
            suggestedQuestions: [
              "What telemetry does the AptiBooster live test client record during an attempt?",
            ],
          },
        },
        {
          id: "aptibooster-test-client",
          eyebrow: "Test client",
          title: "Telemetry the rest of the app can trust",
          body: "Peer comparison, speed versus accuracy, difficulty, consistency, and subject breakdowns trace back to that same attempt. The mobile client is the source of truth for the data those surfaces use.",
          metricIds: [],
          screenshots: [
            {
              src: "/screenshots/aptibooster/test-session.webp",
              alt: "AptiBooster live test with a match-the-following question",
            },
          ],
          ai: {
            notes: [
              "Peer comparison, speed vs. accuracy, difficulty mapping, consistency index, and subject breakdowns all read from the same attempt telemetry produced by the mobile client.",
            ],
            suggestedQuestions: [
              "How do AptiBooster analytics surfaces stay consistent with the test session?",
            ],
          },
        },
        {
          id: "aptibooster-analysis-flow",
          eyebrow: "Product flow",
          title: "Analysis, suggestions, and reports",
          body: "After the attempt, overview and full test analysis read that telemetry. Insight callouts, Analytics suggestions, and Profile downloadable reports are mobile surfaces on production APIs. The backend produces the analysis content; the app renders and ships the flows.",
          metricIds: [],
          screenshots: [
            {
              src: "/screenshots/aptibooster/test-overview.webp",
              alt: "AptiBooster post-test overview",
            },
            {
              src: "/screenshots/aptibooster/test-analysis-charts.webp",
              alt: "AptiBooster full test analysis with topic difficulty and strength mapping",
            },
            {
              src: "/screenshots/aptibooster/test-analysis.webp",
              alt: "AptiBooster full test analysis with strength mapping and consistency index",
            },
          ],
          ai: {
            notes: [
              "The backend generates the analysis content; Ravi's mobile app ships the post-test overview, full analysis charts, insight callouts, analytics suggestions, and downloadable reports on production APIs.",
            ],
            suggestedQuestions: [
              "Which parts of AptiBooster's analysis flow are built in the mobile app vs. the backend?",
            ],
          },
        },
        {
          id: "aptibooster-home",
          eyebrow: "Constrained devices",
          title: "Home taps register on a tight phone",
          body: "On constrained Android devices with limited memory and storage, cold-start Home could scroll while taps stayed unresponsive for a long stretch. That did not show up on mid-range or high-end devices, or on the same hardware under a newer Android version. Deferred navigation stacks, lazy loading, and a lighter startup and Home content load so taps register as soon as Home is shown. The figures are a controlled lab on that low-end phone, before and after the production release that shipped the fix: Flashlight JS-thread CPU over a 15-second Home window, the share of samples at or above 70%, and dumpsys Total PSS after Home.",
          metricIds: [
            "aptibooster-home-js-cpu-lab",
            "aptibooster-home-js70-samples-lab",
            "aptibooster-home-pss-lab",
          ],
          // No Home capture in repo yet — keep last analysis screen until a
          // Home (or short cold-start → Home) asset is added.
          ai: {
            notes: [
              "Controlled Flashlight lab on a constrained Android phone before vs. after shipping deferred navigation stacks, lazy loading, and lighter Home content load.",
              "JS-thread CPU over a 15s Home window dropped from 29.1% to 2.8%; samples >= 70% CPU dropped from 15.6% (11/70) to 0% (0/70); dumpsys Total PSS dropped from 273 MB to 180 MB.",
              "This Home lab optimization is separate from the 23.7 MB -> 20.4 MB Play release-size reduction.",
            ],
            suggestedQuestions: [
              "How did Ravi fix unresponsive Home taps on low-end Android phones?",
              "What did the Flashlight Home CPU and memory lab measure?",
            ],
          },
        },
        {
          id: "aptibooster-persist",
          eyebrow: "Cache",
          title: "Summaries persist; large payloads stay in memory",
          body: "TanStack Query’s official MMKV persist client replaced a legacy unbounded on-disk cache. Disk writes are throttled. Home, profile, and analytics summaries persist; large test and analysis payloads stay in memory only.",
          metricIds: [],
          ai: {
            notes: [
              "Replaced a legacy unbounded on-disk cache with TanStack Query's official MMKV persist client with throttled disk writes.",
              "Lightweight Home, profile, and analytics summaries persist to MMKV; large test and analysis payloads stay in memory only to avoid disk bloat.",
            ],
            suggestedQuestions: [
              "Why did AptiBooster switch to selective TanStack Query MMKV persistence?",
            ],
          },
        },
        {
          id: "aptibooster-release",
          eyebrow: "Verified result",
          title: "A smaller production release",
          body: "The production release is smaller. The figure below is the verified size change on that release.",
          metricIds: ["aptibooster-bundle-optimization"],
          ai: {
            notes: [
              "AptiBooster's production release size dropped from 23.7 MB to 20.4 MB (13.9% reduction).",
              "Note: this release-size metric is distinct from the constrained-device Flashlight Home lab.",
            ],
            suggestedQuestions: [
              "What was the verified production release-size reduction for AptiBooster?",
            ],
          },
        },
      ],
    },
    caseStudyHref: "/work/aptibooster",
    workShowcaseScreenshots: [
      "/screenshots/aptibooster/test-session.webp",
      "/screenshots/aptibooster/test-overview.webp",
      "/screenshots/aptibooster/test-analysis-charts.webp",
      "/screenshots/aptibooster/test-analysis.webp",
    ],
    screenshots: [
      "/screenshots/aptibooster/test-session.webp",
      "/screenshots/aptibooster/test-overview.webp",
      "/screenshots/aptibooster/test-analysis-charts.webp",
      "/screenshots/aptibooster/test-analysis.webp",
      "/screenshots/aptibooster/question-review.webp",
    ],
  },
  {
    id: "inkyst",
    name: "Inkyst",
    kind: "independent-contribution",
    prominence: 3,
    year: "2024",
    category: "web",
    tagline: "Independent frontend contribution to selected production pages.",
    summary:
      "Voluntary frontend contribution: selected web pages implemented from Figma as responsive React/TypeScript UI. Do not claim product ownership. The website may currently be unavailable.",
    role: "Independent Frontend Contribution",
    websiteMayBeUnavailable: true,
    technologies: [
      "React",
      "TypeScript",
      "Ant Design",
      "SCSS",
      "React Router",
      "Tailwind CSS",
      "Figma",
    ],
    highlights: [
      "Voluntary / unpaid contribution.",
      "Selected web page implementations.",
      "Figma to responsive React/TypeScript UI using Ant Design and SCSS.",
      "Production website contribution.",
    ],
    metricIds: [],
    screenshots: [],
  },
  {
    id: "ikior",
    name: "IKIOR",
    kind: "internship",
    prominence: 4,
    year: "2023",
    category: "mobile",
    tagline: "Wellness mobile internship—period tracking as the hero feature.",
    summary:
      "Software Engineer Intern, May 2023 – Nov 2023. Mobile-only work on a life-and-wellness app: period tracking was the hero feature at the time, with UI inspired by established period and health apps on the Play Store. IKIOR has since shipped a major revamp—today’s app focuses on diet, health, sleep, and care with new UI; most period-tracking and related flows from this era were removed.",
    role: "Software Engineer Intern",
    liveUrl: "https://www.ikior.com/",
    technologies: [
      "React Native",
      "JavaScript",
      "Redux Toolkit",
      "Context API",
      "Localization",
      "React Native Video",
      "Figma",
    ],
    highlights: [
      "Period-tracking hero feature: cycle calendar with marked dates and per-day UI built to show insights as analysis and calculations were planned.",
      "Instagram Reels–inspired experience using react-native-video.",
      "Multi-step form flow for period-tracking reports—collecting inputs and presenting a results experience (content was envisioned with clinical input; that scope was not shipped).",
      "Health, Care, and Sleep wellness section UI from Figma—largely removed or redesigned in later revamps.",
    ],
    metricIds: [],
    screenshots: [],
  },
  {
    id: "certificate-generator",
    name: "Certificate Generator",
    kind: "personal-project",
    prominence: 5,
    year: "2024",
    category: "fullstack",
    featuredPersonal: true,
    tagline: "Personal MERN stack project for certificate requests and PDF delivery.",
    summary:
      "Personal learning / full-stack MERN project. Users request certificates, which can be approved, generated as PDFs via pdf-lib, and stored on Google Drive with shareable links.",
    role: "Personal full-stack project",
    liveUrl: "https://certificate-generator1.netlify.app",
    githubUrl: "https://github.com/rd273001/Certificate_Generator",
    technologies: [
      "React",
      "Tailwind CSS",
      "Node.js",
      "Express.js",
      "MongoDB",
      "Google Drive API",
      "Redux Toolkit",
      "pdf-lib",
      "Axios",
    ],
    highlights: [
      "CRUD and REST APIs for certificate requests (Express, MongoDB, Mongoose).",
      "PDF generation with pdf-lib.",
      "Google APIs client and Google Drive API to upload and manage issued certificates in Drive.",
    ],
    metricIds: [
      "certificate-generator-requests",
      "certificate-generator-issued",
    ],
    screenshots: [],
  },
  {
    id: "portfolio",
    name: "Engineering Portfolio",
    kind: "personal-project",
    prominence: 6,
    year: "2026",
    category: "web",
    tagline: "High-performance production portfolio built with Next.js App Router, GSAP, and AI-assisted workflows.",
    summary:
      "Personal software engineer portfolio and hiring product engineered for ravidubey.in. Built with Next.js App Router, TypeScript, Tailwind CSS, GSAP ScrollTrigger pinned case studies, a performance-tuned 3D/2D React Three Fiber mobile showcase (73.8% smaller 3D payload), a fact-grounded Gemini public assistant with chapter-scoped Q&A, an Auth.js-protected AI job application workbench with 1-page ATS/LaTeX resume tailoring, private Supabase visitor analytics, and Resend email.",
    role: "Creator & Software Engineer",
    liveUrl: "https://ravidubey.in",
    githubUrl: "https://github.com/rd273001/rd-portfolio",
    technologies: [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Gemini API",
      "GenAI",
      "GSAP",
      "React Three Fiber",
      "Three.js",
      "Supabase",
      "Resend",
      "Auth.js",
      "Vitest",
      "React Testing Library",
      "Playwright",
      "Cursor",
      "Antigravity",
    ],
    highlights: [
      "Engineered an accessible, high-performance web platform achieving PageSpeed Insights scores of 100 Mobile, 99 Desktop, 100 Accessibility, and 100 SEO with GSAP ScrollTrigger pinned storytelling.",
      "Built and optimized a hybrid 3D/2D mobile hardware showcase (React Three Fiber, Drei, WebGL), cutting 3D payload 73.8% (10.37 MB to 2.71 MB) via indexed GLB geometry and 512 HDRI downsampling with baked ContactShadows and demand-driven rendering.",
      "Shipped a fact-grounded public Portfolio Assistant (/api/assistant) with chapter-scoped Q&A, free-tier model failover, and Supabase rate limits, plus an Auth.js-gated Job Application Workbench (/admin/job-prep) for 1-page ATS/Overleaf LaTeX tailoring.",
      "Engineered a protected Auth.js Google-authenticated admin portal (/admin/feedback, /admin/analytics, /admin/resume) with Supabase moderation, dynamic testimonials, a dynamic Supabase Storage /resume route, and privacy-safe salted-hash visitor tracking.",
      "Built contact form with validated Next.js API route handlers and direct email delivery via Resend.",
      "Added automated unit, component, and end-to-end test coverage with Vitest, React Testing Library, and Playwright across auth, rate-limiting, analytics, interactive forms, and production routes.",
      "Applied structured AI-assisted development (Cursor & Antigravity) with strictly typed content contracts and strict validation pipelines.",
    ],
    metricIds: [
      "site-lighthouse-mobile-performance",
      "site-lighthouse-desktop-performance",
      "site-3d-payload",
    ],
    screenshots: [],
  },
  {
    id: "jobdekho",
    name: "JobDekho",
    kind: "personal-project",
    prominence: 6,
    year: "2024",
    category: "mobile",
    tagline: "Cross-platform mobile job search and discovery app.",
    summary:
      "Cross-platform mobile application built with Expo React Native that simplifies job discovery. Features intuitive search, category filters, job detail breakdowns, and application workflows designed with a clean mobile-first UI.",
    role: "Personal project · Mobile Developer",
    githubUrl: "https://github.com/rd273001/JobDekho",
    technologies: [
      "React Native",
      "Expo",
      "JavaScript",
      "React Navigation",
      "Axios",
    ],
    highlights: [
      "Built responsive job search UI with instant keyword filtering, location tagging, and job category selectors.",
      "Structured clean mobile navigation flow using React Navigation across tab bars and stack screens.",
      "Designed mobile-friendly job cards with salary badges, requirements breakdown, and direct application links.",
    ],
    metricIds: [],
    screenshots: [],
  },
  {
    id: "quizapp",
    name: "QuizApp",
    kind: "personal-project",
    prominence: 6,
    year: "2024",
    category: "fullstack",
    tagline: "Full-stack online quiz platform with automated scoring.",
    summary:
      "Full-stack MERN online examination platform. Supports user authentication, category-based multiple-choice quizzes, instant score calculation, and an interactive results dashboard.",
    role: "Personal project · Full-Stack Developer",
    liveUrl: "https://quizapp4.netlify.app",
    githubUrl: "https://github.com/rd273001/QuizApp",
    technologies: [
      "React",
      "Vite",
      "Tailwind CSS",
      "Node.js",
      "Express.js",
      "MongoDB",
      "Mongoose",
      "TanStack Query",
      "React Hook Form",
      "React Router",
      "Zod",
      "Axios",
    ],
    highlights: [
      "Engineered full-stack auth and test delivery engine with MongoDB schema validation and Express REST APIs.",
      "Developed interactive quiz runner with active question navigation and automated scoring.",
      "Built results review dashboard displaying instant score calculations and answer explanations.",
    ],
    metricIds: [],
    screenshots: [],
  },
  {
    id: "cnapp-dashboard",
    name: "CNAPP Security Dashboard",
    kind: "personal-project",
    prominence: 6,
    year: "2024",
    category: "web",
    tagline: "Dynamic cloud-native security dashboard with widget controls.",
    summary:
      "Frontend dashboard application built with React, Redux Toolkit, and Tailwind CSS. Enables security teams to visualize and manage cloud-native security widgets dynamically across multiple compliance and vulnerability categories.",
    role: "Personal project · Frontend Developer",
    liveUrl: "https://cnapp-dashboard1.netlify.app/",
    githubUrl: "https://github.com/rd273001/CNAPP-Dashboard",
    technologies: [
      "React",
      "Redux Toolkit",
      "Tailwind CSS",
      "Chart.js",
      "React Chartjs 2",
      "Vite",
    ],
    highlights: [
      "Centralized state management with Redux Toolkit for adding, removing, and toggling security widgets across categories.",
      "Built search filtering enabling instant keyword queries across all visible widgets and category panels.",
      "Integrated Chart.js and React Chartjs 2 to render donut and category charts dynamically.",
    ],
    metricIds: [],
    screenshots: [],
  },
  {
    id: "distance-calculator",
    name: "Google Maps Distance Calculator",
    kind: "personal-project",
    prominence: 6,
    year: "2024",
    category: "web",
    tagline: "Interactive multi-stop driving distance and route planner.",
    summary:
      "Web application that calculates driving distances and travel times between origin and destination with multiple intermediate waypoints using Google Maps JavaScript API and Directions Service.",
    role: "Personal project · Frontend Developer",
    liveUrl: "https://distance-calculator-google-maps.netlify.app/",
    githubUrl: "https://github.com/rd273001/Distance-Calculator-Google-Maps",
    technologies: [
      "React",
      "Google Maps API",
      "Google Cloud",
      "Tailwind CSS",
      "JavaScript",
    ],
    highlights: [
      "Integrated Google Maps Directions API to render interactive multi-stop routes and calculate cumulative driving distance.",
      "Built dynamic waypoint manager allowing users to add, reorder, and remove intermediate stops with real-time recalculation.",
    ],
    metricIds: [],
    screenshots: [],
  },
  {
    id: "movies-app",
    name: "MoviesApp",
    kind: "personal-project",
    prominence: 6,
    year: "2024",
    category: "web",
    tagline: "Responsive movie discovery app with API search and favorites.",
    summary:
      "Responsive movie browsing web application built with React, Vite, Redux, and Tailwind CSS. Fetches movie databases via external REST APIs and supports keyword search, details modal, and persistent local favorites.",
    role: "Personal project · Frontend Developer",
    liveUrl: "https://movies-app3.netlify.app/",
    githubUrl: "https://github.com/rd273001/MoviesApp",
    technologies: [
      "React",
      "Vite",
      "Redux",
      "React Router",
      "Tailwind CSS",
      "Node.js",
      "REST API",
    ],
    highlights: [
      "Integrated movie database APIs for live title search, genre filters, and poster gallery grids.",
      "Implemented Redux state management with local storage synchronization for bookmarking favorite movies.",
    ],
    metricIds: [],
    screenshots: [],
  },
  {
    id: "food-order",
    name: "FoodOrder Mobile App",
    kind: "personal-project",
    prominence: 6,
    year: "2024",
    category: "mobile",
    tagline: "Cross-platform mobile food catalog and ordering client.",
    summary:
      "Cross-platform mobile application for browsing and ordering food, built with React Native for the client interface and Node.js with Express for the catalog and order backend.",
    role: "Personal project · Mobile Developer",
    githubUrl: "https://github.com/rd273001/FoodOrder",
    technologies: [
      "React Native",
      "Node.js",
      "Express.js",
      "MongoDB",
      "REST API",
    ],
    highlights: [
      "Built food catalog with real-time search, price range filtering, and dietary tag filters.",
      "Developed interactive item customization screens with add-on options, cart management, and order summary.",
    ],
    metricIds: [],
    screenshots: [],
  },
  {
    id: "cached-image-gallery",
    name: "Cached Image Gallery",
    kind: "personal-project",
    prominence: 6,
    year: "2024",
    category: "mobile",
    tagline: "Offline-first mobile image gallery with local caching.",
    summary:
      "Offline-first mobile gallery app fetching recent photo streams via the Flickr API. Implements a persistent disk caching layer and drawer navigation so users retain instant offline access to previously loaded images.",
    role: "Personal project · Mobile Developer",
    githubUrl: "https://github.com/rd273001/Cached_Image_Gallery",
    technologies: [
      "React Native",
      "Flickr API",
      "Offline Caching",
      "React Navigation",
    ],
    highlights: [
      "Engineered offline image caching layer ensuring the last viewed photo stream remains accessible without internet connection.",
      "Implemented drawer navigation with smooth screen transitions and adaptive image grid rendering.",
    ],
    metricIds: [],
    screenshots: [],
  },
  {
    id: "rent-pe-car",
    name: "RentPeCar",
    kind: "personal-project",
    prominence: 6,
    year: "2023",
    category: "fullstack",
    featuredPersonal: true,
    tagline: "Full-stack car rental management system with role-based workflows.",
    summary:
      "Full-stack car rental application with Spring Boot and React. Features role-based access control (Admin, Employee, User), fleet inventory management, reservation lifecycle tracking, and relational database mapping with MySQL.",
    role: "Full-Stack Developer",
    githubUrl: "https://github.com/rd273001/RentPeCar",
    technologies: [
      "React",
      "Java",
      "Spring Boot",
      "Spring Data JPA",
      "Hibernate",
      "MySQL",
      "Bootstrap",
      "REST API",
      "Axios",
    ],
    highlights: [
      "Architected multi-tier backend with Spring Boot REST controllers, service layers, and Hibernate ORM entities.",
      "Implemented role-based security separating admin fleet controls, employee booking management, and customer rentals.",
      "Designed responsive React interface for vehicle browsing, real-time availability checks, and reservation forms.",
    ],
    metricIds: [],
    screenshots: [],
  },
];

/**
 * Flagship production case studies ONLY.
 * DFC and AptiBooster are the only two production case studies.
 */
const caseStudyProjectIds = new Set<Project["id"]>([
  "dfc-app",
  "aptibooster",
]);

export function getProject(id: Project["id"]): Project | undefined {
  return projects.find((project) => project.id === id);
}

export function getProjectsByProminence(): Project[] {
  return [...projects].sort((a, b) => a.prominence - b.prominence);
}

export function getCaseStudyProjects(): Project[] {
  return getProjectsByProminence().filter((project) =>
    caseStudyProjectIds.has(project.id),
  );
}

export function getCaseStudyProject(id: string): Project | undefined {
  const project = projects.find((item) => item.id === id);

  if (!project || !caseStudyProjectIds.has(project.id)) {
    return undefined;
  }

  return project;
}

export function getFeaturedPersonalProjects(): Project[] {
  return projects.filter((project) => project.featuredPersonal === true);
}

export function getAllProjects(): Project[] {
  return getProjectsByProminence();
}

export function getProjectsByCategory(category: Project["category"] | "all"): Project[] {
  if (!category || category === "all") {
    return getAllProjects();
  }
  return getAllProjects().filter((project) => project.category === category);
}

export type CaseStudyNavProject = Project & {
  caseStudyHref: string;
};

/** Prev/next among case-study routes (DFC and AptiBooster only). */
export function getAdjacentCaseStudies(id: string): {
  previous: CaseStudyNavProject | null;
  next: CaseStudyNavProject | null;
} {
  const list = getCaseStudyProjects().filter(
    (project): project is CaseStudyNavProject =>
      typeof project.caseStudyHref === "string" &&
      project.caseStudyHref.length > 0,
  );
  const index = list.findIndex((project) => project.id === id);

  if (index < 0) {
    return { previous: null, next: null };
  }

  return {
    previous: list[index - 1] ?? null,
    next: list[index + 1] ?? null,
  };
}

export function getCaseStudyHighlights(project: Project): string[] {
  return [...project.highlights, ...(project.caseStudyHighlights ?? [])];
}