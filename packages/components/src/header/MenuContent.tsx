"use client";

import Link from "next/link";
import type { MenuColumn } from "./types";
import { cn } from "@repo/ui/utils";

interface MenuContentProps {
  columns: MenuColumn[];
  className?: string;
}

export function MenuContent({ columns, className }: MenuContentProps) {
  return (
    <div
      className={cn(
        "grid gap-8",
        columns.length === 1 && "grid-cols-1",
        columns.length === 2 && "grid-cols-1 md:grid-cols-2",
        columns.length === 3 && "grid-cols-1 md:grid-cols-3",
        columns.length >= 4 && "grid-cols-1 md:grid-cols-2 lg:grid-cols-4",
        className
      )}
    >
      {columns.map((column, idx) => (
        <div key={idx} className="space-y-4">
          <h3 className="font-semibold text-base text-text-primary mb-3">
            {column.title}
          </h3>
          
          {/* Main links */}
          <ul className="space-y-3">
            {column.main.map((link, linkIdx) => (
              <li key={linkIdx}>
                <Link
                  href={link.href}
                  className={cn(
                    "block text-sm text-text-secondary hover:text-primary transition-colors",
                    column.variant === "feature" && linkIdx === 0 && "text-primary font-medium"
                  )}
                >
                  <div className="flex items-start gap-2">
                    {link.icon && <span className="mt-0.5">{link.icon}</span>}
                    <div>
                      <div>{link.name}</div>
                      {link.description && (
                        <div className="text-xs text-text-muted mt-0.5">
                          {link.description}
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* Bottom links (if any) */}
          {column.bottom && column.bottom.length > 0 && (
            <>
              <div className="border-t border-border my-4"></div>
              <ul className="space-y-3">
                {column.bottom.map((link, linkIdx) => (
                  <li key={linkIdx}>
                    <Link
                      href={link.href}
                      className="block text-sm text-text-secondary hover:text-primary transition-colors"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ))}
    </div>
  );
}