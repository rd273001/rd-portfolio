/** Private Supabase Storage bucket holding mutable portfolio assets. */
export const RESUME_STORAGE_BUCKET = "portfolio-assets";

/** Single active PDF object key inside the private storage bucket. */
export const RESUME_STORAGE_OBJECT = "ravi-dubey-resume.pdf";

/** Stable public route that streams the active resume PDF inline. */
export const PUBLIC_RESUME_ROUTE = "/resume";

/** Static fallback PDF committed under `public/` for local dev or empty storage. */
export const FALLBACK_PUBLIC_RESUME_PATH = "/resume/ravi-dubey-resume.pdf";

/** Filename exposed in `Content-Disposition: inline` when browsers save the PDF. */
export const RESUME_INLINE_FILENAME = "Ravi-Dubey-Resume.pdf";

/** Maximum uploaded PDF size (4 MB) to stay safely under Vercel's 4.5 MB body limit. */
export const MAX_RESUME_PDF_BYTES = 4 * 1024 * 1024;