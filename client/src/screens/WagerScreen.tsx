import { motion } from 'framer-motion';
import { Shield, Flame, Check } from 'lucide-react';
import { CATEGORY_LABELS, PublicRoomState } from '@shared/types';
import { TimerBar } from '../components/TimerBar';
import { ModifierBadge } from '../components/ModifierBadge';
import { keyStyle } from '../lib/theme';

interface Props {
  room: PublicRoomState;
  playerId: string;
  getServerNow: () => number;
  onSetWager: (wager: boolean) => void;
}

export function WagerScreen({ room, playerId, getServerNow, onSetWager }: Props) {
  const round = room.currentRound;
  if (!round) return null;

  const me = room.players.find((p) => p.id === playerId);
  const myCoupleId = me?.coupleId ?? null;
  const myChoice = myCoupleId ? round.wagersByCoupleId[myCoupleId] : null;
  const cat = CATEGORY_LABELS[round.category];

  return (
    <div className="h-full flex flex-col justify-between px-4 py-3 safe-pb max-w-lg mx-auto overflow-hidden gap-3">
      <div className="shrink-0 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="t-mono text-xs text-[#CDBD9C] tracking-[0.14em]">
            FAIXA {String(round.roundNumber).padStart(2, '0')}/
            {String(room.totalRoundsPlanned).padStart(2, '0')}
          </span>
          <ModifierBadge modifier="ALL_IN" />
        </div>

        <TimerBar
          startsAt={round.phaseStartedAt}
          endsAt={round.phaseEndsAt}
          getServerNow={getServerNow}
          color="#2E9E5B"
        />
      </div>

      <motion.div
        initial={{ y: 14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-3 px-1"
      >
        <span className="tape px-3.5 py-1 rounded text-xs font-extrabold uppercase tracking-wide -rotate-1">
          {cat.emoji} Assunto: {cat.label}
        </span>
        <h2 className="t-serif italic text-[clamp(1.7rem,4.5vh,2.45rem)] leading-[1.08] text-[#F8F1DF]">
          Querem arriscar antes do sinal?
        </h2>
        <p className="text-[#CDBD9C] text-xs sm:text-sm font-medium">
          Qualquer um da dupla define a aposta desta rodada.
        </p>
      </motion.div>

      <div className="shrink-0 space-y-3 pb-1">
        {myCoupleId ? (
          <div className="grid grid-cols-1 gap-3">
            <button
              onClick={() => onSetWager(true)}
              data-pressed={myChoice === true}
              className="key w-full !justify-between px-4 py-[clamp(0.85rem,2.2vh,1.25rem)] text-left"
              style={keyStyle(myChoice === true ? '#2E9E5B' : '#F3EAD3')}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    background: myChoice === true ? 'rgba(255,255,255,.25)' : '#D5EBD9',
                    boxShadow: '0 0 0 1.5px #0b0805',
                  }}
                >
                  <Flame className="w-6 h-6" />
                </div>
                <div>
                  <div className="t-wide text-base sm:text-lg uppercase leading-tight">
                    Apostar Dobro!
                  </div>
                  <div className="t-mono text-[11px] opacity-80 mt-0.5">
                    Acerto: +2 pts · Erro: -1 pt
                  </div>
                </div>
              </div>
              {myChoice === true && <Check className="w-6 h-6 shrink-0" />}
            </button>

            <button
              onClick={() => onSetWager(false)}
              data-pressed={myChoice === false}
              className="key w-full !justify-between px-4 py-[clamp(0.85rem,2.2vh,1.25rem)] text-left"
              style={keyStyle(myChoice === false ? '#FFB23F' : '#E8DCC0')}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    background: myChoice === false ? 'rgba(255,255,255,.4)' : '#DCCFB2',
                    boxShadow: '0 0 0 1.5px #0b0805',
                  }}
                >
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <div className="t-wide text-base sm:text-lg uppercase leading-tight">
                    Ir Seguro
                  </div>
                  <div className="t-mono text-[11px] opacity-80 mt-0.5">
                    Acerto: +1 pt · Erro: 0 pt
                  </div>
                </div>
              </div>
              {myChoice === false && <Check className="w-6 h-6 shrink-0" />}
            </button>
          </div>
        ) : (
          <div className="lcd w-full py-3.5 text-center t-mono text-xs">
            AGUARDANDO AS DUPLAS APOSTAREM...
          </div>
        )}
      </div>
    </div>
  );
}
