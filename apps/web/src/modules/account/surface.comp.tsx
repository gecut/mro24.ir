import { Card } from "@heroui/react";
import { cn } from "@heroui/styles";

export function AccountSurface({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <Card className={cn("rounded-surface p-5", className)}>{children}</Card>;
}
