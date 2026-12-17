"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/require-user";
import { createClient } from "@/lib/supabase/server";
import type { CardMove } from "@/lib/card-order";

export async function moveCard(boardId: string, move: CardMove) {
  await requireUser();
  const uuid = (value: unknown) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  if (!move || !uuid(boardId) || !uuid(move.cardId) || !uuid(move.sourceColumnId) || !uuid(move.targetColumnId)
    || !Number.isInteger(move.targetIndex) || move.targetIndex < 0
    || !Array.isArray(move.expectedSource) || !move.expectedSource.every(uuid)
    || !Array.isArray(move.expectedDestination) || !move.expectedDestination.every(uuid)) {
    return { success: false, message: "Invalid move. Refresh the board and try again." };
  }
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("move_card", {
      target_board: boardId, target_card: move.cardId,
      source_column: move.sourceColumnId, target_column: move.targetColumnId,
      target_index: move.targetIndex,
      expected_source: move.expectedSource, expected_destination: move.expectedDestination,
    });
    if (error) return {
      success: false,
      message: error.code === "40001" ? "The board changed. Reloading saved positions; please try again."
        : "Unable to save the move. Reloading the board; please try again.",
    };
  } catch {
    return { success: false, message: "Connection interrupted. Reloading saved positions; please try again." };
  }
  revalidatePath(`/boards/${boardId}`);
  return { success: true, message: "Task position saved." };
}
