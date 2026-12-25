import crypto from 'crypto';
import {
  ALL_SPECIAL_MODIFIERS,
  CoupleRoundResult,
  DEFAULT_ROOM_CONFIG,
  GameAward,
  LeaderboardEntry,
  NON_SPICY_CATEGORIES,
  PublicCouple,
  PublicPlayer,
  PublicRoomState,
  PublicRoundState,
  PublicTableVeto,
  Question,
  QuestionCategory,
  RoomConfig,
  RoomState,
  RoundModifierType,
} from '../../../shared/types';
import {
  DRINK_PENALTIES,
  GROUP_QUESTIONS,
  MULTI_CHOICE_QUESTIONS,
  QUESTIONS,
  SCALE_QUESTIONS,
  SOBER_PENALTIES,
} from '../data/questions';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const READ_LOCK_MS = 2000;
export const INTRO_DURATION_MS = 2600;
export const WAGER_DURATION_MS = 6000;
export const VETO_DURATION_MS = 8500;
export const SUDDEN_DEATH_SECONDS = 6;
export const MAX_SUDDEN_DEATH_ROUNDS = 3;

const BOT_NAMES = [
  'Lia', 'Pedro', 'Bia', 'Rafael', 'Camila', 'Thiago', 'Gabi', 'Bruno',
];
const BOT_AVATARS = ['🦊', '🐼', '🦋', '😎', '🔥', '💫', '🐶', '🐱'];

export interface InternalPlayer {
  id: string;
  sessionToken: string;
  deviceId: string | null;
  socketId: string | null;
  name: string;
  avatar: string;
  coupleId: string | null;
  isHost: boolean;
  isConnected: boolean;
  isBot: boolean;
  disconnectedAt: number | null;
}

export interface InternalCouple {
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
  previousRank: number | null;
  lastRoundDelta: number;
  shieldAvailable: boolean;
  doubleCardAvailable: boolean;
  vetoAvailable: boolean;
}

export interface InternalVote {
  playerId: string;
  targetPlayerId: string; // playerId | optionIndex ('0'..'3') | scale ('1'..'5') | coupleId
  answeredAtMs: number; // relative to answerStartsAt (clamped >= 0)
}

export interface InternalTableVeto {
  coupleId: string;
  coupleName: string;
  votesByPlayerId: Record<string, boolean>;
  verdict: 'APPROVED' | 'REJECTED' | null;
  approveCount: number;
  rejectCount: number;
  previousStreakBeforeMiss: number;
  hadPenaltyApplied: boolean;
}

export interface InternalRoundState {
  roundNumber: number;
  modifier: RoundModifierType;
  question: Question;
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
  activeVeto: InternalTableVeto | null;
  previousStreaksByCoupleId: Record<string, number>;
  votesByPlayerId: Record<string, InternalVote>;
  wagersByCoupleId: Record<string, boolean | null>;
  results: CoupleRoundResult[];
}

export interface CustomQuestionEntry {
  question: Question;
  authorPlayerId: string;
}

export interface Room {
  code: string;
  state: RoomState;
  config: RoomConfig;
  players: Map<string, InternalPlayer>;
  couples: Map<string, InternalCouple>;
  customQuestions: CustomQuestionEntry[];
  usedQuestionIds: Set<string>;
  roundSchedule: RoundModifierType[];
  suddenDeathCount: number;
  currentRound: InternalRoundState | null;
  awards: GameAward[];
  createdAt: number;
  lastActivityAt: number;
  botCounter: number;
}

function randomId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function generateRoomCode(existingCodes: Set<string>): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
    }
    if (!existingCodes.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 6);
}

function sanitizeName(raw: string, fallback: string): string {
  const trimmed = (raw || '').trim().replace(/\s+/g, ' ').slice(0, 20);
  return trimmed.length > 0 ? trimmed : fallback;
}

function sanitizeDeviceId(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim().slice(0, 80);
  return trimmed.length >= 6 ? trimmed : null;
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function sanitizeConfig(
  base: RoomConfig,
  patch?: Partial<RoomConfig>
): RoomConfig {
  if (!patch) {
    return {
      ...base,
      enabledModifiers: [...base.enabledModifiers],
      enabledCategories: [...base.enabledCategories],
    };
  }

  const allowedModifiers: RoundModifierType[] = ['NORMAL', ...ALL_SPECIAL_MODIFIERS];

  const totalRounds = clampNumber(patch.totalRounds ?? base.totalRounds, 3, 20);
  const answerTimeSeconds = clampNumber(
    patch.answerTimeSeconds ?? base.answerTimeSeconds,
    6,
    60
  );
  const speedRoundSeconds = clampNumber(
    patch.speedRoundSeconds ?? base.speedRoundSeconds,
    4,
    10
  );
  const revealDurationMsPerCouple = clampNumber(
    patch.revealDurationMsPerCouple ?? base.revealDurationMsPerCouple,
    1200,
    4000
  );
  const leaderboardDurationMs = clampNumber(
    patch.leaderboardDurationMs ?? base.leaderboardDurationMs,
    3000,
    12000
  );

  const enableSpicy =
    typeof patch.enableSpicy === 'boolean' ? patch.enableSpicy : base.enableSpicy;
  const enableDrinksMode =
    typeof patch.enableDrinksMode === 'boolean'
      ? patch.enableDrinksMode
      : base.enableDrinksMode;
  const enableStreakBonus =
    typeof patch.enableStreakBonus === 'boolean'
      ? patch.enableStreakBonus
      : base.enableStreakBonus;
  const enablePowerUps =
    typeof patch.enablePowerUps === 'boolean' ? patch.enablePowerUps : base.enablePowerUps;
  const enableCustomQuestions =
    typeof patch.enableCustomQuestions === 'boolean'
      ? patch.enableCustomQuestions
      : base.enableCustomQuestions;
  const enableSuddenDeath =
    typeof patch.enableSuddenDeath === 'boolean'
      ? patch.enableSuddenDeath
      : base.enableSuddenDeath;
  const enableTableVeto =
    typeof patch.enableTableVeto === 'boolean'
      ? patch.enableTableVeto
      : base.enableTableVeto;
  const autoAdvanceLeaderboard =
    typeof patch.autoAdvanceLeaderboard === 'boolean'
      ? patch.autoAdvanceLeaderboard
      : base.autoAdvanceLeaderboard;

  let enabledModifiers = Array.isArray(patch.enabledModifiers)
    ? Array.from(
        new Set(
          patch.enabledModifiers.filter((m): m is RoundModifierType =>
            allowedModifiers.includes(m)
          )
        )
      )
    : [...base.enabledModifiers];

  if (!enabledModifiers.includes('NORMAL')) {
    enabledModifiers.unshift('NORMAL');
  }
  if (!enableSpicy) {
    enabledModifiers = enabledModifiers.filter((m) => m !== 'SPICY');
  }

  let enabledCategories = Array.isArray(patch.enabledCategories)
    ? Array.from(
        new Set(
          patch.enabledCategories.filter((c): c is QuestionCategory =>
            NON_SPICY_CATEGORIES.includes(c)
          )
        )
      )
    : [...base.enabledCategories];

  if (enabledCategories.length === 0) {
    enabledCategories = [...NON_SPICY_CATEGORIES];
  }

  return {
    totalRounds,
    answerTimeSeconds,
    speedRoundSeconds,
    revealDurationMsPerCouple,
    enableSpicy,
    enableDrinksMode,
    enableStreakBonus,
    enablePowerUps,
    enableCustomQuestions,
    enableSuddenDeath,
    enableTableVeto,
    enabledModifiers,
    enabledCategories,
    autoAdvanceLeaderboard,
    leaderboardDurationMs,
  };
}

export function createRoom(
  code: string,
  hostName: string,
  hostAvatar: string,
  socketId: string,
  configPatch?: Partial<RoomConfig>,
  now: number = Date.now(),
  deviceId?: string
): { room: Room; host: InternalPlayer } {
  const config = sanitizeConfig(DEFAULT_ROOM_CONFIG, configPatch);
  const host: InternalPlayer = {
    id: randomId('p'),
    sessionToken: crypto.randomBytes(16).toString('hex'),
    deviceId: sanitizeDeviceId(deviceId),
    socketId,
    name: sanitizeName(hostName, 'Host'),
    avatar: hostAvatar || '😎',
    coupleId: null,
    isHost: true,
    isConnected: true,
    isBot: false,
    disconnectedAt: null,
  };

  const room: Room = {
    code,
    state: 'LOBBY',
    config,
    players: new Map([[host.id, host]]),
    couples: new Map(),
    customQuestions: [],
    usedQuestionIds: new Set(),
    roundSchedule: [],
    suddenDeathCount: 0,
    currentRound: null,
    awards: [],
    createdAt: now,
    lastActivityAt: now,
    botCounter: 0,
  };

  return { room, host };
}

export function joinOrReconnectPlayer(
  room: Room,
  playerName: string,
  avatar: string,
  socketId: string,
  sessionToken?: string,
  now: number = Date.now(),
  deviceId?: string
): { player: InternalPlayer; reconnected: boolean; previousSocketId: string | null } {
  room.lastActivityAt = now;
  const cleanDeviceId = sanitizeDeviceId(deviceId);

  let existing: InternalPlayer | undefined;
  if (sessionToken) {
    for (const candidate of room.players.values()) {
      if (!candidate.isBot && candidate.sessionToken === sessionToken) {
        existing = candidate;
        break;
      }
    }
  }
  if (!existing && cleanDeviceId) {
    for (const candidate of room.players.values()) {
      if (!candidate.isBot && candidate.deviceId && candidate.deviceId === cleanDeviceId) {
        existing = candidate;
        break;
      }
    }
  }

  if (existing) {
    const previousSocketId = existing.socketId;
    existing.socketId = socketId;
    existing.isConnected = true;
    existing.disconnectedAt = null;
    if (!existing.deviceId && cleanDeviceId) {
      existing.deviceId = cleanDeviceId;
    }
    return { player: existing, reconnected: true, previousSocketId };
  }

  const player: InternalPlayer = {
    id: randomId('p'),
    sessionToken: crypto.randomBytes(16).toString('hex'),
    deviceId: cleanDeviceId,
    socketId,
    name: sanitizeName(playerName, `Jogador ${room.players.size + 1}`),
    avatar: avatar || '😍',
    coupleId: null,
    isHost: false,
    isConnected: true,
    isBot: false,
    disconnectedAt: null,
  };

  room.players.set(player.id, player);
  return { player, reconnected: false, previousSocketId: null };
}

export function removePlayerFromLobby(
  room: Room,
  playerId: string
): boolean {
  if (room.state !== 'LOBBY') return false;
  const player = room.players.get(playerId);
  if (!player) return false;
  leaveCouple(room, playerId);
  room.players.delete(playerId);
  migrateHostIfNeeded(room);
  room.lastActivityAt = Date.now();
  return true;
}

export function addCustomQuestion(
  room: Room,
  playerId: string,
  rawText: string
): { ok: true; count: number } | { ok: false; error: string } {
  if (room.state !== 'LOBBY') {
    return { ok: false, error: 'Envie perguntas da galera apenas no Lobby.' };
  }
  if (!room.config.enableCustomQuestions) {
    return { ok: false, error: 'A Caixa Secreta está desativada nesta sala.' };
  }
  const player = room.players.get(playerId);
  if (!player) return { ok: false, error: 'Jogador não encontrado.' };

  const text = (rawText || '').trim().replace(/\s+/g, ' ').slice(0, 140);
  if (text.length < 8) {
    return { ok: false, error: 'Escreva uma pergunta com pelo menos 8 caracteres.' };
  }
  const byPlayer = room.customQuestions.filter((q) => q.authorPlayerId === playerId).length;
  if (byPlayer >= 2) {
    return { ok: false, error: 'Você já enviou 2 perguntas para a Caixa Secreta!' };
  }
  if (room.customQuestions.length >= 16) {
    return { ok: false, error: 'A Caixa Secreta já atingiu o limite de 16 perguntas.' };
  }

  room.customQuestions.push({
    authorPlayerId: playerId,
    question: {
      id: randomId('cq'),
      text,
      category: 'CUSTOM',
      isSpicy: false,
      isCustom: true,
    },
  });
  room.lastActivityAt = Date.now();
  return { ok: true, count: room.customQuestions.length };
}

export function createCouple(
  room: Room,
  playerId: string,
  coupleName?: string
): { ok: true; couple: InternalCouple } | { ok: false; error: string } {
  if (room.state !== 'LOBBY') {
    return { ok: false, error: 'Só é possível criar casais no Lobby.' };
  }
  const player = room.players.get(playerId);
  if (!player) return { ok: false, error: 'Jogador não encontrado.' };
  if (player.coupleId) {
    return { ok: false, error: 'Saia do seu casal atual antes de criar outro.' };
  }
  if (room.couples.size >= 8) {
    return { ok: false, error: 'A sala atingiu o limite de 8 casais.' };
  }

  const cleanedName = (coupleName || '').trim().replace(/\s+/g, ' ').slice(0, 28);
  const couple: InternalCouple = {
    id: randomId('c'),
    name: cleanedName || `${player.name} & ...`,
    playerIds: [player.id],
    score: 0,
    currentStreak: 0,
    maxStreak: 0,
    correctCount: 0,
    shotsTaken: 0,
    totalResponseTimeMs: 0,
    isBotCouple: false,
    previousRank: null,
    lastRoundDelta: 0,
    shieldAvailable: true,
    doubleCardAvailable: true,
    vetoAvailable: true,
  };

  player.coupleId = couple.id;
  room.couples.set(couple.id, couple);
  room.lastActivityAt = Date.now();
  return { ok: true, couple };
}

export function joinCouple(
  room: Room,
  playerId: string,
  coupleId: string
): { ok: true; couple: InternalCouple } | { ok: false; error: string } {
  if (room.state !== 'LOBBY') {
    return { ok: false, error: 'Só é possível entrar em casais no Lobby.' };
  }
  const player = room.players.get(playerId);
  if (!player) return { ok: false, error: 'Jogador não encontrado.' };
  const couple = room.couples.get(coupleId);
  if (!couple) return { ok: false, error: 'Casal não encontrado.' };
  if (couple.playerIds.length >= 2) {
    return { ok: false, error: 'Este casal já está completo.' };
  }
  if (player.coupleId === coupleId) {
    return { ok: true, couple };
  }
  if (player.coupleId) {
    leaveCouple(room, playerId);
  }

  couple.playerIds.push(player.id);
  player.coupleId = couple.id;

  if (couple.name.endsWith(' & ...')) {
    const first = room.players.get(couple.playerIds[0]);
    if (first) {
      couple.name = `${first.name} & ${player.name}`;
    }
  }
  room.lastActivityAt = Date.now();
  return { ok: true, couple };
}

export function leaveCouple(
  room: Room,
  playerId: string
): { ok: true } | { ok: false; error: string } {
  if (room.state !== 'LOBBY') {
    return { ok: false, error: 'Só é possível sair do casal no Lobby.' };
  }
  const player = room.players.get(playerId);
  if (!player) return { ok: false, error: 'Jogador não encontrado.' };
  if (!player.coupleId) return { ok: true };

  const couple = room.couples.get(player.coupleId);
  player.coupleId = null;
  if (!couple) return { ok: true };

  couple.playerIds = couple.playerIds.filter((id) => id !== playerId);

  if (couple.playerIds.length === 1) {
    const remaining = room.players.get(couple.playerIds[0]);
    if (remaining?.isBot) {
      room.players.delete(remaining.id);
      couple.playerIds = [];
    } else if (remaining && !couple.name.includes(' & ...')) {
      couple.name = `${remaining.name} & ...`;
    }
  }

  if (couple.playerIds.length === 0) {
    room.couples.delete(couple.id);
  }

  room.lastActivityAt = Date.now();
  return { ok: true };
}

function nextBotIdentity(room: Room): { name: string; avatar: string } {
  const idx = room.botCounter;
  room.botCounter += 1;
  return {
    name: `${BOT_NAMES[idx % BOT_NAMES.length]} (Bot)`,
    avatar: BOT_AVATARS[idx % BOT_AVATARS.length],
  };
}

export function addBotPartner(
  room: Room,
  hostPlayerId: string,
  coupleId: string
): { ok: true; bot: InternalPlayer } | { ok: false; error: string } {
  if (room.state !== 'LOBBY') {
    return { ok: false, error: 'Adicione bots apenas no Lobby.' };
  }
  const host = room.players.get(hostPlayerId);
  if (!host?.isHost) {
    return { ok: false, error: 'Apenas o Host pode adicionar bots.' };
  }
  const couple = room.couples.get(coupleId);
  if (!couple) return { ok: false, error: 'Casal não encontrado.' };
  if (couple.playerIds.length >= 2) {
    return { ok: false, error: 'Este casal já está completo.' };
  }

  const identity = nextBotIdentity(room);
  const bot: InternalPlayer = {
    id: randomId('bot'),
    sessionToken: '',
    deviceId: null,
    socketId: null,
    name: identity.name,
    avatar: identity.avatar,
    coupleId: couple.id,
    isHost: false,
    isConnected: true,
    isBot: true,
    disconnectedAt: null,
  };
  room.players.set(bot.id, bot);
  couple.playerIds.push(bot.id);

  const first = room.players.get(couple.playerIds[0]);
  if (first && couple.name.endsWith(' & ...')) {
    couple.name = `${first.name} & ${bot.name.replace(' (Bot)', '')}`;
  }
  room.lastActivityAt = Date.now();
  return { ok: true, bot };
}

export function addBotCouple(
  room: Room,
  hostPlayerId: string
): { ok: true; couple: InternalCouple } | { ok: false; error: string } {
  if (room.state !== 'LOBBY') {
    return { ok: false, error: 'Adicione bots apenas no Lobby.' };
  }
  const host = room.players.get(hostPlayerId);
  if (!host?.isHost) {
    return { ok: false, error: 'Apenas o Host pode adicionar bots.' };
  }
  const botCoupleCount = Array.from(room.couples.values()).filter(
    (c) => c.isBotCouple
  ).length;
  if (botCoupleCount >= 3) {
    return { ok: false, error: 'Limite de 3 casais bot atingido.' };
  }
  if (room.couples.size >= 8) {
    return { ok: false, error: 'A sala atingiu o limite de 8 casais.' };
  }

  const idA = nextBotIdentity(room);
  const idB = nextBotIdentity(room);
  const botA: InternalPlayer = {
    id: randomId('bot'),
    sessionToken: '',
    deviceId: null,
    socketId: null,
    name: idA.name,
    avatar: idA.avatar,
    coupleId: null,
    isHost: false,
    isConnected: true,
    isBot: true,
    disconnectedAt: null,
  };
  const botB: InternalPlayer = {
    id: randomId('bot'),
    sessionToken: '',
    deviceId: null,
    socketId: null,
    name: idB.name,
    avatar: idB.avatar,
    coupleId: null,
    isHost: false,
    isConnected: true,
    isBot: true,
    disconnectedAt: null,
  };

  const couple: InternalCouple = {
    id: randomId('c'),
    name: `${idA.name.replace(' (Bot)', '')} & ${idB.name.replace(' (Bot)', '')}`,
    playerIds: [botA.id, botB.id],
    score: 0,
    currentStreak: 0,
    maxStreak: 0,
    correctCount: 0,
    shotsTaken: 0,
    totalResponseTimeMs: 0,
    isBotCouple: true,
    previousRank: null,
    lastRoundDelta: 0,
    shieldAvailable: true,
    doubleCardAvailable: true,
    vetoAvailable: true,
  };

  botA.coupleId = couple.id;
  botB.coupleId = couple.id;
  room.players.set(botA.id, botA);
  room.players.set(botB.id, botB);
  room.couples.set(couple.id, couple);
  room.lastActivityAt = Date.now();
  return { ok: true, couple };
}

export function removeBotCouple(
  room: Room,
  hostPlayerId: string,
  coupleId: string
): { ok: true } | { ok: false; error: string } {
  if (room.state !== 'LOBBY') {
    return { ok: false, error: 'Remova bots apenas no Lobby.' };
  }
  const host = room.players.get(hostPlayerId);
  if (!host?.isHost) {
    return { ok: false, error: 'Apenas o Host pode remover bots.' };
  }
  const couple = room.couples.get(coupleId);
  if (!couple || !couple.isBotCouple) {
    return { ok: false, error: 'Casal bot não encontrado.' };
  }
  for (const pid of couple.playerIds) {
    room.players.delete(pid);
  }
  room.couples.delete(couple.id);
  room.lastActivityAt = Date.now();
  return { ok: true };
}

export function updateConfig(
  room: Room,
  hostPlayerId: string,
  patch: Partial<RoomConfig>
): { ok: true } | { ok: false; error: string } {
  if (room.state !== 'LOBBY') {
    return { ok: false, error: 'Configurações só podem ser alteradas no Lobby.' };
  }
  const host = room.players.get(hostPlayerId);
  if (!host?.isHost) {
    return { ok: false, error: 'Apenas o Host pode alterar as configurações.' };
  }
  room.config = sanitizeConfig(room.config, patch);
  room.lastActivityAt = Date.now();
  return { ok: true };
}

export function getCompleteCouples(room: Room): InternalCouple[] {
  return Array.from(room.couples.values()).filter((c) => c.playerIds.length === 2);
}

export function getEligibleCouples(room: Room): InternalCouple[] {
  const complete = getCompleteCouples(room);
  const eligible = room.currentRound?.eligibleCoupleIds;
  if (!eligible) return complete;
  return complete.filter((c) => eligible.includes(c.id));
}

export function canStartGame(room: Room): { ok: true } | { ok: false; error: string } {
  if (room.state !== 'LOBBY') {
    return { ok: false, error: 'A partida já está em andamento.' };
  }
  const completeCouples = getCompleteCouples(room);
  if (completeCouples.length < 2) {
    return {
      ok: false,
      error: 'São necessários pelo menos 2 casais completos para começar.',
    };
  }
  return { ok: true };
}

export function buildRoundSchedule(config: RoomConfig): RoundModifierType[] {
  const total = config.totalRounds;
  const specials = Array.from(
    new Set(
      config.enabledModifiers.filter(
        (m) => m !== 'NORMAL' && (m !== 'SPICY' || config.enableSpicy)
      )
    )
  );

  if (specials.length === 0) {
    return Array.from({ length: total }, () => 'NORMAL');
  }

  const shuffled = [...specials].sort(() => Math.random() - 0.5);
  const finalePriority: RoundModifierType[] = [
    'ALL_IN',
    'STEAL_POINTS',
    'DOUBLE_POINTS',
    'SHOT_PENALTY',
    'CLIMAO',
    'SPICY',
    'SPEED_ROUND',
  ];
  const finale = finalePriority.find((m) => shuffled.includes(m)) ?? shuffled[shuffled.length - 1];
  const mandatoryMiddle = shuffled.filter((m) => m !== finale);
  const required = [...mandatoryMiddle, finale];

  if (total <= required.length) {
    return required.slice(0, total);
  }

  const extraSlots = total - required.length;
  const schedule: RoundModifierType[] = [];

  let normalsLeft = extraSlots;
  if (normalsLeft >= 1) {
    schedule.push('NORMAL');
    normalsLeft -= 1;
  }

  const slotsBetween = mandatoryMiddle.length + 1;
  const extraAtPosition = new Array<number>(slotsBetween).fill(0);
  for (let i = 0; i < normalsLeft; i++) {
    extraAtPosition[i % slotsBetween] += 1;
  }

  for (let i = 0; i < mandatoryMiddle.length; i++) {
    while (extraAtPosition[i] > 0 && i > 0) {
      schedule.push('NORMAL');
      extraAtPosition[i] -= 1;
    }
    schedule.push(mandatoryMiddle[i]);
    if (i === 0) {
      while (extraAtPosition[0] > 0) {
        schedule.push('NORMAL');
        extraAtPosition[0] -= 1;
      }
    }
  }

  while (extraAtPosition[mandatoryMiddle.length] > 0) {
    schedule.push('NORMAL');
    extraAtPosition[mandatoryMiddle.length] -= 1;
  }

  schedule.push(finale);

  return schedule.slice(0, total);
}

const BINARY_MODIFIERS = new Set<RoundModifierType>([
  'NORMAL',
  'DOUBLE_POINTS',
  'SPEED_ROUND',
  'SHOT_PENALTY',
  'ALL_IN',
  'STEAL_POINTS',
  'FASTEST_MATCH',
]);

export function pickNextQuestion(room: Room, modifier: RoundModifierType): Question {
  // Perguntas da Caixa Secreta têm prioridade em rodadas binárias
  if (room.config.enableCustomQuestions && BINARY_MODIFIERS.has(modifier)) {
    const unusedCustom = room.customQuestions
      .map((c) => c.question)
      .filter((q) => !room.usedQuestionIds.has(q.id));
    if (unusedCustom.length > 0 && Math.random() < 0.65) {
      const picked = unusedCustom[Math.floor(Math.random() * unusedCustom.length)];
      room.usedQuestionIds.add(picked.id);
      return picked;
    }
  }

  let pool: Question[];
  if (modifier === 'SPICY') {
    pool = QUESTIONS.filter((q) => q.isSpicy);
  } else if (modifier === 'CLIMAO') {
    pool = QUESTIONS.filter((q) => q.category === 'CLIMAO');
  } else if (modifier === 'MULTIPLE_CHOICE') {
    pool = [...MULTI_CHOICE_QUESTIONS];
  } else if (modifier === 'CROWD_COUPLE') {
    pool = [...GROUP_QUESTIONS];
  } else if (modifier === 'SCALE_1_5') {
    pool = [...SCALE_QUESTIONS];
  } else {
    const allowedCategories =
      room.config.enabledCategories.length > 0
        ? room.config.enabledCategories
        : NON_SPICY_CATEGORIES;
    pool = QUESTIONS.filter(
      (q) => !q.isSpicy && allowedCategories.includes(q.category)
    );
    if (pool.length === 0) {
      pool = QUESTIONS.filter((q) => !q.isSpicy);
    }
  }

  if (pool.length === 0) {
    pool = [...QUESTIONS];
  }

  let available = pool.filter((q) => !room.usedQuestionIds.has(q.id));
  if (available.length === 0) {
    for (const q of pool) {
      room.usedQuestionIds.delete(q.id);
    }
    available = pool;
  }

  const chosen = available[Math.floor(Math.random() * available.length)];
  room.usedQuestionIds.add(chosen.id);
  return chosen;
}

export function resetScoresForNewMatch(room: Room): void {
  for (const couple of room.couples.values()) {
    couple.score = 0;
    couple.currentStreak = 0;
    couple.maxStreak = 0;
    couple.correctCount = 0;
    couple.shotsTaken = 0;
    couple.totalResponseTimeMs = 0;
    couple.previousRank = null;
    couple.lastRoundDelta = 0;
    couple.shieldAvailable = room.config.enablePowerUps;
    couple.doubleCardAvailable = room.config.enablePowerUps;
    couple.vetoAvailable = room.config.enableTableVeto;
  }
  room.awards = [];
  room.currentRound = null;
  room.suddenDeathCount = 0;
  room.roundSchedule = buildRoundSchedule(room.config);
}

export function prepareRound(
  room: Room,
  roundNumber: number,
  now: number = Date.now(),
  override?: {
    modifier: RoundModifierType;
    isSuddenDeath: boolean;
    eligibleCoupleIds: string[];
  }
): InternalRoundState {
  const modifier = override?.modifier ?? room.roundSchedule[roundNumber - 1] ?? 'NORMAL';
  const question = pickNextQuestion(room, modifier);
  const wagersByCoupleId: Record<string, boolean | null> = {};
  const activePowerUpsByCoupleId: Record<string, { shield: boolean; doubleCard: boolean }> = {};
  const previousStreaksByCoupleId: Record<string, number> = {};

  for (const couple of getCompleteCouples(room)) {
    wagersByCoupleId[couple.id] = modifier === 'ALL_IN' ? null : false;
    activePowerUpsByCoupleId[couple.id] = { shield: false, doubleCard: false };
    previousStreaksByCoupleId[couple.id] = couple.currentStreak;
  }

  const round: InternalRoundState = {
    roundNumber,
    modifier,
    question,
    phaseStartedAt: now,
    answerStartsAt: null,
    phaseEndsAt: now + INTRO_DURATION_MS,
    isPaused: false,
    pausedAt: null,
    isSuddenDeath: override?.isSuddenDeath ?? false,
    eligibleCoupleIds: override?.eligibleCoupleIds ?? null,
    activePowerUpsByCoupleId,
    crowdTopCoupleIds: [],
    crowdVoteCounts: {},
    crowdPenaltyText: null,
    activeVeto: null,
    previousStreaksByCoupleId,
    votesByPlayerId: {},
    wagersByCoupleId,
    results: [],
  };

  room.state = 'ROUND_INTRO';
  room.currentRound = round;
  room.lastActivityAt = now;
  return round;
}

export function getTiedFirstPlaceCoupleIds(room: Room): string[] {
  const board = getLeaderboard(room);
  if (board.length < 2) return [];
  const topScore = board[0].score;
  return board.filter((b) => b.score === topScore).map((b) => b.coupleId);
}

export function usePowerUp(
  room: Room,
  playerId: string,
  type: 'SHIELD' | 'DOUBLE'
): { ok: true } | { ok: false; error: string } {
  if (room.state !== 'ANSWERING' || !room.currentRound) {
    return { ok: false, error: 'Poderes só podem ser usados durante a pergunta.' };
  }
  if (!room.config.enablePowerUps || room.currentRound.isSuddenDeath) {
    return { ok: false, error: 'Poderes indisponíveis nesta rodada.' };
  }
  const player = room.players.get(playerId);
  if (!player?.coupleId) {
    return { ok: false, error: 'Você não pertence a um casal.' };
  }
  const couple = room.couples.get(player.coupleId);
  if (!couple || couple.playerIds.length < 2) {
    return { ok: false, error: 'Casal incompleto.' };
  }

  const slot = room.currentRound.activePowerUpsByCoupleId[couple.id] ?? {
    shield: false,
    doubleCard: false,
  };

  if (type === 'SHIELD') {
    if (!couple.shieldAvailable) {
      return { ok: false, error: 'O Escudo já foi usado nesta partida.' };
    }
    couple.shieldAvailable = false;
    slot.shield = true;
  } else {
    if (room.currentRound.modifier === 'CROWD_COUPLE') {
      return { ok: false, error: 'Coringa 2x não pode ser usado em Qual Casal.' };
    }
    if (!couple.doubleCardAvailable) {
      return { ok: false, error: 'A Carta Coringa 2x já foi usada nesta partida.' };
    }
    couple.doubleCardAvailable = false;
    slot.doubleCard = true;
  }

  room.currentRound.activePowerUpsByCoupleId[couple.id] = slot;
  room.lastActivityAt = Date.now();
  return { ok: true };
}

export function setCoupleWager(
  room: Room,
  playerId: string,
  wager: boolean
): { ok: true } | { ok: false; error: string } {
  if (room.state !== 'WAGER' || !room.currentRound) {
    return { ok: false, error: 'Não está na fase de aposta.' };
  }
  const player = room.players.get(playerId);
  if (!player?.coupleId) {
    return { ok: false, error: 'Você não pertence a um casal.' };
  }
  const couple = room.couples.get(player.coupleId);
  if (!couple || couple.playerIds.length < 2) {
    return { ok: false, error: 'Casal incompleto.' };
  }
  room.currentRound.wagersByCoupleId[couple.id] = Boolean(wager);
  room.lastActivityAt = Date.now();
  return { ok: true };
}

export function allCouplesWagered(room: Room): boolean {
  if (!room.currentRound) return false;
  return getEligibleCouples(room).every(
    (c) => room.currentRound!.wagersByCoupleId[c.id] !== null
  );
}

export function submitVote(
  room: Room,
  playerId: string,
  targetValue: string,
  nowMs: number = Date.now()
): { ok: true } | { ok: false; error: string } {
  if (room.state !== 'ANSWERING' || !room.currentRound) {
    return { ok: false, error: 'Fora do tempo de resposta.' };
  }
  const player = room.players.get(playerId);
  if (!player?.coupleId) {
    return { ok: false, error: 'Você não está em um casal.' };
  }
  const couple = room.couples.get(player.coupleId);
  if (!couple || couple.playerIds.length < 2) {
    return { ok: false, error: 'Casal incompleto.' };
  }
  if (
    room.currentRound.eligibleCoupleIds &&
    !room.currentRound.eligibleCoupleIds.includes(couple.id)
  ) {
    return { ok: false, error: 'Seu casal não participa desta Morte Súbita.' };
  }
  if (room.currentRound.votesByPlayerId[playerId]) {
    return { ok: true };
  }

  const mod = room.currentRound.modifier;
  if (mod === 'MULTIPLE_CHOICE') {
    const idx = Number(targetValue);
    const maxLen = room.currentRound.question.options?.length ?? 4;
    if (!Number.isInteger(idx) || idx < 0 || idx >= maxLen) {
      return { ok: false, error: 'Opção inválida.' };
    }
  } else if (mod === 'SCALE_1_5') {
    const val = Number(targetValue);
    if (!Number.isInteger(val) || val < 1 || val > 5) {
      return { ok: false, error: 'Escolha uma nota de 1 a 5.' };
    }
  } else if (mod === 'CROWD_COUPLE') {
    const validIds = getCompleteCouples(room).map((c) => c.id);
    if (!validIds.includes(targetValue)) {
      return { ok: false, error: 'Casal inválido.' };
    }
  } else if (!couple.playerIds.includes(targetValue)) {
    return { ok: false, error: 'Escolha inválida para este casal.' };
  }

  const startRef = room.currentRound.answerStartsAt ?? room.currentRound.phaseStartedAt;
  const answeredAtMs = Math.max(0, nowMs - startRef);
  room.currentRound.votesByPlayerId[playerId] = {
    playerId,
    targetPlayerId: targetValue,
    answeredAtMs,
  };
  room.lastActivityAt = nowMs;
  return { ok: true };
}

export function allActivePlayersVoted(room: Room): boolean {
  if (!room.currentRound) return false;
  const activePlayers: InternalPlayer[] = [];
  for (const couple of getEligibleCouples(room)) {
    for (const pid of couple.playerIds) {
      const p = room.players.get(pid);
      if (p && (p.isConnected || p.isBot)) {
        activePlayers.push(p);
      }
    }
  }
  if (activePlayers.length === 0) return false;
  return activePlayers.every((p) => Boolean(room.currentRound!.votesByPlayerId[p.id]));
}

function pickPenalty(enableDrinksMode: boolean, seedIndex: number): string {
  const list = enableDrinksMode ? DRINK_PENALTIES : SOBER_PENALTIES;
  return list[seedIndex % list.length];
}

export function resolveRound(room: Room): CoupleRoundResult[] {
  const round = room.currentRound;
  if (!round) return [];

  const prevBoard = getLeaderboard(room);
  const prevRankMap = new Map(prevBoard.map((e) => [e.coupleId, e.rank]));
  const prevTopScore = prevBoard.length > 0 ? prevBoard[0].score : 0;
  const leadersBefore = new Set(
    prevTopScore > 0 ? prevBoard.filter((e) => e.score === prevTopScore).map((e) => e.coupleId) : []
  );

  const eligibleCouples = getEligibleCouples(room);
  const results: CoupleRoundResult[] = [];
  const penaltySeedBase = round.roundNumber * 3;

  // Para CROWD_COUPLE: calcula contagem de votos da sala antes do loop
  round.crowdVoteCounts = {};
  round.crowdTopCoupleIds = [];
  round.crowdPenaltyText = null;
  if (round.modifier === 'CROWD_COUPLE') {
    for (const vote of Object.values(round.votesByPlayerId)) {
      round.crowdVoteCounts[vote.targetPlayerId] =
        (round.crowdVoteCounts[vote.targetPlayerId] ?? 0) + 1;
    }
    let maxVotes = 0;
    for (const count of Object.values(round.crowdVoteCounts)) {
      if (count > maxVotes) maxVotes = count;
    }
    if (maxVotes > 0) {
      round.crowdTopCoupleIds = Object.entries(round.crowdVoteCounts)
        .filter(([, count]) => count === maxVotes)
        .map(([cid]) => cid);
      if (round.question.roastPenalty) {
        const names = round.crowdTopCoupleIds
          .map((cid) => room.couples.get(cid)?.name)
          .filter(Boolean)
          .join(' & ');
        round.crowdPenaltyText = room.config.enableDrinksMode
          ? `Mais votado: ${names} — 1 gole pela zoeira! 🍻`
          : `Mais votado: ${names} — defendam-se em 5 segundos! 😂`;
      }
    }
  }

  // Checa previamente se algum não-líder acertou em STEAL_POINTS
  let nonLeaderMatchedInSteal = false;
  if (round.modifier === 'STEAL_POINTS') {
    for (const couple of eligibleCouples) {
      if (leadersBefore.has(couple.id)) continue;
      const [idA, idB] = couple.playerIds;
      const vA = round.votesByPlayerId[idA];
      const vB = round.votesByPlayerId[idB];
      if (vA && vB && vA.targetPlayerId === vB.targetPlayerId) {
        nonLeaderMatchedInSteal = true;
        break;
      }
    }
  }

  const matchedTimes: { coupleId: string; avgMs: number }[] = [];

  eligibleCouples.forEach((couple, idx) => {
    couple.previousRank = prevRankMap.get(couple.id) ?? null;
    round.previousStreaksByCoupleId[couple.id] = couple.currentStreak;

    const [idA, idB] = couple.playerIds;
    const pA = room.players.get(idA);
    const pB = room.players.get(idB);
    const vA = round.votesByPlayerId[idA];
    const vB = round.votesByPlayerId[idB];
    const powerUps = round.activePowerUpsByCoupleId[couple.id] ?? {
      shield: false,
      doubleCard: false,
    };

    const avgMs =
      vA && vB ? Math.round((vA.answeredAtMs + vB.answeredAtMs) / 2) : undefined;

    let matched = false;
    let pointsDelta = 0;
    let streakBonusApplied = false;
    let penaltyText: string | null = null;
    let shieldSaved = false;
    let doubleCardApplied = false;
    let stolenFrom = false;
    let stolePoint = false;
    let scaleDiff: number | null = null;
    const wagered = round.modifier === 'ALL_IN' && round.wagersByCoupleId[couple.id] === true;

    if (round.modifier === 'SCALE_1_5') {
      if (vA && vB) {
        scaleDiff = Math.abs(Number(vA.targetPlayerId) - Number(vB.targetPlayerId));
        if (scaleDiff === 0) {
          matched = true;
          pointsDelta = 2;
        } else if (scaleDiff === 1) {
          matched = true;
          pointsDelta = 1;
        }
      }
    } else if (round.modifier === 'CROWD_COUPLE') {
      const aHit = vA && round.crowdTopCoupleIds.includes(vA.targetPlayerId);
      const bHit = vB && round.crowdTopCoupleIds.includes(vB.targetPlayerId);
      const hits = (aHit ? 1 : 0) + (bHit ? 1 : 0);
      if (hits > 0) {
        matched = true;
        pointsDelta = hits;
      }
    } else {
      matched = Boolean(vA && vB && vA.targetPlayerId === vB.targetPlayerId);
      if (matched) {
        if (round.modifier === 'DOUBLE_POINTS' || round.modifier === 'SPEED_ROUND' || round.modifier === 'MULTIPLE_CHOICE') {
          pointsDelta = 2;
        } else if (round.modifier === 'STEAL_POINTS') {
          if (!leadersBefore.has(couple.id) && leadersBefore.size > 0) {
            pointsDelta = 2;
            stolePoint = true;
          } else {
            pointsDelta = leadersBefore.has(couple.id) ? 1 : 2;
          }
        } else if (round.modifier === 'ALL_IN') {
          pointsDelta = wagered ? 2 : 1;
        } else {
          pointsDelta = 1;
        }
      }
    }

    if (matched) {
      if (powerUps.doubleCard && round.modifier !== 'CROWD_COUPLE') {
        pointsDelta *= 2;
        doubleCardApplied = true;
      }

      couple.correctCount += 1;
      couple.currentStreak += 1;
      if (couple.currentStreak > couple.maxStreak) {
        couple.maxStreak = couple.currentStreak;
      }
      if (typeof avgMs === 'number') {
        couple.totalResponseTimeMs += avgMs;
        matchedTimes.push({ coupleId: couple.id, avgMs });
      }

      if (
        !round.isSuddenDeath &&
        room.config.enableStreakBonus &&
        couple.currentStreak > 0 &&
        couple.currentStreak % 3 === 0
      ) {
        pointsDelta += 1;
        streakBonusApplied = true;
      }

      couple.score += pointsDelta;
    } else {
      if (powerUps.shield) {
        shieldSaved = true;
        pointsDelta = 0;
        // Mantém currentStreak e escapa de perda/shot!
      } else {
        couple.currentStreak = 0;
        if (round.modifier === 'ALL_IN' && wagered) {
          const before = couple.score;
          couple.score = Math.max(0, couple.score - 1);
          pointsDelta = couple.score - before;
        } else if (
          round.modifier === 'STEAL_POINTS' &&
          leadersBefore.has(couple.id) &&
          nonLeaderMatchedInSteal
        ) {
          const before = couple.score;
          couple.score = Math.max(0, couple.score - 1);
          pointsDelta = couple.score - before;
          stolenFrom = pointsDelta < 0;
        }

        if (round.modifier === 'SHOT_PENALTY') {
          penaltyText = pickPenalty(room.config.enableDrinksMode, penaltySeedBase + idx);
          couple.shotsTaken += 1;
        }
      }
    }

    couple.lastRoundDelta = pointsDelta;

    const formatVoteLabel = (
      voter: InternalPlayer | undefined,
      partner: InternalPlayer | undefined,
      vote?: InternalVote
    ) => {
      if (!vote || !voter) return null;
      if (round.modifier === 'MULTIPLE_CHOICE') {
        const optIdx = Number(vote.targetPlayerId);
        return round.question.options?.[optIdx] ?? `Opção ${optIdx + 1}`;
      }
      if (round.modifier === 'SCALE_1_5') {
        return `Nota ${vote.targetPlayerId}`;
      }
      if (round.modifier === 'CROWD_COUPLE') {
        return room.couples.get(vote.targetPlayerId)?.name ?? 'Casal';
      }
      if (vote.targetPlayerId === voter.id) return 'Eu';
      return partner ? partner.name.replace(' (Bot)', '') : 'Meu par';
    };

    const canRequestVeto = Boolean(
      room.config.enableTableVeto &&
        !matched &&
        !round.isSuddenDeath &&
        round.modifier !== 'CROWD_COUPLE' &&
        couple.vetoAvailable &&
        eligibleCouples.length >= 2
    );

    results.push({
      coupleId: couple.id,
      coupleName: couple.name,
      matched,
      pointsDelta,
      streakBonusApplied,
      wagered,
      penaltyText,
      fastestBonusApplied: false,
      avgResponseTimeMs: avgMs,
      shieldSaved,
      doubleCardApplied,
      stolenFrom,
      stolePoint,
      scaleDiff,
      vetoApproved: false,
      canRequestVeto,
      votes: [
        {
          playerId: idA,
          playerName: (pA?.name ?? 'Jogador A').replace(' (Bot)', ''),
          chosenPlayerId: vA?.targetPlayerId ?? null,
          chosenLabel: formatVoteLabel(pA, pB, vA),
        },
        {
          playerId: idB,
          playerName: (pB?.name ?? 'Jogador B').replace(' (Bot)', ''),
          chosenPlayerId: vB?.targetPlayerId ?? null,
          chosenLabel: formatVoteLabel(pB, pA, vB),
        },
      ],
    });
  });

  // Bônus de Gatilho Mais Rápido em FASTEST_MATCH
  if (round.modifier === 'FASTEST_MATCH' && matchedTimes.length > 0) {
    matchedTimes.sort((a, b) => a.avgMs - b.avgMs);
    const fastestId = matchedTimes[0].coupleId;
    const couple = room.couples.get(fastestId);
    const resItem = results.find((r) => r.coupleId === fastestId);
    if (couple && resItem) {
      couple.score += 1;
      couple.lastRoundDelta += 1;
      resItem.pointsDelta += 1;
      resItem.fastestBonusApplied = true;
    }
  }

  results.sort((a, b) => {
    if (a.matched !== b.matched) return a.matched ? -1 : 1;
    return b.pointsDelta - a.pointsDelta;
  });

  round.results = results;
  return results;
}

export function startTableVeto(
  room: Room,
  playerId: string,
  now: number = Date.now()
): { ok: true; veto: InternalTableVeto } | { ok: false; error: string } {
  const round = room.currentRound;
  if (room.state !== 'REVEAL_SEQUENCE' || !round) {
    return { ok: false, error: 'Recurso disponível apenas durante a revelação.' };
  }
  if (!room.config.enableTableVeto || round.isSuddenDeath) {
    return { ok: false, error: 'Julgamento da Mesa desativado nesta rodada.' };
  }
  const player = room.players.get(playerId);
  if (!player?.coupleId) {
    return { ok: false, error: 'Você não pertence a um casal.' };
  }
  const couple = room.couples.get(player.coupleId);
  if (!couple || !couple.vetoAvailable) {
    return { ok: false, error: 'Seu casal já usou o recurso à mesa nesta partida.' };
  }
  const resultItem = round.results.find((r) => r.coupleId === couple.id);
  if (!resultItem || resultItem.matched) {
    return { ok: false, error: 'Só é possível recorrer quando o casal erra.' };
  }

  couple.vetoAvailable = false;
  resultItem.canRequestVeto = false;

  const veto: InternalTableVeto = {
    coupleId: couple.id,
    coupleName: couple.name,
    votesByPlayerId: {},
    verdict: null,
    approveCount: 0,
    rejectCount: 0,
    previousStreakBeforeMiss: round.previousStreaksByCoupleId[couple.id] ?? 0,
    hadPenaltyApplied: Boolean(resultItem.penaltyText),
  };

  round.activeVeto = veto;
  round.phaseStartedAt = now;
  round.phaseEndsAt = now + VETO_DURATION_MS;
  round.isPaused = false;
  round.pausedAt = null;
  room.state = 'TABLE_VETO';
  room.lastActivityAt = now;
  return { ok: true, veto };
}

export function getEligibleJudgePlayers(room: Room): InternalPlayer[] {
  const veto = room.currentRound?.activeVeto;
  if (!veto) return [];
  return Array.from(room.players.values()).filter(
    (p) => p.coupleId !== veto.coupleId && (p.isConnected || p.isBot)
  );
}

export function submitVetoVote(
  room: Room,
  playerId: string,
  approve: boolean
): { ok: true } | { ok: false; error: string } {
  const veto = room.currentRound?.activeVeto;
  if (room.state !== 'TABLE_VETO' || !veto || veto.verdict !== null) {
    return { ok: false, error: 'Votação da mesa indisponível.' };
  }
  const player = room.players.get(playerId);
  if (!player) return { ok: false, error: 'Jogador não encontrado.' };
  if (player.coupleId === veto.coupleId) {
    return { ok: false, error: 'O próprio casal não pode votar no recurso!' };
  }
  veto.votesByPlayerId[playerId] = Boolean(approve);
  veto.approveCount = Object.values(veto.votesByPlayerId).filter(Boolean).length;
  veto.rejectCount = Object.values(veto.votesByPlayerId).filter((v) => !v).length;
  room.lastActivityAt = Date.now();
  return { ok: true };
}

export function resolveTableVeto(room: Room): 'APPROVED' | 'REJECTED' {
  const round = room.currentRound;
  const veto = round?.activeVeto;
  if (!round || !veto) return 'REJECTED';

  const approveCount = Object.values(veto.votesByPlayerId).filter(Boolean).length;
  const rejectCount = Object.values(veto.votesByPlayerId).filter((v) => !v).length;
  veto.approveCount = approveCount;
  veto.rejectCount = rejectCount;
  veto.verdict = approveCount > rejectCount ? 'APPROVED' : 'REJECTED';

  if (veto.verdict === 'APPROVED') {
    const couple = room.couples.get(veto.coupleId);
    const resItem = round.results.find((r) => r.coupleId === veto.coupleId);
    if (couple && resItem) {
      couple.score += 1;
      couple.correctCount += 1;
      couple.lastRoundDelta += 1;
      couple.currentStreak = veto.previousStreakBeforeMiss + 1;
      if (couple.currentStreak > couple.maxStreak) {
        couple.maxStreak = couple.currentStreak;
      }
      if (veto.hadPenaltyApplied && couple.shotsTaken > 0) {
        couple.shotsTaken -= 1;
      }
      resItem.matched = true;
      resItem.vetoApproved = true;
      resItem.pointsDelta += 1;
      resItem.penaltyText = null;
      resItem.canRequestVeto = false;
    }
  }

  return veto.verdict;
}

export function getLeaderboard(room: Room): LeaderboardEntry[] {
  const couples = getCompleteCouples(room);
  const sorted = [...couples].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.maxStreak !== a.maxStreak) return b.maxStreak - a.maxStreak;
    const avgA = a.correctCount > 0 ? a.totalResponseTimeMs / a.correctCount : Number.MAX_SAFE_INTEGER;
    const avgB = b.correctCount > 0 ? b.totalResponseTimeMs / b.correctCount : Number.MAX_SAFE_INTEGER;
    return avgA - avgB;
  });

  return sorted.map((c, idx) => {
    const avatars = c.playerIds.map((pid) => room.players.get(pid)?.avatar ?? '😊');
    const avgResponseTimeMs =
      c.correctCount > 0 ? Math.round(c.totalResponseTimeMs / c.correctCount) : 0;
    return {
      coupleId: c.id,
      coupleName: c.name,
      score: c.score,
      rank: idx + 1,
      previousRank: c.previousRank,
      lastRoundDelta: c.lastRoundDelta,
      currentStreak: c.currentStreak,
      maxStreak: c.maxStreak,
      correctCount: c.correctCount,
      avgResponseTimeMs,
      shotsTaken: c.shotsTaken,
      avatars,
    };
  });
}

export function computeAwards(room: Room): GameAward[] {
  const board = getLeaderboard(room);
  if (board.length === 0) return [];
  const awards: GameAward[] = [];

  const bestStreak = [...board].sort((a, b) => b.maxStreak - a.maxStreak)[0];
  if (bestStreak && bestStreak.maxStreak >= 2) {
    awards.push({
      id: 'telepathic',
      emoji: '🔮',
      title: 'Casal Telepático',
      coupleId: bestStreak.coupleId,
      coupleName: bestStreak.coupleName,
      statLabel: `${bestStreak.maxStreak} acertos seguidos`,
    });
  }

  const withMatches = board.filter((b) => b.correctCount > 0 && b.avgResponseTimeMs > 0);
  if (withMatches.length > 0) {
    const fastest = [...withMatches].sort(
      (a, b) => a.avgResponseTimeMs - b.avgResponseTimeMs
    )[0];
    awards.push({
      id: 'fastest',
      emoji: '⚡',
      title: 'Mais Rápidos no Gatilho',
      coupleId: fastest.coupleId,
      coupleName: fastest.coupleName,
      statLabel: `${(fastest.avgResponseTimeMs / 1000).toFixed(1)}s em média`,
    });
  }

  const withShots = board.filter((b) => b.shotsTaken > 0);
  if (withShots.length > 0) {
    const drinker = [...withShots].sort((a, b) => b.shotsTaken - a.shotsTaken)[0];
    awards.push({
      id: 'shots',
      emoji: room.config.enableDrinksMode ? '🥃' : '🎭',
      title: room.config.enableDrinksMode ? 'Campeões do Shot' : 'Reis da Prenda',
      coupleId: drinker.coupleId,
      coupleName: drinker.coupleName,
      statLabel: `${drinker.shotsTaken} ${
        room.config.enableDrinksMode
          ? drinker.shotsTaken === 1
            ? 'shot pago'
            : 'shots pagos'
          : drinker.shotsTaken === 1
            ? 'prenda paga'
            : 'prendas pagas'
      }`,
    });
  }

  const mostAccurate = [...board].sort((a, b) => b.correctCount - a.correctCount)[0];
  if (mostAccurate && mostAccurate.correctCount > 0) {
    awards.push({
      id: 'sync',
      emoji: '💞',
      title: 'Sintonia Máxima',
      coupleId: mostAccurate.coupleId,
      coupleName: mostAccurate.coupleName,
      statLabel: `${mostAccurate.correctCount} matches na partida`,
    });
  }

  return awards;
}

export function migrateHostIfNeeded(room: Room): InternalPlayer | null {
  const currentHost = Array.from(room.players.values()).find((p) => p.isHost);
  if (currentHost && currentHost.isConnected && !currentHost.isBot) {
    return null;
  }

  const nextHost = Array.from(room.players.values()).find(
    (p) => !p.isBot && p.isConnected
  );
  if (!nextHost) return null;

  for (const p of room.players.values()) {
    p.isHost = false;
  }
  nextHost.isHost = true;
  return nextHost;
}

export function getPublicRoomState(
  room: Room,
  forPlayerId?: string
): PublicRoomState {
  const players: PublicPlayer[] = Array.from(room.players.values()).map((p) => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    coupleId: p.coupleId,
    isHost: p.isHost,
    isConnected: p.isConnected,
    isBot: p.isBot,
  }));

  const couples: PublicCouple[] = Array.from(room.couples.values()).map((c) => ({
    id: c.id,
    name: c.name,
    playerIds: [...c.playerIds],
    score: c.score,
    currentStreak: c.currentStreak,
    maxStreak: c.maxStreak,
    correctCount: c.correctCount,
    shotsTaken: c.shotsTaken,
    totalResponseTimeMs: c.totalResponseTimeMs,
    isBotCouple: c.isBotCouple,
    shieldAvailable: c.shieldAvailable,
    doubleCardAvailable: c.doubleCardAvailable,
    vetoAvailable: c.vetoAvailable,
  }));

  let currentRound: PublicRoundState | null = null;
  if (room.currentRound) {
    const r = room.currentRound;
    const hideQuestion = room.state === 'ROUND_INTRO' || room.state === 'WAGER';
    const revealVotes =
      room.state === 'REVEAL_SEQUENCE' ||
      room.state === 'TABLE_VETO' ||
      room.state === 'LEADERBOARD' ||
      room.state === 'GAME_OVER';

    const myVote = forPlayerId ? r.votesByPlayerId[forPlayerId] : undefined;

    let activeVeto: PublicTableVeto | null = null;
    if (r.activeVeto) {
      const judges = getEligibleJudgePlayers(room);
      const myVetoVote =
        forPlayerId && Object.prototype.hasOwnProperty.call(r.activeVeto.votesByPlayerId, forPlayerId)
          ? r.activeVeto.votesByPlayerId[forPlayerId]
          : null;
      activeVeto = {
        coupleId: r.activeVeto.coupleId,
        coupleName: r.activeVeto.coupleName,
        votesCount: Object.keys(r.activeVeto.votesByPlayerId).length,
        eligibleJudgesCount: judges.length,
        myVote: myVetoVote,
        verdict: r.activeVeto.verdict,
        approveCount: r.activeVeto.approveCount,
        rejectCount: r.activeVeto.rejectCount,
      };
    }

    currentRound = {
      roundNumber: r.roundNumber,
      modifier: r.modifier,
      category: r.question.category,
      question: hideQuestion ? null : r.question,
      phaseStartedAt: r.phaseStartedAt,
      answerStartsAt: r.answerStartsAt,
      phaseEndsAt: r.phaseEndsAt,
      isPaused: r.isPaused,
      pausedAt: r.pausedAt,
      isSuddenDeath: r.isSuddenDeath,
      eligibleCoupleIds: r.eligibleCoupleIds ? [...r.eligibleCoupleIds] : null,
      activePowerUpsByCoupleId: { ...r.activePowerUpsByCoupleId },
      crowdTopCoupleIds: [...r.crowdTopCoupleIds],
      crowdVoteCounts: { ...r.crowdVoteCounts },
      crowdPenaltyText: r.crowdPenaltyText,
      activeVeto,
      votedPlayerIds: Object.keys(r.votesByPlayerId),
      myVotedTargetId: myVote ? myVote.targetPlayerId : null,
      wagersByCoupleId: { ...r.wagersByCoupleId },
      results: revealVotes ? r.results : [],
      revealStepDurationMs: room.config.revealDurationMsPerCouple,
    };
  }

  const host = Array.from(room.players.values()).find((p) => p.isHost);

  return {
    code: room.code,
    state: room.state,
    config: {
      ...room.config,
      enabledModifiers: [...room.config.enabledModifiers],
      enabledCategories: [...room.config.enabledCategories],
    },
    players,
    couples,
    currentRound,
    leaderboard: getLeaderboard(room),
    awards: room.awards,
    totalRoundsPlanned: room.roundSchedule.length || room.config.totalRounds,
    hostPlayerId: host?.id ?? null,
    customQuestionsCount: room.customQuestions.length,
  };
}
