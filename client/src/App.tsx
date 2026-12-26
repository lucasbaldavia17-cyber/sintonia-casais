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
      {/* Barra superior sólida durante partida ativa */}
      {isInMatch && game.room && !game.tvRoomCode && (
        <div className="shrink-0 z-30 bg-[#FFFDF7] border-b-[2.5px] border-[#181311] safe-pt">
          <div className="max-w-lg mx-auto px-4 h-12 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-widest uppercase text-[#5C524B]">
              Mesa
              <span className="font-mono-num text-sm px-2 py-0.5 rounded-md bg-[#F4A21D] border-2 border-[#181311] text-[#181311]">
                {game.room.code}
              </span>
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={sound.toggleMute}
                aria-label={sound.muted ? 'Ativar som' : 'Silenciar som'}
                className="btn-tactile p-1.5 rounded-lg bg-[#F5EFE4] text-[#181311] cursor-pointer"
              >
                {sound.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {isHost && (
                <button
                  onClick={() => setConfirmEndOpen(true)}
                  className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E63946] text-[#FFFDF7] text-xs font-extrabold cursor-pointer"
                >
                  <OctagonX className="w-3.5 h-3.5" />
                  <span>Encerrar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Botão flutuante de som no Pódio */}
      {game.room?.state === 'GAME_OVER' && !game.tvRoomCode && (
        <button
          onClick={sound.toggleMute}
          aria-label={sound.muted ? 'Ativar som' : 'Silenciar som'}
          className="btn-tactile fixed top-3 right-3 z-40 p-2 rounded-xl bg-[#FFFDF7] text-[#181311] cursor-pointer"
        >
          {sound.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      )}

      {/* Modal de confirmação para encerrar antes */}
      {confirmEndOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181311]/70 p-4"
          onClick={() => setConfirmEndOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="card-surface w-full max-w-sm rounded-3xl p-5 text-center space-y-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#E63946] border-2 border-[#181311] shadow-[3px_3px_0_#181311] flex items-center justify-center mx-auto">
              <OctagonX className="w-6 h-6 text-[#FFFDF7]" />
            </div>

            <div>
              <h3 className="font-editorial text-2xl font-black text-[#181311]">
                Encerrar a partida?
              </h3>
              <p className="text-xs text-[#5C524B] font-medium mt-1 leading-relaxed">
                Mostre o pódio final com o placar atual ou volte ao Lobby mantendo os casais.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                onClick={() => handleEndEarly('podium')}
                className="btn-tactile-lg w-full py-3 rounded-2xl bg-[#F4A21D] text-[#181311] font-display font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trophy className="w-4 h-4" />
                Ver Pódio Agora
              </button>

              <button
                onClick={() => handleEndEarly('lobby')}
                className="btn-tactile w-full py-2.5 rounded-2xl bg-[#F5EFE4] text-[#181311] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Voltar ao Lobby
              </button>

              <button
                onClick={() => setConfirmEndOpen(false)}
                className="w-full py-2 text-[#5C524B] hover:text-[#181311] font-bold text-sm transition cursor-pointer"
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
          <div className="pointer-events-auto max-w-sm w-full flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#E63946] border-2 border-[#181311] shadow-[4px_4px_0_#181311] text-[#FFFDF7] text-xs font-extrabold">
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
