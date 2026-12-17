"use client";

import { useActionState, useRef, useState } from "react";
import { inviteMember, removeMember, type MemberActionState } from "@/actions/members";
import type { User } from "@/types/database";

function RemoveMember({ boardId, member }: { boardId: string; member: User }) {
  const [confirming, setConfirming] = useState(false);
  const [state, submit, pending] = useActionState<MemberActionState, FormData>(removeMember, { message: "" });
  if (!confirming) return <button type="button" onClick={() => setConfirming(true)} className="mt-2 text-sm font-semibold text-red-700 underline underline-offset-4">Remove {member.name}</button>;
  return (
    <form action={submit} className="mt-3 space-y-3">
      <input type="hidden" name="boardId" value={boardId} />
      <input type="hidden" name="userId" value={member.id} />
      <label className="flex gap-3 text-sm leading-6"><input type="checkbox" name="confirmRemove" value="yes" required className="mt-1 size-4" />Remove access and reassign this teammate&apos;s tasks on this board to the owner.</label>
      {state.message && <p role="alert" className="text-sm text-red-700">{state.message}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={pending} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Removing…" : "Confirm removal"}</button>
        <button type="button" disabled={pending} onClick={() => setConfirming(false)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold">Cancel</button>
      </div>
    </form>
  );
}

export function MemberDialog({ boardId, ownerId, isOwner, members }: { boardId: string; ownerId: string; isOwner: boolean; members: User[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, submit, pending] = useActionState<MemberActionState, FormData>(inviteMember, { message: "" });
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-100">Teammates</button>
      <dialog ref={dialog} aria-labelledby="teammates-heading" className="m-auto max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/40">
        <div className="flex items-center justify-between gap-4"><h2 id="teammates-heading" className="text-2xl font-bold">Teammates</h2><button type="button" onClick={() => dialog.current?.close()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold">Close</button></div>
        {isOwner ? (
          <form action={submit} className="mt-6 space-y-4">
            <input type="hidden" name="boardId" value={boardId} />
            <label htmlFor="teammate-email" className="form-label">Teammate&apos;s registered email</label>
            <input id="teammate-email" name="email" type="email" autoComplete="off" required maxLength={320} className="form-input" />
            <p className="text-sm leading-6 text-slate-600">Your teammate must have an account first. Inviting grants access immediately; no email is sent.</p>
            {state.message && <p role={state.success ? "status" : "alert"} className={`rounded-lg p-3 text-sm ${state.success ? "bg-slate-50 text-slate-700" : "bg-red-50 text-red-800"}`}>{state.message}</p>}
            <button type="submit" disabled={pending} className="primary-button">{pending ? "Adding…" : "Invite teammate"}</button>
          </form>
        ) : <p className="mt-5 text-sm leading-6 text-slate-600">Only the board owner can invite or remove teammates.</p>}
        <ul className="mt-6 divide-y divide-slate-200">
          {members.map((member) => <li key={member.id} className="py-4"><p className="break-words font-semibold">{member.name} <span className="font-normal text-slate-500">({member.id === ownerId ? "Owner" : "Teammate"})</span></p><p className="mt-1 break-words text-sm text-slate-600">{member.email}</p>{isOwner && member.id !== ownerId && <RemoveMember boardId={boardId} member={member} />}</li>)}
        </ul>
      </dialog>
    </>
  );
}
