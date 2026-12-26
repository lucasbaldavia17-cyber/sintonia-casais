import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FastForward, Flame, Pause, Play, Scale } from 'lucide-react';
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

  const stampBg = current.matched
    ? '#15803D'
    : current.shieldSaved
      ? '#0F766E'
      : '#E63946';

  return (
    <div className="h-full flex flex-col justify-between px-4 py-3 safe-pb max-w-lg mx-auto overflow-hidden gap-2">
      {/* Header */}
      <div className="shrink-0 space-y-2">
        <div className="flex items-center justify-between">
          <ModifierBadge modifier={round.modifier} />
          <span className="font-mono-num text-xs font-bold text-[#181311] tabular-nums">
            {activeIndex + 1} / {results.length}
          </span>
        </div>

        <div className="flex gap-1.5">
          {results.map((r, i) => (
            <div
              key={r.coupleId}
              className="h-2.5 flex-1 rounded-full border-[1.5px] border-[#181311] transition-colors"
              style={{
                backgroundColor:
                  i <= activeIndex
                    ? r.matched
                      ? '#15803D'
                      : r.shieldSaved
                        ? '#0F766E'
                        : '#E63946'
                    : '#EBE2D2',
              }}
            />
          ))}
        </div>

        {round.crowdPenaltyText && (
          <div className="text-center text-[11px] font-extrabold px-3 py-1 rounded-xl bg-[#F4A21D] border-2 border-[#181311] text-[#181311]">
            🏆 {round.crowdPenaltyText}
          </div>
        )}

        {round.question && (
          <p className="text-center font-editorial italic text-xs text-[#5C524B] line-clamp-2">
            “{round.question.text}”
          </p>
        )}
      </div>

      {/* Carta Revelada com Carimbo Rotacionado */}
      <div className="flex-1 min-h-0 flex items-center justify-center px-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.coupleId}
            initial={{ scale: 0.85, opacity: 0, rotate: -3 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 1.04, opacity: 0, y: -16 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            className="card-surface w-full max-h-full overflow-y-auto rounded-3xl p-[clamp(0.95rem,2.4vh,1.5rem)] text-center relative"
          >
            {/* Carimbo */}
            <motion.div
              initial={{ scale: 1.8, opacity: 0, rotate: -14 }}
              animate={{ scale: 1, opacity: 1, rotate: -6 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.08 }}
              className="inline-flex items-center gap-2 px-4 py-1 rounded-xl border-[2.5px] border-[#181311] shadow-[3px_3px_0_#181311] text-[#FFFDF7] font-display font-black text-base tracking-wider uppercase mb-2"
              style={{ backgroundColor: stampBg }}
            >
              <span>
                {current.matched
                  ? 'MATCH!'
                  : current.shieldSaved
                    ? 'ESCUDO!'
                    : 'NÃO BATEU!'}
              </span>
            </motion.div>

            <h2 className="font-editorial text-[clamp(1.4rem,3.6vh,1.95rem)] font-black text-[#181311] leading-tight mb-1.5">
              {current.coupleName}
            </h2>

            <div className="flex items-center justify-center gap-1.5 flex-wrap mb-3">
              <span
                className="px-3 py-0.5 rounded-lg border-2 border-[#181311] font-mono-num font-bold text-xs"
                style={{
                  backgroundColor:
                    current.pointsDelta > 0
                      ? '#F4A21D'
                      : current.pointsDelta < 0
                        ? '#E63946'
                        : '#EBE2D2',
                  color: current.pointsDelta < 0 ? '#FFFDF7' : '#181311',
                }}
              >
                {current.pointsDelta > 0
                  ? `+${current.pointsDelta} ${current.pointsDelta === 1 ? 'pt' : 'pts'}`
                  : `${current.pointsDelta} pt`}
              </span>

              {current.streakBonusApplied && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#EA580C] border-2 border-[#181311] text-[#FFFDF7] text-[10px] font-extrabold">
                  <Flame className="w-3 h-3" /> 3x (+1)
                </span>
              )}
              {current.fastestBonusApplied && (
                <span className="px-2 py-0.5 rounded-lg bg-[#7E22CE] border-2 border-[#181311] text-[#FFFDF7] text-[10px] font-extrabold">
                  ⚡ Mais Rápidos (+1)
                </span>
              )}
              {current.doubleCardApplied && (
                <span className="px-2 py-0.5 rounded-lg bg-[#F4A21D] border-2 border-[#181311] text-[#181311] text-[10px] font-extrabold">
                  🃏 Coringa 2x
                </span>
              )}
              {current.stolePoint && (
                <span className="px-2 py-0.5 rounded-lg bg-[#181311] text-[#FFFDF7] text-[10px] font-extrabold">
                  🏴‍☠️ Rouba-Pontos
                </span>
              )}
              {current.stolenFrom && (
                <span className="px-2 py-0.5 rounded-lg bg-[#E63946] border-2 border-[#181311] text-[#FFFDF7] text-[10px] font-extrabold">
                  -1 pt pro grupo
                </span>
              )}
              {current.vetoApproved && (
                <span className="px-2 py-0.5 rounded-lg bg-[#15803D] border-2 border-[#181311] text-[#FFFDF7] text-[10px] font-extrabold">
                  ⚖️ Mesa aprovou!
                </span>
              )}
              {isPaused && (
                <span className="px-2 py-0.5 rounded-lg bg-[#FEF3C7] border-2 border-[#181311] text-[#181311] text-[10px] font-extrabold">
                  Pausado 💬
                </span>
              )}
            </div>

            {/* Bilhetes das respostas */}
            <div className="grid grid-cols-2 gap-2 text-left">
              {current.votes.map((v) => (
                <div
                  key={v.playerId}
                  className="rounded-xl bg-[#F5EFE4] border-2 border-[#181311] p-2.5"
                >
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C524B] truncate">
                    {v.playerName} disse:
                  </div>
                  <div
                    className={`font-editorial text-sm sm:text-base font-black truncate mt-0.5 ${
                      v.chosenLabel ? 'text-[#181311]' : 'text-[#E63946]'
                    }`}
                  >
                    {v.chosenLabel ?? 'Tempo esgotado'}
                  </div>
                </div>
              ))}
            </div>

            {/* Bolacha tracejada de Prenda / Shot */}
            {current.penaltyText && (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.18 }}
                className="ticket-dash mt-2.5 rounded-2xl bg-[#FEF3C7] p-2.5 text-[#181311] font-extrabold text-xs sm:text-sm"
              >
                {current.penaltyText}
              </motion.div>
            )}

            {isMyCurrentCard && current.canRequestVeto && (
              <button
                type="button"
                onClick={onRequestVeto}
                className="btn-tactile mt-2.5 w-full py-2 rounded-xl bg-[#F4A21D] text-[#181311] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Scale className="w-4 h-4" />
                Recorrer à Mesa (1x)
              </button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Reações + Controles do Host */}
      <div className="shrink-0 space-y-2">
        <ReactionBar onSend={onReaction} />
        {isHost && (
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={onTogglePause}
              className={`btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                isPaused ? 'bg-[#F4A21D] text-[#181311]' : 'bg-[#FFFDF7] text-[#181311]'
              }`}
            >
              {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
              {isPaused ? 'Continuar' : 'Pausar'}
            </button>
            <button
              onClick={onSkip}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#181311] text-[#FFFDF7] text-xs font-extrabold cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              Placar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
