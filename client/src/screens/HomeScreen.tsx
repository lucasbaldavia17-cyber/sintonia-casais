import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, LogIn, SlidersHorizontal, X } from 'lucide-react';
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
      enabledModifiers: patch.enabledModifiers
        ? [...patch.enabledModifiers]
        : prev.enabledModifiers,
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
    <div className="h-full flex flex-col justify-center px-4 py-3 safe-pt safe-pb overflow-y-auto">
      <div className="w-full max-w-md mx-auto my-auto">
        {/* Capa Editorial de Jogo de Cartas */}
        <motion.div
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-center mb-3"
        >
          <div className="inline-flex items-center gap-2 mb-1">
            <BrandMark size={50} />
            <div className="text-left">
              <div className="inline-block px-2 py-0.5 rounded bg-[#F4A21D] border-[1.5px] border-[#181311] text-[9px] font-mono-num uppercase tracking-wider text-[#181311] -rotate-2 mb-0.5">
                Edição de Mesa
              </div>
              <h1 className="font-editorial text-[clamp(2rem,5vh,2.75rem)] leading-[0.9] font-black tracking-tight text-[#181311]">
                Sintonia
              </h1>
            </div>
          </div>
          <p className="font-editorial italic text-[#5C524B] text-xs sm:text-sm">
            O jogo de cartas para descobrir quem conhece quem
          </p>
        </motion.div>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.05 }}
          className="card-surface rounded-3xl p-4 space-y-3"
        >
          {/* Toggle Criar / Entrar */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#F5EFE4] border-2 border-[#181311]">
            <button
              type="button"
              onClick={() => setMode('create')}
              className={`py-2 rounded-xl font-extrabold text-sm transition cursor-pointer ${
                mode === 'create'
                  ? 'bg-[#181311] text-[#FFFDF7]'
                  : 'text-[#5C524B] hover:text-[#181311]'
              }`}
            >
              Criar Mesa
            </button>
            <button
              type="button"
              onClick={() => setMode('join')}
              className={`py-2 rounded-xl font-extrabold text-sm transition cursor-pointer ${
                mode === 'join'
                  ? 'bg-[#181311] text-[#FFFDF7]'
                  : 'text-[#5C524B] hover:text-[#181311]'
              }`}
            >
              Entrar
            </button>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C524B]">
              Seu apelido
            </label>
            <input
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Ana ou Lucas"
              className="w-full rounded-xl bg-[#F5EFE4] border-2 border-[#181311] px-3.5 py-2.5 text-sm sm:text-base font-bold text-[#181311] placeholder-[#9B8E82] focus:outline-none focus:bg-[#FFFDF7] focus:shadow-[3px_3px_0_#E63946]"
              autoComplete="off"
            />
          </div>

          {mode === 'join' && (
            <div className="space-y-1">
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C524B]">
                Código da mesa
              </label>
              <input
                type="text"
                maxLength={6}
                value={roomCode}
                onChange={(e) =>
                  setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                }
                placeholder="X7K2"
                className="w-full rounded-xl bg-[#F5EFE4] border-2 border-[#181311] px-3.5 py-2 text-xl font-mono-num font-bold tracking-[0.3em] text-center text-[#181311] placeholder-[#9B8E82] uppercase focus:outline-none focus:bg-[#FFFDF7] focus:shadow-[3px_3px_0_#2563EB]"
                autoComplete="off"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C524B] flex items-center justify-between">
              <span>Seu selo / avatar</span>
              <span className="text-lg">{avatar}</span>
            </label>
            <AvatarPicker value={avatar} onChange={setAvatar} />
          </div>

          {mode === 'create' && (
            <div className="space-y-1.5 pt-2 border-t-2 border-dashed border-[#DFD5C2]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C524B]">
                  Baralho ({activeModsCount} modos)
                </span>
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#E63946] underline underline-offset-2 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  Personalizar
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {CONFIG_PRESETS.map((preset) => {
                  const active = selectedPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setSelectedPreset(preset.id);
                        applyConfigPatch(preset.config);
                      }}
                      className={`py-2 px-1.5 rounded-xl border-2 border-[#181311] text-center transition cursor-pointer ${
                        active
                          ? 'bg-[#F4A21D] text-[#181311] shadow-[2px_3px_0_#181311] -translate-y-0.5'
                          : 'bg-[#F5EFE4] text-[#5C524B] hover:bg-[#EBE2D2]'
                      }`}
                    >
                      <div className="text-sm leading-none">{preset.emoji}</div>
                      <div className="text-[11px] font-extrabold mt-0.5 truncate">
                        {preset.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="btn-tactile-lg w-full py-3.5 rounded-2xl font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 bg-[#E63946] text-[#FFFDF7] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            {mode === 'create' ? (
              <>
                <Plus className="w-5 h-5" />
                Abrir Nova Mesa
              </>
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                Sentar na Mesa
              </>
            )}
          </button>

          {!connected && (
            <p className="text-center text-xs font-bold text-[#EA580C] animate-pulse">
              Conectando ao servidor...
            </p>
          )}
        </motion.form>
      </div>

      {/* Modal Personalizar Partida */}
      <AnimatePresence>
        {configModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#181311]/70 p-3"
            onClick={() => setConfigModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="card-surface w-full max-w-md max-h-[88dvh] rounded-3xl flex flex-col overflow-hidden"
            >
              <div className="shrink-0 px-4 py-3 border-b-2 border-[#181311] bg-[#F5EFE4] flex items-center justify-between">
                <div>
                  <h3 className="font-editorial text-xl font-black text-[#181311]">
                    Montar o Baralho
                  </h3>
                  <p className="text-[11px] font-semibold text-[#5C524B]">
                    Ative as dinâmicas e regras da sua partida
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(false)}
                  className="btn-tactile p-1.5 rounded-xl bg-[#FFFDF7] cursor-pointer"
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

              <div className="shrink-0 p-3 border-t-2 border-[#181311] bg-[#F5EFE4]">
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(false)}
                  className="btn-tactile w-full py-3 rounded-2xl bg-[#181311] font-display font-extrabold text-sm text-[#FFFDF7] cursor-pointer"
                >
                  Confirmar ({createConfig.totalRounds} rodadas • {createConfig.answerTimeSeconds}s)
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
