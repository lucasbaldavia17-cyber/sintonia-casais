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
import { keyStyle } from './lib/theme';

export default function App() {
  const game = useGameSocket();
  const sound = useSound();
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);

  const isInMatch = Boolean(
    game.room && game.room.state !== 'LOBBY' && game.room.state !== 'GAME_OVER'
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
    } catch {
      // ignore
    }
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
      {/* Barra superior durante a transmissão */}
      {isInMatch && game.room && !game.tvRoomCode && (
        <div
          className="shrink-0 z-30 safe-pt"
          style={{
            background: 'linear-gradient(180deg,#2E2218,#211811)',
            boxShadow: '0 1.5px 0 #0b0805, 0 8px 20px rgba(0,0,0,.5)',
          }}
        >
          <div className="max-w-lg mx-auto px-4 h-12 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex items-center gap-1.5">
                <span className="led led-red on blink" />
                <span className="t-wide text-[11px] uppercase text-[#F8F1DF]">No ar</span>
              </span>
              <span className="lcd lcd-flat px-2 py-1 t-mono text-[13px] leading-none tracking-[0.2em]">
                {game.room.code}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={sound.toggleMute}
                aria-label={sound.muted ? 'Ativar som' : 'Silenciar som'}
                className="key key-sm h-8 w-9"
                style={keyStyle('#E8DCC0')}
              >
                {sound.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {isHost && (
                <button
                  onClick={() => setConfirmEndOpen(true)}
                  className="key key-sm h-8 px-2.5 text-[11px] uppercase"
                  style={keyStyle('#E5472B')}
                >
                  <OctagonX className="w-3.5 h-3.5" />
                  <span>Encerrar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Som no pódio */}
      {game.room?.state === 'GAME_OVER' && !game.tvRoomCode && (
        <button
          onClick={sound.toggleMute}
          aria-label={sound.muted ? 'Ativar som' : 'Silenciar som'}
          className="key key-sm fixed top-3 right-3 z-40 h-8 w-9"
          style={keyStyle('#E8DCC0')}
        >
          {sound.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      )}

      {/* Confirmar encerramento */}
      {confirmEndOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setConfirmEndOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="faceplate screws w-full max-w-sm p-5 pt-7 text-center space-y-4"
          >
            <div
              className="lcd lcd-flat w-12 h-12 mx-auto grid place-items-center"
              style={{ borderRadius: 16 }}
            >
              <OctagonX className="w-6 h-6" />
            </div>

            <div>
              <h3 className="t-wide text-xl uppercase leading-tight">Sair do ar?</h3>
              <p className="text-xs text-[#5B4B3A] font-medium mt-1.5 leading-relaxed">
                Mostre o pódio com o placar atual ou volte ao lobby mantendo os casais.
              </p>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => handleEndEarly('podium')}
                className="key w-full py-3 text-sm uppercase"
                style={keyStyle('#FFB23F')}
              >
                <Trophy className="w-4 h-4" />
                Ver pódio agora
              </button>

              <button
                onClick={() => handleEndEarly('lobby')}
                className="key key-sm w-full py-2.5 text-xs"
                style={keyStyle('#E8DCC0')}
              >
                <RotateCcw className="w-4 h-4" />
                Voltar ao lobby
              </button>

              <button
                onClick={() => setConfirmEndOpen(false)}
                className="w-full py-1.5 text-[#5B4B3A] hover:text-[#1A130D] font-bold text-xs underline underline-offset-4 cursor-pointer"
              >
                Continuar jogando
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Aviso de erro */}
      {game.error && (
        <div className="fixed top-3 inset-x-4 z-50 flex justify-center pointer-events-none">
          <div
            className="pointer-events-auto max-w-sm w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#FFF8E8]"
            style={{
              background: 'linear-gradient(180deg,#F0583B,#C93A20)',
              boxShadow: '0 0 0 1.5px #0b0805, 0 6px 0 1.5px #6e1f10, 0 14px 24px rgba(0,0,0,.5)',
            }}
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{game.error}</span>
            <button onClick={game.clearError} className="p-0.5 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <ReactionOverlay reactions={game.reactions} />

      <main className="flex-1 min-h-0 w-full overflow-hidden">{renderScreen()}</main>
    </div>
  );
}
