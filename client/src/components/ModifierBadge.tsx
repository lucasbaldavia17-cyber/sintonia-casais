import { MODIFIER_META, RoundModifierType } from '@shared/types';

interface Props {
  modifier: RoundModifierType;
  size?: 'sm' | 'lg';
}

const LIGHT_BG_MODS = new Set<RoundModifierType>(['DOUBLE_POINTS', 'CROWD_COUPLE']);

export function ModifierBadge({ modifier, size = 'sm' }: Props) {
  const meta = MODIFIER_META[modifier];
  const isLight = LIGHT_BG_MODS.has(modifier);
  const textColor = isLight ? '#181311' : '#FFFDF7';

  if (size === 'lg') {
    return (
      <div
        className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl font-display font-extrabold text-xl tracking-tight border-[2.5px] border-[#181311]"
        style={{
          backgroundColor: meta.color,
          color: textColor,
          boxShadow: '4px 4px 0 #181311',
        }}
      >
        <span className="text-2xl">{meta.emoji}</span>
        <span>{meta.label}</span>
      </div>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wide border-2 border-[#181311]"
      style={{
        backgroundColor: meta.color,
        color: textColor,
        boxShadow: '2px 2px 0 #181311',
      }}
    >
      <span className="text-xs leading-none">{meta.emoji}</span>
      <span>{meta.shortLabel}</span>
    </span>
  );
}
