import type { Resume } from "./types";

/**
 * Serves the latest PDF uploaded in `/admin/resume` (private Supabase Storage)
 * via `/resume`, automatically falling back to `/resume/ravi-dubey-resume.pdf`
 * in `/public` when no uploaded file exists yet. Links open inline in the
 * browser; they do not force a download.
 */
export const resume: Resume = {
  label: "Resume",
  url: "/resume",
  status: "verified",
};

export function getPublicResume(): {
  id: string;
  href: string;
  label: string;
} | null {
  const url = resume.url?.trim();

  if (resume.status !== "verified" || !url) {
    return null;
  }

  return {
    id: "resume",
    href: url,
    label: resume.label,
  };
}