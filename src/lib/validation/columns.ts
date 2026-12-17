export function readColumnTitle(form: FormData): string | null {
  const value = form.get("title");
  if (typeof value !== "string") return null;
  const title = value.trim();
  return title.length >= 1 && title.length <= 100 ? title : null;
}

export type ColumnActionState = { message: string; success?: boolean };
