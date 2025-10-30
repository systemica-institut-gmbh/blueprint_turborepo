"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@repo/ui/utils";

export interface NotFoundProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The main heading text */
  title?: string;
  /** The description text explaining the error */
  description?: string;
  /** The text for the back link */
  backLinkText?: string;
  /** The href for the back link */
  backLinkHref?: string;
}

export function NotFound({
  className,
  title = "Error",
  description = "Unfortunately, we could not find the URL you requested.",
  backLinkText = "Back to Home",
  backLinkHref = "/",
  ...props
}: NotFoundProps) {
  return (
    <section className="w-full font-inter">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div
          className={cn(
            "flex flex-col gap-6 max-w-2xl",
            className
          )}
          {...props}
        >
          <h1 className="text-4xl font-bold tracking-tight">
            {title}
          </h1>
          <p className="text-lg text-text-secondary">
            {description}
          </p>
          <Link
            href={backLinkHref}
            className="inline-flex items-center text-primary hover:underline w-fit"
          >
            {backLinkText} <ChevronRight className="size-4 ml-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
