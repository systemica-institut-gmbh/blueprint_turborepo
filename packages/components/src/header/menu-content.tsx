"use client";

import Link from "next/link";
import { cn } from "@repo/ui";
import type { MenuColumn } from "./types";

interface MenuContentProps {
  columns: MenuColumn[];
  className?: string;
}

export default function MenuContent({ columns, className }: MenuContentProps) {
  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8", className)}>
      {columns.map((column) => (
        <div key={column.title} className="space-y-4">
          <h3 className="font-semibold text-sm text-foreground border-b border-border pb-2">
            {column.title}
          </h3>
          <ul className="space-y-2">
            {column.main.map((link) => (
              <li key={link.name}>
                <Link
                  href={link.href}
                  className="block text-sm text-muted-foreground hover:text-primary transition-colors py-1"
                >
                  {link.icon && <span className="inline-block mr-2">{link.icon}</span>}
                  {link.name}
                  {link.description && (
                    <span className="block text-xs text-muted-foreground/70 mt-0.5">
                      {link.description}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          {column.bottom && column.bottom.length > 0 && (
            <>
              <div className="border-t border-border pt-3" />
              <ul className="space-y-2">
                {column.bottom.map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="block text-sm font-medium text-foreground hover:text-primary transition-colors py-1"
                    >
                      {link.icon && <span className="inline-block mr-2">{link.icon}</span>}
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
