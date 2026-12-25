import { useEffect, useState } from 'react';

interface Props {
  startsAt: number;
  endsAt: number;
  getServerNow: () => number;
  color?: string;
  onLastSeconds?: (sec: number) => void;
}

export function TimerBar({ startsAt, endsAt, getServerNow, color = '#EC4899', onLastSeconds }: Props) {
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

  useEffect(() => {
    if (isUrgent && secondsLeft !== lastTicked && secondsLeft > 0 && secondsLeft <= 3) {
      setLastTicked(secondsLeft);
      onLastSeconds?.(secondsLeft);
    }
  }, [isUrgent, secondsLeft, lastTicked, onLastSeconds]);

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className={isUrgent ? 'text-rose-400 animate-pulse' : 'text-slate-300'}>
          {remainingMs > 0 ? 'Tempo restante' : 'Tempo esgotado!'}
        </span>
        <span
          className={`font-display text-base tabular-nums ${
            isUrgent ? 'text-rose-400' : 'text-white'
          }`}
        >
          {secondsLeft}s
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full transition-colors duration-200"
          style={{
            width: `${ratio * 100}%`,
            backgroundColor: isUrgent ? '#EF4444' : color,
            boxShadow: isUrgent ? '0 0 14px rgba(239,68,68,0.8)' : `0 0 12px ${color}80`,
          }}
        />
      </div>
    </div>
  );
}
