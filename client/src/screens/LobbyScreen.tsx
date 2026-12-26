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
import { keyStyle } from '../lib/theme';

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
    <div className="h-full flex flex-col px-4 py-2.5 safe-pt safe-pb max-w-lg md:max-w-4xl mx-auto overflow-hidden gap-3">
      {/* Cabeçalho: visor do canal */}
      <header className="shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="lcd flex items-center gap-2.5 pl-3 pr-3.5 py-1.5">
            <span className="led led-amber on blink" />
            <div className="leading-none">
              <div className="t-mono text-[8.5px] opacity-70 tracking-widest">CANAL</div>
              <div className="t-mono text-[22px] tracking-[0.2em] mt-0.5">{room.code}</div>
            </div>
          </div>

          <button
            onClick={() => setShareOpen(true)}
            className="key key-sm h-10 px-3 text-xs"
            style={keyStyle('#FFB23F')}
            title="Convidar por QR Code"
          >
            <QrCode className="w-4 h-4" />
            <span>QR</span>
          </button>

          <button
            onClick={openTvMode}
            className="key key-sm h-10 px-3 text-xs"
            style={keyStyle('#E8DCC0')}
            title="Abrir telão / TV em nova aba"
          >
            <Tv className="w-4 h-4" />
            <span className="hidden sm:inline">TV</span>
          </button>
        </div>

        <button
          onClick={onLeaveRoom}
          className="key key-sm h-10 w-10 shrink-0"
          style={keyStyle('#E8DCC0')}
          title="Sair da sala"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Abas (mobile) */}
      <div className="shrink-0 md:hidden grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setMobileTab('couples')}
          data-pressed={mobileTab === 'couples'}
          className="key key-sm py-2 text-xs"
          style={keyStyle(mobileTab === 'couples' ? '#E5472B' : '#E8DCC0')}
        >
          <Heart className="w-3.5 h-3.5" />
          Duplas ({completeCouplesCount})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('rules')}
          data-pressed={mobileTab === 'rules'}
          className="key key-sm py-2 text-xs"
          style={keyStyle(mobileTab === 'rules' ? '#E5472B' : '#E8DCC0')}
        >
          <Settings2 className="w-3.5 h-3.5" />
          Programação
        </button>
      </div>

      {/* Área central */}
      <div className="flex-1 min-h-0 md:grid md:grid-cols-2 md:gap-4 flex flex-col">
        {/* Duplas */}
        <section
          className={`faceplate p-3.5 flex flex-col min-h-0 ${
            mobileTab === 'couples' ? 'flex-1' : 'hidden md:flex'
          }`}
        >
          <div className="shrink-0 flex items-center justify-between mb-2.5 gap-2">
            <div className="min-w-0">
              <span className="engrave block">Fila de entrada</span>
              <h3 className="t-wide text-lg uppercase leading-none mt-0.5">
                Duplas{' '}
                <span className="t-mono text-sm normal-case opacity-70">
                  {completeCouplesCount}/{Math.max(2, room.couples.length)}
                </span>
              </h3>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isHost && (
                <button
                  onClick={onAddBotCouple}
                  disabled={botCouplesCount >= 3 || room.couples.length >= 8}
                  className="key key-sm px-2.5 py-1.5 text-[11px]"
                  style={keyStyle('#BFD8F2')}
                  title="Adicionar dupla bot para teste rápido"
                >
                  <Bot className="w-3.5 h-3.5" />
                  Bot
                </button>
              )}
              {myCouple && (
                <button
                  onClick={onLeaveCouple}
                  className="text-[11px] font-extrabold text-[#C93A20] underline underline-offset-4 cursor-pointer"
                >
                  Sair da dupla
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5 pb-1">
            {room.couples.length === 0 && (
              <div
                className="rounded-2xl p-5 text-center text-sm font-semibold text-[#6A5A46]"
                style={{ background: '#DCCFB2', boxShadow: 'inset 0 2px 5px rgba(80,55,20,.35)' }}
              >
                Nenhuma dupla no estúdio ainda.
                <br />
                Crie a primeira logo abaixo.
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
                  className="rounded-2xl p-2.5"
                  style={{
                    background: isFull ? '#DCCFB2' : '#F0D9A0',
                    boxShadow: `inset 0 2px 5px rgba(80,55,20,.35), 0 1px 0 rgba(255,255,255,.65)${
                      isMine ? ', 0 0 0 2.5px #E5472B' : ''
                    }`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="t-wide text-[13px] uppercase truncate text-[#1A130D]">
                        {couple.name}
                      </span>
                      {couple.isBotCouple && (
                        <span className="px-1.5 py-0.5 rounded bg-[#1A130D] text-[#FFB23F] t-mono text-[9px]">
                          BOT
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="flex items-center gap-1 t-mono text-[10px] text-[#3d3124]">
                        <span className={`led on ${isFull ? 'led-lock' : 'led-amber'}`} />
                        {members.length}/2
                      </span>
                      {isHost && couple.isBotCouple && (
                        <button
                          onClick={() => onRemoveBotCouple(couple.id)}
                          className="p-1 rounded-md text-[#C93A20] hover:bg-black/5 cursor-pointer"
                          title="Remover dupla bot"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {members.map((m) => (
                        <span
                          key={m!.id}
                          className={`inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full text-[11.5px] font-bold ${
                            m!.isConnected
                              ? 'bg-[#F8F1DF] text-[#1A130D]'
                              : 'bg-[#CDBD9C] text-[#8A7861] line-through'
                          }`}
                          style={{ boxShadow: '0 0 0 1.5px rgba(26,19,13,.25)' }}
                        >
                          <span className="w-5 h-5 rounded-full grid place-items-center text-[13px] bg-white/70">
                            {m!.avatar}
                          </span>
                          <span>{m!.name}</span>
                          {m!.isHost && <Crown className="w-3 h-3 text-[#B8741B] fill-[#E7B04A]" />}
                        </span>
                      ))}
                      {!isFull && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold text-[#8A7861] border-[1.5px] border-dashed border-[#8A7861]">
                          vaga livre
                        </span>
                      )}
                    </div>

                    {!isFull && (
                      <div className="flex items-center gap-2 shrink-0">
                        {!isMine && (
                          <button
                            onClick={() => onJoinCouple(couple.id)}
                            className="key key-sm px-2.5 py-1 text-[11px]"
                            style={keyStyle('#FFB23F')}
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            Entrar
                          </button>
                        )}
                        {isHost && (
                          <button
                            onClick={() => onAddBotPartner(couple.id)}
                            className="key key-sm px-2 py-1 text-[11px]"
                            style={keyStyle('#BFD8F2')}
                            title="Completar vaga com Bot"
                          >
                            <Bot className="w-3.5 h-3.5" />
                            Par
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="shrink-0 mt-2.5 space-y-2.5">
            {!myCouple && room.couples.length < 8 && (
              <div className="flex gap-2.5">
                <input
                  type="text"
                  maxLength={24}
                  value={coupleName}
                  onChange={(e) => setCoupleName(e.target.value)}
                  placeholder="Nome da dupla (opcional)"
                  className="slot flex-1 min-w-0 px-3 py-2 text-[13px]"
                />
                <button
                  onClick={() => {
                    onCreateCouple(coupleName.trim() || undefined);
                    setCoupleName('');
                  }}
                  className="key key-sm px-3.5 py-2 text-xs shrink-0"
                  style={keyStyle('#2A9D96')}
                >
                  <Plus className="w-4 h-4" />
                  Criar
                </button>
              </div>
            )}

            {room.config.enableCustomQuestions && (
              <button
                type="button"
                onClick={() => setCustomOpen(true)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-extrabold text-[#1A130D] cursor-pointer transition hover:brightness-105"
                style={{
                  background: '#F0C75E',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.55), 0 0 0 1.5px #1A130D',
                  borderLeft: '5px dotted rgba(0,0,0,.25)',
                  borderRight: '5px dotted rgba(0,0,0,.25)',
                }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <MailPlus className="w-4 h-4" />
                  Caixa Secreta · enviar pergunta
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#1A130D] text-[#FFB23F] t-mono text-[10px]">
                  {room.customQuestionsCount}
                </span>
              </button>
            )}

            {unassignedPlayers.length > 0 && (
              <div className="pt-2 border-t border-[#1A130D]/15">
                <span className="engrave flex items-center gap-1 mb-1">
                  <Users className="w-3 h-3" /> Na espera ({unassignedPlayers.length})
                </span>
                <div className="flex flex-wrap gap-1">
                  {unassignedPlayers.map((p) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F8F1DF] text-[11px] font-bold text-[#1A130D]"
                      style={{ boxShadow: '0 0 0 1.5px rgba(26,19,13,.25)' }}
                    >
                      <span>{p.avatar}</span>
                      <span>{p.name}</span>
                      {p.isHost && <Crown className="w-3 h-3 text-[#B8741B] fill-[#E7B04A]" />}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Programação */}
        <section
          className={`faceplate p-3.5 flex flex-col min-h-0 ${
            mobileTab === 'rules' ? 'flex-1' : 'hidden md:flex'
          }`}
        >
          <div className="shrink-0 flex items-center justify-between mb-2.5">
            <div>
              <span className="engrave block">Mesa de som</span>
              <h3 className="t-wide text-lg uppercase leading-none mt-0.5">Programação</h3>
            </div>
            <span className="lcd lcd-flat px-2.5 py-1 t-mono text-[11px]">
              {room.config.totalRounds}R · {room.config.answerTimeSeconds}s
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

      {/* Botão principal */}
      <div className="shrink-0 pb-1">
        {isHost ? (
          <button
            onClick={onStartGame}
            disabled={!canStart}
            className="key w-full py-3.5 text-[15px] uppercase t-wide"
            style={keyStyle('#E5472B')}
          >
            <Play className="w-5 h-5 fill-current" />
            {canStart
              ? `Colocar no ar · ${completeCouplesCount} duplas`
              : 'Aguardando 2 duplas completas'}
          </button>
        ) : (
          <div className="lcd w-full py-3 text-center t-mono text-[12px] tracking-wide">
            <span className="blink">●</span> AGUARDANDO O HOST COLOCAR NO AR
          </div>
        )}
      </div>

      <QRShareModal open={shareOpen} onClose={() => setShareOpen(false)} roomCode={room.code} />

      {/* Caixa Secreta */}
      <AnimatePresence>
        {customOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
            onClick={() => setCustomOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, rotate: -1.5 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="faceplate screws w-full max-w-sm p-5 pt-7 space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="engrave block">Anônimo</span>
                  <h3 className="t-wide text-xl uppercase leading-none mt-0.5">Caixa Secreta</h3>
                </div>
                <button
                  onClick={() => setCustomOpen(false)}
                  className="key key-sm p-1.5"
                  style={keyStyle('#E8DCC0')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs font-medium text-[#5B4B3A]">
                Escreva uma pergunta sobre os casais (até 2 por pessoa). Ela entra no meio da
                transmissão sem ninguém saber quem mandou.
              </p>
              <textarea
                rows={3}
                maxLength={140}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Ex.: Quem do casal quase perdeu o voo na última viagem?"
                className="slot p-3 text-sm resize-none"
              />
              <button
                onClick={handleSendCustom}
                disabled={customText.trim().length < 8}
                className="key w-full py-3 text-sm uppercase t-wide"
                style={keyStyle('#1A130D', '#F8F1DF')}
              >
                <Send className="w-4 h-4" />
                Colocar na caixa
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
