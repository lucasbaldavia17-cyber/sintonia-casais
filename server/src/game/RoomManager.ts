import crypto from 'crypto';
import { Server } from 'socket.io';
import {
  addBotCouple,
  addBotPartner,
  addCustomQuestion,
  allActivePlayersVoted,
  allCouplesWagered,
  canStartGame,
  computeAwards,
  createCouple,
  createRoom,
  generateRoomCode,
  getCompleteCouples,
  getEligibleCouples,
  getEligibleJudgePlayers,
  getPublicRoomState,
  getTiedFirstPlaceCoupleIds,
  INTRO_DURATION_MS,
  joinCouple,
  joinOrReconnectPlayer,
  leaveCouple,
  MAX_SUDDEN_DEATH_ROUNDS,
  migrateHostIfNeeded,
  prepareRound,
  READ_LOCK_MS,
  removeBotCouple,
  removePlayerFromLobby,
  resetScoresForNewMatch,
  resolveRound,
  resolveTableVeto,
  Room,
  setCoupleWager,
  startTableVeto,
  submitVetoVote,
  submitVote,
  SUDDEN_DEATH_SECONDS,
  updateConfig,
  usePowerUp,
  VETO_DURATION_MS,
  WAGER_DURATION_MS,
} from './GameEngine';
import { REACTION_EMOJIS, RoomConfig, RoomReactionEvent } from '../../../shared/types';

const HOST_MIGRATION_DELAY_MS = 15_000;
const ROOM_IDLE_TTL_MS = 30 * 60 * 1000;
const VETO_VERDICT_DELAY_MS = 1800;

export class RoomManager {
  private io: Server;
  private rooms = new Map<string, Room>();
  private socketToSession = new Map<string, { roomCode: string; playerId: string }>();
  private tvSocketsByRoom = new Map<string, Set<string>>();
  private tvSocketToRoom = new Map<string, string>();
  private roomTimers = new Map<string, NodeJS.Timeout>();
  private hostMigrationTimers = new Map<string, NodeJS.Timeout>();
  private botTimers = new Map<string, NodeJS.Timeout[]>();
  private reactionCooldowns = new Map<string, number>();
  private gcInterval: NodeJS.Timeout;

  constructor(io: Server) {
    this.io = io;
    this.gcInterval = setInterval(() => this.cleanupIdleRooms(), 60_000);
    if (typeof this.gcInterval.unref === 'function') {
      this.gcInterval.unref();
    }
  }

  public destroy(): void {
    clearInterval(this.gcInterval);
    for (const timer of this.roomTimers.values()) clearTimeout(timer);
    for (const timer of this.hostMigrationTimers.values()) clearTimeout(timer);
    for (const list of this.botTimers.values()) list.forEach((t) => clearTimeout(t));
    this.roomTimers.clear();
    this.hostMigrationTimers.clear();
    this.botTimers.clear();
  }

  private clearRoomTimer(code: string): void {
    const existing = this.roomTimers.get(code);
    if (existing) {
      clearTimeout(existing);
      this.roomTimers.delete(code);
    }
  }

  private clearBotTimers(code: string): void {
    const list = this.botTimers.get(code);
    if (list) {
      list.forEach((t) => clearTimeout(t));
      this.botTimers.delete(code);
    }
  }

  private scheduleBotTimer(code: string, fn: () => void, delayMs: number): void {
    const timer = setTimeout(fn, delayMs);
    const list = this.botTimers.get(code) ?? [];
    list.push(timer);
    this.botTimers.set(code, list);
  }

  private schedulePhase(code: string, delayMs: number, fn: () => void): void {
    this.clearRoomTimer(code);
    const timer = setTimeout(() => {
      this.roomTimers.delete(code);
      fn();
    }, delayMs);
    this.roomTimers.set(code, timer);
  }

  private broadcastRoom(room: Room): void {
    const now = Date.now();
    for (const player of room.players.values()) {
      if (!player.isBot && player.socketId && player.isConnected) {
        this.io.to(player.socketId).emit('room:stateSync', {
          room: getPublicRoomState(room, player.id),
          serverTimeNow: now,
        });
      }
    }

    const tvSet = this.tvSocketsByRoom.get(room.code);
    if (tvSet && tvSet.size > 0) {
      const tvSnapshot = getPublicRoomState(room, undefined);
      for (const tvSocketId of tvSet) {
        this.io.to(tvSocketId).emit('room:stateSync', {
          room: tvSnapshot,
          serverTimeNow: now,
        });
      }
    }
  }

  private emitError(socketId: string, code: string, message: string): void {
    this.io.to(socketId).emit('error:notification', { code, message });
  }

  public handleCreateRoom(
    socketId: string,
    playerName: string,
    avatar: string,
    config?: Partial<RoomConfig>,
    deviceId?: string
  ): void {
    this.detachSocket(socketId);

    const code = generateRoomCode(new Set(this.rooms.keys()));
    const { room, host } = createRoom(
      code,
      playerName,
      avatar,
      socketId,
      config,
      Date.now(),
      deviceId
    );
    this.rooms.set(code, room);
    this.socketToSession.set(socketId, { roomCode: code, playerId: host.id });

    this.io.to(socketId).emit('session:created', {
      roomCode: code,
      playerId: host.id,
      sessionToken: host.sessionToken,
      serverTimeNow: Date.now(),
    });
    this.broadcastRoom(room);
  }

  public handleJoinRoom(
    socketId: string,
    rawCode: string,
    playerName: string,
    avatar: string,
    sessionToken?: string,
    deviceId?: string
  ): void {
    const code = (rawCode || '').trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      this.emitError(socketId, 'ROOM_NOT_FOUND', `Sala "${code}" não encontrada.`);
      return;
    }

    this.detachSocket(socketId);
    const { player, reconnected, previousSocketId } = joinOrReconnectPlayer(
      room,
      playerName,
      avatar,
      socketId,
      sessionToken,
      Date.now(),
      deviceId
    );

    if (reconnected && previousSocketId && previousSocketId !== socketId) {
      this.socketToSession.delete(previousSocketId);
      this.reactionCooldowns.delete(previousSocketId);
      this.io.to(previousSocketId).emit('session:replaced', {
        message: 'Este dispositivo entrou na sala em outra aba.',
      });
    }

    this.socketToSession.set(socketId, { roomCode: code, playerId: player.id });

    if (player.isHost) {
      const mTimer = this.hostMigrationTimers.get(code);
      if (mTimer) {
        clearTimeout(mTimer);
        this.hostMigrationTimers.delete(code);
      }
    }

    this.io.to(socketId).emit('session:created', {
      roomCode: code,
      playerId: player.id,
      sessionToken: player.sessionToken,
      serverTimeNow: Date.now(),
    });
    this.broadcastRoom(room);
  }

  public handleWatchTv(socketId: string, rawCode: string): void {
    const code = (rawCode || '').trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      this.emitError(socketId, 'ROOM_NOT_FOUND', `Sala "${code}" não encontrada.`);
      return;
    }
    this.detachSocket(socketId);
    const set = this.tvSocketsByRoom.get(code) ?? new Set<string>();
    set.add(socketId);
    this.tvSocketsByRoom.set(code, set);
    this.tvSocketToRoom.set(socketId, code);

    this.io.to(socketId).emit('tv:connected', {
      roomCode: code,
      serverTimeNow: Date.now(),
    });
    this.io.to(socketId).emit('room:stateSync', {
      room: getPublicRoomState(room, undefined),
      serverTimeNow: Date.now(),
    });
  }

  public handleLeaveRoom(socketId: string): void {
    const session = this.socketToSession.get(socketId);
    if (!session) return;
    this.socketToSession.delete(socketId);
    this.reactionCooldowns.delete(socketId);

    const room = this.rooms.get(session.roomCode);
    if (!room) return;
    const player = room.players.get(session.playerId);
    if (!player) return;

    if (room.state === 'LOBBY') {
      const mTimer = this.hostMigrationTimers.get(room.code);
      if (player.isHost && mTimer) {
        clearTimeout(mTimer);
        this.hostMigrationTimers.delete(room.code);
      }
      removePlayerFromLobby(room, player.id);
      this.broadcastRoom(room);
    } else if (player.socketId === socketId) {
      player.isConnected = false;
      player.socketId = null;
      player.disconnectedAt = Date.now();
      this.broadcastRoom(room);
    }
  }

  public handleDisconnect(socketId: string): void {
    const tvRoom = this.tvSocketToRoom.get(socketId);
    if (tvRoom) {
      this.tvSocketToRoom.delete(socketId);
      const set = this.tvSocketsByRoom.get(tvRoom);
      if (set) {
        set.delete(socketId);
        if (set.size === 0) this.tvSocketsByRoom.delete(tvRoom);
      }
    }

    const session = this.socketToSession.get(socketId);
    if (!session) return;
    this.socketToSession.delete(socketId);
    this.reactionCooldowns.delete(socketId);

    const room = this.rooms.get(session.roomCode);
    if (!room) return;
    const player = room.players.get(session.playerId);
    if (!player || player.socketId !== socketId) return;

    player.isConnected = false;
    player.socketId = null;
    player.disconnectedAt = Date.now();
    room.lastActivityAt = Date.now();

    if (player.isHost) {
      const existing = this.hostMigrationTimers.get(room.code);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => {
        this.hostMigrationTimers.delete(room.code);
        const r = this.rooms.get(session.roomCode);
        if (!r) return;
        const promoted = migrateHostIfNeeded(r);
        if (promoted) {
          this.broadcastRoom(r);
        }
      }, HOST_MIGRATION_DELAY_MS);
      this.hostMigrationTimers.set(room.code, timer);
    }

    this.broadcastRoom(room);

    if (room.state === 'ANSWERING' && allActivePlayersVoted(room)) {
      this.schedulePhase(room.code, 400, () => this.enterReveal(room));
    }
  }

  private detachSocket(socketId: string): void {
    const tvRoom = this.tvSocketToRoom.get(socketId);
    if (tvRoom) {
      this.tvSocketToRoom.delete(socketId);
      const set = this.tvSocketsByRoom.get(tvRoom);
      if (set) {
        set.delete(socketId);
        if (set.size === 0) this.tvSocketsByRoom.delete(tvRoom);
      }
    }

    const prev = this.socketToSession.get(socketId);
    if (!prev) return;
    this.socketToSession.delete(socketId);
    const room = this.rooms.get(prev.roomCode);
    if (!room) return;
    const player = room.players.get(prev.playerId);
    if (player && player.socketId === socketId) {
      player.isConnected = false;
      player.socketId = null;
      player.disconnectedAt = Date.now();
    }
  }

  private getSession(socketId: string): { room: Room; playerId: string } | null {
    const session = this.socketToSession.get(socketId);
    if (!session) return null;
    const room = this.rooms.get(session.roomCode);
    if (!room) return null;
    return { room, playerId: session.playerId };
  }

  public handleCreateCouple(socketId: string, coupleName?: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const res = createCouple(s.room, s.playerId, coupleName);
    if (!res.ok) {
      this.emitError(socketId, 'COUPLE_ERROR', res.error);
      return;
    }
    this.broadcastRoom(s.room);
  }

  public handleJoinCouple(socketId: string, coupleId: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const res = joinCouple(s.room, s.playerId, coupleId);
    if (!res.ok) {
      this.emitError(socketId, 'COUPLE_ERROR', res.error);
      return;
    }
    this.broadcastRoom(s.room);
  }

  public handleLeaveCouple(socketId: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const res = leaveCouple(s.room, s.playerId);
    if (!res.ok) {
      this.emitError(socketId, 'COUPLE_ERROR', res.error);
      return;
    }
    this.broadcastRoom(s.room);
  }

  public handleUpdateConfig(socketId: string, patch: Partial<RoomConfig>): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const res = updateConfig(s.room, s.playerId, patch);
    if (!res.ok) {
      this.emitError(socketId, 'CONFIG_ERROR', res.error);
      return;
    }
    this.broadcastRoom(s.room);
  }

  public handleAddCustomQuestion(socketId: string, text: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const res = addCustomQuestion(s.room, s.playerId, text);
    if (!res.ok) {
      this.emitError(socketId, 'CUSTOM_Q_ERROR', res.error);
      return;
    }
    this.broadcastRoom(s.room);
  }

  public handleAddBotPartner(socketId: string, coupleId: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const res = addBotPartner(s.room, s.playerId, coupleId);
    if (!res.ok) {
      this.emitError(socketId, 'BOT_ERROR', res.error);
      return;
    }
    this.broadcastRoom(s.room);
  }

  public handleAddBotCouple(socketId: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const res = addBotCouple(s.room, s.playerId);
    if (!res.ok) {
      this.emitError(socketId, 'BOT_ERROR', res.error);
      return;
    }
    this.broadcastRoom(s.room);
  }

  public handleRemoveBotCouple(socketId: string, coupleId: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const res = removeBotCouple(s.room, s.playerId, coupleId);
    if (!res.ok) {
      this.emitError(socketId, 'BOT_ERROR', res.error);
      return;
    }
    this.broadcastRoom(s.room);
  }

  public handleStartGame(socketId: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const player = s.room.players.get(s.playerId);
    if (!player?.isHost) {
      this.emitError(socketId, 'NOT_HOST', 'Apenas o Host pode iniciar a partida.');
      return;
    }
    const check = canStartGame(s.room);
    if (!check.ok) {
      this.emitError(socketId, 'START_ERROR', check.error);
      return;
    }

    resetScoresForNewMatch(s.room);
    this.startRound(s.room, 1);
  }

  private startRound(
    room: Room,
    roundNumber: number,
    override?: { modifier: 'SPEED_ROUND'; isSuddenDeath: true; eligibleCoupleIds: string[] }
  ): void {
    this.clearBotTimers(room.code);
    const round = prepareRound(room, roundNumber, Date.now(), override);
    this.broadcastRoom(room);

    this.schedulePhase(room.code, INTRO_DURATION_MS, () => {
      if (round.modifier === 'ALL_IN') {
        this.enterWager(room);
      } else {
        this.enterAnswering(room);
      }
    });
  }

  private enterWager(room: Room): void {
    const round = room.currentRound;
    if (!round) return;
    const now = Date.now();
    room.state = 'WAGER';
    round.phaseStartedAt = now;
    round.phaseEndsAt = now + WAGER_DURATION_MS;
    round.answerStartsAt = null;
    this.broadcastRoom(room);

    for (const couple of getEligibleCouples(room)) {
      if (couple.isBotCouple) {
        const botId = couple.playerIds[0];
        const delay = 1000 + Math.random() * 1800;
        this.scheduleBotTimer(room.code, () => {
          if (room.state !== 'WAGER') return;
          setCoupleWager(room, botId, Math.random() < 0.6);
          this.broadcastRoom(room);
          if (allCouplesWagered(room)) {
            this.schedulePhase(room.code, 700, () => this.enterAnswering(room));
          }
        }, delay);
      }
    }

    this.schedulePhase(room.code, WAGER_DURATION_MS, () => {
      for (const couple of getEligibleCouples(room)) {
        if (round.wagersByCoupleId[couple.id] === null) {
          round.wagersByCoupleId[couple.id] = false;
        }
      }
      this.enterAnswering(room);
    });
  }

  public handleSetWager(socketId: string, wager: boolean): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const res = setCoupleWager(s.room, s.playerId, wager);
    if (!res.ok) {
      this.emitError(socketId, 'WAGER_ERROR', res.error);
      return;
    }
    this.broadcastRoom(s.room);

    if (allCouplesWagered(s.room)) {
      this.schedulePhase(s.room.code, 700, () => this.enterAnswering(s.room));
    }
  }

  public handleUsePowerUp(socketId: string, type: 'SHIELD' | 'DOUBLE'): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const res = usePowerUp(s.room, s.playerId, type);
    if (!res.ok) {
      this.emitError(socketId, 'POWERUP_ERROR', res.error);
      return;
    }
    this.broadcastRoom(s.room);
  }

  private enterAnswering(room: Room): void {
    const round = room.currentRound;
    if (!round) return;
    this.clearBotTimers(room.code);

    const now = Date.now();
    const answerSeconds = round.isSuddenDeath
      ? SUDDEN_DEATH_SECONDS
      : round.modifier === 'SPEED_ROUND'
        ? room.config.speedRoundSeconds
        : room.config.answerTimeSeconds;
    const totalMs = READ_LOCK_MS + answerSeconds * 1000;

    room.state = 'ANSWERING';
    round.phaseStartedAt = now;
    round.answerStartsAt = now + READ_LOCK_MS;
    round.phaseEndsAt = now + totalMs;
    this.broadcastRoom(room);

    const allCoupleIds = getCompleteCouples(room).map((c) => c.id);

    for (const couple of getEligibleCouples(room)) {
      const [idA, idB] = couple.playerIds;
      const pA = room.players.get(idA);
      const pB = room.players.get(idB);
      const willMatch = Math.random() < 0.65;

      let sharedTarget: string;
      let altTarget: string;

      if (round.modifier === 'MULTIPLE_CHOICE') {
        const optCount = round.question.options?.length ?? 4;
        const a = Math.floor(Math.random() * optCount);
        const b = (a + 1 + Math.floor(Math.random() * (optCount - 1))) % optCount;
        sharedTarget = String(a);
        altTarget = String(b);
      } else if (round.modifier === 'SCALE_1_5') {
        const a = 1 + Math.floor(Math.random() * 5);
        const b = Math.min(5, Math.max(1, a + (Math.random() < 0.5 ? 2 : -2)));
        sharedTarget = String(a);
        altTarget = String(b);
      } else if (round.modifier === 'CROWD_COUPLE') {
        sharedTarget = allCoupleIds[Math.floor(Math.random() * allCoupleIds.length)];
        altTarget = allCoupleIds[Math.floor(Math.random() * allCoupleIds.length)];
      } else {
        sharedTarget = Math.random() < 0.5 ? idA : idB;
        altTarget = sharedTarget === idA ? idB : idA;
      }

      const scheduleBotVote = (botId: string, partnerId: string, preferredTarget: string) => {
        const windowMs = Math.max(1200, Math.min(5500, answerSeconds * 1000 * 0.55));
        const delay = READ_LOCK_MS + 500 + Math.random() * windowMs;
        this.scheduleBotTimer(room.code, () => {
          if (room.state !== 'ANSWERING') return;
          const partnerVote = room.currentRound?.votesByPlayerId[partnerId];
          let target = preferredTarget;
          if (!couple.isBotCouple && partnerVote && round.modifier !== 'CROWD_COUPLE') {
            if (Math.random() < 0.68) {
              target = partnerVote.targetPlayerId;
            }
          }
          submitVote(room, botId, target, Date.now());
          this.broadcastRoom(room);
          if (allActivePlayersVoted(room)) {
            this.schedulePhase(room.code, 600, () => this.enterReveal(room));
          }
        }, delay);
      };

      if (pA?.isBot) {
        scheduleBotVote(idA, idB, sharedTarget);
      }
      if (pB?.isBot) {
        const targetB = couple.isBotCouple ? (willMatch ? sharedTarget : altTarget) : sharedTarget;
        scheduleBotVote(idB, idA, targetB);
      }
    }

    this.schedulePhase(room.code, totalMs, () => {
      this.enterReveal(room);
    });
  }

  public handleSubmitVote(socketId: string, targetValue: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const res = submitVote(s.room, s.playerId, targetValue, Date.now());
    if (!res.ok) {
      this.emitError(socketId, 'VOTE_ERROR', res.error);
      return;
    }
    this.broadcastRoom(s.room);

    if (allActivePlayersVoted(s.room)) {
      this.schedulePhase(s.room.code, 600, () => this.enterReveal(s.room));
    }
  }

  private enterReveal(room: Room): void {
    if (room.state !== 'ANSWERING') return;
    this.clearBotTimers(room.code);
    const round = room.currentRound;
    if (!round) return;

    const results = resolveRound(room);
    const now = Date.now();
    const duration = results.length * room.config.revealDurationMsPerCouple + 900;

    room.state = 'REVEAL_SEQUENCE';
    round.phaseStartedAt = now;
    round.phaseEndsAt = now + duration;
    round.isPaused = false;
    round.pausedAt = null;
    this.broadcastRoom(room);

    this.schedulePhase(room.code, duration, () => {
      this.enterLeaderboard(room);
    });
  }

  public handleRequestVeto(socketId: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const round = s.room.currentRound;
    if (!round) return;

    const prevRemainingMs = Math.max(1200, round.phaseEndsAt - Date.now());
    const res = startTableVeto(s.room, s.playerId, Date.now());
    if (!res.ok) {
      this.emitError(socketId, 'VETO_ERROR', res.error);
      return;
    }

    this.clearRoomTimer(s.room.code);
    this.clearBotTimers(s.room.code);
    this.broadcastRoom(s.room);

    // Bots fora do casal recorrente votam automaticamente
    const judges = getEligibleJudgePlayers(s.room);
    for (const judge of judges) {
      if (judge.isBot) {
        const delay = 1100 + Math.random() * 1700;
        this.scheduleBotTimer(s.room.code, () => {
          if (s.room.state !== 'TABLE_VETO' || !s.room.currentRound?.activeVeto) return;
          submitVetoVote(s.room, judge.id, Math.random() < 0.55);
          this.broadcastRoom(s.room);
          this.checkVetoComplete(s.room, prevRemainingMs);
        }, delay);
      }
    }

    this.schedulePhase(s.room.code, VETO_DURATION_MS, () => {
      this.finishTableVeto(s.room, prevRemainingMs);
    });
  }

  public handleVoteVeto(socketId: string, approve: boolean): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const res = submitVetoVote(s.room, s.playerId, approve);
    if (!res.ok) {
      this.emitError(socketId, 'VETO_ERROR', res.error);
      return;
    }
    this.broadcastRoom(s.room);
    this.checkVetoComplete(s.room, 2200);
  }

  private checkVetoComplete(room: Room, resumeMs: number): void {
    const veto = room.currentRound?.activeVeto;
    if (!veto || veto.verdict !== null) return;
    const judges = getEligibleJudgePlayers(room);
    const votedCount = Object.keys(veto.votesByPlayerId).length;
    if (judges.length > 0 && votedCount >= judges.length) {
      this.finishTableVeto(room, resumeMs);
    }
  }

  private finishTableVeto(room: Room, resumeMs: number): void {
    const round = room.currentRound;
    if (!round || !round.activeVeto || round.activeVeto.verdict !== null) return;
    this.clearBotTimers(room.code);
    resolveTableVeto(room);
    this.broadcastRoom(room);

    this.schedulePhase(room.code, VETO_VERDICT_DELAY_MS, () => {
      if (room.state !== 'TABLE_VETO') return;
      round.activeVeto = null;
      const now = Date.now();
      room.state = 'REVEAL_SEQUENCE';
      // Retoma para o restante da revelação de forma limpa
      round.phaseEndsAt = now + resumeMs;
      round.phaseStartedAt = Math.min(round.phaseStartedAt, now - 100);
      this.broadcastRoom(room);
      this.schedulePhase(room.code, resumeMs, () => {
        this.enterLeaderboard(room);
      });
    });
  }

  private enterLeaderboard(room: Room): void {
    const round = room.currentRound;
    if (!round) return;
    const now = Date.now();
    room.state = 'LEADERBOARD';
    round.phaseStartedAt = now;
    round.activeVeto = null;

    if (room.config.autoAdvanceLeaderboard) {
      round.phaseEndsAt = now + room.config.leaderboardDurationMs;
      this.schedulePhase(room.code, room.config.leaderboardDurationMs, () => {
        this.advanceAfterLeaderboard(room);
      });
    } else {
      round.phaseEndsAt = now;
    }
    this.broadcastRoom(room);
  }

  private advanceAfterLeaderboard(room: Room): void {
    const round = room.currentRound;
    if (!round) return;
    if (round.roundNumber >= room.roundSchedule.length) {
      // Verifica empate em 1º lugar para Morte Súbita
      if (room.config.enableSuddenDeath && room.suddenDeathCount < MAX_SUDDEN_DEATH_ROUNDS) {
        const tiedIds = getTiedFirstPlaceCoupleIds(room);
        if (tiedIds.length >= 2) {
          room.suddenDeathCount += 1;
          this.startRound(room, round.roundNumber + 1, {
            modifier: 'SPEED_ROUND',
            isSuddenDeath: true,
            eligibleCoupleIds: tiedIds,
          });
          return;
        }
      }

      room.state = 'GAME_OVER';
      room.awards = computeAwards(room);
      room.lastActivityAt = Date.now();
      this.clearRoomTimer(room.code);
      this.broadcastRoom(room);
    } else {
      this.startRound(room, round.roundNumber + 1);
    }
  }

  public handleNextPhase(socketId: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const player = s.room.players.get(s.playerId);
    if (!player?.isHost) {
      this.emitError(socketId, 'NOT_HOST', 'Apenas o Host pode avançar a fase.');
      return;
    }

    if (s.room.state === 'REVEAL_SEQUENCE') {
      this.clearRoomTimer(s.room.code);
      this.enterLeaderboard(s.room);
    } else if (s.room.state === 'LEADERBOARD') {
      this.clearRoomTimer(s.room.code);
      this.advanceAfterLeaderboard(s.room);
    }
  }

  public handleTogglePauseReveal(socketId: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const player = s.room.players.get(s.playerId);
    if (!player?.isHost) {
      this.emitError(socketId, 'NOT_HOST', 'Apenas o Host pode pausar a revelação.');
      return;
    }
    const round = s.room.currentRound;
    if (s.room.state !== 'REVEAL_SEQUENCE' || !round) return;

    const now = Date.now();
    if (!round.isPaused) {
      this.clearRoomTimer(s.room.code);
      round.isPaused = true;
      round.pausedAt = now;
      s.room.lastActivityAt = now;
      this.broadcastRoom(s.room);
    } else {
      const pausedDelta = Math.max(0, now - (round.pausedAt ?? now));
      round.phaseStartedAt += pausedDelta;
      round.phaseEndsAt += pausedDelta;
      round.isPaused = false;
      round.pausedAt = null;
      s.room.lastActivityAt = now;
      const remainingMs = Math.max(400, round.phaseEndsAt - now);
      this.broadcastRoom(s.room);
      this.schedulePhase(s.room.code, remainingMs, () => {
        this.enterLeaderboard(s.room);
      });
    }
  }

  public handleReaction(socketId: string, emoji: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    if (
      s.room.state !== 'REVEAL_SEQUENCE' &&
      s.room.state !== 'TABLE_VETO' &&
      s.room.state !== 'LEADERBOARD' &&
      s.room.state !== 'GAME_OVER'
    ) {
      return;
    }
    if (!REACTION_EMOJIS.includes(emoji as (typeof REACTION_EMOJIS)[number])) {
      return;
    }

    const now = Date.now();
    const lastSent = this.reactionCooldowns.get(socketId) ?? 0;
    if (now - lastSent < 350) return;
    this.reactionCooldowns.set(socketId, now);

    const sender = s.room.players.get(s.playerId);
    if (!sender) return;

    const event: RoomReactionEvent = {
      id: `rx_${crypto.randomBytes(4).toString('hex')}`,
      emoji,
      senderName: sender.name.replace(' (Bot)', ''),
    };

    for (const p of s.room.players.values()) {
      if (!p.isBot && p.socketId && p.isConnected) {
        this.io.to(p.socketId).emit('room:reaction', event);
      }
    }
    const tvSet = this.tvSocketsByRoom.get(s.room.code);
    if (tvSet) {
      for (const tvId of tvSet) {
        this.io.to(tvId).emit('room:reaction', event);
      }
    }
  }

  public handleEndGameEarly(
    socketId: string,
    destination: 'podium' | 'lobby' = 'podium'
  ): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const player = s.room.players.get(s.playerId);
    if (!player?.isHost) {
      this.emitError(socketId, 'NOT_HOST', 'Apenas o Host pode encerrar a partida.');
      return;
    }
    if (s.room.state === 'LOBBY') return;

    if (destination === 'lobby') {
      this.handleRestartGame(socketId);
      return;
    }

    this.clearRoomTimer(s.room.code);
    this.clearBotTimers(s.room.code);
    s.room.state = 'GAME_OVER';
    s.room.awards = computeAwards(s.room);
    s.room.lastActivityAt = Date.now();
    this.broadcastRoom(s.room);
  }

  public handleRestartGame(socketId: string): void {
    const s = this.getSession(socketId);
    if (!s) return;
    const player = s.room.players.get(s.playerId);
    if (!player?.isHost) {
      this.emitError(socketId, 'NOT_HOST', 'Apenas o Host pode reiniciar a partida.');
      return;
    }

    this.clearRoomTimer(s.room.code);
    this.clearBotTimers(s.room.code);
    s.room.state = 'LOBBY';
    s.room.currentRound = null;
    s.room.awards = [];
    s.room.suddenDeathCount = 0;
    for (const couple of s.room.couples.values()) {
      couple.score = 0;
      couple.currentStreak = 0;
      couple.maxStreak = 0;
      couple.correctCount = 0;
      couple.shotsTaken = 0;
      couple.totalResponseTimeMs = 0;
      couple.previousRank = null;
      couple.lastRoundDelta = 0;
      couple.shieldAvailable = s.room.config.enablePowerUps;
      couple.doubleCardAvailable = s.room.config.enablePowerUps;
      couple.vetoAvailable = s.room.config.enableTableVeto;
    }
    this.broadcastRoom(s.room);
  }

  private cleanupIdleRooms(): void {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      const anyConnectedHuman = Array.from(room.players.values()).some(
        (p) => !p.isBot && p.isConnected
      );
      const anyTv = (this.tvSocketsByRoom.get(code)?.size ?? 0) > 0;
      if (!anyConnectedHuman && !anyTv && now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
        this.clearRoomTimer(code);
        this.clearBotTimers(code);
        const mTimer = this.hostMigrationTimers.get(code);
        if (mTimer) {
          clearTimeout(mTimer);
          this.hostMigrationTimers.delete(code);
        }
        this.rooms.delete(code);
      }
    }
  }
}
