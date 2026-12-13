"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, closestCorners,
  useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragOverEvent, type DragStartEvent, type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { STATUSES, STATUS_LABELS, STATUS_DOT, STATUS_EMPTY_TEXT, type Status } from "@/lib/constants";
import type { ApplicationCard } from "@/lib/types";
import { CardView, SortableCard } from "@/components/application-card";
import { ApplicationSheet } from "@/components/application-sheet";

type Columns = Record<Status, ApplicationCard[]>;

function groupByStatus(cards: ApplicationCard[]): Columns {
  const cols = Object.fromEntries(STATUSES.map((s) => [s, [] as ApplicationCard[]])) as Columns;
  for (const c of cards) cols[c.status].push(c);
  return cols;
}

const isStatus = (id: UniqueIdentifier): id is Status => (STATUSES as readonly string[]).includes(String(id));

export function KanbanBoard({ cards }: { cards: ApplicationCard[] }) {
  const router = useRouter();

  // Local copy of the board so drags feel instant; resyncs when the server sends fresh data
  const [columns, setColumns] = useState(() => groupByStatus(cards));
  const [prevCards, setPrevCards] = useState(cards);
  if (cards !== prevCards) {
    setPrevCards(cards);
    setColumns(groupByStatus(cards));
  }

  const [activeId, setActiveId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const dragStart = useRef<{ columns: Columns; status: Status; index: number } | null>(null);
  const lastDragEnd = useRef(0);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),            // small move = click, not drag
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }), // long-press to drag on phones
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function findContainer(id: UniqueIdentifier): Status | undefined {
    if (isStatus(id)) return id;
    return STATUSES.find((s) => columns[s].some((c) => c.id === id));
  }

  function onDragStart({ active }: DragStartEvent) {
    const status = findContainer(active.id);
    if (!status) return;
    dragStart.current = { columns, status, index: columns[status].findIndex((c) => c.id === active.id) };
    setActiveId(String(active.id));
  }

  // Moving across columns: update the local board while dragging
  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const from = findContainer(active.id);
    const to = findContainer(over.id);
    if (!from || !to || from === to) return;

    setColumns((prev) => {
      const card = prev[from].find((c) => c.id === active.id);
      if (!card) return prev;
      const overIndex = prev[to].findIndex((c) => c.id === over.id);
      const insertAt = overIndex >= 0 ? overIndex : prev[to].length;
      const target = [...prev[to]];
      target.splice(insertAt, 0, { ...card, status: to });
      return { ...prev, [from]: prev[from].filter((c) => c.id !== active.id), [to]: target };
    });
  }

  async function onDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    lastDragEnd.current = Date.now();
    const start = dragStart.current;
    dragStart.current = null;
    if (!start) return;
    if (!over) {
      setColumns(start.columns);
      return;
    }

    const status = findContainer(active.id);
    if (!status) return;

    // Reordering inside the final column
    let next = columns;
    const items = columns[status];
    const oldIndex = items.findIndex((c) => c.id === active.id);
    const overIndex = items.findIndex((c) => c.id === over.id);
    if (overIndex >= 0 && overIndex !== oldIndex) {
      next = { ...columns, [status]: arrayMove(items, oldIndex, overIndex) };
      setColumns(next);
    }

    const index = next[status].findIndex((c) => c.id === active.id);
    if (status === start.status && index === start.index) return; // dropped where it started

    try {
      const res = await fetch(`/api/applications/${active.id}/move`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, order: index }),
      });
      if (!res.ok) throw new Error();
      if (status !== start.status) toast.success(`Moved to ${STATUS_LABELS[status]}`);
      router.refresh(); // updates the stats row
    } catch {
      setColumns(start.columns); // undo the optimistic move
      toast.error("Couldn't move the application. Please try again.");
    }
  }

  function onDragCancel() {
    if (dragStart.current) setColumns(dragStart.current.columns);
    dragStart.current = null;
    setActiveId(null);
    lastDragEnd.current = Date.now();
  }

  function openCard(id: string) {
    if (Date.now() - lastDragEnd.current < 250) return; // ignore the click that ends a drag
    setOpenId(id);
  }

  const activeCard = activeId ? STATUSES.flatMap((s) => columns[s]).find((c) => c.id === activeId) : null;
  const columnCounts = Object.fromEntries(STATUSES.map((s) => [s, columns[s].length])) as Record<Status, number>;

  return (
    <>
      <DndContext
        id="applytrack-board" // stable ID prevents hydration warnings
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STATUSES.map((status) => (
            <Column key={status} status={status} cards={columns[status]} onOpen={openCard} />
          ))}
        </div>

        <DragOverlay>{activeCard ? <CardView card={activeCard} overlay /> : null}</DragOverlay>
      </DndContext>

      <ApplicationSheet
        id={openId}
        columnCounts={columnCounts}
        onClose={() => setOpenId(null)}
        onChanged={() => router.refresh()}
      />
    </>
  );
}

function Column({ status, cards, onOpen }: { status: Status; cards: ApplicationCard[]; onOpen: (id: string) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <section className="flex min-w-[240px] flex-1 flex-col rounded-xl bg-muted/60 p-2">
      <header className="flex items-center gap-2 px-2 py-2">
        <span className={cn("size-2 rounded-full", STATUS_DOT[status])} />
        <h2 className="text-sm font-medium">{STATUS_LABELS[status]}</h2>
        <span className="ml-auto rounded-full bg-background px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
          {cards.length}
        </span>
      </header>

      <SortableContext id={status} items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div
          ref={setNodeRef}
          className={cn("flex min-h-28 flex-1 flex-col gap-2 rounded-lg transition-colors", isOver && "bg-muted")}
        >
          {cards.length === 0 ? (
            <div className="flex h-28 items-center justify-center rounded-lg border border-dashed px-3 text-center text-xs text-muted-foreground">
              {STATUS_EMPTY_TEXT[status]}
            </div>
          ) : (
            cards.map((card) => <SortableCard key={card.id} card={card} onOpen={onOpen} />)
          )}
        </div>
      </SortableContext>
    </section>
  );
}