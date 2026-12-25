import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bot,
  Crown,
  Heart,
  LogOut,
  Play,
  Plus,
  QrCode,
  Settings2,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  MODIFIER_META,
  NON_SPICY_CATEGORIES,
  PublicRoomState,
  QuestionCategory,
  RoomConfig,
  RoundModifierType,
} from '@shared/types';
import { QRShareModal } from '../components/QRShareModal';

interface Props {
  room: PublicRoomState;
  playerId: string;
  onCreateCouple: (name?: string) => void;
  onJoinCouple: (coupleId: string) => void;
  onLeaveCouple: () => void;
  onUpdateConfig: (patch: Partial<RoomConfig>) => void;
  onAddBotPartner: (coupleId: string) => void;
  onAddBotCouple: () => void;
  onRemoveBotCouple: (coupleId: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
}

const TOGGLEABLE_MODIFIERS: RoundModifierType[] = [
  'DOUBLE_POINTS',
  'SPEED_ROUND',
  'CLIMAO',
  'SHOT_PENALTY',
  'ALL_IN',
];

export function LobbyScreen({
  room,
  playerId,
  onCreateCouple,
  onJoinCouple,
  onLeaveCouple,
  onUpdateConfig,
  onAddBotPartner,
  onAddBotCouple,
  onRemoveBotCouple,
  onStartGame,
  onLeaveRoom,
}: Props) {
  const [shareOpen, setShareOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'couples' | 'rules'>('couples');
  const [coupleName, setCoupleName] = useState('');

  const me = room.players.find((p) => p.id === playerId);
  const isHost = Boolean(me?.isHost);
  const myCouple = room.couples.find((c) => c.id === me?.coupleId) ?? null;
  const completeCouplesCount = room.couples.filter((c) => c.playerIds.length === 2).length;
  const canStart = isHost && completeCouplesCount >= 2;
  const unassignedPlayers = room.players.filter((p) => !p.coupleId && !p.isBot);
  const botCouplesCount = room.couples.filter((c) => c.isBotCouple).length;

  const toggleModifier = (mod: RoundModifierType) => {
    if (!isHost) return;
    const has = room.config.enabledModifiers.includes(mod);
    const next = has
      ? room.config.enabledModifiers.filter((m) => m !== mod)
      : [...room.config.enabledModifiers, mod];
    onUpdateConfig({ enabledModifiers: next });
  };

  const toggleSpicy = () => {
    if (!isHost) return;
    const next = !room.config.enableSpicy;
    const nextMods = next
      ? Array.from(new Set([...room.config.enabledModifiers, 'SPICY' as RoundModifierType]))
      : room.config.enabledModifiers.filter((m) => m !== 'SPICY');
    onUpdateConfig({ enableSpicy: next, enabledModifiers: nextMods });
  };

  const toggleCategory = (cat: QuestionCategory) => {
    if (!isHost) return;
    const has = room.config.enabledCategories.includes(cat);
    if (has && room.config.enabledCategories.length <= 1) return; // mantém ao menos 1 tema
    const next = has
      ? room.config.enabledCategories.filter((c) => c !== cat)
      : [...room.config.enabledCategories, cat];
    onUpdateConfig({ enabledCategories: next });
  };

  const activeSpecialsCount = room.config.enabledModifiers.filter(
    (m) => m !== 'NORMAL' && (m !== 'SPICY' || room.config.enableSpicy)
  ).length;

  return (
    <div className="h-full flex flex-col px-4 py-2.5 safe-pt safe-pb max-w-lg md:max-w-4xl mx-auto overflow-hidden gap-2.5">
      {/* Top Bar */}
      <header className="shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">
              Sala
            </span>
            <h2 className="font-display text-2xl font-black tracking-[0.16em] text-white leading-none">
              {room.code}
            </h2>
          </div>
          <button
            onClick={() => setShareOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-pink-500/20 border border-pink-400/40 text-pink-200 text-xs font-bold hover:bg-pink-500/30 active:scale-95 transition cursor-pointer shrink-0"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Convidar</span>
          </button>
        </div>

        <button
          onClick={onLeaveRoom}
          className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 cursor-pointer shrink-0"
          title="Sair da sala"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Abas compactas apenas no mobile (< md) */}
      <div className="shrink-0 md:hidden grid grid-cols-2 p-1 rounded-2xl bg-black/35 border border-white/10">
        <button
          type="button"
          onClick={() => setMobileTab('couples')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            mobileTab === 'couples'
              ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow'
              : 'text-slate-300'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>Casais ({completeCouplesCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('rules')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            mobileTab === 'rules'
              ? 'bg-gradient-to-r from-amber-500 to-pink-500 text-white shadow'
              : 'text-slate-300'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>Regras ({room.config.totalRounds} rod.)</span>
        </button>
      </div>

      {/* Área Central (1 aba no mobile, 2 colunas lado a lado em md+) */}
      <div className="flex-1 min-h-0 md:grid md:grid-cols-2 md:gap-4 flex flex-col">
        {/* Painel de Casais */}
        <section
          className={`glass-card rounded-3xl p-3.5 flex flex-col min-h-0 ${
            mobileTab === 'couples' ? 'flex-1' : 'hidden md:flex'
          }`}
        >
          <div className="shrink-0 flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-pink-400 fill-pink-400" />
              <h3 className="font-display text-base font-extrabold">
                Casais ({completeCouplesCount}/{Math.max(2, room.couples.length)})
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {isHost && (
                <button
                  onClick={onAddBotCouple}
                  disabled={botCouplesCount >= 3 || room.couples.length >= 8}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold text-[11px] hover:bg-cyan-500/30 active:scale-95 transition disabled:opacity-40 cursor-pointer"
                  title="Adicionar casal bot para teste rápido"
                >
                  <Bot className="w-3 h-3" />
                  + Bot
                </button>
              )}
              {myCouple && (
                <button
                  onClick={onLeaveCouple}
                  className="text-[11px] font-bold text-rose-300 hover:text-rose-200 cursor-pointer"
                >
                  Sair
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
            {room.couples.length === 0 && (
              <p className="text-sm text-slate-400 text-center py-6">
                Nenhum casal ainda. Crie o primeiro abaixo!
              </p>
            )}

            {room.couples.map((couple) => {
              const members = couple.playerIds
                .map((pid) => room.players.find((p) => p.id === pid))
                .filter(Boolean);
              const isFull = members.length === 2;
              const isMine = couple.id === me?.coupleId;

              return (
                <motion.div
                  layout
                  key={couple.id}
                  className={`rounded-2xl p-2.5 border transition ${
                    isMine
                      ? 'bg-pink-500/15 border-pink-400/50'
                      : isFull
                        ? 'bg-white/5 border-white/12'
                        : 'bg-amber-500/10 border-amber-400/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-display font-bold text-sm truncate">
                        {couple.name}
                      </span>
                      {couple.isBotCouple && (
                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[10px] font-bold">
                          BOT
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isFull
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-200'
                        }`}
                      >
                        {members.length}/2
                      </span>
                      {isHost && couple.isBotCouple && (
                        <button
                          onClick={() => onRemoveBotCouple(couple.id)}
                          className="p-1 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                          title="Remover casal bot"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {members.map((m) => (
                        <span
                          key={m!.id}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                            m!.isConnected
                              ? 'bg-black/30 text-white'
                              : 'bg-black/30 text-slate-500 line-through'
                          }`}
                        >
                          <span className="text-sm">{m!.avatar}</span>
                          <span>{m!.name}</span>
                          {m!.isHost && <Crown className="w-3 h-3 text-amber-400" />}
                        </span>
                      ))}
                    </div>

                    {!isFull && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isMine && (
                          <button
                            onClick={() => onJoinCouple(couple.id)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold text-[11px] hover:brightness-110 active:scale-95 transition cursor-pointer"
                          >
                            <UserPlus className="w-3 h-3" />
                            Entrar
                          </button>
                        )}
                        {isHost && (
                          <button
                            onClick={() => onAddBotPartner(couple.id)}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold text-[11px] hover:bg-cyan-500/30 active:scale-95 transition cursor-pointer"
                            title="Completar vaga com Bot para testar"
                          >
                            <Bot className="w-3 h-3" />
                            + Par
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Rodapé do painel: Criar Casal + Sem casal */}
          <div className="shrink-0 mt-2.5 space-y-2">
            {!myCouple && room.couples.length < 8 && (
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={24}
                  value={coupleName}
                  onChange={(e) => setCoupleName(e.target.value)}
                  placeholder="Nome do casal (opcional)"
                  className="flex-1 min-w-0 rounded-xl bg-black/35 border border-white/15 px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-pink-400"
                />
                <button
                  onClick={() => {
                    onCreateCouple(coupleName.trim() || undefined);
                    setCoupleName('');
                  }}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-500 font-bold text-xs sm:text-sm active:scale-95 transition cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Criar
                </button>
              </div>
            )}

            {unassignedPlayers.length > 0 && (
              <div className="pt-2 border-t border-white/10">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
                  <Users className="w-3 h-3" /> Sem casal ({unassignedPlayers.length})
                </span>
                <div className="flex flex-wrap gap-1">
                  {unassignedPlayers.map((p) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/5 text-[11px] text-slate-300"
                    >
                      <span>{p.avatar}</span>
                      <span>{p.name}</span>
                      {p.isHost && <Crown className="w-3 h-3 text-amber-400" />}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Painel de Regras & Dinâmicas */}
        <section
          className={`glass-card rounded-3xl p-3.5 flex flex-col min-h-0 ${
            mobileTab === 'rules' ? 'flex-1' : 'hidden md:flex'
          }`}
        >
          <div className="shrink-0 flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-amber-400" />
              <h3 className="font-display text-base font-extrabold">
                Regras & Dinâmicas
              </h3>
            </div>
            <span className="text-[11px] font-bold text-slate-400">
              {room.config.totalRounds} rodadas • {room.config.answerTimeSeconds}s
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-0.5">
            {/* Nº de rodadas */}
            <div>
              <span className="text-[11px] font-bold text-slate-300 block mb-1.5">
                Quantidade de rodadas
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {[5, 8, 10, 12, 15].map((n) => (
                  <button
                    key={n}
                    disabled={!isHost}
                    onClick={() => onUpdateConfig({ totalRounds: n })}
                    className={`py-1.5 rounded-xl font-display font-bold text-sm transition cursor-pointer disabled:cursor-default ${
                      room.config.totalRounds === n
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
                    disabled={!isHost}
                    onClick={() => onUpdateConfig({ answerTimeSeconds: s })}
                    className={`py-1.5 rounded-xl font-bold text-sm transition cursor-pointer disabled:cursor-default ${
                      room.config.answerTimeSeconds === s
                        ? 'bg-violet-500 text-white shadow'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {s}s
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles principais */}
            <div className="grid grid-cols-1 gap-1.5">
              <ToggleRow
                emoji="🌶️"
                label="Rodadas Picantes (+18)"
                desc="Perguntas quentes nas rodadas especiais"
                checked={room.config.enableSpicy}
                disabled={!isHost}
                onToggle={toggleSpicy}
              />
              <ToggleRow
                emoji={room.config.enableDrinksMode ? '🥃' : '🎭'}
                label={room.config.enableDrinksMode ? 'Modo Shots (com bebida)' : 'Modo Prendas (sem álcool)'}
                desc={
                  room.config.enableDrinksMode
                    ? 'Quem errar toma shot/gole'
                    : 'Quem errar paga prenda sem álcool'
                }
                checked={room.config.enableDrinksMode}
                disabled={!isHost}
                onToggle={() =>
                  onUpdateConfig({ enableDrinksMode: !room.config.enableDrinksMode })
                }
              />
              <ToggleRow
                emoji="🔥"
                label="Bônus de Sequência"
                desc="A cada 3 acertos seguidos = +1 pt extra (3º, 6º, 9º...)"
                checked={room.config.enableStreakBonus}
                disabled={!isHost}
                onToggle={() =>
                  onUpdateConfig({ enableStreakBonus: !room.config.enableStreakBonus })
                }
              />
            </div>

            {/* Modificadores */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-slate-300">
                  Dinâmicas especiais garantidas ({activeSpecialsCount})
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  disabled={!isHost}
                  onClick={toggleSpicy}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer disabled:cursor-default ${
                    room.config.enableSpicy
                      ? 'text-white'
                      : 'bg-white/5 border-white/10 text-slate-500'
                  }`}
                  style={
                    room.config.enableSpicy
                      ? {
                          backgroundColor: `${MODIFIER_META.SPICY.color}28`,
                          borderColor: `${MODIFIER_META.SPICY.color}88`,
                        }
                      : undefined
                  }
                >
                  <span>{MODIFIER_META.SPICY.emoji}</span>
                  <span>{MODIFIER_META.SPICY.shortLabel}</span>
                </button>
                {TOGGLEABLE_MODIFIERS.map((mod) => {
                  const active = room.config.enabledModifiers.includes(mod);
                  const meta = MODIFIER_META[mod];
                  return (
                    <button
                      key={mod}
                      disabled={!isHost}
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
              {activeSpecialsCount > room.config.totalRounds && (
                <p className="text-[10px] text-amber-300 mt-1.5 font-semibold">
                  Você ativou {activeSpecialsCount} dinâmicas para {room.config.totalRounds} rodadas. Aumente as rodadas para todas aparecerem!
                </p>
              )}
            </div>

            {/* Temas das perguntas */}
            <div>
              <span className="text-[11px] font-bold text-slate-300 block mb-1.5">
                Temas das perguntas ({room.config.enabledCategories.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {NON_SPICY_CATEGORIES.map((cat) => {
                  const active = room.config.enabledCategories.includes(cat);
                  const meta = CATEGORY_LABELS[cat];
                  return (
                    <button
                      key={cat}
                      disabled={!isHost}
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
        </section>
      </div>

      {/* Footer Ancorado no Fluxo Flex */}
      <div className="shrink-0">
        {isHost ? (
          <button
            onClick={onStartGame}
            disabled={!canStart}
            className="w-full py-3.5 rounded-2xl font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-500 text-white shadow-[0_10px_30px_rgba(236,72,153,0.4)] hover:brightness-110 active:scale-[0.98] transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            {canStart
              ? `Iniciar Partida (${completeCouplesCount} casais)`
              : 'Aguardando 2 casais completos'}
          </button>
        ) : (
          <div className="w-full py-3 rounded-2xl bg-white/10 border border-white/15 text-center font-bold text-sm text-slate-200">
            Aguardando o Host iniciar a partida...
          </div>
        )}
      </div>

      <QRShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        roomCode={room.code}
      />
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
      className="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-white/5 border border-white/10 text-left cursor-pointer disabled:cursor-default hover:bg-white/[0.07] transition"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-lg">{emoji}</span>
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
