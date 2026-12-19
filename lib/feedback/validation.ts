import { FIELD_LIMITS } from "@/lib/contact/limits";

export type FeedbackEditableFields = {
  name: string;
  role: string;
  company: string;
  quote: string;
};

export type FeedbackEditableFieldKey = keyof FeedbackEditableFields;

export type FeedbackFieldErrors = Partial<
  Record<FeedbackEditableFieldKey, string>
>;

/** Trims whitespace from all editable feedback fields before validation or persistence. */
export function trimFeedbackFields(
  raw: FeedbackEditableFields,
): FeedbackEditableFields {
  return {
    name: raw.name.trim(),
    role: raw.role.trim(),
    company: raw.company.trim(),
    quote: raw.quote.trim(),
  };
}

/** Validates editable testimonial fields against shared length limits on client and server. */
export function validateFeedbackFields(
  fields: FeedbackEditableFields,
): FeedbackFieldErrors {
  const fieldErrors: FeedbackFieldErrors = {};

  if (fields.name.length < 2) {
    fieldErrors.name = "Please enter a name (at least 2 characters).";
  } else if (fields.name.length > FIELD_LIMITS.name) {
    fieldErrors.name = `Name must be ${FIELD_LIMITS.name} characters or fewer.`;
  }

  if (fields.role.length < 2) {
    fieldErrors.role = "Please add a role (at least 2 characters).";
  } else if (fields.role.length > FIELD_LIMITS.role) {
    fieldErrors.role = `Role must be ${FIELD_LIMITS.role} characters or fewer.`;
  }

  if (fields.company.length > FIELD_LIMITS.company) {
    fieldErrors.company = `Company must be ${FIELD_LIMITS.company} characters or fewer.`;
  }

  if (fields.quote.length < 12) {
    fieldErrors.quote = "Please write a quote (at least 12 characters).";
  } else if (fields.quote.length > FIELD_LIMITS.message) {
    fieldErrors.quote = `Quote must be ${FIELD_LIMITS.message} characters or fewer.`;
  }

  return fieldErrors;
}