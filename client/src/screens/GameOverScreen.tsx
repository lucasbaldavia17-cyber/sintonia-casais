import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Award } from 'lucide-react';
import { PublicRoomState } from '@shared/types';
import { keyStyle } from '../lib/theme';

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
      {/* Vinil girando + vencedor */}
      <motion.div
        initial={{ scale: 0.88, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="shrink-0 text-center"
      >
        <div className="vinyl spin-slow w-[clamp(3.75rem,10vh,5rem)] h-[clamp(3.75rem,10vh,5rem)] mx-auto mb-2 grid place-items-center">
          <div
            className="w-[40%] h-[40%] rounded-full grid place-items-center"
            style={{
              background: '#E7B04A',
              boxShadow: 'inset 0 0 0 2px #1A130D',
            }}
          >
            <div className="w-2 h-2 rounded-full bg-[#14100C]" />
          </div>
        </div>
        <p className="engrave engrave-light !text-[#FFB23F]">Fim da transmissão</p>
        <h1 className="t-wide text-[clamp(1.45rem,3.9vh,2.2rem)] uppercase leading-tight text-[#F8F1DF] mt-0.5">
          {winner ? winner.coupleName : 'Parabéns!'}
        </h1>
        {winner && (
          <p className="t-serif italic text-sm sm:text-base text-[#CDBD9C]">
            No topo do dial com{' '}
            <span className="t-mono not-italic text-[#FFB23F] font-bold">
              {winner.score} pts
            </span>
          </p>
        )}
      </motion.div>

      <div className="flex-1 min-h-0 flex flex-col justify-center gap-3 overflow-y-auto pr-0.5">
        {/* Pódio metálico */}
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
            const bgColor = isFirst ? '#E7B04A' : isSecond ? '#C9CDD2' : '#C2763F';
            const posLabel = isFirst ? '1º' : isSecond ? '2º' : '3º';

            return (
              <motion.div
                key={entry.coupleId}
                initial={{ y: 24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: isFirst ? 0.12 : 0.04 }}
                className={`${heightClass} rounded-t-2xl p-2 flex flex-col items-center justify-between text-center`}
                style={{
                  background: `linear-gradient(180deg, color-mix(in oklab, ${bgColor}, #fff 24%), ${bgColor})`,
                  boxShadow:
                    'inset 0 2px 0 rgba(255,255,255,.5), 0 0 0 1.5px #0b0805',
                }}
              >
                <span className="px-2 py-0.5 rounded bg-[#1A130D] text-[#F8F1DF] t-mono text-xs font-bold">
                  {posLabel}
                </span>
                <div className="w-full min-w-0">
                  <div className="t-wide uppercase text-[10.5px] sm:text-xs truncate text-[#1A130D]">
                    {entry.coupleName}
                  </div>
                  <div className="t-mono font-bold text-sm sm:text-base text-[#1A130D] leading-tight">
                    {entry.score}p
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Base de madeira */}
        <div
          className="h-2 -mt-3 rounded-full shrink-0"
          style={{
            background: 'linear-gradient(180deg,#3B2C1E,#211811)',
            boxShadow: '0 0 0 1px #0b0805',
          }}
        />

        {/* Selos da Noite */}
        {room.awards.length > 0 && (
          <section className="space-y-1.5 shrink-0">
            <h3 className="engrave engrave-light flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#FFB23F]" />
              Selos da noite
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {room.awards.map((award) => (
                <div
                  key={award.id}
                  className="faceplate !rounded-2xl p-2.5 flex flex-col gap-0.5 min-w-0"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-lg shrink-0">{award.emoji}</span>
                    <div className="text-[9.5px] t-wide uppercase text-[#C93A20] truncate">
                      {award.title}
                    </div>
                  </div>
                  <div className="t-serif text-sm text-[#1A130D] leading-tight truncate">
                    {award.coupleName}
                  </div>
                  <div className="t-mono text-[10px] text-[#5B4B3A] truncate">
                    {award.statLabel}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {room.leaderboard.length > 3 && (
          <div className="faceplate !rounded-2xl p-2.5 space-y-1 shrink-0">
            {room.leaderboard.slice(3).map((e) => (
              <div
                key={e.coupleId}
                className="flex items-center justify-between text-xs px-1.5 py-0.5"
              >
                <span className="text-[#5B4B3A] font-bold truncate">
                  <strong className="t-mono text-[#1A130D]">{e.rank}º</strong> {e.coupleName}
                </span>
                <span className="t-mono font-bold text-[#1A130D] shrink-0">
                  {e.score} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="shrink-0 pb-1">
        {isHost ? (
          <button
            onClick={onRestart}
            className="key w-full py-3.5 text-sm sm:text-base uppercase t-wide"
            style={keyStyle('#E5472B')}
          >
            <RotateCcw className="w-5 h-5" />
            Nova transmissão
          </button>
        ) : (
          <div className="lcd w-full py-3 text-center t-mono text-xs">
            AGUARDANDO O HOST ABRIR NOVA TRANSMISSÃO...
          </div>
        )}
      </div>
    </div>
  );
}
