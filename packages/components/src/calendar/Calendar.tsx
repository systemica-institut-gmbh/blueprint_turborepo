"use client";

import { Calendar as UICalendar, type CalendarProps as UICalendarProps } from "@repo/ui/calendar";

// Re-export the Calendar component from UI with the same API
export type CalendarProps = UICalendarProps;

export function Calendar(props: CalendarProps) {
  return <UICalendar {...props} />;
}
