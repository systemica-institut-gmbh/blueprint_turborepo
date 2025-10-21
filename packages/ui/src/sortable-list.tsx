"use client";

import {
  useFieldArray,
  type ArrayPath,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { ReactNode } from "react";

// Generic sortable item wrapper
interface SortableItemWrapperProps {
  id: string;
  children: ReactNode;
  isDragDisabled?: boolean;
}

function SortableItemWrapper({
  id,
  children,
  isDragDisabled = false,
}: SortableItemWrapperProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id,
    disabled: isDragDisabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-muted rounded-lg p-4 ${isDragging ? "opacity-50 shadow-lg" : ""}`}
    >
      <div className="flex items-start gap-3">
        {!isDragDisabled && (
          <button
            type="button"
            className="mt-2 cursor-grab active:cursor-grabbing text-muted-foreground/70 hover:text-muted-foreground"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
          </button>
        )}

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}

// Generic sortable list field component
interface SortableListFieldProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
  name: TName;
  control: Control<TFieldValues>;
  renderItem: (props: {
    item: any;
    index: number;
    control: Control<TFieldValues>;
    fieldName: string;
  }) => ReactNode;
  getItemId: (item: any, index: number) => string;
  isDragDisabled?: boolean;
  className?: string;
}

export function SortableListField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  name,
  control,
  renderItem,
  getItemId,
  isDragDisabled = false,
  className = "",
}: SortableListFieldProps<TFieldValues, TName>) {
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: name as ArrayPath<TFieldValues>,
  });

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = fields.findIndex(
        (item) => getItemId(item, fields.indexOf(item)) === active.id
      );
      const newIndex = fields.findIndex(
        (item) => getItemId(item, fields.indexOf(item)) === over.id
      );

      if (oldIndex !== -1 && newIndex !== -1) {
        move(oldIndex, newIndex);
      }
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={fields.map((item, index) => getItemId(item, index))}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            {fields.map((item, index) => (
              <SortableItemWrapper
                key={getItemId(item, index)}
                id={getItemId(item, index)}
                isDragDisabled={isDragDisabled}
              >
                {renderItem({
                  item,
                  index,
                  control,
                  fieldName: `${name}.${index}` as string,
                })}
              </SortableItemWrapper>
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
