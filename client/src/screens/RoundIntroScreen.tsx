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

  const bgColor = round.isSuddenDeath ? '#E63946' : meta.color;

  return (
    <div
      className="h-full flex flex-col items-center justify-center px-5 py-4 text-center relative overflow-hidden riso-stripe"
      style={{ backgroundColor: bgColor }}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0, rotate: -4 }}
        animate={{ scale: 1, opacity: 1, rotate: -1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 18 }}
        className="card-surface rounded-3xl p-6 sm:p-8 flex flex-col items-center gap-[clamp(0.75rem,2.4vh,1.25rem)] max-w-sm w-full"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#181311] text-[#FFFDF7] font-mono-num text-xs font-bold uppercase tracking-wider">
          {round.isSuddenDeath
            ? '⚔️ DESEMPATE'
            : `CARTA ${String(round.roundNumber).padStart(2, '0')} / ${String(
                room.totalRoundsPlanned
              ).padStart(2, '0')}`}
        </div>

        <motion.div
          initial={{ scale: 0.5, rotate: -12 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', delay: 0.08 }}
          className="text-[clamp(3rem,9.5vh,4.75rem)] leading-none"
        >
          {round.isSuddenDeath ? '⚔️' : meta.emoji}
        </motion.div>

        <ModifierBadge modifier={modifier} size="lg" />

        <p className="font-editorial font-bold text-[clamp(1rem,2.4vh,1.2rem)] text-[#181311] leading-snug">
          {round.isSuddenDeath
            ? 'Só os casais empatados em 1º lugar respondem em 6s!'
            : description}
        </p>

        {!round.isSuddenDeath && round.roundNumber === room.totalRoundsPlanned && (
          <span className="px-3 py-1 rounded-md bg-[#F4A21D] border-2 border-[#181311] text-[11px] font-mono-num font-bold uppercase tracking-wider text-[#181311] rotate-2">
            Última Rodada!
          </span>
        )}
      </motion.div>
    </div>
  );
}
