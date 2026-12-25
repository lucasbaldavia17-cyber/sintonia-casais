import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Lock, User } from 'lucide-react';
import {
  CATEGORY_LABELS,
  MODIFIER_META,
  PublicRoomState,
} from '@shared/types';
import { ModifierBadge } from '../components/ModifierBadge';
import { TimerBar } from '../components/TimerBar';
import { triggerHaptic } from '../hooks/useSound';

interface Props {
  room: PublicRoomState;
  playerId: string;
  getServerNow: () => number;
  onVote: (targetPlayerId: string) => void;
  onLockSound: () => void;
  onTickSound: () => void;
}

export function QuestionScreen({
  room,
  playerId,
  getServerNow,
  onVote,
  onLockSound,
  onTickSound,
}: Props) {
  const round = room.currentRound;
  const [readLocked, setReadLocked] = useState(true);

  useEffect(() => {
    if (!round?.answerStartsAt) {
      setReadLocked(false);
      return;
    }
    const check = () => {
      const remaining = round.answerStartsAt! - getServerNow();
      if (remaining <= 0) {
        setReadLocked(false);
        return true;
      }
      setReadLocked(true);
      return false;
    };
    if (check()) return;
    const id = setInterval(() => {
      if (check()) clearInterval(id);
    }, 80);
    return () => clearInterval(id);
  }, [round?.roundNumber, round?.answerStartsAt, getServerNow]);

  if (!round || !round.question) return null;

  const me = room.players.find((p) => p.id === playerId);
  const myCouple = room.couples.find((c) => c.id === me?.coupleId) ?? null;
  const partnerId = myCouple?.playerIds.find((id) => id !== playerId) ?? null;
  const partner = partnerId ? room.players.find((p) => p.id === partnerId) : null;
  const partnerDisplayName = partner ? partner.name.replace(' (Bot)', '') : 'Meu par';

  const hasVoted = Boolean(round.myVotedTargetId);
  const cat = CATEGORY_LABELS[round.category];
  const modMeta = MODIFIER_META[round.modifier];

  const completeCouples = room.couples.filter((c) => c.playerIds.length === 2);
  const totalExpectedVotes = completeCouples.length * 2;
  const totalVoted = round.votedPlayerIds.length;

  const handleChoose = (targetId: string) => {
    if (readLocked || hasVoted) return;
    triggerHaptic(35);
    onLockSound();
    onVote(targetId);
  };

  return (
    <div className="h-full flex flex-col justify-between px-4 py-3 safe-pb max-w-lg mx-auto overflow-hidden gap-3">
      {/* Header */}
      <div className="shrink-0 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-widest text-slate-300">
            Rodada {round.roundNumber}/{room.totalRoundsPlanned}
          </span>
          <ModifierBadge modifier={round.modifier} />
        </div>

        <TimerBar
          startsAt={round.answerStartsAt ?? round.phaseStartedAt}
          endsAt={round.phaseEndsAt}
          getServerNow={getServerNow}
          color={modMeta.color}
          onLastSeconds={() => {
            if (!hasVoted) {
              onTickSound();
              triggerHaptic(20);
            }
          }}
        />

        {/* Progresso de respostas */}
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>
            {cat.emoji} {cat.label}
          </span>
          <span className="font-bold text-slate-200 tabular-nums">
            {totalVoted}/{totalExpectedVotes} responderam
          </span>
        </div>
      </div>

      {/* Pergunta */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <motion.div
          key={round.question.id}
          initial={{ scale: 0.94, opacity: 0, y: 10 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          className="glass-card w-full max-h-full overflow-y-auto rounded-3xl p-[clamp(1rem,3vh,1.75rem)] text-center border-white/15 relative"
          style={{
            boxShadow: `0 20px 60px ${modMeta.color}22`,
          }}
        >
          <div
            className="absolute inset-x-0 top-0 h-1 rounded-t-3xl"
            style={{ backgroundColor: modMeta.color }}
          />
          <p className="font-display text-[clamp(1.2rem,3.4vh,1.85rem)] font-extrabold leading-snug text-white">
            {round.question.text}
          </p>
        </motion.div>
      </div>

      {/* Zona do Polegar */}
      <div className="shrink-0 space-y-2">
        {!myCouple || !partnerId ? (
          <div className="glass-card rounded-2xl p-4 text-center text-sm text-slate-300">
            Você não está em um casal completo nesta partida — acompanhe as respostas!
          </div>
        ) : hasVoted ? (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-card rounded-3xl p-[clamp(1rem,2.4vh,1.5rem)] text-center border-emerald-400/35 bg-emerald-500/10"
          >
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-1.5" />
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-white">
              Resposta trancada!
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              Escondida para ninguém espiar 👀 • Aguardando os outros ({totalVoted}/{totalExpectedVotes})
            </p>
          </motion.div>
        ) : (
          <div className="space-y-2">
            {readLocked && (
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-300 animate-pulse">
                <Lock className="w-3.5 h-3.5" />
                <span>Leia a pergunta antes de responder...</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                disabled={readLocked}
                onClick={() => handleChoose(playerId)}
                className="min-h-[clamp(64px,10.5vh,86px)] rounded-3xl px-5 py-3 flex items-center justify-between bg-gradient-to-r from-pink-500 to-rose-500 border-2 border-pink-300/40 text-white shadow-[0_10px_28px_rgba(236,72,153,0.35)] active:scale-[0.97] transition disabled:opacity-45 disabled:grayscale cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="text-[clamp(1.75rem,4.5vh,2.25rem)]">{me?.avatar ?? '😎'}</span>
                  <div className="text-left">
                    <div className="font-display text-[clamp(1.2rem,3vh,1.5rem)] font-black leading-none">Eu</div>
                    <div className="text-xs text-pink-100/85 font-semibold mt-0.5">
                      {me?.name}
                    </div>
                  </div>
                </div>
                <User className="w-5 h-5 opacity-75" />
              </button>

              <button
                type="button"
                disabled={readLocked}
                onClick={() => handleChoose(partnerId)}
                className="min-h-[clamp(64px,10.5vh,86px)] rounded-3xl px-5 py-3 flex items-center justify-between bg-gradient-to-r from-violet-600 to-indigo-500 border-2 border-violet-300/40 text-white shadow-[0_10px_28px_rgba(139,92,246,0.35)] active:scale-[0.97] transition disabled:opacity-45 disabled:grayscale cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="text-[clamp(1.75rem,4.5vh,2.25rem)]">{partner?.avatar ?? '😍'}</span>
                  <div className="text-left">
                    <div className="font-display text-[clamp(1.2rem,3vh,1.5rem)] font-black leading-none">
                      {partnerDisplayName}
                    </div>
                    <div className="text-xs text-violet-100/85 font-semibold mt-0.5">
                      Meu par
                    </div>
                  </div>
                </div>
                <User className="w-5 h-5 opacity-75" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
