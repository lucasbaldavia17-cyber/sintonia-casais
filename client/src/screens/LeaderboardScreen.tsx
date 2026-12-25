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
      <div className="shrink-0 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-xl sm:text-2xl font-black">Ranking Total</h2>
          </div>
          {round && (
            <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-bold text-slate-200">
              Rodada {round.roundNumber}/{room.totalRoundsPlanned}
            </span>
          )}
        </div>

        {round && room.config.autoAdvanceLeaderboard && round.phaseEndsAt > round.phaseStartedAt && (
          <TimerBar
            startsAt={round.phaseStartedAt}
            endsAt={round.phaseEndsAt}
            getServerNow={getServerNow}
            color="#F59E0B"
          />
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
        {room.leaderboard.map((entry, idx) => {
          const isMine = entry.coupleId === me?.coupleId;
          const rankDiff =
            entry.previousRank !== null ? entry.previousRank - entry.rank : 0;
          const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${entry.rank}º`;

          return (
            <motion.div
              layout
              key={entry.coupleId}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.04 }}
              className={`rounded-2xl p-3 border flex items-center justify-between gap-3 ${
                isMine
                  ? 'bg-pink-500/20 border-pink-400/60'
                  : idx === 0
                    ? 'bg-amber-500/15 border-amber-400/50'
                    : 'glass-card'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 text-center font-display text-lg font-black shrink-0">
                  {medal}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display font-extrabold text-sm sm:text-base truncate">
                      {entry.coupleName}
                    </span>
                    {entry.currentStreak >= 2 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-orange-500/25 text-orange-300 text-[10px] font-bold shrink-0">
                        <Flame className="w-3 h-3" />
                        {entry.currentStreak}x
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>{entry.avatars.join(' ')}</span>
                    {rankDiff > 0 && (
                      <span className="inline-flex items-center text-emerald-400 font-bold">
                        <ArrowUp className="w-3 h-3" />
                        {rankDiff}
                      </span>
                    )}
                    {rankDiff < 0 && (
                      <span className="inline-flex items-center text-rose-400 font-bold">
                        <ArrowDown className="w-3 h-3" />
                        {Math.abs(rankDiff)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="font-display text-xl sm:text-2xl font-black leading-none text-white tabular-nums">
                  {entry.score}
                </div>
                <div
                  className={`text-[11px] font-bold mt-0.5 tabular-nums ${
                    entry.lastRoundDelta > 0
                      ? 'text-emerald-400'
                      : entry.lastRoundDelta < 0
                        ? 'text-rose-400'
                        : 'text-slate-500'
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
            className="w-full py-3.5 rounded-2xl font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 to-amber-500 text-white shadow-lg active:scale-[0.98] transition cursor-pointer"
          >
            <span>{isFinal ? 'Ver Pódio Final' : 'Próxima Rodada'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        ) : (
          <p className="text-center text-xs text-slate-400 py-1.5">
            {isFinal ? 'Preparando o pódio final...' : 'Próxima rodada em instantes...'}
          </p>
        )}
      </div>
    </div>
  );
}
