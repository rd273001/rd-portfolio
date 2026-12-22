import { readFile, stat } from "node:fs/promises";
import path from "node:path";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabaseAdmin } from "@/lib/feedback/client";

import {
  MAX_RESUME_PDF_BYTES,
  RESUME_STORAGE_BUCKET,
  RESUME_STORAGE_OBJECT,
} from "./constants";
import { isPdfMagicBytes } from "./validation";

const FALLBACK_PDF_ABSOLUTE_PATH = path.join(
  process.cwd(),
  "public",
  "resume",
  "ravi-dubey-resume.pdf",
);

export type ResumeStorageStatus =
  | {
      status: "not_configured";
      fallbackSizeBytes: number | null;
    }
  | {
      status: "ready";
      source: "supabase" | "fallback";
      uploadedSizeBytes: number | null;
      uploadedUpdatedAt: string | null;
      fallbackSizeBytes: number | null;
      storageError?: string;
    };

export type ActiveResumePdf = {
  bytes: Uint8Array;
  source: "supabase" | "fallback";
};

function isMissingResourceError(message: string): boolean {
  return /not found|does not exist|no such|bucket not found/i.test(message);
}

/** Reads the byte size of the static fallback PDF committed under `public/resume/`. */
async function readBundledFallbackStat(): Promise<number | null> {
  try {
    const info = await stat(FALLBACK_PDF_ABSOLUTE_PATH);
    return info.isFile() ? info.size : null;
  } catch {
    return null;
  }
}

/** Reads the raw bytes of the static fallback PDF committed under `public/resume/`. */
async function readBundledFallbackBytes(): Promise<Uint8Array | null> {
  try {
    const buffer = await readFile(FALLBACK_PDF_ABSOLUTE_PATH);
    return new Uint8Array(buffer);
  } catch {
    return null;
  }
}

/** Creates the private PDF-only storage bucket on first upload if it does not yet exist. */
async function ensureResumeBucket(
  supabase: SupabaseClient,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error: getError } = await supabase.storage.getBucket(
    RESUME_STORAGE_BUCKET,
  );

  if (!getError) {
    return { ok: true };
  }

  if (!isMissingResourceError(getError.message)) {
    return {
      ok: false,
      error: `Unable to access Supabase Storage bucket: ${getError.message}`,
    };
  }

  const { error: createError } = await supabase.storage.createBucket(
    RESUME_STORAGE_BUCKET,
    {
      public: false,
      fileSizeLimit: MAX_RESUME_PDF_BYTES,
      allowedMimeTypes: ["application/pdf"],
    },
  );

  if (createError && !/already exists/i.test(createError.message)) {
    return {
      ok: false,
      error: `Unable to create Supabase Storage bucket: ${createError.message}`,
    };
  }

  return { ok: true };
}

/** Reports whether the live `/resume` route is serving Supabase Storage or the bundled fallback. */
export async function getResumeStorageStatus(): Promise<ResumeStorageStatus> {
  const fallbackSizeBytes = await readBundledFallbackStat();
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return {
      status: "not_configured",
      fallbackSizeBytes,
    };
  }

  const { data, error } = await supabase.storage
    .from(RESUME_STORAGE_BUCKET)
    .list("", { limit: 20 });

  if (error) {
    if (isMissingResourceError(error.message)) {
      return {
        status: "ready",
        source: "fallback",
        uploadedSizeBytes: null,
        uploadedUpdatedAt: null,
        fallbackSizeBytes,
      };
    }

    return {
      status: "ready",
      source: "fallback",
      uploadedSizeBytes: null,
      uploadedUpdatedAt: null,
      fallbackSizeBytes,
      storageError: error.message,
    };
  }

  const uploaded = data?.find(
    (item) => item.name === RESUME_STORAGE_OBJECT && Boolean(item.id),
  );

  if (!uploaded) {
    return {
      status: "ready",
      source: "fallback",
      uploadedSizeBytes: null,
      uploadedUpdatedAt: null,
      fallbackSizeBytes,
    };
  }

  const sizeValue = uploaded.metadata?.size;

  return {
    status: "ready",
    source: "supabase",
    uploadedSizeBytes: typeof sizeValue === "number" ? sizeValue : null,
    uploadedUpdatedAt: uploaded.updated_at ?? uploaded.created_at ?? null,
    fallbackSizeBytes,
  };
}

/** Uploads and replaces the active resume PDF inside the private Supabase Storage bucket. */
export async function uploadResumePdf(
  bytes: Uint8Array,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return {
      ok: false,
      error: "Supabase is not configured on this environment.",
    };
  }

  const bucketReady = await ensureResumeBucket(supabase);
  if (!bucketReady.ok) {
    return bucketReady;
  }

  const { error } = await supabase.storage
    .from(RESUME_STORAGE_BUCKET)
    .upload(RESUME_STORAGE_OBJECT, bytes, {
      contentType: "application/pdf",
      upsert: true,
      cacheControl: "0",
    });

  if (error) {
    return {
      ok: false,
      error: `Upload failed: ${error.message}`,
    };
  }

  return { ok: true };
}

/** Removes the uploaded PDF from Supabase Storage so `/resume` falls back to the bundled copy. */
export async function deleteUploadedResumePdf(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return {
      ok: false,
      error: "Supabase is not configured on this environment.",
    };
  }

  const { error } = await supabase.storage
    .from(RESUME_STORAGE_BUCKET)
    .remove([RESUME_STORAGE_OBJECT]);

  if (error && !isMissingResourceError(error.message)) {
    return {
      ok: false,
      error: `Failed to remove uploaded resume: ${error.message}`,
    };
  }

  return { ok: true };
}

/**
 * Resolves the active resume PDF bytes, preferring the uploaded file in private
 * Supabase Storage and falling back cleanly to the bundled `public/` PDF.
 */
export async function resolveActiveResumePdf(): Promise<ActiveResumePdf | null> {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      const { data, error } = await supabase.storage
        .from(RESUME_STORAGE_BUCKET)
        .download(RESUME_STORAGE_OBJECT);

      if (!error && data) {
        const bytes = new Uint8Array(await data.arrayBuffer());
        if (isPdfMagicBytes(bytes)) {
          return { bytes, source: "supabase" };
        }
      }
    } catch {
      // Fall through to the bundled PDF so public resume access never breaks on storage outages.
    }
  }

  const fallbackBytes = await readBundledFallbackBytes();
  if (!fallbackBytes) {
    return null;
  }

  return { bytes: fallbackBytes, source: "fallback" };
}