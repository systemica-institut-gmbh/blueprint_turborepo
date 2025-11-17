"use client";

import Link from "next/link";
import { memo, useMemo } from "react";
import type { MenuColumn } from "./types";
import { cn } from "@repo/ui/utils";

interface MenuContentProps {
  columns: MenuColumn[];
  className?: string;
}

export const MenuContent = memo(function MenuContent({ columns, className }: MenuContentProps) {
  // Always render in groups of 7 columns for denser layout
  const COLUMNS_PER_ROW = 7;

  // Calculate how many empty columns we need to fill the last row - Memoized
  const emptyColumns = useMemo(() => {
    const totalColumns = columns.length;
    const emptyColumnsCount = totalColumns % COLUMNS_PER_ROW === 0
      ? 0
      : COLUMNS_PER_ROW - (totalColumns % COLUMNS_PER_ROW);
    return Array(emptyColumnsCount).fill(null);
  }, [columns.length]);

  return (
    <div
      className={cn(
        "grid gap-6 grid-cols-7 font-inter",
        className
      )}
    >
      {columns.map((column, idx) => (
        <div key={idx} className="space-y-2">
          <h3 className="font-semibold text-sm text-text-primary mb-1.5 tracking-tighter">
            {column.title}
          </h3>

          {/* Main links */}
          <ul className="space-y-0.5">
            {column.main.map((link, linkIdx) => (
              <li key={linkIdx}>
                <Link
                  href={link.href}
                  className={cn(
                    "relative inline-block text-sm text-text-secondary hover:text-primary transition-colors group tracking-tighter",
                    column.variant === "feature" && linkIdx === 0 && "text-primary font-medium"
                  )}
                >
                  <div className="flex items-start gap-2">
                    {link.icon && <span className="mt-0.5">{link.icon}</span>}
                    <div>
                      {/* Invisible bold text to prevent layout shift */}
                      <div className="invisible font-bold" aria-hidden="true">
                        {link.name}
                      </div>
                      {/* Actual visible text */}
                      <div className="absolute top-0 left-0 group-hover:font-bold transition-all">
                        {link.name}
                      </div>
                      {link.description && (
                        <div className="text-xs text-text-muted mt-0.5 tracking-tighter">
                          {link.description}
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            ))}

            {/* Bottom links (if any) - merged with main links, no separator */}
            {column.bottom && column.bottom.length > 0 && (
              <>
                {column.bottom.map((link, linkIdx) => (
                  <li key={`bottom-${linkIdx}`}>
                    <Link
                      href={link.href}
                      className="relative inline-block text-sm text-text-secondary hover:text-primary transition-colors group tracking-tighter"
                    >
                      {/* Invisible bold text to prevent layout shift */}
                      <span className="invisible font-bold" aria-hidden="true">
                        {link.name}
                      </span>
                      {/* Actual visible text */}
                      <span className="absolute inset-0 flex items-center group-hover:font-bold transition-all">
                        {link.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </>
            )}
          </ul>
        </div>
      ))}

      {/* Render empty columns to fill the row */}
      {emptyColumns.map((_, idx) => (
        <div key={`empty-${idx}`} className="space-y-3">
          {/* Empty column for spacing */}
        </div>
      ))}
    </div>
  );
});

export default MenuContent;