/** Persian prose is read at about this many words a minute. */
const WORDS_A_MINUTE = 200;

/** The words of a rich text, whatever blocks they stand in. */
function countWords(node: unknown): number {
  if (Array.isArray(node)) return node.reduce<number>((sum, child) => sum + countWords(child), 0);
  if (typeof node !== "object" || node === null) return 0;
  const { children, root, text } = node as { children?: unknown; root?: unknown; text?: unknown };
  const own = typeof text === "string" ? text.trim().split(/\s+/u).filter(Boolean).length : 0;

  return own + countWords(children) + countWords(root);
}

export function readingMinutes(content: unknown): number {
  return Math.max(1, Math.round(countWords(content) / WORDS_A_MINUTE));
}
