/**
 * What a card-level quick-copy button puts on the clipboard. Mirrors the
 * item drawer toolbar: full content for text types, URL for links, title as
 * the fallback (file/image cards have neither portable payload).
 */
export function getCardCopyText(item: {
  title: string;
  content: string | null;
  url: string | null;
}): string {
  return item.content ?? item.url ?? item.title;
}
