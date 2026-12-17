"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/require-user";
import { createClient } from "@/lib/supabase/server";
import { readUuidField } from "@/lib/validation/cards";

export type MemberActionState = { message: string; success?: boolean };

export async function inviteMember(_previous: MemberActionState, form: FormData): Promise<MemberActionState> {
  await requireUser();
  const boardId = readUuidField(form, "boardId");
  const rawEmail = form.get("email");
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!boardId || email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { message: "Enter a valid teammate email address." };
  let message: string;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("invite_board_member", { target_board: boardId, member_email: email });
    if (error) return { message: error.code === "42501" ? "Only the board owner can invite teammates." : "Unable to add this teammate. Please try again." };
    if (data === "registration_required") return { message: "Ask this teammate to create an account first, then invite their registered email." };
    if (data !== "added" && data !== "already_member") return { message: "Unable to confirm the invitation. Refresh and try again." };
    message = data === "added" ? "Teammate added. They can refresh their dashboard to open this board." : "This user is already a board member.";
  } catch {
    return { message: "Unable to reach your workspace. Please try again." };
  }
  revalidatePath(`/boards/${boardId}`);
  revalidatePath("/dashboard");
  return { message, success: true };
}

export async function removeMember(_previous: MemberActionState, form: FormData): Promise<MemberActionState> {
  await requireUser();
  const boardId = readUuidField(form, "boardId");
  const userId = readUuidField(form, "userId");
  if (!boardId || !userId || form.get("confirmRemove") !== "yes") return { message: "Confirm that you want to remove this teammate." };
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("remove_board_member", { target_board: boardId, target_user: userId });
    if (error) return { message: "Unable to remove this teammate. You must own the board, and the owner cannot be removed." };
  } catch {
    return { message: "Unable to reach your workspace. Please try again." };
  }
  revalidatePath(`/boards/${boardId}`);
  revalidatePath("/dashboard");
  return { message: "Teammate removed. Their tasks were reassigned to the board owner.", success: true };
}
