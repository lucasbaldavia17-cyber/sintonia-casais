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
    <div className="h-full flex flex-col px-4 py-3 safe-pt safe-pb max-w-lg mx-auto overflow-hidden gap-3">
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="shrink-0 text-center"
      >
        <div className="w-12 h-12 rounded-2xl bg-[#F4A21D] border-[2.5px] border-[#181311] shadow-[3px_3px_0_#181311] flex items-center justify-center mx-auto mb-1.5 -rotate-3">
          <Trophy className="w-6 h-6 text-[#181311]" />
        </div>
        <p className="font-mono-num text-[11px] font-bold uppercase tracking-[0.2em] text-[#E63946]">
          Fim de Partida
        </p>
        <h1 className="font-editorial text-[clamp(1.5rem,3.8vh,2.2rem)] leading-tight font-black text-[#181311]">
          {winner ? winner.coupleName : 'Parabéns!'}
        </h1>
        {winner && (
          <p className="text-xs sm:text-sm font-bold text-[#5C524B]">
            Campeões com <span className="font-mono-num text-[#181311]">{winner.score} pts</span>
          </p>
        )}
      </motion.div>

      <div className="flex-1 min-h-0 flex flex-col justify-center gap-3 overflow-y-auto pr-0.5">
        {/* Pódio de tinta sólida */}
        <div className="grid grid-cols-3 gap-2 items-end shrink-0 px-0.5">
          {[podium[1], podium[0], podium[2]].map((entry, visualIdx) => {
            if (!entry) return <div key={`empty-${visualIdx}`} />;
            const isFirst = visualIdx === 1;
            const isSecond = visualIdx === 0;
            const heightClass = isFirst
              ? 'h-[clamp(6.4rem,16vh,9.2rem)]'
              : isSecond
                ? 'h-[clamp(5.1rem,12.5vh,7.3rem)]'
                : 'h-[clamp(4.3rem,10.5vh,6.3rem)]';
            const bgColor = isFirst ? '#F4A21D' : isSecond ? '#D6CFC2' : '#E07A5F';
            const posLabel = isFirst ? '1º' : isSecond ? '2º' : '3º';

            return (
              <motion.div
                key={entry.coupleId}
                initial={{ y: 24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: isFirst ? 0.12 : 0.04 }}
                className={`${heightClass} rounded-t-2xl p-2 flex flex-col items-center justify-between text-center border-[2.5px] border-b-0 border-[#181311]`}
                style={{
                  backgroundColor: bgColor,
                  boxShadow: '3px -3px 0 #181311',
                }}
              >
                <span className="px-2 py-0.5 rounded bg-[#181311] text-[#FFFDF7] font-mono-num text-xs font-bold">
                  {posLabel}
                </span>
                <div className="w-full min-w-0">
                  <div className="font-editorial font-black text-[11px] sm:text-xs truncate text-[#181311]">
                    {entry.coupleName}
                  </div>
                  <div className="font-mono-num font-bold text-sm sm:text-base text-[#181311] leading-tight">
                    {entry.score}p
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Linha de base do pódio */}
        <div className="h-[3px] bg-[#181311] -mt-3 rounded-full shrink-0" />

        {/* Prêmios */}
        {room.awards.length > 0 && (
          <section className="space-y-1.5 shrink-0">
            <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-[#5C524B]">
              <Award className="w-3.5 h-3.5 text-[#E63946]" />
              Selos da Noite
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {room.awards.map((award) => (
                <div
                  key={award.id}
                  className="card-surface-sm rounded-2xl p-2.5 flex flex-col gap-0.5 min-w-0"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-lg shrink-0">{award.emoji}</span>
                    <div className="text-[10px] font-extrabold uppercase text-[#E63946] truncate">
                      {award.title}
                    </div>
                  </div>
                  <div className="font-editorial font-black text-xs text-[#181311] truncate">
                    {award.coupleName}
                  </div>
                  <div className="text-[10px] font-bold text-[#5C524B] truncate">
                    {award.statLabel}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {room.leaderboard.length > 3 && (
          <div className="card-surface-sm rounded-2xl p-2.5 space-y-1 shrink-0">
            {room.leaderboard.slice(3).map((e) => (
              <div key={e.coupleId} className="flex items-center justify-between text-xs px-1.5 py-0.5">
                <span className="text-[#5C524B] font-bold truncate">
                  <strong className="font-mono-num text-[#181311]">{e.rank}º</strong> {e.coupleName}
                </span>
                <span className="font-mono-num font-bold text-[#181311] shrink-0">
                  {e.score} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="shrink-0">
        {isHost ? (
          <button
            onClick={onRestart}
            className="btn-tactile-lg w-full py-3.5 rounded-2xl font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 bg-[#E63946] text-[#FFFDF7] cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            Jogar Outra Rodada
          </button>
        ) : (
          <div className="card-surface-sm w-full py-3 rounded-2xl text-center text-sm font-bold text-[#5C524B]">
            Aguardando o Host iniciar nova partida...
          </div>
        )}
      </div>
    </div>
  );
}
