import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { motion } from 'framer-motion';
import { Heart, Trophy, Tv } from 'lucide-react';
import { MODIFIER_META, NetworkInfoResponse, PublicRoomState } from '@shared/types';
import { ModifierBadge } from '../components/ModifierBadge';
import { TimerBar } from '../components/TimerBar';

interface Props {
  room: PublicRoomState;
  getServerNow: () => number;
}

export function TvScreen({ room, getServerNow }: Props) {
  const [qrUrl, setQrUrl] = useState('');
  const [joinLink, setJoinLink] = useState('');
  const [activeRevealIdx, setActiveRevealIdx] = useState(0);

  useEffect(() => {
    const buildQr = async () => {
      let base = window.location.origin;
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        try {
          const res = await fetch('/api/network-info');
          if (res.ok) {
            const info = (await res.json()) as NetworkInfoResponse;
            if (info.lanUrls.length > 0) base = info.lanUrls[0];
          }
        } catch {}
      }
      const url = `${base}/?room=${encodeURIComponent(room.code)}`;
      setJoinLink(url);
      try {
        const data = await QRCode.toDataURL(url, { width: 280, margin: 2 });
        setQrUrl(data);
      } catch {}
    };
    buildQr();
  }, [room.code]);

  const round = room.currentRound;
  useEffect(() => {
    if (room.state !== 'REVEAL_SEQUENCE' || !round || round.results.length === 0) return;
    const stepMs = round.revealStepDurationMs || 2200;
    const tick = () => {
      const refNow = round.isPaused && round.pausedAt ? round.pausedAt : getServerNow();
      const elapsed = Math.max(0, refNow - round.phaseStartedAt);
      setActiveRevealIdx(Math.min(round.results.length - 1, Math.floor(elapsed / stepMs)));
    };
    tick();
    if (round.isPaused) return;
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [room.state, round?.phaseStartedAt, round?.isPaused, round?.pausedAt, round?.results.length, getServerNow]);

  return (
    <div className="h-[100dvh] w-full flex flex-col p-6 overflow-hidden">
      <header className="shrink-0 flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Heart className="w-8 h-8 text-pink-500 fill-pink-500" />
          <h1 className="font-display text-3xl font-black">Sintonia</h1>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/40 text-violet-200 text-xs font-bold">
            <Tv className="w-3.5 h-3.5" /> Modo TV
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-400 font-bold uppercase tracking-widest">Sala</span>
          <span className="font-display text-4xl font-black tracking-[0.2em] text-pink-300">
            {room.code}
          </span>
        </div>
      </header>

      <div className="flex-1 min-h-0 flex items-center justify-center">
        {room.state === 'LOBBY' && (
          <div className="grid grid-cols-2 gap-8 w-full max-w-5xl items-center">
            <div className="text-center space-y-4">
              {qrUrl && (
                <div className="bg-white p-4 rounded-3xl inline-block shadow-2xl">
                  <img src={qrUrl} alt="QR" className="w-60 h-60" />
                </div>
              )}
              <p className="text-lg font-bold text-slate-200">
                Aponte a câmera do celular para entrar!
              </p>
              <p className="text-sm text-pink-300 font-mono">{joinLink}</p>
            </div>

            <div className="glass-card rounded-3xl p-6 space-y-4">
              <h2 className="font-display text-2xl font-extrabold">
                Casais na Sala ({room.couples.filter((c) => c.playerIds.length === 2).length})
              </h2>
              <div className="grid grid-cols-1 gap-3">
                {room.couples.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl bg-white/5 border border-white/10 p-4 flex items-center justify-between"
                  >
                    <span className="font-display text-xl font-bold">{c.name}</span>
                    <span className="px-3 py-1 rounded-full bg-pink-500/20 text-pink-200 font-bold text-sm">
                      {c.playerIds.length}/2
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {room.state === 'ROUND_INTRO' && round && (
          <div className="text-center space-y-6">
            <div className="text-8xl">{MODIFIER_META[round.modifier].emoji}</div>
            <ModifierBadge modifier={round.modifier} size="lg" />
            <p className="text-3xl font-bold text-slate-200 max-w-2xl">
              {MODIFIER_META[round.modifier].description}
            </p>
          </div>
        )}

        {(room.state === 'ANSWERING' || room.state === 'WAGER') && round && (
          <div className="w-full max-w-4xl space-y-8 text-center">
            <ModifierBadge modifier={round.modifier} size="lg" />
            <TimerBar
              startsAt={round.answerStartsAt ?? round.phaseStartedAt}
              endsAt={round.phaseEndsAt}
              getServerNow={getServerNow}
              color={MODIFIER_META[round.modifier].color}
            />
            <div className="glass-card rounded-3xl p-10">
              <h2 className="font-display text-4xl sm:text-5xl font-black leading-tight">
                {room.state === 'WAGER'
                  ? 'Querem apostar dobrado antes de ver a pergunta?'
                  : round.question?.text}
              </h2>
              {round.question?.options && (
                <div className="grid grid-cols-2 gap-4 mt-8">
                  {round.question.options.map((o, i) => (
                    <div
                      key={i}
                      className="rounded-2xl bg-white/10 border border-white/15 py-4 px-5 font-display text-2xl font-bold"
                    >
                      {o}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="text-xl font-bold text-slate-300">
              {round.votedPlayerIds.length} respostas enviadas
            </p>
          </div>
        )}

        {room.state === 'REVEAL_SEQUENCE' && round && round.results[activeRevealIdx] && (
          <motion.div
            key={round.results[activeRevealIdx].coupleId}
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-card rounded-3xl p-10 w-full max-w-3xl text-center space-y-6 border-2 border-white/20"
          >
            <h2 className="font-display text-5xl font-black">
              {round.results[activeRevealIdx].coupleName}
            </h2>
            <div className="text-3xl font-black">
              {round.results[activeRevealIdx].matched
                ? `🎉 MATCH! +${round.results[activeRevealIdx].pointsDelta} pts`
                : round.results[activeRevealIdx].shieldSaved
                  ? '🛡️ SALVO PELO ESCUDO!'
                  : `❌ NÃO BATEU! (${round.results[activeRevealIdx].pointsDelta} pt)`}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {round.results[activeRevealIdx].votes.map((v) => (
                <div key={v.playerId} className="rounded-2xl bg-black/35 p-5">
                  <div className="text-sm text-slate-400 font-bold">{v.playerName} disse:</div>
                  <div className="font-display text-3xl font-black mt-1">
                    {v.chosenLabel ?? 'Tempo esgotado'}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {room.state === 'TABLE_VETO' && round?.activeVeto && (
          <div className="glass-card rounded-3xl p-10 text-center space-y-4 max-w-2xl">
            <div className="text-6xl">⚖️</div>
            <h2 className="font-display text-4xl font-black">
              Julgamento da Mesa — {round.activeVeto.coupleName}
            </h2>
            <p className="text-2xl text-amber-300 font-bold">
              Votos: {round.activeVeto.votesCount}/{round.activeVeto.eligibleJudgesCount}
            </p>
          </div>
        )}

        {(room.state === 'LEADERBOARD' || room.state === 'GAME_OVER') && (
          <div className="w-full max-w-3xl space-y-4">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Trophy className="w-10 h-10 text-amber-400" />
              <h2 className="font-display text-4xl font-black">
                {room.state === 'GAME_OVER' ? 'Pódio Final!' : 'Ranking Total'}
              </h2>
            </div>
            {room.leaderboard.map((e, i) => (
              <div
                key={e.coupleId}
                className="glass-card rounded-2xl px-6 py-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <span className="text-3xl font-black">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${e.rank}º`}
                  </span>
                  <span className="font-display text-2xl font-extrabold">{e.coupleName}</span>
                </div>
                <span className="font-display text-3xl font-black text-amber-300">
                  {e.score} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
