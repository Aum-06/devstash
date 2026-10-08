import { z } from "zod";

/** Item types (lowercase names) that show each type-specific edit field. */
const CONTENT_FIELD_TYPES = new Set(["snippet", "prompt", "command", "note"]);
const LANGUAGE_FIELD_TYPES = new Set(["snippet", "command"]);
const FILE_FIELD_TYPES = new Set(["file", "image"]);
const MARKDOWN_FIELD_TYPES = new Set(["prompt", "note"])

/** Blank strings become `null` (value otherwise untouched — keeps code whitespace). */
const emptyToNull = (value: unknown): unknown => {
  if (typeof value !== "string") return value;
  return value.trim() === "" ? null : value;
};

/** Blank strings become `null`, anything else is trimmed. */
const trimmedEmptyToNull = (value: unknown): unknown => {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
};

/** Shared http(s) check for the schema refinement + client-side validation. */
export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Zod schema for the item-drawer update payload — the source of truth,
 * enforced in the `updateItem` server action. Blank optional inputs normalize
 * to `null` so clearing a field works instead of failing validation.
 */
export const updateItemSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.preprocess(emptyToNull, z.string().trim().nullable()),
  content: z.preprocess(emptyToNull, z.string().nullable()),
  url: z.preprocess(
    trimmedEmptyToNull,
    z
      .string()
      .nullable()
      .refine((value) => value === null || isValidHttpUrl(value), {
        message: "Enter a valid URL",
      }),
  ),
  language: z.preprocess(emptyToNull, z.string().trim().nullable()),
  // Trimmed, non-empty, deduped (order preserved) — dedupe keeps Prisma
  // `connectOrCreate` from receiving the same tag name twice.
  tags: z
    .array(z.string().trim().min(1, "Tags must not be empty"))
    .transform((names) => [...new Set(names)]),
  // Optional so partial updates leave memberships untouched — when present
  // the query replaces memberships wholesale (same set semantics as tags).
  // Ownership is enforced in the query (only the viewer's own collections
  // are connected, anything else is silently dropped).
  collectionIds: z
    .array(z.string().trim().min(1, "Collection ids must not be empty"))
    .transform((ids) => [...new Set(ids)])
    .optional(),
});

export type UpdateItemInput = z.infer<typeof updateItemSchema>;

/**
 * Zod schema for the Favorite/Pin toggle payload — `field` is a strict enum
 * so the client can never write an arbitrary column through the action.
 */
export const updateItemFlagSchema = z.object({
  field: z.enum(["isFavorite", "isPinned"]),
  value: z.boolean(),
});

export type UpdateItemFlagInput = z.infer<typeof updateItemFlagSchema>;
export type ItemFlagField = UpdateItemFlagInput["field"];

/** Join Zod issues into one displayable `{ success: false, error }` message. */
export function formatValidationError(error: z.ZodError): string {
  const messages = error.issues.map((issue) => issue.message);
  return messages.length > 0 ? messages.join("; ") : "Validation failed";
}

/** `"a, b, c"` → `["a", "b", "c"]` (trimmed, empties dropped, deduped). */
export function parseTagsInput(value: string): string[] {
  const names = value
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
  return [...new Set(names)];
}

/** `[{ name: "a" }]` → `"a, b"` for the edit input's initial value. */
export function formatTagsForInput(tags: Array<{ name: string }> | string[]): string {
  return tags.map((tag) => (typeof tag === "string" ? tag : tag.name)).join(", ");
}

/** Content textarea applies to text-ish types (snippet, prompt, command, note). */
export function showsContentField(typeName: string): boolean {
  return CONTENT_FIELD_TYPES.has(typeName.toLowerCase());
}

/** Language input applies to code-ish types (snippet, command). */
export function showsLanguageField(typeName: string): boolean {
  return LANGUAGE_FIELD_TYPES.has(typeName.toLowerCase());
}

/** Markdown editor applies to prose types (prompt, note). */
export function showsMarkdownField(typeName: string): boolean {
  return MARKDOWN_FIELD_TYPES.has(typeName.toLowerCase());
}

/** URL input applies to links only. */
export function showsUrlField(typeName: string): boolean {
  return typeName.toLowerCase() === "link";
}

/** File upload applies to file/image types (R2-backed). */
export function showsFileField(typeName: string): boolean {
  return FILE_FIELD_TYPES.has(typeName.toLowerCase());
}
