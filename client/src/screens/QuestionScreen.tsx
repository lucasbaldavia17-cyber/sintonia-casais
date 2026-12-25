import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Lock, Shield, Sparkles, User } from 'lucide-react';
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
  onVote: (targetValue: string) => void;
  onUsePowerUp: (type: 'SHIELD' | 'DOUBLE') => void;
  onLockSound: () => void;
  onTickSound: () => void;
}

export function QuestionScreen({
  room,
  playerId,
  getServerNow,
  onVote,
  onUsePowerUp,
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

  const isEligible = Boolean(
    myCouple &&
      partnerId &&
      (!round.eligibleCoupleIds || round.eligibleCoupleIds.includes(myCouple.id))
  );
  const hasVoted = Boolean(round.myVotedTargetId);
  const cat = CATEGORY_LABELS[round.category];
  const modMeta = MODIFIER_META[round.modifier];

  const completeCouples = room.couples.filter((c) => c.playerIds.length === 2);
  const eligibleCouples = round.eligibleCoupleIds
    ? completeCouples.filter((c) => round.eligibleCoupleIds!.includes(c.id))
    : completeCouples;
  const totalExpectedVotes = eligibleCouples.length * 2;
  const totalVoted = round.votedPlayerIds.length;

  const myActivePowers = myCouple
    ? round.activePowerUpsByCoupleId[myCouple.id] ?? { shield: false, doubleCard: false }
    : { shield: false, doubleCard: false };

  const showPowerUps =
    room.config.enablePowerUps &&
    !round.isSuddenDeath &&
    isEligible &&
    !hasVoted &&
    (myCouple?.shieldAvailable ||
      myCouple?.doubleCardAvailable ||
      myActivePowers.shield ||
      myActivePowers.doubleCard);

  const handleChoose = (targetValue: string) => {
    if (readLocked || hasVoted || !isEligible) return;
    triggerHaptic(35);
    onLockSound();
    onVote(targetValue);
  };

  return (
    <div className="h-full flex flex-col justify-between px-4 py-3 safe-pb max-w-lg mx-auto overflow-hidden gap-2.5">
      {/* Header */}
      <div className="shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-widest text-slate-300">
            {round.isSuddenDeath
              ? '⚔️ Morte Súbita'
              : `Rodada ${round.roundNumber}/${room.totalRoundsPlanned}`}
          </span>
          <ModifierBadge modifier={round.modifier} />
        </div>

        <TimerBar
          startsAt={round.answerStartsAt ?? round.phaseStartedAt}
          endsAt={round.phaseEndsAt}
          getServerNow={getServerNow}
          color={round.isSuddenDeath ? '#EF4444' : modMeta.color}
          onLastSeconds={() => {
            if (!hasVoted && isEligible) {
              onTickSound();
              triggerHaptic(20);
            }
          }}
        />

        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            {round.question.isCustom ? (
              <span className="text-amber-300 font-bold">💌 Pergunta da Galera</span>
            ) : (
              <>
                {cat.emoji} {cat.label}
              </>
            )}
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
          className="glass-card w-full max-h-full overflow-y-auto rounded-3xl p-[clamp(0.9rem,2.6vh,1.6rem)] text-center border-white/15 relative"
          style={{
            boxShadow: `0 20px 60px ${modMeta.color}22`,
          }}
        >
          <div
            className="absolute inset-x-0 top-0 h-1 rounded-t-3xl"
            style={{ backgroundColor: modMeta.color }}
          />
          <p className="font-display text-[clamp(1.15rem,3.1vh,1.75rem)] font-extrabold leading-snug text-white">
            {round.question.text}
          </p>
        </motion.div>
      </div>

      {/* Poderes (Escudo / Coringa 2x) */}
      {showPowerUps && (
        <div className="shrink-0 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={!myCouple?.shieldAvailable || myActivePowers.shield}
            onClick={() => onUsePowerUp('SHIELD')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer disabled:cursor-default ${
              myActivePowers.shield
                ? 'bg-cyan-500/30 border-cyan-300 text-cyan-100'
                : myCouple?.shieldAvailable
                  ? 'bg-white/10 hover:bg-cyan-500/20 border-white/20 text-white'
                  : 'bg-white/5 border-white/10 text-slate-500 opacity-50'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{myActivePowers.shield ? 'Escudo Ativo!' : 'Escudo'}</span>
          </button>

          {round.modifier !== 'CROWD_COUPLE' && (
            <button
              type="button"
              disabled={!myCouple?.doubleCardAvailable || myActivePowers.doubleCard}
              onClick={() => onUsePowerUp('DOUBLE')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer disabled:cursor-default ${
                myActivePowers.doubleCard
                  ? 'bg-amber-500/30 border-amber-300 text-amber-100'
                  : myCouple?.doubleCardAvailable
                    ? 'bg-white/10 hover:bg-amber-500/20 border-white/20 text-white'
                    : 'bg-white/5 border-white/10 text-slate-500 opacity-50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{myActivePowers.doubleCard ? 'Coringa 2x Ativo!' : 'Coringa 2x'}</span>
            </button>
          )}
        </div>
      )}

      {/* Zona do Polegar */}
      <div className="shrink-0 space-y-2">
        {!isEligible ? (
          <div className="glass-card rounded-2xl p-4 text-center text-sm text-slate-300">
            {round.isSuddenDeath
              ? '⚔️ Finalistas na Morte Súbita — torçam aí da plateia!'
              : 'Você não está em um casal completo nesta partida — acompanhe as respostas!'}
          </div>
        ) : hasVoted ? (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-card rounded-3xl p-[clamp(0.9rem,2.2vh,1.4rem)] text-center border-emerald-400/35 bg-emerald-500/10"
          >
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-1" />
            <h3 className="font-display text-lg font-extrabold text-white">
              Resposta trancada!
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Escondida para ninguém espiar 👀 • {totalVoted}/{totalExpectedVotes} prontos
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

            {/* MULTIPLE_CHOICE (2x2) */}
            {round.modifier === 'MULTIPLE_CHOICE' && round.question.options ? (
              <div className="grid grid-cols-2 gap-2.5">
                {round.question.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={readLocked}
                    onClick={() => handleChoose(String(idx))}
                    className="min-h-[clamp(62px,10vh,82px)] rounded-2xl px-3 py-2.5 bg-gradient-to-br from-blue-600/80 to-indigo-600/80 border-2 border-blue-300/35 text-white font-display font-bold text-sm sm:text-base leading-tight active:scale-[0.96] transition disabled:opacity-45 cursor-pointer flex items-center justify-center text-center"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : round.modifier === 'SCALE_1_5' ? (
              /* SCALE_1_5 */
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-teal-200 px-1">
                  <span>1 • {round.question.scaleMinLabel ?? 'Pouco'}</span>
                  <span>5 • {round.question.scaleMaxLabel ?? 'Muito'}</span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={readLocked}
                      onClick={() => handleChoose(String(n))}
                      className="min-h-[clamp(64px,10vh,84px)] rounded-2xl bg-gradient-to-b from-teal-500 to-emerald-600 border-2 border-teal-200/40 text-white font-display font-black text-2xl active:scale-95 transition disabled:opacity-45 cursor-pointer shadow-lg"
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ) : round.modifier === 'CROWD_COUPLE' ? (
              /* CROWD_COUPLE */
              <div className="max-h-[34vh] overflow-y-auto grid grid-cols-2 gap-2 pr-0.5">
                {completeCouples.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={readLocked}
                    onClick={() => handleChoose(c.id)}
                    className="min-h-[58px] rounded-2xl px-3 py-2 bg-gradient-to-br from-amber-500/80 to-orange-600/80 border-2 border-amber-200/40 text-white font-display font-bold text-xs sm:text-sm leading-tight active:scale-95 transition disabled:opacity-45 cursor-pointer flex items-center justify-center text-center"
                  >
                    <span className="truncate">{c.name}</span>
                  </button>
                ))}
              </div>
            ) : (
              /* Binário clássico: Eu / Parceiro */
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
                  onClick={() => handleChoose(partnerId!)}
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
            )}
          </div>
        )}
      </div>
    </div>
  );
}
