"use client";

import { Calendar } from "@repo/ui/calendar";
import { H1, H2, Paragraph } from "@repo/ui";
import { useState, useEffect } from "react";
import type { DateRange } from "react-day-picker";

export default function CalendarPage() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [multipleDate, setMultipleDate] = useState<Date[] | undefined>(undefined);
  const [timeZone, setTimeZone] = useState<string | undefined>(undefined);
  const [mounted, setMounted] = useState(false);

  // Initialize dates on client side only to avoid hydration mismatch
  useEffect(() => {
    const today = new Date();
    setSelectedDate(today);
    setDateRange({
      from: today,
      to: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000),
    });
    setMultipleDate([today]);
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    setMounted(true);
  }, []);

  // Example: Disable weekends
  const isWeekend = (date: Date) => {
    const day = date.getDay();
    return day === 0 || day === 6;
  };

  // Example: Disable past dates
  const isPastDate = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  // Show loading state until mounted to avoid hydration issues
  if (!mounted) {
    return (
      <div className="py-20">
        <div className="wrap">
          <div className="max-w-6xl mx-auto">
            <H1 className="mb-6">Calendar Component</H1>
            <Paragraph className="text-text-secondary mb-12 text-lg">
              Loading calendar...
            </Paragraph>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-20">
      <div className="wrap">
        <div className="max-w-6xl mx-auto">
          <H1 className="mb-6">Calendar Component</H1>
          <Paragraph className="text-text-secondary mb-12 text-lg">
            Official shadcn/ui calendar component built with react-day-picker.
          </Paragraph>

          {/* Single Date Selection */}
          <div className="mb-16">
            <H2 className="mb-6">Single Date Selection</H2>
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold mb-4">Default Calendar</h3>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-lg border"
                  timeZone={timeZone}
                />
                <Paragraph className="mt-4 text-sm text-text-secondary">
                  Selected:{" "}
                  <span className="font-semibold">
                    {selectedDate ? selectedDate.toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit"
                    }) : "No date selected"}
                  </span>
                </Paragraph>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-4">With Dropdown Navigation</h3>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-lg border"
                  captionLayout="dropdown"
                  fromYear={2020}
                  toYear={2030}
                  timeZone={timeZone}
                />
                <Paragraph className="mt-4 text-sm text-text-secondary">
                  Uses dropdown for month/year selection
                </Paragraph>
              </div>
            </div>
          </div>

          {/* Range Selection */}
          <div className="mb-16">
            <H2 className="mb-6">Date Range Selection</H2>
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold mb-4">Range Picker</h3>
                <Calendar
                  mode="range"
                  selected={dateRange}
                  onSelect={setDateRange}
                  className="rounded-lg border"
                  numberOfMonths={2}
                  timeZone={timeZone}
                />
              </div>

              <div className="bg-background-secondary rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-4">Selected Range</h3>
                <div className="space-y-2">
                  <div>
                    <Paragraph size="sm" className="text-text-secondary">
                      From:
                    </Paragraph>
                    <Paragraph weight="semibold">
                      {dateRange?.from
                        ? dateRange.from.toLocaleDateString("en-US", {
                            weekday: "long",
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })
                        : "Not selected"}
                    </Paragraph>
                  </div>
                  <div>
                    <Paragraph size="sm" className="text-text-secondary">
                      To:
                    </Paragraph>
                    <Paragraph weight="semibold">
                      {dateRange?.to
                        ? dateRange.to.toLocaleDateString("en-US", {
                            weekday: "long",
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })
                        : "Not selected"}
                    </Paragraph>
                  </div>
                  {dateRange?.from && dateRange?.to && (
                    <div className="pt-4 border-t border-border">
                      <Paragraph size="sm" className="text-text-secondary">
                        Duration:
                      </Paragraph>
                      <Paragraph weight="semibold">
                        {Math.ceil((dateRange.to.getTime() - dateRange.from.getTime()) / (1000 * 60 * 60 * 24)) + 1}{" "}
                        days
                      </Paragraph>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Multiple Date Selection */}
          <div className="mb-16">
            <H2 className="mb-6">Multiple Date Selection</H2>
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold mb-4">Select Multiple Dates</h3>
                <Calendar
                  mode="multiple"
                  selected={multipleDate}
                  onSelect={setMultipleDate}
                  className="rounded-lg border"
                  timeZone={timeZone}
                />
              </div>
              <div className="bg-background-secondary rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-4">Selected Dates</h3>
                {multipleDate && multipleDate.length > 0 ? (
                  <ul className="space-y-1">
                    {multipleDate.map((date, index) => (
                      <li key={index} className="text-sm">
                        {date.toLocaleDateString("en-US", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Paragraph size="sm" className="text-text-secondary">
                    No dates selected
                  </Paragraph>
                )}
              </div>
            </div>
          </div>

          {/* Disabled Dates */}
          <div className="mb-16">
            <H2 className="mb-6">Disabled Dates</H2>
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold mb-4">Disable Weekends</h3>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-lg border"
                  disabled={isWeekend}
                  timeZone={timeZone}
                />
                <Paragraph className="mt-4 text-sm text-text-secondary">
                  Weekends (Saturdays and Sundays) are disabled
                </Paragraph>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-4">Disable Past Dates</h3>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-lg border"
                  disabled={isPastDate}
                  timeZone={timeZone}
                />
                <Paragraph className="mt-4 text-sm text-text-secondary">
                  Only future dates can be selected
                </Paragraph>
              </div>
            </div>
          </div>

          {/* Date Constraints */}
          <div className="mb-16">
            <H2 className="mb-6">Date Constraints</H2>
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold mb-4">Min/Max Date Range</h3>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-lg border"
                  startMonth={new Date()}
                  endMonth={new Date(new Date().setMonth(new Date().getMonth() + 2))}
                  timeZone={timeZone}
                />
                <Paragraph className="mt-4 text-sm text-text-secondary">
                  Only dates within the next 2 months can be selected
                </Paragraph>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-4">Week Starts on Monday</h3>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-lg border"
                  weekStartsOn={1}
                  timeZone={timeZone}
                />
                <Paragraph className="mt-4 text-sm text-text-secondary">
                  Week starts on Monday instead of Sunday
                </Paragraph>
              </div>
            </div>
          </div>

          {/* Features List */}
          <div className="bg-background-secondary rounded-lg p-8">
            <H2 className="mb-6">Features</H2>
            <div className="grid md:grid-cols-2 gap-4">
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Single date, range, and multiple date selection</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Month and year navigation with dropdowns</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Dropdown navigation for month/year</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Today highlighting</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Disabled dates with custom logic</span>
                </li>
              </ul>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Min/Max date constraints</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Perfect cell alignment</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Configurable first day of week</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Multiple months display</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span>Official shadcn/ui component</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
