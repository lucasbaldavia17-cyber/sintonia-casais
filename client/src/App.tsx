import { useEffect, useState } from 'react';
import { Volume2, VolumeX, AlertCircle, X, OctagonX, Trophy, RotateCcw } from 'lucide-react';
import { useGameSocket } from './hooks/useGameSocket';
import { useSound } from './hooks/useSound';
import { useWakeLock } from './hooks/useWakeLock';
import { HomeScreen } from './screens/HomeScreen';
import { LobbyScreen } from './screens/LobbyScreen';
import { RoundIntroScreen } from './screens/RoundIntroScreen';
import { WagerScreen } from './screens/WagerScreen';
import { QuestionScreen } from './screens/QuestionScreen';
import { RevealScreen } from './screens/RevealScreen';
import { TableVetoScreen } from './screens/TableVetoScreen';
import { LeaderboardScreen } from './screens/LeaderboardScreen';
import { GameOverScreen } from './screens/GameOverScreen';
import { TvScreen } from './screens/TvScreen';
import { ReactionOverlay } from './components/ReactionOverlay';

export default function App() {
  const game = useGameSocket();
  const sound = useSound();
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);

  const isInMatch = Boolean(
    game.room &&
      game.room.state !== 'LOBBY' &&
      game.room.state !== 'GAME_OVER'
  );
  const isActiveMatch = Boolean(game.room && game.room.state !== 'LOBBY');
  const me = game.room?.players.find((p) => p.id === game.playerId) ?? null;
  const isHost = Boolean(me?.isHost);

  useWakeLock(isActiveMatch || Boolean(game.tvRoomCode));

  // Conecta automaticamente no Modo TV se ?tv=XXXX estiver na URL
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tvCode = (params.get('tv') || '').trim().toUpperCase();
      if (tvCode.length >= 4 && game.connected && !game.tvRoomCode) {
        game.watchTv(tvCode);
      }
    } catch {}
  }, [game.connected, game.tvRoomCode, game.watchTv]);

  useEffect(() => {
    if (!isInMatch) setConfirmEndOpen(false);
  }, [isInMatch]);

  useEffect(() => {
    if (!game.error) return;
    const t = setTimeout(() => game.clearError(), 4000);
    return () => clearTimeout(t);
  }, [game.error, game.clearError]);

  const handleEndEarly = (destination: 'podium' | 'lobby') => {
    setConfirmEndOpen(false);
    game.endGameEarly(destination);
  };

  const renderScreen = () => {
    if (game.tvRoomCode && game.room) {
      return <TvScreen room={game.room} getServerNow={game.getServerNow} />;
    }

    if (!game.room || !game.playerId) {
      return (
        <HomeScreen
          connected={game.connected}
          onCreateRoom={game.createRoom}
          onJoinRoom={game.joinRoom}
        />
      );
    }

    switch (game.room.state) {
      case 'LOBBY':
        return (
          <LobbyScreen
            room={game.room}
            playerId={game.playerId}
            onCreateCouple={game.createCouple}
            onJoinCouple={game.joinCouple}
            onLeaveCouple={game.leaveCouple}
            onUpdateConfig={game.updateConfig}
            onAddCustomQuestion={game.addCustomQuestion}
            onAddBotPartner={game.addBotPartner}
            onAddBotCouple={game.addBotCouple}
            onRemoveBotCouple={game.removeBotCouple}
            onStartGame={game.startGame}
            onLeaveRoom={game.leaveRoomLocal}
          />
        );
      case 'ROUND_INTRO':
        return <RoundIntroScreen room={game.room} onIntroSound={sound.playIntro} />;
      case 'WAGER':
        return (
          <WagerScreen
            room={game.room}
            playerId={game.playerId}
            getServerNow={game.getServerNow}
            onSetWager={game.setWager}
          />
        );
      case 'ANSWERING':
        return (
          <QuestionScreen
            room={game.room}
            playerId={game.playerId}
            getServerNow={game.getServerNow}
            onVote={game.submitVote}
            onUsePowerUp={game.usePowerUp}
            onLockSound={sound.playLockIn}
            onTickSound={sound.playTick}
          />
        );
      case 'REVEAL_SEQUENCE':
        return (
          <RevealScreen
            room={game.room}
            playerId={game.playerId}
            getServerNow={game.getServerNow}
            onSkip={game.nextPhase}
            onTogglePause={game.togglePauseReveal}
            onRequestVeto={game.requestVeto}
            onReaction={game.sendReaction}
            onMatchSound={sound.playMatch}
            onMissSound={sound.playMiss}
          />
        );
      case 'TABLE_VETO':
        return (
          <TableVetoScreen
            room={game.room}
            playerId={game.playerId}
            getServerNow={game.getServerNow}
            onVoteVeto={game.voteVeto}
            onReaction={game.sendReaction}
          />
        );
      case 'LEADERBOARD':
        return (
          <LeaderboardScreen
            room={game.room}
            playerId={game.playerId}
            getServerNow={game.getServerNow}
            onNextPhase={game.nextPhase}
            onReaction={game.sendReaction}
          />
        );
      case 'GAME_OVER':
        return (
          <GameOverScreen
            room={game.room}
            playerId={game.playerId}
            onRestart={game.restartGame}
            onFanfareSound={sound.playFanfare}
          />
        );
    }
  };

  return (
    <div className="relative h-[100dvh] w-full flex flex-col overflow-hidden">
      {/* Barra superior durante partida ativa (exceto Modo TV) */}
      {isInMatch && game.room && !game.tvRoomCode && (
        <div className="shrink-0 z-30 bg-[#0B0D17]/80 backdrop-blur-md border-b border-white/10 safe-pt">
          <div className="max-w-lg mx-auto px-4 h-11 flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold tracking-widest uppercase text-slate-300">
              Sala <span className="text-white font-display text-sm">{game.room.code}</span>
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={sound.toggleMute}
                aria-label={sound.muted ? 'Ativar som' : 'Silenciar som'}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 active:scale-95 transition cursor-pointer"
              >
                {sound.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {isHost && (
                <button
                  onClick={() => setConfirmEndOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/45 text-rose-200 text-xs font-bold hover:bg-rose-500/30 active:scale-95 transition cursor-pointer"
                >
                  <OctagonX className="w-3.5 h-3.5" />
                  <span>Encerrar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Botão flutuante de áudio apenas fora da partida ativa e do Lobby */}
      {game.room?.state === 'GAME_OVER' && (
        <button
          onClick={sound.toggleMute}
          aria-label={sound.muted ? 'Ativar som' : 'Silenciar som'}
          className="fixed bottom-4 left-4 z-40 p-2.5 rounded-full bg-black/45 border border-white/15 text-slate-200 backdrop-blur-md hover:bg-black/60 active:scale-95 transition cursor-pointer"
        >
          {sound.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      )}

      {/* Modal de confirmação para encerrar partida antes */}
      {confirmEndOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setConfirmEndOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-card w-full max-w-sm rounded-3xl p-6 text-center space-y-4 border-rose-400/30"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center mx-auto">
              <OctagonX className="w-6 h-6 text-rose-300" />
            </div>

            <div>
              <h3 className="font-display text-2xl font-extrabold text-white">
                Encerrar partida agora?
              </h3>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                Escolha se quer mostrar o pódio final com o placar atual ou voltar direto ao Lobby mantendo os casais.
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                onClick={() => handleEndEarly('podium')}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-pink-500 text-white font-display font-extrabold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
              >
                <Trophy className="w-4 h-4" />
                Ver Pódio Agora
              </button>

              <button
                onClick={() => handleEndEarly('lobby')}
                className="w-full py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Voltar ao Lobby
              </button>

              <button
                onClick={() => setConfirmEndOpen(false)}
                className="w-full py-2.5 rounded-xl text-slate-300 hover:text-white font-semibold text-sm transition cursor-pointer"
              >
                Continuar Jogando
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast de erro */}
      {game.error && (
        <div className="fixed top-4 inset-x-4 z-50 flex justify-center pointer-events-none">
          <div className="pointer-events-auto max-w-sm w-full flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-rose-600/95 border border-rose-300/50 text-white text-xs font-bold shadow-2xl">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{game.error}</span>
            <button onClick={game.clearError} className="p-0.5 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <ReactionOverlay reactions={game.reactions} />

      <main className="flex-1 min-h-0 w-full overflow-hidden">
        {renderScreen()}
      </main>
    </div>
  );
}
