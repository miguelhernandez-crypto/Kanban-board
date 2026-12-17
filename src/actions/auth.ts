"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validateAuthInput, type AuthState } from "@/lib/validation/auth";

export async function login(_previous: AuthState, form: FormData): Promise<AuthState> {
  const input = validateAuthInput(form, "login");
  if (!input.success) return input.state;
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: input.data.email,
      password: input.data.password,
    });
    if (error) {
      return {
        message: error.code === "invalid_credentials"
          ? "Email or password is incorrect."
          : "Unable to log in right now. Please try again shortly.",
        values: { name: "", email: input.data.email },
      };
    }
  } catch {
    return { message: "Unable to reach the sign-in service. Please try again." };
  }
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function register(_previous: AuthState, form: FormData): Promise<AuthState> {
  const input = validateAuthInput(form, "register");
  if (!input.success) return input.state;
  const { name, email, password } = input.data;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email, password, options: { data: { name } },
    });
    if (error) {
      const duplicate = error.code === "user_already_exists" || error.code === "email_exists";
      return {
        message: duplicate
          ? "An account already uses that email. Try logging in."
          : "Unable to create your account. Please try again shortly.",
        values: { name, email },
      };
    }
    if (!data.session) {
      return { message: "Your account could not be signed in. Please try logging in.", values: { name, email } };
    }
  } catch {
    return { message: "Unable to reach the registration service. Please try again.", values: { name, email } };
  }
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function logout(): Promise<AuthState> {
  try {
    const supabase = await createClient();
    // Verify the caller; a missing session still needs local cookie cleanup.
    await supabase.auth.getUser();
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) return { message: "Unable to log out. Please try again." };
  } catch {
    return { message: "Unable to log out. Please try again." };
  }
  revalidatePath("/", "layout");
  redirect("/login");
}
