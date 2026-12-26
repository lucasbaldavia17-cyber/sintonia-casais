import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUp, Flame, Trophy } from 'lucide-react';
import { PublicRoomState } from '@shared/types';
import { TimerBar } from '../components/TimerBar';
import { ReactionBar } from '../components/ReactionOverlay';

interface Props {
  room: PublicRoomState;
  playerId: string;
  getServerNow: () => number;
  onNextPhase: () => void;
  onReaction: (emoji: string) => void;
}

export function LeaderboardScreen({
  room,
  playerId,
  getServerNow,
  onNextPhase,
  onReaction,
}: Props) {
  const round = room.currentRound;
  const me = room.players.find((p) => p.id === playerId);
  const isHost = Boolean(me?.isHost);
  const isFinal = Boolean(round && round.roundNumber >= room.totalRoundsPlanned);

  return (
    <div className="h-full flex flex-col px-4 py-3 safe-pb max-w-lg mx-auto overflow-hidden gap-2.5">
      <div className="shrink-0 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#F4A21D] border-2 border-[#181311] shadow-[2px_2px_0_#181311] flex items-center justify-center">
              <Trophy className="w-4 h-4 text-[#181311]" />
            </div>
            <h2 className="font-editorial text-2xl font-black text-[#181311]">Placar</h2>
          </div>
          {round && (
            <span className="px-2.5 py-1 rounded-lg bg-[#181311] text-[#FFFDF7] font-mono-num text-[11px] font-bold">
              {String(round.roundNumber).padStart(2, '0')}/{String(room.totalRoundsPlanned).padStart(2, '0')}
            </span>
          )}
        </div>

        {round && room.config.autoAdvanceLeaderboard && round.phaseEndsAt > round.phaseStartedAt && (
          <TimerBar
            startsAt={round.phaseStartedAt}
            endsAt={round.phaseEndsAt}
            getServerNow={getServerNow}
            color="#F4A21D"
          />
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5 pb-1">
        {room.leaderboard.map((entry, idx) => {
          const isMine = entry.coupleId === me?.coupleId;
          const rankDiff =
            entry.previousRank !== null ? entry.previousRank - entry.rank : 0;
          const badgeBg =
            idx === 0 ? '#F4A21D' : idx === 1 ? '#D6CFC2' : idx === 2 ? '#E07A5F' : '#F5EFE4';

          return (
            <motion.div
              layout
              key={entry.coupleId}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.04 }}
              className={`rounded-2xl p-3 border-2 border-[#181311] flex items-center justify-between gap-3 ${
                isMine
                  ? 'bg-[#FFE4E6] shadow-[3px_3px_0_#E63946]'
                  : idx === 0
                    ? 'bg-[#FEF3C7] shadow-[3px_3px_0_#181311]'
                    : 'bg-[#FFFDF7] shadow-[3px_3px_0_#181311]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-lg border-2 border-[#181311] font-mono-num text-sm font-bold flex items-center justify-center shrink-0 text-[#181311]"
                  style={{ backgroundColor: badgeBg }}
                >
                  {entry.rank}º
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-editorial font-black text-base truncate text-[#181311]">
                      {entry.coupleName}
                    </span>
                    {entry.currentStreak >= 2 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#EA580C] border border-[#181311] text-[#FFFDF7] font-mono-num text-[10px] font-bold shrink-0">
                        <Flame className="w-2.5 h-2.5" />
                        {entry.currentStreak}x
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[#5C524B]">
                    <span>{entry.avatars.join(' ')}</span>
                    {rankDiff > 0 && (
                      <span className="inline-flex items-center text-[#15803D]">
                        <ArrowUp className="w-3 h-3" />
                        {rankDiff}
                      </span>
                    )}
                    {rankDiff < 0 && (
                      <span className="inline-flex items-center text-[#E63946]">
                        <ArrowDown className="w-3 h-3" />
                        {Math.abs(rankDiff)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="font-mono-num text-2xl font-bold leading-none text-[#181311] tabular-nums">
                  {entry.score}
                </div>
                <div
                  className={`font-mono-num text-[11px] font-bold mt-0.5 tabular-nums ${
                    entry.lastRoundDelta > 0
                      ? 'text-[#15803D]'
                      : entry.lastRoundDelta < 0
                        ? 'text-[#E63946]'
                        : 'text-[#8B7E74]'
                  }`}
                >
                  {entry.lastRoundDelta > 0
                    ? `+${entry.lastRoundDelta}`
                    : entry.lastRoundDelta}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="shrink-0 space-y-2">
        <ReactionBar onSend={onReaction} />
        {isHost ? (
          <button
            onClick={onNextPhase}
            className="btn-tactile-lg w-full py-3.5 rounded-2xl font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 bg-[#E63946] text-[#FFFDF7] cursor-pointer"
          >
            <span>{isFinal ? 'Ver Pódio Final' : 'Próxima Carta'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        ) : (
          <p className="text-center text-xs font-bold text-[#5C524B] py-1">
            {isFinal ? 'Preparando o pódio final...' : 'Próxima carta em instantes...'}
          </p>
        )}
      </div>
    </div>
  );
}
