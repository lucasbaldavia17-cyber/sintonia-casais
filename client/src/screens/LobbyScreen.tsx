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
      {/* Header estilo Ticket */}
      <header className="shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FFFDF7] border-2 border-[#181311] shadow-[3px_3px_0_#181311]">
            <span className="text-[10px] uppercase tracking-widest text-[#5C524B] font-extrabold">
              Mesa
            </span>
            <h2 className="font-mono-num text-xl font-bold tracking-[0.16em] text-[#181311] leading-none">
              {room.code}
            </h2>
          </div>

          <button
            onClick={() => setShareOpen(true)}
            className="btn-tactile flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#F4A21D] text-[#181311] text-xs font-extrabold cursor-pointer shrink-0"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>QR</span>
          </button>

          <button
            onClick={openTvMode}
            className="btn-tactile flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#182B23] text-[#FFFDF7] text-xs font-extrabold cursor-pointer shrink-0"
            title="Abrir modo telão / TV em nova aba"
          >
            <Tv className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">TV</span>
          </button>
        </div>

        <button
          onClick={onLeaveRoom}
          className="btn-tactile p-2 rounded-xl bg-[#FFFDF7] text-[#181311] cursor-pointer shrink-0"
          title="Sair da sala"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Abas compactas mobile */}
      <div className="shrink-0 md:hidden grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#EBE2D2] border-2 border-[#181311]">
        <button
          type="button"
          onClick={() => setMobileTab('couples')}
          className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            mobileTab === 'couples' ? 'bg-[#181311] text-[#FFFDF7]' : 'text-[#5C524B]'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>Casais ({completeCouplesCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('rules')}
          className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            mobileTab === 'rules' ? 'bg-[#181311] text-[#FFFDF7]' : 'text-[#5C524B]'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>Baralho ({room.config.totalRounds})</span>
        </button>
      </div>

      {/* Área Central */}
      <div className="flex-1 min-h-0 md:grid md:grid-cols-2 md:gap-4 flex flex-col">
        {/* Casais */}
        <section
          className={`card-surface rounded-3xl p-3.5 flex flex-col min-h-0 ${
            mobileTab === 'couples' ? 'flex-1' : 'hidden md:flex'
          }`}
        >
          <div className="shrink-0 flex items-center justify-between mb-2.5 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Heart className="w-4 h-4 text-[#E63946] fill-[#E63946] shrink-0" />
              <h3 className="font-editorial text-lg font-black truncate">
                Casais ({completeCouplesCount}/{Math.max(2, room.couples.length)})
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isHost && (
                <button
                  onClick={onAddBotCouple}
                  disabled={botCouplesCount >= 3 || room.couples.length >= 8}
                  className="btn-tactile inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#DBEAFE] text-[#1E3A8A] font-extrabold text-[11px] disabled:opacity-40 cursor-pointer"
                  title="Adicionar casal bot para teste rápido"
                >
                  <Bot className="w-3 h-3" />
                  + Bot
                </button>
              )}
              {myCouple && (
                <button
                  onClick={onLeaveCouple}
                  className="text-[11px] font-extrabold text-[#E63946] underline underline-offset-2 cursor-pointer"
                >
                  Sair
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
            {room.couples.length === 0 && (
              <div className="ticket-dash rounded-2xl p-5 text-center text-sm font-medium text-[#5C524B] bg-[#F5EFE4]">
                Nenhum casal na mesa ainda. Crie o primeiro abaixo!
              </div>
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
                  className={`rounded-2xl p-2.5 border-2 border-[#181311] transition ${
                    isMine
                      ? 'bg-[#FFE4E6] shadow-[3px_3px_0_#E63946]'
                      : isFull
                        ? 'bg-[#F5EFE4]'
                        : 'bg-[#FEF3C7]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-editorial font-black text-sm truncate text-[#181311]">
                        {couple.name}
                      </span>
                      {couple.isBotCouple && (
                        <span className="px-1.5 py-0.5 rounded bg-[#2563EB] text-[#FFFDF7] text-[9px] font-mono-num font-bold">
                          BOT
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-md font-mono-num text-[10px] font-bold border border-[#181311] ${
                          isFull
                            ? 'bg-[#15803D] text-[#FFFDF7]'
                            : 'bg-[#F4A21D] text-[#181311]'
                        }`}
                      >
                        {members.length}/2
                      </span>
                      {isHost && couple.isBotCouple && (
                        <button
                          onClick={() => onRemoveBotCouple(couple.id)}
                          className="p-1 rounded-lg bg-[#FFFDF7] border border-[#181311] text-[#E63946] cursor-pointer"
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
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold border border-[#181311] ${
                            m!.isConnected
                              ? 'bg-[#FFFDF7] text-[#181311]'
                              : 'bg-[#E7DEC9] text-[#8B7E74] line-through'
                          }`}
                        >
                          <span className="text-sm">{m!.avatar}</span>
                          <span>{m!.name}</span>
                          {m!.isHost && <Crown className="w-3 h-3 text-[#F4A21D] fill-[#F4A21D]" />}
                        </span>
                      ))}
                    </div>

                    {!isFull && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isMine && (
                          <button
                            onClick={() => onJoinCouple(couple.id)}
                            className="btn-tactile flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F4A21D] text-[#181311] font-extrabold text-[11px] cursor-pointer"
                          >
                            <UserPlus className="w-3 h-3" />
                            Entrar
                          </button>
                        )}
                        {isHost && (
                          <button
                            onClick={() => onAddBotPartner(couple.id)}
                            className="btn-tactile flex items-center gap-1 px-2 py-1 rounded-lg bg-[#DBEAFE] text-[#1E3A8A] font-extrabold text-[11px] cursor-pointer"
                            title="Completar vaga com Bot"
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
                  className="flex-1 min-w-0 rounded-xl bg-[#F5EFE4] border-2 border-[#181311] px-3 py-2 text-xs sm:text-sm font-bold text-[#181311] placeholder-[#9B8E82] focus:outline-none focus:bg-[#FFFDF7]"
                />
                <button
                  onClick={() => {
                    onCreateCouple(coupleName.trim() || undefined);
                    setCoupleName('');
                  }}
                  className="btn-tactile flex items-center gap-1 px-3 py-2 rounded-xl bg-[#2563EB] text-[#FFFDF7] font-extrabold text-xs sm:text-sm cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Criar
                </button>
              </div>
            )}

            {/* Caixa Secreta estilo envelope */}
            {room.config.enableCustomQuestions && (
              <button
                type="button"
                onClick={() => setCustomOpen(true)}
                className="ticket-dash w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#FEF3C7] text-[#181311] text-xs font-extrabold hover:bg-[#FDE68A] transition cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <MailPlus className="w-4 h-4 text-[#EA580C]" />
                  Caixa Secreta (pergunta anônima)
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#181311] text-[#FFFDF7] font-mono-num text-[10px]">
                  {room.customQuestionsCount}
                </span>
              </button>
            )}

            {unassignedPlayers.length > 0 && (
              <div className="pt-1.5 border-t-2 border-dashed border-[#DFD5C2]">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C524B] flex items-center gap-1 mb-1">
                  <Users className="w-3 h-3" /> Sem casal ({unassignedPlayers.length})
                </span>
                <div className="flex flex-wrap gap-1">
                  {unassignedPlayers.map((p) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F5EFE4] border border-[#181311] text-[11px] font-bold text-[#181311]"
                    >
                      <span>{p.avatar}</span>
                      <span>{p.name}</span>
                      {p.isHost && <Crown className="w-3 h-3 text-[#F4A21D] fill-[#F4A21D]" />}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Baralho & Regras */}
        <section
          className={`card-surface rounded-3xl p-3.5 flex flex-col min-h-0 ${
            mobileTab === 'rules' ? 'flex-1' : 'hidden md:flex'
          }`}
        >
          <div className="shrink-0 flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-[#EA580C]" />
              <h3 className="font-editorial text-lg font-black">
                Baralho & Regras
              </h3>
            </div>
            <span className="font-mono-num text-[11px] font-bold text-[#5C524B]">
              {room.config.totalRounds}R • {room.config.answerTimeSeconds}s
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

      {/* Botão Iniciar */}
      <div className="shrink-0">
        {isHost ? (
          <button
            onClick={onStartGame}
            disabled={!canStart}
            className="btn-tactile-lg w-full py-3.5 rounded-2xl font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 bg-[#E63946] text-[#FFFDF7] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            {canStart
              ? `Distribuir Cartas (${completeCouplesCount} casais)`
              : 'Aguardando 2 casais completos'}
          </button>
        ) : (
          <div className="card-surface-sm w-full py-3 rounded-2xl text-center font-bold text-sm text-[#5C524B]">
            Aguardando o Host distribuir as cartas...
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#181311]/70 p-4"
            onClick={() => setCustomOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, rotate: -1 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="card-surface w-full max-w-sm rounded-3xl p-5 space-y-3 bg-[#FEF3C7]"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-xl font-black text-[#181311]">
                  💌 Caixa Secreta
                </h3>
                <button
                  onClick={() => setCustomOpen(false)}
                  className="btn-tactile p-1.5 rounded-xl bg-[#FFFDF7] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs font-medium text-[#5C524B]">
                Escreva uma pergunta anônima sobre os casais da mesa (até 2 por pessoa). Ela será embaralhada na partida!
              </p>
              <textarea
                rows={3}
                maxLength={140}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Ex.: Quem do casal quase perdeu o voo na última viagem?"
                className="w-full rounded-2xl bg-[#FFFDF7] border-2 border-[#181311] p-3 text-sm font-semibold text-[#181311] placeholder-[#9B8E82] focus:outline-none resize-none"
              />
              <button
                onClick={handleSendCustom}
                disabled={customText.trim().length < 8}
                className="btn-tactile w-full py-3 rounded-2xl bg-[#181311] text-[#FFFDF7] font-display font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Colocar no Baralho
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
