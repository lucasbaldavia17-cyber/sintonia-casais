import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Plus, LogIn, Sparkles, SlidersHorizontal, X } from 'lucide-react';
import {
  AVATAR_OPTIONS,
  CONFIG_PRESETS,
  DEFAULT_ROOM_CONFIG,
  RoomConfig,
} from '@shared/types';
import { AvatarPicker } from '../components/AvatarPicker';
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
        <motion.div
          initial={{ y: -12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-center mb-3"
        >
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-pink-500/20 border border-pink-400/35 text-pink-200 text-[11px] font-bold mb-2">
            <Sparkles className="w-3 h-3" />
            <span>Direto no navegador • Zero instalação</span>
          </div>
          <div className="flex items-center justify-center gap-2 mb-0.5">
            <Heart className="w-7 h-7 text-pink-500 fill-pink-500 drop-shadow-[0_0_20px_rgba(236,72,153,0.7)]" />
            <h1 className="font-display text-[clamp(1.85rem,4.8vh,2.5rem)] leading-tight font-black tracking-tight bg-gradient-to-r from-white via-pink-100 to-amber-200 bg-clip-text text-transparent">
              Sintonia
            </h1>
          </div>
          <p className="text-slate-300 text-xs sm:text-sm">
            Quem do casal se conhece melhor? Desafie seus amigos em tempo real!
          </p>
        </motion.div>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.06 }}
          className="glass-card rounded-3xl p-4 space-y-3"
        >
          {/* Toggle Criar / Entrar */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-black/35 border border-white/10">
            <button
              type="button"
              onClick={() => setMode('create')}
              className={`py-2 rounded-xl font-bold text-sm transition cursor-pointer ${
                mode === 'create'
                  ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow-lg'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Criar Sala
            </button>
            <button
              type="button"
              onClick={() => setMode('join')}
              className={`py-2 rounded-xl font-bold text-sm transition cursor-pointer ${
                mode === 'join'
                  ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow-lg'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Entrar em Sala
            </button>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Seu apelido
            </label>
            <input
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Ana ou Lucas"
              className="w-full rounded-2xl bg-black/35 border border-white/15 px-3.5 py-2.5 text-sm sm:text-base font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-500/30"
              autoComplete="off"
            />
          </div>

          {mode === 'join' && (
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Código da sala
              </label>
              <input
                type="text"
                maxLength={6}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="EX.: X7K2"
                className="w-full rounded-2xl bg-black/35 border border-white/15 px-3.5 py-2.5 text-lg font-display font-black tracking-[0.28em] text-center text-white placeholder-slate-500 uppercase focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-500/30"
                autoComplete="off"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
              <span>Escolha seu avatar</span>
              <span className="text-lg">{avatar}</span>
            </label>
            <AvatarPicker value={avatar} onChange={setAvatar} />
          </div>

          {/* Seleção de modos na hora de criar a sala */}
          {mode === 'create' && (
            <div className="space-y-1.5 pt-1 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Modos & Mecânicas ({activeModsCount})
                </span>
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-pink-300 hover:text-pink-200 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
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
                      className={`py-2 px-1.5 rounded-xl border text-center transition active:scale-95 cursor-pointer ${
                        active
                          ? 'bg-pink-500/25 border-pink-400 text-white'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <div className="text-sm leading-none">{preset.emoji}</div>
                      <div className="text-[11px] font-bold mt-0.5 truncate">{preset.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full py-3.5 rounded-2xl font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-500 text-white shadow-[0_10px_30px_rgba(236,72,153,0.4)] hover:brightness-110 active:scale-[0.98] transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {mode === 'create' ? (
              <>
                <Plus className="w-5 h-5" />
                Criar Nova Sala
              </>
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                Entrar na Sala
              </>
            )}
          </button>

          {!connected && (
            <p className="text-center text-xs text-amber-300 animate-pulse">
              Conectando ao servidor em tempo real...
            </p>
          )}
        </motion.form>
      </div>

      {/* Modal de Personalização Completa antes de criar a sala */}
      <AnimatePresence>
        {configModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3"
            onClick={() => setConfigModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card w-full max-w-md max-h-[88dvh] rounded-3xl flex flex-col overflow-hidden"
            >
              <div className="shrink-0 px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-extrabold text-white">
                    Personalizar Partida
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Escolha todas as dinâmicas e mecânicas extras
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(false)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/15 cursor-pointer"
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

              <div className="shrink-0 p-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(false)}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-violet-500 font-display font-extrabold text-sm text-white active:scale-[0.98] transition cursor-pointer"
                >
                  Salvar e Voltar ({createConfig.totalRounds} rodadas • {createConfig.answerTimeSeconds}s)
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
