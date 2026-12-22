"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth/session";
import { MAX_RESUME_PDF_BYTES } from "@/lib/resume/constants";
import {
  deleteUploadedResumePdf,
  uploadResumePdf,
} from "@/lib/resume/storage";
import { validateResumePdfBytes } from "@/lib/resume/validation";

export type ResumeActionState = {
  ok: boolean;
  message?: string;
  error?: string;
  completedAt?: number;
} | null;

/** Validates and uploads a new live resume PDF to private Supabase Storage. */
export async function uploadResumeAction(
  _prev: ResumeActionState,
  formData: FormData,
): Promise<ResumeActionState> {
  await requireAdmin("/admin/resume");

  const entry = formData.get("file");
  if (!(entry instanceof File) || entry.size === 0) {
    return {
      ok: false,
      error: "Select a PDF file to upload.",
    };
  }

  if (entry.size > MAX_RESUME_PDF_BYTES) {
    return {
      ok: false,
      error: "Resume PDF must be 4 MB or smaller.",
    };
  }

  const bytes = new Uint8Array(await entry.arrayBuffer());
  const validationError = validateResumePdfBytes(bytes);
  if (validationError) {
    return {
      ok: false,
      error: validationError,
    };
  }

  const result = await uploadResumePdf(bytes);
  if (!result.ok) {
    return {
      ok: false,
      error: result.error,
    };
  }

  revalidatePath("/admin/resume");

  return {
    ok: true,
    message:
      "Live resume updated. Anyone opening /resume now sees the new PDF immediately.",
    completedAt: Date.now(),
  };
}

/** Deletes the uploaded Supabase PDF so `/resume` falls back to the bundled static file. */
export async function resetResumeAction(): Promise<ResumeActionState> {
  await requireAdmin("/admin/resume");

  const result = await deleteUploadedResumePdf();
  if (!result.ok) {
    return {
      ok: false,
      error: result.error,
    };
  }

  revalidatePath("/admin/resume");

  return {
    ok: true,
    message:
      "Reverted to the bundled fallback PDF in public/resume/ravi-dubey-resume.pdf.",
    completedAt: Date.now(),
  };
}