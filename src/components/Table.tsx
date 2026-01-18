import { TrickEntry, PlayerState, Card as CardModel } from "@/lib/tressette/types";
import Card, { DeckStyleId } from "./Card";

interface TableProps {
  currentTrick: TrickEntry[];
  lastTrick?: TrickEntry[];
  players: PlayerState[];
  currentPlayerId?: string | null;
  turnPlayerId?: string | null;
  deckStyle?: DeckStyleId;
  hands?: Record<string, CardModel[]>;
}

export default function Table({ currentTrick, lastTrick, players, currentPlayerId, turnPlayerId, deckStyle = "baralho", hands = {} }: TableProps) {
  const showingFallback = currentTrick.length === 0 && (lastTrick?.length ?? 0) > 0;
  const trickToRender = currentTrick.length > 0 ? currentTrick : lastTrick ?? [];

  const playerIndex = players.findIndex((p) => p.id === currentPlayerId);
  const rotate = (arr: PlayerState[], start: number) => arr.map((_, i) => arr[(start + i) % arr.length]);
  const orderedPlayers = players.length === 4 && playerIndex >= 0 ? rotate(players, playerIndex) : players;
  const seats: Array<"south" | "west" | "north" | "east"> = ["south", "east", "north", "west"];

  const seatPosition: Record<typeof seats[number], string> = {
    south: "bottom-4 left-1/2 -translate-x-1/2",
    north: "top-2 left-1/2 -translate-x-1/2",
    west: "left-1.5 top-1/2 -translate-y-1/2",
    east: "right-1.5 top-1/2 -translate-y-1/2",
  };

  const getSeatForPlayer = (playerId: string): typeof seats[number] => {
    const idx = orderedPlayers.findIndex((p) => p.id === playerId);
    return seats[idx] ?? "south";
  };

  return (
    <div className="relative flex min-h-[520px] items-center justify-center rounded-2xl border-2 border-white/15 bg-gradient-to-br from-emerald-900/85 via-emerald-950/85 to-green-950/85 p-8">
      {showingFallback && (
        <span className="absolute left-4 top-3 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">
          Última rodada
        </span>
      )}

      {/* Assentos */}
      {orderedPlayers.map((p, idx) => {
        const seat = seats[idx] ?? "south";
        const isSelf = p.id === currentPlayerId;
        const handCount = hands[p.id]?.length ?? 0;
        const isTurn = p.id === turnPlayerId;
        return (
          <div key={p.id} className={`absolute flex flex-col items-center gap-2 ${seatPosition[seat]}`}>
            <div
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-0.5 shadow-md shadow-black/30 ${
                isTurn ? "bg-emerald-400 text-black" : "bg-white/10 text-white"
              }`}
            >
              <div className="h-7 w-7 overflow-hidden rounded-full border border-white/20 bg-white/20">
                {p.avatarUrl ? (
                  <img src={p.avatarUrl} alt={p.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[11px] font-bold text-white/80">
                    {p.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>
              <div
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none ${
                  isSelf ? "bg-amber-300 text-black" : "bg-white/10 text-white"
                }`}
              >
                {p.name}
              </div>
              {isTurn && (
                <span className="rounded-full border border-emerald-200/50 bg-black/30 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-100">
                  Vez
                </span>
              )}
            </div>
            <div className="rounded-full border border-white/15 bg-black/30 px-2 py-0.5 text-[10px] text-white/80">
              {handCount} carta{handCount === 1 ? "" : "s"}
            </div>
          </div>
        );
      })}

      {/* Mesa central - cartas sobrepostas */}
      <div className="relative h-full w-full">
        {trickToRender.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-lg text-white/60">Aguardando jogadas...</p>
          </div>
        )}
        {trickToRender.length > 0 && (
          <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center">
            {trickToRender.map((entry, idx) => {
              const player = players.find((p) => p.id === entry.playerId);
              const center = (trickToRender.length - 1) / 2;
              const offset = (idx - center) * 18;
              const tilt = (idx - center) * 8;
              const isTop = idx === trickToRender.length - 1;
              return (
                <div
                  key={entry.card.id}
                  className={`relative flex flex-col items-start gap-1 ${isTop ? "animate-fadeIn" : ""}`}
                  style={{ transform: `translateX(${offset}px) translateY(${Math.abs(idx - center) * -8}px) rotate(${tilt}deg) scale(1.02)`, zIndex: 300 + idx }}
                >
                  <div className="relative">
                    {isTop && (
                      <div className="absolute inset-2 -z-10 animate-pulse rounded-2xl bg-amber-400/40 blur-lg" />
                    )}
                    <div className="shadow-2xl shadow-black/40">
                      <Card card={entry.card} size="lg" disabled deckStyle={deckStyle} />
                    </div>
                  </div>
                  <div className="rounded-full bg-black/50 px-3 py-1 text-[11px] font-semibold text-white/80 backdrop-blur">
                    {player?.name ?? "?"}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
