import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FastForward, Flame, HeartHandshake, Pause, Play, Scale, Shield, XCircle } from 'lucide-react';
import { PublicRoomState } from '@shared/types';
import { ModifierBadge } from '../components/ModifierBadge';
import { ReactionBar } from '../components/ReactionOverlay';
import { triggerHaptic } from '../hooks/useSound';

interface Props {
  room: PublicRoomState;
  playerId: string;
  getServerNow: () => number;
  onSkip: () => void;
  onTogglePause: () => void;
  onRequestVeto: () => void;
  onReaction: (emoji: string) => void;
  onMatchSound: () => void;
  onMissSound: () => void;
}

export function RevealScreen({
  room,
  playerId,
  getServerNow,
  onSkip,
  onTogglePause,
  onRequestVeto,
  onReaction,
  onMatchSound,
  onMissSound,
}: Props) {
  const round = room.currentRound;
  const results = round?.results ?? [];
  const stepMs = round?.revealStepDurationMs ?? 2200;
  const startedAt = round?.phaseStartedAt ?? 0;
  const isPaused = Boolean(round?.isPaused);
  const pausedAt = round?.pausedAt ?? null;

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (results.length === 0) return;
    const updateIndex = () => {
      const refNow = isPaused && pausedAt ? pausedAt : getServerNow();
      const elapsed = Math.max(0, refNow - startedAt);
      const idx = Math.min(results.length - 1, Math.floor(elapsed / stepMs));
      setActiveIndex(idx);
    };
    updateIndex();
    if (isPaused) return;
    const id = setInterval(updateIndex, 100);
    return () => clearInterval(id);
  }, [results.length, startedAt, stepMs, isPaused, pausedAt, getServerNow]);

  const current = results[activeIndex];
  const me = room.players.find((p) => p.id === playerId);
  const isHost = Boolean(me?.isHost);

  useEffect(() => {
    if (!current) return;
    if (current.matched) {
      onMatchSound();
      if (current.coupleId === me?.coupleId) triggerHaptic([40, 40, 60]);
    } else {
      onMissSound();
      if (current.coupleId === me?.coupleId) triggerHaptic(90);
    }
  }, [current?.coupleId, current?.matched, me?.coupleId, onMatchSound, onMissSound]);

  if (!round || !current) return null;

  const isMyCurrentCard = current.coupleId === me?.coupleId;

  return (
    <div
      className="h-full flex flex-col justify-between px-4 py-3 safe-pb max-w-lg mx-auto overflow-hidden gap-2"
      style={{
        background: current.matched
          ? 'radial-gradient(circle at 50% 40%, rgba(16,185,129,0.22) 0%, transparent 65%)'
          : current.shieldSaved
            ? 'radial-gradient(circle at 50% 40%, rgba(6,182,212,0.22) 0%, transparent 65%)'
            : 'radial-gradient(circle at 50% 40%, rgba(239,68,68,0.2) 0%, transparent 65%)',
      }}
    >
      {/* Header */}
      <div className="shrink-0 space-y-2">
        <div className="flex items-center justify-between">
          <ModifierBadge modifier={round.modifier} />
          <span className="text-xs font-bold text-slate-300 tabular-nums">
            Casal {activeIndex + 1} de {results.length}
          </span>
        </div>

        <div className="flex gap-1.5">
          {results.map((r, i) => (
            <div
              key={r.coupleId}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                i < activeIndex
                  ? r.matched
                    ? 'bg-emerald-400'
                    : r.shieldSaved
                      ? 'bg-cyan-400'
                      : 'bg-rose-400'
                  : i === activeIndex
                    ? r.matched
                      ? 'bg-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.8)]'
                      : r.shieldSaved
                        ? 'bg-cyan-300'
                        : 'bg-rose-300 shadow-[0_0_10px_rgba(251,113,133,0.8)]'
                    : 'bg-white/15'
              }`}
            />
          ))}
        </div>

        {round.crowdPenaltyText && (
          <div className="text-center text-[11px] font-bold px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-100">
            🏆 {round.crowdPenaltyText}
          </div>
        )}

        {round.question && (
          <p className="text-center text-xs text-slate-300 line-clamp-2">
            “{round.question.text}”
          </p>
        )}
      </div>

      {/* Card Animado */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.coupleId}
            initial={{ scale: 0.78, opacity: 0, rotate: current.matched ? -2 : 2 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 1.06, opacity: 0, y: -20 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            className={`w-full max-h-full overflow-y-auto rounded-3xl p-[clamp(0.85rem,2.2vh,1.4rem)] text-center border-2 glass-card ${
              current.matched
                ? 'border-emerald-400/70 shadow-[0_0_50px_rgba(16,185,129,0.28)]'
                : current.shieldSaved
                  ? 'border-cyan-400/70 shadow-[0_0_50px_rgba(6,182,212,0.25)]'
                  : 'border-rose-400/60 shadow-[0_0_50px_rgba(239,68,68,0.25)]'
            }`}
          >
            <div className="flex items-center justify-center mb-1.5">
              {current.matched ? (
                <div className="w-[clamp(2.5rem,6.5vh,3.5rem)] h-[clamp(2.5rem,6.5vh,3.5rem)] rounded-full bg-emerald-500/25 border border-emerald-300/60 flex items-center justify-center">
                  <HeartHandshake className="w-6 h-6 text-emerald-300" />
                </div>
              ) : current.shieldSaved ? (
                <div className="w-[clamp(2.5rem,6.5vh,3.5rem)] h-[clamp(2.5rem,6.5vh,3.5rem)] rounded-full bg-cyan-500/25 border border-cyan-300/60 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-cyan-300" />
                </div>
              ) : (
                <div className="w-[clamp(2.5rem,6.5vh,3.5rem)] h-[clamp(2.5rem,6.5vh,3.5rem)] rounded-full bg-rose-500/25 border border-rose-300/60 flex items-center justify-center">
                  <XCircle className="w-6 h-6 text-rose-300" />
                </div>
              )}
            </div>

            <h2 className="font-display text-[clamp(1.3rem,3.4vh,1.8rem)] font-black text-white mb-1 leading-tight">
              {current.coupleName}
            </h2>

            <div className="flex items-center justify-center gap-2 mb-2.5 flex-wrap">
              <span
                className={`px-3 py-0.5 rounded-full text-xs font-black tracking-wide ${
                  current.matched
                    ? 'bg-emerald-500 text-slate-950'
                    : current.shieldSaved
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-rose-500 text-white'
                }`}
              >
                {current.matched
                  ? 'MATCH!'
                  : current.shieldSaved
                    ? 'SALVO PELO ESCUDO!'
                    : 'NÃO BATEU!'}
              </span>

              <span
                className={`px-3 py-0.5 rounded-full font-display font-black text-xs ${
                  current.pointsDelta > 0
                    ? 'bg-amber-400 text-slate-950'
                    : current.pointsDelta < 0
                      ? 'bg-rose-900/80 text-rose-200 border border-rose-400/50'
                      : 'bg-white/10 text-slate-300'
                }`}
              >
                {current.pointsDelta > 0
                  ? `+${current.pointsDelta} ${current.pointsDelta === 1 ? 'pt' : 'pts'}`
                  : `${current.pointsDelta} pt`}
              </span>
            </div>

            {/* Selos de efeitos */}
            <div className="flex items-center justify-center gap-1.5 flex-wrap mb-2.5">
              {current.streakBonusApplied && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/25 border border-orange-400/50 text-orange-200 text-[11px] font-bold">
                  <Flame className="w-3 h-3" /> Bônus 3x (+1)
                </span>
              )}
              {current.fastestBonusApplied && (
                <span className="px-2.5 py-0.5 rounded-full bg-violet-500/30 border border-violet-300/60 text-violet-100 text-[11px] font-bold">
                  ⚡ Mais Rápidos (+1)
                </span>
              )}
              {current.doubleCardApplied && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/30 border border-amber-300/60 text-amber-100 text-[11px] font-bold">
                  🃏 Coringa 2x!
                </span>
              )}
              {current.stolePoint && (
                <span className="px-2.5 py-0.5 rounded-full bg-red-500/25 border border-red-300/50 text-red-100 text-[11px] font-bold">
                  🏴‍☠️ Rouba-Pontos!
                </span>
              )}
              {current.stolenFrom && (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-600/35 border border-rose-300/60 text-rose-100 text-[11px] font-bold">
                  🏴‍☠️ Perdeu 1 pt pro grupo!
                </span>
              )}
              {current.vetoApproved && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/30 border border-emerald-300/60 text-emerald-100 text-[11px] font-bold">
                  ⚖️ Aprovado pela Mesa!
                </span>
              )}
              {isPaused && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-200 text-[11px] font-bold">
                  Pausado 💬
                </span>
              )}
            </div>

            {/* Votos */}
            <div className="grid grid-cols-2 gap-2 text-left">
              {current.votes.map((v) => (
                <div
                  key={v.playerId}
                  className="rounded-2xl bg-black/35 border border-white/10 p-2.5"
                >
                  <div className="text-[11px] font-bold text-slate-400 truncate">
                    {v.playerName} disse:
                  </div>
                  <div
                    className={`font-display text-sm sm:text-base font-extrabold truncate mt-0.5 ${
                      v.chosenLabel ? 'text-white' : 'text-rose-300'
                    }`}
                  >
                    {v.chosenLabel ?? 'Tempo esgotado'}
                  </div>
                </div>
              ))}
            </div>

            {current.penaltyText && (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="mt-2.5 rounded-2xl bg-purple-500/25 border border-purple-400/60 p-2.5 text-purple-100 font-bold text-xs sm:text-sm"
              >
                {current.penaltyText}
              </motion.div>
            )}

            {/* Botão Recorrer à Mesa */}
            {isMyCurrentCard && current.canRequestVeto && (
              <button
                type="button"
                onClick={onRequestVeto}
                className="mt-2.5 w-full py-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/60 text-amber-100 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
              >
                <Scale className="w-4 h-4" />
                Recorrer à Mesa (1x na partida)
              </button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Reações ao vivo + Controles do Host */}
      <div className="shrink-0 space-y-2">
        <ReactionBar onSend={onReaction} />
        {isHost && (
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={onTogglePause}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer active:scale-95 transition ${
                isPaused
                  ? 'bg-amber-400 border-amber-300 text-slate-950'
                  : 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
              }`}
            >
              {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
              {isPaused ? 'Continuar' : 'Pausar'}
            </button>
            <button
              onClick={onSkip}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-slate-200 cursor-pointer active:scale-95 transition"
            >
              <FastForward className="w-3.5 h-3.5" />
              Ranking
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
