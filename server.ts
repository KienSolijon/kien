import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { RoomManager } from './src/server/roomManager.ts';
import { SocialManager, type LivePresenceMeta } from './src/server/socialManager.ts';
import {
  DEFAULT_AVATAR,
  type ClientToServerMessage,
  type ServerToClientMessage,
} from './src/game/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ClientMeta {
  ws: WebSocket;
  roomCode: string | null;
  playerId: string | null;
  accountId: string | null;
  clientToken: string | null;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  const clients = new Set<ClientMeta>();
  const socialManager = new SocialManager();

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

  const sendToAccount = (accountId: string, msg: ServerToClientMessage) => {
    const payload = JSON.stringify(msg);
    for (const c of clients) {
      if (c.accountId === accountId && c.ws.readyState === WebSocket.OPEN) {
        c.ws.send(payload);
      }
    }
  };

  const getLivePresence = (): LivePresenceMeta[] => {
    const list: LivePresenceMeta[] = [];
    for (const c of clients) {
      if (!c.accountId || c.ws.readyState !== WebSocket.OPEN) continue;
      list.push({
        accountId: c.accountId,
        clientToken: c.clientToken || '',
        roomCode: c.roomCode,
        playerId: c.playerId,
      });
    }
    return list;
  };

  const sendSocialStateToAccount = (accountId: string) => {
    const live = getLivePresence();
    const state = socialManager.buildSocialStateFor(accountId, live, (code) =>
      roomManager.getRoom(code)
    );
    sendToAccount(accountId, {
      type: 'social_state',
      ...state,
    });
  };

  const broadcastSocialState = () => {
    const live = getLivePresence();
    const seen = new Set<string>();
    for (const c of clients) {
      if (!c.accountId || c.ws.readyState !== WebSocket.OPEN) continue;
      if (!seen.has(c.accountId)) {
        seen.add(c.accountId);
        const state = socialManager.buildSocialStateFor(c.accountId, live, (code) =>
          roomManager.getRoom(code)
        );
        sendToAccount(c.accountId, {
          type: 'social_state',
          ...state,
        });
      }
    }
  };

  const roomManager = new RoomManager(broadcastToRoom, sendToPlayer, {
    onMatchFinished: (_room, players, winnerId) => {
      socialManager.recordMatchStats(players, winnerId);
      broadcastSocialState();
    },
    onSpectatorPromoted: (roomCode, oldSpecId, newPlayerId, clientToken, room) => {
      for (const c of clients) {
        if (c.roomCode === roomCode && c.playerId === oldSpecId && c.ws.readyState === WebSocket.OPEN) {
          c.playerId = newPlayerId;
          c.clientToken = clientToken;
          sendJson(c.ws, {
            type: 'room_joined',
            playerId: newPlayerId,
            clientToken,
            room,
            isSpectator: false,
          });
          sendJson(c.ws, {
            type: 'social_notice',
            level: 'success',
            message: 'Moved into the active lobby for the next match!',
          });
        }
      }
      broadcastSocialState();
    },
  });

  // Server-authoritative turn timeout loop
  const timeoutTicker = setInterval(() => {
    roomManager.tickTimeouts(Date.now());
  }, 1000);
  timeoutTicker.unref();

  wss.on('connection', (ws) => {
    const meta: ClientMeta = {
      ws,
      roomCode: null,
      playerId: null,
      accountId: null,
      clientToken: null,
    };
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
        case 'register_presence': {
          const prevAccountId = meta.accountId;
          meta.accountId = msg.accountId || meta.accountId;
          meta.clientToken = msg.clientToken || meta.clientToken;
          if (meta.accountId) {
            const guestToMigrate =
              msg.previousGuestId ||
              (prevAccountId && prevAccountId.startsWith('guest_') && prevAccountId !== meta.accountId
                ? prevAccountId
                : undefined);
            socialManager.registerPresence({
              accountId: meta.accountId,
              previousGuestId: guestToMigrate,
              displayName: msg.displayName,
              friendCode: msg.friendCode,
              avatar: msg.avatar,
              wins: msg.wins,
              gamesPlayed: msg.gamesPlayed,
              savedFriendIds: msg.savedFriendIds,
            });
            broadcastSocialState();
          }
          break;
        }

        case 'create_room': {
          if (meta.roomCode && meta.playerId) {
            const oldCode = meta.roomCode;
            roomManager.leaveRoom(oldCode, meta.playerId);
            if (!roomManager.getRoom(oldCode)) socialManager.clearInvitesForRoom(oldCode);
          }
          const created = roomManager.createRoom({
            playerName: msg.playerName,
            avatar: msg.avatar,
            settings: msg.settings,
            clientToken: msg.clientToken,
            accountId: msg.accountId ?? meta.accountId ?? undefined,
          });
          meta.roomCode = created.room.code;
          meta.playerId = created.playerId;
          meta.clientToken = created.clientToken;
          if (msg.accountId) meta.accountId = msg.accountId;
          sendJson(ws, {
            type: 'room_joined',
            playerId: created.playerId,
            clientToken: created.clientToken,
            room: created.room,
            isSpectator: false,
          });
          broadcastSocialState();
          break;
        }

        case 'join_room': {
          const targetCode = (msg.code || '').trim().toUpperCase();
          if (meta.roomCode && meta.playerId && meta.roomCode !== targetCode) {
            const oldCode = meta.roomCode;
            roomManager.leaveRoom(oldCode, meta.playerId);
            if (!roomManager.getRoom(oldCode)) socialManager.clearInvitesForRoom(oldCode);
          }
          const res = roomManager.joinRoom({
            code: targetCode,
            playerName: msg.playerName,
            avatar: msg.avatar,
            clientToken: msg.clientToken,
            accountId: msg.accountId ?? meta.accountId ?? undefined,
          });
          if (!res.ok) {
            sendJson(ws, { type: 'error', message: res.error });
            return;
          }
          meta.roomCode = res.room.code;
          meta.playerId = res.playerId;
          meta.clientToken = res.clientToken;
          if (msg.accountId) meta.accountId = msg.accountId;
          sendJson(ws, {
            type: 'room_joined',
            playerId: res.playerId,
            clientToken: res.clientToken,
            room: res.room,
            isSpectator: false,
          });
          broadcastSocialState();
          break;
        }

        case 'spectate_room': {
          const targetCode = (msg.code || '').trim().toUpperCase();
          if (meta.roomCode && meta.playerId && meta.roomCode !== targetCode) {
            const oldCode = meta.roomCode;
            roomManager.leaveRoom(oldCode, meta.playerId);
            if (!roomManager.getRoom(oldCode)) socialManager.clearInvitesForRoom(oldCode);
          }
          const res = roomManager.spectateRoom({
            code: targetCode,
            playerName: msg.playerName,
            avatar: msg.avatar,
            clientToken: msg.clientToken,
            accountId: msg.accountId ?? meta.accountId ?? undefined,
            queueForNext: msg.queueForNext,
          });
          if (!res.ok) {
            sendJson(ws, { type: 'error', message: res.error });
            return;
          }
          meta.roomCode = res.room.code;
          meta.playerId = res.playerId;
          meta.clientToken = res.clientToken;
          if (msg.accountId) meta.accountId = msg.accountId;
          sendJson(ws, {
            type: 'room_joined',
            playerId: res.playerId,
            clientToken: res.clientToken,
            room: res.room,
            isSpectator: res.isSpectator,
          });
          broadcastSocialState();
          break;
        }

        case 'queue_next_match':
          if (meta.roomCode && meta.playerId) {
            roomManager.queueNextMatch(meta.roomCode, meta.playerId, msg.queued);
          }
          break;

        case 'quick_match': {
          if (meta.roomCode && meta.playerId) {
            const oldCode = meta.roomCode;
            roomManager.leaveRoom(oldCode, meta.playerId);
            if (!roomManager.getRoom(oldCode)) socialManager.clearInvitesForRoom(oldCode);
          }
          const res = roomManager.quickMatch({
            playerName: msg.playerName,
            avatar: msg.avatar,
            mode: msg.mode,
            mapTheme: msg.mapTheme,
            randomWeather: msg.randomWeather,
            clientToken: msg.clientToken,
            accountId: msg.accountId ?? meta.accountId ?? undefined,
          });
          meta.roomCode = res.room.code;
          meta.playerId = res.playerId;
          meta.clientToken = res.clientToken;
          if (msg.accountId) meta.accountId = msg.accountId;
          sendJson(ws, {
            type: 'room_joined',
            playerId: res.playerId,
            clientToken: res.clientToken,
            room: res.room,
            isSpectator: false,
          });
          broadcastSocialState();
          break;
        }

        case 'reconnect': {
          const res = roomManager.reconnect({
            code: msg.code,
            clientToken: msg.clientToken,
            accountId: msg.accountId ?? meta.accountId ?? undefined,
          });
          if (!res.ok) {
            sendJson(ws, { type: 'error', message: res.error });
            return;
          }
          meta.roomCode = res.room.code;
          meta.playerId = res.playerId;
          meta.clientToken = msg.clientToken;
          if (msg.accountId) meta.accountId = msg.accountId;
          sendJson(ws, {
            type: 'room_joined',
            playerId: res.playerId,
            clientToken: msg.clientToken,
            room: res.room,
            isSpectator: res.isSpectator,
          });
          broadcastSocialState();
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
            } else {
              broadcastSocialState();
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
            broadcastSocialState();
          }
          break;

        case 'leave_room':
          if (meta.roomCode && meta.playerId) {
            const oldCode = meta.roomCode;
            const oldPlayerId = meta.playerId;
            meta.roomCode = null;
            meta.playerId = null;
            roomManager.leaveRoom(oldCode, oldPlayerId);
            if (!roomManager.getRoom(oldCode)) socialManager.clearInvitesForRoom(oldCode);
            broadcastSocialState();
          }
          break;

        case 'send_friend_request': {
          if (!meta.accountId) {
            sendJson(ws, { type: 'social_notice', level: 'error', message: 'Still connecting profile...' });
            return;
          }
          const res = socialManager.sendFriendRequest(meta.accountId, msg.query);
          if (!res.ok) {
            sendJson(ws, { type: 'social_notice', level: 'error', message: res.error });
            return;
          }
          sendJson(ws, {
            type: 'social_notice',
            level: 'success',
            message: `Friend request sent to ${res.targetName}.`,
          });
          const senderName = socialManager.getProfile(meta.accountId)?.displayName || 'A player';
          sendToAccount(res.targetAccountId, {
            type: 'social_notice',
            level: 'info',
            message: `${senderName} sent you a friend request!`,
          });
          broadcastSocialState();
          break;
        }

        case 'respond_friend_request': {
          if (!meta.accountId) return;
          const res = socialManager.respondFriendRequest(meta.accountId, msg.requestId, msg.accept);
          if (res.ok && res.fromAccountId) {
            if (msg.accept) {
              sendToAccount(res.fromAccountId, {
                type: 'social_notice',
                level: 'success',
                message: `${res.toName || 'Your friend'} accepted your friend request!`,
              });
            }
            broadcastSocialState();
          }
          break;
        }

        case 'remove_friend': {
          if (!meta.accountId) return;
          socialManager.removeFriend(meta.accountId, msg.targetAccountId);
          broadcastSocialState();
          break;
        }

        case 'send_lobby_invite': {
          if (!meta.accountId) return;
          const room = meta.roomCode ? roomManager.getRoom(meta.roomCode) : undefined;
          if (!room) {
            sendJson(ws, {
              type: 'social_notice',
              level: 'error',
              message: 'Enter or create a lobby first to invite friends.',
            });
            return;
          }
          const res = socialManager.addLobbyInvite(meta.accountId, msg.targetAccountId, room);
          if (!res.ok) {
            sendJson(ws, { type: 'social_notice', level: 'error', message: res.error });
            return;
          }
          const targetName = socialManager.getProfile(msg.targetAccountId)?.displayName || 'friend';
          sendJson(ws, {
            type: 'social_notice',
            level: 'success',
            message: `Lobby invite sent to ${targetName}!`,
          });
          sendToAccount(msg.targetAccountId, {
            type: 'social_notice',
            level: 'info',
            message: `${res.invite.fromName} invited you to Room ${room.code}!`,
          });
          sendSocialStateToAccount(msg.targetAccountId);
          break;
        }

        case 'send_join_request': {
          if (!meta.accountId) return;
          let targetRoomCode: string | null = null;
          for (const c of clients) {
            if (c.accountId === msg.targetAccountId && c.roomCode && roomManager.getRoom(c.roomCode)) {
              targetRoomCode = c.roomCode;
              break;
            }
          }
          if (!targetRoomCode) {
            sendJson(ws, {
              type: 'social_notice',
              level: 'error',
              message: 'That friend is not inside a lobby or match right now.',
            });
            return;
          }
          const res = socialManager.addJoinRequest(meta.accountId, msg.targetAccountId, targetRoomCode);
          if (!res.ok) {
            sendJson(ws, { type: 'social_notice', level: 'error', message: res.error });
            return;
          }
          const targetName = socialManager.getProfile(msg.targetAccountId)?.displayName || 'friend';
          sendJson(ws, {
            type: 'social_notice',
            level: 'success',
            message: `Join request sent to ${targetName}!`,
          });
          sendToAccount(msg.targetAccountId, {
            type: 'social_notice',
            level: 'info',
            message: `${res.request.fromName} is requesting to join your game!`,
          });
          sendSocialStateToAccount(msg.targetAccountId);
          break;
        }

        case 'respond_join_request': {
          if (!meta.accountId) return;
          const req = socialManager.popJoinRequest(meta.accountId, msg.requestId);
          if (!req) {
            sendSocialStateToAccount(meta.accountId);
            return;
          }
          if (!msg.accept) {
            sendToAccount(req.fromAccountId, {
              type: 'social_notice',
              level: 'info',
              message: 'Your join request was declined.',
            });
            sendSocialStateToAccount(meta.accountId);
            return;
          }

          const targetRoom = roomManager.getRoom(req.roomCode);
          if (!targetRoom) {
            sendJson(ws, {
              type: 'social_notice',
              level: 'error',
              message: 'That room is no longer active.',
            });
            sendSocialStateToAccount(meta.accountId);
            return;
          }

          const reqProfile = socialManager.getProfile(req.fromAccountId);
          const reqName = reqProfile?.displayName || req.fromName;
          const reqAvatar = reqProfile?.avatar || DEFAULT_AVATAR;

          const targetSockets: ClientMeta[] = [];
          for (const c of clients) {
            if (c.accountId === req.fromAccountId && c.ws.readyState === WebSocket.OPEN) {
              targetSockets.push(c);
            }
          }

          if (targetSockets.length === 0) {
            sendJson(ws, {
              type: 'social_notice',
              level: 'info',
              message: `${reqName} went offline before joining.`,
            });
            sendSocialStateToAccount(meta.accountId);
            return;
          }

          const socket = targetSockets[0];
          if (socket.roomCode && socket.playerId && socket.roomCode !== targetRoom.code) {
            const oldCode = socket.roomCode;
            roomManager.leaveRoom(oldCode, socket.playerId);
            if (!roomManager.getRoom(oldCode)) socialManager.clearInvitesForRoom(oldCode);
          }

          const tok = socket.clientToken || req.fromAccountId;
          const canJoinAsPlayer =
            targetRoom.phase === 'lobby' &&
            targetRoom.players.length < targetRoom.settings.maxPlayers;

          if (canJoinAsPlayer) {
            const joined = roomManager.joinRoom({
              code: targetRoom.code,
              playerName: reqName,
              avatar: reqAvatar,
              clientToken: tok,
              accountId: req.fromAccountId,
            });
            if (joined.ok) {
              socket.roomCode = joined.room.code;
              socket.playerId = joined.playerId;
              socket.clientToken = joined.clientToken;
              sendJson(socket.ws, {
                type: 'room_joined',
                playerId: joined.playerId,
                clientToken: joined.clientToken,
                room: joined.room,
                isSpectator: false,
              });
              sendJson(socket.ws, {
                type: 'join_request_accepted',
                roomCode: joined.room.code,
                asSpectator: false,
              });
              sendJson(socket.ws, {
                type: 'social_notice',
                level: 'success',
                message: `Accepted! Joined Room ${joined.room.code}.`,
              });
            }
          } else {
            // Friend is currently playing a match (or lobby is full): let requester join immediately as a queued spectator!
            const spec = roomManager.spectateRoom({
              code: targetRoom.code,
              playerName: reqName,
              avatar: reqAvatar,
              clientToken: tok,
              accountId: req.fromAccountId,
              queueForNext: true,
            });
            if (spec.ok) {
              socket.roomCode = spec.room.code;
              socket.playerId = spec.playerId;
              socket.clientToken = spec.clientToken;
              sendJson(socket.ws, {
                type: 'room_joined',
                playerId: spec.playerId,
                clientToken: spec.clientToken,
                room: spec.room,
                isSpectator: spec.isSpectator,
              });
              sendJson(socket.ws, {
                type: 'join_request_accepted',
                roomCode: spec.room.code,
                asSpectator: spec.isSpectator,
              });
              sendJson(socket.ws, {
                type: 'social_notice',
                level: 'success',
                message: spec.isSpectator
                  ? `Accepted! Watching Room ${spec.room.code} live — you will enter the lobby automatically next game.`
                  : `Accepted! Rejoined Room ${spec.room.code}.`,
              });
            }
          }

          broadcastSocialState();
          break;
        }
      }
    });

    ws.on('close', () => {
      clients.delete(meta);
      if (meta.roomCode && meta.playerId) {
        const oldCode = meta.roomCode;
        roomManager.handleDisconnect(oldCode, meta.playerId);
        if (!roomManager.getRoom(oldCode)) socialManager.clearInvitesForRoom(oldCode);
      }
      broadcastSocialState();
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: Date.now() });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: roomManager.getPublicRooms() });
  });

  app.get('/api/leaderboard', (_req, res) => {
    res.json({
      leaderboard: socialManager.getLeaderboard(getLivePresence(), (code) =>
        roomManager.getRoom(code)
      ),
    });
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
