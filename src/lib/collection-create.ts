import { z } from "zod";

/** Blank strings become `null` (description otherwise trimmed). */
const emptyToNull = (value: unknown): unknown => {
  if (typeof value !== "string") return value;
  return value.trim() === "" ? null : value;
};

/**
 * Zod schema for the create-collection payload — the source of truth,
 * enforced in the `createCollection` server action. Mirrors
 * `createItemSchema` normalization (blanks → null). Only the two
 * user-editable `Collection` columns are accepted; `isFavorite` and
 * `defaultTypeId` stay out of scope.
 */
export const createCollectionSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  description: z.preprocess(emptyToNull, z.string().trim().nullable()),
});

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
