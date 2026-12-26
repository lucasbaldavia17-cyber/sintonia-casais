import { motion } from 'framer-motion';
import { Check, Scale, X } from 'lucide-react';
import { PublicRoomState } from '@shared/types';
import { TimerBar } from '../components/TimerBar';
import { ReactionBar } from '../components/ReactionOverlay';
import { keyStyle } from '../lib/theme';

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
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#FFB23F] text-[#1A130D] t-cond text-[13px] tracking-wider" style={{ boxShadow: '0 0 0 1.5px #0b0805' }}>
            <Scale className="w-3.5 h-3.5" />
            Tribunal da Mesa
          </span>
          <span className="t-mono text-xs text-[#FFB23F] tabular-nums">
            {veto.votesCount}/{veto.eligibleJudgesCount} JUÍZES
          </span>
        </div>

        {veto.verdict === null && (
          <TimerBar
            startsAt={round.phaseStartedAt}
            endsAt={round.phaseEndsAt}
            getServerNow={getServerNow}
            color="#FFB23F"
          />
        )}
      </div>

      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="flex-1 min-h-0 flex flex-col items-center justify-center text-center"
      >
        <div className="faceplate screws w-full px-5 pt-7 pb-5 space-y-3">
          <span className="inline-block px-3 py-0.5 rounded-md bg-[#1A130D] text-[#FFB23F] t-mono text-[10.5px] uppercase tracking-wider">
            {veto.coupleName} recorreu!
          </span>
          {round.question && (
            <p className="t-serif text-2xl text-[#1A130D] leading-snug">
              “{round.question.text}”
            </p>
          )}
          {resItem && (
            <div className="grid grid-cols-2 gap-2 text-left">
              {resItem.votes.map((v, idx) => (
                <div
                  key={v.playerId}
                  className="rounded-xl p-2.5"
                  style={{ background: '#DCCFB2', boxShadow: 'inset 0 2px 4px rgba(80,55,20,.38)' }}
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#5B4B3A]">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        background: idx === 0 ? '#E5472B' : '#F8F1DF',
                        boxShadow: '0 0 0 1px #0b0805',
                      }}
                    />
                    <span className="truncate">{v.playerName}</span>
                  </div>
                  <div className="t-serif text-base text-[#1A130D] truncate mt-0.5">
                    {v.chosenLabel ?? 'sem sinal'}
                  </div>
                </div>
              ))}
            </div>
          )}

          {veto.verdict && (
            <div
              className="rounded-xl p-3 t-wide text-lg uppercase text-[#FFF8E8]"
              style={{
                background: veto.verdict === 'APPROVED' ? '#2E9E5B' : '#E5472B',
                boxShadow: '0 0 0 1.5px #0b0805',
              }}
            >
              {veto.verdict === 'APPROVED'
                ? `Aprovado! (+1 pt) · ${veto.approveCount}×${veto.rejectCount}`
                : `Negado! · ${veto.approveCount}×${veto.rejectCount}`}
            </div>
          )}
        </div>
      </motion.div>

      <div className="shrink-0 space-y-2.5 pb-1">
        {veto.verdict !== null ? (
          <p className="text-center t-mono text-xs text-[#CDBD9C]">
            Voltando para a revelação...
          </p>
        ) : isDefendant ? (
          <div className="tape rounded-xl p-3 text-center text-xs font-extrabold">
            Defendam o ponto! Os outros amigos estão votando...
          </div>
        ) : veto.myVote !== null ? (
          <div className="lcd w-full py-3 text-center t-mono text-xs text-[#47D39B]">
            VOTO REGISTRADO ({veto.myVote ? 'DÁ O PONTO!' : 'ERROU FEIO!'})
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onVoteVeto(true)}
              className="key py-3.5 text-sm uppercase t-wide"
              style={keyStyle('#2E9E5B')}
            >
              <Check className="w-5 h-5" />
              Dá o ponto!
            </button>
            <button
              onClick={() => onVoteVeto(false)}
              className="key py-3.5 text-sm uppercase t-wide"
              style={keyStyle('#E5472B')}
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
