"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DragDropProvider, DragOverlay, useDroppable } from "@dnd-kit/react";
import { useSortable, isSortable } from "@dnd-kit/react/sortable";
import { moveCard } from "@/actions/card-movement";
import { applyCardMove, columnCards, describeDrop, describeMove } from "@/lib/card-order";
import { CardEditor } from "./card-editor";
import { ColumnForm } from "./column-form";
import type { CardMovement } from "./card-move-form";
import type { Card, Column, User } from "@/types/database";

type BoardColumn = Pick<Column, "id" | "title" | "position">;
type Props = { boardId: string; currentUserId: string; isOwner: boolean; columns: BoardColumn[]; cards: Card[]; members: User[] };

function DropColumn({ column, pending, children }: { column: BoardColumn; pending: boolean; children: ReactNode }) {
  const { ref, isDropTarget } = useDroppable({ id: column.id, type: "column", accept: "card", collisionPriority: -1, disabled: pending });
  return <section ref={ref} aria-labelledby={`column-${column.id}`} className={`min-h-64 w-72 shrink-0 rounded-2xl border p-4 ${isDropTarget ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-slate-100"}`}>{children}</section>;
}

function SortableTask({ card, index, boardId, userId, members, movement }: {
  card: Card; index: number; boardId: string; userId: string; members: User[]; movement: CardMovement;
}) {
  const { ref, handleRef, isDragging, isDropTarget } = useSortable({ id: card.id, index, group: card.column_id, type: "card", accept: "card", disabled: movement.pending });
  return (
    <article ref={ref} className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${isDragging ? "opacity-60" : isDropTarget ? "ring-2 ring-indigo-500" : ""}`}>
      <button ref={handleRef} type="button" disabled={movement.pending} aria-label={`Drag ${card.title}`} aria-describedby="drag-instructions" className="mb-2 touch-none cursor-grab rounded border border-slate-300 px-2 py-1 text-sm text-slate-600 active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-indigo-600">Drag</button>
      <CardEditor boardId={boardId} columnId={card.column_id} currentUserId={userId} members={members} card={card} movement={movement} />
      <p className="mt-3 break-words text-sm text-slate-600">{members.find((member) => member.id === card.assignee_id)?.name ?? "Board member"}</p>
      <p className="mt-2 text-sm text-slate-600">Due <time dateTime={card.due_date}>{card.due_date}</time></p>
    </article>
  );
}

export function BoardCanvas({ boardId, currentUserId, isOwner, columns, cards, members }: Props) {
  const router = useRouter();
  const [displayCards, showMove] = useOptimistic(cards, applyCardMove);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState({ message: "", error: false });
  const errorNotice = useRef<HTMLDivElement>(null);
  const saving = useRef(false);
  const snapshot = useRef(cards);

  useEffect(() => {
    if (feedback.error && !pending) {
      errorNotice.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [feedback, pending]);

  function performMove(cardId: string, target: string, index: number, base = cards) {
    if (pending || saving.current || !columns.some((column) => column.id === target)) return;
    const move = describeMove(base, cardId, target, index);
    if (!move) return;
    saving.current = true;
    setFeedback({ message: "", error: false });
    startTransition(async () => {
      showMove(move);
      try {
        const result = await moveCard(boardId, move);
        setFeedback({ message: result.message, error: !result.success });
        if (!result.success) router.refresh();
      } catch {
        setFeedback({ message: "Unable to confirm the move. Reloading saved positions; please try again.", error: true });
        router.refresh();
      } finally {
        saving.current = false;
      }
    });
  }
  const movement: CardMovement = { cards, columns, pending, onMove: performMove };

  return (
    <>
      <p id="drag-instructions" className="mt-5 text-sm leading-6 text-slate-600">Use a task&apos;s Drag handle to move it. With the handle focused, press Space, use arrow keys, then Space to drop or Escape to cancel. You can also choose Move task inside its editor.</p>
      <p role="status" className="mt-2 min-h-6 text-sm text-slate-600">{pending ? "Saving task position…" : feedback.error ? "" : feedback.message}</p>
      {feedback.error && (
        <div ref={errorNotice} role="alert" className="sticky top-2 z-10 mb-4 flex items-start justify-between gap-4 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900 shadow-sm">
          <div><p className="font-semibold">Task move needs attention</p><p className="mt-1 text-sm leading-6">{feedback.message}</p></div>
          <button type="button" aria-label="Dismiss task move error" onClick={() => setFeedback({ message: "", error: false })} className="shrink-0 rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold">Dismiss</button>
        </div>
      )}
      <fieldset disabled={pending} aria-label="Board task controls" className="min-w-0">
        <DragDropProvider onDragStart={() => { snapshot.current = cards; }}
          // React owns card placement. Prevent the sorting plugin from physically
          // reparenting articles before React's optimistic/server update.
          onDragOver={(event) => event.preventDefault()} onDragEnd={(event) => {
          if (event.canceled || pending) return;
          const { source, target } = event.operation;
          if (!target || !isSortable(source)) return;
          const move = describeDrop(snapshot.current, String(source.id), {
            id: String(target.id), type: target.type === "column" ? "column" : "card",
          });
          if (move) performMove(move.cardId, move.targetColumnId, move.targetIndex, snapshot.current);
        }}>
          <div role="region" aria-label="Kanban columns" tabIndex={0} className="mt-4 flex gap-5 overflow-x-auto pb-6 focus-visible:outline-2 focus-visible:outline-indigo-600">
            {columns.map((column) => (
              <DropColumn key={column.id} column={column} pending={pending}>
                <h2 id={`column-${column.id}`} className="break-words font-semibold">{column.title}</h2>
                {isOwner && <ColumnForm boardId={boardId} column={column} />}
                <div className="mt-4 space-y-3">
                  {columnCards(displayCards, column.id).map((card, index) => <SortableTask key={card.id} card={card} index={index} boardId={boardId} userId={currentUserId} members={members} movement={movement} />)}
                </div>
                <CardEditor boardId={boardId} columnId={column.id} currentUserId={currentUserId} members={members} />
              </DropColumn>
            ))}
            {isOwner && <section aria-label="Add column" className="w-72 shrink-0 self-start rounded-2xl border border-dashed border-slate-300 bg-white p-4"><h2 className="font-semibold">Add column</h2><ColumnForm boardId={boardId} /></section>}
          </div>
          {/* Preview only: never move a React-owned article into an overlay. */}
          <DragOverlay dropAnimation={null}>
            {(source) => {
              const card = cards.find((item) => item.id === source.id);
              return card ? <div aria-hidden="true" className="pointer-events-none rounded-xl border border-indigo-400 bg-white p-4 text-slate-900 shadow-xl"><p className="break-words font-semibold">{card.title}</p><p className="mt-2 text-sm text-slate-600">Due {card.due_date}</p></div> : null;
            }}
          </DragOverlay>
        </DragDropProvider>
      </fieldset>
    </>
  );
}
