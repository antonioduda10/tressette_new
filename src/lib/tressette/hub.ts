import {
  createGame,
  joinGame,
  playCard,
  serializeState,
  startGame,
  addBot as addBotToGame,
  leaveGame,
  rematchGame,
} from "./engine";
import { GameState, JoinResult, PlayResult } from "./types";
import { chooseBotMove, shouldBotPlay } from "./bot";

export const MIN_BOT_DELAY_MS = 700;
export const MAX_BOT_DELAY_MS = 6000;
export const DEFAULT_BOT_DELAY_MS = 1500;

type Listener = (state: GameState) => void;

class LobbyHub {
  private games = new Map<string, GameState>();
  private listeners = new Map<string, Set<Listener>>();

  private getOrCreate(lobbyId: string): GameState {
    const existing = this.games.get(lobbyId);
    if (existing) return existing;
    const created = createGame(lobbyId);
    this.games.set(lobbyId, created);
    return created;
  }

  private notify(lobbyId: string) {
    const state = serializeState(this.getOrCreate(lobbyId));
    const subs = this.listeners.get(lobbyId);
    subs?.forEach((listener) => listener(state));

    // Processar jogadas automáticas
    void this.processBotTurns(lobbyId);
  }

  private async processBotTurns(lobbyId: string) {
    const game = this.getOrCreate(lobbyId);
    let maxIterations = 10; // evita loops infinitos

    while (maxIterations > 0 && game.turn && shouldBotPlay(game, game.turn)) {
      maxIterations -= 1;

      const delay = Math.min(
        Math.max(game.botDelayMs ?? DEFAULT_BOT_DELAY_MS, MIN_BOT_DELAY_MS),
        MAX_BOT_DELAY_MS,
      );
      await new Promise((resolve) => setTimeout(resolve, delay));

      const botId = game.turn;
      const move = chooseBotMove(game, botId);
      if (!move) break;

      try {
        playCard(game, botId, move.id);
        const snapshot = serializeState(game);
        const subs = this.listeners.get(lobbyId);
        subs?.forEach((listener) => listener(snapshot));
      } catch (err) {
        console.error("Erro na jogada do bot:", err);
        break;
      }
    }
  }

  setBotDelay(lobbyId: string, delayMs: number): GameState {
    const clamped = Math.min(Math.max(delayMs, MIN_BOT_DELAY_MS), MAX_BOT_DELAY_MS);
    const game = this.getOrCreate(lobbyId);
    game.botDelayMs = clamped;
    game.lastUpdate = Date.now();
    this.notify(lobbyId);
    return serializeState(game);
  }

  addBot(lobbyId: string): JoinResult {
    const game = this.getOrCreate(lobbyId);
    const player = addBotToGame(game);
    this.notify(lobbyId);
    return { player, state: serializeState(game) };
  }

  subscribe(lobbyId: string, listener: Listener): () => void {
    const set = this.listeners.get(lobbyId) ?? new Set<Listener>();
    set.add(listener);
    this.listeners.set(lobbyId, set);
    return () => {
      const current = this.listeners.get(lobbyId);
      current?.delete(listener);
      if (current && current.size === 0) {
        this.listeners.delete(lobbyId);
      }
    };
  }

  join(lobbyId: string, name: string): JoinResult {
    const game = this.getOrCreate(lobbyId);
    const player = joinGame(game, name);
    this.notify(lobbyId);
    return { player, state: serializeState(game) };
  }

  leave(lobbyId: string, playerId: string): GameState {
    const game = this.getOrCreate(lobbyId);
    leaveGame(game, playerId);
    this.notify(lobbyId);
    return serializeState(game);
  }

  reset(lobbyId: string): GameState {
    const game = this.getOrCreate(lobbyId);
    const rematched = rematchGame(game);
    this.notify(lobbyId);
    return serializeState(rematched);
  }

  start(lobbyId: string, playerId: string): GameState {
    const game = this.getOrCreate(lobbyId);
    const updated = startGame(game, playerId);
    this.notify(lobbyId);
    return serializeState(updated);
  }

  play(lobbyId: string, playerId: string, cardId: string): PlayResult {
    const game = this.getOrCreate(lobbyId);
    const result = playCard(game, playerId, cardId);
    this.notify(lobbyId);
    return { ...result, state: serializeState(result.state) };
  }

  state(lobbyId: string): GameState {
    return serializeState(this.getOrCreate(lobbyId));
  }
}

declare global {
  var __tressetteHub: LobbyHub | undefined;
}

export const lobbyHub = globalThis.__tressetteHub ?? new LobbyHub();
if (!globalThis.__tressetteHub) {
  globalThis.__tressetteHub = lobbyHub;
}
