import type React from "react";
import { cn } from "./utils";

interface LinkProps extends React.HTMLAttributes<HTMLParagraphElement> {
  children: React.ReactNode;
  disabled?: boolean;
}

export function Link({
  children,
  className,
  disabled = false,
  onClick,
  ...props
}: LinkProps) {
  return (
    <p
      className={cn(
        "text-xs font-normal text-primary cursor-pointer",
        disabled && "cursor-not-allowed pointer-events-none",
        className
      )}
      onClick={disabled ? undefined : onClick}
      aria-disabled={disabled}
      {...props}
    >
      {children}
    </p>
  );
}
