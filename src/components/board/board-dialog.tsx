"use client";

import { useActionState, useEffect, useRef } from "react";
import { createBoard, deleteBoard, renameBoard } from "@/actions/boards";
import type { Board } from "@/types/database";
import type { BoardActionState } from "@/lib/validation/boards";

type Props = { mode: "create"; board?: never } | { mode: "rename" | "delete"; board: Board };

export function BoardDialog({ mode, board }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const action = mode === "create" ? createBoard : mode === "rename" ? renameBoard : deleteBoard;
  const [state, submit, pending] = useActionState<BoardActionState, FormData>(action, { message: "" });
  const title = mode === "create" ? "Create board" : mode === "rename" ? "Rename board" : "Delete board";
  const labelId = `${mode}-board-${board?.id ?? "new"}`;

  useEffect(() => {
    if (state.success) dialog.current?.close();
  }, [state]);

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()}
        className={mode === "create" ? "primary-button" : "rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"}>
        {title}
      </button>
      <dialog ref={dialog} aria-labelledby={labelId} onCancel={(event) => { if (pending) event.preventDefault(); }}
        className="m-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/40">
        <h2 id={labelId} className="text-2xl font-bold">{title}</h2>
        <form action={submit} className="mt-6 space-y-5">
          {board && <input type="hidden" name="boardId" value={board.id} />}
          {state.message && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.message}</p>}
          {mode === "delete" ? (
            <>
              <p className="leading-7 text-slate-600">Delete <strong>{board.name}</strong> and all its columns and tasks? This cannot be undone.</p>
              <label className="flex items-start gap-3 text-sm leading-6">
                <input type="checkbox" name="confirmDelete" value="yes" required className="mt-1 size-4" />
                I understand and want to delete this board.
              </label>
            </>
          ) : (
            <div>
              <label htmlFor={`${labelId}-name`} className="form-label">Board name</label>
              <input id={`${labelId}-name`} name="name" className="form-input" required maxLength={100} defaultValue={board?.name ?? ""} />
              {mode === "create" && <p className="mt-3 text-sm leading-6 text-slate-600">Starts with To Do, In Progress, and Done.</p>}
            </div>
          )}
          <div className="flex justify-end gap-3">
            <button type="button" disabled={pending} onClick={() => dialog.current?.close()} className="rounded-lg border border-slate-300 px-4 py-3 font-semibold disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={pending} className="primary-button">{pending ? "Saving…" : title}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
