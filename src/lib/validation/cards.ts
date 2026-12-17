export type CardActionState = { message: string; success?: boolean };

export function readUuidField(form: FormData, field: string): string | null {
  const value = form.get(field);
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : null;
}

export function validateCardFields(form: FormData) {
  const text = (field: string) => {
    const value = form.get(field);
    return typeof value === "string" ? value.trim() : "";
  };
  const title = text("title");
  const description = text("description");
  const assigneeId = readUuidField(form, "assigneeId");
  const dueDate = text("dueDate");
  if (title.length < 1 || title.length > 200) return { success: false as const, message: "Enter a title between 1 and 200 characters." };
  if (description.length < 1 || description.length > 5000) return { success: false as const, message: "Enter a description between 1 and 5,000 characters." };
  if (!assigneeId) return { success: false as const, message: "Choose a board member as the assignee." };
  const date = new Date(`${dueDate}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || dueDate.startsWith("0000") || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dueDate) {
    return { success: false as const, message: "Choose a valid due date." };
  }
  return { success: true as const, data: { title, description, assigneeId, dueDate } };
}
