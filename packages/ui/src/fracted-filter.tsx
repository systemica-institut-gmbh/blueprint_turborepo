"use client";

import { cn } from "./utils";
import { Badge } from "./badge";
import { Button } from "./button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "./command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./popover";
import { Separator } from "./separator";
import { useState } from "react";
import { CheckIcon, PlusCircle } from "lucide-react";

export function DataTableFacetedFilter({
  name,
  title,
  options,
  selectedOptions,
  setFilterData,
}: {
  name: string;
  title: string;
  options: { label: string; value: string | boolean; icon?: any }[];
  selectedOptions: { label: string; value: string | boolean; icon?: any }[];
  setFilterData: React.Dispatch<React.SetStateAction<any>>;
}) {
  const [selectedValues, setSelectedValues] =
    useState<typeof options>(selectedOptions);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-9 border border-dashed">
          <PlusCircle className="mr-2 size-4" />
          {title}
          {selectedValues.length === 0 && (
            <>
              <Separator orientation="vertical" className="mx-2 h-5!" />
              <Badge
                variant="secondary"
                className="rounded-sm px-1 font-normal"
              >
                All
              </Badge>
            </>
          )}
          {selectedValues?.length > 0 && (
            <>
              <Separator orientation="vertical" className="mx-2 h-5!" />
              <Badge
                variant="secondary"
                className="rounded-sm px-1 font-normal lg:hidden"
              >
                {selectedValues.length}
              </Badge>
              <div className="hidden space-x-1 lg:flex">
                {selectedValues.length > 2 ? (
                  <Badge
                    variant="secondary"
                    className="rounded-sm px-1 font-normal"
                  >
                    {selectedValues.length} selected
                  </Badge>
                ) : (
                  selectedValues.map((option) => (
                    <Badge
                      variant="secondary"
                      key={option.label}
                      className="rounded-sm px-1 font-normal"
                    >
                      {option.label}
                    </Badge>
                  ))
                )}
              </div>
            </>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0" align="start">
        <Command>
          <CommandInput placeholder={title} />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.label}
                  onSelect={() => {
                    if (
                      selectedValues
                        ?.map((item) => item.value)
                        .includes(option.value)
                    ) {
                      setSelectedValues((prev) =>
                        prev.filter((item) => item.value !== option.value)
                      );
                      setFilterData((prev: any) => ({
                        ...prev,
                        [name]: prev[name].filter((item: string | boolean) =>
                          typeof item === "string"
                            ? item !== option.value
                            : item !== Boolean(option.value)
                        ),
                      }));
                    } else {
                      setSelectedValues((prev) => [...prev, option]);
                      setFilterData((prev: any) => ({
                        ...prev,
                        [name]: [...prev[name], option.value],
                      }));
                    }
                  }}
                >
                  <div
                    className={cn(
                      "mr-2 flex size-4 items-center justify-center rounded border border-foreground",
                      selectedValues
                        ?.map((item) => item.value)
                        .includes(option.value)
                        ? "bg-foreground"
                        : "opacity-50 [&_svg]:invisible"
                    )}
                  >
                    <CheckIcon className={cn("size-3 stroke-background")} />
                  </div>
                  {option.icon && (
                    <option.icon className="mr-2 size-4 text-muted-foreground" />
                  )}
                  <span>{option.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            {selectedValues.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    onSelect={() => {
                      setSelectedValues([]);
                      setFilterData((prev: any) => ({
                        ...prev,
                        [name]: [],
                      }));
                    }}
                    className="justify-center text-center"
                  >
                    Clear filters
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
