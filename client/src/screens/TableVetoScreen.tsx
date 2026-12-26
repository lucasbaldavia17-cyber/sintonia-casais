import { motion } from 'framer-motion';
import { Check, Scale, X } from 'lucide-react';
import { PublicRoomState } from '@shared/types';
import { TimerBar } from '../components/TimerBar';
import { ReactionBar } from '../components/ReactionOverlay';

interface Props {
  room: PublicRoomState;
  playerId: string;
  getServerNow: () => number;
  onVoteVeto: (approve: boolean) => void;
  onReaction: (emoji: string) => void;
}

export function TableVetoScreen({
  room,
  playerId,
  getServerNow,
  onVoteVeto,
  onReaction,
}: Props) {
  const round = room.currentRound;
  const veto = round?.activeVeto;
  if (!round || !veto) return null;

  const me = room.players.find((p) => p.id === playerId);
  const isDefendant = me?.coupleId === veto.coupleId;
  const resItem = round.results.find((r) => r.coupleId === veto.coupleId);

  return (
    <div className="h-full flex flex-col justify-between px-4 py-3 safe-pb max-w-lg mx-auto overflow-hidden gap-3">
      <div className="shrink-0 space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F4A21D] border-2 border-[#181311] shadow-[2px_2px_0_#181311] text-[#181311] text-xs font-extrabold uppercase">
            <Scale className="w-3.5 h-3.5" />
            Tribunal da Mesa
          </span>
          <span className="font-mono-num text-xs font-bold text-[#181311] tabular-nums">
            {veto.votesCount}/{veto.eligibleJudgesCount} votos
          </span>
        </div>

        {veto.verdict === null && (
          <TimerBar
            startsAt={round.phaseStartedAt}
            endsAt={round.phaseEndsAt}
            getServerNow={getServerNow}
            color="#F4A21D"
          />
        )}
      </div>

      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="flex-1 min-h-0 flex flex-col items-center justify-center text-center"
      >
        <div className="card-surface w-full rounded-3xl p-5 space-y-3">
          <p className="inline-block px-2.5 py-0.5 rounded bg-[#181311] text-[#FFFDF7] font-mono-num text-[11px] font-bold uppercase">
            {veto.coupleName} recorreu!
          </p>
          {round.question && (
            <p className="font-editorial text-xl font-black text-[#181311] leading-snug">
              “{round.question.text}”
            </p>
          )}
          {resItem && (
            <div className="grid grid-cols-2 gap-2 text-left">
              {resItem.votes.map((v) => (
                <div
                  key={v.playerId}
                  className="rounded-xl bg-[#F5EFE4] border-2 border-[#181311] p-2.5"
                >
                  <div className="text-[10px] font-extrabold text-[#5C524B] uppercase">
                    {v.playerName}:
                  </div>
                  <div className="font-editorial font-black text-sm text-[#181311] truncate">
                    {v.chosenLabel ?? 'Timeout'}
                  </div>
                </div>
              ))}
            </div>
          )}

          {veto.verdict && (
            <div
              className={`rounded-2xl p-3 border-2 border-[#181311] shadow-[3px_3px_0_#181311] font-display text-lg font-black ${
                veto.verdict === 'APPROVED'
                  ? 'bg-[#15803D] text-[#FFFDF7]'
                  : 'bg-[#E63946] text-[#FFFDF7]'
              }`}
            >
              {veto.verdict === 'APPROVED'
                ? `APROVADO! (+1 pt) • ${veto.approveCount} × ${veto.rejectCount}`
                : `NEGADO! • ${veto.approveCount} × ${veto.rejectCount}`}
            </div>
          )}
        </div>
      </motion.div>

      <div className="shrink-0 space-y-2.5">
        {veto.verdict !== null ? (
          <p className="text-center text-xs font-bold text-[#5C524B]">
            Voltando para a revelação...
          </p>
        ) : isDefendant ? (
          <div className="ticket-dash rounded-2xl bg-[#FEF3C7] p-3.5 text-center text-xs font-extrabold text-[#181311]">
            Defendam o ponto de vocês! Os outros amigos estão votando...
          </div>
        ) : veto.myVote !== null ? (
          <div className="card-surface-sm rounded-2xl p-3.5 text-center text-xs font-extrabold text-[#15803D]">
            Voto registrado ({veto.myVote ? 'Dá o ponto!' : 'Errou feio!'})
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => onVoteVeto(true)}
              className="btn-tactile-lg py-4 rounded-2xl bg-[#15803D] text-[#FFFDF7] font-display font-black text-base flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-5 h-5" />
              Dá o ponto!
            </button>
            <button
              onClick={() => onVoteVeto(false)}
              className="btn-tactile-lg py-4 rounded-2xl bg-[#E63946] text-[#FFFDF7] font-display font-black text-base flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <X className="w-5 h-5" />
              Errou feio!
            </button>
          </div>
        )}
        <ReactionBar onSend={onReaction} />
      </div>
    </div>
  );
}
