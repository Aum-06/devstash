import { z } from "zod";

import { isValidHttpUrl } from "@/lib/item-update";

/**
 * Item types the create dialog supports. Files/images need an upload flow
 * and custom types need management UI — both out of scope for this feature.
 */
export const CREATABLE_ITEM_TYPES = [
  "snippet",
  "prompt",
  "command",
  "note",
  "link",
] as const;

export type CreateItemTypeName = (typeof CREATABLE_ITEM_TYPES)[number];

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

/**
 * Zod schema for the create-item payload — the source of truth, enforced in
 * the `createItem` server action. Mirrors `updateItemSchema` normalization
 * (blanks → null, trimmed tags deduped) plus per-type requirements: links
 * need a valid http(s) URL, every other type needs content.
 */
export const createItemSchema = z
  .object({
    itemType: z.enum(CREATABLE_ITEM_TYPES),
    title: z.string().trim().min(1, "Title is required"),
    description: z.preprocess(emptyToNull, z.string().trim().nullable()),
    content: z.preprocess(emptyToNull, z.string().nullable()),
    url: z.preprocess(trimmedEmptyToNull, z.string().nullable()),
    language: z.preprocess(emptyToNull, z.string().trim().nullable()),
    // Trimmed, non-empty, deduped (order preserved) — dedupe keeps Prisma
    // `connectOrCreate` from receiving the same tag name twice.
    tags: z
      .array(z.string().trim().min(1, "Tags must not be empty"))
      .transform((names) => [...new Set(names)]),
  })
  .superRefine((data, ctx) => {
    if (data.itemType === "link") {
      if (data.url === null) {
        ctx.addIssue({
          code: "custom",
          path: ["url"],
          message: "URL is required",
        });
      } else if (!isValidHttpUrl(data.url)) {
        ctx.addIssue({
          code: "custom",
          path: ["url"],
          message: "Enter a valid URL",
        });
      }
      return;
    }
    if (data.content === null) {
      ctx.addIssue({
        code: "custom",
        path: ["content"],
        message: "Content is required",
      });
    }
    if (data.url !== null && !isValidHttpUrl(data.url)) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: "Enter a valid URL",
      });
    }
  });

export type CreateItemInput = z.infer<typeof createItemSchema>;

/** Type guard for the dialog's default-type prop and action callers. */
export function isCreatableItemType(value: string): value is CreateItemTypeName {
  return (CREATABLE_ITEM_TYPES as readonly string[]).includes(value);
}
