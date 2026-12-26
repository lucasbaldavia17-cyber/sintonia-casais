import {
  ALL_SPECIAL_MODIFIERS,
  CATEGORY_LABELS,
  CONFIG_PRESETS,
  MODIFIER_META,
  NON_SPICY_CATEGORIES,
  QuestionCategory,
  RoomConfig,
  RoundModifierType,
} from '@shared/types';

interface Props {
  config: RoomConfig;
  disabled?: boolean;
  onChange: (patch: Partial<RoomConfig>) => void;
}

const LIGHT_MODS = new Set<RoundModifierType>(['DOUBLE_POINTS', 'CROWD_COUPLE']);

export function RoomConfigPanel({ config, disabled = false, onChange }: Props) {
  const toggleModifier = (mod: RoundModifierType) => {
    if (disabled) return;
    if (mod === 'SPICY') {
      const nextSpicy = !config.enableSpicy;
      const nextMods = nextSpicy
        ? Array.from(new Set([...config.enabledModifiers, 'SPICY' as RoundModifierType]))
        : config.enabledModifiers.filter((m) => m !== 'SPICY');
      onChange({ enableSpicy: nextSpicy, enabledModifiers: nextMods });
      return;
    }
    const has = config.enabledModifiers.includes(mod);
    const next = has
      ? config.enabledModifiers.filter((m) => m !== mod)
      : [...config.enabledModifiers, mod];
    onChange({ enabledModifiers: next });
  };

  const toggleCategory = (cat: QuestionCategory) => {
    if (disabled) return;
    const has = config.enabledCategories.includes(cat);
    if (has && config.enabledCategories.length <= 1) return;
    const next = has
      ? config.enabledCategories.filter((c) => c !== cat)
      : [...config.enabledCategories, cat];
    onChange({ enabledCategories: next });
  };

  const activeSpecialsCount = config.enabledModifiers.filter(
    (m) => m !== 'NORMAL' && (m !== 'SPICY' || config.enableSpicy)
  ).length;

  return (
    <div className="space-y-3 text-[#181311]">
      {/* Presets */}
      {!disabled && (
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C524B] block mb-1.5">
            Atalhos de baralho
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {CONFIG_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(preset.config)}
                className="btn-tactile p-2 rounded-xl bg-[#F5EFE4] hover:bg-[#F4A21D]/30 text-center cursor-pointer"
              >
                <div className="text-base leading-none">{preset.emoji}</div>
                <div className="text-[11px] font-extrabold text-[#181311] mt-0.5">
                  {preset.label}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Rodadas */}
      <div>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C524B] block mb-1.5">
          Rodadas
        </span>
        <div className="grid grid-cols-5 gap-1.5">
          {[5, 8, 10, 12, 15].map((n) => (
            <button
              key={n}
              type="button"
              disabled={disabled}
              onClick={() => onChange({ totalRounds: n })}
              className={`py-1.5 rounded-xl font-mono-num font-bold text-sm border-2 border-[#181311] transition cursor-pointer disabled:cursor-default ${
                config.totalRounds === n
                  ? 'bg-[#E63946] text-[#FFFDF7] shadow-[2px_2px_0_#181311]'
                  : 'bg-[#F5EFE4] text-[#181311] hover:bg-[#EBE2D2]'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Tempo */}
      <div>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C524B] block mb-1.5">
          Tempo para pensar
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {[8, 12, 15, 30].map((s) => (
            <button
              key={s}
              type="button"
              disabled={disabled}
              onClick={() => onChange({ answerTimeSeconds: s })}
              className={`py-1.5 rounded-xl font-mono-num font-bold text-sm border-2 border-[#181311] transition cursor-pointer disabled:cursor-default ${
                config.answerTimeSeconds === s
                  ? 'bg-[#2563EB] text-[#FFFDF7] shadow-[2px_2px_0_#181311]'
                  : 'bg-[#F5EFE4] text-[#181311] hover:bg-[#EBE2D2]'
              }`}
            >
              {s}s
            </button>
          ))}
        </div>
      </div>

      {/* Dinâmicas especiais */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C524B]">
            Dinâmicas especiais ({activeSpecialsCount})
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ALL_SPECIAL_MODIFIERS.map((mod) => {
            const active =
              mod === 'SPICY'
                ? config.enableSpicy
                : config.enabledModifiers.includes(mod);
            const meta = MODIFIER_META[mod];
            const isLight = LIGHT_MODS.has(mod);
            return (
              <button
                key={mod}
                type="button"
                disabled={disabled}
                onClick={() => toggleModifier(mod)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border-2 border-[#181311] transition cursor-pointer disabled:cursor-default ${
                  active ? 'shadow-[2px_2px_0_#181311]' : 'bg-[#F5EFE4] text-[#8B7E74] opacity-75'
                }`}
                style={
                  active
                    ? {
                        backgroundColor: meta.color,
                        color: isLight ? '#181311' : '#FFFDF7',
                      }
                    : undefined
                }
              >
                <span>{meta.emoji}</span>
                <span>{meta.shortLabel}</span>
              </button>
            );
          })}
        </div>
        {activeSpecialsCount > config.totalRounds && (
          <p className="text-[11px] text-[#B45309] bg-[#FEF3C7] border border-[#181311] rounded-lg px-2.5 py-1.5 mt-1.5 font-bold">
            {activeSpecialsCount} dinâmicas ativas para {config.totalRounds} rodadas — aumente as rodadas para todas aparecerem.
          </p>
        )}
      </div>

      {/* Mecânicas extras */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C524B] block">
          Regras da mesa
        </span>
        <ToggleRow
          emoji="🛡️"
          label="Poderes (Escudo + Coringa 2x)"
          desc="1 Escudo e 1 Carta 2x por casal na partida"
          checked={config.enablePowerUps}
          disabled={disabled}
          onToggle={() => onChange({ enablePowerUps: !config.enablePowerUps })}
        />
        <ToggleRow
          emoji="💌"
          label="Caixa Secreta (Perguntas da Galera)"
          desc="Cada jogador envia até 2 perguntas anônimas"
          checked={config.enableCustomQuestions}
          disabled={disabled}
          onToggle={() =>
            onChange({ enableCustomQuestions: !config.enableCustomQuestions })
          }
        />
        <ToggleRow
          emoji="⚖️"
          label="Julgamento da Mesa"
          desc="1x por casal: recorrer ao voto dos amigos"
          checked={config.enableTableVeto}
          disabled={disabled}
          onToggle={() => onChange({ enableTableVeto: !config.enableTableVeto })}
        />
        <ToggleRow
          emoji="⚔️"
          label="Morte Súbita no Desempate"
          desc="Empate no 1º lugar dispara rodada de 6s"
          checked={config.enableSuddenDeath}
          disabled={disabled}
          onToggle={() => onChange({ enableSuddenDeath: !config.enableSuddenDeath })}
        />
        <ToggleRow
          emoji={config.enableDrinksMode ? '🥃' : '🎭'}
          label={config.enableDrinksMode ? 'Modo Shots (com bebida)' : 'Modo Prendas (sem álcool)'}
          desc={
            config.enableDrinksMode
              ? 'Quem errar em penalidade toma shot/gole'
              : 'Prendas leves sem álcool'
          }
          checked={config.enableDrinksMode}
          disabled={disabled}
          onToggle={() => onChange({ enableDrinksMode: !config.enableDrinksMode })}
        />
        <ToggleRow
          emoji="🔥"
          label="Bônus de Sequência (3x)"
          desc="A cada 3 acertos seguidos = +1 pt extra"
          checked={config.enableStreakBonus}
          disabled={disabled}
          onToggle={() => onChange({ enableStreakBonus: !config.enableStreakBonus })}
        />
      </div>

      {/* Temas */}
      <div>
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C524B] block mb-1.5">
          Temas das perguntas ({config.enabledCategories.length})
        </span>
        <div className="flex flex-wrap gap-1.5">
          {NON_SPICY_CATEGORIES.map((cat) => {
            const active = config.enabledCategories.includes(cat);
            const meta = CATEGORY_LABELS[cat];
            return (
              <button
                key={cat}
                type="button"
                disabled={disabled}
                onClick={() => toggleCategory(cat)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border-2 border-[#181311] transition cursor-pointer disabled:cursor-default ${
                  active
                    ? 'bg-[#181311] text-[#FFFDF7] shadow-[2px_2px_0_#F4A21D]'
                    : 'bg-[#F5EFE4] text-[#8B7E74]'
                }`}
              >
                <span>{meta.emoji}</span>
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  emoji,
  label,
  desc,
  checked,
  disabled,
  onToggle,
}: {
  emoji: string;
  label: string;
  desc: string;
  checked: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      className="w-full flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#F5EFE4] border-2 border-[#181311] text-left cursor-pointer disabled:cursor-default hover:bg-[#EBE2D2] transition"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-lg shrink-0">{emoji}</span>
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-[#181311] truncate">{label}</div>
          <div className="text-[10px] text-[#5C524B] leading-tight truncate">{desc}</div>
        </div>
      </div>
      <div
        className={`w-11 h-6 rounded-full p-0.5 border-2 border-[#181311] transition shrink-0 ${
          checked ? 'bg-[#15803D]' : 'bg-[#D6CFC2]'
        }`}
      >
        <div
          className={`w-4 h-4 rounded-full bg-[#FFFDF7] border border-[#181311] transition-transform ${
            checked ? 'translate-x-[18px]' : 'translate-x-0'
          }`}
        />
      </div>
    </button>
  );
}
