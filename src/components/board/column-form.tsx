"use client";

import { useActionState, useRef, useState } from "react";
import { addColumn, renameColumn } from "@/actions/columns";
import type { ColumnActionState } from "@/lib/validation/columns";

type Props = { boardId: string; column?: { id: string; title: string } };

export function ColumnForm({ boardId, column }: Props) {
  const [editing, setEditing] = useState(!column);
  const form = useRef<HTMLFormElement>(null);
  const [state, submit, pending] = useActionState<ColumnActionState, FormData>(async (previous, data) => {
    const result = await (column ? renameColumn : addColumn)(previous, data);
    if (result.success) {
      if (column) setEditing(false);
      else form.current?.reset();
    }
    return result;
  }, { message: "" });
  const inputId = `column-title-${column?.id ?? boardId}`;

  if (!editing) {
    return <button type="button" onClick={() => setEditing(true)} aria-label={`Rename ${column?.title} column`} className="mt-2 text-sm font-semibold text-indigo-700 underline underline-offset-4">Rename</button>;
  }
  return (
    <form ref={form} action={submit} className="mt-3 space-y-3">
      <input type="hidden" name="boardId" value={boardId} />
      {column && <input type="hidden" name="columnId" value={column.id} />}
      <label htmlFor={inputId} className="form-label">{column ? "New column name" : "Column name"}</label>
      <input id={inputId} name="title" required maxLength={100} defaultValue={column?.title ?? ""} className="form-input" />
      {state.message && <p role="alert" className="text-sm text-red-700">{state.message}</p>}
      {!column && state.success && !pending && <p role="status" className="text-sm text-slate-600">Column added.</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className="primary-button">{pending ? "Saving…" : column ? "Save" : "Add column"}</button>
        {column && <button type="button" disabled={pending} onClick={() => setEditing(false)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-50">Cancel</button>}
      </div>
    </form>
  );
}
