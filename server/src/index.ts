import http from 'http';
import os from 'os';
import path from 'path';
import fs from 'fs';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { RoomManager } from './game/RoomManager';
import {
  BotAddPartnerPayload,
  BotRemoveCouplePayload,
  CoupleCreatePayload,
  CoupleJoinPayload,
  GameEndEarlyPayload,
  NetworkInfoResponse,
  RoomAddCustomQuestionPayload,
  RoomCreatePayload,
  RoomJoinPayload,
  RoomReactionPayload,
  RoomUpdateConfigPayload,
  RoomWatchTvPayload,
  RoundRequestVetoPayload,
  RoundSetWagerPayload,
  RoundSubmitVotePayload,
  RoundUsePowerUpPayload,
  RoundVoteVetoPayload,
} from '../../shared/types';

const PORT = Number(process.env.PORT || 3001);

const app = express();
app.use(cors());
app.use(express.json());

function getLanUrls(port: number): string[] {
  const urls: string[] = [];
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    const list = interfaces[name];
    if (!list) continue;
    for (const info of list) {
      if (info.family === 'IPv4' && !info.internal) {
        urls.push(`http://${info.address}:${port}`);
      }
    }
  }
  return urls;
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/network-info', (_req, res) => {
  const body: NetworkInfoResponse = {
    port: PORT,
    lanUrls: getLanUrls(PORT),
  };
  res.json(body);
});

// Serve frontend build em produção (porta única)
const clientDistCandidates = [
  path.resolve(__dirname, '../../../../client/dist'),
  path.resolve(process.cwd(), 'client/dist'),
  path.resolve(process.cwd(), '../client/dist'),
];
const clientDist = clientDistCandidates.find((p) => fs.existsSync(path.join(p, 'index.html')));

if (clientDist) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const roomManager = new RoomManager(io);

io.on('connection', (socket) => {
  socket.on('room:create', (payload: RoomCreatePayload) => {
    roomManager.handleCreateRoom(
      socket.id,
      payload?.playerName,
      payload?.avatar,
      payload?.config,
      payload?.deviceId
    );
  });

  socket.on('room:join', (payload: RoomJoinPayload) => {
    roomManager.handleJoinRoom(
      socket.id,
      payload?.roomCode,
      payload?.playerName,
      payload?.avatar,
      payload?.sessionToken,
      payload?.deviceId
    );
  });

  socket.on('room:leave', () => {
    roomManager.handleLeaveRoom(socket.id);
  });

  socket.on('couple:create', (payload?: CoupleCreatePayload) => {
    roomManager.handleCreateCouple(socket.id, payload?.coupleName);
  });

  socket.on('couple:join', (payload: CoupleJoinPayload) => {
    roomManager.handleJoinCouple(socket.id, payload?.coupleId);
  });

  socket.on('couple:leave', () => {
    roomManager.handleLeaveCouple(socket.id);
  });

  socket.on('room:updateConfig', (payload: RoomUpdateConfigPayload) => {
    roomManager.handleUpdateConfig(socket.id, payload?.config ?? {});
  });

  socket.on('room:addCustomQuestion', (payload: RoomAddCustomQuestionPayload) => {
    roomManager.handleAddCustomQuestion(socket.id, payload?.text);
  });

  socket.on('room:watchTv', (payload: RoomWatchTvPayload) => {
    roomManager.handleWatchTv(socket.id, payload?.roomCode);
  });

  socket.on('bot:addPartner', (payload: BotAddPartnerPayload) => {
    roomManager.handleAddBotPartner(socket.id, payload?.coupleId);
  });

  socket.on('bot:addCouple', () => {
    roomManager.handleAddBotCouple(socket.id);
  });

  socket.on('bot:removeCouple', (payload: BotRemoveCouplePayload) => {
    roomManager.handleRemoveBotCouple(socket.id, payload?.coupleId);
  });

  socket.on('game:start', () => {
    roomManager.handleStartGame(socket.id);
  });

  socket.on('round:setWager', (payload: RoundSetWagerPayload) => {
    roomManager.handleSetWager(socket.id, Boolean(payload?.wager));
  });

  socket.on('round:submitVote', (payload: RoundSubmitVotePayload) => {
    roomManager.handleSubmitVote(socket.id, payload?.targetPlayerId);
  });

  socket.on('round:usePowerUp', (payload: RoundUsePowerUpPayload) => {
    roomManager.handleUsePowerUp(socket.id, payload?.type);
  });

  socket.on('round:requestVeto', (_payload?: RoundRequestVetoPayload) => {
    roomManager.handleRequestVeto(socket.id);
  });

  socket.on('round:voteVeto', (payload: RoundVoteVetoPayload) => {
    roomManager.handleVoteVeto(socket.id, Boolean(payload?.approve));
  });

  socket.on('round:nextPhase', () => {
    roomManager.handleNextPhase(socket.id);
  });

  socket.on('round:togglePause', () => {
    roomManager.handleTogglePauseReveal(socket.id);
  });

  socket.on('room:reaction', (payload: RoomReactionPayload) => {
    roomManager.handleReaction(socket.id, payload?.emoji);
  });

  socket.on('game:endEarly', (payload?: GameEndEarlyPayload) => {
    roomManager.handleEndGameEarly(socket.id, payload?.destination ?? 'podium');
  });

  socket.on('game:restart', () => {
    roomManager.handleRestartGame(socket.id);
  });

  socket.on('disconnect', () => {
    roomManager.handleDisconnect(socket.id);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const lanUrls = getLanUrls(PORT);
  console.log(`Sintonia de Casais server rodando em http://localhost:${PORT}`);
  if (lanUrls.length > 0) {
    console.log(`Acesso na rede Wi-Fi: ${lanUrls.join(', ')}`);
  }
});
