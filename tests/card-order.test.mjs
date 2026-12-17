import assert from "node:assert/strict";
import test from "node:test";
import { applyCardMove, columnCards, describeDrop, describeMove } from "../src/lib/card-order.ts";

function card(id, column, position) {
  return { id, column_id: column, position, title: id, description: "Keep description", assignee_id: "member", due_date: "2026-12-17" };
}
const ids = (cards, column) => columnCards(cards, column).map((item) => item.id);

test("reorders within one column in both directions without mutating the input", () => {
  const original = [card("a", "todo", 0), card("b", "todo", 1), card("c", "todo", 2)];
  const copy = structuredClone(original);
  const move = describeMove(original, "a", "todo", 2);
  const moved = applyCardMove(original, move);
  assert.deepEqual(ids(moved, "todo"), ["b", "c", "a"]);
  assert.deepEqual(columnCards(moved, "todo").map((item) => item.position), [0, 1, 2]);
  assert.deepEqual(ids(applyCardMove(moved, describeMove(moved, "a", "todo", 0)), "todo"), ["a", "b", "c"]);
  assert.deepEqual(original, copy);
});

test("cross-column insertion normalizes both lists and preserves metadata", () => {
  const cards = [card("a", "todo", 0), card("b", "todo", 1), card("d", "doing", 0), card("e", "doing", 1)];
  const move = describeMove(cards, "a", "doing", 1);
  assert.deepEqual(move.expectedSource, ["a", "b"]);
  assert.deepEqual(move.expectedDestination, ["d", "e"]);
  const moved = applyCardMove(cards, move);
  assert.deepEqual(ids(moved, "todo"), ["b"]);
  assert.deepEqual(ids(moved, "doing"), ["d", "a", "e"]);
  assert.deepEqual(moved.find((item) => item.id === "a"), { ...cards[0], column_id: "doing", position: 1 });
});

test("supports an empty destination and emptying a source column", () => {
  const cards = [card("a", "todo", 0)];
  const moved = applyCardMove(cards, describeMove(cards, "a", "done", 0));
  assert.deepEqual(ids(moved, "todo"), []);
  assert.deepEqual(ids(moved, "done"), ["a"]);
  assert.equal(moved.length, 1);
});

test("optimistic move can replay on refreshed server data without moving twice", () => {
  const cards = [card("a", "todo", 0), card("b", "todo", 1), card("c", "doing", 0)];
  const move = describeMove(cards, "b", "doing", 0);
  const saved = applyCardMove(cards, move);
  assert.deepEqual(applyCardMove(saved, move), saved);
});

test("rejects missing cards, invalid indices and no-op requests", () => {
  const cards = [card("a", "todo", 0), card("b", "todo", 1)];
  assert.equal(describeMove(cards, "missing", "todo", 0), null);
  for (const index of [-1, 2, NaN, 0.5]) assert.equal(describeMove(cards, "a", "todo", index), null);
  assert.equal(describeMove(cards, "a", "todo", 0), null);
  assert.equal(describeMove(cards, "a", "done", 1), null);
});

test("dropping onto an occupied column resolves the hovered card without changing the source snapshot", () => {
  const cards = [card("a", "todo", 0), card("b", "doing", 0), card("c", "doing", 1)];
  const before = structuredClone(cards);
  const move = describeDrop(cards, "a", { type: "card", id: "c" });
  assert.equal(move.targetColumnId, "doing");
  assert.equal(move.targetIndex, 1);
  assert.deepEqual(ids(applyCardMove(cards, move), "doing"), ["b", "a", "c"]);
  assert.deepEqual(cards, before);
});

test("drop targets support both reorder directions, column append and self/no-target rejection", () => {
  const cards = [card("a", "todo", 0), card("b", "todo", 1), card("c", "todo", 2)];
  assert.deepEqual(ids(applyCardMove(cards, describeDrop(cards, "a", { type: "card", id: "c" })), "todo"), ["b", "c", "a"]);
  assert.deepEqual(ids(applyCardMove(cards, describeDrop(cards, "c", { type: "card", id: "a" })), "todo"), ["c", "a", "b"]);
  assert.equal(describeDrop(cards, "a", { type: "column", id: "done" }).targetIndex, 0);
  assert.equal(describeDrop(cards, "a", { type: "card", id: "a" }), null);
  assert.equal(describeDrop(cards, "a", { type: "card", id: "missing" }), null);
});
