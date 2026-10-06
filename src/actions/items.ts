"use server";

import { auth } from "@/auth";
import {
  setItemFlag as setItemFlagQuery,
  updateItem as updateItemQuery,
  type ItemDetail,
} from "@/lib/db/items";
import {
  formatValidationError,
  updateItemFlagSchema,
  updateItemSchema,
} from "@/lib/item-update";
import { logger } from "@/lib/logger";

export interface UpdateItemResult {
  success: boolean;
  data?: ItemDetail;
  error?: string;
}

/**
 * Update one item from the item drawer. Validates with Zod (source of truth),
 * requires a session, and enforces ownership in the query — one user can
 * never update another's item (`null` → "Item not found", no enumeration).
 * Returns the updated `ItemDetail` so the drawer refreshes without refetching.
 *
 * Note: this module is imported by the client drawer — keep every export an
 * async Server Action ("use server" constraint).
 */
export async function updateItem(
  itemId: string,
  input: unknown,
): Promise<UpdateItemResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "Not authenticated" };
  }
  if (!itemId) {
    return { success: false, error: "Item id is required" };
  }

  const parsed = updateItemSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: formatValidationError(parsed.error) };
  }

  try {
    const updated = await updateItemQuery(userId, itemId, parsed.data);
    if (!updated) {
      return { success: false, error: "Item not found" };
    }
    return { success: true, data: updated };
  } catch (error) {
    logger.error("updateItem action failed", error);
    return { success: false, error: "Something went wrong while saving" };
  }
}

/**
 * Set one flag (`isFavorite` / `isPinned`) from the drawer toolbar.
 * Same guards as `updateItem`: session required, Zod-validated
 * field/value, per-user ownership enforced in the query. Returns the
 * updated `ItemDetail` so the drawer refreshes without refetching.
 */
export async function updateItemFlag(
  itemId: string,
  input: unknown,
): Promise<UpdateItemResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "Not authenticated" };
  }
  if (!itemId) {
    return { success: false, error: "Item id is required" };
  }

  const parsed = updateItemFlagSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: formatValidationError(parsed.error) };
  }

  try {
    const updated = await setItemFlagQuery(
      userId,
      itemId,
      parsed.data.field,
      parsed.data.value,
    );
    if (!updated) {
      return { success: false, error: "Item not found" };
    }
    return { success: true, data: updated };
  } catch (error) {
    logger.error("updateItemFlag action failed", error);
    return { success: false, error: "Couldn't update item" };
  }
}
