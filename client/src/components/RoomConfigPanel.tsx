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
import { keyStyle } from '../lib/theme';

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
    <div className="space-y-3.5 text-[#1A130D]">
      {/* Presets */}
      {!disabled && (
        <div>
          <span className="engrave block mb-1.5">Estações programadas</span>
          <div className="grid grid-cols-3 gap-2">
            {CONFIG_PRESETS.map((preset, i) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(preset.config)}
                className="key key-sm flex-col !gap-0 py-1.5 leading-none"
                style={keyStyle('#E8DCC0')}
              >
                <span className="t-mono text-[9px] opacity-55">P{i + 1}</span>
                <span className="text-base mt-0.5">{preset.emoji}</span>
                <span className="text-[10px] t-wide uppercase mt-0.5 tracking-tight">
                  {preset.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Rodadas */}
      <div>
        <span className="engrave block mb-1.5">Rodadas</span>
        <div className="grid grid-cols-5 gap-1.5">
          {[5, 8, 10, 12, 15].map((n) => (
            <button
              key={n}
              type="button"
              disabled={disabled}
              data-on={config.totalRounds === n}
              onClick={() => onChange({ totalRounds: n })}
              className="chip justify-center t-mono !text-sm !py-1.5"
              style={keyStyle('#E5472B')}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Tempo */}
      <div>
        <span className="engrave block mb-1.5">Tempo para responder</span>
        <div className="grid grid-cols-4 gap-1.5">
          {[8, 12, 15, 30].map((s) => (
            <button
              key={s}
              type="button"
              disabled={disabled}
              data-on={config.answerTimeSeconds === s}
              onClick={() => onChange({ answerTimeSeconds: s })}
              className="chip justify-center t-mono !text-sm !py-1.5"
              style={keyStyle('#2A9D96')}
            >
              {s}s
            </button>
          ))}
        </div>
      </div>

      {/* Quadros do programa */}
      <div>
        <span className="engrave block mb-1.5">Quadros do programa ({activeSpecialsCount})</span>
        <div className="flex flex-wrap gap-1.5">
          {ALL_SPECIAL_MODIFIERS.map((mod) => {
            const active =
              mod === 'SPICY' ? config.enableSpicy : config.enabledModifiers.includes(mod);
            const meta = MODIFIER_META[mod];
            return (
              <button
                key={mod}
                type="button"
                disabled={disabled}
                data-on={active}
                onClick={() => toggleModifier(mod)}
                className="chip"
                style={keyStyle(meta.color)}
              >
                <span>{meta.emoji}</span>
                <span>{meta.shortLabel}</span>
              </button>
            );
          })}
        </div>
        {activeSpecialsCount > config.totalRounds && (
          <p className="mt-1.5 text-[11px] font-bold rounded-lg px-2.5 py-1.5 bg-[#F0C75E] text-[#1A130D]">
            {activeSpecialsCount} quadros para {config.totalRounds} rodadas — aumente as rodadas
            para todos irem ao ar.
          </p>
        )}
      </div>

      {/* Regras da mesa */}
      <div className="space-y-1.5">
        <span className="engrave block">Regras da casa</span>
        <ToggleRow
          emoji="🛡️"
          label="Poderes (Escudo + Coringa 2x)"
          desc="1 Escudo e 1 Carta 2x por casal"
          checked={config.enablePowerUps}
          disabled={disabled}
          onToggle={() => onChange({ enablePowerUps: !config.enablePowerUps })}
        />
        <ToggleRow
          emoji="💌"
          label="Caixa Secreta"
          desc="Cada um envia até 2 perguntas anônimas"
          checked={config.enableCustomQuestions}
          disabled={disabled}
          onToggle={() => onChange({ enableCustomQuestions: !config.enableCustomQuestions })}
        />
        <ToggleRow
          emoji="⚖️"
          label="Tribunal da Mesa"
          desc="1x por casal: recorrer ao voto dos amigos"
          checked={config.enableTableVeto}
          disabled={disabled}
          onToggle={() => onChange({ enableTableVeto: !config.enableTableVeto })}
        />
        <ToggleRow
          emoji="⚔️"
          label="Morte Súbita"
          desc="Empate no 1º lugar vira rodada de 6s"
          checked={config.enableSuddenDeath}
          disabled={disabled}
          onToggle={() => onChange({ enableSuddenDeath: !config.enableSuddenDeath })}
        />
        <ToggleRow
          emoji={config.enableDrinksMode ? '🥃' : '🎭'}
          label={config.enableDrinksMode ? 'Modo Shots (com bebida)' : 'Modo Prendas (sem álcool)'}
          desc={
            config.enableDrinksMode
              ? 'Quem errar em castigo toma shot/gole'
              : 'Prendas leves, sem álcool'
          }
          checked={config.enableDrinksMode}
          disabled={disabled}
          onToggle={() => onChange({ enableDrinksMode: !config.enableDrinksMode })}
        />
        <ToggleRow
          emoji="🔥"
          label="Bônus de Sequência (3x)"
          desc="A cada 3 acertos seguidos = +1 pt"
          checked={config.enableStreakBonus}
          disabled={disabled}
          onToggle={() => onChange({ enableStreakBonus: !config.enableStreakBonus })}
        />
      </div>

      {/* Temas */}
      <div>
        <span className="engrave block mb-1.5">Assuntos ({config.enabledCategories.length})</span>
        <div className="flex flex-wrap gap-1.5">
          {NON_SPICY_CATEGORIES.map((cat) => {
            const active = config.enabledCategories.includes(cat);
            const meta = CATEGORY_LABELS[cat];
            return (
              <button
                key={cat}
                type="button"
                disabled={disabled}
                data-on={active}
                onClick={() => toggleCategory(cat)}
                className="chip"
                style={keyStyle('#1A130D', '#F8F1DF')}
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
      className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left cursor-pointer disabled:cursor-default transition hover:brightness-[1.03]"
      style={{
        background: '#E4D8BD',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.7), 0 0 0 1.5px rgba(26,19,13,.14)',
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="text-lg shrink-0">{emoji}</span>
        <div className="min-w-0">
          <div className="text-[12px] font-extrabold text-[#1A130D] truncate">{label}</div>
          <div className="text-[10.5px] font-medium text-[#6A5A46] leading-tight truncate">
            {desc}
          </div>
        </div>
      </div>
      <span className="switch" data-on={checked} />
    </button>
  );
}
