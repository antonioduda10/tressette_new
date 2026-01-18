"use client";

import { useEffect, useMemo, useState } from "react";
import { legalMoves } from "@/lib/tressette/engine";
import type { Card as CardModel, GameState, PlayerState, Suit, TrickEntry } from "@/lib/tressette/types";
import Hand from "@/components/Hand";
import Table from "@/components/Table";
import Card, { DeckStyleId } from "@/components/Card";

type ApiError = string | null;

const defaultLobbyId = "principal";

const emptyState: GameState = {
  id: defaultLobbyId,
  createdAt: Date.now(),
  status: "waiting",
  players: [],
  teams: {},
  hands: {},
  currentTrick: [],
  turn: null,
  dealerIndex: 0,
  handNumber: 1,
  tempoLength: 10,
  batidoDetection: "level0",
  scores: {},
  teamScores: { A: 0, B: 0 },
  teamTricks: { A: 0, B: 0 },
  teamHasAceTrick: { A: false, B: false },
  teamHasHighTrick: { A: false, B: false },
  lastTrickWinnerTeam: null,
  lastTrick: [],
  trickHistory: [],
  tricksWon: {},
  winnerTeam: null,
  botDelayMs: 1500,
  lastUpdate: Date.now(),
};

const suitLabels: Record<Suit, string> = {
  hearts: "Copas",
  diamonds: "Ouros",
  clubs: "Paus",
  spades: "Espadas",
};

type ConnectionState = "desconectado" | "conectando" | "conectado";

const deckOptions: { id: DeckStyleId; label: string; description: string }[] = [
  { id: "baralho", label: "Baralho (SVG Padrão)", description: "usa artes em /public/cards/baralho" },
  { id: "baralho1", label: "Baralho 1 (SVG)", description: "use /public/cards/baralho1" },
  { id: "baralho2", label: "Baralho 2 (SVG)", description: "use /public/cards/baralho2" },
  { id: "baralho3", label: "Baralho 3 (SVG)", description: "use /public/cards/baralho3" },
  ];

export default function Home() {
  const [lobbyId, setLobbyId] = useState(defaultLobbyId);
  const [name, setName] = useState("");
  const [player, setPlayer] = useState<PlayerState | null>(null);
  const [state, setState] = useState<GameState>(emptyState);
  const [error, setError] = useState<ApiError>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [connection, setConnection] = useState<ConnectionState>("desconectado");
  const [deckStyle, setDeckStyle] = useState<DeckStyleId>("baralho");
  const [handOrder, setHandOrder] = useState<string[]>([]);
  const [botDelayInput, setBotDelayInput] = useState<number>(1500);
  const [tableTrickDisplay, setTableTrickDisplay] = useState<TrickEntry[]>([]);
  const [showLastTrickOnTable, setShowLastTrickOnTable] = useState(false);

  const myHand = useMemo(() => {
    if (!player) return [] as CardModel[];
    return state.hands[player.id] ?? [];
  }, [player, state.hands]);
  useEffect(() => {
    setHandOrder((prev) => {
      const keep = prev.filter((id) => myHand.some((card) => card.id === id));
      const missing = myHand.filter((card) => !keep.includes(card.id)).map((card) => card.id);
      const next = [...keep, ...missing];
      const unchanged = next.length === prev.length && next.every((id, idx) => id === prev[idx]);
      return unchanged ? prev : next;
    });
  }, [myHand]);

  useEffect(() => {
    if (typeof state.botDelayMs === "number") {
      setBotDelayInput(state.botDelayMs);
    }
  }, [state.botDelayMs]);

  const orderedMyHand = useMemo(() => {
    if (handOrder.length === 0) return myHand;
    const index = new Map(handOrder.map((id, idx) => [id, idx]));
    return [...myHand].sort(
      (a, b) => (index.get(a.id) ?? myHand.length) - (index.get(b.id) ?? myHand.length),
    );
  }, [handOrder, myHand]);

  const canStart = player && state.players.length === 4 && state.status === "waiting";
  const myTurn = player && state.turn === player.id;
  const canAddBot = state.players.length < 4 && state.status === "waiting";
  const canReset = state.status === "finished";
  const canLeave = !!player && state.status !== "playing";

  const getTeam = (p: PlayerState) => state.teams[p.id] ?? (state.players.indexOf(p) % 2 === 0 ? "A" : "B");

  const allowedCards = useMemo(() => {
    if (!player) return [] as CardModel[];
    return legalMoves(state, player.id);
  }, [player, state]);

  const currentTurnPlayer = useMemo(
    () => state.players.find((p) => p.id === state.turn) ?? null,
    [state.players, state.turn],
  );

  const hasBot = useMemo(() => state.players.some((p) => p.isBot), [state.players]);

  const dealerPlayer = useMemo(() => {
    const idx = state.dealerIndex ?? 0;
    return state.players[idx] ?? null;
  }, [state.dealerIndex, state.players]);

  const cutterPlayer = useMemo(() => {
    if (state.players.length === 0) return null;
    const dealerIdx = state.dealerIndex ?? 0;
    const cutterIdx = (dealerIdx + 1) % state.players.length;
    return state.players[cutterIdx] ?? null;
  }, [state.dealerIndex, state.players]);

  const lastTrick = state.lastTrick ?? [];
  const botDelay = state.botDelayMs ?? 1500;
  const trickHistory = state.trickHistory ?? [];

  // Mantém a última vaza na mesa por um período igual ao tempo do bot; depois desce para a seção "Última vaza"
  useEffect(() => {
    if (lastTrick.length === 0) {
      setTableTrickDisplay([]);
      setShowLastTrickOnTable(false);
      return;
    }

    setTableTrickDisplay(lastTrick);
    setShowLastTrickOnTable(true);

    const timeout = setTimeout(() => {
      setShowLastTrickOnTable(false);
    }, botDelay);

    return () => clearTimeout(timeout);
  }, [lastTrick, botDelay]);

  useEffect(() => {
    if (!player) return undefined;
    setConnection("conectando");
    const es = new EventSource(`/api/lobby/${lobbyId}/stream`);
    es.onopen = () => setConnection("conectado");
    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as GameState;
        setState(parsed);
        setConnection("conectado");
      } catch (err) {
        console.error("Erro ao ler evento", err);
      }
    };
    es.onerror = () => {
      setConnection("desconectado");
      setError("Conexão SSE perdida. Tente recarregar ou clique em " + "\"Sincronizar\".");
    };
    return () => es.close();
  }, [lobbyId, player]);

  const syncState = async () => {
    if (!lobbyId) return;
    try {
      const response = await fetch(`/api/lobby/${lobbyId}/state`);
      const data = await response.json();
      if (response.ok && data?.state) {
        setState(data.state as GameState);
        setError(null);
        setInfo("Estado sincronizado.");
      } else {
        setError(data?.error ?? "Falha ao sincronizar estado.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido ao sincronizar.");
    }
  };

  const handleJoin = async () => {
    setError(null);
    setInfo(null);
    try {
      setLoadingAction("join");
      const response = await fetch(`/api/lobby/${lobbyId}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Falha ao entrar.");
      }
      setPlayer(data.player);
      setState(data.state);
      setInfo("Entrou na mesa. Aguarde mais jogadores ou adicione bots.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleAddBot = async () => {
    setError(null);
    setInfo(null);
    try {
      setLoadingAction("addbot");
      const response = await fetch(`/api/lobby/${lobbyId}/addbot`, {
        method: "POST",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Falha ao adicionar bot.");
      }
      setState(data.state);
      setInfo(`Bot ${data.player.name} adicionado à mesa.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleLeave = async () => {
    if (!player) return;
    setError(null);
    setInfo(null);
    try {
      setLoadingAction("leave");
      const response = await fetch(`/api/lobby/${lobbyId}/leave`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: player.id }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Não foi possível sair da mesa.");
      }
      setPlayer(null);
      setState(data.state);
      setInfo("Você saiu da mesa. Informe outro nome para entrar novamente.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleReset = async () => {
    setError(null);
    setInfo(null);
    try {
      setLoadingAction("reset");
      const response = await fetch(`/api/lobby/${lobbyId}/reset`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Falha ao reiniciar a mesa.");
      }
      setState(data.state);
      setInfo("Nova partida criada. Inicie quando todos estiverem prontos.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleStart = async () => {
    if (!player) return;
    setError(null);
    setInfo(null);
    try {
      setLoadingAction("start");
      const response = await fetch(`/api/lobby/${lobbyId}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: player.id }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Não foi possível iniciar.");
      }
      setState(data.state);
      setInfo("Partida iniciada. Siga o naipe da primeira carta.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handlePlay = async (card: CardModel) => {
    if (!player) return;
    setError(null);
    setInfo(null);
    try {
      setLoadingAction(card.id);
      const response = await fetch(`/api/lobby/${lobbyId}/play`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: player.id, cardId: card.id }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Jogada recusada.");
      }
      setState(data.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleUpdateBotDelay = async (delayMs: number) => {
    setBotDelayInput(delayMs);
    setError(null);
    setInfo(null);
    try {
      setLoadingAction("botDelay");
      const response = await fetch(`/api/lobby/${lobbyId}/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botDelayMs: delayMs }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error ?? "Falha ao salvar tempo do bot.");
      }
      setState(data.state as GameState);
      setInfo(`Tempo mínimo do bot ajustado para ${delayMs}ms.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao ajustar tempo do bot.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleReorderHand = (nextOrder: string[]) => {
    setHandOrder(nextOrder);
  };

  const gameStatusText = () => {
    if (state.status === "waiting") return "Aguardando jogadores";
    if (state.status === "playing") return myTurn ? "Sua vez" : "Partida em andamento";
    if (state.status === "finished") {
      if (!state.winnerTeam) return "Empate";
      return `Fim de jogo: Time ${state.winnerTeam} venceu`;
    }
    return "";
  };

  const remainingCards = Object.values(state.hands).reduce(
    (sum, handCards) => sum + handCards.length,
    0,
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-green-950 text-zinc-50">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-amber-200">Tressette online</p>
            <h1 className="text-3xl font-bold">Mesa de Jogo</h1>
            <p className="text-sm text-amber-100/80">
              4 jogadores • 10 cartas cada • Duplas A e B
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-amber-500/15 px-4 py-2 text-sm font-medium text-amber-100">
              {gameStatusText()}
            </span>
            <span
              className={`rounded-full px-3 py-2 text-xs font-semibold ${
                connection === "conectado"
                  ? "bg-green-500/20 text-green-100"
                  : connection === "conectando"
                    ? "bg-amber-400/20 text-amber-50"
                    : "bg-red-500/20 text-red-100"
              }`}
            >
              {connection === "conectado"
                ? "Conectado"
                : connection === "conectando"
                  ? "Reconectando..."
                  : "Desconectado"}
            </span>
          </div>
        </header>

        {!player ? (
          <section className="mx-auto w-full max-w-2xl">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-8 shadow-xl backdrop-blur">
              <h2 className="mb-6 text-center text-2xl font-bold">Entrar na Mesa</h2>
              <div className="flex flex-col gap-4">
                <label className="flex flex-col gap-2 text-sm text-amber-50/80">
                  Sala
                  <input
                    value={lobbyId}
                    onChange={(e) => setLobbyId(e.target.value)}
                    className="rounded-lg border border-white/10 bg-black/30 px-4 py-3 text-base text-white outline-none ring-amber-400/50 focus:ring"
                    placeholder="principal"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm text-amber-50/80">
                  Seu Nome
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="rounded-lg border border-white/10 bg-black/30 px-4 py-3 text-base text-white outline-none ring-amber-400/50 focus:ring"
                    placeholder="Digite seu nome"
                  />
                </label>
                <button
                  onClick={handleJoin}
                  disabled={loadingAction === "join" || !name.trim()}
                  className="mt-2 rounded-lg bg-amber-500 px-6 py-3 text-base font-semibold text-black transition hover:bg-amber-400 disabled:opacity-50"
                >
                  {loadingAction === "join" ? "Entrando..." : "Entrar na Mesa"}
                </button>
              </div>

              {error && (
                <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-100">
                  {error}
                </div>
              )}

              <div className="mt-6 rounded-xl border border-white/10 bg-black/20 p-4">
                <h3 className="mb-3 font-semibold">Regras do Jogo</h3>
                <ul className="space-y-1 text-sm text-zinc-200/80">
                  <li>• 4 jogadores em duplas (Time A vs Time B)</li>
                  <li>• 10 cartas por jogador</li>
                  <li>• Ordem: 3, 2, A, K, J, Q, 7, 6, 5, 4</li>
                  <li>• Siga o naipe ou jogue qualquer carta</li>
                  <li>• Maior pontuação vence</li>
                </ul>
              </div>
            </div>
          </section>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)_260px]">
            {/* Painel esquerdo - Jogadores */}
            <aside className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-bold">Jogadores</h3>
                  <button
                    onClick={syncState}
                    className="rounded-lg border border-white/20 px-2 py-1 text-xs hover:bg-white/10"
                  >
                    ⟳
                  </button>
                </div>
                <p className="mb-3 text-sm text-white/70">
                  As informações de cada jogador aparecem na própria mesa ao redor das cartas.
                </p>
                {canAddBot && (
                  <div className="space-y-2">
                    <div className="rounded-xl border border-dashed border-white/20 p-4 text-center text-sm text-white/60">
                      Faltam {4 - state.players.length} jogador(es)
                    </div>
                    <button
                      onClick={handleAddBot}
                      disabled={loadingAction === "addbot"}
                      className="w-full rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-2 text-sm font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-50"
                    >
                      {loadingAction === "addbot" ? "Adicionando..." : "🤖 Adicionar Bot"}
                    </button>
                  </div>
                )}
                {!canAddBot && state.players.length < 4 && (
                  <div className="rounded-xl border border-dashed border-white/20 p-4 text-center text-sm text-white/60">
                    Aguardando {4 - state.players.length} jogador(es)
                  </div>
                )}
                {player && (
                  <button
                    onClick={handleLeave}
                    disabled={!canLeave || loadingAction === "leave"}
                    className="mt-4 w-full rounded-lg border border-white/20 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
                  >
                    {loadingAction === "leave" ? "Saindo..." : "Trocar jogador"}
                  </button>
                )}
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-xl">
                <h3 className="mb-3 text-lg font-bold">Placar Times</h3>
                <div className="space-y-3">
                  {["A", "B"].map((team) => (
                    <div
                      key={team}
                      className="rounded-xl border border-white/20 bg-gradient-to-br from-white/10 to-white/5 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold">Time {team}</span>
                        <span className="text-2xl font-bold text-amber-100">
                          {(state.teamScores[team as "A" | "B"] ?? 0).toFixed(1)}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-white/70">
                        Jogadores: {state.players.filter((p) => getTeam(p) === (team as "A" | "B")).length > 0
                          ? state.players
                              .filter((p) => getTeam(p) === (team as "A" | "B"))
                              .map((p) => p.name)
                              .join(", ")
                          : "—"}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-white/70">
                        <span>Vazas: {(state.teamTricks?.[team as "A" | "B"] ?? 0)}</span>
                        <span>
                          Montes: {
                            trickHistory.filter((t) => t.team === (team as "A" | "B")).length
                          }
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-xs text-center text-white/50">
                  Cartas restantes: {remainingCards}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-white/70">
                  {["A", "B"].map((team) => {
                    const piles = trickHistory.filter((t) => t.team === (team as "A" | "B"));
                    return (
                      <div key={`piles-${team}`} className="rounded-lg border border-white/15 bg-white/5 p-3">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="font-semibold">Montes Time {team}</span>
                          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold">
                            {piles.length}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          {piles.length === 0 && <span className="text-white/50">Nenhum monte</span>}
                          {piles.map((_, idx) => (
                            <div
                              key={`pile-${team}-${idx}`}
                              className="h-10 w-7 -ml-2 first:ml-0 rounded-sm border border-white/20 bg-gradient-to-br from-slate-700 to-slate-900 shadow"
                              title={`Monte ${idx + 1}`}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Centro - Mesa e ações */}
            <main className="space-y-4">
              {canStart && (
                <div className="flex justify-center">
                  <button
                    onClick={handleStart}
                    disabled={loadingAction === "start"}
                    className="rounded-lg bg-green-600 px-8 py-3 text-lg font-bold text-white shadow-lg hover:bg-green-500 disabled:opacity-60"
                  >
                    {loadingAction === "start" ? "Iniciando..." : "🎮 Começar Partida"}
                  </button>
                </div>
              )}

              {canReset && (
                <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
                  <span>
                    {state.winnerTeam
                      ? `Fim de jogo: Time ${state.winnerTeam} venceu`
                      : "Fim de jogo: Empate"}
                  </span>
                  <button
                    onClick={handleReset}
                    disabled={loadingAction === "reset"}
                    className="rounded-lg border border-amber-300 px-4 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-300/20 disabled:opacity-50"
                  >
                        {loadingAction === "reset" ? "Recriando..." : "🔄 Nova partida"}
                  </button>
                      {canLeave && (
                        <button
                          onClick={handleLeave}
                          disabled={loadingAction === "leave"}
                          className="rounded-lg border border-white/30 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
                        >
                          {loadingAction === "leave" ? "Saindo..." : "⎋ Sair do jogo"}
                        </button>
                      )}
                </div>
              )}

              <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-xl font-bold">Mesa de Jogo</h2>
                  {myTurn && (
                    <span className="animate-pulse rounded-full bg-green-500/20 px-4 py-2 text-sm font-semibold text-green-100">
                      ⚡ Sua vez!
                    </span>
                  )}
                </div>
                <div className="mb-3 flex flex-wrap items-center gap-3 text-sm text-white/80">
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80">
                    Vez de: {currentTurnPlayer ? `${currentTurnPlayer.isBot ? "🤖 " : ""}${currentTurnPlayer.name}` : "—"}
                  </span>
                  {state.turn && currentTurnPlayer && state.status === "playing" && (
                    <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-100">
                      Time {getTeam(currentTurnPlayer)}
                    </span>
                  )}
                  {dealerPlayer && (
                    <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-100">
                      Embaralha: {dealerPlayer.isBot ? "🤖 " : ""}{dealerPlayer.name}
                    </span>
                  )}
                  {cutterPlayer && (
                    <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-50">
                      Corta: {cutterPlayer.isBot ? "🤖 " : ""}{cutterPlayer.name}
                    </span>
                  )}
                </div>
                <Table
                  currentTrick={state.currentTrick}
                  lastTrick={showLastTrickOnTable ? tableTrickDisplay : []}
                  players={state.players}
                  currentPlayerId={player.id}
                  turnPlayerId={state.turn}
                  deckStyle={deckStyle}
                  hands={state.hands}
                />
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-bold">Suas Cartas</h2>
                  <label className="flex items-center gap-2 text-xs text-amber-50/80">
                    Baralho
                    <select
                      value={deckStyle}
                      onChange={(e) => setDeckStyle(e.target.value as DeckStyleId)}
                      className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs font-semibold text-white outline-none ring-amber-400/50 focus:ring"
                    >
                      {deckOptions.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="text-xs text-amber-50/70">Arraste as cartas para reordenar como preferir.</p>
                <Hand
                  cards={orderedMyHand}
                  onCardClick={handlePlay}
                  allowedCards={allowedCards}
                  disabled={!myTurn || state.status !== "playing" || !!loadingAction}
                  deckStyle={deckStyle}
                  enableReorder
                  order={handOrder}
                  onReorder={handleReorderHand}
                />
                <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-white/80">
                    Última rodada
                    {!showLastTrickOnTable && lastTrick.length === 0 && (
                      <span className="text-xs text-white/50">(ainda não jogada)</span>
                    )}
                    {showLastTrickOnTable && (
                      <span className="text-[10px] text-white/60">(aguardando próxima rodada)</span>
                    )}
                  </div>
                  {!showLastTrickOnTable && lastTrick.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1">
                      {lastTrick.map((entry, idx) => {
                        const p = state.players.find((pl) => pl.id === entry.playerId);
                        return (
                          <div
                            key={`${entry.card.id}-${idx}`}
                            className="flex flex-col items-center gap-1 text-[10px]"
                          >
                            <div className="scale-75 transform">
                              <Card card={entry.card} size="sm" deckStyle={deckStyle} disabled />
                            </div>
                            <span className="text-white/70">{p?.name ?? "?"}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-white/60">Sem vaza anterior.</p>
                  )}
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-100">
                  ❌ {error}
                </div>
              )}
              {info && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
                  ✓ {info}
                </div>
              )}
            </main>

            {/* Painel direito - Histórico e dicas */}
            <aside className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-xl">
                <h3 className="mb-3 text-lg font-bold">Informações</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between rounded-lg bg-black/20 px-3 py-2">
                    <span className="text-white/70">Status:</span>
                    <span className="font-semibold text-white">{gameStatusText()}</span>
                  </div>
                  <div className="flex justify-between rounded-lg bg-black/20 px-3 py-2">
                    <span className="text-white/70">Sala:</span>
                    <span className="font-semibold text-white">{lobbyId}</span>
                  </div>
                  <div className="flex justify-between rounded-lg bg-black/20 px-3 py-2">
                    <span className="text-white/70">Mão:</span>
                    <span className="font-semibold text-white">
                      {state.handNumber ?? 1}
                      {state.tempoLength ? ` / ${state.tempoLength}` : ""}
                    </span>
                  </div>
                  {dealerPlayer && (
                    <div className="flex justify-between rounded-lg bg-black/20 px-3 py-2">
                      <span className="text-white/70">Embaralha:</span>
                      <span className="font-semibold text-white">
                        {dealerPlayer.isBot ? "🤖 " : ""}
                        {dealerPlayer.name}
                      </span>
                    </div>
                  )}
                  {cutterPlayer && (
                    <div className="flex justify-between rounded-lg bg-black/20 px-3 py-2">
                      <span className="text-white/70">Corta:</span>
                      <span className="font-semibold text-white">
                        {cutterPlayer.isBot ? "🤖 " : ""}
                        {cutterPlayer.name}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between rounded-lg bg-black/20 px-3 py-2">
                    <span className="text-white/70">Seu Time:</span>
                    <span className="font-semibold text-amber-100">Time {getTeam(player)}</span>
                  </div>
                  {state.currentTrick.length > 0 && (
                    <div className="flex justify-between rounded-lg bg-black/20 px-3 py-2">
                      <span className="text-white/70">Naipe:</span>
                      <span className="font-semibold text-white">
                        {suitLabels[state.currentTrick[0].card.suit as Suit]}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between rounded-lg bg-black/20 px-3 py-2">
                    <span className="text-white/70">Truques (A/B):</span>
                    <span className="font-semibold text-white">
                      {(state.teamTricks?.A ?? 0)} / {(state.teamTricks?.B ?? 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-xl">
                <h3 className="mb-3 text-lg font-bold">Dicas</h3>
                <ul className="space-y-2 text-xs text-zinc-200/80">
                  <li className="flex gap-2">
                    <span className="text-amber-400">•</span>
                    <span>Siga o naipe da 1ª carta</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-amber-400">•</span>

              {hasBot && (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-lg font-bold">Velocidade do Bot</h3>
                    <span className="text-xs text-white/60">mín. 700ms</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <input
                      type="range"
                      min={700}
                      max={4000}
                      step={100}
                      value={botDelayInput}
                      onChange={(e) => setBotDelayInput(Number(e.target.value))}
                      onMouseUp={(e) => handleUpdateBotDelay(Number(e.currentTarget.value))}
                      onTouchEnd={(e) => handleUpdateBotDelay(Number(e.currentTarget.value))}
                      className="w-full accent-amber-400"
                    />
                    <div className="flex items-center justify-between text-xs text-white/70">
                      <span>Devagar</span>
                      <span className="font-semibold text-white">{botDelayInput} ms</span>
                      <span>Rápido</span>
                    </div>
                    <p className="text-xs text-white/60">
                      Define um tempo mínimo entre jogadas automáticas do bot.
                    </p>
                  </div>
                </div>
              )}
                    <span>Ordem: 3, 2, A, K, J, Q</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-amber-400">•</span>
                    <span>Pontuação é somada só ao fim da mão (dupla)</span>
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

