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
            className={`h-9 rounded-lg text-xl flex items-center justify-center border-2 border-[#181311] transition cursor-pointer ${
              selected
                ? 'bg-[#F4A21D] -translate-y-0.5 shadow-[2px_3px_0_#181311]'
                : 'bg-[#F5EFE4] hover:bg-[#EBE2D2] active:translate-y-0.5'
            }`}
          >
            {emoji}
          </button>
        );
      })}
    </div>
  );
}
