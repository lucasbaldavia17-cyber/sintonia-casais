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

  return (
    <div
      className="h-full flex flex-col items-center justify-center px-5 py-4 text-center relative overflow-hidden"
      style={{
        background: `radial-gradient(circle at 50% 45%, ${meta.color}33 0%, transparent 65%)`,
      }}
    >
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18 }}
        className="flex flex-col items-center gap-[clamp(0.75rem,2.4vh,1.4rem)] max-w-sm"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold uppercase tracking-widest text-slate-200">
          {round.isSuddenDeath
            ? '⚔️ Desempate • Morte Súbita'
            : `Rodada ${round.roundNumber} de ${room.totalRoundsPlanned}`}
        </div>

        <motion.div
          initial={{ scale: 0.5, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', delay: 0.1 }}
          className="text-[clamp(3rem,10vh,5rem)] leading-none drop-shadow-[0_0_30px_rgba(255,255,255,0.25)]"
        >
          {round.isSuddenDeath ? '⚔️' : meta.emoji}
        </motion.div>

        <ModifierBadge modifier={modifier} size="lg" />

        <p className="text-[clamp(1rem,2.4vh,1.25rem)] font-semibold text-slate-100 leading-snug">
          {round.isSuddenDeath
            ? 'Só os casais empatados em 1º lugar respondem em 6s!'
            : description}
        </p>

        {!round.isSuddenDeath && round.roundNumber === room.totalRoundsPlanned && (
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300 animate-pulse">
            Última Rodada!
          </p>
        )}
      </motion.div>
    </div>
  );
}
