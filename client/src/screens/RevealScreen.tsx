import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FastForward, Flame, Pause, Play, Scale } from 'lucide-react';
import { PublicRoomState } from '@shared/types';
import { ModifierBadge } from '../components/ModifierBadge';
import { ReactionBar } from '../components/ReactionOverlay';
import { TuningMeter } from '../components/TuningMeter';
import { triggerHaptic } from '../hooks/useSound';
import { keyStyle } from '../lib/theme';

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

  const badgeBg = current.matched
    ? '#47D39B'
    : current.shieldSaved
      ? '#2A9D96'
      : '#E5472B';

  const badgeText = current.matched ? '#1A130D' : '#FFF8E8';

  return (
    <div className="h-full flex flex-col justify-between px-4 py-3 safe-pb max-w-lg mx-auto overflow-hidden gap-2">
      {/* Cabeçalho */}
      <div className="shrink-0 space-y-2">
        <div className="flex items-center justify-between">
          <ModifierBadge modifier={round.modifier} />
          <span className="t-mono text-xs text-[#CDBD9C] tabular-nums">
            {activeIndex + 1} / {results.length}
          </span>
        </div>

        {/* Barra de LEDs das duplas */}
        <div className="flex gap-1.5">
          {results.map((r, i) => (
            <div
              key={r.coupleId}
              className="h-2 flex-1 rounded-full transition-colors"
              style={{
                backgroundColor:
                  i <= activeIndex
                    ? r.matched
                      ? '#47D39B'
                      : r.shieldSaved
                        ? '#2A9D96'
                        : '#E5472B'
                    : '#3B2C1E',
                boxShadow:
                  i === activeIndex
                    ? `0 0 8px ${r.matched ? '#47D39B' : '#E5472B'}, 0 0 0 1px #0b0805`
                    : '0 0 0 1px #0b0805',
              }}
            />
          ))}
        </div>

        {round.crowdPenaltyText && (
          <div className="tape text-center text-[11px] font-extrabold px-3 py-1 rounded">
            🏆 {round.crowdPenaltyText}
          </div>
        )}

        {round.question && (
          <p className="text-center t-serif italic text-[13px] text-[#CDBD9C] line-clamp-1">
            “{round.question.text}”
          </p>
        )}
      </div>

      {/* Painel central com mostrador de agulhas */}
      <div className="flex-1 min-h-0 flex items-center justify-center px-0.5">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.coupleId}
            initial={{ scale: 0.9, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 1.03, opacity: 0, y: -14 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="faceplate screws w-full max-h-full overflow-y-auto px-4 pt-6 pb-4 text-center space-y-2.5"
          >
            <TuningMeter
              coupleId={current.coupleId}
              matched={current.matched}
              scaleDiff={current.scaleDiff}
              missingA={!current.votes[0]?.chosenLabel}
              missingB={!current.votes[1]?.chosenLabel}
            />

            <div>
              <h2 className="t-wide text-[clamp(1.2rem,3.1vh,1.65rem)] uppercase text-[#1A130D] leading-tight truncate">
                {current.coupleName}
              </h2>

              <div className="flex items-center justify-center gap-1.5 flex-wrap mt-1.5">
                <span
                  className="px-3 py-0.5 rounded-full t-wide text-[11px] uppercase tracking-wider"
                  style={{
                    backgroundColor: badgeBg,
                    color: badgeText,
                    boxShadow: '0 0 0 1.5px #0b0805',
                  }}
                >
                  {current.matched
                    ? 'Sintonia!'
                    : current.shieldSaved
                      ? 'Escudo!'
                      : 'Sem sinal!'}
                </span>

                <span
                  className="lcd lcd-flat px-2.5 py-0.5 t-mono text-xs !rounded-md"
                  style={
                    current.pointsDelta < 0
                      ? { color: '#FF8466', textShadow: '0 0 8px rgba(229,71,43,.8)' }
                      : current.pointsDelta > 0
                        ? { color: '#47D39B', textShadow: '0 0 8px rgba(71,211,155,.7)' }
                        : undefined
                  }
                >
                  {current.pointsDelta > 0
                    ? `+${current.pointsDelta} ${current.pointsDelta === 1 ? 'pt' : 'pts'}`
                    : `${current.pointsDelta} pt`}
                </span>
              </div>
            </div>

            {/* Selos de modificadores / efeitos */}
            {(current.streakBonusApplied ||
              current.fastestBonusApplied ||
              current.doubleCardApplied ||
              current.stolePoint ||
              current.stolenFrom ||
              current.vetoApproved ||
              isPaused) && (
              <div className="flex items-center justify-center gap-1 flex-wrap">
                {current.streakBonusApplied && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E26A2C] text-[#FFF8E8] text-[10px] font-extrabold">
                    <Flame className="w-3 h-3" /> 3x (+1)
                  </span>
                )}
                {current.fastestBonusApplied && (
                  <span className="px-2 py-0.5 rounded bg-[#5F6FD9] text-[#FFF8E8] text-[10px] font-extrabold">
                    ⚡ Mais Rápidos (+1)
                  </span>
                )}
                {current.doubleCardApplied && (
                  <span className="px-2 py-0.5 rounded bg-[#FFB23F] text-[#1A130D] text-[10px] font-extrabold">
                    🃏 Coringa 2x
                  </span>
                )}
                {current.stolePoint && (
                  <span className="px-2 py-0.5 rounded bg-[#1A130D] text-[#FFB23F] text-[10px] font-extrabold">
                    🏴‍☠️ Rouba-Pontos
                  </span>
                )}
                {current.stolenFrom && (
                  <span className="px-2 py-0.5 rounded bg-[#E5472B] text-[#FFF8E8] text-[10px] font-extrabold">
                    -1 pt pro grupo
                  </span>
                )}
                {current.vetoApproved && (
                  <span className="px-2 py-0.5 rounded bg-[#2E9E5B] text-[#FFF8E8] text-[10px] font-extrabold">
                    ⚖️ Mesa aprovou!
                  </span>
                )}
                {isPaused && (
                  <span className="px-2 py-0.5 rounded bg-[#F0C75E] text-[#1A130D] text-[10px] font-extrabold">
                    Pausado 💬
                  </span>
                )}
              </div>
            )}

            {/* Leituras das agulhas (respostas) */}
            <div className="grid grid-cols-2 gap-2 text-left">
              {current.votes.map((v, idx) => (
                <div
                  key={v.playerId}
                  className="rounded-xl p-2"
                  style={{
                    background: '#DCCFB2',
                    boxShadow: 'inset 0 2px 4px rgba(80,55,20,.38)',
                  }}
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5B4B3A] truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        background: idx === 0 ? '#E5472B' : '#F8F1DF',
                        boxShadow: '0 0 0 1px #0b0805',
                      }}
                    />
                    <span className="truncate">{v.playerName}</span>
                  </div>
                  <div
                    className={`t-serif text-base sm:text-lg leading-tight truncate mt-0.5 ${
                      v.chosenLabel ? 'text-[#1A130D]' : 'text-[#C93A20] italic'
                    }`}
                  >
                    {v.chosenLabel ?? 'sem sinal'}
                  </div>
                </div>
              ))}
            </div>

            {current.penaltyText && (
              <motion.div
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.16 }}
                className="tape rounded-lg px-3 py-2 text-xs font-extrabold"
              >
                {current.penaltyText}
              </motion.div>
            )}

            {isMyCurrentCard && current.canRequestVeto && (
              <button
                type="button"
                onClick={onRequestVeto}
                className="key key-sm w-full py-2 text-xs"
                style={keyStyle('#FFB23F')}
              >
                <Scale className="w-4 h-4" />
                Recorrer à Mesa (1x)
              </button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Reações + Controles do Host */}
      <div className="shrink-0 space-y-2 pb-1">
        <ReactionBar onSend={onReaction} />
        {isHost && (
          <div className="flex items-center justify-center gap-2.5">
            <button
              onClick={onTogglePause}
              className="key key-sm px-3.5 py-2 text-xs"
              style={keyStyle(isPaused ? '#FFB23F' : '#E8DCC0')}
            >
              {isPaused ? (
                <Play className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
              {isPaused ? 'Continuar' : 'Pausar'}
            </button>
            <button
              onClick={onSkip}
              className="key key-sm px-3.5 py-2 text-xs"
              style={keyStyle('#1A130D', '#F8F1DF')}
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
