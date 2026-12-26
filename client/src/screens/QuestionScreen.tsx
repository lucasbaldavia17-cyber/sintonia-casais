import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Shield, Sparkles } from 'lucide-react';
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

const MULTI_CHOICE_COLORS = ['#E63946', '#2563EB', '#15803D', '#7E22CE'];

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

  const cardNum = String(round.roundNumber).padStart(2, '0');

  return (
    <div className="h-full flex flex-col justify-between px-4 py-3 safe-pb max-w-lg mx-auto overflow-hidden gap-2.5">
      {/* Header */}
      <div className="shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-num text-xs font-bold uppercase tracking-wider text-[#5C524B]">
            {round.isSuddenDeath
              ? '⚔️ MORTE SÚBITA'
              : `Carta ${cardNum}/${String(room.totalRoundsPlanned).padStart(2, '0')}`}
          </span>
          <ModifierBadge modifier={round.modifier} />
        </div>

        <TimerBar
          startsAt={round.answerStartsAt ?? round.phaseStartedAt}
          endsAt={round.phaseEndsAt}
          getServerNow={getServerNow}
          color={round.isSuddenDeath ? '#E63946' : modMeta.color}
          onLastSeconds={() => {
            if (!hasVoted && isEligible) {
              onTickSound();
              triggerHaptic(20);
            }
          }}
        />

        <div className="flex items-center justify-between text-xs font-bold text-[#5C524B]">
          <span>
            {round.question.isCustom ? (
              <span className="px-2 py-0.5 rounded bg-[#FEF3C7] border border-[#181311] text-[#181311] text-[11px]">
                💌 Pergunta da Galera
              </span>
            ) : (
              <>
                {cat.emoji} {cat.label}
              </>
            )}
          </span>
          <span className="font-mono-num text-[11px] text-[#181311] tabular-nums">
            {totalVoted}/{totalExpectedVotes} votos
          </span>
        </div>
      </div>

      {/* Carta de Pergunta com Baralho Empilhado */}
      <div className="flex-1 min-h-0 flex items-center justify-center py-1 px-1">
        <div className="relative w-full max-h-full">
          {/* Carta de fundo inclinada */}
          <div
            className="absolute inset-0 rounded-3xl border-[2.5px] border-[#181311] -rotate-2 translate-y-1 pointer-events-none"
            style={{ backgroundColor: modMeta.color }}
          />

          <motion.div
            key={round.question.id}
            initial={{ scale: 0.94, opacity: 0, rotate: 2 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            className="relative card-surface w-full max-h-full overflow-y-auto rounded-3xl px-5 py-[clamp(1.2rem,3vh,2rem)] text-center flex flex-col justify-between min-h-[clamp(140px,24vh,210px)]"
          >
            {/* Índice canto superior esquerdo */}
            <div className="flex items-center justify-between text-[11px] font-mono-num font-bold text-[#5C524B] mb-2">
              <span className="flex items-center gap-1">
                <span className="text-sm leading-none">{modMeta.emoji}</span>
                <span>Nº {cardNum}</span>
              </span>
              <span className="uppercase tracking-wider text-[10px]">{cat.label}</span>
            </div>

            <p className="font-editorial text-[clamp(1.25rem,3.3vh,1.85rem)] font-black leading-[1.18] text-[#181311] my-auto">
              {round.question.text}
            </p>

            {/* Índice invertido canto inferior direito */}
            <div className="flex justify-end mt-2">
              <span className="font-mono-num text-[11px] font-bold text-[#5C524B] rotate-180 inline-flex items-center gap-1">
                <span className="text-sm leading-none">{modMeta.emoji}</span>
                <span>Nº {cardNum}</span>
              </span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Poderes (Escudo / Coringa 2x) */}
      {showPowerUps && (
        <div className="shrink-0 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={!myCouple?.shieldAvailable || myActivePowers.shield}
            onClick={() => onUsePowerUp('SHIELD')}
            className={`btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer disabled:cursor-default ${
              myActivePowers.shield
                ? 'bg-[#0F766E] text-[#FFFDF7]'
                : myCouple?.shieldAvailable
                  ? 'bg-[#FFFDF7] text-[#181311]'
                  : 'bg-[#E7DEC9] text-[#8B7E74] opacity-60'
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
              className={`btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer disabled:cursor-default ${
                myActivePowers.doubleCard
                  ? 'bg-[#F4A21D] text-[#181311]'
                  : myCouple?.doubleCardAvailable
                    ? 'bg-[#FFFDF7] text-[#181311]'
                    : 'bg-[#E7DEC9] text-[#8B7E74] opacity-60'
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
          <div className="card-surface-sm rounded-2xl p-4 text-center text-sm font-bold text-[#5C524B]">
            {round.isSuddenDeath
              ? '⚔️ Finalistas na Morte Súbita — torçam da plateia!'
              : 'Você está assistindo esta rodada como espectador.'}
          </div>
        ) : hasVoted ? (
          /* Verso da carta virada na mesa (anti-espiada física!) */
          <motion.div
            initial={{ rotateY: 90, opacity: 0 }}
            animate={{ rotateY: 0, opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="card-back-pattern rounded-3xl border-[2.5px] border-[#181311] shadow-[5px_5px_0_#181311] p-[clamp(0.9rem,2.2vh,1.4rem)] text-center"
          >
            <div className="inline-block bg-[#FFFDF7] border-2 border-[#181311] rounded-2xl px-4 py-2.5 shadow-[3px_3px_0_#181311]">
              <h3 className="font-editorial text-lg font-black text-[#181311]">
                Carta virada na mesa ✓
              </h3>
              <p className="text-[11px] font-bold text-[#5C524B] mt-0.5">
                Escondida do seu par 👀 • {totalVoted}/{totalExpectedVotes} prontos
              </p>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-2">
            {readLocked && (
              <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#EA580C]">
                <Lock className="w-3.5 h-3.5" />
                <span>Leiam a carta antes de virar...</span>
              </div>
            )}

            {round.modifier === 'MULTIPLE_CHOICE' && round.question.options ? (
              <div className="grid grid-cols-2 gap-2.5">
                {round.question.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={readLocked}
                    onClick={() => handleChoose(String(idx))}
                    style={{ backgroundColor: MULTI_CHOICE_COLORS[idx % 4] }}
                    className="btn-tactile-lg min-h-[clamp(60px,9.5vh,78px)] rounded-2xl px-3 py-2 text-[#FFFDF7] font-display font-extrabold text-sm sm:text-base leading-tight disabled:opacity-45 cursor-pointer flex items-center justify-center text-center"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : round.modifier === 'SCALE_1_5' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#181311] px-1">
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
                      className="btn-tactile-lg min-h-[clamp(62px,9.8vh,80px)] rounded-2xl bg-[#0F766E] text-[#FFFDF7] font-mono-num font-bold text-2xl disabled:opacity-45 cursor-pointer"
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ) : round.modifier === 'CROWD_COUPLE' ? (
              <div className="max-h-[34vh] overflow-y-auto grid grid-cols-2 gap-2 pr-0.5 pb-1">
                {completeCouples.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={readLocked}
                    onClick={() => handleChoose(c.id)}
                    className="btn-tactile min-h-[56px] rounded-2xl px-3 py-2 bg-[#F4A21D] text-[#181311] font-editorial font-black text-xs sm:text-sm leading-tight disabled:opacity-45 cursor-pointer flex items-center justify-center text-center"
                  >
                    <span className="truncate">{c.name}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  disabled={readLocked}
                  onClick={() => handleChoose(playerId)}
                  className="btn-tactile-lg min-h-[clamp(62px,10.2vh,84px)] rounded-2xl px-5 py-3 flex items-center justify-between bg-[#E63946] text-[#FFFDF7] disabled:opacity-45 disabled:grayscale cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-11 h-11 rounded-xl bg-[#FFFDF7] border-2 border-[#181311] flex items-center justify-center text-2xl">
                      {me?.avatar ?? '😎'}
                    </span>
                    <div className="text-left">
                      <div className="font-editorial text-[clamp(1.25rem,3vh,1.55rem)] font-black leading-none">
                        Eu
                      </div>
                      <div className="text-xs font-bold opacity-90 mt-0.5">{me?.name}</div>
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-[#181311] text-[#FFFDF7]">
                    A
                  </span>
                </button>

                <button
                  type="button"
                  disabled={readLocked}
                  onClick={() => handleChoose(partnerId!)}
                  className="btn-tactile-lg min-h-[clamp(62px,10.2vh,84px)] rounded-2xl px-5 py-3 flex items-center justify-between bg-[#2563EB] text-[#FFFDF7] disabled:opacity-45 disabled:grayscale cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-11 h-11 rounded-xl bg-[#FFFDF7] border-2 border-[#181311] flex items-center justify-center text-2xl">
                      {partner?.avatar ?? '😍'}
                    </span>
                    <div className="text-left">
                      <div className="font-editorial text-[clamp(1.25rem,3vh,1.55rem)] font-black leading-none">
                        {partnerDisplayName}
                      </div>
                      <div className="text-xs font-bold opacity-90 mt-0.5">Meu par</div>
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-[#181311] text-[#FFFDF7]">
                    B
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
