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
  /** The site name or domain to display in the back link */
  siteName?: string;
}

export function NotFound({
  className,
  title = "Fehler",
  description = "Die von Ihnen angefragte URL konnten wir leider nicht finden.",
  backLinkText,
  backLinkHref = "/",
  siteName,
  ...props
}: NotFoundProps) {
  const defaultBackLinkText = siteName ? `Zurück zu ${siteName}` : "Zurück zur Startseite";
  const finalBackLinkText = backLinkText || defaultBackLinkText;

  return (
    <section className="w-full font-inter">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div
          className={cn(
            "flex flex-col max-w-2xl",
            className
          )}
          {...props}
        >
          <h1 className="text-4xl font-bold tracking-tight">
            {title}
          </h1>
          <p className="text-lg leading-[29px] text-text-secondary mt-6">
            {description}
          </p>
          <Link
            href={backLinkHref}
            className="inline-flex items-center text-lg leading-[29px] font-normal text-primary w-fit mt-12"
          >
            {finalBackLinkText} <ChevronRight className="size-4 ml-0.5 relative top-[1px]" />
          </Link>
        </div>
      </div>
    </section>
  );
}
