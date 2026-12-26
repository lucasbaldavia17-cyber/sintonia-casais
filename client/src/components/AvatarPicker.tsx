import { AVATAR_OPTIONS } from '@shared/types';
import { keyStyle } from '../lib/theme';

interface Props {
  value: string;
  onChange: (avatar: string) => void;
}

export function AvatarPicker({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-6 sm:grid-cols-9 gap-x-1.5 gap-y-2">
      {AVATAR_OPTIONS.map((emoji) => {
        const selected = value === emoji;
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onChange(emoji)}
            data-pressed={selected}
            className="key key-sm h-9 text-xl"
            style={keyStyle(selected ? '#FFB23F' : '#F3EAD3')}
          >
            {emoji}
          </button>
        );
      })}
    </div>
  );
}
