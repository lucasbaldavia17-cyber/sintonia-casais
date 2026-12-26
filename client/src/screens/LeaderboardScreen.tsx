import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUp, Flame, Trophy } from 'lucide-react';
import { PublicRoomState } from '@shared/types';
import { TimerBar } from '../components/TimerBar';
import { ReactionBar } from '../components/ReactionOverlay';
import { keyStyle } from '../lib/theme';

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
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl bg-[#FFB23F] text-[#1A130D] grid place-items-center"
              style={{ boxShadow: '0 0 0 1.5px #0b0805, 0 3px 0 1.5px #7d5110' }}
            >
              <Trophy className="w-4.5 h-4.5" />
            </div>
            <div>
              <span className="engrave engrave-light block !text-[9px]">Ranking da rádio</span>
              <h2 className="t-wide text-2xl uppercase text-[#F8F1DF] leading-none">
                Placar
              </h2>
            </div>
          </div>
          {round && (
            <span className="lcd lcd-flat px-2.5 py-1 t-mono text-xs">
              {String(round.roundNumber).padStart(2, '0')}/
              {String(room.totalRoundsPlanned).padStart(2, '0')}
            </span>
          )}
        </div>

        {round && room.config.autoAdvanceLeaderboard && round.phaseEndsAt > round.phaseStartedAt && (
          <TimerBar
            startsAt={round.phaseStartedAt}
            endsAt={round.phaseEndsAt}
            getServerNow={getServerNow}
            color="#FFB23F"
          />
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5 pb-1">
        {room.leaderboard.map((entry, idx) => {
          const isMine = entry.coupleId === me?.coupleId;
          const rankDiff =
            entry.previousRank !== null ? entry.previousRank - entry.rank : 0;
          const medalBg =
            idx === 0 ? '#E7B04A' : idx === 1 ? '#C9CDD2' : idx === 2 ? '#C2763F' : '#DCCFB2';

          return (
            <motion.div
              layout
              key={entry.coupleId}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="faceplate !rounded-2xl px-3 py-2.5 flex items-center justify-between gap-3"
              style={
                isMine
                  ? { boxShadow: '0 0 0 2.5px #E5472B, 0 10px 18px rgba(0,0,0,.45)' }
                  : undefined
              }
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-lg t-mono text-sm font-bold flex items-center justify-center shrink-0 text-[#1A130D]"
                  style={{
                    backgroundColor: medalBg,
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.55), 0 0 0 1.5px #0b0805',
                  }}
                >
                  {entry.rank}º
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="t-wide text-[14px] uppercase truncate text-[#1A130D]">
                      {entry.coupleName}
                    </span>
                    {entry.currentStreak >= 2 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#E26A2C] text-[#FFF8E8] t-mono text-[10px] shrink-0">
                        <Flame className="w-2.5 h-2.5" />
                        {entry.currentStreak}x
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[#5B4B3A]">
                    <span>{entry.avatars.join(' ')}</span>
                    {rankDiff > 0 && (
                      <span className="inline-flex items-center text-[#1E7F5C]">
                        <ArrowUp className="w-3 h-3" />
                        {rankDiff}
                      </span>
                    )}
                    {rankDiff < 0 && (
                      <span className="inline-flex items-center text-[#C93A20]">
                        <ArrowDown className="w-3 h-3" />
                        {Math.abs(rankDiff)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end shrink-0">
                <div className="lcd lcd-flat px-2.5 py-1 t-mono text-lg leading-none tabular-nums !rounded-lg">
                  {entry.score}
                </div>
                <div
                  className={`t-mono text-[10.5px] font-bold mt-1 tabular-nums ${
                    entry.lastRoundDelta > 0
                      ? 'text-[#1E7F5C]'
                      : entry.lastRoundDelta < 0
                        ? 'text-[#C93A20]'
                        : 'text-[#8A7861]'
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

      <div className="shrink-0 space-y-2 pb-1">
        <ReactionBar onSend={onReaction} />
        {isHost ? (
          <button
            onClick={onNextPhase}
            className="key w-full py-3.5 text-sm sm:text-base uppercase t-wide"
            style={keyStyle('#E5472B')}
          >
            <span>{isFinal ? 'Ver pódio final' : 'Próxima faixa'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        ) : (
          <div className="lcd w-full py-2.5 text-center t-mono text-[11px]">
            {isFinal ? 'PREPARANDO O PÓDIO...' : 'PRÓXIMA FAIXA EM INSTANTES...'}
          </div>
        )}
      </div>
    </div>
  );
}
