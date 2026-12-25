import { motion, AnimatePresence } from 'framer-motion';
import { REACTION_EMOJIS, RoomReactionEvent } from '@shared/types';

export function ReactionOverlay({ reactions }: { reactions: RoomReactionEvent[] }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      <AnimatePresence>
        {reactions.map((rx, idx) => {
          // Distribui horizontalmente de forma determinística pelo id
          const hash = rx.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
          const leftPercent = 12 + ((hash + idx * 17) % 76);

          return (
            <motion.div
              key={rx.id}
              initial={{ opacity: 0, y: 0, scale: 0.7 }}
              animate={{ opacity: [0, 1, 1, 0], y: -260, scale: [0.7, 1.15, 1, 0.9] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.1, ease: 'easeOut' }}
              className="absolute bottom-20 flex flex-col items-center -translate-x-1/2"
              style={{ left: `${leftPercent}%` }}
            >
              <span className="text-4xl drop-shadow-[0_6px_14px_rgba(0,0,0,0.55)]">
                {rx.emoji}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-black/60 text-[10px] font-bold text-white/90 whitespace-nowrap mt-0.5">
                {rx.senderName}
              </span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export function ReactionBar({ onSend }: { onSend: (emoji: string) => void }) {
  return (
    <div className="flex items-center justify-center gap-1.5">
      {REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onSend(emoji)}
          className="h-9 w-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-lg flex items-center justify-center active:scale-90 transition cursor-pointer"
          aria-label={`Reagir com ${emoji}`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
