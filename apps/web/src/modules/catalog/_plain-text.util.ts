import { convertLexicalToPlaintext } from "@payloadcms/richtext-lexical/plaintext";
import * as z from "zod";

const editorStateSchema = z.object({ root: z.looseObject({ children: z.array(z.unknown()) }) });

/** The words of a rich text without its form, on one line; an empty text for anything else. */
export function plainText(richText: unknown): string {
  if (!editorStateSchema.safeParse(richText).success) return "";

  return convertLexicalToPlaintext({ data: richText as Parameters<typeof convertLexicalToPlaintext>[0]["data"] })
    .replace(/\s+/gu, " ")
    .trim();
}
