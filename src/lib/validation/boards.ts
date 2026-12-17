export function readBoardName(form: FormData): string | null {
  const value = form.get("name");
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name.length >= 1 && name.length <= 100 ? name : null;
}

export function readBoardId(form: FormData): string | null {
  const value = form.get("boardId");
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
    ? value : null;
}

export type BoardActionState = { message: string; success?: boolean };
