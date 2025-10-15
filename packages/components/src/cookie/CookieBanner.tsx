"use client";

import { Button } from "@repo/ui/button";
import { Text } from "@repo/ui/text";
import { cn } from "@repo/ui/utils";
import { X, Settings } from "lucide-react";
import { useState } from "react";
import type { CookieBannerProps } from "./types";

export function CookieBanner({
  texts,
  onAccept,
  onDecline,
  onSettings,
  showSettings = false,
  position = "bottom",
  className,
  variant = "default",
  customContent,
}: CookieBannerProps) {
  const [isVisible, setIsVisible] = useState(true);

  const handleAccept = () => {
    onAccept();
    setIsVisible(false);
  };

  const handleDecline = () => {
    onDecline();
    setIsVisible(false);
  };

  const handleSettings = () => {
    if (onSettings) {
      onSettings();
    }
  };

  if (!isVisible) return null;

  return (
    <div
      className={cn(
        "fixed left-0 right-0 z-50 bg-text-primary text-text-inverse shadow-lg",
        position === "top" ? "top-0" : "bottom-0",
        className
      )}
    >
      <div className="container mx-auto">
        <div className={cn(
          "py-4 px-4 md:px-24",
          variant === "compact" && "py-3"
        )}>
          {customContent ? (
            customContent
          ) : (
            <div className={cn(
              "flex items-center justify-between gap-4",
              variant === "default" && "flex-col md:flex-row",
              variant === "compact" && "flex-row"
            )}>
              {/* Content */}
              <div className="flex-1">
                {texts.heading && (
                  <Text
                    weight="bold"
                    textColor="inverse"
                    className={cn(
                      "mb-2",
                      variant === "compact" && "hidden md:block"
                    )}
                  >
                    {texts.heading}
                  </Text>
                )}
                <Text
                  size={variant === "compact" ? "sm" : "base"}
                  textColor="inverse"
                  className="text-text-inverse"
                >
                  {texts.description}
                </Text>
              </div>

              {/* Actions */}
              <div className={cn(
                "flex gap-3",
                variant === "default" && "w-full md:w-auto md:flex-shrink-0",
                variant === "compact" && "flex-shrink-0"
              )}>
                {showSettings && onSettings && (
                  <Button
                    variant="ghost"
                    size={variant === "compact" ? "sm" : "md"}
                    onClick={handleSettings}
                    className="text-text-inverse hover:text-text-inverse hover:bg-background-overlay"
                  >
                    <Settings className="h-4 w-4" />
                    {texts.settingsText || "Settings"}
                  </Button>
                )}

                <Button
                  variant="outline"
                  size={variant === "compact" ? "sm" : "md"}
                  onClick={handleDecline}
                  className={cn(
                    "border-text-inverse text-text-inverse hover:bg-text-inverse hover:text-text-primary",
                    variant === "default" && "flex-1 md:flex-none"
                  )}
                >
                  {texts.declineText || "Decline"}
                </Button>

                <Button
                  size={variant === "compact" ? "sm" : "md"}
                  onClick={handleAccept}
                  className={cn(
                    "bg-background text-text-primary hover:bg-background-secondary",
                    variant === "default" && "flex-1 md:flex-none"
                  )}
                >
                  {texts.acceptText || "Accept"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}