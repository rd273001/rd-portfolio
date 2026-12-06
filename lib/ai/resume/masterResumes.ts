import type {
  MasterResumeDocument,
  MasterResumeVariant,
  ResumeProjectEntry,
} from "./types";

const BASE_HEADER: MasterResumeDocument["header"] = {
  name: "Ravi Dubey",
  email: "ravidubey.personal@gmail.com",
  phone: "+917007468462",
  links: [
    { label: "Portfolio", href: "https://ravidubey.in" },
    {
      label: "linkedin.com/in/ravidubeys-profile",
      href: "https://linkedin.com/in/ravidubeys-profile",
    },
    { label: "github.com/rd273001", href: "https://github.com/rd273001" },
  ],
};

const BASE_EDUCATION: MasterResumeDocument["education"] = [
  {
    id: "cdac-pg-dac",
    institution: "Centre for Development of Advanced Computing, Noida",
    period: "Sep 2022 - Mar 2023",
    credential: "Post Graduate Diploma in Advanced Computing",
    link: {
      label: "Certificate",
      href: "https://drive.google.com/file/d/1R77s8eAVNC1LoSkruv-xm4txr-vKfVET/view?usp=drivesdk",
    },
  },
  {
    id: "srmcem-btech",
    institution: "SRMCEM, Lucknow",
    period: "Jul 2018 - Jun 2022",
    credential: "Bachelor of Technology",
  },
];

const BASE_CERTIFICATIONS: MasterResumeDocument["certifications"] = [
  {
    id: "freecodecamp-js-dsa",
    name: "JavaScript Algorithms and Data Structures",
    issuer: "freeCodeCamp",
    link: {
      label: "Credential",
      href: "https://www.freecodecamp.org/certification/rd273001/javascript-algorithms-and-data-structures",
    },
  },
];

/**
 * Canonical editable representation matching public/resume/ravi-dubey-resume.pdf
 * without ever modifying the binary PDF on disk.
 */
export const MASTER_RESUMES: Record<
  MasterResumeVariant,
  MasterResumeDocument
> = {
  mobile: {
    variant: "mobile",
    variantLabel: "Mobile / React Native (matches published PDF)",
    header: BASE_HEADER,
    summary:
      "Software Engineer with 2+ years of experience building and shipping production mobile applications using React, React Native, TypeScript, and Android tooling. Owned production apps with 10,000+ downloads serving 3,554+ enrolled students, specializing in native SDK integrations, performance optimization, offline caching, and Google Play releases.",
    experience: [
      {
        id: "dfc",
        company: "Dnyandeep Foundation Centre",
        location: "Remote",
        roles: [
          {
            title: "Software Engineer 1 (Mobile)",
            period: "Apr 2025 - Oct 2026",
          },
          {
            title: "React Native Developer (Full-time Intern)",
            period: "Dec 2024 - Apr 2025",
          },
        ],
        bullets: [
          {
            id: "dfc-1",
            text: "Independently owned development, native builds, Play Store releases, and maintenance for DFC (10,000+ downloads; used by all 3,554+ enrolled students) and AptiBooster (1,000+ downloads).",
            factIds: ["metric:dfc-downloads", "metric:aptibooster-downloads", "exp:dfc-software-engineer"],
          },
          {
            id: "dfc-2",
            text: "Engineered ground-up TypeScript rewrite of DFC, cutting crash rate by 10.36% vs. pre-revamp baseline (to 0.1%); unified student, teacher, and admin roles with offline caching on a single Play listing.",
            factIds: [
              "metric:dfc-crash-rate-improvement",
              "achievement:dfc-mobile-revamp",
              "achievement:dfc-multi-role",
            ],
          },
          {
            id: "dfc-3",
            text: "Improved production p90 app startup time from 894 ms to 794 ms through Firebase Performance profiling and startup refactoring; implemented contextual Crashlytics logging and Axios interceptors for improved error monitoring and recovery.",
            factIds: [
              "metric:dfc-app-start-p90",
              "achievement:crashlytics-contextual-logger",
            ],
          },
          {
            id: "dfc-4",
            text: "Built AptiBooster post-test analysis UX with peer comparison and downloadable reports; wired TanStack Query with selective MMKV persistence for responsive offline caching.",
            factIds: [
              "achievement:aptibooster-analysis-surfaces",
              "achievement:aptibooster-query-persist",
            ],
          },
        ],
      },
      {
        id: "ikior",
        company: "IKIOR Services Pvt Ltd",
        location: "Remote",
        roles: [
          {
            title: "Software Engineer Intern",
            period: "May 2023 - Nov 2023",
          },
        ],
        bullets: [
          {
            id: "ikior-1",
            text: "Translated Figma designs into React Native UIs for period tracker with cycle calendar, health logs, and daily insights.",
            factIds: ["exp:ikior-intern", "project:ikior"],
          },
          {
            id: "ikior-2",
            text: "Added a multi-step period-report flow; used Redux Toolkit for data and Context API for authentication and localization.",
            factIds: ["exp:ikior-intern", "project:ikior"],
          },
          {
            id: "ikior-3",
            text: "Implemented a Reels-style video feed with react-native-video and Health, Care, and Sleep modules.",
            factIds: ["exp:ikior-intern", "project:ikior"],
          },
        ],
      },
    ],
    projects: [
      {
        id: "dfc-app",
        name: "DFC",
        links: [
          { label: "Case Study", href: "https://ravidubey.in/work/dfc-app" },
          {
            label: "Play Store",
            href: "https://play.google.com/store/apps/details?id=com.qkclass.dfc",
          },
        ],
        bullets: [
          {
            id: "proj-dfc-1",
            text: "Modularized 161 MB Zoom Meeting SDK into an on-demand Android Dynamic Feature Module; reduced base download from 177 MB to 15.9 MB, with R8/ProGuard further reducing the Zoom-free base from 21.02 MB to 15.9 MB (24.36%).",
            factIds: ["metric:dfc-zoom-delivery", "metric:dfc-bundle-optimization"],
          },
          {
            id: "proj-dfc-2",
            text: "Reduced Home idle JavaScript heap usage by ~5 MB in internal profiling through lazy-loaded navigators.",
            factIds: ["metric:dfc-js-heap-home-idle"],
          },
        ],
        techStack:
          "React Native, TypeScript, Android, Firebase, Google Play Console, TanStack Query",
      },
      {
        id: "aptibooster",
        name: "AptiBooster",
        links: [
          { label: "Case Study", href: "https://ravidubey.in/work/aptibooster" },
          {
            label: "Play Store",
            href: "https://play.google.com/store/apps/details?id=com.aptibooster",
          },
        ],
        bullets: [
          {
            id: "proj-apti-1",
            text: "Built stateful live test engine tracking question revisits and timer telemetry for peer scoring; integrated Razorpay SDK for subscriptions unlocking full syllabus beyond a 2-chapter trial.",
            factIds: [
              "achievement:aptibooster-test-telemetry",
              "achievement:aptibooster-razorpay-subscriptions",
            ],
          },
          {
            id: "proj-apti-2",
            text: "Shrank production release from 23.7 MB to 20.4 MB (-13.9%) via ProGuard/R8, and resolved low-end Home cold-start freeze via deferred loaders and streamlined startup (Home JS CPU 29.1% -> 2.8%, ~108 MB lower PSS).",
            factIds: [
              "metric:aptibooster-bundle-optimization",
              "metric:aptibooster-home-js-cpu-lab",
              "metric:aptibooster-home-pss-lab",
            ],
          },
        ],
        techStack:
          "React Native, TanStack Query, MMKV, Razorpay SDK, Microsoft Clarity",
      },
      {
        id: "certificate-generator",
        name: "Certificate Generator",
        subtitle: "Personal Project",
        links: [
          { label: "Try Live", href: "https://certificate-generator1.netlify.app" },
          {
            label: "GitHub Repo",
            href: "https://github.com/rd273001/Certificate_Generator",
          },
        ],
        bullets: [
          {
            id: "proj-cert-1",
            text: "Developed full-stack certificate management platform processing 400+ certificate requests and generating 466+ certificates; integrated RESTful CRUD workflows, Google Drive API cloud storage, and responsive Tailwind CSS dashboard.",
            factIds: [
              "project:certificate-generator",
              "metric:certificate-generator-requests",
              "metric:certificate-generator-issued",
            ],
          },
        ],
        techStack:
          "React.js, Node.js, Express.js, MongoDB, Google Drive API, Tailwind CSS",
      },
    ],
    skills: [
      {
        id: "frontend",
        label: "Frontend",
        value:
          "React.js, Next.js, React Native, TypeScript, JavaScript, Tailwind CSS, HTML, CSS",
      },
      {
        id: "backend",
        label: "Backend",
        value: "Node.js, Express.js, REST APIs, Java",
      },
      {
        id: "database",
        label: "Database",
        value: "MongoDB, MySQL",
      },
      {
        id: "tools",
        label: "Tools & Platforms",
        value: "Git, GitHub, Figma, Postman, Android Studio, Firebase",
      },
      {
        id: "ai-ides",
        label: "AI IDEs",
        value: "Cursor, Antigravity",
      },
    ],
    education: BASE_EDUCATION,
    certifications: BASE_CERTIFICATIONS,
  },

  web: {
    variant: "web",
    variantLabel: "Web / Frontend & Full-Stack (Next.js / React / TypeScript)",
    header: BASE_HEADER,
    summary:
      "Software Engineer specializing in Web & Mobile Experiences with TypeScript, React, Next.js, and React Native. Experienced in production TypeScript architectures, REST API integration, TanStack Query caching, performance optimization, and full-stack delivery.",
    experience: [
      {
        id: "dfc",
        company: "Dnyandeep Foundation Centre",
        location: "Remote",
        roles: [
          {
            title: "Software Engineer 1 (Mobile)",
            period: "Apr 2025 - Oct 2026",
          },
          {
            title: "Software Engineer Intern",
            period: "Dec 2024 - Apr 2025",
          },
        ],
        bullets: [
          {
            id: "web-dfc-1",
            text: "Led ground-up TypeScript and TanStack Query architecture rewrite on DFC (10,000+ downloads), cutting user-perceived crashes by 10.36% to 0.1% and unifying student, teacher, and admin role-based flows.",
            factIds: [
              "metric:dfc-downloads",
              "metric:dfc-crash-rate-improvement",
              "achievement:dfc-mobile-revamp",
            ],
          },
          {
            id: "web-dfc-2",
            text: "Built centralized Axios interceptors bridging dual API token contracts across legacy and modern endpoints, contextual error logging, and shared empty/error components eliminating 700+ lines of duplicate code.",
            factIds: ["project:dfc-app", "achievement:crashlytics-contextual-logger"],
          },
          {
            id: "web-dfc-3",
            text: "Engineered AptiBooster analytics, multi-entity debounced search, Formik/Yup multi-step onboarding, and selective MMKV persistence with TanStack Query.",
            factIds: [
              "achievement:aptibooster-analysis-surfaces",
              "achievement:aptibooster-global-search",
              "achievement:aptibooster-query-persist",
            ],
          },
        ],
      },
      {
        id: "inkyst",
        company: "Inkyst",
        location: "Remote",
        roles: [
          {
            title: "Independent Frontend Contribution",
            period: "2024",
          },
        ],
        bullets: [
          {
            id: "web-inkyst-1",
            text: "Delivered selected production web pages from Figma designs using React, TypeScript, Ant Design, SCSS, and React Router.",
            factIds: ["project:inkyst"],
          },
        ],
      },
      {
        id: "ikior",
        company: "IKIOR Services Pvt Ltd",
        location: "Remote",
        roles: [
          {
            title: "Software Engineer Intern",
            period: "May 2023 - Nov 2023",
          },
        ],
        bullets: [
          {
            id: "web-ikior-1",
            text: "Translated Figma designs into responsive UIs with Redux Toolkit state management and Context API localization.",
            factIds: ["exp:ikior-intern"],
          },
        ],
      },
    ],
    projects: [
      {
        id: "portfolio",
        name: "Engineering Portfolio",
        subtitle: "Personal Project",
        links: [
          { label: "Live", href: "https://ravidubey.in" },
          { label: "GitHub", href: "https://github.com/rd273001/rd-portfolio" },
        ],
        bullets: [
          {
            id: "web-proj-port-1",
            text: "Built full-stack Next.js App Router portfolio with TypeScript, Tailwind CSS, GSAP ScrollTrigger case studies, Three.js/R3F hardware showcase, fact-grounded Gemini AI assistant/workbench, Auth.js admin moderation, Supabase persistence, and Resend email.",
            factIds: ["project:portfolio"],
          },
          {
            id: "web-proj-port-2",
            text: "Measured 94 Mobile / 95 Desktop PageSpeed performance, 96 Accessibility, and 100 SEO/Best Practices with reduced-motion and static fallbacks.",
            factIds: [
              "metric:site-lighthouse-mobile-performance",
              "metric:site-lighthouse-desktop-performance",
            ],
          },
        ],
        techStack:
          "Next.js, React, TypeScript, Tailwind CSS, Gemini API, GSAP, Three.js, Auth.js, Supabase, Resend",
      },
      {
        id: "certificate-generator",
        name: "Certificate Generator",
        subtitle: "Personal Project",
        links: [
          { label: "Live", href: "https://certificate-generator1.netlify.app" },
          {
            label: "GitHub",
            href: "https://github.com/rd273001/Certificate_Generator",
          },
        ],
        bullets: [
          {
            id: "web-proj-cert-1",
            text: "Built full-stack MERN workflow processing 400+ pending requests and generating 466+ PDF certificates via pdf-lib with Google Drive API storage and Tailwind CSS dashboard.",
            factIds: [
              "project:certificate-generator",
              "metric:certificate-generator-requests",
              "metric:certificate-generator-issued",
            ],
          },
        ],
        techStack:
          "React.js, Node.js, Express.js, MongoDB, Google Drive API, pdf-lib, Tailwind CSS",
      },
      {
        id: "rent-pe-car",
        name: "RentPeCar",
        subtitle: "Personal Project",
        links: [
          { label: "GitHub", href: "https://github.com/rd273001/RentPeCar" },
        ],
        bullets: [
          {
            id: "web-proj-rent-1",
            text: "Built role-based car rental platform with React frontend, Spring Boot REST APIs, Hibernate ORM, and MySQL.",
            factIds: ["project:rent-pe-car"],
          },
        ],
        techStack: "React, Java, Spring Boot, Hibernate, MySQL, REST API",
      },
    ],
    skills: [
      {
        id: "frontend",
        label: "Frontend",
        value:
          "React.js, Next.js, TypeScript, JavaScript, React Native, Tailwind CSS, HTML, CSS, GSAP",
      },
      {
        id: "backend",
        label: "Backend & Data",
        value: "Node.js, Express.js, REST APIs, Supabase, MongoDB, MySQL, Java",
      },
      {
        id: "tools",
        label: "Tools & Platforms",
        value: "Git, GitHub, Figma, Postman, Vercel, Auth.js, Resend",
      },
      {
        id: "ai-ides",
        label: "AI IDEs",
        value: "Cursor, Antigravity",
      },
    ],
    education: BASE_EDUCATION,
    certifications: BASE_CERTIFICATIONS,
  },
};

export function getMasterResume(
  variant: MasterResumeVariant,
): MasterResumeDocument {
  return MASTER_RESUMES[variant];
}

const ARCHIVE_PROJECT_BANK: ResumeProjectEntry[] = [
  {
    id: "inkyst",
    name: "Inkyst",
    subtitle: "Independent Contribution",
    links: [],
    bullets: [
      {
        id: "arch-proj-inkyst-1",
        text: "Contributed responsive React and TypeScript web pages from Figma designs using Ant Design, SCSS, React Router, and Tailwind CSS.",
        factIds: ["project:inkyst"],
      },
    ],
    techStack: "React, TypeScript, Ant Design, SCSS, React Router, Tailwind CSS",
  },
  {
    id: "jobdekho",
    name: "JobDekho",
    subtitle: "Personal Project",
    links: [
      { label: "GitHub", href: "https://github.com/rd273001/JobDekho" },
    ],
    bullets: [
      {
        id: "arch-proj-jobdekho-1",
        text: "Built cross-platform Expo React Native job discovery app with keyword/category filtering, React Navigation stack/tabs, and Axios API integration.",
        factIds: ["project:jobdekho"],
      },
    ],
    techStack: "React Native, Expo, JavaScript, React Navigation, Axios",
  },
  {
    id: "quizapp",
    name: "QuizApp",
    subtitle: "Personal Project",
    links: [
      { label: "Live", href: "https://quizapp4.netlify.app" },
      { label: "GitHub", href: "https://github.com/rd273001/QuizApp" },
    ],
    bullets: [
      {
        id: "arch-proj-quizapp-1",
        text: "Built MERN online quiz platform with authentication, category-based MCQs, automated scoring, TanStack Query, React Hook Form, and Zod validation.",
        factIds: ["project:quizapp"],
      },
    ],
    techStack: "React, Node.js, Express.js, MongoDB, TanStack Query, Tailwind CSS",
  },
  {
    id: "cnapp-dashboard",
    name: "CNAPP Security Dashboard",
    subtitle: "Personal Project",
    links: [
      { label: "Live", href: "https://cnapp-dashboard1.netlify.app/" },
      { label: "GitHub", href: "https://github.com/rd273001/CNAPP-Dashboard" },
    ],
    bullets: [
      {
        id: "arch-proj-cnapp-1",
        text: "Built dynamic cloud-native security dashboard with Redux Toolkit widget state, instant keyword filtering, and Chart.js visualizations.",
        factIds: ["project:cnapp-dashboard"],
      },
    ],
    techStack: "React, Redux Toolkit, Tailwind CSS, Chart.js, Vite",
  },
];

export function getResumeProjectBank(
  variant: MasterResumeVariant,
): ResumeProjectEntry[] {
  const primary = MASTER_RESUMES[variant].projects;
  const secondary = MASTER_RESUMES[variant === "mobile" ? "web" : "mobile"].projects;
  const seen = new Set<string>();
  const bank: ResumeProjectEntry[] = [];

  for (const proj of [...primary, ...secondary, ...ARCHIVE_PROJECT_BANK]) {
    if (seen.has(proj.id)) {
      continue;
    }
    seen.add(proj.id);
    bank.push(proj);
  }

  return bank;
}

function countDocumentChars(doc: MasterResumeDocument): number {
  const expChars = doc.experience.reduce(
    (sum, exp) =>
      sum + exp.bullets.reduce((bSum, b) => bSum + b.text.length, 0),
    0,
  );
  const projChars = doc.projects.reduce(
    (sum, proj) =>
      sum + proj.bullets.reduce((bSum, b) => bSum + b.text.length, 0),
    0,
  );
  const skillChars = doc.skills.reduce((sum, s) => sum + s.value.length, 0);
  return doc.summary.length + expChars + projChars + skillChars;
}

export function estimateResumeBudget(
  assembled: MasterResumeDocument,
  baseline: MasterResumeDocument,
): {
  projectCount: number;
  maxProjects: number;
  totalChars: number;
  baselineChars: number;
  overBudget: boolean;
} {
  const projectCount = assembled.projects.length;
  const maxProjects = baseline.projects.length;
  const totalChars = countDocumentChars(assembled);
  const baselineChars = countDocumentChars(baseline);
  // Allow up to ~8% text variance before flagging 1-page overflow risk.
  const overBudget =
    projectCount > maxProjects || totalChars > Math.round(baselineChars * 1.08);

  return {
    projectCount,
    maxProjects,
    totalChars,
    baselineChars,
    overBudget,
  };
}