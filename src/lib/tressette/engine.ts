import { nanoid } from "nanoid";
import {
  Card,
  GameState,
  PlayerState,
  PlayResult,
  Rank,
  TrickEntry,
  rankOrder,
  rankPoints,
  suits,
} from "./types";

const SHUFFLE_ITERATIONS = 3;
const DEFAULT_BOT_DELAY_MS = 1500;
const DEFAULT_TEMPO_LENGTH = 10;
const DEFAULT_BATIDO_DETECTION: GameState["batidoDetection"] = "level0";
const comboRanks = new Set<Rank>(["3", "2", "ace", "king", "jack", "queen", "7", "6"]);

const BOT_PROFILES: { name: string; avatarUrl?: string }[] = [
  {
    name: "Antônio Duda",
    avatarUrl: "/avatars/antonio-duda.jpg",
  },
  {
    name: "Ugleidnei",
    avatarUrl: "/avatars/ugleidnei.jpg",
  },
  {
    name: "Doidão",
    avatarUrl: "/avatars/doidao.jpg",
  },
  {
    name: "Bot Delta",
    avatarUrl: "/avatars/bot-delta.jpg",
  },
];

const sortByRankStrength = (cards: Card[]): Card[] => {
  const strength = new Map<Rank, number>(rankOrder.map((rank, idx) => [rank, idx]));
  return [...cards].sort((a, b) => (strength.get(a.rank) ?? 0) - (strength.get(b.rank) ?? 0));
};

const buildDeck = (): Card[] => {
  const ranks: Rank[] = ["4", "5", "6", "7", "queen", "jack", "king", "ace", "2", "3"];
  const deck: Card[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({ id: `${suit}-${rank}-${nanoid(6)}`, suit, rank });
    }
  }
  return deck;
};

const shuffle = (deck: Card[]): Card[] => {
  const result = [...deck];
  for (let iter = 0; iter < SHUFFLE_ITERATIONS; iter += 1) {
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
  }
  return result;
};

export const createGame = (id: string): GameState => ({
  id,
  createdAt: Date.now(),
  status: "waiting",
  players: [],
  teams: {},
  hands: {},
  currentTrick: [],
  lastTrick: [],
  turn: null,
  dealerIndex: 0,
  handNumber: 1,
  tempoLength: DEFAULT_TEMPO_LENGTH,
  batidoDetection: DEFAULT_BATIDO_DETECTION,
  scores: {},
  teamScores: { A: 0, B: 0 },
  teamTricks: { A: 0, B: 0 },
  teamHasAceTrick: { A: false, B: false },
  teamHasHighTrick: { A: false, B: false },
  lastTrickWinnerTeam: null,
  trickHistory: [],
  tricksWon: {},
  winnerTeam: null,
  botDelayMs: DEFAULT_BOT_DELAY_MS,
  lastUpdate: Date.now(),
});

export const rematchGame = (state: GameState): GameState => {
  const dealerCount = state.players.length || 4;
  state.dealerIndex = ((state.dealerIndex ?? 0) + 1) % dealerCount; // rota para a direita
  state.handNumber = (state.handNumber ?? 1) + 1;
  state.hands = {};
  state.currentTrick = [];
  state.lastTrick = [];
  state.turn = null;
  state.scores = {};
  state.tricksWon = {};
  state.winnerTeam = null;
  state.status = "waiting";
  state.lastUpdate = Date.now();
  state.teamScores = { A: 0, B: 0 };
  state.teamTricks = { A: 0, B: 0 };
  state.teamHasAceTrick = { A: false, B: false };
  state.teamHasHighTrick = { A: false, B: false };
  state.lastTrickWinnerTeam = null;
  state.trickHistory = [];
  state.batidoDetection = state.batidoDetection ?? DEFAULT_BATIDO_DETECTION;
  return state;
};

export const joinGame = (state: GameState, name: string, isBot = false): PlayerState => {
  if (state.players.length >= 4) {
    throw new Error("A sala já está cheia (4 jogadores).");
  }
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("Nome é obrigatório.");
  }

  const existing = state.players.find((p) => p.name.toLowerCase() === trimmed.toLowerCase());
  if (existing) {
    return existing;
  }

  const player: PlayerState = { id: nanoid(10), name: trimmed, isBot };
  state.players.push(player);
  state.lastUpdate = Date.now();
  return player;
};

export const leaveGame = (state: GameState, playerId: string) => {
  if (state.status === "playing") {
    throw new Error("Não é possível sair durante uma partida em andamento.");
  }

  const idx = state.players.findIndex((p) => p.id === playerId);
  if (idx === -1) {
    throw new Error("Jogador não encontrado na mesa.");
  }

  const [removed] = state.players.splice(idx, 1);
  if (!removed) return;

  delete state.hands[removed.id];
  delete state.teams[removed.id];
  delete state.scores[removed.id];
  delete state.tricksWon[removed.id];

  state.players.forEach((p) => {
    state.hands[p.id] = state.hands[p.id] ?? [];
    state.tricksWon[p.id] = [];
    state.scores[p.id] = 0;
  });

  state.currentTrick = [];
  state.turn = null;
  state.status = "waiting";
  state.winnerTeam = null;
  state.teamScores = { A: 0, B: 0 };
  state.lastUpdate = Date.now();
};

export const addBot = (state: GameState): PlayerState => {
  const usedNames = new Set(state.players.map((p) => p.name.toLowerCase()));
  const profile = BOT_PROFILES.find((p) => !usedNames.has(p.name.toLowerCase()));
  const chosenName = profile?.name ?? `Bot ${nanoid(4)}`;
  const bot = joinGame(state, chosenName, true);
  if (profile?.avatarUrl) {
    bot.avatarUrl = profile.avatarUrl;
  }
  return bot;
};

const dealHands = (state: GameState) => {
  const deck = shuffle(buildDeck());
  const perPlayer = Math.floor(deck.length / state.players.length);
  state.players.forEach((player, idx) => {
    const start = idx * perPlayer;
    state.hands[player.id] = deck.slice(start, start + perPlayer);
    state.tricksWon[player.id] = [];
    state.scores[player.id] = 0;
    state.teams[player.id] = idx % 2 === 0 ? "A" : "B";
  });
  state.teamScores = { A: 0, B: 0 };
};

export const startGame = (state: GameState, playerId: string): GameState => {
  if (state.status !== "waiting") {
    throw new Error("A partida já foi iniciada ou encerrada.");
  }
  if (!state.players.some((p) => p.id === playerId)) {
    throw new Error("Jogador não pertence à sala.");
  }
  if (state.players.length < 4) {
    throw new Error("São necessários 4 jogadores para começar.");
  }

  dealHands(state);
  state.status = "playing";
  const dealerIdx = state.dealerIndex ?? 0;
  // Em jogos anti-horário, quem inicia é o jogador à direita do dealer
  const firstIdx = (dealerIdx - 1 + state.players.length) % state.players.length;
  state.turn = state.players[firstIdx]?.id ?? null;
  state.lastUpdate = Date.now();
  return state;
};

const baseCardPoints = (card: Card): number => {
  if (comboRanks.has(card.rank)) {
    // ouro é exceção especial: vale 5; demais valem 3
    return card.suit === "diamonds" ? 5 : 3;
  }
  return 0;
};

const isTeamDomination = (state: GameState, team: "A" | "B"): boolean => {
  const strength = new Map<Rank, number>(rankOrder.map((rank, idx) => [rank, idx]));
  const remaining: { card: Card; team: "A" | "B" | undefined }[] = [];
  Object.entries(state.hands).forEach(([playerId, cards]) => {
    const ownerTeam = state.teams[playerId];
    cards.forEach((card) => remaining.push({ card, team: ownerTeam }));
  });
  state.currentTrick.forEach((entry) => {
    const ownerTeam = state.teams[entry.playerId];
    remaining.push({ card: entry.card, team: ownerTeam });
  });

  for (const suit of suits) {
    const suitCards = remaining.filter((c) => c.card.suit === suit);
    const total = suitCards.length;
    if (total === 0) continue;
    const sorted = suitCards.sort(
      (a, b) => (strength.get(a.card.rank) ?? 99) - (strength.get(b.card.rank) ?? 99),
    );
    const allTopTeam = sorted.every((entry) => entry.team === team);
    if (allTopTeam) return true;
  }
  return false;
};

const computeComboPoints = (
  cards: Card[],
  { isLastTrick, isPenultimate, isBatido }: { isLastTrick: boolean; isPenultimate: boolean; isBatido: boolean },
): number => {
  const fives = cards.filter((c) => c.rank === "5");
  const fours = cards.filter((c) => c.rank === "4");
  const has5Gold = fives.some((c) => c.suit === "diamonds");
  const has4Gold = fours.some((c) => c.suit === "diamonds");
  let best = 0;

  if (!(isLastTrick || isPenultimate || isBatido)) {
    return 0;
  }

  // 5 sozinho na última (ou mão já batida)
  if (isLastTrick && fives.length === 1 && fours.length === 0) {
    best = Math.max(best, fives[0].suit === "diamonds" ? 11 : 6);
  }

  // 5 + 4 (mesmo monte)
  if (fives.length >= 1 && fours.length >= 1) {
    if (has5Gold && has4Gold) best = Math.max(best, 19);
    else if (has5Gold || has4Gold) best = Math.max(best, 14);
    else best = Math.max(best, 10);
  }

  // dois 5
  if (fives.length >= 2) {
    if (has5Gold) best = Math.max(best, 16);
    else best = Math.max(best, 11);
  }

  // dois 4
  if (fours.length >= 2) {
    if (has4Gold) best = Math.max(best, 13);
    else best = Math.max(best, 9);
  }

  return best;
};

const trickWinner = (trick: TrickEntry[]): TrickEntry => {
  if (trick.length === 0) {
    throw new Error("Vaza vazio.");
  }
  const leadSuit = trick[0].card.suit;
  const strength = new Map<Rank, number>(rankOrder.map((rank, idx) => [rank, idx]));
  const sorted = [...trick].sort((a, b) => {
    const aSuit = a.card.suit === leadSuit;
    const bSuit = b.card.suit === leadSuit;
    if (aSuit && !bSuit) return -1;
    if (!aSuit && bSuit) return 1;
    return (strength.get(a.card.rank) ?? 0) - (strength.get(b.card.rank) ?? 0);
  });
  return sorted[0];
};

const calculateTrickPoints = (
  cards: Card[],
  { isLastTrick, isPenultimate, isBatido }: { isLastTrick: boolean; isPenultimate: boolean; isBatido: boolean },
) => {
  const base = cards.reduce((sum, card) => sum + baseCardPoints(card), 0);
  const combo = computeComboPoints(cards, { isLastTrick, isPenultimate, isBatido });
  const total = base + combo;
  const fmt = (c: Card) => `${c.rank} de ${c.suit}`;
  console.log("[Pontuação] Vaza computada", {
    cartas: cards.map(fmt),
    base,
    combo,
    total,
    isLastTrick,
    isPenultimate,
    isBatido,
  });
  return total;
};

const updateTeamTrickStats = (state: GameState, trick: TrickEntry[], winnerPlayerId: string) => {
  const team = state.teams[winnerPlayerId];
  if (!team) return;
  const statsTricks = state.teamTricks ?? { A: 0, B: 0 };
  const statsAce = state.teamHasAceTrick ?? { A: false, B: false };
  const statsHigh = state.teamHasHighTrick ?? { A: false, B: false };

  statsTricks[team] = (statsTricks[team] ?? 0) + 1;

  const highRanks = new Set<Rank>(["queen", "jack", "king", "ace", "2", "3"]);
  const highCount = trick.reduce((count, entry) => count + (highRanks.has(entry.card.rank) ? 1 : 0), 0);
  if (highCount >= 3) {
    statsHigh[team] = true;
  }
  if (trick.some((entry) => entry.card.rank === "ace")) {
    statsAce[team] = true;
  }

  state.teamTricks = statsTricks;
  state.teamHasAceTrick = statsAce;
  state.teamHasHighTrick = statsHigh;
  state.lastTrickWinnerTeam = team;
};

export const legalMoves = (state: GameState, playerId: string): Card[] => {
  if (state.turn !== playerId || state.status !== "playing") {
    return [];
  }
  const hand = state.hands[playerId] ?? [];
  if (state.currentTrick.length === 0) {
    return sortByRankStrength(hand);
  }
  const leadSuit = state.currentTrick[0].card.suit;
  const hasLeadSuit = hand.some((card) => card.suit === leadSuit);
  if (!hasLeadSuit) {
    return sortByRankStrength(hand);
  }
  return sortByRankStrength(hand.filter((card) => card.suit === leadSuit));
};

export const playCard = (state: GameState, playerId: string, cardId: string): PlayResult => {
  if (state.status !== "playing") {
    throw new Error("A partida não está em andamento.");
  }
  if (state.turn !== playerId) {
    throw new Error("Não é o seu turno.");
  }
  const hand = state.hands[playerId] ?? [];
  const card = hand.find((c) => c.id === cardId);
  if (!card) {
    throw new Error("Carta não encontrada na sua mão.");
  }

  const allowed = legalMoves(state, playerId).some((c) => c.id === cardId);
  if (!allowed) {
    throw new Error("Jogada inválida para o naipe em jogo.");
  }

  // Remove card from hand
  state.hands[playerId] = hand.filter((c) => c.id !== cardId);
  state.currentTrick.push({ playerId, card });
  state.lastUpdate = Date.now();

  const trickIsComplete = state.currentTrick.length === state.players.length;
  if (!trickIsComplete) {
    const currentIdx = state.players.findIndex((p) => p.id === playerId);
    const nextIdx = (currentIdx - 1 + state.players.length) % state.players.length; // sentido anti-horário
    state.turn = state.players[nextIdx].id;
    return { state };
  }

  const winner = trickWinner(state.currentTrick);
  const trickCards = state.currentTrick.map((entry) => entry.card);
  state.tricksWon[winner.playerId] = [
    ...(state.tricksWon[winner.playerId] ?? []),
    ...trickCards,
  ];
  state.lastTrick = [...state.currentTrick];

  updateTeamTrickStats(state, state.currentTrick, winner.playerId);

  const remainingCards = Object.values(state.hands).reduce((sum, handCards) => sum + handCards.length, 0);
  const isLastTrick = remainingCards === 0;
  const isPenultimate = remainingCards === state.players.length; // resta 1 carta por jogador
  const winnerTeam = state.teams[winner.playerId] ?? null;
  const batidoDetection = state.batidoDetection ?? DEFAULT_BATIDO_DETECTION;
  const domination = winnerTeam ? isTeamDomination(state, winnerTeam) : false;
  const isBatido = isLastTrick || (batidoDetection === "level1" && domination);
  const allowScore = isLastTrick || isBatido; // soma apenas na última ou se já estiver batido

  if (winnerTeam) {
    const history = state.trickHistory ?? [];
    const points = allowScore ? calculateTrickPoints(trickCards, { isLastTrick, isPenultimate, isBatido }) : 0;
    history.push({ team: winnerTeam, cards: trickCards, points, isLastTrick, isBatido });
    state.trickHistory = history;
  }

  state.currentTrick = [];
  state.turn = winner.playerId;

  if (isLastTrick) {
    // Pontuação final apenas ao término da mão, por dupla
    const aggregated: Record<"A" | "B", number> = { A: 0, B: 0 };
    for (const log of state.trickHistory ?? []) {
      const pts = log.points ?? 0;
      aggregated[log.team] = (aggregated[log.team] ?? 0) + pts;
    }

    console.log("[Pontuação] Final da mão", {
      trickHistory: state.trickHistory?.map((t) => ({
        team: t.team,
        pontos: t.points ?? 0,
        cartas: t.cards.map((c) => `${c.rank} de ${c.suit}`),
        isLastTrick: t.isLastTrick,
        isBatido: t.isBatido,
      })),
      teamScores: aggregated,
    });

    state.teamScores = aggregated;
    // Espelha para cada jogador o placar da dupla (apenas para exibição)
    state.players.forEach((p) => {
      const team = state.teams[p.id];
      state.scores[p.id] = team ? aggregated[team] ?? 0 : 0;
    });

    state.status = "finished";
    const winnerTeam = state.teams[winner.playerId] ?? null;
    state.winnerTeam = winnerTeam;

    const teamTricks = state.teamTricks ?? { A: 0, B: 0 };
    const teamHasHigh = state.teamHasHighTrick ?? { A: false, B: false };
    const teamHasAce = state.teamHasAceTrick ?? { A: false, B: false };
    const opponent: "A" | "B" | null = winnerTeam === "A" ? "B" : winnerTeam === "B" ? "A" : null;

    if (winnerTeam && opponent) {
      const opponentTricks = teamTricks[opponent] ?? 0;
      const opponentHigh = teamHasHigh[opponent] ?? false;
      const opponentAce = teamHasAce[opponent] ?? false;
      const opponentSafe = opponentTricks > 0 && (opponentHigh || opponentAce);
      const winnerGetsOvelha = opponentTricks === 0 || !opponentHigh;
      if (!opponentSafe && winnerGetsOvelha) {
        state.teamScores[winnerTeam] = (state.teamScores[winnerTeam] ?? 0) + 50;
      }
    }

    const scoreA = state.teamScores.A ?? 0;
    const scoreB = state.teamScores.B ?? 0;
    if (scoreA === scoreB) {
      state.winnerTeam = winnerTeam ?? null; // mantém quem levou a última se empatar
    } else {
      state.winnerTeam = scoreA > scoreB ? "A" : "B";
    }

    // Atualiza espelho por jogador após bônus de ovelha, se aplicado
    state.players.forEach((p) => {
      const team = state.teams[p.id];
      state.scores[p.id] = team ? state.teamScores[team] ?? 0 : 0;
    });
  }

  state.lastUpdate = Date.now();
  return { state, winnerOfTrick: winner.playerId };
};

export const serializeState = (state: GameState): GameState => {
  const cloneHands = Object.fromEntries(
    Object.entries(state.hands).map(([playerId, cards]) => [playerId, [...cards]]),
  );
  const cloneTricks = Object.fromEntries(
    Object.entries(state.tricksWon).map(([playerId, cards]) => [playerId, [...cards]]),
  );
  return {
    ...state,
    players: state.players.map((p) => ({ ...p })),
    teams: { ...state.teams },
    hands: cloneHands,
    currentTrick: [...state.currentTrick],
    dealerIndex: state.dealerIndex,
    handNumber: state.handNumber,
    tempoLength: state.tempoLength,
    batidoDetection: state.batidoDetection ?? DEFAULT_BATIDO_DETECTION,
    scores: { ...state.scores },
    teamScores: { ...state.teamScores },
    teamTricks: state.teamTricks ? { ...state.teamTricks } : { A: 0, B: 0 },
    teamHasAceTrick: state.teamHasAceTrick ? { ...state.teamHasAceTrick } : { A: false, B: false },
    teamHasHighTrick: state.teamHasHighTrick ? { ...state.teamHasHighTrick } : { A: false, B: false },
    lastTrickWinnerTeam: state.lastTrickWinnerTeam ?? null,
    lastTrick: state.lastTrick ? [...state.lastTrick] : [],
    trickHistory: state.trickHistory ? [...state.trickHistory] : [],
    tricksWon: cloneTricks,
    botDelayMs: state.botDelayMs,
  };
};
