import { motion } from 'framer-motion';
import { Shield, Flame, Check } from 'lucide-react';
import { CATEGORY_LABELS, PublicRoomState } from '@shared/types';
import { TimerBar } from '../components/TimerBar';
import { ModifierBadge } from '../components/ModifierBadge';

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
          <span className="font-mono-num text-xs font-bold uppercase tracking-wider text-[#5C524B]">
            Carta {String(round.roundNumber).padStart(2, '0')}/{String(room.totalRoundsPlanned).padStart(2, '0')}
          </span>
          <ModifierBadge modifier="ALL_IN" />
        </div>

        <TimerBar
          startsAt={round.phaseStartedAt}
          endsAt={round.phaseEndsAt}
          getServerNow={getServerNow}
          color="#15803D"
        />
      </div>

      <motion.div
        initial={{ y: 14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-2.5"
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#F4A21D] border-2 border-[#181311] shadow-[2px_2px_0_#181311] text-xs font-extrabold text-[#181311]">
          <span>{cat.emoji}</span>
          <span>Tema: {cat.label}</span>
        </div>
        <h2 className="font-editorial text-[clamp(1.4rem,3.8vh,2.1rem)] font-black leading-tight text-[#181311]">
          Querem arriscar antes de virar a carta?
        </h2>
        <p className="text-[#5C524B] text-xs sm:text-sm font-medium">
          Qualquer um do casal define a aposta da rodada.
        </p>
      </motion.div>

      <div className="shrink-0 space-y-2.5">
        {myCoupleId ? (
          <div className="grid grid-cols-1 gap-2.5">
            <button
              onClick={() => onSetWager(true)}
              className={`btn-tactile-lg relative p-[clamp(0.85rem,2.2vh,1.25rem)] rounded-2xl text-left cursor-pointer ${
                myChoice === true
                  ? 'bg-[#15803D] text-[#FFFDF7]'
                  : 'bg-[#FFFDF7] text-[#181311] hover:bg-[#DCFCE7]'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl border-2 border-[#181311] flex items-center justify-center shrink-0 ${
                      myChoice === true ? 'bg-[#F4A21D] text-[#181311]' : 'bg-[#DCFCE7] text-[#15803D]'
                    }`}
                  >
                    <Flame className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="font-editorial text-lg sm:text-xl font-black">Apostar Dobro!</div>
                    <div className={`text-xs font-bold ${myChoice === true ? 'text-[#DCFCE7]' : 'text-[#5C524B]'}`}>
                      Acerto: +2 pts • Erro: -1 pt
                    </div>
                  </div>
                </div>
                {myChoice === true && <Check className="w-6 h-6" />}
              </div>
            </button>

            <button
              onClick={() => onSetWager(false)}
              className={`btn-tactile-lg relative p-[clamp(0.85rem,2.2vh,1.25rem)] rounded-2xl text-left cursor-pointer ${
                myChoice === false
                  ? 'bg-[#181311] text-[#FFFDF7]'
                  : 'bg-[#FFFDF7] text-[#181311] hover:bg-[#EBE2D2]'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl border-2 border-[#181311] flex items-center justify-center shrink-0 ${
                      myChoice === false ? 'bg-[#F5EFE4] text-[#181311]' : 'bg-[#EBE2D2] text-[#181311]'
                    }`}
                  >
                    <Shield className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="font-editorial text-lg sm:text-xl font-black">Ir Seguro</div>
                    <div className={`text-xs font-bold ${myChoice === false ? 'text-[#E7DEC9]' : 'text-[#5C524B]'}`}>
                      Acerto: +1 pt • Erro: 0 pt
                    </div>
                  </div>
                </div>
                {myChoice === false && <Check className="w-6 h-6" />}
              </div>
            </button>
          </div>
        ) : (
          <div className="card-surface-sm rounded-2xl p-4 text-center text-sm font-bold text-[#5C524B]">
            Você está assistindo como espectador.
          </div>
        )}
      </div>
    </div>
  );
}
