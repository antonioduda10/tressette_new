import { PlayerState, GameState } from "@/lib/tressette/types";

interface PlayerInfoProps {
  player: PlayerState;
  gameState: GameState;
  isCurrentPlayer: boolean;
  team: "A" | "B";
}

export default function PlayerInfo({ player, gameState, isCurrentPlayer, team }: PlayerInfoProps) {
  const isTurn = gameState.turn === player.id;
  const handSize = gameState.hands[player.id]?.length ?? 0;
  const avatarInitial = (player.name?.[0] ?? "J").toUpperCase();

  return (
    <div
      className={`relative rounded-xl border p-4 transition-all ${
        isCurrentPlayer
          ? "border-amber-400 bg-amber-500/10 shadow-lg"
          : isTurn
            ? "border-green-400 bg-green-500/10 shadow-md"
            : "border-white/20 bg-white/5"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {isTurn && (
            <div className="h-3 w-3 animate-pulse rounded-full bg-green-400" />
          )}
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/10">
            {player.avatarUrl ? (
              <img
                src={player.avatarUrl}
                alt={`Avatar de ${player.name}`}
                className="h-full w-full object-cover"
                loading="lazy"
                onError={(e) => {
                  // fallback para não quebrar layout se a foto real ainda não estiver na pasta
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              <span className="text-sm text-white/80">{player.isBot ? "🤖" : avatarInitial}</span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white">
                {player.isBot && "🤖 "}
                {player.name}
              </span>
              {isCurrentPlayer && (
                <span className="rounded-full bg-amber-400/30 px-2 py-0.5 text-xs font-medium text-amber-100">
                  Você
                </span>
              )}
            </div>
            <div className="text-xs text-white/60">
              Time {team} • {handSize} cartas
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
