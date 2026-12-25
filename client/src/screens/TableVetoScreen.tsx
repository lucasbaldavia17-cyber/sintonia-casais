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
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-200 text-xs font-bold">
            <Scale className="w-3.5 h-3.5" />
            Julgamento da Mesa
          </span>
          <span className="text-xs font-bold text-slate-300 tabular-nums">
            {veto.votesCount}/{veto.eligibleJudgesCount} juízes
          </span>
        </div>

        {veto.verdict === null && (
          <TimerBar
            startsAt={round.phaseStartedAt}
            endsAt={round.phaseEndsAt}
            getServerNow={getServerNow}
            color="#F59E0B"
          />
        )}
      </div>

      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="flex-1 min-h-0 flex flex-col items-center justify-center text-center"
      >
        <div className="glass-card w-full rounded-3xl p-5 space-y-3 border-amber-400/40">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
            {veto.coupleName} pediu recurso!
          </p>
          {round.question && (
            <p className="font-display text-lg font-extrabold text-white leading-snug">
              “{round.question.text}”
            </p>
          )}
          {resItem && (
            <div className="grid grid-cols-2 gap-2 text-left">
              {resItem.votes.map((v) => (
                <div
                  key={v.playerId}
                  className="rounded-xl bg-black/35 border border-white/10 p-2.5"
                >
                  <div className="text-[10px] text-slate-400 font-bold">{v.playerName}:</div>
                  <div className="font-display font-extrabold text-sm text-white truncate">
                    {v.chosenLabel ?? 'Timeout'}
                  </div>
                </div>
              ))}
            </div>
          )}

          {veto.verdict && (
            <div
              className={`rounded-2xl p-3 font-display text-xl font-black ${
                veto.verdict === 'APPROVED'
                  ? 'bg-emerald-500/30 border border-emerald-300 text-emerald-100'
                  : 'bg-rose-500/30 border border-rose-300 text-rose-100'
              }`}
            >
              {veto.verdict === 'APPROVED'
                ? `✅ APROVADO! (+1 pt) • ${veto.approveCount} x ${veto.rejectCount}`
                : `❌ NEGADO! • ${veto.approveCount} x ${veto.rejectCount}`}
            </div>
          )}
        </div>
      </motion.div>

      <div className="shrink-0 space-y-2.5">
        {veto.verdict !== null ? (
          <p className="text-center text-xs text-slate-300">Voltando para a revelação...</p>
        ) : isDefendant ? (
          <div className="glass-card rounded-2xl p-3.5 text-center text-xs font-bold text-amber-200">
            Defendam o ponto de vocês! Os outros amigos estão votando...
          </div>
        ) : veto.myVote !== null ? (
          <div className="glass-card rounded-2xl p-3.5 text-center text-xs font-bold text-emerald-200">
            Voto registrado ({veto.myVote ? 'Dá o ponto!' : 'Errou feio!'})
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => onVoteVeto(true)}
              className="py-4 rounded-2xl bg-emerald-500 text-slate-950 font-display font-black text-base flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
            >
              <Check className="w-5 h-5" />
              Dá o ponto!
            </button>
            <button
              onClick={() => onVoteVeto(false)}
              className="py-4 rounded-2xl bg-rose-500 text-white font-display font-black text-base flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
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
