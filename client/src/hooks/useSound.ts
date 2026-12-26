import { useCallback, useEffect, useRef, useState } from 'react';

const MUTE_KEY = 'sintonia_casais_muted';

export function useSound() {
  const ctxRef = useRef<AudioContext | null>(null);
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      // ignore
    }
  }, [muted]);

  const ensureContext = useCallback(() => {
    if (muted) return null;
    if (!ctxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, [muted]);

  const playTone = useCallback(
    (
      freq: number,
      duration: number,
      type: OscillatorType = 'sine',
      gainVal = 0.12,
      delay = 0
    ) => {
      const ctx = ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },
    [ensureContext]
  );

  const playTick = useCallback(() => {
    playTone(740, 0.06, 'triangle', 0.07);
  }, [playTone]);

  const playLockIn = useCallback(() => {
    playTone(440, 0.09, 'sine', 0.1);
    playTone(660, 0.12, 'sine', 0.1, 0.06);
  }, [playTone]);

  const playIntro = useCallback(() => {
    playTone(330, 0.14, 'triangle', 0.1, 0);
    playTone(440, 0.14, 'triangle', 0.1, 0.08);
    playTone(554.37, 0.24, 'triangle', 0.12, 0.16);
  }, [playTone]);

  const playMatch = useCallback(() => {
    playTone(523.25, 0.15, 'triangle', 0.14, 0);
    playTone(659.25, 0.15, 'triangle', 0.14, 0.08);
    playTone(783.99, 0.28, 'triangle', 0.16, 0.16);
  }, [playTone]);

  const playMiss = useCallback(() => {
    playTone(260, 0.18, 'sawtooth', 0.08, 0);
    playTone(195, 0.28, 'sawtooth', 0.09, 0.12);
  }, [playTone]);

  const playFanfare = useCallback(() => {
    playTone(523.25, 0.14, 'triangle', 0.14, 0);
    playTone(659.25, 0.14, 'triangle', 0.14, 0.1);
    playTone(783.99, 0.14, 'triangle', 0.14, 0.2);
    playTone(1046.5, 0.45, 'triangle', 0.18, 0.32);
  }, [playTone]);

  const toggleMute = useCallback(() => {
    setMuted((m) => !m);
  }, []);

  return {
    muted,
    toggleMute,
    playTick,
    playLockIn,
    playIntro,
    playMatch,
    playMiss,
    playFanfare,
  };
}

export function triggerHaptic(pattern: number | number[] = 30): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore
  }
}
