import assert from "node:assert/strict";
import test from "node:test";
import { validateCardFields, readUuidField } from "../src/lib/validation/cards.ts";

function task(overrides = {}) {
  const form = new FormData();
  for (const [field, value] of Object.entries({
    title: " Task ", description: " Description ",
    assigneeId: "00000000-0000-4000-8000-000000000801", dueDate: "2026-12-17", ...overrides,
  })) form.set(field, value);
  return form;
}

test("all fields are required even if browser validation is bypassed", () => {
  for (const field of ["title", "description", "assigneeId", "dueDate"]) {
    assert.equal(validateCardFields(task({ [field]: "" })).success, false);
  }
});
test("trims plain text while preserving date-only values", () => {
  const result = validateCardFields(task());
  assert.equal(result.success, true);
  assert.equal(result.data.title, "Task");
  assert.equal(result.data.description, "Description");
  assert.equal(result.data.dueDate, "2026-12-17");
});
test("rejects impossible dates, timestamps and invalid leap days; allows past dates", () => {
  for (const dueDate of ["2026-02-30", "2026-02-29", "2026-13-01", "0000-01-01", "2026-12-17T00:00:00Z"]) {
    assert.equal(validateCardFields(task({ dueDate })).success, false, dueDate);
  }
  assert.equal(validateCardFields(task({ dueDate: "2024-02-29" })).success, true);
});
test("enforces text limits and rejects files or malformed assignees", () => {
  assert.equal(validateCardFields(task({ title: "x".repeat(201) })).success, false);
  assert.equal(validateCardFields(task({ description: "x".repeat(5001) })).success, false);
  assert.equal(validateCardFields(task({ title: "x".repeat(200), description: "x".repeat(5000) })).success, true);
  assert.equal(validateCardFields(task({ assigneeId: "not-a-member-id" })).success, false);
  const form = task();
  form.set("description", new Blob(["description"]), "upload.txt");
  assert.equal(validateCardFields(form).success, false);
  form.set("boardId", "../../dashboard");
  assert.equal(readUuidField(form, "boardId"), null);
});
