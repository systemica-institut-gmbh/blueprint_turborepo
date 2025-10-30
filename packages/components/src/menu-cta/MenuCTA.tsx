"use client";

import { useEffect, useState } from "react";
import { cn } from "@repo/ui/utils";
import type { MenuCTAProps } from "./types";

export function MenuCTA({
  content,
  initialBgColor = "bg-primary",
  initialTextColor = "text-white",
  finalBgColor = "bg-primary/10",
  finalTextColor = "text-foreground",
  linkColor = "text-primary",
  transitionDelay = 2500,
  className,
}: MenuCTAProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [theme, setTheme] = useState(
    `${initialBgColor} ${initialTextColor} [&_a]:text-white [&_a]:font-medium [&_a]:duration-[1.6s] [&_a]:delay-1000`
  );

  useEffect(() => {
    // Wait a bit before mounting to avoid flash during initial render
    const mountTimer = setTimeout(() => {
      setIsMounted(true);
      // Then trigger slide-down animation
      setTimeout(() => {
        setIsVisible(true);
      }, 50);
    }, 500);

    // Transition to final theme after delay
    const themeTimer = setTimeout(() => {
      setTheme(
        `${finalBgColor} ${finalTextColor} [&_a]:${linkColor} [&_a]:font-medium [&_a]:duration-[1.6s] [&_a]:delay-1000`
      );
    }, transitionDelay + 500);

    return () => {
      clearTimeout(mountTimer);
      clearTimeout(themeTimer);
    };
  }, [finalBgColor, finalTextColor, linkColor, transitionDelay]);

  if (!isMounted) {
    return null;
  }

  return (
    <div
      className={cn(
        "z-10 w-full overflow-hidden transition-all duration-[1.6s] box-border",
        isVisible ? "translate-y-0 opacity-100" : "-translate-y-8 opacity-0",
        theme,
        className
      )}
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 box-border">
        <div className="py-3 md:py-4 text-center text-sm leading-relaxed tracking-normal break-words box-border [&_a]:inline [&_a]:break-normal">
          {content}
        </div>
      </div>
    </div>
  );
}

export default MenuCTA;
