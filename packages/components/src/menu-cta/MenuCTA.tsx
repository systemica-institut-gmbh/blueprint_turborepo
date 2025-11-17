"use client";

import { useEffect, useState, useMemo, memo } from "react";
import { cn } from "@repo/ui/utils";
import type { MenuCTAProps } from "./types";

export const MenuCTA = memo(function MenuCTA({
  content,
  initialBgColor = "bg-primary",
  initialTextColor = "text-white",
  finalBgColor = "bg-primary",
  finalTextColor = "text-white",
  linkColor = "text-white",
  transitionDelay = 2500,
  className,
}: MenuCTAProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [theme, setTheme] = useState(
    `${initialBgColor} ${initialTextColor} [&_a]:text-white [&_a]:font-normal [&_a]:duration-[1.6s] [&_a]:delay-1000`
  );

  // Memoize theme strings to avoid recreation on every render
  const finalTheme = useMemo(() =>
    `${finalBgColor} ${finalTextColor} [&_a]:${linkColor} [&_a]:font-normal [&_a]:duration-[1.6s] [&_a]:delay-1000`,
    [finalBgColor, finalTextColor, linkColor]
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
      setTheme(finalTheme);
    }, transitionDelay + 500);

    return () => {
      clearTimeout(mountTimer);
      clearTimeout(themeTimer);
    };
  }, [finalTheme, transitionDelay]);

  if (!isMounted) {
    return null;
  }

  return (
    <div
      className={cn(
        "fixed top-14 left-0 right-0 z-40 w-full overflow-hidden transition-all duration-[1.6s] box-border",
        isVisible ? "translate-y-0 opacity-100" : "-translate-y-8 opacity-0",
        theme,
        className
      )}
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 box-border">
        <div className="flex items-center justify-center">
          <div className="py-3 md:py-4 text-center text-sm font-light leading-[1.5] tracking-normal break-words box-border [&_a]:inline [&_a]:break-normal [&_a]:font-normal">
            {content}
          </div>
        </div>
      </div>
    </div>
  );
});

export default MenuCTA;
