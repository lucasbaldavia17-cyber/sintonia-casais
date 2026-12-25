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

const DEVICE_ID_KEY = 'sintonia_casais_device_id_v1';
const STORAGE_KEY = 'sintonia_casais_session_v2';
export const PROFILE_STORAGE_KEY = 'sintonia_casais_profile_v1';

interface StoredSession {
  roomCode: string;
  playerId: string;
  sessionToken: string;
  playerName: string;
  avatar: string;
}

export interface StoredProfile {
  playerName: string;
  avatar: string;
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

export function readStoredProfile(): StoredProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredProfile;
    if (!parsed || typeof parsed.playerName !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredProfile(profile: StoredProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

function readStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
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
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage quota / privacy errors
  }
}

function getRoomCodeFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = (params.get('room') || '').trim().toUpperCase();
    return code.length >= 4 ? code : null;
  } catch {
    return null;
  }
}

export function useGameSocket() {
  const socketRef = useRef<Socket | null>(null);
  const clockOffsetRef = useRef<number>(0);
  const deviceIdRef = useRef<string>(getOrCreateDeviceId());
  const pendingProfileRef = useRef<{ name: string; avatar: string }>({ name: '', avatar: '😎' });
  const replacedRef = useRef<boolean>(false);

  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<PublicRoomState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [clockOffset, setClockOffset] = useState(0);
  const [reactions, setReactions] = useState<RoomReactionEvent[]>([]);
  const [tvRoomCode, setTvRoomCode] = useState<string | null>(null);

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
      if (replacedRef.current) return;
      const stored = readStoredSession();
      if (!stored || !socket.connected) return;

      // Se a URL aponta explicitamente para outra sala, não força reconexão na sala antiga
      const urlRoom = getRoomCodeFromUrl();
      if (urlRoom && urlRoom !== stored.roomCode.toUpperCase()) {
        return;
      }

      pendingProfileRef.current = { name: stored.playerName, avatar: stored.avatar };
      socket.emit('room:join', {
        roomCode: stored.roomCode,
        playerName: stored.playerName,
        avatar: stored.avatar,
        deviceId: deviceIdRef.current,
        sessionToken: stored.sessionToken,
      });
    };

    socket.on('connect', () => {
      setConnected(true);
      tryReconnectSession();
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('session:created', (payload: SessionCreatedPayload) => {
      replacedRef.current = false;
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
      if (pendingProfileRef.current.name) {
        saveStoredProfile({
          playerName: pendingProfileRef.current.name,
          avatar: pendingProfileRef.current.avatar,
        });
      }

      // Atualiza URL sem reload para facilitar copiar o link da sala
      const url = new URL(window.location.href);
      url.searchParams.set('room', payload.roomCode);
      window.history.replaceState({}, '', url.toString());
    });

    socket.on('session:replaced', (payload: { message?: string }) => {
      // Limpa apenas o estado local desta aba antiga, preservando o localStorage da aba nova
      replacedRef.current = true;
      setRoom(null);
      setPlayerId(null);
      setError(payload?.message || 'Este dispositivo entrou na sala em outra aba.');
    });

    socket.on('tv:connected', (payload: { roomCode: string; serverTimeNow: number }) => {
      const offset = payload.serverTimeNow - Date.now();
      clockOffsetRef.current = offset;
      setClockOffset(offset);
      setTvRoomCode(payload.roomCode);
      setError(null);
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
      if (document.visibilityState === 'visible' && !replacedRef.current) {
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

  const createRoom = useCallback(
    (playerName: string, avatar: string, config?: Partial<RoomConfig>) => {
      replacedRef.current = false;
      pendingProfileRef.current = { name: playerName, avatar };
      saveStoredProfile({ playerName, avatar });
      setError(null);
      socketRef.current?.emit('room:create', {
        playerName,
        avatar,
        deviceId: deviceIdRef.current,
        config,
      });
    },
    []
  );

  const joinRoom = useCallback((roomCode: string, playerName: string, avatar: string) => {
    replacedRef.current = false;
    pendingProfileRef.current = { name: playerName, avatar };
    saveStoredProfile({ playerName, avatar });
    setError(null);
    const normalizedCode = roomCode.trim().toUpperCase();
    const stored = readStoredSession();
    const token =
      stored && stored.roomCode.toUpperCase() === normalizedCode
        ? stored.sessionToken
        : undefined;
    socketRef.current?.emit('room:join', {
      roomCode: normalizedCode,
      playerName,
      avatar,
      deviceId: deviceIdRef.current,
      sessionToken: token,
    });
  }, []);

  const leaveRoomLocal = useCallback(() => {
    socketRef.current?.emit('room:leave');
    replacedRef.current = false;
    saveStoredSession(null);
    setRoom(null);
    setPlayerId(null);
    setError(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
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

  const watchTv = useCallback((roomCode: string) => {
    setError(null);
    socketRef.current?.emit('room:watchTv', { roomCode: roomCode.trim().toUpperCase() });
  }, []);

  const addCustomQuestion = useCallback((text: string) => {
    socketRef.current?.emit('room:addCustomQuestion', { text });
  }, []);

  const usePowerUp = useCallback((type: 'SHIELD' | 'DOUBLE') => {
    socketRef.current?.emit('round:usePowerUp', { type });
  }, []);

  const requestVeto = useCallback(() => {
    socketRef.current?.emit('round:requestVeto', {});
  }, []);

  const voteVeto = useCallback((approve: boolean) => {
    socketRef.current?.emit('round:voteVeto', { approve });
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
    tvRoomCode,
    getServerNow,
    clearError,
    createRoom,
    joinRoom,
    watchTv,
    leaveRoomLocal,
    createCouple,
    joinCouple,
    leaveCouple,
    updateConfig,
    addCustomQuestion,
    addBotPartner,
    addBotCouple,
    removeBotCouple,
    startGame,
    setWager,
    submitVote,
    usePowerUp,
    requestVeto,
    voteVeto,
    nextPhase,
    togglePauseReveal,
    sendReaction,
    endGameEarly,
    restartGame,
  };
}
