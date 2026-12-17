import Link from "next/link";
import { requireUser } from "@/lib/supabase/require-user";
import { createClient } from "@/lib/supabase/server";
import { BoardDialog } from "@/components/board/board-dialog";

export default async function DashboardPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const [{ data: profile }, { data: boards, error }] = await Promise.all([
    supabase.from("users").select("name").eq("id", user.id).single(),
    supabase.from("boards").select("id, name, owner_id").order("name").order("id"),
  ]);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-700">Your workspace</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">Welcome{profile ? `, ${profile.name}` : ""}.</h1>
          <p className="mt-3 text-slate-600">Your boards and the boards shared with you.</p>
        </div>
        <BoardDialog mode="create" />
      </div>
      {error ? (
        <p role="alert" className="mt-8 rounded-xl bg-red-50 p-5 text-red-800">Unable to load your boards. Refresh to try again.</p>
      ) : boards?.length ? (
        <section aria-label="Your boards" className="mt-8 grid gap-5 sm:grid-cols-2">
          {boards.map((board) => (
            <article key={board.id} className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="text-sm font-medium text-slate-500">{board.owner_id === user.id ? "Owner" : "Teammate"}</p>
              <h2 className="mt-2 break-words text-xl font-bold"><Link href={`/boards/${board.id}`} className="text-indigo-700 underline-offset-4 hover:underline">{board.name}</Link></h2>
              {board.owner_id === user.id && <div className="mt-6 flex flex-wrap gap-3"><BoardDialog mode="rename" board={board} /><BoardDialog mode="delete" board={board} /></div>}
            </article>
          ))}
        </section>
      ) : (
        <section className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-8">
          <h2 className="text-xl font-semibold">Create your first board</h2>
          <p className="mt-3 leading-7 text-slate-600">Give your project a name. We&apos;ll add To Do, In Progress, and Done for you.</p>
        </section>
      )}
    </>
  );
}
