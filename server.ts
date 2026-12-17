import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { RoomManager } from './src/server/roomManager.ts';
import type { ClientToServerMessage, ServerToClientMessage } from './src/game/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ClientMeta {
  ws: WebSocket;
  roomCode: string | null;
  playerId: string | null;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  const clients = new Set<ClientMeta>();

  const sendJson = (ws: WebSocket, msg: ServerToClientMessage) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  };

  const broadcastToRoom = (roomCode: string, msg: ServerToClientMessage, excludePlayerId?: string) => {
    const payload = JSON.stringify(msg);
    for (const c of clients) {
      if (c.roomCode === roomCode && c.ws.readyState === WebSocket.OPEN) {
        if (excludePlayerId && c.playerId === excludePlayerId) continue;
        c.ws.send(payload);
      }
    }
  };

  const sendToPlayer = (roomCode: string, playerId: string, msg: ServerToClientMessage) => {
    const payload = JSON.stringify(msg);
    for (const c of clients) {
      if (c.roomCode === roomCode && c.playerId === playerId && c.ws.readyState === WebSocket.OPEN) {
        c.ws.send(payload);
      }
    }
  };

  const roomManager = new RoomManager(broadcastToRoom, sendToPlayer);

  // Server-authoritative turn timeout loop
  const timeoutTicker = setInterval(() => {
    roomManager.tickTimeouts(Date.now());
  }, 1000);
  timeoutTicker.unref();

  wss.on('connection', (ws) => {
    const meta: ClientMeta = { ws, roomCode: null, playerId: null };
    clients.add(meta);
    sendJson(ws, { type: 'connected', serverTime: Date.now() });

    ws.on('message', (raw) => {
      let msg: ClientToServerMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientToServerMessage;
      } catch {
        sendJson(ws, { type: 'error', message: 'Invalid JSON payload.' });
        return;
      }

      switch (msg.type) {
        case 'create_room': {
          if (meta.roomCode && meta.playerId) {
            roomManager.leaveRoom(meta.roomCode, meta.playerId);
          }
          const created = roomManager.createRoom({
            playerName: msg.playerName,
            avatar: msg.avatar,
            settings: msg.settings,
            clientToken: msg.clientToken,
          });
          meta.roomCode = created.room.code;
          meta.playerId = created.playerId;
          sendJson(ws, {
            type: 'room_joined',
            playerId: created.playerId,
            clientToken: created.clientToken,
            room: created.room,
          });
          break;
        }

        case 'join_room': {
          if (meta.roomCode && meta.playerId) {
            roomManager.leaveRoom(meta.roomCode, meta.playerId);
          }
          const res = roomManager.joinRoom({
            code: msg.code,
            playerName: msg.playerName,
            avatar: msg.avatar,
            clientToken: msg.clientToken,
          });
          if (!res.ok) {
            sendJson(ws, { type: 'error', message: res.error });
            return;
          }
          meta.roomCode = res.room.code;
          meta.playerId = res.playerId;
          sendJson(ws, {
            type: 'room_joined',
            playerId: res.playerId,
            clientToken: res.clientToken,
            room: res.room,
          });
          break;
        }

        case 'quick_match': {
          if (meta.roomCode && meta.playerId) {
            roomManager.leaveRoom(meta.roomCode, meta.playerId);
          }
          const res = roomManager.quickMatch({
            playerName: msg.playerName,
            avatar: msg.avatar,
            mode: msg.mode,
            mapTheme: msg.mapTheme,
            randomWeather: msg.randomWeather,
            clientToken: msg.clientToken,
          });
          meta.roomCode = res.room.code;
          meta.playerId = res.playerId;
          sendJson(ws, {
            type: 'room_joined',
            playerId: res.playerId,
            clientToken: res.clientToken,
            room: res.room,
          });
          break;
        }

        case 'reconnect': {
          const res = roomManager.reconnect({
            code: msg.code,
            clientToken: msg.clientToken,
          });
          if (!res.ok) {
            sendJson(ws, { type: 'error', message: res.error });
            return;
          }
          meta.roomCode = res.room.code;
          meta.playerId = res.playerId;
          sendJson(ws, {
            type: 'room_joined',
            playerId: res.playerId,
            clientToken: msg.clientToken,
            room: res.room,
          });
          break;
        }

        case 'update_avatar':
          if (meta.roomCode && meta.playerId) {
            roomManager.updateAvatar(meta.roomCode, meta.playerId, msg.avatar, msg.playerName);
          }
          break;

        case 'toggle_ready':
          if (meta.roomCode && meta.playerId) {
            roomManager.toggleReady(meta.roomCode, meta.playerId);
          }
          break;

        case 'update_settings':
          if (meta.roomCode && meta.playerId) {
            roomManager.updateSettings(meta.roomCode, meta.playerId, msg.settings);
          }
          break;

        case 'add_bot':
          if (meta.roomCode && meta.playerId) {
            roomManager.addBot(meta.roomCode, meta.playerId, msg.count);
          }
          break;

        case 'remove_bot':
          if (meta.roomCode && meta.playerId) {
            roomManager.removeBot(meta.roomCode, meta.playerId, msg.botId);
          }
          break;

        case 'kick_player':
          if (meta.roomCode && meta.playerId) {
            roomManager.kickPlayer(meta.roomCode, meta.playerId, msg.playerId);
          }
          break;

        case 'start_match':
          if (meta.roomCode && meta.playerId) {
            const res = roomManager.startMatch(meta.roomCode, meta.playerId);
            if (!res.ok && res.error) {
              sendJson(ws, { type: 'error', message: res.error });
            }
          }
          break;

        case 'lobby_move':
          if (meta.roomCode && meta.playerId) {
            roomManager.moveLobbyPlayer(meta.roomCode, meta.playerId, msg.x, msg.z, msg.rotY);
          }
          break;

        case 'send_emote':
          if (meta.roomCode && meta.playerId) {
            roomManager.sendEmote(meta.roomCode, meta.playerId, msg.emote);
          }
          break;

        case 'send_chat':
          if (meta.roomCode && meta.playerId) {
            roomManager.sendChat(meta.roomCode, meta.playerId, msg.text);
          }
          break;

        case 'roll_dice':
          if (meta.roomCode && meta.playerId) {
            const res = roomManager.rollDice(meta.roomCode, meta.playerId);
            if (!res.ok && res.error) {
              sendJson(ws, { type: 'error', message: res.error });
            }
          }
          break;

        case 'pick_wild_card':
          if (meta.roomCode && meta.playerId) {
            roomManager.pickWildCard(meta.roomCode, meta.playerId, msg.index);
          }
          break;

        case 'dismiss_wild_card':
          if (meta.roomCode && meta.playerId) {
            roomManager.dismissWildCard(meta.roomCode, meta.playerId);
          }
          break;

        case 'pick_double_dice':
          if (meta.roomCode && meta.playerId) {
            roomManager.pickDoubleDice(meta.roomCode, meta.playerId, msg.choice);
          }
          break;

        case 'pick_swap_target':
          if (meta.roomCode && meta.playerId) {
            roomManager.pickSwapTarget(meta.roomCode, meta.playerId, msg.targetPlayerId);
          }
          break;

        case 'play_again':
          if (meta.roomCode && meta.playerId) {
            roomManager.playAgain(meta.roomCode, meta.playerId);
          }
          break;

        case 'leave_room':
          if (meta.roomCode && meta.playerId) {
            const oldCode = meta.roomCode;
            const oldPlayerId = meta.playerId;
            meta.roomCode = null;
            meta.playerId = null;
            roomManager.leaveRoom(oldCode, oldPlayerId);
          }
          break;
      }
    });

    ws.on('close', () => {
      clients.delete(meta);
      if (meta.roomCode && meta.playerId) {
        roomManager.handleDisconnect(meta.roomCode, meta.playerId);
      }
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: Date.now() });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: roomManager.getPublicRooms() });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  server.listen(port, '0.0.0.0', () => {
    console.log(`Snakes & Ladders: Wild server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
