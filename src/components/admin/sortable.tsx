"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { useId } from "react";

/**
 * Drag to reorder, by mouse, touch or keyboard (focus the handle, Space to
 * pick up, arrow keys to move, Space to drop). `onReorder` gets the new order.
 */
export function SortableList<T extends { id: string }>({
  items,
  onReorder,
  render,
  layout = "list",
  className,
  as: Tag = "ul",
  label,
  after,
}: {
  items: T[];
  onReorder: (next: T[]) => void;
  render: (item: T, index: number) => React.ReactNode;
  layout?: "list" | "grid";
  className?: string;
  as?: "ul" | "ol";
  label: (item: T) => string;
  /** Extra non-draggable entries shown after the items (e.g. uploads in progress). */
  after?: React.ReactNode;
}) {
  // A stable id keeps dnd-kit's generated aria ids the same on server and browser.
  const id = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((i) => i.id === active.id);
    const to = items.findIndex((i) => i.id === over.id);
    onReorder(arrayMove(items, from, to));
  };
  const name = (id: string | number) => {
    const it = items.find((i) => i.id === id);
    return it ? label(it) : "item";
  };
  const pos = (id: string | number) => items.findIndex((i) => i.id === id) + 1;

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: { draggable: "To move, press Space, use the arrow keys, then press Space again to drop. Escape cancels." },
        announcements: {
          onDragStart: ({ active }) => `Picked up ${name(active.id)}, position ${pos(active.id)} of ${items.length}.`,
          onDragOver: ({ active, over }) => (over ? `${name(active.id)} is now at position ${pos(over.id)}.` : ""),
          onDragEnd: ({ active, over }) => (over ? `Dropped ${name(active.id)} at position ${pos(over.id)}.` : `Dropped ${name(active.id)}.`),
          onDragCancel: ({ active }) => `Cancelled. ${name(active.id)} stays where it was.`,
        },
      }}
    >
      <SortableContext items={items.map((i) => i.id)} strategy={layout === "grid" ? rectSortingStrategy : verticalListSortingStrategy}>
        <Tag className={className}>{items.map((it, i) => render(it, i))}
          {after}
        </Tag>
      </SortableContext>
    </DndContext>
  );
}

/** One draggable entry. Put <DragHandle {...handle} /> wherever the grip should be. */
export function SortableItem({
  id,
  className = "",
  children,
}: {
  id: string;
  className?: string;
  children: (handle: HandleProps, dragging: boolean) => React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`relative ${isDragging ? "dragging" : ""} ${className}`}
    >
      {children({ ref: setActivatorNodeRef, ...attributes, ...listeners }, isDragging)}
    </li>
  );
}

type HandleProps = { ref: (el: HTMLElement | null) => void } & Record<string, unknown>;

export function DragHandle({ label, ...props }: HandleProps & { label: string }) {
  return (
    <button
      type="button"
      {...props}
      aria-label={label}
      title="Drag to reorder"
      className="grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded text-muted hover:bg-surface hover:text-ink active:cursor-grabbing"
    >
      <GripVertical className="size-4" aria-hidden />
    </button>
  );
}
