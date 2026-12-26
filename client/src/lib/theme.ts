import type { CSSProperties } from 'react';

export const PALETTE = {
  espresso: '#14100C',
  cream: '#EDE2CB',
  creamHi: '#F8F1DF',
  ink: '#1A130D',
  amber: '#FFB23F',
  needle: '#E5472B',
  teal: '#2A9D96',
  lock: '#47D39B',
  gold: '#E7B04A',
  silver: '#C9CDD2',
  bronze: '#C2763F',
} as const;

/** Retorna tinta escura ou clara conforme a luminância do fundo. */
export function inkOn(hex: string): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? '#1A130D' : '#FFF8E8';
}

/** Define as variáveis CSS de uma tecla (.key / .chip). */
export function keyStyle(color: string, text?: string): CSSProperties {
  return { '--k': color, '--kt': text ?? inkOn(color) } as CSSProperties;
}
