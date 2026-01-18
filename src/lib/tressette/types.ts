export type Suit = "clubs" | "diamonds" | "hearts" | "spades";

export type Rank =
  | "4"
  | "5"
  | "6"
  | "7"
  | "queen"
  | "jack"
  | "king"
  | "ace"
  | "2"
  | "3";

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export interface PlayerState {
  id: string;
  name: string;
  isBot?: boolean;
  avatarUrl?: string;
}

export type GameStatus = "waiting" | "playing" | "finished";

export interface TrickEntry {
  playerId: string;
  card: Card;
}

export interface TrickLog {
  team: "A" | "B";
  cards: Card[];
  points?: number;
  isLastTrick?: boolean;
  isBatido?: boolean;
}

export interface GameState {
  id: string;
  createdAt: number;
  status: GameStatus;
  players: PlayerState[];
  teams: Record<string, "A" | "B">;
  hands: Record<string, Card[]>;
  currentTrick: TrickEntry[];
  lastTrick?: TrickEntry[];
  turn: string | null;
  dealerIndex?: number;
  handNumber?: number;
  tempoLength?: number;
  batidoDetection?: "level0" | "level1";
  scores: Record<string, number>;
  teamScores: Record<"A" | "B", number>;
  teamTricks?: Record<"A" | "B", number>;
  teamHasAceTrick?: Record<"A" | "B", boolean>;
  teamHasHighTrick?: Record<"A" | "B", boolean>;
  lastTrickWinnerTeam?: "A" | "B" | null;
  trickHistory?: TrickLog[];
  tricksWon: Record<string, Card[]>;
  winnerTeam: "A" | "B" | null;
  botDelayMs?: number;
  lastUpdate: number;
}

export interface JoinResult {
  player: PlayerState;
  state: GameState;
}

export interface PlayResult {
  state: GameState;
  winnerOfTrick?: string;
}

export interface LobbySnapshot {
  state: GameState;
}

export const rankOrder: Rank[] = [
  "3",
  "2",
  "ace",
  "king",
  "jack",
  "queen",
  "7",
  "6",
  "5",
  "4",
];

export const rankPoints: Record<Rank, number> = {
  "3": 1,
  "2": 1,
  ace: 1,
  king: 1 / 3,
  jack: 1 / 3,
  queen: 1 / 3,
  "7": 0,
  "6": 0,
  "5": 0,
  "4": 0,
};

export const suits: Suit[] = ["clubs", "diamonds", "hearts", "spades"];
