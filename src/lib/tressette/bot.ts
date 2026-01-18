import { Card, GameState, rankOrder } from "./types";
import { legalMoves } from "./engine";

/**
 * Estratégia de IA simples para o bot:
 * 1. Se for o primeiro a jogar, joga carta média
 * 2. Se não for, tenta ganhar a vaza se possível
 * 3. Se não puder ganhar, joga a carta mais fraca
 */
export const chooseBotMove = (state: GameState, botId: string): Card | null => {
  const allowed = legalMoves(state, botId);
  if (allowed.length === 0) return null;

  // Se for o primeiro a jogar na vaza, joga carta do meio
  if (state.currentTrick.length === 0) {
    const midIndex = Math.floor(allowed.length / 2);
    return allowed[midIndex] ?? allowed[0];
  }

  // Determina o naipe da vaza
  const leadSuit = state.currentTrick[0].card.suit;
  const strength = new Map(rankOrder.map((rank, idx) => [rank, idx]));

  // Encontra a carta mais forte já jogada do naipe principal
  const trickCards = state.currentTrick
    .filter((entry) => entry.card.suit === leadSuit)
    .map((entry) => entry.card);

  if (trickCards.length === 0) {
    // Ninguém jogou o naipe principal, joga carta mais fraca
    return allowed[allowed.length - 1];
  }

  const strongestTrickCard = trickCards.reduce((best, card) =>
    (strength.get(card.rank) ?? 99) < (strength.get(best.rank) ?? 99) ? card : best
  );

  // Cartas que podem ganhar a vaza
  const winningCards = allowed.filter(
    (card) =>
      card.suit === leadSuit &&
      (strength.get(card.rank) ?? 99) < (strength.get(strongestTrickCard.rank) ?? 99)
  );

  if (winningCards.length > 0) {
    // Joga a carta mais fraca que ainda ganha
    return winningCards[winningCards.length - 1];
  }

  // Se não pode ganhar, joga a carta mais fraca
  return allowed[allowed.length - 1];
};

export const shouldBotPlay = (state: GameState, playerId: string): boolean => {
  const player = state.players.find((p) => p.id === playerId);
  return !!(player?.isBot && state.turn === playerId && state.status === "playing");
};
