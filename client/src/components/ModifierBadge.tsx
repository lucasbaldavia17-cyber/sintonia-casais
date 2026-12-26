import { MODIFIER_META, RoundModifierType } from '@shared/types';
import { inkOn } from '../lib/theme';

interface Props {
  modifier: RoundModifierType;
  size?: 'sm' | 'lg';
}

export function ModifierBadge({ modifier, size = 'sm' }: Props) {
  const meta = MODIFIER_META[modifier];
  const ink = inkOn(meta.color);
  const grad = `linear-gradient(180deg, color-mix(in oklab, ${meta.color}, #fff 24%), ${meta.color})`;

  if (size === 'lg') {
    return (
      <div
        className="inline-flex items-center gap-2.5 pl-2 pr-5 py-2 rounded-full t-wide uppercase text-[15px] sm:text-lg leading-none"
        style={{
          background: grad,
          color: ink,
          boxShadow: `inset 0 1.5px 0 rgba(255,255,255,.5), 0 0 0 1.5px var(--line), 0 4px 0 1.5px color-mix(in oklab, ${meta.color}, #000 58%)`,
        }}
      >
        <span
          className="w-9 h-9 rounded-full grid place-items-center text-xl"
          style={{ background: 'rgba(255,255,255,.38)' }}
        >
          {meta.emoji}
        </span>
        <span>{meta.label}</span>
      </div>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-1 rounded-md t-cond text-[12px] leading-none tracking-wider"
      style={{
        background: grad,
        color: ink,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,.45), 0 0 0 1.5px var(--line)`,
      }}
    >
      <span className="text-[12px] leading-none">{meta.emoji}</span>
      <span>{meta.shortLabel}</span>
    </span>
  );
}
