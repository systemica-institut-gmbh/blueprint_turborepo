"use client";

import type React from "react";

import { useState, useRef, useCallback } from "react";
import { Button } from "./button";
import { cn } from "./utils";

interface HoldButtonProps {
  children: React.ReactNode;
  onHoldComplete: () => void;
  holdDuration?: number; // in milliseconds
  className?: string;
  buttonClassName?: string;
  variant?:
    | "primary"
    | "secondary"
    | "outline"
    | "ghost"
    | "danger"
    | "success"
    | "warning"
    | "info"
    | "link";
  disabled?: boolean;
}

export default function HoldButton({
  children,
  onHoldComplete,
  holdDuration = 3000,
  className = "",
  buttonClassName = "",
  variant = "primary",
  disabled = false,
}: HoldButtonProps) {
  const [isHolding, setIsHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  const startHold = useCallback(() => {
    if (disabled) return;

    setIsHolding(true);
    setProgress(0);
    startTimeRef.current = Date.now();

    // Update progress every 50ms for smooth animation
    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const newProgress = Math.min((elapsed / holdDuration) * 100, 100);
      setProgress(newProgress);
    }, 50);

    // Set timeout for hold completion
    timeoutRef.current = setTimeout(() => {
      setIsHolding(false);
      setProgress(0);
      onHoldComplete();
      clearInterval(intervalRef.current!);
    }, holdDuration);
  }, [holdDuration, onHoldComplete, disabled]);

  const endHold = useCallback(() => {
    setIsHolding(false);
    setProgress(0);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  return (
    <div className={cn("relative inline-block", className)}>
      <Button
        variant={variant}
        className={cn(
          "relative overflow-hidden transition-all duration-200",
          isHolding ? "scale-95" : "scale-100",
          buttonClassName
        )}
        disabled={disabled}
        onMouseDown={startHold}
        onMouseUp={endHold}
        onMouseLeave={endHold}
        onTouchStart={startHold}
        onTouchEnd={endHold}
        onTouchCancel={endHold}
      >
        {/* Progress indicator */}
        <div
          className="absolute inset-0 bg-white/20 transition-all duration-75 ease-out"
          style={{
            width: `${progress}%`,
            opacity: isHolding ? 1 : 0,
          }}
        />

        {/* Button content */}
        <span className="relative z-10 flex items-center gap-2">
          {children}
          {isHolding && (
            <div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          )}
        </span>
      </Button>

      {/* Progress text */}
      {isHolding && (
        <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-xs text-muted-foreground">
          Hold for{" "}
          {Math.ceil((holdDuration - (progress * holdDuration) / 100) / 1000)}s
        </div>
      )}
    </div>
  );
}
