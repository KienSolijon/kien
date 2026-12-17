import crypto from 'node:crypto';
import { generateRandomBoardLayout } from '../game/boardData.ts';
import {
  pickDisasterForWeather,
  pickRandomMapTheme,
  resolveNaturalDisaster,
} from '../game/disasters.ts';
import {
  advanceTurnIndex,
  applyWildCardEffect,
  resolveDiceMove,
} from '../game/rules.ts';
import {
  DEFAULT_AVATAR,
  type AvatarConfig,
  type ChatMessage,
  type EmoteType,
  type GameMode,
  type MapTheme,
  type MoveSequence,
  type PlayerState,
  type PublicRoomListing,
  type RoomSettings,
  type RoomState,
  type ServerToClientMessage,
  type SpectatorState,
} from '../game/types.ts';
import { generateWildCardChoices } from '../game/wildCards.ts';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const BOT_NAMES = [
  'Sunny Bot',
  'Viper Bot',
  'Mochi Bot',
  'Bolt Bot',
  'Coral Bot',
  'Ziggy Bot',
  'Koi Bot',
  'Comet Bot',
  'Mango Bot',
];

const BOT_AVATARS: AvatarConfig[] = [
  {
    hairstyle: 'mohawk',
    hairColor: '#DC2626',
    skinTone: '#F1C27D',
    outfit: 'pirate',
    outfitColor: '#EF4444',
    hat: 'headband',
    glasses: 'shades',
    accessory: 'cape',
    shoes: 'boots',
    emote: 'cheer',
    victoryDance: 'disco',
  },
  {
    hairstyle: 'bob',
    hairColor: '#EC4899',
    skinTone: '#FFDFC4',
    outfit: 'astronaut',
    outfitColor: '#8B5CF6',
    hat: 'none',
    glasses: 'visor',
    accessory: 'wings',
    shoes: 'rocket_boots',
    emote: 'wave',
    victoryDance: 'flip',
  },
  {
    hairstyle: 'curly',
    hairColor: '#5C3A21',
    skinTone: '#C68642',
    outfit: 'royal',
    outfitColor: '#F59E0B',
    hat: 'crown',
    glasses: 'monocle',
    accessory: 'cape',
    shoes: 'loafers',
    emote: 'laugh',
    victoryDance: 'royal_bow',
  },
  {
    hairstyle: 'ponytail',
    hairColor: '#1C1917',
    skinTone: '#E0AC69',
    outfit: 'tracksuit',
    outfitColor: '#10B981',
    hat: 'cap',
    glasses: 'round',
    accessory: 'backpack',
    shoes: 'sneakers',
    emote: 'flex',
    victoryDance: 'spin_jump',
  },
  {
    hairstyle: 'crown_cut',
    hairColor: '#FACC15',
    skinTone: '#8D5524',
    outfit: 'wizard',
    outfitColor: '#6366F1',
    hat: 'wizard_hat',
    glasses: 'round',
    accessory: 'scarf',
    shoes: 'boots',
    emote: 'cheer',
    victoryDance: 'disco',
  },
];

export const NATURAL_DISASTER_INTERVAL_MS = 3 * 60 * 1000;

interface InternalPlayer extends PlayerState {
  clientToken: string;
  accountId?: string;
}

interface InternalSpectator extends SpectatorState {
  clientToken: string;
  avatar: AvatarConfig;
}

interface InternalRoom {
  state: RoomState;
  tokens: Map<string, string>; // clientToken -> playerId
  accounts: Map<string, string>; // accountId -> playerId
  playerAccounts: Map<string, string>; // playerId -> accountId
  spectatorTokens: Map<string, string>; // clientToken -> spectatorId
  spectatorDetails: Map<string, InternalSpectator>;
  lobbyGraceTimers: Map<string, ReturnType<typeof setTimeout>>;
  timers: Set<ReturnType<typeof setTimeout>>;
  lastDisasterAt: number;
  pendingWildCard: { handle: ReturnType<typeof setTimeout>; finalize: () => void } | null;
  wildCardChainCount: number;
}

export type BroadcastFn = (roomCode: string, msg: ServerToClientMessage, excludePlayerId?: string) => void;
export type SendToPlayerFn = (roomCode: string, playerId: string, msg: ServerToClientMessage) => void;
export type MatchFinishedFn = (
  room: RoomState,
  players: Array<{ id: string; accountId?: string; name: string; isBot: boolean; outfitColor: string }>,
  winnerId: string
) => void;
export type SpectatorPromotedFn = (
  roomCode: string,
  oldSpectatorId: string,
  newPlayerId: string,
  clientToken: string,
  room: RoomState
) => void;

export class RoomManager {
  private rooms = new Map<string, InternalRoom>();
  private broadcast: BroadcastFn;
  private sendToPlayer: SendToPlayerFn;
  private disasterIntervalMs: number;
  private onMatchFinished?: MatchFinishedFn;
  private onSpectatorPromoted?: SpectatorPromotedFn;

  constructor(
    broadcast: BroadcastFn,
    sendToPlayer: SendToPlayerFn,
    options?: {
      disasterIntervalMs?: number;
      onMatchFinished?: MatchFinishedFn;
      onSpectatorPromoted?: SpectatorPromotedFn;
    }
  ) {
    this.broadcast = broadcast;
    this.sendToPlayer = sendToPlayer;
    this.disasterIntervalMs = Math.max(
      1000,
      options?.disasterIntervalMs ?? NATURAL_DISASTER_INTERVAL_MS
    );
    this.onMatchFinished = options?.onMatchFinished;
    this.onSpectatorPromoted = options?.onSpectatorPromoted;
  }

  private generateCode(): string {
    let code = '';
    do {
      code = '';
      for (let i = 0; i < 6; i++) {
        code += CODE_CHARS[crypto.randomInt(0, CODE_CHARS.length)];
      }
    } while (this.rooms.has(code));
    return code;
  }

  private sanitizeName(name: string): string {
    const cleaned = (name || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    return cleaned || 'Player';
  }

  private getLobbySpawn(slotIndex: number): { x: number; z: number; rotY: number } {
    const angle = Math.PI * 0.88 + (slotIndex / 9) * Math.PI * 1.24;
    const radius = slotIndex % 2 === 0 ? 11.0 : 12.6;
    return {
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius,
      rotY: Math.atan2(-Math.cos(angle), -Math.sin(angle)),
    };
  }

  private pushLog(room: InternalRoom, line: string) {
    room.state.eventLog = [line, ...room.state.eventLog].slice(0, 30);
  }

  private clearTimers(room: InternalRoom) {
    for (const t of room.timers) clearTimeout(t);
    room.timers.clear();
    for (const t of room.lobbyGraceTimers.values()) clearTimeout(t);
    room.lobbyGraceTimers.clear();
    room.pendingWildCard = null;
  }

  private clearLobbyGrace(room: InternalRoom, playerId: string) {
    const t = room.lobbyGraceTimers.get(playerId);
    if (t) {
      clearTimeout(t);
      room.lobbyGraceTimers.delete(playerId);
    }
  }

  private schedule(room: InternalRoom, fn: () => void, ms: number): ReturnType<typeof setTimeout> {
    const handle = setTimeout(() => {
      room.timers.delete(handle);
      if (this.rooms.has(room.state.code)) {
        fn();
      }
    }, ms);
    room.timers.add(handle);
    return handle;
  }

  public getPublicRooms(): PublicRoomListing[] {
    const list: PublicRoomListing[] = [];
    for (const { state } of this.rooms.values()) {
      if (!state.settings.isPrivate && state.phase !== 'finished') {
        if (state.phase === 'lobby' && state.players.length >= state.settings.maxPlayers) continue;
        const host = state.players.find((p) => p.id === state.hostId);
        list.push({
          code: state.code,
          hostName: host?.name ?? 'Host',
          mode: state.settings.mode,
          playerCount: state.players.length,
          maxPlayers: state.settings.maxPlayers,
          spectatorCount: state.spectators.length,
          phase: state.phase,
        });
      }
    }
    return list;
  }

  public createRoom(args: {
    playerName: string;
    avatar: AvatarConfig;
    settings: Partial<RoomSettings>;
    clientToken: string;
    accountId?: string;
  }): { playerId: string; clientToken: string; room: RoomState } {
    const code = this.generateCode();
    const playerId = `p_${crypto.randomBytes(5).toString('hex')}`;
    const token = args.clientToken || crypto.randomBytes(12).toString('hex');
    const mode: GameMode = args.settings.mode ?? 'wild';
    const randomWeather = Boolean(args.settings.randomWeather);
    const mapTheme: MapTheme = randomWeather
      ? pickRandomMapTheme()
      : args.settings.mapTheme ?? 'summer';
    const maxPlayers = Math.max(2, Math.min(10, args.settings.maxPlayers ?? 10));
    const turnTimeoutSec = Math.max(10, Math.min(90, args.settings.turnTimeoutSec ?? 25));
    const layout = generateRandomBoardLayout(mode);

    const host: InternalPlayer = {
      id: playerId,
      clientToken: token,
      accountId: args.accountId,
      name: this.sanitizeName(args.playerName),
      slotIndex: 0,
      isBot: false,
      isHost: true,
      isReady: true,
      connected: true,
      tile: 1,
      skipTurns: 0,
      statusEffect: null,
      snakeShields: 0,
      goldenShields: 0,
      avatar: { ...DEFAULT_AVATAR, ...args.avatar },
      lobbyPos: this.getLobbySpawn(0),
      inactiveStrikes: 0,
    };

    const room: InternalRoom = {
      state: {
        code,
        hostId: playerId,
        phase: 'lobby',
        settings: {
          mode,
          mapTheme,
          randomWeather,
          isPrivate: Boolean(args.settings.isPrivate),
          maxPlayers,
          turnTimeoutSec,
        },
        players: [this.toPublicPlayer(host)],
        spectators: [],
        currentTurnIndex: 0,
        turnStartedAt: Date.now(),
        turnExpiresAt: Date.now() + turnTimeoutSec * 1000,
        turnNumber: 1,
        winnerId: null,
        wildCardSession: null,
        doubleDiceSession: null,
        swapTargetSession: null,
        activeDisaster: null,
        lastMove: null,
        ladders: layout.ladders,
        snakes: layout.snakes,
        wildTiles: layout.wildTiles,
        trapTiles: [],
        chat: [],
        eventLog: [`${host.name} opened room ${code}.`],
      },
      tokens: new Map([[token, playerId]]),
      accounts: args.accountId ? new Map([[args.accountId, playerId]]) : new Map(),
      playerAccounts: args.accountId ? new Map([[playerId, args.accountId]]) : new Map(),
      spectatorTokens: new Map(),
      spectatorDetails: new Map(),
      lobbyGraceTimers: new Map(),
      timers: new Set(),
      lastDisasterAt: Date.now(),
      pendingWildCard: null,
      wildCardChainCount: 0,
    };

    this.rooms.set(code, room);
    return { playerId, clientToken: token, room: room.state };
  }

  private toPublicPlayer(p: InternalPlayer): PlayerState {
    const { clientToken: _ignored, accountId: _ignoredAcc, ...rest } = p;
    return rest;
  }

  private removeSpectatorInternal(room: InternalRoom, spectatorId: string): boolean {
    const idx = room.state.spectators.findIndex((s) => s.id === spectatorId);
    if (idx === -1) return false;
    room.state.spectators.splice(idx, 1);
    room.spectatorDetails.delete(spectatorId);
    for (const [tok, sid] of room.spectatorTokens.entries()) {
      if (sid === spectatorId) room.spectatorTokens.delete(tok);
    }
    return true;
  }

  public joinRoom(args: {
    code: string;
    playerName: string;
    avatar: AvatarConfig;
    clientToken: string;
    accountId?: string;
  }): { ok: true; playerId: string; clientToken: string; room: RoomState } | { ok: false; error: string } {
    const cleanCode = (args.code || '').trim().toUpperCase();
    const room = this.rooms.get(cleanCode);
    if (!room) {
      return { ok: false, error: `Room "${cleanCode}" was not found.` };
    }

    const token = args.clientToken || crypto.randomBytes(12).toString('hex');
    const cleanName = this.sanitizeName(args.playerName);

    // Helper to cleanly reclaim an existing player slot without creating duplicates
    const reclaimPlayer = (existingPlayer: PlayerState): { ok: true; playerId: string; clientToken: string; room: RoomState } => {
      this.clearLobbyGrace(room, existingPlayer.id);
      room.tokens.set(token, existingPlayer.id);
      if (args.accountId) {
        room.accounts.set(args.accountId, existingPlayer.id);
        room.playerAccounts.set(existingPlayer.id, args.accountId);
      }
      existingPlayer.connected = true;
      existingPlayer.inactiveStrikes = 0;
      if (room.state.phase === 'lobby') {
        existingPlayer.avatar = { ...DEFAULT_AVATAR, ...args.avatar };
        existingPlayer.name = cleanName;
      }
      this.pushLog(room, `${existingPlayer.name} reconnected.`);
      this.broadcast(cleanCode, { type: 'room_state', room: room.state }, existingPlayer.id);
      return { ok: true, playerId: existingPlayer.id, clientToken: token, room: room.state };
    };

    // 1. Reconnect by clientToken
    if (args.clientToken && room.tokens.has(args.clientToken)) {
      const existingId = room.tokens.get(args.clientToken)!;
      const existingPlayer = room.state.players.find((p) => p.id === existingId);
      if (existingPlayer) return reclaimPlayer(existingPlayer);
    }

    // 2. Reconnect by signed-in / persistent accountId (prevents duplicate accounts on reopen!)
    if (args.accountId && room.accounts.has(args.accountId)) {
      const existingId = room.accounts.get(args.accountId)!;
      const existingPlayer = room.state.players.find((p) => p.id === existingId);
      if (existingPlayer) return reclaimPlayer(existingPlayer);
    }

    // 3. In lobby, reclaim any disconnected human slot with matching name so accidental exit + reopen never creates 2 accounts
    if (room.state.phase === 'lobby') {
      const disconnectedSameName = room.state.players.find(
        (p) => !p.isBot && !p.connected && p.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (disconnectedSameName) {
        return reclaimPlayer(disconnectedSameName);
      }
    }

    if (room.state.phase !== 'lobby') {
      return { ok: false, error: 'Match already in progress. Use Spectate to watch or wait for the next match.' };
    }

    if (room.state.players.length >= room.state.settings.maxPlayers) {
      return { ok: false, error: 'This room is full (max players reached).' };
    }

    // If they were spectating this room, promote out of spectators list
    if (args.clientToken && room.spectatorTokens.has(args.clientToken)) {
      this.removeSpectatorInternal(room, room.spectatorTokens.get(args.clientToken)!);
    }

    const usedSlots = new Set(room.state.players.map((p) => p.slotIndex));
    let slotIndex = 0;
    while (usedSlots.has(slotIndex) && slotIndex < 10) slotIndex++;

    const playerId = `p_${crypto.randomBytes(5).toString('hex')}`;
    const joined: PlayerState = {
      id: playerId,
      name: cleanName,
      slotIndex,
      isBot: false,
      isHost: false,
      isReady: false,
      connected: true,
      tile: 1,
      skipTurns: 0,
      snakeShields: 0,
      goldenShields: 0,
      avatar: { ...DEFAULT_AVATAR, ...args.avatar },
      lobbyPos: this.getLobbySpawn(slotIndex),
      inactiveStrikes: 0,
    };

    room.tokens.set(token, playerId);
    if (args.accountId) {
      room.accounts.set(args.accountId, playerId);
      room.playerAccounts.set(playerId, args.accountId);
    }
    room.state.players.push(joined);
    this.pushLog(room, `${joined.name} joined the lobby.`);
    this.broadcast(cleanCode, { type: 'room_state', room: room.state }, playerId);

    return { ok: true, playerId, clientToken: token, room: room.state };
  }

  public spectateRoom(args: {
    code: string;
    playerName: string;
    avatar: AvatarConfig;
    clientToken: string;
    accountId?: string;
    queueForNext?: boolean;
  }):
    | { ok: true; playerId: string; clientToken: string; room: RoomState; isSpectator: boolean }
    | { ok: false; error: string } {
    const cleanCode = (args.code || '').trim().toUpperCase();
    const room = this.rooms.get(cleanCode);
    if (!room) {
      return { ok: false, error: `Room "${cleanCode}" was not found.` };
    }

    const token = args.clientToken || crypto.randomBytes(12).toString('hex');
    const cleanName = this.sanitizeName(args.playerName);
    const accountId = args.accountId || token;

    // If already a player in this room, reconnect them as player instead of duplicating as spectator
    if (
      (args.clientToken && room.tokens.has(args.clientToken)) ||
      (args.accountId && room.accounts.has(args.accountId))
    ) {
      const rejoined = this.joinRoom({
        code: cleanCode,
        playerName: cleanName,
        avatar: args.avatar,
        clientToken: token,
        accountId: args.accountId,
      });
      if (rejoined.ok) {
        return { ...rejoined, isSpectator: false };
      }
    }

    // Deduplicate existing spectator slot for this token/account
    const existingSpec = room.state.spectators.find(
      (s) => s.id === room.spectatorTokens.get(token) || s.accountId === accountId
    );
    if (existingSpec) {
      existingSpec.name = cleanName;
      existingSpec.outfitColor = args.avatar.outfitColor || existingSpec.outfitColor;
      if (typeof args.queueForNext === 'boolean') {
        existingSpec.queuedForNextMatch = args.queueForNext;
      }
      room.spectatorTokens.set(token, existingSpec.id);
      const det = room.spectatorDetails.get(existingSpec.id);
      if (det) {
        det.clientToken = token;
        det.avatar = { ...DEFAULT_AVATAR, ...args.avatar };
        det.queuedForNextMatch = existingSpec.queuedForNextMatch;
      }
      this.broadcast(cleanCode, { type: 'room_state', room: room.state }, existingSpec.id);
      return { ok: true, playerId: existingSpec.id, clientToken: token, room: room.state, isSpectator: true };
    }

    const spectatorId = `sp_${crypto.randomBytes(5).toString('hex')}`;
    const specState: SpectatorState = {
      id: spectatorId,
      accountId,
      name: cleanName,
      outfitColor: args.avatar.outfitColor || '#38BDF8',
      queuedForNextMatch: Boolean(args.queueForNext),
    };
    const internalSpec: InternalSpectator = {
      ...specState,
      clientToken: token,
      avatar: { ...DEFAULT_AVATAR, ...args.avatar },
    };

    room.spectatorTokens.set(token, spectatorId);
    room.spectatorDetails.set(spectatorId, internalSpec);
    room.state.spectators.push(specState);
    this.pushLog(
      room,
      specState.queuedForNextMatch
        ? `${cleanName} joined the room as a spectator (queued for next match).`
        : `${cleanName} is now spectating.`
    );
    this.broadcast(cleanCode, { type: 'room_state', room: room.state }, spectatorId);

    return { ok: true, playerId: spectatorId, clientToken: token, room: room.state, isSpectator: true };
  }

  public queueNextMatch(code: string, spectatorId: string, queued: boolean) {
    const room = this.rooms.get(code);
    if (!room) return;
    const spec = room.state.spectators.find((s) => s.id === spectatorId);
    if (!spec) return;
    spec.queuedForNextMatch = queued;
    const det = room.spectatorDetails.get(spectatorId);
    if (det) det.queuedForNextMatch = queued;
    this.broadcast(code, { type: 'room_state', room: room.state });
  }

  public quickMatch(args: {
    playerName: string;
    avatar: AvatarConfig;
    mode: GameMode;
    mapTheme?: MapTheme;
    randomWeather?: boolean;
    clientToken: string;
    accountId?: string;
  }): { playerId: string; clientToken: string; room: RoomState } {
    for (const room of this.rooms.values()) {
      if (
        !room.state.settings.isPrivate &&
        room.state.phase === 'lobby' &&
        room.state.settings.mode === args.mode &&
        room.state.players.length < room.state.settings.maxPlayers
      ) {
        const joined = this.joinRoom({
          code: room.state.code,
          playerName: args.playerName,
          avatar: args.avatar,
          clientToken: args.clientToken,
          accountId: args.accountId,
        });
        if (joined.ok) {
          return {
            playerId: joined.playerId,
            clientToken: joined.clientToken,
            room: joined.room,
          };
        }
      }
    }

    return this.createRoom({
      playerName: args.playerName,
      avatar: args.avatar,
      settings: {
        mode: args.mode,
        mapTheme: args.mapTheme ?? 'summer',
        randomWeather: Boolean(args.randomWeather),
        isPrivate: false,
        maxPlayers: 10,
        turnTimeoutSec: 25,
      },
      clientToken: args.clientToken,
      accountId: args.accountId,
    });
  }

  public reconnect(args: {
    code: string;
    clientToken: string;
    accountId?: string;
  }): { ok: true; playerId: string; room: RoomState; isSpectator: boolean } | { ok: false; error: string } {
    const cleanCode = (args.code || '').trim().toUpperCase();
    const room = this.rooms.get(cleanCode);
    if (!room) return { ok: false, error: 'Room no longer exists.' };

    const specId = room.spectatorTokens.get(args.clientToken);
    if (specId && room.state.spectators.some((s) => s.id === specId)) {
      return { ok: true, playerId: specId, room: room.state, isSpectator: true };
    }

    let playerId = room.tokens.get(args.clientToken);
    if (!playerId && args.accountId) {
      playerId = room.accounts.get(args.accountId);
    }
    if (!playerId) return { ok: false, error: 'Session token not recognized for this room.' };
    const player = room.state.players.find((p) => p.id === playerId);
    if (!player) return { ok: false, error: 'Player no longer in room.' };

    this.clearLobbyGrace(room, playerId);
    room.tokens.set(args.clientToken, playerId);
    player.connected = true;
    player.inactiveStrikes = 0;
    this.pushLog(room, `${player.name} reconnected.`);
    this.broadcast(cleanCode, { type: 'room_state', room: room.state }, playerId);
    return { ok: true, playerId, room: room.state, isSpectator: false };
  }

  public handleDisconnect(code: string, playerId: string) {
    const room = this.rooms.get(code);
    if (!room) return;

    if (this.removeSpectatorInternal(room, playerId)) {
      this.broadcast(code, { type: 'room_state', room: room.state });
      return;
    }

    const player = room.state.players.find((p) => p.id === playerId);
    if (!player) return;

    player.connected = false;
    this.pushLog(room, `${player.name} disconnected (slot held for reconnect).`);

    // Transfer host if current host disconnected in lobby
    if (room.state.phase === 'lobby' && room.state.hostId === playerId) {
      const nextHuman = room.state.players.find((p) => !p.isBot && p.connected && p.id !== playerId);
      if (nextHuman) {
        player.isHost = false;
        nextHuman.isHost = true;
        nextHuman.isReady = true;
        room.state.hostId = nextHuman.id;
      }
    }

    // In lobby phase, clean up ghost slots if a player does not reopen within 25 seconds
    if (room.state.phase === 'lobby') {
      this.clearLobbyGrace(room, playerId);
      const handle = setTimeout(() => {
        room.lobbyGraceTimers.delete(playerId);
        const currentRoom = this.rooms.get(code);
        if (!currentRoom || currentRoom.state.phase !== 'lobby') return;
        const p = currentRoom.state.players.find((pl) => pl.id === playerId);
        if (p && !p.connected) {
          this.leaveRoom(code, playerId);
        }
      }, 25_000);
      room.lobbyGraceTimers.set(playerId, handle);
    }

    // If all human players are disconnected and room has no live connections, clean up after 2 minutes
    const anyConnectedHuman = room.state.players.some((p) => !p.isBot && p.connected);
    if (!anyConnectedHuman && room.state.spectators.length === 0) {
      this.schedule(room, () => {
        const stillEmpty =
          !room.state.players.some((p) => !p.isBot && p.connected) &&
          room.state.spectators.length === 0;
        if (stillEmpty) {
          this.clearTimers(room);
          this.rooms.delete(code);
        }
      }, 120_000);
    }

    this.broadcast(code, { type: 'room_state', room: room.state });
  }

  public leaveRoom(code: string, playerId: string) {
    const room = this.rooms.get(code);
    if (!room) return;

    if (this.removeSpectatorInternal(room, playerId)) {
      this.broadcast(code, { type: 'room_state', room: room.state });
      return;
    }

    const idx = room.state.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;

    this.clearLobbyGrace(room, playerId);
    const [removed] = room.state.players.splice(idx, 1);
    for (const [tok, pid] of room.tokens.entries()) {
      if (pid === playerId) room.tokens.delete(tok);
    }
    const accId = room.playerAccounts.get(playerId);
    if (accId) {
      room.accounts.delete(accId);
      room.playerAccounts.delete(playerId);
    }

    const anyHumansLeft = room.state.players.some((p) => !p.isBot);
    if (!anyHumansLeft && !room.state.spectators.some((s) => s.queuedForNextMatch)) {
      this.clearTimers(room);
      this.rooms.delete(code);
      return;
    }

    if (room.state.hostId === playerId) {
      const newHost = room.state.players.find((p) => !p.isBot) ?? room.state.players[0];
      if (newHost) {
        newHost.isHost = true;
        newHost.isReady = true;
        room.state.hostId = newHost.id;
      }
    }

    if (room.state.currentTurnIndex >= room.state.players.length) {
      room.state.currentTurnIndex = 0;
    }

    this.pushLog(room, `${removed.name} left the room.`);
    this.broadcast(code, { type: 'room_state', room: room.state });
  }

  public updateAvatar(code: string, playerId: string, avatar: AvatarConfig, playerName?: string) {
    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.state.players.find((p) => p.id === playerId);
    if (!player) return;

    player.avatar = { ...player.avatar, ...avatar };
    if (playerName) {
      player.name = this.sanitizeName(playerName);
    }
    this.broadcast(code, { type: 'room_state', room: room.state });
  }

  public toggleReady(code: string, playerId: string) {
    const room = this.rooms.get(code);
    if (!room || room.state.phase !== 'lobby') return;
    const player = room.state.players.find((p) => p.id === playerId);
    if (!player || player.isHost) return;
    player.isReady = !player.isReady;
    this.broadcast(code, { type: 'room_state', room: room.state });
  }

  public updateSettings(code: string, playerId: string, patch: Partial<RoomSettings>) {
    const room = this.rooms.get(code);
    if (!room || room.state.phase !== 'lobby' || room.state.hostId !== playerId) return;

    if (patch.mode) {
      room.state.settings.mode = patch.mode;
      const layout = generateRandomBoardLayout(patch.mode);
      room.state.ladders = layout.ladders;
      room.state.snakes = layout.snakes;
      room.state.wildTiles = layout.wildTiles;
    }
    if (patch.mapTheme) {
      room.state.settings.mapTheme = patch.mapTheme;
    }
    if (typeof patch.randomWeather === 'boolean') {
      room.state.settings.randomWeather = patch.randomWeather;
      if (patch.randomWeather && !patch.mapTheme) {
        room.state.settings.mapTheme = pickRandomMapTheme();
      }
    }
    if (typeof patch.isPrivate === 'boolean') {
      room.state.settings.isPrivate = patch.isPrivate;
    }
    if (typeof patch.maxPlayers === 'number') {
      room.state.settings.maxPlayers = Math.max(
        Math.max(2, room.state.players.length),
        Math.min(10, patch.maxPlayers)
      );
    }
    if (typeof patch.turnTimeoutSec === 'number') {
      room.state.settings.turnTimeoutSec = Math.max(10, Math.min(90, patch.turnTimeoutSec));
    }

    this.broadcast(code, { type: 'room_state', room: room.state });
  }

  public addBot(code: string, playerId: string, count = 1) {
    const room = this.rooms.get(code);
    if (!room || room.state.phase !== 'lobby' || room.state.hostId !== playerId) return;

    const toAdd = Math.max(1, Math.min(9, count));
    let added = 0;

    for (let i = 0; i < toAdd; i++) {
      if (room.state.players.length >= room.state.settings.maxPlayers) break;
      const usedSlots = new Set(room.state.players.map((p) => p.slotIndex));
      let slotIndex = 0;
      while (usedSlots.has(slotIndex) && slotIndex < 10) slotIndex++;

      const botIdx = room.state.players.filter((p) => p.isBot).length;
      const botId = `bot_${crypto.randomBytes(4).toString('hex')}`;
      const avatar = BOT_AVATARS[botIdx % BOT_AVATARS.length];
      const name = BOT_NAMES[botIdx % BOT_NAMES.length];

      room.state.players.push({
        id: botId,
        name,
        slotIndex,
        isBot: true,
        isHost: false,
        isReady: true,
        connected: true,
        tile: 1,
        skipTurns: 0,
        snakeShields: 0,
        goldenShields: 0,
        avatar: { ...avatar },
        lobbyPos: this.getLobbySpawn(slotIndex),
        inactiveStrikes: 0,
      });
      added++;
    }

    if (added > 0) {
      this.pushLog(room, `Added ${added} AI player${added > 1 ? 's' : ''} to the lobby.`);
      this.broadcast(code, { type: 'room_state', room: room.state });
    }
  }

  public removeBot(code: string, playerId: string, botId: string) {
    const room = this.rooms.get(code);
    if (!room || room.state.phase !== 'lobby' || room.state.hostId !== playerId) return;
    const idx = room.state.players.findIndex((p) => p.id === botId && p.isBot);
    if (idx === -1) return;
    room.state.players.splice(idx, 1);
    this.broadcast(code, { type: 'room_state', room: room.state });
  }

  public kickPlayer(code: string, hostId: string, targetId: string) {
    const room = this.rooms.get(code);
    if (!room || room.state.phase !== 'lobby' || room.state.hostId !== hostId || targetId === hostId) return;
    this.sendToPlayer(code, targetId, { type: 'error', message: 'You were removed from the lobby by the host.' });
    this.leaveRoom(code, targetId);
  }

  public moveLobbyPlayer(code: string, playerId: string, x: number, z: number, rotY: number) {
    const room = this.rooms.get(code);
    if (!room || room.state.phase !== 'lobby') return;
    const player = room.state.players.find((p) => p.id === playerId);
    if (!player) return;

    player.lobbyPos = {
      x: Math.max(-22, Math.min(22, x)),
      z: Math.max(-22, Math.min(22, z)),
      rotY,
    };
    this.broadcast(code, { type: 'room_state', room: room.state }, playerId);
  }

  public sendEmote(code: string, playerId: string, emote: EmoteType) {
    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.state.players.find((p) => p.id === playerId);
    if (!player) return;

    player.lastEmote = { type: emote, at: Date.now() };
    this.broadcast(code, { type: 'room_state', room: room.state });
  }

  public sendChat(code: string, playerId: string, text: string) {
    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.state.players.find((p) => p.id === playerId);
    const spectator = !player ? room.state.spectators.find((s) => s.id === playerId) : undefined;
    if (!player && !spectator) return;
    const clean = (text || '').trim().slice(0, 140);
    if (!clean) return;

    const msg: ChatMessage = {
      id: crypto.randomBytes(4).toString('hex'),
      playerId,
      playerName: player ? player.name : `${spectator!.name} (Spec)`,
      color: player ? player.avatar.outfitColor : spectator!.outfitColor,
      text: clean,
      at: Date.now(),
    };
    room.state.chat = [...room.state.chat, msg].slice(-40);
    this.broadcast(code, { type: 'room_state', room: room.state });
  }

  public startMatch(code: string, playerId: string): { ok: boolean; error?: string } {
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'Room not found.' };
    if (room.state.hostId !== playerId) return { ok: false, error: 'Only the host can start the match.' };
    if (room.state.phase !== 'lobby') return { ok: false, error: 'Match already started.' };
    if (room.state.players.length < 2) {
      return { ok: false, error: 'Need at least 2 players (invite friends or add AI bots).' };
    }

    this.clearTimers(room);
    const freshLayout = generateRandomBoardLayout(room.state.settings.mode);
    if (room.state.settings.randomWeather) {
      room.state.settings.mapTheme = pickRandomMapTheme();
    }
    room.lastDisasterAt = Date.now();
    room.wildCardChainCount = 0;
    room.state.phase = 'rolling';
    room.state.currentTurnIndex = 0;
    room.state.turnNumber = 1;
    room.state.winnerId = null;
    room.state.wildCardSession = null;
    room.state.doubleDiceSession = null;
    room.state.swapTargetSession = null;
    room.state.activeDisaster = null;
    room.state.lastMove = null;
    room.state.trapTiles = [];
    room.state.ladders = freshLayout.ladders;
    room.state.snakes = freshLayout.snakes;
    room.state.wildTiles = freshLayout.wildTiles;

    for (const p of room.state.players) {
      p.tile = 1;
      p.skipTurns = 0;
      p.statusEffect = null;
      p.snakeShields = 0;
      p.goldenShields = 0;
      p.inactiveStrikes = 0;
    }

    this.setTurnClock(room);
    this.pushLog(
      room,
      `Match started on ${room.state.settings.mapTheme.toUpperCase()} (${room.state.settings.mode.toUpperCase()}) with a freshly randomized board! ${room.state.players[0].name}'s turn.`
    );
    this.broadcast(code, { type: 'room_state', room: room.state });
    this.maybeTriggerBotTurn(room);
    return { ok: true };
  }

  private notifyMatchFinished(room: InternalRoom, winnerId: string) {
    if (!this.onMatchFinished) return;
    this.onMatchFinished(
      room.state,
      room.state.players.map((p) => ({
        id: p.id,
        accountId: room.playerAccounts.get(p.id),
        name: p.name,
        isBot: p.isBot,
        outfitColor: p.avatar.outfitColor,
      })),
      winnerId
    );
  }

  public playAgain(code: string, playerId: string) {
    const room = this.rooms.get(code);
    if (!room || room.state.hostId !== playerId) return;
    this.clearTimers(room);
    const freshLayout = generateRandomBoardLayout(room.state.settings.mode);
    if (room.state.settings.randomWeather) {
      room.state.settings.mapTheme = pickRandomMapTheme(room.state.settings.mapTheme);
    }
    room.lastDisasterAt = Date.now();
    room.wildCardChainCount = 0;
    room.state.phase = 'lobby';
    room.state.winnerId = null;
    room.state.lastMove = null;
    room.state.wildCardSession = null;
    room.state.doubleDiceSession = null;
    room.state.swapTargetSession = null;
    room.state.activeDisaster = null;
    room.state.trapTiles = [];
    room.state.ladders = freshLayout.ladders;
    room.state.snakes = freshLayout.snakes;
    room.state.wildTiles = freshLayout.wildTiles;
    for (const p of room.state.players) {
      p.tile = 1;
      p.skipTurns = 0;
      p.statusEffect = null;
      p.snakeShields = 0;
      p.goldenShields = 0;
      p.isReady = p.isHost || p.isBot;
    }

    // Promote any spectators queued for the next match into active lobby slots
    const queuedSpecs = room.state.spectators.filter((s) => s.queuedForNextMatch);
    const promoted: Array<{ oldSpecId: string; newPlayerId: string; token: string }> = [];
    for (const spec of queuedSpecs) {
      if (room.state.players.length >= room.state.settings.maxPlayers) {
        const botIdx = room.state.players.findIndex((p) => p.isBot);
        if (botIdx === -1) break;
        room.state.players.splice(botIdx, 1);
      }
      const det = room.spectatorDetails.get(spec.id);
      if (!det) continue;
      this.removeSpectatorInternal(room, spec.id);

      const usedSlots = new Set(room.state.players.map((p) => p.slotIndex));
      let slotIndex = 0;
      while (usedSlots.has(slotIndex) && slotIndex < 10) slotIndex++;

      const newPlayerId = `p_${crypto.randomBytes(5).toString('hex')}`;
      const newPlayer: PlayerState = {
        id: newPlayerId,
        name: det.name,
        slotIndex,
        isBot: false,
        isHost: false,
        isReady: false,
        connected: true,
        tile: 1,
        skipTurns: 0,
        snakeShields: 0,
        goldenShields: 0,
        avatar: { ...DEFAULT_AVATAR, ...det.avatar },
        lobbyPos: this.getLobbySpawn(slotIndex),
        inactiveStrikes: 0,
      };
      room.tokens.set(det.clientToken, newPlayerId);
      if (det.accountId) {
        room.accounts.set(det.accountId, newPlayerId);
        room.playerAccounts.set(newPlayerId, det.accountId);
      }
      room.state.players.push(newPlayer);
      promoted.push({ oldSpecId: spec.id, newPlayerId, token: det.clientToken });
      this.pushLog(room, `${det.name} joined the lobby for the next match!`);
    }

    this.pushLog(room, 'Returned to lobby with a freshly randomized board.');
    for (const pr of promoted) {
      this.onSpectatorPromoted?.(code, pr.oldSpecId, pr.newPlayerId, pr.token, room.state);
    }
    this.broadcast(code, { type: 'room_state', room: room.state });
  }

  private setTurnClock(room: InternalRoom) {
    const active = room.state.players[room.state.currentTurnIndex];
    const now = Date.now();
    // Disconnected players get a quick 4s grace window before auto-skip
    const timeoutMs =
      active && !active.isBot && !active.connected
        ? 4000
        : room.state.settings.turnTimeoutSec * 1000;
    room.state.turnStartedAt = now;
    room.state.turnExpiresAt = now + timeoutMs;
  }

  public rollDice(code: string, playerId: string): { ok: boolean; error?: string; diceValue?: number } {
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'Room not found.' };
    if (room.state.phase !== 'rolling') return { ok: false, error: 'Not in rolling phase.' };

    const active = room.state.players[room.state.currentTurnIndex];
    if (!active || active.id !== playerId) {
      return { ok: false, error: 'It is not your turn.' };
    }

    const diceValue = crypto.randomInt(1, 7);
    active.inactiveStrikes = 0;
    this.executeDiceValue(room, active, diceValue);
    return { ok: true, diceValue };
  }

  private executeDiceValue(room: InternalRoom, active: PlayerState, diceValue: number) {
    room.wildCardChainCount = 0;
    const moveId = crypto.randomBytes(4).toString('hex');
    const resolution = resolveDiceMove({
      moveId,
      player: active,
      diceValue,
      mode: room.state.settings.mode,
      wildTiles: room.state.wildTiles,
      trapTiles: room.state.trapTiles,
      ladders: room.state.ladders,
      snakes: room.state.snakes,
    });

    room.state.phase = 'moving';
    room.state.lastMove = resolution.move;

    if (resolution.consumedSnakeShield) {
      active.snakeShields = Math.max(0, active.snakeShields - 1);
    }
    if (resolution.triggeredTrap) {
      room.state.trapTiles = room.state.trapTiles.filter((t) => t !== resolution.move.transitionFrom);
    }

    // Broadcast immediate dice_rolled so all clients spawn the 3D bouncing die + character walk
    this.broadcast(room.state.code, {
      type: 'dice_rolled',
      playerId: active.id,
      diceValue,
      rollId: moveId,
      move: resolution.move,
    });
    this.broadcast(room.state.code, { type: 'room_state', room: room.state });

    // Compute exact animation time: dice physics (~1200ms) + steps (~260ms/step) + snake/ladder
    const walkMs = resolution.move.walkPath.length * 260;
    const transitionMs =
      resolution.move.transitionType === 'snake'
        ? 1550
        : resolution.move.transitionType === 'ladder'
        ? 1450
        : resolution.move.transitionType !== 'none'
        ? 950
        : 0;
    const settleDelay = 1250 + walkMs + transitionMs;

    this.schedule(room, () => {
      active.tile = resolution.move.finalTile;
      this.pushLog(room, resolution.move.summary);

      if (resolution.wonGame) {
        room.state.phase = 'finished';
        room.state.winnerId = active.id;
        this.pushLog(room, `${active.name} conquered Tile 100 and won the match!`);
        this.notifyMatchFinished(room, active.id);
        this.broadcast(room.state.code, { type: 'room_state', room: room.state });
        return;
      }

      if (resolution.triggersWildCard) {
        this.beginWildCardSession(room, active, false);
        return;
      }

      if (this.maybeTriggerNaturalDisaster(room)) {
        return;
      }

      this.finishTurn(room, false);
    }, settleDelay);
  }

  private beginWildCardSession(room: InternalRoom, player: PlayerState, isChain: boolean) {
    const choices = generateWildCardChoices(
      room.state.settings.mode,
      Math.random,
      room.state.players.length
    );
    room.state.phase = 'wild_card';
    room.state.wildCardSession = {
      playerId: player.id,
      tile: player.tile,
      choices,
      selectedIndex: null,
      revealedCard: null,
      blockedByShield: false,
      expiresAt: Date.now() + 20_000,
    };
    this.pushLog(
      room,
      isChain
        ? `${player.name} landed on Wild Tile ${player.tile} again — choosing another Wild Card!`
        : `${player.name} landed on Wild Tile ${player.tile} — choosing 1 of 3 cards!`
    );
    this.broadcast(room.state.code, { type: 'room_state', room: room.state });

    if (player.isBot) {
      this.schedule(room, () => {
        this.pickWildCard(room.state.code, player.id, crypto.randomInt(0, 3));
      }, 1400);
    }
  }

  public pickWildCard(code: string, playerId: string, index: number) {
    const room = this.rooms.get(code);
    if (!room || room.state.phase !== 'wild_card' || !room.state.wildCardSession) return;
    const session = room.state.wildCardSession;
    if (session.playerId !== playerId || session.selectedIndex !== null) return;

    const safeIdx = Math.max(0, Math.min(2, index));
    const card = session.choices[safeIdx];
    const player = room.state.players.find((p) => p.id === playerId);
    if (!player || !card) return;

    const outcome = applyWildCardEffect({
      moveId: crypto.randomBytes(4).toString('hex'),
      card,
      player,
      allPlayers: room.state.players,
      currentTurnIndex: room.state.currentTurnIndex,
      ladders: room.state.ladders,
    });

    session.selectedIndex = safeIdx;
    session.revealedCard = card;
    session.blockedByShield = outcome.blockedByShield;
    room.state.lastMove = outcome.move;

    if (outcome.addTrapTile && !room.state.trapTiles.includes(outcome.addTrapTile)) {
      room.state.trapTiles.push(outcome.addTrapTile);
    }

    this.pushLog(room, outcome.summary);

    this.broadcast(code, {
      type: 'wild_card_revealed',
      playerId,
      selectedIndex: safeIdx,
      card,
      blockedByShield: outcome.blockedByShield,
      move: outcome.move,
      extraTurn: outcome.extraTurn,
    });
    this.broadcast(code, { type: 'room_state', room: room.state });

    const revealMs = 4500 + (outcome.move ? outcome.move.walkPath.length * 240 + 600 : 0);

    const finalize = () => {
      room.pendingWildCard = null;
      if (!this.rooms.has(code) || room.state.phase !== 'wild_card') return;

      for (const upd of outcome.playerUpdates) {
        const target = room.state.players.find((p) => p.id === upd.playerId);
        if (!target) continue;
        if (typeof upd.tile === 'number') target.tile = upd.tile;
        if (typeof upd.skipTurns === 'number') target.skipTurns = upd.skipTurns;
        if (upd.statusEffect !== undefined) target.statusEffect = upd.statusEffect;
        if (typeof upd.snakeShields === 'number') target.snakeShields = upd.snakeShields;
        if (typeof upd.goldenShields === 'number') target.goldenShields = upd.goldenShields;
      }

      const previousTile = session.tile;
      room.state.wildCardSession = null;

      if (outcome.wonPlayerId) {
        room.state.phase = 'finished';
        room.state.winnerId = outcome.wonPlayerId;
        this.notifyMatchFinished(room, outcome.wonPlayerId);
        this.broadcast(code, { type: 'room_state', room: room.state });
        return;
      }

      if (outcome.needsDoubleDice) {
        const rollA = crypto.randomInt(1, 7);
        const rollB = crypto.randomInt(1, 7);
        room.state.phase = 'double_dice';
        room.state.doubleDiceSession = {
          playerId,
          rollA,
          rollB,
          expiresAt: Date.now() + 18_000,
        };
        this.broadcast(code, { type: 'room_state', room: room.state });
        if (player.isBot) {
          this.schedule(room, () => {
            this.pickDoubleDice(code, playerId, rollA >= rollB ? 'A' : 'B');
          }, 1100);
        }
        return;
      }

      if (outcome.needsSwapTarget) {
        room.state.phase = 'swap_target';
        room.state.swapTargetSession = {
          playerId,
          expiresAt: Date.now() + 18_000,
        };
        this.broadcast(code, { type: 'room_state', room: room.state });
        if (player.isBot) {
          const rivals = room.state.players.filter((p) => p.id !== playerId);
          const bestRival = rivals.sort((a, b) => b.tile - a.tile)[0];
          if (bestRival) {
            this.schedule(room, () => {
              this.pickSwapTarget(code, playerId, bestRival.id);
            }, 1100);
          }
        }
        return;
      }

      if (
        room.state.settings.mode !== 'classic' &&
        outcome.move !== null &&
        player.tile !== previousTile &&
        room.state.wildTiles.includes(player.tile) &&
        room.wildCardChainCount < 4
      ) {
        room.wildCardChainCount += 1;
        this.beginWildCardSession(room, player, true);
        return;
      }

      this.finishTurn(room, outcome.extraTurn);
    };

    const handle = this.schedule(room, finalize, revealMs);
    room.pendingWildCard = { handle, finalize };
  }

  public dismissWildCard(code: string, playerId: string) {
    const room = this.rooms.get(code);
    if (
      !room ||
      room.state.phase !== 'wild_card' ||
      !room.state.wildCardSession?.revealedCard ||
      !room.pendingWildCard
    ) {
      return;
    }
    const session = room.state.wildCardSession;
    if (session.playerId !== playerId && room.state.hostId !== playerId) {
      return;
    }
    const { handle, finalize } = room.pendingWildCard;
    clearTimeout(handle);
    room.timers.delete(handle);
    room.pendingWildCard = null;
    finalize();
  }

  public pickDoubleDice(code: string, playerId: string, choice: 'A' | 'B') {
    const room = this.rooms.get(code);
    if (!room || room.state.phase !== 'double_dice' || !room.state.doubleDiceSession) return;
    if (room.state.doubleDiceSession.playerId !== playerId) return;

    const session = room.state.doubleDiceSession;
    const player = room.state.players.find((p) => p.id === playerId);
    if (!player) return;

    const chosenValue = choice === 'A' ? session.rollA : session.rollB;
    room.state.doubleDiceSession = null;
    this.pushLog(room, `${player.name} chose ${chosenValue} from Double Dice (${session.rollA} / ${session.rollB})!`);
    this.executeDiceValue(room, player, chosenValue);
  }

  public pickSwapTarget(code: string, playerId: string, targetPlayerId: string) {
    const room = this.rooms.get(code);
    if (!room || room.state.phase !== 'swap_target' || !room.state.swapTargetSession) return;
    if (room.state.swapTargetSession.playerId !== playerId) return;

    const player = room.state.players.find((p) => p.id === playerId);
    const target = room.state.players.find((p) => p.id === targetPlayerId && p.id !== playerId);
    if (!player || !target) return;

    const move: MoveSequence = {
      id: crypto.randomBytes(4).toString('hex'),
      playerId,
      diceValue: null,
      fromTile: player.tile,
      walkPath: [],
      bounceFrom100: false,
      transitionType: 'swap',
      transitionFrom: player.tile,
      transitionTo: target.tile,
      finalTile: target.tile,
      summary: `${player.name} swapped tiles with ${target.name} (${player.tile} <-> ${target.tile})!`,
    };

    const temp = player.tile;
    player.tile = target.tile;
    target.tile = temp;
    room.state.swapTargetSession = null;
    room.state.lastMove = move;
    this.pushLog(room, move.summary);

    if (
      room.state.settings.mode !== 'classic' &&
      player.tile !== temp &&
      room.state.wildTiles.includes(player.tile) &&
      room.wildCardChainCount < 4
    ) {
      room.wildCardChainCount += 1;
      this.beginWildCardSession(room, player, true);
      return;
    }

    this.finishTurn(room, false);
  }

  private maybeTriggerNaturalDisaster(room: InternalRoom, now = Date.now()): boolean {
    if (now - room.lastDisasterAt < this.disasterIntervalMs) return false;
    return this.triggerNaturalDisaster(room, now, true);
  }

  private triggerNaturalDisaster(
    room: InternalRoom,
    now = Date.now(),
    advanceTurnAfter = true
  ): boolean {
    room.lastDisasterAt = now;

    if (room.state.settings.randomWeather) {
      room.state.settings.mapTheme = pickRandomMapTheme(room.state.settings.mapTheme);
    }

    const disasterType = pickDisasterForWeather(room.state.settings.mapTheme);
    const resolution = resolveNaturalDisaster({
      id: crypto.randomBytes(4).toString('hex'),
      type: disasterType,
      weather: room.state.settings.mapTheme,
      players: room.state.players,
    });

    room.state.phase = 'disaster';
    room.state.activeDisaster = resolution.disaster;
    this.pushLog(room, resolution.summary);
    this.broadcast(room.state.code, {
      type: 'natural_disaster',
      disaster: resolution.disaster,
    });
    this.broadcast(room.state.code, { type: 'room_state', room: room.state });

    this.schedule(room, () => {
      for (const upd of resolution.updates) {
        const target = room.state.players.find((p) => p.id === upd.playerId);
        if (!target) continue;
        if (typeof upd.tile === 'number') target.tile = upd.tile;
        if (typeof upd.skipTurns === 'number') target.skipTurns = upd.skipTurns;
        if (upd.statusEffect !== undefined) target.statusEffect = upd.statusEffect;
        if (typeof upd.goldenShields === 'number') target.goldenShields = upd.goldenShields;
      }
      room.state.activeDisaster = null;
      if (advanceTurnAfter) {
        this.finishTurn(room, false);
      } else {
        room.state.phase = 'rolling';
        this.setTurnClock(room);
        this.broadcast(room.state.code, { type: 'room_state', room: room.state });
        this.maybeTriggerBotTurn(room);
      }
    }, 2600);

    return true;
  }

  private finishTurn(room: InternalRoom, extraTurn: boolean) {
    if (extraTurn) {
      room.state.phase = 'rolling';
      room.state.turnNumber += 1;
      this.setTurnClock(room);
      this.broadcast(room.state.code, { type: 'room_state', room: room.state });
      this.maybeTriggerBotTurn(room);
      return;
    }

    const { nextIndex, skippedDetails } = advanceTurnIndex(
      room.state.players,
      room.state.currentTurnIndex
    );
    for (const skipped of skippedDetails) {
      if (skipped.reason === 'paralyzed') {
        this.pushLog(room, `${skipped.name} is paralyzed by lightning and cannot roll the dice!`);
      } else if (skipped.reason === 'frozen') {
        this.pushLog(room, `${skipped.name} is frozen and skips their turn!`);
      } else {
        this.pushLog(room, `${skipped.name}'s turn was skipped!`);
      }
    }

    room.state.currentTurnIndex = nextIndex;
    room.state.turnNumber += 1;
    if (room.state.settings.randomWeather && room.state.turnNumber % 4 === 0) {
      room.state.settings.mapTheme = pickRandomMapTheme(room.state.settings.mapTheme);
    }
    room.state.phase = 'rolling';
    this.setTurnClock(room);
    this.broadcast(room.state.code, { type: 'room_state', room: room.state });
    this.maybeTriggerBotTurn(room);
  }

  private maybeTriggerBotTurn(room: InternalRoom) {
    if (room.state.phase !== 'rolling') return;
    const active = room.state.players[room.state.currentTurnIndex];
    if (!active || !active.isBot) return;

    this.schedule(room, () => {
      if (room.state.phase === 'rolling' && room.state.players[room.state.currentTurnIndex]?.id === active.id) {
        this.rollDice(room.state.code, active.id);
      }
    }, 1050);
  }

  public tickTimeouts(now = Date.now()) {
    for (const room of this.rooms.values()) {
      const state = room.state;
      if (
        state.phase === 'lobby' ||
        state.phase === 'finished' ||
        state.phase === 'moving' ||
        state.phase === 'disaster'
      ) {
        continue;
      }

      if (state.phase === 'rolling' && now - room.lastDisasterAt >= this.disasterIntervalMs) {
        this.triggerNaturalDisaster(room, now, false);
        continue;
      }

      if (state.phase === 'rolling' && now >= state.turnExpiresAt) {
        const active = state.players[state.currentTurnIndex];
        if (active && !active.isBot) {
          active.inactiveStrikes += 1;
          this.pushLog(
            room,
            `${active.name} ${active.connected ? 'timed out' : 'is disconnected'} — turn skipped automatically.`
          );
          this.finishTurn(room, false);
        }
      } else if (state.phase === 'wild_card' && state.wildCardSession && now >= state.wildCardSession.expiresAt) {
        if (state.wildCardSession.selectedIndex === null) {
          this.pickWildCard(state.code, state.wildCardSession.playerId, crypto.randomInt(0, 3));
        }
      } else if (state.phase === 'double_dice' && state.doubleDiceSession && now >= state.doubleDiceSession.expiresAt) {
        const s = state.doubleDiceSession;
        this.pickDoubleDice(state.code, s.playerId, s.rollA >= s.rollB ? 'A' : 'B');
      } else if (state.phase === 'swap_target' && state.swapTargetSession && now >= state.swapTargetSession.expiresAt) {
        const s = state.swapTargetSession;
        const rivals = state.players.filter((p) => p.id !== s.playerId);
        if (rivals[0]) this.pickSwapTarget(state.code, s.playerId, rivals[0].id);
      }
    }
  }

  public getRoom(code: string): RoomState | undefined {
    return this.rooms.get(code.toUpperCase())?.state;
  }
}
