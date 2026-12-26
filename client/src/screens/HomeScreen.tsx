import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Radio, SlidersHorizontal, X } from 'lucide-react';
import {
  AVATAR_OPTIONS,
  CONFIG_PRESETS,
  DEFAULT_ROOM_CONFIG,
  RoomConfig,
} from '@shared/types';
import { AvatarPicker } from '../components/AvatarPicker';
import { BrandMark } from '../components/BrandMark';
import { RoomConfigPanel } from '../components/RoomConfigPanel';
import { readStoredProfile } from '../hooks/useGameSocket';
import { keyStyle } from '../lib/theme';

interface Props {
  connected: boolean;
  onCreateRoom: (name: string, avatar: string, config?: Partial<RoomConfig>) => void;
  onJoinRoom: (code: string, name: string, avatar: string) => void;
}

export function HomeScreen({ connected, onCreateRoom, onJoinRoom }: Props) {
  const initialCode = (() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('room') || '').toUpperCase().slice(0, 6);
    } catch {
      return '';
    }
  })();

  const savedProfile = readStoredProfile();
  const [name, setName] = useState(savedProfile?.playerName ?? '');
  const [avatar, setAvatar] = useState<string>(
    savedProfile?.avatar || AVATAR_OPTIONS[Math.floor(Math.random() * 6)]
  );
  const [roomCode, setRoomCode] = useState(initialCode);
  const [mode, setMode] = useState<'create' | 'join'>(initialCode ? 'join' : 'create');
  const [createConfig, setCreateConfig] = useState<RoomConfig>({
    ...DEFAULT_ROOM_CONFIG,
    enabledModifiers: [...DEFAULT_ROOM_CONFIG.enabledModifiers],
    enabledCategories: [...DEFAULT_ROOM_CONFIG.enabledCategories],
  });
  const [selectedPreset, setSelectedPreset] = useState<string>('full');
  const [configModalOpen, setConfigModalOpen] = useState(false);

  const canSubmit =
    connected && name.trim().length > 0 && (mode === 'create' || roomCode.trim().length >= 4);

  const applyConfigPatch = (patch: Partial<RoomConfig>) => {
    setCreateConfig((prev) => ({
      ...prev,
      ...patch,
      enabledModifiers: patch.enabledModifiers ? [...patch.enabledModifiers] : prev.enabledModifiers,
      enabledCategories: patch.enabledCategories
        ? [...patch.enabledCategories]
        : prev.enabledCategories,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    if (mode === 'create') {
      onCreateRoom(name.trim(), avatar, createConfig);
    } else {
      onJoinRoom(roomCode.trim().toUpperCase(), name.trim(), avatar);
    }
  };

  const activeModsCount = createConfig.enabledModifiers.filter(
    (m) => m !== 'NORMAL' && (m !== 'SPICY' || createConfig.enableSpicy)
  ).length;

  return (
    <div className="h-full flex flex-col px-4 py-3 safe-pt safe-pb overflow-y-auto">
      <div className="w-full max-w-md mx-auto my-auto">
        {/* Marca */}
        <motion.header
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex items-center gap-3 mb-2 px-1"
        >
          <BrandMark size={58} />
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="led led-red on blink" />
              <span className="engrave engrave-light !text-[9px]">A rádio dos casais</span>
            </div>
            <h1 className="t-wide text-[clamp(2rem,5.6vh,2.8rem)] leading-[.86] uppercase text-[#F8F1DF]">
              Sintonia
            </h1>
          </div>
        </motion.header>

        <p className="t-serif italic text-[#FFB23F] text-[clamp(1.05rem,2.7vh,1.3rem)] leading-snug mb-3.5 px-1">
          Ajuste o dial até os dois baterem na mesma frequência.
        </p>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.05 }}
          className="faceplate screws p-4 pt-6 space-y-3.5"
        >
          {/* Seletor de faixa */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMode('create')}
              data-pressed={mode === 'create'}
              className="key key-sm py-2.5 text-[12px] uppercase t-wide"
              style={keyStyle(mode === 'create' ? '#E5472B' : '#E8DCC0')}
            >
              Criar canal
            </button>
            <button
              type="button"
              onClick={() => setMode('join')}
              data-pressed={mode === 'join'}
              className="key key-sm py-2.5 text-[12px] uppercase t-wide"
              style={keyStyle(mode === 'join' ? '#E5472B' : '#E8DCC0')}
            >
              Entrar
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="engrave block">Seu apelido</label>
            <input
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Ana ou Lucas"
              className="slot px-3.5 py-2.5 text-[15px]"
              autoComplete="off"
            />
          </div>

          {mode === 'join' && (
            <div className="space-y-1.5">
              <label className="engrave block">Frequência do canal</label>
              <input
                type="text"
                maxLength={6}
                value={roomCode}
                onChange={(e) =>
                  setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                }
                placeholder="X7K2"
                className="slot px-3.5 py-2 t-mono text-2xl tracking-[0.35em] text-center uppercase"
                autoComplete="off"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="engrave flex items-center justify-between">
              <span>Seu selo</span>
              <span className="text-lg leading-none">{avatar}</span>
            </label>
            <AvatarPicker value={avatar} onChange={setAvatar} />
          </div>

          {mode === 'create' && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="engrave">Estações ({activeModsCount} quadros)</span>
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#C93A20] underline underline-offset-4 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  Ajustar
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {CONFIG_PRESETS.map((preset, i) => {
                  const active = selectedPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-pressed={active}
                      onClick={() => {
                        setSelectedPreset(preset.id);
                        applyConfigPatch(preset.config);
                      }}
                      className="key key-sm flex-col !gap-0 py-1.5 leading-none"
                      style={keyStyle(active ? '#FFB23F' : '#E8DCC0')}
                    >
                      <span className="t-mono text-[9px] opacity-55">P{i + 1}</span>
                      <span className="text-base mt-0.5">{preset.emoji}</span>
                      <span className="text-[10px] t-wide uppercase mt-0.5 tracking-tight">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="key w-full py-3.5 text-[15px] uppercase t-wide"
            style={keyStyle('#E5472B')}
          >
            <Radio className="w-5 h-5" />
            {mode === 'create' ? 'Entrar no ar' : 'Sintonizar'}
          </button>

          {!connected && (
            <p className="text-center text-xs font-bold text-[#B8741B] blink">
              Procurando sinal do servidor...
            </p>
          )}
        </motion.form>
      </div>

      {/* Modal: ajustar a programação */}
      <AnimatePresence>
        {configModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3"
            onClick={() => setConfigModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="faceplate w-full max-w-md max-h-[88dvh] flex flex-col overflow-hidden"
            >
              <div className="shrink-0 px-4 py-3 flex items-center justify-between border-b border-[#1A130D]/15">
                <div>
                  <span className="engrave block">Mesa de som</span>
                  <h3 className="t-wide text-lg uppercase leading-none mt-0.5">
                    Programação
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(false)}
                  className="key key-sm p-1.5"
                  style={keyStyle('#E8DCC0')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-4">
                <RoomConfigPanel
                  config={createConfig}
                  onChange={(patch) => {
                    setSelectedPreset('custom');
                    applyConfigPatch(patch);
                  }}
                />
              </div>

              <div className="shrink-0 p-3 border-t border-[#1A130D]/15">
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(false)}
                  className="key w-full py-3 text-sm uppercase t-wide"
                  style={keyStyle('#1A130D', '#F8F1DF')}
                >
                  Confirmar ({createConfig.totalRounds} rodadas · {createConfig.answerTimeSeconds}s)
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
