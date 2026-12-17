"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/require-user";
import { createClient } from "@/lib/supabase/server";
import { readUuidField, validateCardFields, type CardActionState } from "@/lib/validation/cards";

function cardError(code?: string) {
  if (code === "42501") return "Task or board unavailable, or permission denied.";
  if (code === "P0001") return "Choose an assignee who belongs to this board.";
  return "Unable to save the task. Please try again.";
}

async function saveCard(form: FormData, mode: "create" | "update"): Promise<CardActionState> {
  await requireUser();
  const boardId = readUuidField(form, "boardId");
  const target = readUuidField(form, mode === "create" ? "columnId" : "cardId");
  if (!boardId || !target) return { message: "Task or column unavailable. Refresh and try again." };
  const input = validateCardFields(form);
  if (!input.success) return { message: input.message };
  try {
    const supabase = await createClient();
    const fields = {
      target_board: boardId,
      card_title: input.data.title,
      card_description: input.data.description,
      card_assignee: input.data.assigneeId,
      card_due_date: input.data.dueDate,
    };
    const { error } = mode === "create"
      ? await supabase.rpc("create_card", { ...fields, target_column: target })
      : await supabase.rpc("update_card", { ...fields, target_card: target });
    if (error) return { message: cardError(error.code) };
  } catch {
    return { message: "Unable to reach your workspace. Please try again." };
  }
  revalidatePath(`/boards/${boardId}`);
  return { message: "", success: true };
}

export async function createCard(_previous: CardActionState, form: FormData) {
  return saveCard(form, "create");
}

export async function updateCard(_previous: CardActionState, form: FormData) {
  return saveCard(form, "update");
}

export async function deleteCard(_previous: CardActionState, form: FormData): Promise<CardActionState> {
  await requireUser();
  const boardId = readUuidField(form, "boardId");
  const cardId = readUuidField(form, "cardId");
  if (!boardId || !cardId || form.get("confirmDelete") !== "yes") return { message: "Confirm that you want to delete this task." };
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("delete_card", { target_board: boardId, target_card: cardId });
    if (error) return { message: cardError(error.code) };
  } catch {
    return { message: "Unable to reach your workspace. Please try again." };
  }
  revalidatePath(`/boards/${boardId}`);
  return { message: "", success: true };
}
