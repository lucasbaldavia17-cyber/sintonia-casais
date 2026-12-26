import { useEffect, useState } from 'react';

interface Props {
  startsAt: number;
  endsAt: number;
  getServerNow: () => number;
  color?: string;
  onLastSeconds?: (sec: number) => void;
}

/** Cronômetro em forma de escala de dial: a agulha corre para a esquerda até o sinal acabar. */
export function TimerBar({
  startsAt,
  endsAt,
  getServerNow,
  color = '#FFB23F',
  onLastSeconds,
}: Props) {
  const [now, setNow] = useState(() => getServerNow());
  const [lastTicked, setLastTicked] = useState<number | null>(null);

  useEffect(() => {
    let rafId = 0;
    const loop = () => {
      setNow(getServerNow());
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [getServerNow, startsAt, endsAt]);

  const total = Math.max(1, endsAt - startsAt);
  const remainingMs = Math.max(0, endsAt - now);
  const ratio = Math.max(0, Math.min(1, remainingMs / total));
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const isUrgent = remainingMs > 0 && remainingMs <= 3500;
  const fill = isUrgent ? '#E5472B' : color;

  useEffect(() => {
    if (isUrgent && secondsLeft !== lastTicked && secondsLeft > 0 && secondsLeft <= 3) {
      setLastTicked(secondsLeft);
      onLastSeconds?.(secondsLeft);
    }
  }, [isUrgent, secondsLeft, lastTicked, onLastSeconds]);

  return (
    <div className="flex items-center gap-2.5 w-full">
      <div
        className={`lcd lcd-flat shrink-0 px-2.5 py-1.5 t-mono text-[17px] leading-none tabular-nums ${
          isUrgent ? 'blink-fast' : ''
        }`}
        style={isUrgent ? { color: '#FF8466', textShadow: '0 0 10px rgba(229,71,43,.8)' } : undefined}
      >
        {String(secondsLeft).padStart(2, '0')}
        <span className="text-[10px] opacity-70 ml-0.5">s</span>
      </div>

      <div className="lcd lcd-flat relative flex-1 h-8" style={{ borderRadius: 10 }}>
        <div
          className="absolute inset-y-0 left-0"
          style={{
            width: `${ratio * 100}%`,
            background: `linear-gradient(90deg, transparent 0%, ${fill}38 100%)`,
          }}
        />
        <div
          className="absolute inset-x-2 bottom-1.5 h-3 dial-scale"
          style={{ color: 'rgba(237,226,203,.42)' }}
        />
        <div
          className="absolute top-0 bottom-0 w-[2.5px] rounded-full"
          style={{
            left: `calc(${ratio * 100}% - 1px)`,
            background: fill,
            boxShadow: `0 0 10px ${fill}, 0 0 2px #fff`,
          }}
        />
      </div>
    </div>
  );
}
