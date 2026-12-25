import { AVATAR_OPTIONS } from '@shared/types';

interface Props {
  value: string;
  onChange: (avatar: string) => void;
}

export function AvatarPicker({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5">
      {AVATAR_OPTIONS.map((emoji) => {
        const selected = value === emoji;
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onChange(emoji)}
            className={`h-9 rounded-xl text-xl flex items-center justify-center transition-all cursor-pointer ${
              selected
                ? 'bg-pink-500/30 border-2 border-pink-400 scale-105 shadow-[0_0_16px_rgba(236,72,153,0.45)]'
                : 'bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95'
            }`}
          >
            {emoji}
          </button>
        );
      })}
    </div>
  );
}
