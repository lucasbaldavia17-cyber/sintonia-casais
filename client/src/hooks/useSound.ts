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

  /** Varredura de frequência (girar o dial do rádio). */
  const playSweep = useCallback(
    (from: number, to: number, duration: number, gainVal = 0.06, delay = 0) => {
      const ctx = ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(to, now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },
    [ensureContext]
  );

  /** Chiado de estática. */
  const playNoise = useCallback(
    (duration: number, gainVal = 0.08, center = 2200, delay = 0) => {
      const ctx = ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const size = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < size; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / size);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = center;
      filter.Q.value = 0.7;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    },
    [ensureContext]
  );

  const playTick = useCallback(() => {
    playTone(740, 0.06, 'triangle', 0.07);
  }, [playTone]);

  const playLockIn = useCallback(() => {
    playTone(330, 0.07, 'square', 0.05);
    playTone(660, 0.1, 'sine', 0.1, 0.05);
  }, [playTone]);

  const playIntro = useCallback(() => {
    playNoise(0.28, 0.05, 3000);
    playSweep(180, 900, 0.42, 0.06);
    playTone(659.25, 0.22, 'triangle', 0.1, 0.4);
  }, [playNoise, playSweep, playTone]);

  const playMatch = useCallback(() => {
    playSweep(500, 1300, 0.12, 0.05);
    playTone(783.99, 0.14, 'triangle', 0.13, 0.1);
    playTone(1174.66, 0.32, 'triangle', 0.14, 0.2);
  }, [playSweep, playTone]);

  const playMiss = useCallback(() => {
    playNoise(0.38, 0.09, 1800);
    playTone(150, 0.3, 'sawtooth', 0.06, 0.05);
  }, [playNoise, playTone]);

  const playFanfare = useCallback(() => {
    playTone(523.25, 0.14, 'triangle', 0.14, 0);
    playTone(659.25, 0.14, 'triangle', 0.14, 0.1);
    playTone(783.99, 0.14, 'triangle', 0.14, 0.2);
    playTone(1046.5, 0.5, 'triangle', 0.18, 0.32);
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
