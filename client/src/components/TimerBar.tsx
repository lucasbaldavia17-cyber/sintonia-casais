import { useEffect, useState } from 'react';

interface Props {
  startsAt: number;
  endsAt: number;
  getServerNow: () => number;
  color?: string;
  onLastSeconds?: (sec: number) => void;
}

export function TimerBar({ startsAt, endsAt, getServerNow, color = '#E63946', onLastSeconds }: Props) {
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
    <div className="w-full space-y-1">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className={isUrgent ? 'text-[#E63946] font-extrabold animate-pulse' : 'text-[#5C524B]'}>
          {remainingMs > 0 ? 'Tempo restante' : 'Tempo esgotado!'}
        </span>
        <span
          className={`font-mono-num text-xs px-2 py-0.5 rounded-md border-2 border-[#181311] tabular-nums ${
            isUrgent ? 'bg-[#E63946] text-[#FFFDF7]' : 'bg-[#FFFDF7] text-[#181311]'
          }`}
        >
          {String(secondsLeft).padStart(2, '0')}s
        </span>
      </div>
      <div className="h-3 w-full rounded-full bg-[#E7DEC9] border-2 border-[#181311] overflow-hidden p-[1px]">
        <div
          className="h-full rounded-full transition-colors duration-200"
          style={{
            width: `${ratio * 100}%`,
            backgroundColor: isUrgent ? '#E63946' : color,
          }}
        />
      </div>
    </div>
  );
}
