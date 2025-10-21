"use client";

import { Fragment } from "react";
import { X } from "lucide-react";
import { Button } from "./button";
import { Badge } from "./badge";
import { Checkbox } from "./checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./popover";
import { cn } from "./utils";

interface SubItem {
  id: string;
  name: string;
}

interface Item {
  id: string;
  name: string;
  subItems?: SubItem[];
}

export interface ItemSelection {
  item: string;
  subItems?: string[];
}

interface NestedMultiSelectorProps {
  items: Item[];
  value: ItemSelection[];
  onChange: (value: ItemSelection[]) => void;
  placeholder?: string;
  subPlaceholder?: string;
  className?: string;
}

export default function NestedMultiSelector({
  items,
  value = [],
  onChange,
  placeholder = "Select Items",
  subPlaceholder = "Select Sub items",
  className,
}: NestedMultiSelectorProps) {
  const handleItemChange = (itemId: string, checked: boolean) => {
    if (checked) {
      if (!value.some((p) => p.item === itemId)) {
        const allSubitemIds =
          items
            ?.find((p) => p.id === itemId)
            ?.subItems?.map((subItem) => subItem.id) || [];
        onChange([...value, { item: itemId, subItems: allSubitemIds }]);
      } else if (!value.some((p) => p.subItems?.includes(itemId))) {
        onChange(value.filter((p) => p.item !== itemId));
      }
    } else {
      onChange(value.filter((p) => p.item !== itemId));
    }
  };

  const handleSubItemChange = (
    itemId: string,
    subItemId: string,
    checked: boolean
  ) => {
    const existingItem = value.find((p) => p.item === itemId);

    if (checked) {
      if (existingItem) {
        const updatedSubItems = [...(existingItem.subItems || []), subItemId];
        onChange(
          value.map((p) =>
            p.item === itemId ? { ...p, subItems: updatedSubItems } : p
          )
        );
      } else {
        onChange([...value, { item: itemId, subItems: [subItemId] }]);
      }
    } else {
      if (existingItem) {
        const updatedSubItems = (existingItem.subItems || []).filter(
          (t) => t !== subItemId
        );
        if (updatedSubItems.length === 0) {
          onChange(value.filter((p) => p.item !== itemId));
        } else {
          onChange(
            value.map((p) =>
              p.item === itemId ? { ...p, subItems: updatedSubItems } : p
            )
          );
        }
      }
    }
  };

  const isItemSelected = (itemId: string) => {
    return value.some((p) => p.item === itemId);
  };

  const isSubItemSelected = (itemId: string, subItemId: string) => {
    const item = value.find((p) => p.item === itemId);
    return item?.subItems?.includes(subItemId) || false;
  };

  const areAllSubitemsSelected = (itemId: string) => {
    const item = items?.find((p) => p.id === itemId);
    const selectedItem = value.find((p) => p.item === itemId);

    if (!item?.subItems || item?.subItems?.length === 0) return true;
    if (!selectedItem?.subItems) return false;

    return item?.subItems?.every((subItem) =>
      selectedItem.subItems?.includes(subItem.id)
    );
  };

  const getSelectedCount = () => {
    return value.length;
  };

  const getTotalSubItemsCount = () => {
    return value.reduce(
      (total, item) => total + (item.subItems?.length || 0),
      0
    );
  };

  const clearAll = () => {
    onChange([]);
  };

  const getDisplayText = () => {
    const count = getSelectedCount();
    const subItemsCount = getTotalSubItemsCount();
    let displayText = "";
    if (count === 0) return placeholder + " & " + subPlaceholder;
    if (count > 0) {
      displayText += `${count} ${placeholder}${count > 1 ? "s" : ""} ${
        subItemsCount > 0 ? " & " : ""
      }${subItemsCount} ${subPlaceholder}${subItemsCount > 1 ? "s" : ""}`;
    }
    return displayText;
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          className={cn(
            "w-full justify-between px-3! h-auto min-h-10 relative !bg-background",
            className
          )}
        >
          <div className="flex flex-wrap gap-1 flex-1">
            <span
              className={cn(
                "text-muted-foreground capitalize px-1 relative origin-top-left transition-transform",
                getSelectedCount() > 0 &&
                  "absolute top-2 scale-75 -translate-y-4 bg-background"
              )}
            >
              Select {placeholder}
            </span>
            {getSelectedCount() + getTotalSubItemsCount() <= 5 ? (
              value.map((itemSelection) => {
                const item = items?.find(
                  (item) => item.id === itemSelection.item
                );
                return (
                  <Fragment key={itemSelection.item}>
                    <Badge variant="secondary">
                      {item?.name}
                      <span
                        className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleItemChange(itemSelection.item, false);
                        }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        aria-label={`Remove ${item?.name}`}
                      >
                        <X className="size-3 text-muted-foreground hover:text-foreground" />
                      </span>
                    </Badge>
                    {itemSelection.subItems &&
                    itemSelection.subItems?.length <= 2 ? (
                      itemSelection.subItems?.map((subItemId) => {
                        const subItem = item?.subItems?.find(
                          (s) => s.id === subItemId
                        );
                        return (
                          <Badge key={subItemId} variant="outline">
                            {subItem?.name}
                            <button
                              type="button"
                              className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSubItemChange(
                                  itemSelection.item,
                                  subItemId,
                                  false
                                );
                              }}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                              }}
                              aria-label={`Remove ${subItem?.name}`}
                            >
                              <X className="size-3 text-muted-foreground hover:text-foreground" />
                            </button>
                          </Badge>
                        );
                      })
                    ) : (
                      <Badge variant="outline">
                        {itemSelection.subItems?.length} sub
                        {itemSelection.subItems?.length !== 1 ? "s" : ""}
                      </Badge>
                    )}
                  </Fragment>
                );
              })
            ) : (
              <span>{getDisplayText()}</span>
            )}
          </div>
        </Button>
      </PopoverTrigger>

      <PopoverContent className="xs:w-sm p-0" align="start" side="top">
        <div className="max-h-96 overflow-y-auto">
          <div className="flex items-center justify-between p-3 border-b">
            <span className="text-sm font-medium">
              {getSelectedCount()} {placeholder}
              {getSelectedCount() !== 1 ? "s" : ""} selected
              {getTotalSubItemsCount() > 0 && (
                <span className="text-muted-foreground ml-1">
                  ({getTotalSubItemsCount()} {subPlaceholder}
                  {getTotalSubItemsCount() !== 1 ? "s" : ""})
                </span>
              )}
            </span>
            {getSelectedCount() > 0 && (
              <span
                onClick={clearAll}
                className="h-auto p-1 text-xs cursor-pointer"
              >
                Clear All
              </span>
            )}
          </div>

          <div>
            <div>
              {items?.map((item) => (
                <div key={item.id} className="border-b last:border-b-0">
                  <div className="flex justify-between items-center p-2">
                    <div className="flex items-center gap-x-2">
                      <Checkbox
                        id={`item-${item.id}`}
                        checked={
                          isItemSelected(item.id) &&
                          areAllSubitemsSelected(item.id)
                            ? true
                            : isItemSelected(item.id)
                              ? "indeterminate"
                              : false
                        }
                        onCheckedChange={(checked) =>
                          handleItemChange(item.id, checked as boolean)
                        }
                      />
                      <label
                        htmlFor={`item-${item.id}`}
                        className="flex-1 text-sm font-medium leading-none cursor-pointer"
                      >
                        {item.name}
                      </label>
                    </div>
                    {item?.subItems && item?.subItems?.length > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-1"
                      ></Button>
                    )}
                  </div>

                  {item?.subItems && item?.subItems?.length > 0 && (
                    <div className="border-t bg-muted/20">
                      <div className="p-2 grid grid-cols-2 gap-2">
                        {item?.subItems?.map((subItem) => (
                          <div
                            key={subItem.id}
                            className={cn(
                              "flex items-center space-x-2 ml-4",
                              !isItemSelected(item.id) &&
                                "pointer-events-none opacity-50"
                            )}
                          >
                            <Checkbox
                              id={`subItem-${subItem.id}`}
                              disabled={!isItemSelected(item.id)}
                              checked={isSubItemSelected(item.id, subItem.id)}
                              onCheckedChange={(checked) =>
                                handleSubItemChange(
                                  item.id,
                                  subItem.id,
                                  checked as boolean
                                )
                              }
                            />
                            <label
                              htmlFor={`subItem-${subItem.id}`}
                              className="text-sm leading-none cursor-pointer"
                            >
                              {subItem.name}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
