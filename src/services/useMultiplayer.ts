import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AvatarConfig,
  ClientToServerMessage,
  EmoteType,
  FriendEntry,
  FriendRequestItem,
  GameMode,
  JoinRequestItem,
  LeaderboardEntry,
  LobbyInviteItem,
  MapTheme,
  MoveSequence,
  NaturalDisasterEvent,
  PublicRoomListing,
  RoomSettings,
  RoomState,
  ServerToClientMessage,
  WildCard,
} from '../game/types';

const TOKEN_STORAGE_KEY = 'slw_client_token_v1';
const LAST_ROOM_STORAGE_KEY = 'slw_last_room_v1';
const GUEST_ID_KEY = 'slw_guest_id_v1';
const FRIEND_CODE_KEY = 'slw_friend_code_v1';
const SAVED_FRIENDS_KEY = 'slw_friends_v1';
const LAST_ROOM_TTL_MS = 15 * 60 * 1000;

function getOrCreateToken(): string {
  try {
    let tok = localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (!tok) {
      tok = Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
    localStorage.setItem(TOKEN_STORAGE_KEY, tok);
    return tok;
  } catch {
    return Math.random().toString(36).slice(2);
  }
}

export function getOrCreateGuestAccountId(): string {
  try {
    let id = localStorage.getItem(GUEST_ID_KEY);
    if (!id) {
      id = `guest_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
      localStorage.setItem(GUEST_ID_KEY, id);
    }
    return id;
  } catch {
    return `guest_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getOrCreateLocalFriendCode(): string {
  try {
    let code = localStorage.getItem(FRIEND_CODE_KEY);
    if (!code || code.length < 5) {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
      localStorage.setItem(FRIEND_CODE_KEY, code);
    }
    return code;
  } catch {
    return '';
  }
}

function readSavedFriendIds(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_FRIENDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeSavedFriendIds(ids: string[]) {
  try {
    localStorage.setItem(SAVED_FRIENDS_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

function saveLastRoomCode(code: string) {
  try {
    localStorage.setItem(LAST_ROOM_STORAGE_KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    // ignore
  }
}

function readLastRoomCode(): string | null {
  try {
    const raw = localStorage.getItem(LAST_ROOM_STORAGE_KEY);
    if (!raw) return null;
    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw) as { code?: string; at?: number };
      if (!parsed.code || !parsed.at || Date.now() - parsed.at > LAST_ROOM_TTL_MS) {
        localStorage.removeItem(LAST_ROOM_STORAGE_KEY);
        return null;
      }
      return parsed.code;
    }
    return raw;
  } catch {
    return null;
  }
}

function clearLastRoomCode() {
  try {
    localStorage.removeItem(LAST_ROOM_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export interface MultiplayerEvents {
  onDiceRolled?: (playerId: string, diceValue: number, move: MoveSequence) => void;
  onWildCardRevealed?: (
    playerId: string,
    selectedIndex: number,
    card: WildCard,
    blockedByShield: boolean
  ) => void;
  onNaturalDisaster?: (disaster: NaturalDisasterEvent) => void;
}

export interface PresenceProfile {
  accountId: string;
  previousGuestId?: string;
  ready?: boolean;
  displayName: string;
  avatar: AvatarConfig;
  wins: number;
  gamesPlayed: number;
}

export interface SocialStateSnapshot {
  myFriendCode: string;
  friends: FriendEntry[];
  incomingFriendRequests: FriendRequestItem[];
  outgoingFriendRequests: FriendRequestItem[];
  incomingInvites: LobbyInviteItem[];
  incomingJoinRequests: JoinRequestItem[];
  leaderboard: LeaderboardEntry[];
}

export function useMultiplayer(events: MultiplayerEvents, presence: PresenceProfile) {
  const wsRef = useRef<WebSocket | null>(null);
  const eventsRef = useRef(events);
  eventsRef.current = events;
  const presenceRef = useRef(presence);
  presenceRef.current = presence;

  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [isSpectator, setIsSpectator] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [publicRooms, setPublicRooms] = useState<PublicRoomListing[]>([]);
  const [socialNotice, setSocialNotice] = useState<{
    id: number;
    level: 'info' | 'success' | 'error';
    message: string;
  } | null>(null);
  const [socialState, setSocialState] = useState<SocialStateSnapshot>(() => ({
    myFriendCode: getOrCreateLocalFriendCode(),
    friends: [],
    incomingFriendRequests: [],
    outgoingFriendRequests: [],
    incomingInvites: [],
    incomingJoinRequests: [],
    leaderboard: [],
  }));

  const clientTokenRef = useRef<string>(getOrCreateToken());
  const friendCodeRef = useRef<string>(getOrCreateLocalFriendCode());
  const reconnectTimerRef = useRef<number | null>(null);
  const pendingQueueRef = useRef<ClientToServerMessage[]>([]);
  const leftRoomRef = useRef(false);

  const send = useCallback((msg: ClientToServerMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    } else {
      pendingQueueRef.current.push(msg);
    }
  }, []);

  const emitPresence = useCallback((ws?: WebSocket | null) => {
    const p = presenceRef.current;
    if (p.ready === false) return;
    const payload: ClientToServerMessage = {
      type: 'register_presence',
      accountId: p.accountId,
      previousGuestId: p.previousGuestId,
      displayName: p.displayName,
      friendCode: friendCodeRef.current,
      avatar: p.avatar,
      clientToken: clientTokenRef.current,
      wins: p.wins,
      gamesPlayed: p.gamesPlayed,
      savedFriendIds: readSavedFriendIds(),
    };
    const target = ws ?? wsRef.current;
    if (target && target.readyState === WebSocket.OPEN) {
      target.send(JSON.stringify(payload));
    }
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState <= WebSocket.OPEN) return;

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setErrorMsg(null);
      emitPresence(ws);

      // Flush buffered messages
      while (pendingQueueRef.current.length > 0) {
        const queued = pendingQueueRef.current.shift()!;
        ws.send(JSON.stringify(queued));
      }

      // Attempt automatic reconnect if we exited accidentally and reopened within TTL
      const savedCode = readLastRoomCode();
      if (savedCode) {
        ws.send(
          JSON.stringify({
            type: 'reconnect',
            code: savedCode,
            clientToken: clientTokenRef.current,
            accountId: presenceRef.current.accountId,
          } satisfies ClientToServerMessage)
        );
      }
    };

    ws.onmessage = (evt) => {
      let msg: ServerToClientMessage;
      try {
        msg = JSON.parse(evt.data as string) as ServerToClientMessage;
      } catch {
        return;
      }

      if (msg.type === 'room_joined') {
        leftRoomRef.current = false;
        clientTokenRef.current = msg.clientToken;
        setPlayerId(msg.playerId);
        setIsSpectator(Boolean(msg.isSpectator));
        setRoom(msg.room);
        setErrorMsg(null);
        try {
          localStorage.setItem(TOKEN_STORAGE_KEY, msg.clientToken);
        } catch {
          // ignore
        }
        saveLastRoomCode(msg.room.code);
      } else if (msg.type === 'room_state') {
        if (leftRoomRef.current) return;
        setRoom(msg.room);
      } else if (msg.type === 'dice_rolled') {
        if (leftRoomRef.current) return;
        eventsRef.current.onDiceRolled?.(msg.playerId, msg.diceValue, msg.move);
      } else if (msg.type === 'wild_card_revealed') {
        if (leftRoomRef.current) return;
        eventsRef.current.onWildCardRevealed?.(
          msg.playerId,
          msg.selectedIndex,
          msg.card,
          msg.blockedByShield
        );
      } else if (msg.type === 'natural_disaster') {
        if (leftRoomRef.current) return;
        eventsRef.current.onNaturalDisaster?.(msg.disaster);
      } else if (msg.type === 'social_state') {
        if (msg.myFriendCode) {
          friendCodeRef.current = msg.myFriendCode;
          try {
            localStorage.setItem(FRIEND_CODE_KEY, msg.myFriendCode);
          } catch {
            // ignore
          }
        }
        writeSavedFriendIds(msg.friends.map((f) => f.accountId));
        setSocialState({
          myFriendCode: msg.myFriendCode || friendCodeRef.current,
          friends: msg.friends,
          incomingFriendRequests: msg.incomingFriendRequests,
          outgoingFriendRequests: msg.outgoingFriendRequests,
          incomingInvites: msg.incomingInvites,
          incomingJoinRequests: msg.incomingJoinRequests,
          leaderboard: msg.leaderboard,
        });
      } else if (msg.type === 'social_notice') {
        setSocialNotice({
          id: Date.now() + Math.random(),
          level: msg.level,
          message: msg.message,
        });
      } else if (msg.type === 'error') {
        if (!msg.message.includes('Room no longer exists') && !msg.message.includes('Session token')) {
          setErrorMsg(msg.message);
        } else {
          clearLastRoomCode();
        }
      }
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = window.setTimeout(connect, 1500);
    };
  }, [emitPresence]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  // Re-sync presence when player signs in, edits name/avatar, or updates stats
  const avatarKey = JSON.stringify(presence.avatar);
  useEffect(() => {
    if (connected && presence.ready !== false) {
      emitPresence();
    }
  }, [
    connected,
    presence.ready,
    presence.accountId,
    presence.previousGuestId,
    presence.displayName,
    presence.wins,
    presence.gamesPlayed,
    avatarKey,
    emitPresence,
  ]);

  const refreshPublicRooms = useCallback(async () => {
    try {
      const res = await fetch('/api/rooms');
      if (!res.ok) return;
      const data = (await res.json()) as { rooms: PublicRoomListing[] };
      setPublicRooms(data.rooms ?? []);
    } catch {
      // ignore transient poll error
    }
  }, []);

  const refreshLeaderboard = useCallback(async () => {
    try {
      const res = await fetch('/api/leaderboard');
      if (!res.ok) return;
      const data = (await res.json()) as { leaderboard: LeaderboardEntry[] };
      if (Array.isArray(data.leaderboard)) {
        setSocialState((prev) => ({ ...prev, leaderboard: data.leaderboard }));
      }
    } catch {
      // ignore transient poll error
    }
  }, []);

  const createRoom = useCallback(
    (playerName: string, avatar: AvatarConfig, settings: RoomSettings) => {
      leftRoomRef.current = false;
      setIsSpectator(false);
      setErrorMsg(null);
      send({
        type: 'create_room',
        playerName,
        avatar,
        settings,
        clientToken: clientTokenRef.current,
        accountId: presenceRef.current.accountId,
      });
    },
    [send]
  );

  const joinRoom = useCallback(
    (code: string, playerName: string, avatar: AvatarConfig) => {
      leftRoomRef.current = false;
      setIsSpectator(false);
      setErrorMsg(null);
      send({
        type: 'join_room',
        code,
        playerName,
        avatar,
        clientToken: clientTokenRef.current,
        accountId: presenceRef.current.accountId,
      });
    },
    [send]
  );

  const spectateRoom = useCallback(
    (code: string, playerName: string, avatar: AvatarConfig, queueForNext = false) => {
      leftRoomRef.current = false;
      setErrorMsg(null);
      send({
        type: 'spectate_room',
        code,
        playerName,
        avatar,
        clientToken: clientTokenRef.current,
        accountId: presenceRef.current.accountId,
        queueForNext,
      });
    },
    [send]
  );

  const queueNextMatch = useCallback(
    (queued: boolean) => send({ type: 'queue_next_match', queued }),
    [send]
  );

  const quickMatch = useCallback(
    (
      playerName: string,
      avatar: AvatarConfig,
      mode: GameMode,
      mapTheme: MapTheme = 'summer',
      randomWeather = false
    ) => {
      leftRoomRef.current = false;
      setIsSpectator(false);
      setErrorMsg(null);
      send({
        type: 'quick_match',
        playerName,
        avatar,
        mode,
        mapTheme,
        randomWeather,
        clientToken: clientTokenRef.current,
        accountId: presenceRef.current.accountId,
      });
    },
    [send]
  );

  const leaveRoom = useCallback(() => {
    leftRoomRef.current = true;
    send({ type: 'leave_room' });
    setRoom(null);
    setPlayerId(null);
    setIsSpectator(false);
    clearLastRoomCode();
  }, [send]);

  const updateAvatar = useCallback(
    (avatar: AvatarConfig, playerName?: string) => {
      send({ type: 'update_avatar', avatar, playerName });
    },
    [send]
  );

  const toggleReady = useCallback(() => send({ type: 'toggle_ready' }), [send]);
  const updateSettings = useCallback(
    (settings: Partial<RoomSettings>) => send({ type: 'update_settings', settings }),
    [send]
  );
  const addBot = useCallback((count = 1) => send({ type: 'add_bot', count }), [send]);
  const removeBot = useCallback((botId: string) => send({ type: 'remove_bot', botId }), [send]);
  const kickPlayer = useCallback(
    (targetId: string) => send({ type: 'kick_player', playerId: targetId }),
    [send]
  );
  const startMatch = useCallback(() => send({ type: 'start_match' }), [send]);
  const moveLobby = useCallback(
    (x: number, z: number, rotY: number) => send({ type: 'lobby_move', x, z, rotY }),
    [send]
  );
  const sendEmote = useCallback((emote: EmoteType) => send({ type: 'send_emote', emote }), [send]);
  const sendChat = useCallback((text: string) => send({ type: 'send_chat', text }), [send]);
  const rollDice = useCallback(() => send({ type: 'roll_dice' }), [send]);
  const pickWildCard = useCallback(
    (index: number) => send({ type: 'pick_wild_card', index }),
    [send]
  );
  const dismissWildCard = useCallback(() => send({ type: 'dismiss_wild_card' }), [send]);
  const pickDoubleDice = useCallback(
    (choice: 'A' | 'B') => send({ type: 'pick_double_dice', choice }),
    [send]
  );
  const pickSwapTarget = useCallback(
    (targetPlayerId: string) => send({ type: 'pick_swap_target', targetPlayerId }),
    [send]
  );
  const playAgain = useCallback(() => send({ type: 'play_again' }), [send]);

  // Friend & invite actions
  const sendFriendRequest = useCallback(
    (query: string) => send({ type: 'send_friend_request', query }),
    [send]
  );
  const respondFriendRequest = useCallback(
    (requestId: string, accept: boolean) =>
      send({ type: 'respond_friend_request', requestId, accept }),
    [send]
  );
  const removeFriend = useCallback(
    (targetAccountId: string) => send({ type: 'remove_friend', targetAccountId }),
    [send]
  );
  const sendLobbyInvite = useCallback(
    (targetAccountId: string) => send({ type: 'send_lobby_invite', targetAccountId }),
    [send]
  );
  const sendJoinRequest = useCallback(
    (targetAccountId: string) => send({ type: 'send_join_request', targetAccountId }),
    [send]
  );
  const respondJoinRequest = useCallback(
    (requestId: string, accept: boolean) =>
      send({ type: 'respond_join_request', requestId, accept }),
    [send]
  );
  const dismissInvite = useCallback((inviteId: string) => {
    setSocialState((prev) => ({
      ...prev,
      incomingInvites: prev.incomingInvites.filter((i) => i.id !== inviteId),
    }));
  }, []);

  return {
    connected,
    room,
    playerId,
    isSpectator,
    errorMsg,
    clearError: () => setErrorMsg(null),
    publicRooms,
    refreshPublicRooms,
    refreshLeaderboard,
    socialState,
    socialNotice,
    dismissSocialNotice: () => setSocialNotice(null),
    createRoom,
    joinRoom,
    spectateRoom,
    queueNextMatch,
    quickMatch,
    leaveRoom,
    updateAvatar,
    toggleReady,
    updateSettings,
    addBot,
    removeBot,
    kickPlayer,
    startMatch,
    moveLobby,
    sendEmote,
    sendChat,
    rollDice,
    pickWildCard,
    dismissWildCard,
    pickDoubleDice,
    pickSwapTarget,
    playAgain,
    sendFriendRequest,
    respondFriendRequest,
    removeFriend,
    sendLobbyInvite,
    sendJoinRequest,
    respondJoinRequest,
    dismissInvite,
  };
}
