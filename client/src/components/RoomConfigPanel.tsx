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
    <div className="space-y-3">
      {/* Presets rápidos */}
      {!disabled && (
        <div>
          <span className="text-[11px] font-bold text-slate-300 block mb-1.5">
            Atalhos rápidos
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {CONFIG_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(preset.config)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/12 text-center active:scale-95 transition cursor-pointer"
              >
                <div className="text-base leading-none">{preset.emoji}</div>
                <div className="text-[11px] font-bold text-white mt-0.5">{preset.label}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Rodadas */}
      <div>
        <span className="text-[11px] font-bold text-slate-300 block mb-1.5">
          Quantidade de rodadas
        </span>
        <div className="grid grid-cols-5 gap-1.5">
          {[5, 8, 10, 12, 15].map((n) => (
            <button
              key={n}
              type="button"
              disabled={disabled}
              onClick={() => onChange({ totalRounds: n })}
              className={`py-1.5 rounded-xl font-display font-bold text-sm transition cursor-pointer disabled:cursor-default ${
                config.totalRounds === n
                  ? 'bg-pink-500 text-white shadow'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Tempo */}
      <div>
        <span className="text-[11px] font-bold text-slate-300 block mb-1.5">
          Tempo para pensar
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {[8, 12, 15, 30].map((s) => (
            <button
              key={s}
              type="button"
              disabled={disabled}
              onClick={() => onChange({ answerTimeSeconds: s })}
              className={`py-1.5 rounded-xl font-bold text-sm transition cursor-pointer disabled:cursor-default ${
                config.answerTimeSeconds === s
                  ? 'bg-violet-500 text-white shadow'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {s}s
            </button>
          ))}
        </div>
      </div>

      {/* Dinâmicas de rodada (todas as 11!) */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-bold text-slate-300">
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
            return (
              <button
                key={mod}
                type="button"
                disabled={disabled}
                onClick={() => toggleModifier(mod)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer disabled:cursor-default ${
                  active
                    ? 'text-white'
                    : 'bg-white/5 border-white/10 text-slate-500'
                }`}
                style={
                  active
                    ? {
                        backgroundColor: `${meta.color}28`,
                        borderColor: `${meta.color}88`,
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
          <p className="text-[10px] text-amber-300 mt-1.5 font-semibold">
            {activeSpecialsCount} dinâmicas ativas para {config.totalRounds} rodadas — aumente as rodadas para todas aparecerem!
          </p>
        )}
      </div>

      {/* Mecânicas Extras */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-bold text-slate-300 block">
          Mecânicas extras
        </span>
        <ToggleRow
          emoji="🛡️"
          label="Poderes (Escudo + Coringa 2x)"
          desc="Cada casal pode usar 1 Escudo e 1 Carta 2x na partida"
          checked={config.enablePowerUps}
          disabled={disabled}
          onToggle={() => onChange({ enablePowerUps: !config.enablePowerUps })}
        />
        <ToggleRow
          emoji="💌"
          label="Caixa Secreta (Perguntas da Galera)"
          desc="Jogadores enviam até 2 perguntas anônimas no Lobby"
          checked={config.enableCustomQuestions}
          disabled={disabled}
          onToggle={() =>
            onChange({ enableCustomQuestions: !config.enableCustomQuestions })
          }
        />
        <ToggleRow
          emoji="⚖️"
          label="Julgamento da Mesa"
          desc="1x por casal: recorrer à votação dos amigos ao errar"
          checked={config.enableTableVeto}
          disabled={disabled}
          onToggle={() => onChange({ enableTableVeto: !config.enableTableVeto })}
        />
        <ToggleRow
          emoji="⚔️"
          label="Morte Súbita no Desempate"
          desc="Empate no 1º lugar dispara rodada relâmpago decisiva"
          checked={config.enableSuddenDeath}
          disabled={disabled}
          onToggle={() => onChange({ enableSuddenDeath: !config.enableSuddenDeath })}
        />
        <ToggleRow
          emoji={config.enableDrinksMode ? '🥃' : '🎭'}
          label={config.enableDrinksMode ? 'Modo Shots (com bebida)' : 'Modo Prendas (sem álcool)'}
          desc={
            config.enableDrinksMode
              ? 'Quem errar em rodadas de penalidade toma shot/gole'
              : 'Substitui shots por prendas leves sem álcool'
          }
          checked={config.enableDrinksMode}
          disabled={disabled}
          onToggle={() => onChange({ enableDrinksMode: !config.enableDrinksMode })}
        />
        <ToggleRow
          emoji="🔥"
          label="Bônus de Sequência (3x)"
          desc="A cada 3 acertos seguidos = +1 pt extra (3º, 6º, 9º...)"
          checked={config.enableStreakBonus}
          disabled={disabled}
          onToggle={() => onChange({ enableStreakBonus: !config.enableStreakBonus })}
        />
      </div>

      {/* Temas das perguntas binárias */}
      <div>
        <span className="text-[11px] font-bold text-slate-300 block mb-1.5">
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
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer disabled:cursor-default ${
                  active
                    ? 'bg-violet-500/25 border-violet-400/70 text-white'
                    : 'bg-white/5 border-white/10 text-slate-500'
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
      className="w-full flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-white/5 border border-white/10 text-left cursor-pointer disabled:cursor-default hover:bg-white/[0.07] transition"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-lg shrink-0">{emoji}</span>
        <div className="min-w-0">
          <div className="text-xs font-bold text-white truncate">{label}</div>
          <div className="text-[10px] text-slate-400 leading-tight truncate">{desc}</div>
        </div>
      </div>
      <div
        className={`w-10 h-5 rounded-full p-0.5 transition shrink-0 ${
          checked ? 'bg-pink-500' : 'bg-white/15'
        }`}
      >
        <div
          className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </div>
    </button>
  );
}
