export type RoomState =
  | 'LOBBY'
  | 'ROUND_INTRO'
  | 'WAGER'
  | 'ANSWERING'
  | 'REVEAL_SEQUENCE'
  | 'LEADERBOARD'
  | 'GAME_OVER';

export type RoundModifierType =
  | 'NORMAL'
  | 'DOUBLE_POINTS'
  | 'SPEED_ROUND'
  | 'SPICY'
  | 'CLIMAO'
  | 'SHOT_PENALTY'
  | 'ALL_IN';

export type QuestionCategory =
  | 'FUNNY'
  | 'DAILY_LIFE'
  | 'ROMANCE'
  | 'SPICY'
  | 'CLIMAO'
  | 'FUTURO'
  | 'SOCIAL';

export const NON_SPICY_CATEGORIES: QuestionCategory[] = [
  'DAILY_LIFE',
  'FUNNY',
  'ROMANCE',
  'CLIMAO',
  'FUTURO',
  'SOCIAL',
];

export const REACTION_EMOJIS = ['😂', '😱', '🔥', '💀', '👏', '🥃'] as const;

export interface RoomConfig {
  totalRounds: number;
  answerTimeSeconds: number;
  speedRoundSeconds: number;
  revealDurationMsPerCouple: number;
  enableSpicy: boolean;
  enableDrinksMode: boolean;
  enableStreakBonus: boolean;
  enabledModifiers: RoundModifierType[];
  enabledCategories: QuestionCategory[];
  autoAdvanceLeaderboard: boolean;
  leaderboardDurationMs: number;
}

export const DEFAULT_ROOM_CONFIG: RoomConfig = {
  totalRounds: 10,
  answerTimeSeconds: 12,
  speedRoundSeconds: 5,
  revealDurationMsPerCouple: 2200,
  enableSpicy: true,
  enableDrinksMode: true,
  enableStreakBonus: true,
  enabledModifiers: [
    'NORMAL',
    'DOUBLE_POINTS',
    'SPEED_ROUND',
    'SPICY',
    'CLIMAO',
    'SHOT_PENALTY',
    'ALL_IN',
  ],
  enabledCategories: [
    'DAILY_LIFE',
    'FUNNY',
    'ROMANCE',
    'CLIMAO',
    'FUTURO',
    'SOCIAL',
  ],
  autoAdvanceLeaderboard: true,
  leaderboardDurationMs: 5500,
};

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: string;
  coupleId: string | null;
  isHost: boolean;
  isConnected: boolean;
  isBot: boolean;
}

export interface PublicCouple {
  id: string;
  name: string;
  playerIds: string[];
  score: number;
  currentStreak: number;
  maxStreak: number;
  correctCount: number;
  shotsTaken: number;
  totalResponseTimeMs: number;
  isBotCouple: boolean;
}

export interface Question {
  id: string;
  text: string;
  category: QuestionCategory;
  isSpicy: boolean;
}

export interface CoupleVoteDetail {
  playerId: string;
  playerName: string;
  chosenPlayerId: string | null;
  chosenLabel: string | null;
}

export interface CoupleRoundResult {
  coupleId: string;
  coupleName: string;
  matched: boolean;
  pointsDelta: number;
  streakBonusApplied: boolean;
  wagered: boolean;
  penaltyText: string | null;
  votes: CoupleVoteDetail[];
}

export interface LeaderboardEntry {
  coupleId: string;
  coupleName: string;
  score: number;
  rank: number;
  previousRank: number | null;
  lastRoundDelta: number;
  currentStreak: number;
  maxStreak: number;
  correctCount: number;
  avgResponseTimeMs: number;
  shotsTaken: number;
  avatars: string[];
}

export interface GameAward {
  id: string;
  emoji: string;
  title: string;
  coupleId: string;
  coupleName: string;
  statLabel: string;
}

export interface PublicRoundState {
  roundNumber: number;
  modifier: RoundModifierType;
  category: QuestionCategory;
  question: Question | null; // null during WAGER (only category shown)
  phaseStartedAt: number;
  answerStartsAt: number | null;
  phaseEndsAt: number;
  isPaused: boolean;
  pausedAt: number | null;
  votedPlayerIds: string[];
  myVotedTargetId: string | null;
  wagersByCoupleId: Record<string, boolean | null>; // only visible during WAGER/reveal
  results: CoupleRoundResult[];
  revealStepDurationMs: number;
}

export interface PublicRoomState {
  code: string;
  state: RoomState;
  config: RoomConfig;
  players: PublicPlayer[];
  couples: PublicCouple[];
  currentRound: PublicRoundState | null;
  leaderboard: LeaderboardEntry[];
  awards: GameAward[];
  totalRoundsPlanned: number;
  hostPlayerId: string | null;
}

export interface NetworkInfoResponse {
  port: number;
  lanUrls: string[];
}

// Client -> Server payloads
export interface RoomCreatePayload {
  playerName: string;
  avatar: string;
  deviceId?: string;
  config?: Partial<RoomConfig>;
}

export interface RoomJoinPayload {
  roomCode: string;
  playerName: string;
  avatar: string;
  deviceId?: string;
  sessionToken?: string;
}

export interface CoupleCreatePayload {
  coupleName?: string;
}

export interface CoupleJoinPayload {
  coupleId: string;
}

export interface RoomUpdateConfigPayload {
  config: Partial<RoomConfig>;
}

export interface BotAddPartnerPayload {
  coupleId: string;
}

export interface BotRemoveCouplePayload {
  coupleId: string;
}

export interface RoundSetWagerPayload {
  wager: boolean;
}

export interface RoundSubmitVotePayload {
  targetPlayerId: string;
}

export interface GameEndEarlyPayload {
  destination?: 'podium' | 'lobby';
}

export interface RoomReactionPayload {
  emoji: string;
}

export interface RoomReactionEvent {
  id: string;
  emoji: string;
  senderName: string;
}

// Server -> Client payloads
export interface SessionCreatedPayload {
  roomCode: string;
  playerId: string;
  sessionToken: string;
  serverTimeNow: number;
}

export interface RoomStateSyncPayload {
  room: PublicRoomState;
  serverTimeNow: number;
}

export interface ErrorNotificationPayload {
  code: string;
  message: string;
}

export const AVATAR_OPTIONS = [
  '😎', '😍', '🥰', '😂', '🔥', '👑',
  '🦊', '🐱', '🐶', '🐼', '🦋', '🦄',
  '🍕', '🍾', '🎉', '💫', '🌹', '⚡',
] as const;

export const MODIFIER_META: Record<
  RoundModifierType,
  {
    label: string;
    shortLabel: string;
    emoji: string;
    description: string;
    soberDescription?: string;
    color: string;
  }
> = {
  NORMAL: {
    label: 'Rodada Padrão',
    shortLabel: 'Padrão',
    emoji: '💕',
    description: 'Acerto vale +1 ponto',
    color: '#EC4899',
  },
  DOUBLE_POINTS: {
    label: 'Vale o Dobro!',
    shortLabel: '2x Pontos',
    emoji: '💎',
    description: 'Acerto vale +2 pontos!',
    color: '#F59E0B',
  },
  SPEED_ROUND: {
    label: 'Rodada Relâmpago',
    shortLabel: 'Relâmpago',
    emoji: '⚡',
    description: 'Só 5 segundos para pensar! Acerto vale +2 pts',
    color: '#06B6D4',
  },
  SPICY: {
    label: 'Rodada Picante',
    shortLabel: 'Picante +18',
    emoji: '🌶️',
    description: 'Pergunta quente do baralho +18! Acerto +1 pt',
    color: '#EF4444',
  },
  CLIMAO: {
    label: 'Rodada Climão',
    shortLabel: 'Climão',
    emoji: '😬',
    description: 'Pergunta capciosa pra testar a paz do casal! Acerto +1 pt',
    color: '#F97316',
  },
  SHOT_PENALTY: {
    label: 'Valendo um Shot!',
    shortLabel: 'Shot!',
    emoji: '🥃',
    description: 'Quem errar paga um shot ou gole!',
    soberDescription: 'Quem errar paga uma prenda divertida!',
    color: '#A855F7',
  },
  ALL_IN: {
    label: 'Aposta de Risco',
    shortLabel: 'All-In',
    emoji: '🎲',
    description: 'Apostem dobrado: acerto +2 pts, erro -1 pt!',
    color: '#10B981',
  },
};

export const CATEGORY_LABELS: Record<QuestionCategory, { label: string; emoji: string }> = {
  DAILY_LIFE: { label: 'Cotidiano', emoji: '🏠' },
  FUNNY: { label: 'Engraçada', emoji: '😂' },
  ROMANCE: { label: 'Romance', emoji: '❤️' },
  SPICY: { label: 'Picante +18', emoji: '🌶️' },
  CLIMAO: { label: 'Climão', emoji: '😬' },
  FUTURO: { label: 'Dinheiro & Futuro', emoji: '💸' },
  SOCIAL: { label: 'Rolê & Amigos', emoji: '🍻' },
};
