"use client";

import { useState, useEffect, useRef } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  const timerRef = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    // Clear previous timer
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    // Set new timer
    timerRef.current = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Cleanup on unmount
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [value, delay]);

  return debouncedValue;
}

// Enhanced debounce hook with immediate option
export function useAdvancedDebounce<T>(
  value: T,
  delay: number,
  options: { leading?: boolean; trailing?: boolean } = { trailing: true }
): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  const lastCallTime = useRef<number>(0);
  const timerRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const leadingRef = useRef<boolean>(true);

  useEffect(() => {
    const now = Date.now();
    const timeSinceLastCall = now - lastCallTime.current;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    // Leading edge
    if (options.leading && leadingRef.current) {
      setDebouncedValue(value);
      leadingRef.current = false;
    }

    // Trailing edge
    if (options.trailing) {
      timerRef.current = setTimeout(() => {
        setDebouncedValue(value);
        leadingRef.current = true;
      }, delay);
    }

    lastCallTime.current = now;

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [value, delay, options.leading, options.trailing]);

  return debouncedValue;
}
