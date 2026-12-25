import { MODIFIER_META, RoundModifierType } from '@shared/types';

interface Props {
  modifier: RoundModifierType;
  size?: 'sm' | 'lg';
}

export function ModifierBadge({ modifier, size = 'sm' }: Props) {
  const meta = MODIFIER_META[modifier];

  if (size === 'lg') {
    return (
      <div
        className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full font-display font-extrabold text-xl tracking-tight border shadow-lg"
        style={{
          backgroundColor: `${meta.color}24`,
          borderColor: `${meta.color}80`,
          color: '#fff',
          boxShadow: `0 0 36px ${meta.color}40`,
        }}
      >
        <span className="text-2xl">{meta.emoji}</span>
        <span>{meta.label}</span>
      </div>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border"
      style={{
        backgroundColor: `${meta.color}22`,
        borderColor: `${meta.color}66`,
        color: '#fff',
      }}
    >
      <span>{meta.emoji}</span>
      <span>{meta.shortLabel}</span>
    </span>
  );
}
