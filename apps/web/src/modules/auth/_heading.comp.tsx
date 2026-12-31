import type { ReactNode } from "react";

export type AuthHeadingProps = {
  /** One muted line under the title; may hold an inline action. */
  description?: ReactNode;
  title: string;
};

/**
 * The head of an auth form, in the middle under the logo: the title of the step, which is the page's one h1, and its one
 * muted line.
 */
export function AuthHeading({ description, title }: AuthHeadingProps) {
  return (
    <header className="grid gap-1.5 text-center">
      <h1 className="type-section-title text-foreground font-extrabold text-balance">
        {title}
      </h1>
      {description ? (
        <p className="type-caption text-muted text-pretty">{description}</p>
      ) : null}
    </header>
  );
}
