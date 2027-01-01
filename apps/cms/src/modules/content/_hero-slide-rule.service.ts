import type { Field, UploadFieldSingleValidation } from "payload";

import { heroSlideProblem } from "@repo/schema/content/hero-slide-problem";

import { relationId } from "@/shared/lib";

import type { Media } from "../../generated/payload-types";

/** Reads the photo itself, because the page stores its id only. The stored size is the size that the visitor gets. */
const validateSlidePhoto: UploadFieldSingleValidation = async (value, { req }) => {
  if (value === null || value === undefined) return "یک تصویر انتخاب کنید.";
  const photo = await req.payload.findByID({
    collection: "media",
    depth: 0,
    disableErrors: true,
    id: relationId(value as Media | number),
    // Only two numbers are read, and nothing of the photo goes back to the caller.
    overrideAccess: true,
    req,
  });

  if (!photo?.height || !photo.width) return "اندازه این تصویر معلوم نیست. تصویر دیگری انتخاب کنید.";

  return heroSlideProblem({ height: photo.height, width: photo.width }) ?? true;
};

/**
 * Gives the photo of a banner its size rule. It stands at the field and not in a hook, so the form checks it after
 * every change. Applied after `payloadFields(...)`: the entity stays framework-independent and cannot carry a `validate`.
 */
export function withHeroSlideRule(fields: Field[]): Field[] {
  return fields.map((field) => (field.type === "array" && field.name === "slides"
    ? {
        ...field,
        fields: field.fields.map((slideField) => (
          slideField.type === "upload" && slideField.name === "image"
            ? { ...slideField, validate: validateSlidePhoto } as Field
            : slideField
        )),
      }
    : field));
}
