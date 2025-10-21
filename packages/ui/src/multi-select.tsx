"use client";

import type React from "react";

import { useState, useEffect, useCallback } from "react";
import { Check, ChevronsUpDown, Loader2, X } from "lucide-react";
import { useDebounce } from "./hooks/use-debounce";

import { cn } from "./utils";
import { Button } from "./button";
import { Badge } from "./badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./popover";

export interface Option {
  value: string;
  label: string;
  disabled?: boolean;
  description?: string;
  icon?: React.ReactNode;
}

export interface AsyncMultiSelectProps<T> {
  /** Async function to fetch options */
  fetcher: (query?: string) => Promise<T[]>;
  /** Preload all data ahead of time */
  preload?: boolean;
  /** Function to filter options */
  filterFn?: (option: T, query: string) => boolean;
  /** Function to render each option */
  renderOption: (option: T) => React.ReactNode;
  /** Function to get the value from an option */
  getOptionValue: (option: T) => string;
  /** Function to get the display value for the selected option */
  getDisplayValue: (option: T) => React.ReactNode;
  /** Custom not found message */
  notFound?: React.ReactNode;
  /** Custom loading skeleton */
  loadingSkeleton?: React.ReactNode;
  /** Currently selected values */
  value: string[];
  /** Callback when selection changes */
  onChange: (value: string[]) => void;
  /** Placeholder text when no selection */
  placeholder: string;
  /** Disable the entire select */
  disabled?: boolean;
  /** Custom class names */
  className?: string;
  /** Custom trigger button class names */
  triggerClassName?: string;
  /** Custom no results message */
  noResultsMessage?: string;
  /** Allow clearing the selection */
  clearable?: boolean;
  /** Maximum number of items that can be selected */
  maxSelected?: number;
  /** Maximum number of badges to show before showing count */
  maxBadges?: number;
}

export function AsyncMultiSelect<T>({
  fetcher,
  preload,
  filterFn,
  renderOption,
  getOptionValue,
  getDisplayValue,
  notFound,
  loadingSkeleton,
  placeholder,
  value = [],
  onChange,
  disabled = false,
  className,
  triggerClassName,
  noResultsMessage,
  clearable = true,
  maxSelected,
  maxBadges = 3,
}: AsyncMultiSelectProps<T>) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedValues, setSelectedValues] = useState<string[]>(value);
  const [selectedOptions, setSelectedOptions] = useState<T[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebounce(searchTerm, preload ? 0 : 300);
  const [originalOptions, setOriginalOptions] = useState<T[]>([]);

  useEffect(() => {
    setMounted(true);
    setSelectedValues(value);
  }, [value]);

  // Initialize selectedOptions when options are loaded and values exist
  useEffect(() => {
    if (value.length > 0 && options.length > 0) {
      const matchedOptions = options.filter((opt) =>
        value.includes(getOptionValue(opt))
      );
      setSelectedOptions(matchedOptions);
    } else {
      setSelectedOptions([]);
    }
  }, [value, options, getOptionValue]);

  // Effect for initial fetch
  useEffect(() => {
    const initializeOptions = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetcher();
        setOriginalOptions(data);
        setOptions(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to fetch options"
        );
      } finally {
        setLoading(false);
      }
    };

    if (!mounted) {
      initializeOptions();
    }
  }, [mounted, fetcher]);

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetcher(debouncedSearchTerm);
        setOriginalOptions(data);
        setOptions(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to fetch options"
        );
      } finally {
        setLoading(false);
      }
    };

    if (!mounted) {
      fetchOptions();
    } else if (!preload) {
      fetchOptions();
    } else if (preload) {
      if (debouncedSearchTerm) {
        setOptions(
          originalOptions.filter((option) =>
            filterFn ? filterFn(option, debouncedSearchTerm) : true
          )
        );
      } else {
        setOptions(originalOptions);
      }
    }
  }, [fetcher, debouncedSearchTerm, mounted, preload, filterFn]);

  const handleSelect = useCallback(
    (currentValue: string) => {
      const isSelected = selectedValues.includes(currentValue);
      let newValues: string[];

      if (isSelected) {
        // Remove from selection
        newValues = selectedValues.filter((val) => val !== currentValue);
      } else {
        // Add to selection (check max limit)
        if (maxSelected && selectedValues.length >= maxSelected) {
          return; // Don't add if max reached
        }
        newValues = [...selectedValues, currentValue];
      }

      setSelectedValues(newValues);
      setSelectedOptions(
        options.filter((option) => newValues.includes(getOptionValue(option)))
      );
      onChange(newValues);
    },
    [selectedValues, onChange, options, getOptionValue, maxSelected]
  );

  const handleRemove = useCallback(
    (valueToRemove: string, e: React.MouseEvent) => {
      e.stopPropagation();
      const newValues = selectedValues.filter((val) => val !== valueToRemove);
      setSelectedValues(newValues);
      setSelectedOptions(
        options.filter((option) => newValues.includes(getOptionValue(option)))
      );
      onChange(newValues);
    },
    [selectedValues, onChange, options, getOptionValue]
  );

  const handleClearAll = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setSelectedValues([]);
      setSelectedOptions([]);
      onChange([]);
    },
    [onChange]
  );

  const renderSelectedValues = () => {
    if (selectedOptions.length === 0) {
      return <span className="text-muted-foreground">{placeholder}</span>;
    }

    const visibleOptions = selectedOptions.slice(0, maxBadges);
    const remainingCount = selectedOptions.length - maxBadges;

    return (
      <div className="flex flex-wrap gap-1 max-w-full">
        {visibleOptions.map((option) => (
          <Badge
            key={getOptionValue(option)}
            variant="secondary"
            className="text-xs px-2 py-0 h-5 flex items-center gap-1"
          >
            <span className="truncate max-w-20">{getDisplayValue(option)}</span>
            {clearable && (
              <span
                className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemove(getOptionValue(option), e);
                }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              >
                <X className="size-3 text-muted-foreground hover:text-foreground" />
              </span>
            )}
          </Badge>
        ))}
        {remainingCount > 0 && (
          <Badge variant="outline" className="text-xs px-2 py-0 h-5">
            +{remainingCount} more
          </Badge>
        )}
      </div>
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between px-3! h-auto min-h-10 relative !bg-background font-normal",
            disabled && "opacity-50 cursor-not-allowed",
            triggerClassName
          )}
          disabled={disabled}
        >
          <div className="flex-1 text-left overflow-hidden">
            <span
              className={cn(
                "text-muted-foreground capitalize px-2 relative origin-top-left transition-transform",
                selectedValues.length > 0 &&
                  "absolute top-2 start-2 scale-75 -translate-y-4 bg-background"
              )}
            >
              Select {placeholder}
            </span>
            {renderSelectedValues()}
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className={cn("p-0", className)} align="start" side="top">
        <Command shouldFilter={false}>
          <div className="relative w-full">
            <CommandInput
              value={searchTerm}
              onValueChange={(value) => {
                setSearchTerm(value);
              }}
            />
            {loading && options.length > 0 && (
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center">
                <Loader2 className="size-4 animate-spin" />
              </div>
            )}
          </div>
          <CommandList>
            {error && (
              <div className="p-4 text-destructive text-center">{error}</div>
            )}
            {loading &&
              options.length === 0 &&
              (loadingSkeleton || <DefaultLoadingSkeleton />)}
            {!loading &&
              !error &&
              options.length === 0 &&
              (notFound || (
                <CommandEmpty>
                  {noResultsMessage ?? `No ${placeholder.toLowerCase()} found.`}
                </CommandEmpty>
              ))}
            <CommandGroup>
              {options.map((option) => {
                const optionValue = getOptionValue(option);
                const isSelected = selectedValues.includes(optionValue);
                const isDisabled =
                  maxSelected &&
                  !isSelected &&
                  selectedValues.length >= maxSelected;

                return (
                  <CommandItem
                    key={optionValue}
                    value={optionValue}
                    onSelect={handleSelect}
                    disabled={isDisabled || false}
                    className={cn(
                      isDisabled && "opacity-50 cursor-not-allowed"
                    )}
                  >
                    {renderOption(option)}
                    <Check
                      className={cn(
                        "ml-auto size-4",
                        isSelected ? "opacity-100" : "opacity-0"
                      )}
                    />
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {selectedValues.length > 0 && (
              <div className="p-2 border-t bg-muted flex justify-between items-center">
                <div className="text-xs text-muted-foreground mb-1">
                  {selectedValues.length} selected
                  {maxSelected && ` (max ${maxSelected})`}
                </div>
                {clearable && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    onClick={handleClearAll}
                  >
                    Clear all
                  </Button>
                )}
              </div>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function DefaultLoadingSkeleton() {
  return (
    <CommandGroup>
      {[1, 2, 3].map((i) => (
        <CommandItem key={i} disabled>
          <div className="flex items-center gap-2 w-full">
            <div className="h-6 w-6 rounded-full animate-pulse bg-muted" />
            <div className="flex flex-col flex-1 gap-1">
              <div className="h-4 w-24 animate-pulse bg-muted rounded" />
              <div className="h-3 w-16 animate-pulse bg-muted rounded" />
            </div>
          </div>
        </CommandItem>
      ))}
    </CommandGroup>
  );
}
