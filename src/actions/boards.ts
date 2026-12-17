"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/require-user";
import { createClient } from "@/lib/supabase/server";
import { readBoardId, readBoardName, type BoardActionState } from "@/lib/validation/boards";

export async function createBoard(_previous: BoardActionState, form: FormData): Promise<BoardActionState> {
  await requireUser();
  const name = readBoardName(form);
  if (!name) return { message: "Enter a board name between 1 and 100 characters." };
  let boardId: string;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("create_board", { board_name: name });
    if (error || !data) return { message: "Unable to create the board. Please try again." };
    boardId = data;
  } catch {
    return { message: "Unable to reach your workspace. Please try again." };
  }
  revalidatePath("/dashboard");
  redirect(`/boards/${boardId}`);
}

export async function renameBoard(_previous: BoardActionState, form: FormData): Promise<BoardActionState> {
  await requireUser();
  const name = readBoardName(form);
  const boardId = readBoardId(form);
  if (!name || !boardId) return { message: "Enter a valid board name between 1 and 100 characters." };
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("rename_board", { target_board: boardId, board_name: name });
    if (error) return { message: "Unable to rename this board. You must be its owner." };
  } catch {
    return { message: "Unable to reach your workspace. Please try again." };
  }
  revalidatePath("/dashboard");
  revalidatePath(`/boards/${boardId}`);
  return { message: "", success: true };
}

export async function deleteBoard(_previous: BoardActionState, form: FormData): Promise<BoardActionState> {
  await requireUser();
  const boardId = readBoardId(form);
  if (!boardId || form.get("confirmDelete") !== "yes") return { message: "Confirm that you want to delete this board." };
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("delete_board", { target_board: boardId });
    if (error) return { message: "Unable to delete this board. You must be its owner." };
  } catch {
    return { message: "Unable to reach your workspace. Please try again." };
  }
  revalidatePath("/dashboard");
  revalidatePath(`/boards/${boardId}`);
  redirect("/dashboard");
}
