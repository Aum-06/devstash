"use server";

import { auth } from "@/auth";
import {
  createCollection as createCollectionQuery,
  type CreatedCollection,
} from "@/lib/db/collections";
import { createCollectionSchema } from "@/lib/collection-create";
import { formatValidationError } from "@/lib/item-update";
import { logger } from "@/lib/logger";

export interface CreateCollectionResult {
  success: boolean;
  data?: CreatedCollection;
  error?: string;
}

/**
 * Create one collection from the new-collection dialog. Validates with Zod
 * (source of truth), requires a session, and scopes the write to the
 * viewer via `userId` — one user can never create into another's stash.
 * Returns the created row so callers refresh without refetching.
 *
 * Note: this module is imported by the client dialog — keep every export an
 * async Server Action ("use server" constraint).
 */
export async function createCollection(
  input: unknown,
): Promise<CreateCollectionResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "Not authenticated" };
  }

  const parsed = createCollectionSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: formatValidationError(parsed.error) };
  }

  try {
    const created = await createCollectionQuery(userId, parsed.data);
    return { success: true, data: created };
  } catch (error) {
    logger.error("createCollection action failed", error);
    return { success: false, error: "Couldn't create collection" };
  }
}
