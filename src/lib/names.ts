/**
 * Derive a displayable first name from a name/email identity.
 * Prefers the name ("Brad Traversy" → "Brad"), falls back to the email
 * local part ("jane.doe@x.io" → "jane.doe"). Returns null when blank.
 */
export function firstNameFromIdentity(
  name: string | null | undefined,
  email: string | null | undefined,
): string | null {
  const source = name?.trim() || email?.trim() || "";
  if (!source) return null;
  const first = source.split(/\s+/)[0]?.split("@")[0]?.trim();
  return first || null;
}
