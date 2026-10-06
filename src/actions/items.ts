"use server";

import { auth } from "@/auth";
import {
  createItem as createItemQuery,
  deleteItem as deleteItemQuery,
  setItemFlag as setItemFlagQuery,
  updateItem as updateItemQuery,
  type ItemDetail,
} from "@/lib/db/items";
import { createItemSchema } from "@/lib/item-create";
import {
  formatValidationError,
  updateItemFlagSchema,
  updateItemSchema,
} from "@/lib/item-update";
import { logger } from "@/lib/logger";

export interface CreateItemResult {
  success: boolean;
  data?: ItemDetail;
  error?: string;
}

export interface UpdateItemResult {
  success: boolean;
  data?: ItemDetail;
  error?: string;
}

export interface DeleteItemResult {
  success: boolean;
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

/**
 * Create one item from the new-item dialog. Validates with Zod (source of
 * truth), requires a session, and resolves the type to the viewer's own
 * rows — system types are shared, custom rows stay per-user. Returns the
 * created `ItemDetail` so callers refresh without refetching.
 */
export async function createItem(input: unknown): Promise<CreateItemResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "Not authenticated" };
  }

  const parsed = createItemSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: formatValidationError(parsed.error) };
  }

  try {
    const created = await createItemQuery(userId, parsed.data);
    if (!created) {
      return { success: false, error: "Item type not found" };
    }
    return { success: true, data: created };
  } catch (error) {
    logger.error("createItem action failed", error);
    return { success: false, error: "Couldn't create item" };
  }
}

/**
 * Delete one item from the drawer delete confirmation. Same guards as the
 * update actions: session required and per-user ownership enforced in the
 * query (`null` → "Item not found", no enumeration). No input to validate —
 * deletion is unconditional once confirmed.
 */
export async function deleteItem(itemId: string): Promise<DeleteItemResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "Not authenticated" };
  }
  if (!itemId) {
    return { success: false, error: "Item id is required" };
  }

  try {
    const deleted = await deleteItemQuery(userId, itemId);
    if (!deleted) {
      return { success: false, error: "Item not found" };
    }
    return { success: true };
  } catch (error) {
    logger.error("deleteItem action failed", error);
    return { success: false, error: "Couldn't delete item" };
  }
}
