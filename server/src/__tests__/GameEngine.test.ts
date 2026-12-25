import { describe, expect, it } from 'vitest';
import {
  addCustomQuestion,
  buildRoundSchedule,
  canStartGame,
  createCouple,
  createRoom,
  getLeaderboard,
  getPublicRoomState,
  getTiedFirstPlaceCoupleIds,
  joinCouple,
  joinOrReconnectPlayer,
  migrateHostIfNeeded,
  pickNextQuestion,
  prepareRound,
  removePlayerFromLobby,
  resetScoresForNewMatch,
  resolveRound,
  resolveTableVeto,
  setCoupleWager,
  startTableVeto,
  submitVetoVote,
  submitVote,
  usePowerUp,
} from '../game/GameEngine';
import { ALL_SPECIAL_MODIFIERS, DEFAULT_ROOM_CONFIG } from '../../../shared/types';
import {
  GROUP_QUESTIONS,
  MULTI_CHOICE_QUESTIONS,
  QUESTIONS,
  SCALE_QUESTIONS,
} from '../data/questions';

function setupTwoCouples(configOverrides = {}) {
  const { room, host } = createRoom(
    'TEST',
    'Ana',
    '🥰',
    'sock-1',
    configOverrides
  );
  const p2 = joinOrReconnectPlayer(room, 'Lucas', '😎', 'sock-2').player;
  const p3 = joinOrReconnectPlayer(room, 'Bia', '🔥', 'sock-3').player;
  const p4 = joinOrReconnectPlayer(room, 'Pedro', '😂', 'sock-4').player;

  const c1 = createCouple(room, host.id);
  expect(c1.ok).toBe(true);
  if (!c1.ok) throw new Error(c1.error);
  expect(joinCouple(room, p2.id, c1.couple.id).ok).toBe(true);

  const c2 = createCouple(room, p3.id, 'Bia & Pedro');
  expect(c2.ok).toBe(true);
  if (!c2.ok) throw new Error(c2.error);
  expect(joinCouple(room, p4.id, c2.couple.id).ok).toBe(true);

  return { room, host, p2, p3, p4, c1: c1.couple, c2: c2.couple };
}

describe('GameEngine', () => {
  it('tem mais de 165 perguntas com todas as 7 categorias', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(165);
    expect(QUESTIONS.some((q) => q.category === 'DAILY_LIFE')).toBe(true);
    expect(QUESTIONS.some((q) => q.category === 'FUNNY')).toBe(true);
    expect(QUESTIONS.some((q) => q.category === 'ROMANCE')).toBe(true);
    expect(QUESTIONS.some((q) => q.category === 'CLIMAO' && !q.isSpicy)).toBe(true);
    expect(QUESTIONS.some((q) => q.category === 'FUTURO' && !q.isSpicy)).toBe(true);
    expect(QUESTIONS.some((q) => q.category === 'SOCIAL' && !q.isSpicy)).toBe(true);
    expect(QUESTIONS.some((q) => q.category === 'SPICY' && q.isSpicy)).toBe(true);
  });

  it('garante que todos os modos selecionados aparecem na partida (50 execuções)', () => {
    const selected = [
      'NORMAL',
      'DOUBLE_POINTS',
      'SPEED_ROUND',
      'SPICY',
      'CLIMAO',
      'SHOT_PENALTY',
      'ALL_IN',
    ] as const;

    for (let i = 0; i < 50; i++) {
      const schedule = buildRoundSchedule({
        ...DEFAULT_ROOM_CONFIG,
        totalRounds: 10,
        enableSpicy: true,
        enabledModifiers: [...selected],
      });
      expect(schedule).toHaveLength(10);
      expect(schedule[0]).toBe('NORMAL');
      for (const mod of selected) {
        if (mod !== 'NORMAL') {
          expect(schedule).toContain(mod);
        }
      }
    }

    // Sem picante quando enableSpicy=false
    const noSpicy = buildRoundSchedule({
      ...DEFAULT_ROOM_CONFIG,
      totalRounds: 10,
      enableSpicy: false,
      enabledModifiers: [...selected],
    });
    expect(noSpicy).not.toContain('SPICY');
    expect(noSpicy).toContain('CLIMAO');
  });

  it('concede bônus de sequência apenas a cada bloco de 3 acertos seguidos (3, 6, 9...)', () => {
    const { room, host, p2, c1 } = setupTwoCouples({
      totalRounds: 6,
      enableStreakBonus: true,
    });
    resetScoresForNewMatch(room);
    room.roundSchedule = ['NORMAL', 'NORMAL', 'NORMAL', 'NORMAL', 'NORMAL', 'NORMAL'];

    const deltas: number[] = [];
    for (let rn = 1; rn <= 6; rn++) {
      const r = prepareRound(room, rn, 1000);
      room.state = 'ANSWERING';
      r.answerStartsAt = 1000;
      submitVote(room, host.id, host.id, 2000);
      submitVote(room, p2.id, host.id, 2000);
      const res = resolveRound(room).find((item) => item.coupleId === c1.id)!;
      deltas.push(res.pointsDelta);
    }

    expect(deltas).toEqual([1, 1, 2, 1, 1, 2]);
    expect(c1.score).toBe(8);
  });

  it('respeita filtro de categorias (enabledCategories) e rodada CLIMAO', () => {
    const { room } = setupTwoCouples({
      enabledCategories: ['CLIMAO'],
    });
    for (let i = 0; i < 5; i++) {
      const q = pickNextQuestion(room, 'NORMAL');
      expect(q.category).toBe('CLIMAO');
    }
    const qClimao = pickNextQuestion(room, 'CLIMAO');
    expect(qClimao.category).toBe('CLIMAO');
  });

  it('valida máximo de 2 jogadores por casal e mínimo de 2 casais para iniciar', () => {
    const { room, host } = createRoom('AB12', 'Ana', '🥰', 's1');
    const p2 = joinOrReconnectPlayer(room, 'Lucas', '😎', 's2').player;
    const p3 = joinOrReconnectPlayer(room, 'Extra', '😂', 's3').player;

    const c1 = createCouple(room, host.id);
    if (!c1.ok) throw new Error('falha');
    expect(joinCouple(room, p2.id, c1.couple.id).ok).toBe(true);
    expect(c1.couple.name).toBe('Ana & Lucas');

    const overflow = joinCouple(room, p3.id, c1.couple.id);
    expect(overflow.ok).toBe(false);

    const startCheck = canStartGame(room);
    expect(startCheck.ok).toBe(false);
  });

  it('valida match normalizado por targetPlayerId (acerto, ambos Eu, timeout)', () => {
    const { room, host, p2, p3, p4, c1, c2 } = setupTwoCouples({ totalRounds: 3 });
    resetScoresForNewMatch(room);
    room.roundSchedule = ['NORMAL', 'NORMAL', 'NORMAL'];
    const round = prepareRound(room, 1, 1000);
    room.state = 'ANSWERING';
    round.answerStartsAt = 1000;

    // Casal 1: Ana escolhe Lucas, Lucas escolhe "Eu" (Lucas) => MATCH!
    expect(submitVote(room, host.id, p2.id, 2500).ok).toBe(true);
    expect(submitVote(room, p2.id, p2.id, 3000).ok).toBe(true);

    // Casal 2: ambos escolhem "Eu" => ERRO!
    expect(submitVote(room, p3.id, p3.id, 2000).ok).toBe(true);
    expect(submitVote(room, p4.id, p4.id, 2200).ok).toBe(true);

    const results = resolveRound(room);
    const r1 = results.find((r) => r.coupleId === c1.id)!;
    const r2 = results.find((r) => r.coupleId === c2.id)!;
    expect(r1.matched).toBe(true);
    expect(r1.pointsDelta).toBe(1);
    expect(r2.matched).toBe(false);
    expect(r2.pointsDelta).toBe(0);
    expect(results[0].coupleId).toBe(c1.id); // Acertos aparecem primeiro

    // Timeout
    const round2 = prepareRound(room, 2, 5000);
    room.state = 'ANSWERING';
    round2.answerStartsAt = 5000;
    submitVote(room, host.id, host.id, 6000);
    // p2 não vota (timeout)
    const results2 = resolveRound(room);
    expect(results2.find((r) => r.coupleId === c1.id)!.matched).toBe(false);
  });

  it('aplica modificadores DOUBLE_POINTS, SHOT_PENALTY (com/sem álcool), ALL_IN e STREAK_BONUS', () => {
    const { room, host, p2, p3, p4, c1, c2 } = setupTwoCouples({
      totalRounds: 5,
      enableDrinksMode: true,
      enableStreakBonus: true,
    });
    resetScoresForNewMatch(room);
    room.roundSchedule = ['NORMAL', 'NORMAL', 'DOUBLE_POINTS', 'SHOT_PENALTY', 'ALL_IN'];

    // Rodadas 1 e 2: c1 acerta ambas (streak 2)
    for (const rn of [1, 2]) {
      const r = prepareRound(room, rn, 1000);
      room.state = 'ANSWERING';
      r.answerStartsAt = 1000;
      submitVote(room, host.id, host.id, 2000);
      submitVote(room, p2.id, host.id, 2000);
      resolveRound(room);
    }
    expect(c1.score).toBe(2);
    expect(c1.currentStreak).toBe(2);

    // Rodada 3: DOUBLE_POINTS + 3º acerto seguido => +2 + 1 streak = +3
    const r3 = prepareRound(room, 3, 1000);
    room.state = 'ANSWERING';
    r3.answerStartsAt = 1000;
    submitVote(room, host.id, p2.id, 2000);
    submitVote(room, p2.id, p2.id, 2000);
    const res3 = resolveRound(room).find((r) => r.coupleId === c1.id)!;
    expect(res3.pointsDelta).toBe(3);
    expect(res3.streakBonusApplied).toBe(true);
    expect(c1.score).toBe(5);

    // Rodada 4: SHOT_PENALTY (c2 erra e leva shot)
    const r4 = prepareRound(room, 4, 1000);
    room.state = 'ANSWERING';
    r4.answerStartsAt = 1000;
    submitVote(room, host.id, host.id, 2000);
    submitVote(room, p2.id, host.id, 2000);
    submitVote(room, p3.id, p3.id, 2000);
    submitVote(room, p4.id, p4.id, 2000);
    const res4 = resolveRound(room);
    const r4c2 = res4.find((r) => r.coupleId === c2.id)!;
    expect(r4c2.penaltyText).toBeTruthy();
    expect(c2.shotsTaken).toBe(1);

    // Rodada 5: ALL_IN (c2 aposta dobrado e erra com score 0 => piso 0; c1 aposta dobrado e acerta no streak 5 => +2, sem bônus pois bônus só no 3º, 6º, 9º...)
    const r5 = prepareRound(room, 5, 1000);
    room.state = 'WAGER';
    expect(setCoupleWager(room, host.id, true).ok).toBe(true);
    expect(setCoupleWager(room, p3.id, true).ok).toBe(true);
    room.state = 'ANSWERING';
    r5.answerStartsAt = 1000;
    submitVote(room, host.id, host.id, 2000);
    submitVote(room, p2.id, host.id, 2000);
    submitVote(room, p3.id, p3.id, 2000);
    submitVote(room, p4.id, p4.id, 2000);
    const res5 = resolveRound(room);
    expect(res5.find((r) => r.coupleId === c2.id)!.pointsDelta).toBe(0);
    expect(c2.score).toBe(0);
    expect(res5.find((r) => r.coupleId === c1.id)!.pointsDelta).toBe(2);
    expect(res5.find((r) => r.coupleId === c1.id)!.streakBonusApplied).toBe(false);

    // Modo sem álcool retorna prenda sóbria
    room.config.enableDrinksMode = false;
    room.roundSchedule[0] = 'SHOT_PENALTY';
    const rSober = prepareRound(room, 1, 1000);
    room.state = 'ANSWERING';
    rSober.answerStartsAt = 1000;
    const resSober = resolveRound(room);
    expect(resSober[0].penaltyText).not.toContain('shot');
  });

  it('ordena ranking por pontos, maior streak e tempo médio', () => {
    const { room, host, p2, p3, p4, c1, c2 } = setupTwoCouples();
    resetScoresForNewMatch(room);
    room.roundSchedule = ['NORMAL'];
    const r = prepareRound(room, 1, 0);
    room.state = 'ANSWERING';
    r.answerStartsAt = 0;

    // Ambos acertam, mas c2 é mais rápido
    submitVote(room, host.id, host.id, 4000);
    submitVote(room, p2.id, host.id, 4000);
    submitVote(room, p3.id, p3.id, 1500);
    submitVote(room, p4.id, p3.id, 1500);
    resolveRound(room);

    const board = getLeaderboard(room);
    expect(board[0].coupleId).toBe(c2.id);
    expect(board[1].coupleId).toBe(c1.id);
  });

  it('respeita anti-peek no estado público e nunca vaza sessionToken ou votos de terceiros', () => {
    const { room, host, p2 } = setupTwoCouples();
    resetScoresForNewMatch(room);
    room.roundSchedule = ['NORMAL'];
    const r = prepareRound(room, 1, 1000);
    room.state = 'ANSWERING';
    r.answerStartsAt = 1000;

    submitVote(room, host.id, p2.id, 1500);

    const pubHost = getPublicRoomState(room, host.id);
    const pubOther = getPublicRoomState(room, p2.id);

    expect(pubHost.currentRound?.myVotedTargetId).toBe(p2.id);
    expect(pubOther.currentRound?.myVotedTargetId).toBeNull();
    expect(pubOther.currentRound?.votedPlayerIds).toContain(host.id);
    expect(pubOther.currentRound?.results).toEqual([]);
    expect((pubOther.players[0] as unknown as Record<string, unknown>).sessionToken).toBeUndefined();
  });

  it('migra Host quando desconectado e evita repetição de perguntas', () => {
    const { room, host } = setupTwoCouples();
    host.isConnected = false;
    const promoted = migrateHostIfNeeded(room);
    expect(promoted).not.toBeNull();
    expect(promoted!.isHost).toBe(true);
    expect(host.isHost).toBe(false);

    const seen = new Set<string>();
    const nonSpicyCount = QUESTIONS.filter((q) => !q.isSpicy).length;
    for (let i = 0; i < nonSpicyCount; i++) {
      const q = pickNextQuestion(room, 'NORMAL');
      expect(seen.has(q.id)).toBe(false);
      seen.add(q.id);
    }
  });

  it('gera agenda de rodadas com aquecimento normal e sem picante quando desativado', () => {
    const schedule = buildRoundSchedule({
      ...DEFAULT_ROOM_CONFIG,
      totalRounds: 10,
      enableSpicy: false,
      enabledModifiers: ['NORMAL', 'DOUBLE_POINTS', 'SPEED_ROUND', 'SHOT_PENALTY', 'ALL_IN'],
    });
    expect(schedule).toHaveLength(10);
    expect(schedule[0]).toBe('NORMAL');
    expect(schedule).not.toContain('SPICY');
    expect(schedule).toContain('DOUBLE_POINTS');
    expect(schedule).toContain('SPEED_ROUND');
    expect(schedule).toContain('SHOT_PENALTY');
    expect(schedule).toContain('ALL_IN');
  });

  it('deduplica login pelo mesmo deviceId sem criar usuário duplicado', () => {
    const { room, host } = createRoom(
      'DEV1',
      'Ana',
      '🥰',
      'sock-a',
      {},
      1000,
      'device-ana-123'
    );
    const c1 = createCouple(room, host.id);
    expect(c1.ok).toBe(true);

    // Simula queda e reabertura sem sessionToken, mas com mesmo deviceId
    host.isConnected = false;
    const rejoin = joinOrReconnectPlayer(
      room,
      'Ana (nova aba)',
      '🔥',
      'sock-b',
      undefined,
      2000,
      'device-ana-123'
    );
    expect(rejoin.reconnected).toBe(true);
    expect(rejoin.previousSocketId).toBe('sock-a');
    expect(rejoin.player.id).toBe(host.id);
    expect(rejoin.player.coupleId).toBe(c1.ok ? c1.couple.id : null);
    expect(rejoin.player.isHost).toBe(true);
    expect(rejoin.player.isConnected).toBe(true);
    expect(room.players.size).toBe(1);

    // Outro dispositivo cria novo jogador normalmente
    const other = joinOrReconnectPlayer(
      room,
      'Lucas',
      '😎',
      'sock-c',
      undefined,
      3000,
      'device-lucas-456'
    );
    expect(other.reconnected).toBe(false);
    expect(room.players.size).toBe(2);

    // Sair no Lobby remove jogador e migra Host
    expect(removePlayerFromLobby(room, host.id)).toBe(true);
    expect(room.players.size).toBe(1);
    expect(other.player.isHost).toBe(true);
  });

  it('possui os novos bancos especiais (230+ perguntas totais)', () => {
    expect(MULTI_CHOICE_QUESTIONS.length).toBeGreaterThanOrEqual(20);
    expect(GROUP_QUESTIONS.length).toBeGreaterThanOrEqual(20);
    expect(SCALE_QUESTIONS.length).toBeGreaterThanOrEqual(20);
    expect(
      QUESTIONS.length +
        MULTI_CHOICE_QUESTIONS.length +
        GROUP_QUESTIONS.length +
        SCALE_QUESTIONS.length
    ).toBeGreaterThanOrEqual(230);
  });

  it('garante todas as 11 dinâmicas quando totalRounds >= 12', () => {
    const schedule = buildRoundSchedule({
      ...DEFAULT_ROOM_CONFIG,
      totalRounds: 12,
      enableSpicy: true,
      enabledModifiers: ['NORMAL', ...ALL_SPECIAL_MODIFIERS],
    });
    expect(schedule).toHaveLength(12);
    for (const mod of ALL_SPECIAL_MODIFIERS) {
      expect(schedule).toContain(mod);
    }
  });

  it('valida MULTIPLE_CHOICE, SCALE_1_5, CROWD_COUPLE, STEAL_POINTS e FASTEST_MATCH', () => {
    const { room, host, p2, p3, p4, c1, c2 } = setupTwoCouples({
      totalRounds: 6,
      enableStreakBonus: false,
      enablePowerUps: true,
      enableTableVeto: true,
    });
    resetScoresForNewMatch(room);

    // 1) MULTIPLE_CHOICE: c1 acerta (+2), c2 erra (0)
    const r1 = prepareRound(room, 1, 0, {
      modifier: 'MULTIPLE_CHOICE',
      isSuddenDeath: false,
      eligibleCoupleIds: [c1.id, c2.id],
    });
    room.state = 'ANSWERING';
    r1.answerStartsAt = 0;
    submitVote(room, host.id, '1', 1000);
    submitVote(room, p2.id, '1', 1000);
    submitVote(room, p3.id, '0', 1000);
    submitVote(room, p4.id, '2', 1000);
    const res1 = resolveRound(room);
    expect(res1.find((r) => r.coupleId === c1.id)!.pointsDelta).toBe(2);
    expect(res1.find((r) => r.coupleId === c2.id)!.pointsDelta).toBe(0);

    // 2) SCALE_1_5: c1 exato (+2), c2 diff=1 (+1)
    const r2 = prepareRound(room, 2, 0, {
      modifier: 'SCALE_1_5',
      isSuddenDeath: false,
      eligibleCoupleIds: [c1.id, c2.id],
    });
    room.state = 'ANSWERING';
    r2.answerStartsAt = 0;
    submitVote(room, host.id, '4', 1000);
    submitVote(room, p2.id, '4', 1000);
    submitVote(room, p3.id, '2', 1000);
    submitVote(room, p4.id, '3', 1000);
    const res2 = resolveRound(room);
    expect(res2.find((r) => r.coupleId === c1.id)!.pointsDelta).toBe(2);
    expect(res2.find((r) => r.coupleId === c2.id)!.pointsDelta).toBe(1);

    // 3) STEAL_POINTS: c1 é líder (4), c2 (1) acerta (+2) e c1 erra (-1)
    const r3 = prepareRound(room, 3, 0, {
      modifier: 'STEAL_POINTS',
      isSuddenDeath: false,
      eligibleCoupleIds: [c1.id, c2.id],
    });
    room.state = 'ANSWERING';
    r3.answerStartsAt = 0;
    submitVote(room, host.id, host.id, 1000);
    submitVote(room, p2.id, p2.id, 1000);
    submitVote(room, p3.id, p3.id, 1000);
    submitVote(room, p4.id, p3.id, 1000);
    const res3 = resolveRound(room);
    expect(res3.find((r) => r.coupleId === c1.id)!.stolenFrom).toBe(true);
    expect(res3.find((r) => r.coupleId === c2.id)!.stolePoint).toBe(true);
    expect(c1.score).toBe(3);
    expect(c2.score).toBe(3);

    // Empate em 1º lugar detectado para Morte Súbita!
    expect(getTiedFirstPlaceCoupleIds(room).sort()).toEqual([c1.id, c2.id].sort());

    // 4) CROWD_COUPLE: 3 votos em c1, 1 voto em c2
    const r4 = prepareRound(room, 4, 0, {
      modifier: 'CROWD_COUPLE',
      isSuddenDeath: false,
      eligibleCoupleIds: [c1.id, c2.id],
    });
    room.state = 'ANSWERING';
    r4.answerStartsAt = 0;
    submitVote(room, host.id, c1.id, 1000);
    submitVote(room, p2.id, c1.id, 1000);
    submitVote(room, p3.id, c1.id, 1000);
    submitVote(room, p4.id, c2.id, 1000);
    const res4 = resolveRound(room);
    expect(res4.find((r) => r.coupleId === c1.id)!.pointsDelta).toBe(2);
    expect(res4.find((r) => r.coupleId === c2.id)!.pointsDelta).toBe(1);

    // 5) FASTEST_MATCH: ambos acertam, c2 mais rápido leva +1 extra
    const r5 = prepareRound(room, 5, 0, {
      modifier: 'FASTEST_MATCH',
      isSuddenDeath: false,
      eligibleCoupleIds: [c1.id, c2.id],
    });
    room.state = 'ANSWERING';
    r5.answerStartsAt = 0;
    submitVote(room, host.id, host.id, 3000);
    submitVote(room, p2.id, host.id, 3000);
    submitVote(room, p3.id, p3.id, 800);
    submitVote(room, p4.id, p3.id, 800);
    const res5 = resolveRound(room);
    expect(res5.find((r) => r.coupleId === c2.id)!.fastestBonusApplied).toBe(true);
    expect(res5.find((r) => r.coupleId === c2.id)!.pointsDelta).toBe(2);
    expect(res5.find((r) => r.coupleId === c1.id)!.pointsDelta).toBe(1);
  });

  it('valida Poderes (Escudo e Coringa 2x), Caixa Secreta e Julgamento da Mesa', () => {
    const { room, host, p2, p3, p4, c1, c2 } = setupTwoCouples({
      enablePowerUps: true,
      enableCustomQuestions: true,
      enableTableVeto: true,
      enableStreakBonus: false,
    });

    // Caixa Secreta
    expect(addCustomQuestion(room, host.id, 'Quem quase perdeu o voo?').ok).toBe(true);
    expect(room.customQuestions.length).toBe(1);

    resetScoresForNewMatch(room);

    // Escudo salva streak e cancela penalidade de shot
    const r1 = prepareRound(room, 1, 0, {
      modifier: 'SHOT_PENALTY',
      isSuddenDeath: false,
      eligibleCoupleIds: [c1.id, c2.id],
    });
    c1.currentStreak = 2;
    room.state = 'ANSWERING';
    r1.answerStartsAt = 0;
    expect(usePowerUp(room, host.id, 'SHIELD').ok).toBe(true);
    expect(usePowerUp(room, host.id, 'SHIELD').ok).toBe(false); // 1x por partida
    expect(usePowerUp(room, p3.id, 'DOUBLE').ok).toBe(true);
    submitVote(room, host.id, host.id, 1000);
    submitVote(room, p2.id, p2.id, 1000); // c1 erra mas está de escudo
    submitVote(room, p3.id, p3.id, 1000);
    submitVote(room, p4.id, p3.id, 1000); // c2 acerta com Coringa 2x
    const res1 = resolveRound(room);
    const r1c1 = res1.find((r) => r.coupleId === c1.id)!;
    const r1c2 = res1.find((r) => r.coupleId === c2.id)!;
    expect(r1c1.shieldSaved).toBe(true);
    expect(r1c1.penaltyText).toBeNull();
    expect(c1.currentStreak).toBe(2);
    expect(r1c2.doubleCardApplied).toBe(true);
    expect(r1c2.pointsDelta).toBe(2);

    // Julgamento da Mesa reverte erro de c1
    room.state = 'REVEAL_SEQUENCE';
    expect(startTableVeto(room, host.id, 2000).ok).toBe(true);
    expect(submitVetoVote(room, host.id, true).ok).toBe(false); // próprio casal não vota
    expect(submitVetoVote(room, p3.id, true).ok).toBe(true);
    expect(submitVetoVote(room, p4.id, true).ok).toBe(true);
    expect(resolveTableVeto(room)).toBe('APPROVED');
    expect(c1.score).toBe(1);
    expect(r1c1.vetoApproved).toBe(true);
  });
});
