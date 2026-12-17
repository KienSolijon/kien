import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AvatarConfig,
  ClientToServerMessage,
  EmoteType,
  GameMode,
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

function getOrCreateToken(): string {
  try {
    let tok = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (!tok) {
      tok = Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem(TOKEN_STORAGE_KEY, tok);
    }
    return tok;
  } catch {
    return Math.random().toString(36).slice(2);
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

export function useMultiplayer(events: MultiplayerEvents) {
  const wsRef = useRef<WebSocket | null>(null);
  const eventsRef = useRef(events);
  eventsRef.current = events;

  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [publicRooms, setPublicRooms] = useState<PublicRoomListing[]>([]);
  const clientTokenRef = useRef<string>(getOrCreateToken());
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

  const connect = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState <= WebSocket.OPEN) return;

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setErrorMsg(null);

      // Flush buffered messages
      while (pendingQueueRef.current.length > 0) {
        const queued = pendingQueueRef.current.shift()!;
        ws.send(JSON.stringify(queued));
      }

      // Attempt automatic reconnect if we had an active room in this tab
      try {
        const savedCode = sessionStorage.getItem(LAST_ROOM_STORAGE_KEY);
        if (savedCode) {
          ws.send(
            JSON.stringify({
              type: 'reconnect',
              code: savedCode,
              clientToken: clientTokenRef.current,
            } satisfies ClientToServerMessage)
          );
        }
      } catch {
        // ignore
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
        setRoom(msg.room);
        setErrorMsg(null);
        try {
          sessionStorage.setItem(TOKEN_STORAGE_KEY, msg.clientToken);
          sessionStorage.setItem(LAST_ROOM_STORAGE_KEY, msg.room.code);
        } catch {
          // ignore
        }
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
      } else if (msg.type === 'error') {
        // Ignore silent reconnect miss
        if (!msg.message.includes('Room no longer exists') && !msg.message.includes('Session token')) {
          setErrorMsg(msg.message);
        } else {
          try {
            sessionStorage.removeItem(LAST_ROOM_STORAGE_KEY);
          } catch {
            // ignore
          }
        }
      }
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = window.setTimeout(connect, 1500);
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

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

  const createRoom = useCallback(
    (playerName: string, avatar: AvatarConfig, settings: RoomSettings) => {
      leftRoomRef.current = false;
      setErrorMsg(null);
      send({
        type: 'create_room',
        playerName,
        avatar,
        settings,
        clientToken: clientTokenRef.current,
      });
    },
    [send]
  );

  const joinRoom = useCallback(
    (code: string, playerName: string, avatar: AvatarConfig) => {
      leftRoomRef.current = false;
      setErrorMsg(null);
      send({
        type: 'join_room',
        code,
        playerName,
        avatar,
        clientToken: clientTokenRef.current,
      });
    },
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
      setErrorMsg(null);
      send({
        type: 'quick_match',
        playerName,
        avatar,
        mode,
        mapTheme,
        randomWeather,
        clientToken: clientTokenRef.current,
      });
    },
    [send]
  );

  const leaveRoom = useCallback(() => {
    leftRoomRef.current = true;
    send({ type: 'leave_room' });
    setRoom(null);
    setPlayerId(null);
    try {
      sessionStorage.removeItem(LAST_ROOM_STORAGE_KEY);
    } catch {
      // ignore
    }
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

  return {
    connected,
    room,
    playerId,
    errorMsg,
    clearError: () => setErrorMsg(null),
    publicRooms,
    refreshPublicRooms,
    createRoom,
    joinRoom,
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
  };
}
