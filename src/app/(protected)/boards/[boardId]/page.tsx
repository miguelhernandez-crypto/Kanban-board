import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/require-user";
import { createClient } from "@/lib/supabase/server";
import { BoardDialog } from "@/components/board/board-dialog";
import { BoardCanvas } from "@/components/board/board-canvas";
import { MemberDialog } from "@/components/board/member-dialog";

export default async function BoardPage({ params }: { params: Promise<{ boardId: string }> }) {
  const user = await requireUser();
  const { boardId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(boardId)) notFound();
  const supabase = await createClient();
  const { data: board, error } = await supabase.from("boards").select("id, name, owner_id").eq("id", boardId).maybeSingle();
  if (error) throw new Error("Unable to load this board. Please try again.");
  if (!board) notFound();
  const [{ data: columns, error: columnsError }, { data: memberships, error: membershipError }] = await Promise.all([
    supabase.from("columns").select("id, title, position").eq("board_id", board.id).order("position"),
    supabase.from("board_members").select("user_id").eq("board_id", board.id),
  ]);
  const columnIds = columns?.map((column) => column.id) ?? [];
  const memberIds = memberships?.map((member) => member.user_id) ?? [];
  const [cardsResult, membersResult] = await Promise.all([
    columnIds.length ? supabase.from("cards").select("*").in("column_id", columnIds).order("position").order("id") : Promise.resolve({ data: [], error: null }),
    memberIds.length ? supabase.from("users").select("id, name, email").in("id", memberIds).order("name") : Promise.resolve({ data: [], error: null }),
  ]);
  const cards = cardsResult.data ?? [];
  const members = membersResult.data ?? [];
  const loadError = columnsError || membershipError || cardsResult.error || membersResult.error;
  return (
    <>
      <Link href="/dashboard" className="text-sm font-semibold text-indigo-700 underline underline-offset-4">All boards</Link>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-5">
        <h1 className="break-words text-3xl font-bold">{board.name}</h1>
        <div className="flex flex-wrap gap-3">
          {!loadError && <MemberDialog boardId={board.id} ownerId={board.owner_id} isOwner={board.owner_id === user.id} members={members} />}
          {board.owner_id === user.id && <><BoardDialog mode="rename" board={board} /><BoardDialog mode="delete" board={board} /></>}
        </div>
      </div>
      {loadError ? <p role="alert" className="mt-8 text-red-700">Unable to load the board contents. Refresh to try again.</p> : (
        <BoardCanvas boardId={board.id} currentUserId={user.id} isOwner={board.owner_id === user.id} columns={columns ?? []} cards={cards} members={members} />
      )}
    </>
  );
}
