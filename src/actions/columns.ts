"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/require-user";
import { createClient } from "@/lib/supabase/server";
import { readBoardId } from "@/lib/validation/boards";
import { readColumnTitle, type ColumnActionState } from "@/lib/validation/columns";

export async function addColumn(_previous: ColumnActionState, form: FormData): Promise<ColumnActionState> {
  await requireUser();
  const boardId = readBoardId(form);
  const title = readColumnTitle(form);
  if (!boardId || !title) return { message: "Enter a column name between 1 and 100 characters." };
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("add_column", { target_board: boardId, column_title: title });
    if (error) return { message: error.code === "42501" ? "Only the board owner can add columns." : "Unable to add the column. Please try again." };
  } catch {
    return { message: "Unable to reach your workspace. Please try again." };
  }
  revalidatePath(`/boards/${boardId}`);
  return { message: "", success: true };
}

export async function renameColumn(_previous: ColumnActionState, form: FormData): Promise<ColumnActionState> {
  await requireUser();
  const boardId = readBoardId(form);
  const title = readColumnTitle(form);
  const columnId = form.get("columnId");
  if (!boardId || !title || typeof columnId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(columnId)) {
    return { message: "Enter a valid column name between 1 and 100 characters." };
  }
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("rename_column", { target_board: boardId, target_column: columnId, column_title: title });
    if (error) return { message: error.code === "42501" ? "Column unavailable or permission denied." : "Unable to rename the column. Please try again." };
  } catch {
    return { message: "Unable to reach your workspace. Please try again." };
  }
  revalidatePath(`/boards/${boardId}`);
  return { message: "", success: true };
}
