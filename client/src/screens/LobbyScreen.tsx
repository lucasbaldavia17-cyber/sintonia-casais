import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  Crown,
  Heart,
  LogOut,
  MailPlus,
  Play,
  Plus,
  QrCode,
  Send,
  Settings2,
  Trash2,
  Tv,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { PublicRoomState, RoomConfig } from '@shared/types';
import { QRShareModal } from '../components/QRShareModal';
import { RoomConfigPanel } from '../components/RoomConfigPanel';

interface Props {
  room: PublicRoomState;
  playerId: string;
  onCreateCouple: (name?: string) => void;
  onJoinCouple: (coupleId: string) => void;
  onLeaveCouple: () => void;
  onUpdateConfig: (patch: Partial<RoomConfig>) => void;
  onAddCustomQuestion: (text: string) => void;
  onAddBotPartner: (coupleId: string) => void;
  onAddBotCouple: () => void;
  onRemoveBotCouple: (coupleId: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
}

export function LobbyScreen({
  room,
  playerId,
  onCreateCouple,
  onJoinCouple,
  onLeaveCouple,
  onUpdateConfig,
  onAddCustomQuestion,
  onAddBotPartner,
  onAddBotCouple,
  onRemoveBotCouple,
  onStartGame,
  onLeaveRoom,
}: Props) {
  const [shareOpen, setShareOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [mobileTab, setMobileTab] = useState<'couples' | 'rules'>('couples');
  const [coupleName, setCoupleName] = useState('');

  const me = room.players.find((p) => p.id === playerId);
  const isHost = Boolean(me?.isHost);
  const myCouple = room.couples.find((c) => c.id === me?.coupleId) ?? null;
  const completeCouplesCount = room.couples.filter((c) => c.playerIds.length === 2).length;
  const canStart = isHost && completeCouplesCount >= 2;
  const unassignedPlayers = room.players.filter((p) => !p.coupleId && !p.isBot);
  const botCouplesCount = room.couples.filter((c) => c.isBotCouple).length;

  const openTvMode = () => {
    window.open(`${window.location.origin}/?tv=${encodeURIComponent(room.code)}`, '_blank');
  };

  const handleSendCustom = () => {
    const trimmed = customText.trim();
    if (trimmed.length < 8) return;
    onAddCustomQuestion(trimmed);
    setCustomText('');
    setCustomOpen(false);
  };

  return (
    <div className="h-full flex flex-col px-4 py-2.5 safe-pt safe-pb max-w-lg md:max-w-4xl mx-auto overflow-hidden gap-2.5">
      {/* Top Bar */}
      <header className="shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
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
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-pink-500/20 border border-pink-400/40 text-pink-200 text-xs font-bold hover:bg-pink-500/30 active:scale-95 transition cursor-pointer shrink-0"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>QR</span>
          </button>
          <button
            onClick={openTvMode}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-violet-500/20 border border-violet-400/40 text-violet-200 text-xs font-bold hover:bg-violet-500/30 active:scale-95 transition cursor-pointer shrink-0"
            title="Abrir modo telão / TV em nova aba"
          >
            <Tv className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Modo TV</span>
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

      {/* Área Central */}
      <div className="flex-1 min-h-0 md:grid md:grid-cols-2 md:gap-4 flex flex-col">
        {/* Painel de Casais */}
        <section
          className={`glass-card rounded-3xl p-3.5 flex flex-col min-h-0 ${
            mobileTab === 'couples' ? 'flex-1' : 'hidden md:flex'
          }`}
        >
          <div className="shrink-0 flex items-center justify-between mb-2.5 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Heart className="w-4 h-4 text-pink-400 fill-pink-400 shrink-0" />
              <h3 className="font-display text-base font-extrabold truncate">
                Casais ({completeCouplesCount}/{Math.max(2, room.couples.length)})
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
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

            {/* Caixa Secreta de Perguntas */}
            {room.config.enableCustomQuestions && (
              <button
                type="button"
                onClick={() => setCustomOpen(true)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-100 text-xs font-bold hover:bg-amber-500/20 active:scale-[0.99] transition cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <MailPlus className="w-4 h-4 text-amber-300" />
                  Caixa Secreta (enviar pergunta anônima)
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-400/25 text-amber-200 text-[10px]">
                  {room.customQuestionsCount}
                </span>
              </button>
            )}

            {unassignedPlayers.length > 0 && (
              <div className="pt-1.5 border-t border-white/10">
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
          <div className="shrink-0 flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-amber-400" />
              <h3 className="font-display text-base font-extrabold">
                Regras & Dinâmicas
              </h3>
            </div>
            <span className="text-[11px] font-bold text-slate-400">
              {room.config.totalRounds} rod. • {room.config.answerTimeSeconds}s
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
            <RoomConfigPanel
              config={room.config}
              disabled={!isHost}
              onChange={onUpdateConfig}
            />
          </div>
        </section>
      </div>

      {/* Footer Fixo */}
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

      {/* Modal Caixa Secreta */}
      <AnimatePresence>
        {customOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={() => setCustomOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card w-full max-w-sm rounded-3xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-extrabold flex items-center gap-1.5">
                  💌 Caixa Secreta
                </h3>
                <button
                  onClick={() => setCustomOpen(false)}
                  className="p-1.5 rounded-xl bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-300">
                Envie uma pergunta anônima sobre os casais (até 2 por jogador). Ela entra no meio da partida!
              </p>
              <textarea
                rows={3}
                maxLength={140}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Ex.: Quem do casal quase perdeu o voo na última viagem?"
                className="w-full rounded-2xl bg-black/35 border border-white/15 p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 resize-none"
              />
              <button
                onClick={handleSendCustom}
                disabled={customText.trim().length < 8}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-pink-500 font-display font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer active:scale-[0.98] transition"
              >
                <Send className="w-4 h-4" />
                Enviar na Caixa Secreta
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
