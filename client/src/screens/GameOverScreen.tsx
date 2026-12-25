import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Trophy, Award } from 'lucide-react';
import { PublicRoomState } from '@shared/types';

interface Props {
  room: PublicRoomState;
  playerId: string;
  onRestart: () => void;
  onFanfareSound: () => void;
}

export function GameOverScreen({ room, playerId, onRestart, onFanfareSound }: Props) {
  const me = room.players.find((p) => p.id === playerId);
  const isHost = Boolean(me?.isHost);
  const podium = room.leaderboard.slice(0, 3);
  const winner = podium[0];

  useEffect(() => {
    onFanfareSound();
  }, [onFanfareSound]);

  return (
    <div
      className="h-full flex flex-col px-4 py-3 safe-pt safe-pb max-w-lg mx-auto overflow-hidden gap-3"
      style={{
        background:
          'radial-gradient(circle at 50% 25%, rgba(245,158,11,0.28) 0%, transparent 60%)',
      }}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="shrink-0 text-center"
      >
        <Trophy className="w-10 h-10 text-amber-400 mx-auto mb-1 drop-shadow-[0_0_24px_rgba(245,158,11,0.7)]" />
        <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-amber-300">
          Fim de Jogo!
        </p>
        <h1 className="font-display text-[clamp(1.4rem,3.6vh,2.1rem)] leading-tight font-black text-white">
          {winner ? winner.coupleName : 'Parabéns!'}
        </h1>
        {winner && (
          <p className="text-xs sm:text-sm text-slate-300">
            Campeões com <strong className="text-amber-300">{winner.score} pts</strong>!
          </p>
        )}
      </motion.div>

      <div className="flex-1 min-h-0 flex flex-col justify-center gap-3 overflow-y-auto pr-0.5">
        {/* Pódio */}
        <div className="grid grid-cols-3 gap-2 items-end shrink-0">
          {[podium[1], podium[0], podium[2]].map((entry, visualIdx) => {
            if (!entry) return <div key={`empty-${visualIdx}`} />;
            const isFirst = visualIdx === 1;
            const isSecond = visualIdx === 0;
            const heightClass = isFirst
              ? 'h-[clamp(6.25rem,16vh,9rem)]'
              : isSecond
                ? 'h-[clamp(5rem,12.5vh,7.25rem)]'
                : 'h-[clamp(4.25rem,10.5vh,6.25rem)]';
            const badge = isFirst ? '🥇' : isSecond ? '🥈' : '🥉';

            return (
              <motion.div
                key={entry.coupleId}
                initial={{ y: 24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: isFirst ? 0.12 : 0.04 }}
                className={`${heightClass} rounded-t-3xl p-2 flex flex-col items-center justify-between text-center border-t-2 border-x ${
                  isFirst
                    ? 'bg-gradient-to-b from-amber-500/30 to-amber-500/5 border-amber-300'
                    : 'bg-gradient-to-b from-white/15 to-white/5 border-white/25'
                }`}
              >
                <span className="text-2xl">{badge}</span>
                <div className="w-full min-w-0">
                  <div className="font-display font-extrabold text-[11px] sm:text-xs truncate text-white">
                    {entry.coupleName}
                  </div>
                  <div className="font-display font-black text-sm sm:text-base text-amber-300 leading-tight">
                    {entry.score} pts
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Prêmios divertidos em grade de 2 colunas */}
        {room.awards.length > 0 && (
          <section className="space-y-1.5 shrink-0">
            <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-slate-300">
              <Award className="w-3.5 h-3.5 text-pink-400" />
              Destaques da Partida
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {room.awards.map((award) => (
                <div
                  key={award.id}
                  className="glass-card rounded-2xl p-2.5 flex flex-col gap-0.5 min-w-0"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-lg shrink-0">{award.emoji}</span>
                    <div className="text-[10px] font-bold text-pink-200 truncate">
                      {award.title}
                    </div>
                  </div>
                  <div className="font-display font-extrabold text-xs text-white truncate">
                    {award.coupleName}
                  </div>
                  <div className="text-[10px] font-semibold text-slate-300 truncate">
                    {award.statLabel}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Demais colocações */}
        {room.leaderboard.length > 3 && (
          <div className="glass-card rounded-2xl p-2.5 space-y-1 shrink-0">
            {room.leaderboard.slice(3).map((e) => (
              <div key={e.coupleId} className="flex items-center justify-between text-xs px-1.5 py-0.5">
                <span className="text-slate-300 truncate">
                  <strong>{e.rank}º</strong> {e.coupleName}
                </span>
                <span className="font-bold text-white shrink-0">{e.score} pts</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="shrink-0">
        {isHost ? (
          <button
            onClick={onRestart}
            className="w-full py-3.5 rounded-2xl font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-500 text-white shadow-[0_10px_30px_rgba(236,72,153,0.4)] active:scale-[0.98] transition cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            Jogar Novamente
          </button>
        ) : (
          <div className="w-full py-3 rounded-2xl bg-white/10 text-center text-sm font-bold text-slate-200">
            Aguardando o Host iniciar outra partida...
          </div>
        )}
      </div>
    </div>
  );
}
