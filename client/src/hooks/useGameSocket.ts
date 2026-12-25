import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  ErrorNotificationPayload,
  PublicRoomState,
  RoomConfig,
  RoomReactionEvent,
  RoomStateSyncPayload,
  SessionCreatedPayload,
} from '@shared/types';

const STORAGE_KEY = 'sintonia_casais_session_v1';

interface StoredSession {
  roomCode: string;
  playerId: string;
  sessionToken: string;
  playerName: string;
  avatar: string;
}

function readStoredSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed.roomCode || !parsed.sessionToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredSession(session: StoredSession | null): void {
  try {
    if (!session) {
      sessionStorage.removeItem(STORAGE_KEY);
    } else {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage quota / privacy errors
  }
}

export function useGameSocket() {
  const socketRef = useRef<Socket | null>(null);
  const clockOffsetRef = useRef<number>(0);
  const pendingProfileRef = useRef<{ name: string; avatar: string }>({ name: '', avatar: '😎' });

  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<PublicRoomState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [clockOffset, setClockOffset] = useState(0);
  const [reactions, setReactions] = useState<RoomReactionEvent[]>([]);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    const socket = io({
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 600,
    });
    socketRef.current = socket;

    const tryReconnectSession = () => {
      const stored = readStoredSession();
      if (stored && socket.connected) {
        pendingProfileRef.current = { name: stored.playerName, avatar: stored.avatar };
        socket.emit('room:join', {
          roomCode: stored.roomCode,
          playerName: stored.playerName,
          avatar: stored.avatar,
          sessionToken: stored.sessionToken,
        });
      }
    };

    socket.on('connect', () => {
      setConnected(true);
      tryReconnectSession();
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('session:created', (payload: SessionCreatedPayload) => {
      const offset = payload.serverTimeNow - Date.now();
      clockOffsetRef.current = offset;
      setClockOffset(offset);
      setPlayerId(payload.playerId);
      setError(null);
      saveStoredSession({
        roomCode: payload.roomCode,
        playerId: payload.playerId,
        sessionToken: payload.sessionToken,
        playerName: pendingProfileRef.current.name,
        avatar: pendingProfileRef.current.avatar,
      });

      // Atualiza URL sem reload para facilitar copiar o link da sala
      const url = new URL(window.location.href);
      url.searchParams.set('room', payload.roomCode);
      window.history.replaceState({}, '', url.toString());
    });

    socket.on('room:stateSync', (payload: RoomStateSyncPayload) => {
      const offset = payload.serverTimeNow - Date.now();
      clockOffsetRef.current = offset;
      setClockOffset(offset);
      setRoom(payload.room);
    });

    socket.on('room:reaction', (event: RoomReactionEvent) => {
      setReactions((prev) => [...prev.slice(-14), event]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((item) => item.id !== event.id));
      }, 2200);
    });

    socket.on('error:notification', (payload: ErrorNotificationPayload) => {
      if (payload.code === 'ROOM_NOT_FOUND') {
        const stored = readStoredSession();
        if (stored) {
          saveStoredSession(null);
          setRoom(null);
          setPlayerId(null);
        }
      }
      setError(payload.message);
    });

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (!socket.connected) {
          socket.connect();
        } else {
          tryReconnectSession();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const getServerNow = useCallback(() => Date.now() + clockOffsetRef.current, []);

  const createRoom = useCallback((playerName: string, avatar: string) => {
    pendingProfileRef.current = { name: playerName, avatar };
    setError(null);
    socketRef.current?.emit('room:create', { playerName, avatar });
  }, []);

  const joinRoom = useCallback((roomCode: string, playerName: string, avatar: string) => {
    pendingProfileRef.current = { name: playerName, avatar };
    setError(null);
    const stored = readStoredSession();
    const token =
      stored && stored.roomCode.toUpperCase() === roomCode.trim().toUpperCase()
        ? stored.sessionToken
        : undefined;
    socketRef.current?.emit('room:join', {
      roomCode: roomCode.trim().toUpperCase(),
      playerName,
      avatar,
      sessionToken: token,
    });
  }, []);

  const leaveRoomLocal = useCallback(() => {
    saveStoredSession(null);
    setRoom(null);
    setPlayerId(null);
    setError(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
    socketRef.current?.disconnect();
    socketRef.current?.connect();
  }, []);

  const createCouple = useCallback((coupleName?: string) => {
    socketRef.current?.emit('couple:create', { coupleName });
  }, []);

  const joinCouple = useCallback((coupleId: string) => {
    socketRef.current?.emit('couple:join', { coupleId });
  }, []);

  const leaveCouple = useCallback(() => {
    socketRef.current?.emit('couple:leave');
  }, []);

  const updateConfig = useCallback((config: Partial<RoomConfig>) => {
    socketRef.current?.emit('room:updateConfig', { config });
  }, []);

  const addBotPartner = useCallback((coupleId: string) => {
    socketRef.current?.emit('bot:addPartner', { coupleId });
  }, []);

  const addBotCouple = useCallback(() => {
    socketRef.current?.emit('bot:addCouple');
  }, []);

  const removeBotCouple = useCallback((coupleId: string) => {
    socketRef.current?.emit('bot:removeCouple', { coupleId });
  }, []);

  const startGame = useCallback(() => {
    socketRef.current?.emit('game:start');
  }, []);

  const setWager = useCallback((wager: boolean) => {
    socketRef.current?.emit('round:setWager', { wager });
  }, []);

  const submitVote = useCallback((targetPlayerId: string) => {
    socketRef.current?.emit('round:submitVote', { targetPlayerId });
  }, []);

  const nextPhase = useCallback(() => {
    socketRef.current?.emit('round:nextPhase');
  }, []);

  const togglePauseReveal = useCallback(() => {
    socketRef.current?.emit('round:togglePause');
  }, []);

  const sendReaction = useCallback((emoji: string) => {
    socketRef.current?.emit('room:reaction', { emoji });
  }, []);

  const endGameEarly = useCallback((destination: 'podium' | 'lobby' = 'podium') => {
    socketRef.current?.emit('game:endEarly', { destination });
  }, []);

  const restartGame = useCallback(() => {
    socketRef.current?.emit('game:restart');
  }, []);

  return {
    connected,
    room,
    playerId,
    error,
    clockOffset,
    reactions,
    getServerNow,
    clearError,
    createRoom,
    joinRoom,
    leaveRoomLocal,
    createCouple,
    joinCouple,
    leaveCouple,
    updateConfig,
    addBotPartner,
    addBotCouple,
    removeBotCouple,
    startGame,
    setWager,
    submitVote,
    nextPhase,
    togglePauseReveal,
    sendReaction,
    endGameEarly,
    restartGame,
  };
}
