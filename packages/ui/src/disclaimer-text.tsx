import type React from "react";
import type { ReactNode } from "react";
import { cn } from "./utils";

interface DisclaimerTextProps {
  children: ReactNode;
  className?: string;
}

export function DisclaimerText({
  children,
  className,
}: DisclaimerTextProps) {
  return (
    <div
      className={cn(
        "text-balance text-left text-xs text-muted-foreground",
        "[&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:text-primary",
        className
      )}
    >
      {children}
    </div>
  );
}
