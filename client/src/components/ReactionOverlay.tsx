import { motion, AnimatePresence } from 'framer-motion';
import { REACTION_EMOJIS, RoomReactionEvent } from '@shared/types';

export function ReactionOverlay({ reactions }: { reactions: RoomReactionEvent[] }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      <AnimatePresence>
        {reactions.map((rx, idx) => {
          const hash = rx.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
          const leftPercent = 12 + ((hash + idx * 17) % 76);

          return (
            <motion.div
              key={rx.id}
              initial={{ opacity: 0, y: 0, scale: 0.7 }}
              animate={{ opacity: [0, 1, 1, 0], y: -250, scale: [0.7, 1.15, 1, 0.9] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.0, ease: 'easeOut' }}
              className="absolute bottom-20 flex flex-col items-center -translate-x-1/2"
              style={{ left: `${leftPercent}%` }}
            >
              <span className="text-4xl">{rx.emoji}</span>
              <span className="px-2 py-0.5 rounded-md bg-[#181311] text-[#FFFDF7] text-[10px] font-extrabold whitespace-nowrap mt-0.5 border border-[#FFFDF7]/20">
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
          className="btn-tactile h-9 w-10 rounded-xl bg-[#FFFDF7] hover:bg-[#F4A21D]/40 text-lg flex items-center justify-center cursor-pointer"
          aria-label={`Reagir com ${emoji}`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
