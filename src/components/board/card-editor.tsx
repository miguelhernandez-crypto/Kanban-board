"use client";

import { useActionState, useRef, useState } from "react";
import { createCard, deleteCard, updateCard } from "@/actions/cards";
import type { Card, User } from "@/types/database";
import type { CardActionState } from "@/lib/validation/cards";
import { CardMoveForm, type CardMovement } from "./card-move-form";

type Props = {
  boardId: string;
  columnId: string;
  currentUserId: string;
  members: User[];
  card?: Card;
  movement?: CardMovement;
};

export function CardEditor({ boardId, columnId, currentUserId, members, card, movement }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const editForm = useRef<HTMLFormElement>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [openVersion, setOpenVersion] = useState(0);
  const [state, save, saving] = useActionState<CardActionState, FormData>(async (previous, form) => {
    const result = await (card ? updateCard : createCard)(previous, form);
    if (result.success) dialog.current?.close();
    return result;
  }, { message: "" });
  const [deleteState, remove, deleting] = useActionState<CardActionState, FormData>(async (previous, form) => {
    const result = await deleteCard(previous, form);
    if (result.success) dialog.current?.close();
    return result;
  }, { message: "" });
  const busy = saving || deleting;
  const prefix = `task-${card?.id ?? columnId}`;

  return (
    <>
      <button type="button" onClick={() => { setConfirmDelete(false); setOpenVersion((version) => version + 1); editForm.current?.reset(); dialog.current?.showModal(); }}
        className={card ? "w-full break-words text-left font-semibold text-slate-900 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600" : "mt-4 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600"}>
        {card ? card.title : "Add task"}
      </button>
      <dialog ref={dialog} aria-labelledby={`${prefix}-heading`} onCancel={(event) => { if (busy) event.preventDefault(); }}
        className="m-auto max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/40">
        <div className="flex items-center justify-between gap-4">
          <h2 id={`${prefix}-heading`} className="text-2xl font-bold">{card ? "Task details" : "Create task"}</h2>
          <button type="button" onClick={() => dialog.current?.close()} disabled={busy} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-50">Close</button>
        </div>
        {card && movement && <CardMoveForm key={openVersion} card={card} movement={movement} close={() => dialog.current?.close()} />}
        <form ref={editForm} action={save} className="mt-6 space-y-5">
          <input type="hidden" name="boardId" value={boardId} />
          <input type="hidden" name="columnId" value={columnId} />
          {card && <input type="hidden" name="cardId" value={card.id} />}
          {state.message && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.message}</p>}
          <div>
            <label htmlFor={`${prefix}-title`} className="form-label">Title</label>
            <input id={`${prefix}-title`} name="title" required maxLength={200} defaultValue={card?.title ?? ""} className="form-input" />
          </div>
          <div>
            <label htmlFor={`${prefix}-description`} className="form-label">Description</label>
            <textarea id={`${prefix}-description`} name="description" required maxLength={5000} rows={4} defaultValue={card?.description ?? ""} className="form-input resize-y" />
          </div>
          <div>
            <label htmlFor={`${prefix}-assignee`} className="form-label">Assignee</label>
            <select id={`${prefix}-assignee`} name="assigneeId" required defaultValue={card?.assignee_id ?? currentUserId} className="form-input">
              {members.map((member) => <option key={member.id} value={member.id}>{member.name} ({member.email})</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${prefix}-due`} className="form-label">Due date</label>
            <input id={`${prefix}-due`} name="dueDate" type="date" required defaultValue={card?.due_date ?? ""} className="form-input" />
          </div>
          <button type="submit" disabled={busy} className="primary-button w-full">{saving ? "Saving…" : card ? "Save changes" : "Create task"}</button>
        </form>
        {card && (
          <div className="mt-6 border-t border-slate-200 pt-5">
            {confirmDelete ? (
              <form action={remove} className="space-y-4">
                <input type="hidden" name="boardId" value={boardId} />
                <input type="hidden" name="cardId" value={card.id} />
                <label className="flex gap-3 text-sm leading-6"><input type="checkbox" name="confirmDelete" value="yes" required className="mt-1 size-4" />Delete this task permanently. This cannot be undone.</label>
                {deleteState.message && <p role="alert" className="text-sm text-red-700">{deleteState.message}</p>}
                <div className="flex gap-3">
                  <button type="submit" disabled={busy} className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white disabled:opacity-50">{deleting ? "Deleting…" : "Delete task"}</button>
                  <button type="button" disabled={busy} onClick={() => setConfirmDelete(false)} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold">Cancel</button>
                </div>
              </form>
            ) : <button type="button" disabled={busy} onClick={() => setConfirmDelete(true)} className="text-sm font-semibold text-red-700 underline underline-offset-4">Delete task</button>}
          </div>
        )}
      </dialog>
    </>
  );
}
