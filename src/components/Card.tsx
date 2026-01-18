import { Card as CardType, Suit } from "@/lib/tressette/types";

export type DeckStyleId =
  | "139"
  | "classic"
  | "midnight"
  | "baralho"
  | "baralho1"
  | "baralho2"
  | "baralho3"
  | "piacentine"
  | "siciliane";

interface CardProps {
  card: CardType;
  onClick?: () => void;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  faceDown?: boolean;
  highlight?: boolean;
  deckStyle?: DeckStyleId;
}

type PipPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "mid-left"
  | "center"
  | "mid-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"
  | "center-large";

const pipPositionClasses: Record<PipPosition, string> = {
  "top-left": "top-3 left-3",
  "top-center": "top-3 left-1/2 -translate-x-1/2",
  "top-right": "top-3 right-3",
  "mid-left": "top-1/2 -translate-y-1/2 left-3",
  center: "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
  "mid-right": "top-1/2 -translate-y-1/2 right-3",
  "bottom-left": "bottom-3 left-3",
  "bottom-center": "bottom-3 left-1/2 -translate-x-1/2",
  "bottom-right": "bottom-3 right-3",
  "center-large": "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
};

const pipLayouts: Record<CardType["rank"], PipPosition[]> = {
  ace: ["center-large"],
  "2": ["top-center", "bottom-center"],
  "3": ["top-center", "center", "bottom-center"],
  "4": ["top-left", "top-right", "bottom-left", "bottom-right"],
  "5": ["top-left", "top-right", "center", "bottom-left", "bottom-right"],
  "6": ["top-left", "top-right", "mid-left", "mid-right", "bottom-left", "bottom-right"],
  "7": [
    "top-left",
    "top-right",
    "mid-left",
    "mid-right",
    "center",
    "bottom-left",
    "bottom-right",
  ],
  jack: [],
  queen: [],
  king: [],
};

const faceLabels: Record<"jack" | "queen" | "king", string> = {
  jack: "Valete",
  queen: "Dama",
  king: "Rei",
};

type SuitStyle = { symbol: string; color: string; accent: string; gradient: string };

type DeckTheme = {
  name: string;
  frontGradient: string;
  border: string;
  backGradient: string;
  backPattern: string;
  faceLabelTone?: string;
  panelBg?: string;
  panelBorder?: string;
  suits: Record<CardType["suit"], SuitStyle>;
};

const deckThemes: Record<DeckStyleId, DeckTheme> = {
  "139": {
    name: "Baralho 139",
    frontGradient: "from-amber-50 via-white to-amber-100",
    border: "border-amber-200",
    backGradient: "from-red-900 via-red-950 to-black",
    backPattern: "bg-amber-200/70",
    faceLabelTone: "text-amber-600",
    panelBg: "bg-amber-50/90",
    panelBorder: "border border-amber-400/80",
    suits: {
      hearts: { symbol: "♥", color: "text-red-700", accent: "text-red-600", gradient: "from-amber-50" },
      diamonds: { symbol: "♦", color: "text-red-700", accent: "text-red-500", gradient: "from-amber-50" },
      clubs: { symbol: "♣", color: "text-emerald-900", accent: "text-emerald-800", gradient: "from-lime-50" },
      spades: { symbol: "♠", color: "text-stone-900", accent: "text-stone-800", gradient: "from-slate-100" },
    },
  },
  classic: {
    name: "Clássico Azul",
    frontGradient: "from-white via-sky-50 to-white",
    border: "border-sky-200",
    backGradient: "from-sky-900 via-sky-800 to-slate-900",
    backPattern: "bg-white/80",
    faceLabelTone: "text-sky-600",
    suits: {
      hearts: { symbol: "♥", color: "text-rose-700", accent: "text-rose-600", gradient: "from-sky-50" },
      diamonds: { symbol: "♦", color: "text-rose-700", accent: "text-rose-600", gradient: "from-sky-50" },
      clubs: { symbol: "♣", color: "text-emerald-900", accent: "text-emerald-700", gradient: "from-sky-50" },
      spades: { symbol: "♠", color: "text-slate-900", accent: "text-slate-800", gradient: "from-sky-50" },
    },
  },
  midnight: {
    name: "Noite Minimalista",
    frontGradient: "from-slate-900 via-slate-800 to-slate-900",
    border: "border-slate-600",
    backGradient: "from-gray-900 via-black to-slate-900",
    backPattern: "bg-emerald-200/70",
    faceLabelTone: "text-emerald-300",
    suits: {
      hearts: { symbol: "♥", color: "text-rose-300", accent: "text-rose-200", gradient: "from-slate-800" },
      diamonds: { symbol: "♦", color: "text-rose-300", accent: "text-rose-200", gradient: "from-slate-800" },
      clubs: { symbol: "♣", color: "text-emerald-200", accent: "text-emerald-100", gradient: "from-slate-800" },
      spades: { symbol: "♠", color: "text-white", accent: "text-slate-100", gradient: "from-slate-800" },
    },
  },
  baralho: {
    name: "Baralho (assets)",
    frontGradient: "from-white via-slate-50 to-white",
    border: "border-slate-200",
    backGradient: "from-slate-200 via-slate-300 to-white",
    backPattern: "bg-slate-500/60",
    faceLabelTone: "text-slate-600",
    panelBg: "bg-white/80",
    panelBorder: "border border-slate-300",
    suits: {
      hearts: { symbol: "♥", color: "text-red-700", accent: "text-red-600", gradient: "from-white" },
      diamonds: { symbol: "♦", color: "text-red-700", accent: "text-red-600", gradient: "from-white" },
      clubs: { symbol: "♣", color: "text-emerald-900", accent: "text-emerald-800", gradient: "from-white" },
      spades: { symbol: "♠", color: "text-black", accent: "text-slate-900", gradient: "from-white" },
    },
  },
  baralho1: {
    name: "Baralho 1 (assets)",
    frontGradient: "from-white via-slate-50 to-white",
    border: "border-slate-200",
    backGradient: "from-slate-200 via-slate-300 to-white",
    backPattern: "bg-slate-500/60",
    faceLabelTone: "text-slate-600",
    panelBg: "bg-white/80",
    panelBorder: "border border-slate-300",
    suits: {
      hearts: { symbol: "♥", color: "text-red-700", accent: "text-red-600", gradient: "from-white" },
      diamonds: { symbol: "♦", color: "text-red-700", accent: "text-red-600", gradient: "from-white" },
      clubs: { symbol: "♣", color: "text-emerald-900", accent: "text-emerald-800", gradient: "from-white" },
      spades: { symbol: "♠", color: "text-black", accent: "text-slate-900", gradient: "from-white" },
    },
  },
  baralho2: {
    name: "Baralho 2 (assets)",
    frontGradient: "from-white via-slate-50 to-white",
    border: "border-slate-200",
    backGradient: "from-slate-200 via-slate-300 to-white",
    backPattern: "bg-slate-500/60",
    faceLabelTone: "text-slate-600",
    panelBg: "bg-white/80",
    panelBorder: "border border-slate-300",
    suits: {
      hearts: { symbol: "♥", color: "text-red-700", accent: "text-red-600", gradient: "from-white" },
      diamonds: { symbol: "♦", color: "text-red-700", accent: "text-red-600", gradient: "from-white" },
      clubs: { symbol: "♣", color: "text-emerald-900", accent: "text-emerald-800", gradient: "from-white" },
      spades: { symbol: "♠", color: "text-black", accent: "text-slate-900", gradient: "from-white" },
    },
  },
  baralho3: {
    name: "Baralho 3 (assets)",
    frontGradient: "from-white via-slate-50 to-white",
    border: "border-slate-200",
    backGradient: "from-slate-200 via-slate-300 to-white",
    backPattern: "bg-slate-500/60",
    faceLabelTone: "text-slate-600",
    panelBg: "bg-white/80",
    panelBorder: "border border-slate-300",
    suits: {
      hearts: { symbol: "♥", color: "text-red-700", accent: "text-red-600", gradient: "from-white" },
      diamonds: { symbol: "♦", color: "text-red-700", accent: "text-red-600", gradient: "from-white" },
      clubs: { symbol: "♣", color: "text-emerald-900", accent: "text-emerald-800", gradient: "from-white" },
      spades: { symbol: "♠", color: "text-black", accent: "text-slate-900", gradient: "from-white" },
    },
  },
  piacentine: {
    name: "Piacentine (assets)",
    frontGradient: "from-white via-slate-50 to-white",
    border: "border-slate-200",
    backGradient: "from-slate-200 via-slate-300 to-white",
    backPattern: "bg-slate-500/60",
    faceLabelTone: "text-slate-600",
    panelBg: "bg-white/80",
    panelBorder: "border border-slate-300",
    suits: {
      hearts: { symbol: "♥", color: "text-red-700", accent: "text-red-600", gradient: "from-white" },
      diamonds: { symbol: "♦", color: "text-red-700", accent: "text-red-600", gradient: "from-white" },
      clubs: { symbol: "♣", color: "text-emerald-900", accent: "text-emerald-800", gradient: "from-white" },
      spades: { symbol: "♠", color: "text-black", accent: "text-slate-900", gradient: "from-white" },
    },
  },
  siciliane: {
    name: "Siciliane (assets)",
    frontGradient: "from-white via-slate-50 to-white",
    border: "border-slate-200",
    backGradient: "from-slate-200 via-slate-300 to-white",
    backPattern: "bg-slate-500/60",
    faceLabelTone: "text-slate-600",
    panelBg: "bg-white/80",
    panelBorder: "border border-slate-300",
    suits: {
      hearts: { symbol: "♥", color: "text-red-700", accent: "text-red-600", gradient: "from-white" },
      diamonds: { symbol: "♦", color: "text-red-700", accent: "text-red-600", gradient: "from-white" },
      clubs: { symbol: "♣", color: "text-emerald-900", accent: "text-emerald-800", gradient: "from-white" },
      spades: { symbol: "♠", color: "text-black", accent: "text-slate-900", gradient: "from-white" },
    },
  },
};

const rankBadge: Record<CardType["rank"], string> = {
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5",
  "6": "6",
  "7": "7",
  ace: "A",
  king: "K",
  queen: "Q",
  jack: "J",
};

const sizeClasses = {
  sm: "w-16 h-24",
  md: "w-20 h-32",
  lg: "w-24 h-36",
};

const assetSuitCode: Record<Suit, string> = {
  spades: "S",
  hearts: "H",
  diamonds: "D",
  clubs: "C",
};

const assetRankCode: Record<CardType["rank"], string> = {
  "3": "3",
  "2": "2",
  ace: "A",
  king: "K",
  queen: "Q",
  jack: "J",
  "7": "7",
  "6": "6",
  "5": "5",
  "4": "4",
};

const assetFolders: Partial<Record<DeckStyleId, string>> = {
  baralho: "baralho",
  baralho1: "baralho1",
  baralho2: "baralho2",
  baralho3: "baralho3",
  piacentine: "piacentine",
  siciliane: "siciliane",
};

const getAssetPath = (card: CardType, deckStyle: DeckStyleId): string | null => {
  const folder = assetFolders[deckStyle];
  if (!folder) return null;
  const suitCode = assetSuitCode[card.suit];
  const rankCode = assetRankCode[card.rank];
  if (!suitCode || !rankCode) return null;
  return `/cards/${folder}/${suitCode}-${rankCode}.svg`;
};

export default function Card({
  card,
  onClick,
  disabled = false,
  size = "md",
  faceDown = false,
  highlight = false,
  deckStyle = "baralho",
}: CardProps) {
  const theme = deckThemes[deckStyle] ?? deckThemes["139"];
  const suit = theme.suits[card.suit];
  const surfaceGradient = theme.frontGradient || `${suit.gradient} to-white`;
  const faceTone = theme.faceLabelTone ?? "text-zinc-400";
  const assetPath = getAssetPath(card, deckStyle);
  const useAsset = !!assetPath;

  const handleClick = () => {
    if (!disabled && onClick) {
      onClick();
    }
  };

  if (faceDown) {
    return (
      <div
        className={`${sizeClasses[size]} relative rounded-xl border-2 ${theme.border} bg-gradient-to-br ${theme.backGradient} shadow-lg`}
      >
        <div className="absolute inset-0 grid grid-cols-4 gap-1 p-2 opacity-40">
          {Array.from({ length: 16 }).map((_, idx) => (
            <div key={idx} className={`h-2 w-2 rounded-full ${theme.backPattern}`} />
          ))}
        </div>
      </div>
    );
  }
  const isFaceCard = card.rank === "jack" || card.rank === "queen" || card.rank === "king";
  const faceLabel = isFaceCard ? faceLabels[card.rank as "jack" | "queen" | "king"] : null;
  const pips = pipLayouts[card.rank] ?? [];

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      className={`${sizeClasses[size]} relative overflow-hidden rounded-2xl border-2 ${
        useAsset ? "bg-white" : `bg-gradient-to-br ${surfaceGradient}`
      } ${theme.border} shadow-lg transition-all ${
        disabled
          ? "cursor-not-allowed border-gray-300 opacity-60"
          : "hover:-translate-y-1 hover:border-amber-300"
      } ${highlight ? "ring-2 ring-amber-400" : ""}`}
    >
      {!useAsset && <div className="absolute inset-0 rounded-2xl border border-white/60" />}

      {assetPath ? (
        <img
          src={assetPath}
          alt={`${rankBadge[card.rank]} de ${card.suit}`}
          className="absolute inset-0 h-full w-full object-contain"
          draggable={false}
        />
      ) : (
        <>
          <div className="absolute inset-0 p-2">
            <div className="flex flex-col items-center text-xs font-bold">
              <span className={`${suit.color} text-base leading-none`}>{rankBadge[card.rank]}</span>
              <span className={`${suit.color} text-lg leading-none`}>{suit.symbol}</span>
            </div>
            <div className="absolute bottom-2 right-2 rotate-180 text-xs font-bold text-zinc-400">
              <div className={suit.color}>{rankBadge[card.rank]}</div>
              <div className={suit.color}>{suit.symbol}</div>
            </div>
          </div>

          {theme.panelBg && (
            <div
              className={`absolute inset-3 rounded-xl ${theme.panelBg} ${theme.panelBorder ?? ""}`}
              aria-hidden
            />
          )}

          <div className="absolute inset-0 px-3 py-2">
            {isFaceCard ? (
              <div className="flex h-full flex-col items-center justify-center gap-2">
                <span className={`text-5xl font-black ${suit.accent}`}>{rankBadge[card.rank]}</span>
                <span className={`text-3xl ${suit.color}`}>{suit.symbol}</span>
                <span className={`text-[10px] uppercase tracking-[0.3em] ${faceTone}`}>{faceLabel}</span>
              </div>
            ) : (
              pips.map((position, idx) => (
                <span
                  key={`${card.id}-${idx}`}
                  className={`absolute text-2xl ${suit.color} ${pipPositionClasses[position]}`}
                >
                  {suit.symbol}
                </span>
              ))
            )}
          </div>
        </>
      )}
    </button>
  );
}
