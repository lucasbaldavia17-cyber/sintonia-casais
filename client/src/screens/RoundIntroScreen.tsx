import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { MODIFIER_META, PublicRoomState } from '@shared/types';
import { ModifierBadge } from '../components/ModifierBadge';

interface Props {
  room: PublicRoomState;
  onIntroSound: () => void;
}

export function RoundIntroScreen({ room, onIntroSound }: Props) {
  const round = room.currentRound;
  const modifier = round?.modifier ?? 'NORMAL';
  const meta = MODIFIER_META[modifier];

  useEffect(() => {
    onIntroSound();
  }, [round?.roundNumber, onIntroSound]);

  if (!round) return null;

  const description =
    modifier === 'SHOT_PENALTY' && !room.config.enableDrinksMode && meta.soberDescription
      ? meta.soberDescription
      : meta.description;

  const accent = round.isSuddenDeath ? '#E5472B' : meta.color;

  return (
    <div
      className="h-full flex flex-col items-center justify-center px-5 py-4 text-center relative overflow-hidden"
      style={{
        background: `radial-gradient(circle at 50% 45%, ${accent}42 0%, transparent 62%), var(--espresso)`,
      }}
    >
      {/* Ondas de rádio */}
      <div className="rings" style={{ color: accent }}>
        <i />
        <i />
        <i />
        <i />
      </div>

      <motion.div
        initial={{ scale: 0.82, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 18 }}
        className="faceplate screws relative z-10 p-6 sm:p-8 flex flex-col items-center gap-[clamp(0.75rem,2.4vh,1.25rem)] max-w-sm w-full"
      >
        <div className="lcd lcd-flat px-3.5 py-1.5 t-mono text-xs tracking-[0.18em]">
          {round.isSuddenDeath
            ? '⚔️ MORTE SÚBITA'
            : `FAIXA ${String(round.roundNumber).padStart(2, '0')} / ${String(
                room.totalRoundsPlanned
              ).padStart(2, '0')}`}
        </div>

        <motion.div
          initial={{ scale: 0.5, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', delay: 0.08 }}
          className="text-[clamp(3rem,9.5vh,4.75rem)] leading-none drop-shadow-[0_4px_8px_rgba(26,19,13,.22)]"
        >
          {round.isSuddenDeath ? '⚔️' : meta.emoji}
        </motion.div>

        <ModifierBadge modifier={modifier} size="lg" />

        <p className="t-serif italic text-[clamp(1.15rem,2.8vh,1.4rem)] text-[#1A130D] leading-snug">
          {round.isSuddenDeath
            ? 'Só os casais empatados em 1º lugar respondem em 6s!'
            : description}
        </p>

        {!round.isSuddenDeath && round.roundNumber === room.totalRoundsPlanned && (
          <span className="tape px-3 py-1 rounded t-mono text-[10px] font-bold uppercase tracking-wider rotate-1">
            Última rodada!
          </span>
        )}
      </motion.div>
    </div>
  );
}
