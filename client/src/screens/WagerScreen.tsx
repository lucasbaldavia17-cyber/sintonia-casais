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
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Rodada {round.roundNumber}/{room.totalRoundsPlanned}
          </span>
          <ModifierBadge modifier="ALL_IN" />
        </div>

        <TimerBar
          startsAt={round.phaseStartedAt}
          endsAt={round.phaseEndsAt}
          getServerNow={getServerNow}
          color="#10B981"
        />
      </div>

      <motion.div
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-2.5"
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm font-bold">
          <span>{cat.emoji}</span>
          <span>Categoria: {cat.label}</span>
        </div>
        <h2 className="font-display text-[clamp(1.3rem,3.6vh,2rem)] font-black leading-tight">
          Querem arriscar antes de ver a pergunta?
        </h2>
        <p className="text-slate-300 text-xs sm:text-sm">
          Qualquer um do casal pode definir a escolha!
        </p>
      </motion.div>

      <div className="shrink-0 space-y-2.5">
        {myCoupleId ? (
          <div className="grid grid-cols-1 gap-2.5">
            <button
              onClick={() => onSetWager(true)}
              className={`relative p-[clamp(0.85rem,2.2vh,1.25rem)] rounded-3xl border-2 text-left transition active:scale-[0.98] cursor-pointer ${
                myChoice === true
                  ? 'bg-emerald-500/25 border-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.4)]'
                  : 'bg-white/5 border-white/15 hover:bg-white/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/25 flex items-center justify-center shrink-0">
                    <Flame className="w-6 h-6 text-emerald-300" />
                  </div>
                  <div>
                    <div className="font-display text-lg sm:text-xl font-black">Apostar Dobro!</div>
                    <div className="text-xs text-slate-300 font-semibold">
                      Acerto: <span className="text-emerald-300">+2 pts</span> • Erro:{' '}
                      <span className="text-rose-300">-1 pt</span>
                    </div>
                  </div>
                </div>
                {myChoice === true && <Check className="w-6 h-6 text-emerald-300" />}
              </div>
            </button>

            <button
              onClick={() => onSetWager(false)}
              className={`relative p-[clamp(0.85rem,2.2vh,1.25rem)] rounded-3xl border-2 text-left transition active:scale-[0.98] cursor-pointer ${
                myChoice === false
                  ? 'bg-slate-500/25 border-slate-300'
                  : 'bg-white/5 border-white/15 hover:bg-white/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
                    <Shield className="w-6 h-6 text-slate-200" />
                  </div>
                  <div>
                    <div className="font-display text-lg sm:text-xl font-black">Ir Seguro</div>
                    <div className="text-xs text-slate-300 font-semibold">
                      Acerto: +1 pt • Erro: 0 pt
                    </div>
                  </div>
                </div>
                {myChoice === false && <Check className="w-6 h-6 text-white" />}
              </div>
            </button>
          </div>
        ) : (
          <div className="glass-card rounded-2xl p-4 text-center text-sm text-slate-300">
            Você está assistindo a rodada como espectador.
          </div>
        )}
      </div>
    </div>
  );
}
