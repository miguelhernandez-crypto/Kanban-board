"use client";

import { useState } from "react";
import type { Card, Column } from "@/types/database";
import { columnCards } from "@/lib/card-order";

export type CardMovement = {
  cards: Card[];
  columns: Pick<Column, "id" | "title">[];
  pending: boolean;
  onMove: (cardId: string, columnId: string, index: number) => void;
};

export function CardMoveForm({ card, movement, close }: { card: Card; movement: CardMovement; close: () => void }) {
  const [destination, setDestination] = useState(card.column_id);
  const [index, setIndex] = useState(card.position);
  const available = columnCards(movement.cards, destination).filter((item) => item.id !== card.id).length;
  return (
    <form className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4" onSubmit={(event) => {
      event.preventDefault();
      movement.onMove(card.id, destination, index);
      close();
    }}>
      <h3 className="font-semibold">Move task</h3>
      <label htmlFor={`move-column-${card.id}`} className="form-label">Column</label>
      <select id={`move-column-${card.id}`} className="form-input" value={destination} disabled={movement.pending} onChange={(event) => {
        const column = event.target.value;
        setDestination(column);
        setIndex(columnCards(movement.cards, column).filter((item) => item.id !== card.id).length);
      }}>
        {movement.columns.map((column) => <option key={column.id} value={column.id}>{column.title}</option>)}
      </select>
      <label htmlFor={`move-position-${card.id}`} className="form-label">Position</label>
      <select id={`move-position-${card.id}`} className="form-input" value={index} disabled={movement.pending} onChange={(event) => setIndex(Number(event.target.value))}>
        {Array.from({ length: available + 1 }, (_, position) => <option key={position} value={position}>{position + 1}{position === 0 ? " (top)" : position === available ? " (bottom)" : ""}</option>)}
      </select>
      <button type="submit" disabled={movement.pending} className="primary-button">Move task</button>
    </form>
  );
}
