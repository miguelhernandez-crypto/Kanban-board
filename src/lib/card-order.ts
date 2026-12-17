import type { Card } from "../types/database";

export type CardMove = {
  cardId: string;
  sourceColumnId: string;
  targetColumnId: string;
  targetIndex: number;
  expectedSource: string[];
  expectedDestination: string[];
};

export function columnCards(cards: Card[], columnId: string) {
  return cards.filter((card) => card.column_id === columnId)
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}

/** Indices refer to the destination AFTER removing the moving card. */
export function describeMove(cards: Card[], cardId: string, columnId: string, index: number): CardMove | null {
  const card = cards.find((item) => item.id === cardId);
  if (!card || !Number.isInteger(index)) return null;
  const source = columnCards(cards, card.column_id);
  const destination = columnCards(cards, columnId);
  const available = destination.filter((item) => item.id !== cardId).length;
  if (index < 0 || index > available) return null;
  if (card.column_id === columnId && source.findIndex((item) => item.id === cardId) === index) return null;
  return {
    cardId, sourceColumnId: card.column_id, targetColumnId: columnId, targetIndex: index,
    expectedSource: source.map((item) => item.id),
    expectedDestination: destination.map((item) => item.id),
  };
}

/** Resolve the hovered target from React's saved snapshot, not library-mutated DOM indices. */
export function describeDrop(cards: Card[], cardId: string, target: { id: string; type: "card" | "column" }): CardMove | null {
  if (target.type === "column") {
    const index = columnCards(cards, target.id).filter((card) => card.id !== cardId).length;
    return describeMove(cards, cardId, target.id, index);
  }
  const hovered = cards.find((card) => card.id === target.id);
  if (!hovered || hovered.id === cardId) return null;
  const index = columnCards(cards, hovered.column_id).findIndex((card) => card.id === hovered.id);
  return describeMove(cards, cardId, hovered.column_id, index);
}

/** Optimistic display only; PostgreSQL remains the authoritative saved order. */
export function applyCardMove(cards: Card[], move: CardMove): Card[] {
  const card = cards.find((item) => item.id === move.cardId);
  if (!card) return cards;
  const source = columnCards(cards, move.sourceColumnId).filter((item) => item.id !== card.id);
  const destination = columnCards(cards, move.targetColumnId).filter((item) => item.id !== card.id);
  destination.splice(move.targetIndex, 0, card);
  const changes = new Map<string, { column_id: string; position: number }>();
  if (move.sourceColumnId !== move.targetColumnId) {
    source.forEach((item, position) => changes.set(item.id, { column_id: move.sourceColumnId, position }));
  }
  destination.forEach((item, position) => changes.set(item.id, { column_id: move.targetColumnId, position }));
  return cards.map((item) => changes.has(item.id) ? { ...item, ...changes.get(item.id) } : item);
}
