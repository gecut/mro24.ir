import type { ArrayFieldValidation, Field, UploadFieldSingleValidation } from "payload";

import { heroSlideProblem, homeBannerProblem, homeSectionsProblem } from "@repo/schema/content/home-sections-rules";

import { relationId } from "@/shared/lib";

import type { Media } from "../../generated/payload-types";

import { completeSectionsForStaff } from "./_home-sections.after-read";

const validateSections: ArrayFieldValidation = (value) => homeSectionsProblem(value) ?? true;

/** Reads the photo itself, because the page stores its id only. The stored size is the size that the visitor gets. */
const validatePhoto = (problem: typeof homeBannerProblem): UploadFieldSingleValidation => async (value, { req, required }) => {
  if (value === null || value === undefined) return required ? "یک تصویر انتخاب کنید." : true;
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

  return problem({ height: photo.height, width: photo.width }) ?? true;
};

/**
 * Gives the compiled fields the rules of the closed home page. They stand at the fields and not in a hook, so the
 * form checks them after every change: the sentence of a refused save stands below its field until the choice is right.
 * Applied after `payloadFields(...)`: the entity stays framework-independent and cannot carry a `validate` or a hook.
 */
export function withHomePageRules(fields: Field[]): Field[] {
  return fields.map((field) => {
    if (field.type === "array" && field.name === "sections") {
      return {
        ...field,
        hooks: { ...field.hooks, afterRead: [...field.hooks?.afterRead ?? [], completeSectionsForStaff] },
        validate: validateSections,
      };
    }
    if (field.type === "upload" && field.name === "bannerImage" && !field.hasMany) {
      return { ...field, validate: validatePhoto(homeBannerProblem) } as Field;
    }
    if (field.type === "array" && field.name === "slides") {
      return {
        ...field,
        fields: field.fields.map((slideField) => (
          slideField.type === "upload" && slideField.name === "image"
            ? { ...slideField, validate: validatePhoto(heroSlideProblem) } as Field
            : slideField
        )),
      };
    }

    return field;
  });
}
