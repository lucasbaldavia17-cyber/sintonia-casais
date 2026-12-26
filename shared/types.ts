export type RoomState =
  | 'LOBBY'
  | 'ROUND_INTRO'
  | 'WAGER'
  | 'ANSWERING'
  | 'REVEAL_SEQUENCE'
  | 'TABLE_VETO'
  | 'LEADERBOARD'
  | 'GAME_OVER';

export type RoundModifierType =
  | 'NORMAL'
  | 'DOUBLE_POINTS'
  | 'SPEED_ROUND'
  | 'SPICY'
  | 'CLIMAO'
  | 'SHOT_PENALTY'
  | 'ALL_IN'
  | 'MULTIPLE_CHOICE'
  | 'CROWD_COUPLE'
  | 'STEAL_POINTS'
  | 'SCALE_1_5'
  | 'FASTEST_MATCH';

export type QuestionCategory =
  | 'FUNNY'
  | 'DAILY_LIFE'
  | 'ROMANCE'
  | 'SPICY'
  | 'CLIMAO'
  | 'FUTURO'
  | 'SOCIAL'
  | 'CUSTOM'
  | 'MULTI_CHOICE'
  | 'GROUP'
  | 'SCALE';

export const NON_SPICY_CATEGORIES: QuestionCategory[] = [
  'DAILY_LIFE',
  'FUNNY',
  'ROMANCE',
  'CLIMAO',
  'FUTURO',
  'SOCIAL',
];

export const ALL_SPECIAL_MODIFIERS: RoundModifierType[] = [
  'DOUBLE_POINTS',
  'SPEED_ROUND',
  'SPICY',
  'CLIMAO',
  'SHOT_PENALTY',
  'ALL_IN',
  'MULTIPLE_CHOICE',
  'CROWD_COUPLE',
  'STEAL_POINTS',
  'SCALE_1_5',
  'FASTEST_MATCH',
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
  enablePowerUps: boolean;
  enableCustomQuestions: boolean;
  enableSuddenDeath: boolean;
  enableTableVeto: boolean;
  enabledModifiers: RoundModifierType[];
  enabledCategories: QuestionCategory[];
  autoAdvanceLeaderboard: boolean;
  leaderboardDurationMs: number;
}

export const DEFAULT_ROOM_CONFIG: RoomConfig = {
  totalRounds: 12,
  answerTimeSeconds: 30,
  speedRoundSeconds: 6,
  revealDurationMsPerCouple: 2200,
  enableSpicy: true,
  enableDrinksMode: true,
  enableStreakBonus: true,
  enablePowerUps: true,
  enableCustomQuestions: true,
  enableSuddenDeath: true,
  enableTableVeto: true,
  enabledModifiers: [
    'NORMAL',
    'DOUBLE_POINTS',
    'SPEED_ROUND',
    'SPICY',
    'CLIMAO',
    'SHOT_PENALTY',
    'ALL_IN',
    'MULTIPLE_CHOICE',
    'CROWD_COUPLE',
    'STEAL_POINTS',
    'SCALE_1_5',
    'FASTEST_MATCH',
  ],
  enabledCategories: [...NON_SPICY_CATEGORIES],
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
  shieldAvailable: boolean;
  doubleCardAvailable: boolean;
  vetoAvailable: boolean;
}

export interface Question {
  id: string;
  text: string;
  category: QuestionCategory;
  isSpicy: boolean;
  options?: string[];
  scaleMinLabel?: string;
  scaleMaxLabel?: string;
  isCustom?: boolean;
  roastPenalty?: boolean;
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
  fastestBonusApplied?: boolean;
  avgResponseTimeMs?: number;
  shieldSaved?: boolean;
  doubleCardApplied?: boolean;
  stolenFrom?: boolean;
  stolePoint?: boolean;
  scaleDiff?: number | null;
  vetoApproved?: boolean;
  canRequestVeto?: boolean;
}

export interface PublicTableVeto {
  coupleId: string;
  coupleName: string;
  votesCount: number;
  eligibleJudgesCount: number;
  myVote: boolean | null;
  verdict: 'APPROVED' | 'REJECTED' | null;
  approveCount: number;
  rejectCount: number;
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
  isSuddenDeath: boolean;
  eligibleCoupleIds: string[] | null;
  activePowerUpsByCoupleId: Record<string, { shield: boolean; doubleCard: boolean }>;
  crowdTopCoupleIds: string[];
  crowdVoteCounts: Record<string, number>;
  crowdPenaltyText: string | null;
  activeVeto: PublicTableVeto | null;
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
  customQuestionsCount: number;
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

export interface RoomAddCustomQuestionPayload {
  text: string;
}

export interface RoomWatchTvPayload {
  roomCode: string;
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

export interface RoundUsePowerUpPayload {
  type: 'SHIELD' | 'DOUBLE';
}

export interface RoundRequestVetoPayload {
  coupleId?: string;
}

export interface RoundVoteVetoPayload {
  approve: boolean;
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
    description: 'Só 6 segundos para pensar! Acerto vale +2 pts',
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
  MULTIPLE_CHOICE: {
    label: '4 Opções em Sintonia',
    shortLabel: '4 Opções',
    emoji: '🎯',
    description: 'Escolham a mesma opção entre 4 alternativas! Match +2 pts',
    color: '#3B82F6',
  },
  CROWD_COUPLE: {
    label: 'Qual Casal da Sala?',
    shortLabel: 'Qual Casal?',
    emoji: '🏆',
    description: 'Votem no casal que mais combina! Acertar a maioria dá +1 pt cada',
    color: '#EAB308',
  },
  STEAL_POINTS: {
    label: 'Rouba-Pontos!',
    shortLabel: 'Rouba-Pts',
    emoji: '🏴‍☠️',
    description: 'Acertou? +2 pts! E se o líder errar, perde 1 ponto!',
    color: '#DC2626',
  },
  SCALE_1_5: {
    label: 'Termômetro 1 a 5',
    shortLabel: 'Nota 1-5',
    emoji: '🌡️',
    description: 'Nota exata +2 pts • Diferença de 1 ponto = +1 pt!',
    color: '#14B8A6',
  },
  FASTEST_MATCH: {
    label: 'Gatilho Mais Rápido',
    shortLabel: 'Mais Rápido',
    emoji: '🔫',
    description: 'Acerto +1 pt • Casal mais rápido a dar Match leva +1 extra!',
    color: '#8B5CF6',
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
  CUSTOM: { label: 'Pergunta da Galera', emoji: '💌' },
  MULTI_CHOICE: { label: '4 Opções', emoji: '🎯' },
  GROUP: { label: 'Qual Casal?', emoji: '🏆' },
  SCALE: { label: 'Termômetro 1-5', emoji: '🌡️' },
};

export const CONFIG_PRESETS: {
  id: string;
  label: string;
  emoji: string;
  desc: string;
  config: Partial<RoomConfig>;
}[] = [
  {
    id: 'full',
    label: 'Completo',
    emoji: '🎉',
    desc: 'Todas as 11 dinâmicas + poderes',
    config: {
      totalRounds: 12,
      enableSpicy: true,
      enableDrinksMode: true,
      enableStreakBonus: true,
      enablePowerUps: true,
      enableCustomQuestions: true,
      enableSuddenDeath: true,
      enableTableVeto: true,
      enabledModifiers: ['NORMAL', ...ALL_SPECIAL_MODIFIERS],
    },
  },
  {
    id: 'classic',
    label: 'Clássico',
    emoji: '💕',
    desc: 'Rápido, leve e sem +18',
    config: {
      totalRounds: 10,
      enableSpicy: false,
      enableDrinksMode: false,
      enableStreakBonus: true,
      enablePowerUps: false,
      enableCustomQuestions: true,
      enableSuddenDeath: true,
      enableTableVeto: false,
      enabledModifiers: ['NORMAL', 'DOUBLE_POINTS', 'MULTIPLE_CHOICE', 'SCALE_1_5', 'FASTEST_MATCH'],
    },
  },
  {
    id: 'chaos',
    label: '+18 & Caos',
    emoji: '🌶️',
    desc: 'Picante, climão, shots e sabotagem',
    config: {
      totalRounds: 12,
      enableSpicy: true,
      enableDrinksMode: true,
      enableStreakBonus: true,
      enablePowerUps: true,
      enableCustomQuestions: true,
      enableSuddenDeath: true,
      enableTableVeto: true,
      enabledModifiers: [
        'NORMAL',
        'SPICY',
        'CLIMAO',
        'SHOT_PENALTY',
        'STEAL_POINTS',
        'ALL_IN',
        'CROWD_COUPLE',
        'SPEED_ROUND',
      ],
    },
  },
];
