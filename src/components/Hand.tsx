import type { DragEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { Card as CardType } from "@/lib/tressette/types";
import Card, { DeckStyleId } from "./Card";

interface HandProps {
  cards: CardType[];
  onCardClick?: (card: CardType) => void;
  allowedCards?: CardType[];
  disabled?: boolean;
  faceDown?: boolean;
  deckStyle?: DeckStyleId;
  enableReorder?: boolean;
  order?: string[];
  onReorder?: (order: string[]) => void;
}

export default function Hand({
  cards,
  onCardClick,
  allowedCards = [],
  disabled = false,
  faceDown = false,
  deckStyle = "baralho",
  enableReorder = false,
  order,
  onReorder,
}: HandProps) {
  const [internalOrder, setInternalOrder] = useState<string[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  useEffect(() => {
    if (order) return;
    setInternalOrder((prev) => {
      const keep = prev.filter((id) => cards.some((c) => c.id === id));
      const missing = cards.filter((c) => !keep.includes(c.id)).map((c) => c.id);
      const next = [...keep, ...missing];
      const unchanged = next.length === prev.length && next.every((id, idx) => id === prev[idx]);
      return unchanged ? prev : next;
    });
  }, [cards, order]);

  const activeOrder = order ?? internalOrder;

  const orderedCards = useMemo(() => {
    if (!activeOrder || activeOrder.length === 0) return cards;
    const index = new Map(activeOrder.map((id, idx) => [id, idx]));
    return [...cards].sort(
      (a, b) => (index.get(a.id) ?? cards.length) - (index.get(b.id) ?? cards.length),
    );
  }, [activeOrder, cards]);

  const updateOrder = (next: string[]) => {
    if (!order) {
      setInternalOrder(next);
    }
    onReorder?.(next);
  };

  const handleReorder = (sourceId: string, targetId: string) => {
    if (!enableReorder) return;
    const baseOrder = (activeOrder.length ? activeOrder : cards.map((c) => c.id)).filter((id) =>
      cards.some((c) => c.id === id),
    );
    const from = baseOrder.indexOf(sourceId);
    const to = baseOrder.indexOf(targetId);
    if (from === -1 || to === -1 || from === to) return;
    const next = [...baseOrder];
    next.splice(from, 1);
    next.splice(to, 0, sourceId);
    updateOrder(next);
  };

  const handleDragStart = (cardId: string) => {
    if (!enableReorder) return;
    setDraggingId(cardId);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>, overId: string) => {
    if (!enableReorder) return;
    event.preventDefault();
    if (!draggingId || draggingId === overId) return;
    handleReorder(draggingId, overId);
  };

  const handleDragEnd = () => setDraggingId(null);

  if (cards.length === 0) {
    return (
      <div className="flex items-center justify-center py-8 text-sm text-zinc-400">
        Sem cartas
      </div>
    );
  }

  return (
    <div className="flex flex-wrap justify-center gap-2 py-4">
      {orderedCards.map((card) => {
        const isAllowed = allowedCards.length === 0 || allowedCards.some((c) => c.id === card.id);
        const cardDisabled = disabled || !isAllowed;
        return (
          <div
            key={card.id}
            draggable={enableReorder}
            onDragStart={() => handleDragStart(card.id)}
            onDragOver={(event) => handleDragOver(event, card.id)}
            onDrop={(event) => handleDragOver(event, card.id)}
            onDragEnd={handleDragEnd}
            className={`relative ${
              enableReorder ? "cursor-grab active:cursor-grabbing" : ""
            } ${draggingId === card.id ? "scale-[0.98] opacity-80" : ""}`}
          >
            <Card
              card={card}
              onClick={onCardClick ? () => onCardClick(card) : undefined}
              disabled={cardDisabled}
              faceDown={faceDown}
              highlight={!cardDisabled && !faceDown && isAllowed}
              deckStyle={deckStyle}
            />
          </div>
        );
      })}
    </div>
  );
}
