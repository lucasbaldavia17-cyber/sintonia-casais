import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Shield, Sparkles } from 'lucide-react';
import { CATEGORY_LABELS, MODIFIER_META, PublicRoomState } from '@shared/types';
import { ModifierBadge } from '../components/ModifierBadge';
import { TimerBar } from '../components/TimerBar';
import { triggerHaptic } from '../hooks/useSound';
import { keyStyle } from '../lib/theme';

interface Props {
  room: PublicRoomState;
  playerId: string;
  getServerNow: () => number;
  onVote: (targetValue: string) => void;
  onUsePowerUp: (type: 'SHIELD' | 'DOUBLE') => void;
  onLockSound: () => void;
  onTickSound: () => void;
}

const MULTI_CHOICE_COLORS = ['#E5472B', '#3B79D8', '#2E9E5B', '#8A4C9E'];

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
      {/* Cabeçalho */}
      <div className="shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="t-mono text-xs text-[#CDBD9C] tracking-[0.14em]">
            {round.isSuddenDeath
              ? '⚔️ MORTE SÚBITA'
              : `FAIXA ${cardNum}/${String(room.totalRoundsPlanned).padStart(2, '0')}`}
          </span>
          <ModifierBadge modifier={round.modifier} />
        </div>

        <TimerBar
          startsAt={round.answerStartsAt ?? round.phaseStartedAt}
          endsAt={round.phaseEndsAt}
          getServerNow={getServerNow}
          color={round.isSuddenDeath ? '#E5472B' : modMeta.color}
          onLastSeconds={() => {
            if (!hasVoted && isEligible) {
              onTickSound();
              triggerHaptic(20);
            }
          }}
        />

        <div className="flex items-center justify-between text-xs font-bold">
          <span>
            {round.question.isCustom ? (
              <span className="tape px-2 py-0.5 rounded text-[11px] font-extrabold">
                💌 Pergunta da Galera
              </span>
            ) : (
              <span className="text-[#CDBD9C]">
                {cat.emoji} {cat.label}
              </span>
            )}
          </span>
          <span className="t-mono text-[11px] text-[#FFB23F] tabular-nums">
            {totalVoted}/{totalExpectedVotes} NO AR
          </span>
        </div>
      </div>

      {/* Ficha de estúdio (pergunta) */}
      <div className="flex-1 min-h-0 flex items-center justify-center py-1 px-0.5">
        <motion.div
          key={round.question.id}
          initial={{ scale: 0.95, opacity: 0, y: 10 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          className="faceplate screws w-full max-h-full overflow-y-auto px-5 pt-7 pb-5 text-center flex flex-col justify-between min-h-[clamp(140px,24vh,210px)]"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="engrave flex items-center gap-1">
              <span>{modMeta.emoji}</span>
              <span>Pergunta {cardNum}</span>
            </span>
            <span className="engrave">{cat.label}</span>
          </div>

          <p className="t-serif text-[clamp(1.45rem,3.9vh,2.15rem)] leading-[1.12] text-[#1A130D] my-auto">
            {round.question.text}
          </p>

          <div
            className="mt-3 mx-auto h-[3px] w-14 rounded-full"
            style={{ backgroundColor: modMeta.color }}
          />
        </motion.div>
      </div>

      {/* Poderes */}
      {showPowerUps && (
        <div className="shrink-0 flex items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={!myCouple?.shieldAvailable || myActivePowers.shield}
            data-pressed={myActivePowers.shield}
            onClick={() => onUsePowerUp('SHIELD')}
            className="key key-sm px-3 py-1.5 text-xs"
            style={keyStyle(
              myActivePowers.shield
                ? '#2A9D96'
                : myCouple?.shieldAvailable
                  ? '#E8DCC0'
                  : '#9B8A70'
            )}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{myActivePowers.shield ? 'Escudo Ativo' : 'Escudo'}</span>
          </button>

          {round.modifier !== 'CROWD_COUPLE' && (
            <button
              type="button"
              disabled={!myCouple?.doubleCardAvailable || myActivePowers.doubleCard}
              data-pressed={myActivePowers.doubleCard}
              onClick={() => onUsePowerUp('DOUBLE')}
              className="key key-sm px-3 py-1.5 text-xs"
              style={keyStyle(
                myActivePowers.doubleCard
                  ? '#FFB23F'
                  : myCouple?.doubleCardAvailable
                    ? '#E8DCC0'
                    : '#9B8A70'
              )}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{myActivePowers.doubleCard ? 'Coringa 2x Ativo' : 'Coringa 2x'}</span>
            </button>
          )}
        </div>
      )}

      {/* Zona do Polegar */}
      <div className="shrink-0 space-y-2 pb-1">
        {!isEligible ? (
          <div className="lcd w-full py-3.5 px-4 text-center t-mono text-xs">
            {round.isSuddenDeath
              ? '⚔️ FINALISTAS NA MORTE SÚBITA — TORÇA DA PLATEIA'
              : 'MODO ESPECTADOR NESTA RODADA'}
          </div>
        ) : hasVoted ? (
          /* Monitor LCD travado com equalizador (anti-espiada) */
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="lcd w-full py-4 px-5 flex flex-col items-center justify-center gap-2 text-center"
          >
            <div className="eq" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="t-mono text-sm tracking-[0.14em] text-[#47D39B]" style={{ textShadow: '0 0 10px rgba(71,211,155,.65)' }}>
              SINAL TRAVADO
            </div>
            <div className="t-mono text-[10.5px] opacity-75">
              Aguardando a revelação · {totalVoted}/{totalExpectedVotes} prontos
            </div>
          </motion.div>
        ) : (
          <div className="space-y-2">
            {readLocked && (
              <div className="flex items-center justify-center gap-1.5 t-mono text-[11px] text-[#FFB23F] blink">
                <Lock className="w-3.5 h-3.5" />
                <span>LEIAM A PERGUNTA ANTES DE RESPONDER...</span>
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
                    style={keyStyle(MULTI_CHOICE_COLORS[idx % 4])}
                    className="key min-h-[clamp(60px,9.5vh,78px)] px-3 py-2 text-sm sm:text-base leading-tight text-center"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : round.modifier === 'SCALE_1_5' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between engrave engrave-light px-1">
                  <span>1 · {round.question.scaleMinLabel ?? 'Pouco'}</span>
                  <span>5 · {round.question.scaleMaxLabel ?? 'Muito'}</span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={readLocked}
                      onClick={() => handleChoose(String(n))}
                      style={keyStyle('#2A9D96')}
                      className="key min-h-[clamp(62px,9.8vh,80px)] t-mono text-2xl"
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ) : round.modifier === 'CROWD_COUPLE' ? (
              <div className="max-h-[32vh] overflow-y-auto grid grid-cols-2 gap-2.5 pr-0.5 pb-1.5 pt-0.5">
                {completeCouples.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={readLocked}
                    onClick={() => handleChoose(c.id)}
                    style={keyStyle('#FFB23F')}
                    className="key key-sm min-h-[54px] px-2.5 py-2 text-xs sm:text-sm t-wide uppercase leading-tight text-center"
                  >
                    <span className="truncate">{c.name}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                <button
                  type="button"
                  disabled={readLocked}
                  onClick={() => handleChoose(playerId)}
                  style={keyStyle('#E5472B')}
                  className="key w-full !justify-between min-h-[clamp(62px,10.2vh,84px)] px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-11 h-11 rounded-full grid place-items-center text-2xl bg-[#F8F1DF]"
                      style={{ boxShadow: '0 0 0 1.5px #0b0805' }}
                    >
                      {me?.avatar ?? '😎'}
                    </span>
                    <div className="text-left">
                      <div className="t-wide uppercase text-[clamp(1.2rem,3vh,1.5rem)] leading-none">
                        Eu
                      </div>
                      <div className="text-xs font-bold opacity-90 mt-0.5">{me?.name}</div>
                    </div>
                  </div>
                  <span className="t-mono text-[10px] px-2 py-1 rounded bg-[#14100C]/80 text-[#F8F1DF]">
                    CH A
                  </span>
                </button>

                <button
                  type="button"
                  disabled={readLocked}
                  onClick={() => handleChoose(partnerId!)}
                  style={keyStyle('#2A9D96')}
                  className="key w-full !justify-between min-h-[clamp(62px,10.2vh,84px)] px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-11 h-11 rounded-full grid place-items-center text-2xl bg-[#F8F1DF]"
                      style={{ boxShadow: '0 0 0 1.5px #0b0805' }}
                    >
                      {partner?.avatar ?? '😍'}
                    </span>
                    <div className="text-left">
                      <div className="t-wide uppercase text-[clamp(1.1rem,2.8vh,1.4rem)] leading-none">
                        {partnerDisplayName}
                      </div>
                      <div className="text-xs font-bold opacity-90 mt-0.5">Meu par</div>
                    </div>
                  </div>
                  <span className="t-mono text-[10px] px-2 py-1 rounded bg-[#14100C]/80 text-[#F8F1DF]">
                    CH B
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
