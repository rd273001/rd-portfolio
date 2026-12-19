"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth/session";
import {
  deleteFeedback,
  isFeedbackId,
  setFeedbackStatus,
  updateFeedback,
} from "@/lib/feedback/queries";
import type { FeedbackStatus } from "@/lib/feedback/types";
import {
  trimFeedbackFields,
  validateFeedbackFields,
  type FeedbackFieldErrors,
} from "@/lib/feedback/validation";

function readId(formData: FormData) {
  const id = String(formData.get("id") ?? "").trim();

  if (!isFeedbackId(id)) {
    throw new Error("Invalid feedback id.");
  }

  return id;
}

async function mutateStatus(formData: FormData, status: FeedbackStatus) {
  await requireAdmin();
  await setFeedbackStatus(readId(formData), status);
  revalidatePath("/admin/feedback");
  revalidatePath("/");
}

export async function publishFeedbackAction(formData: FormData) {
  await mutateStatus(formData, "published");
}

export async function archiveFeedbackAction(formData: FormData) {
  await mutateStatus(formData, "archived");
}

export async function unpublishFeedbackAction(formData: FormData) {
  await mutateStatus(formData, "pending");
}

export type UpdateFeedbackState = {
  ok: boolean;
  error?: string;
  fieldErrors?: FeedbackFieldErrors;
};

export async function updateFeedbackAction(
  first: FormData | UpdateFeedbackState | null,
  second?: FormData,
): Promise<UpdateFeedbackState> {
  await requireAdmin();

  const formData = first instanceof FormData ? first : second;
  if (!formData) {
    return { ok: false, error: "Missing form data." };
  }

  const id = String(formData.get("id") ?? "").trim();
  if (!isFeedbackId(id)) {
    return { ok: false, error: "Invalid feedback id." };
  }

  const trimmed = trimFeedbackFields({
    name: String(formData.get("name") ?? ""),
    role: String(formData.get("role") ?? ""),
    company: String(formData.get("company") ?? ""),
    quote: String(formData.get("quote") ?? ""),
  });

  const fieldErrors = validateFeedbackFields(trimmed);

  if (Object.keys(fieldErrors).length > 0) {
    const firstError =
      fieldErrors.name ??
      fieldErrors.role ??
      fieldErrors.company ??
      fieldErrors.quote ??
      "Validation failed.";

    return {
      ok: false,
      error: firstError,
      fieldErrors,
    };
  }

  try {
    await updateFeedback(id, trimmed);
    revalidatePath("/admin/feedback");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not update feedback.",
    };
  }
}

export async function deleteFeedbackAction(formData: FormData) {
  await requireAdmin();
  await deleteFeedback(readId(formData));
  revalidatePath("/admin/feedback");
  revalidatePath("/");
}
