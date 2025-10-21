"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@repo/ui/utils";

export interface NotFoundProps extends React.HTMLAttributes<HTMLDivElement> {}

export function NotFound({
  className,
  ...props
}: NotFoundProps) {
  return (
    <section>
      <div className="wrap">
        <div
          className={cn(
            "h-screen flex flex-col justify-center max-w-md mx-auto",
            className
          )}
          {...props}
        >
          <p className="text-8xl mb-12 font-extrabold tracking-tight">404</p>
          <p className="mb-8 text-xl font-semibold tracking-tight">Page Not Found</p>
          <p className="mb-8">
            Unfortunately, we could not find the document or page you requested.
          </p>
          <Link href="/" className="flex items-center">
            Back To Home Page <ChevronRight className="size-4 ml-2" />
          </Link>
        </div>
      </div>
    </section>
  );
}
