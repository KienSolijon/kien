export type GameMode = 'classic' | 'wild' | 'chaos';
export type MapTheme = 'summer' | 'spring' | 'snow' | 'fall' | 'rain' | 'storm';
export type NaturalDisasterId =
  | 'earthquake'
  | 'lightning_strike'
  | 'tsunami'
  | 'tornado'
  | 'meteor_shower'
  | 'blizzard';

export interface BoardLink {
  from: number;
  to: number;
  label: string;
}

export type Hairstyle = 'spiky' | 'bob' | 'mohawk' | 'ponytail' | 'curly' | 'crown_cut';
export type OutfitStyle =
  | 'mecha'
  | 'astronaut'
  | 'dino'
  | 'shadow'
  | 'cyber'
  | 'explorer'
  | 'tiger'
  | 'knight'
  | 'diver'
  | 'steampunk'
  | 'royal'
  | 'tracksuit'
  | 'pirate'
  | 'wizard';
export type HatStyle =
  | 'none'
  | 'helmet'
  | 'astro_helmet'
  | 'dino_hood'
  | 'ninja_hood'
  | 'cyber_helmet'
  | 'safari_hat'
  | 'tiger_hood'
  | 'knight_helm'
  | 'diver_mask'
  | 'aviator_hat'
  | 'cap'
  | 'crown'
  | 'tophat'
  | 'headband'
  | 'wizard_hat';
export type GlassesStyle = 'none' | 'round' | 'shades' | 'visor' | 'monocle';
export type AccessoryStyle = 'none' | 'backpack' | 'cape' | 'scarf' | 'wings' | 'katana' | 'scuba_tank';
export type ShoeStyle = 'sneakers' | 'boots' | 'loafers' | 'rocket_boots' | 'flippers';
export type EmoteType = 'wave' | 'cheer' | 'laugh' | 'flex';
export type VictoryDanceType = 'spin_jump' | 'disco' | 'flip' | 'royal_bow';

export interface AvatarConfig {
  hairstyle: Hairstyle;
  hairColor: string;
  skinTone: string;
  outfit: OutfitStyle;
  outfitColor: string;
  hat: HatStyle;
  glasses: GlassesStyle;
  accessory: AccessoryStyle;
  shoes: ShoeStyle;
  emote: EmoteType;
  victoryDance: VictoryDanceType;
}

export const DEFAULT_AVATAR: AvatarConfig = {
  hairstyle: 'spiky',
  hairColor: '#2B1B17',
  skinTone: '#FFDFC4',
  outfit: 'mecha',
  outfitColor: '#38BDF8',
  hat: 'helmet',
  glasses: 'none',
  accessory: 'none',
  shoes: 'sneakers',
  emote: 'wave',
  victoryDance: 'spin_jump',
};

export const AVATAR_PALETTE_SWATCHES = {
  hairColors: ['#1C1917', '#5C3A21', '#D97706', '#FACC15', '#DC2626', '#EC4899', '#6366F1', '#E2E8F0'],
  skinTones: ['#FFDFC4', '#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#5C3317'],
  outfitColors: [
    '#38BDF8',
    '#F8FAFC',
    '#84CC16',
    '#1E293B',
    '#EC4899',
    '#C2B280',
    '#F97316',
    '#94A3B8',
    '#0D9488',
    '#78350F',
    '#10B981',
    '#F59E0B',
    '#EF4444',
    '#8B5CF6',
  ],
};

export const PLAYER_COLORS = [
  '#0EA5E9',
  '#F59E0B',
  '#10B981',
  '#EF4444',
  '#8B5CF6',
  '#EC4899',
  '#14B8A6',
  '#F97316',
  '#6366F1',
  '#84CC16',
];

export type WildCardPolarity = 'good' | 'bad';

export type WildCardId =
  | 'lucky_boost'
  | 'super_ladder'
  | 'extra_turn'
  | 'snake_protection'
  | 'double_dice'
  | 'player_swap'
  | 'golden_shield'
  | 'lucky_escape'
  | 'snake_attack'
  | 'broken_ladder'
  | 'reverse_movement'
  | 'steal_a_turn'
  | 'heavy_curse'
  | 'dice_freeze'
  | 'position_swap'
  | 'trap_tile';

export interface WildCard {
  id: WildCardId;
  name: string;
  polarity: WildCardPolarity;
  description: string;
  badgeText: string;
  backStyle: 'sunburst' | 'serpent' | 'prism';
}

export interface PlayerLobbyPosition {
  x: number;
  z: number;
  rotY: number;
}

export interface PlayerState {
  id: string;
  accountId?: string;
  name: string;
  slotIndex: number;
  isBot: boolean;
  isHost: boolean;
  isReady: boolean;
  connected: boolean;
  tile: number;
  skipTurns: number;
  statusEffect?: 'paralyzed' | 'frozen' | null;
  snakeShields: number;
  goldenShields: number;
  avatar: AvatarConfig;
  lobbyPos: PlayerLobbyPosition;
  lastEmote?: { type: EmoteType; at: number };
  inactiveStrikes: number;
}

export interface RoomSettings {
  mode: GameMode;
  mapTheme: MapTheme;
  randomWeather?: boolean;
  isPrivate: boolean;
  maxPlayers: number;
  turnTimeoutSec: number;
}

export type MatchPhase =
  | 'lobby'
  | 'rolling'
  | 'moving'
  | 'wild_card'
  | 'double_dice'
  | 'swap_target'
  | 'disaster'
  | 'finished';

export interface NaturalDisasterEvent {
  id: string;
  type: NaturalDisasterId;
  name: string;
  description: string;
  weather: MapTheme;
  targetPlayerIds: string[];
  targetTiles: number[];
  playerMoves: Array<{ playerId: string; fromTile: number; toTile: number }>;
  paralyzedPlayerIds: string[];
  frozenPlayerIds: string[];
  triggeredAt: number;
}

export interface WildCardSession {
  playerId: string;
  tile: number;
  choices: WildCard[];
  selectedIndex: number | null;
  revealedCard: WildCard | null;
  blockedByShield: boolean;
  expiresAt: number;
}

export interface DoubleDiceSession {
  playerId: string;
  rollA: number;
  rollB: number;
  expiresAt: number;
}

export interface SwapTargetSession {
  playerId: string;
  expiresAt: number;
}

export interface MoveSequence {
  id: string;
  playerId: string;
  diceValue: number | null;
  fromTile: number;
  walkPath: number[];
  bounceFrom100: boolean;
  transitionType: 'none' | 'ladder' | 'snake' | 'card_jump' | 'swap';
  transitionFrom: number | null;
  transitionTo: number | null;
  finalTile: number;
  shieldConsumed?: 'snake' | 'golden' | null;
  summary: string;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  color: string;
  text: string;
  emote?: EmoteType;
  at: number;
}

export type FriendStatus = 'offline' | 'menu' | 'lobby' | 'playing';

export interface LeaderboardEntry {
  accountId: string;
  displayName: string;
  friendCode: string;
  outfitColor: string;
  wins: number;
  gamesPlayed: number;
  online: boolean;
  updatedAt: number;
}

export interface FriendEntry {
  accountId: string;
  displayName: string;
  friendCode: string;
  outfitColor: string;
  status: FriendStatus;
  roomCode: string | null;
  roomPhase: MatchPhase | null;
}

export interface FriendRequestItem {
  id: string;
  fromAccountId: string;
  fromName: string;
  fromCode: string;
  fromColor: string;
  toAccountId: string;
  toName: string;
  toCode: string;
  createdAt: number;
}

export interface LobbyInviteItem {
  id: string;
  fromAccountId: string;
  fromName: string;
  roomCode: string;
  roomPhase: MatchPhase;
  mode: GameMode;
  createdAt: number;
}

export interface JoinRequestItem {
  id: string;
  fromAccountId: string;
  fromName: string;
  fromColor: string;
  roomCode: string;
  createdAt: number;
}

export interface SpectatorState {
  id: string;
  accountId: string;
  name: string;
  outfitColor: string;
  queuedForNextMatch: boolean;
}

export interface RoomState {
  code: string;
  hostId: string;
  phase: MatchPhase;
  settings: RoomSettings;
  players: PlayerState[];
  spectators: SpectatorState[];
  currentTurnIndex: number;
  turnStartedAt: number;
  turnExpiresAt: number;
  turnNumber: number;
  winnerId: string | null;
  wildCardSession: WildCardSession | null;
  doubleDiceSession: DoubleDiceSession | null;
  swapTargetSession: SwapTargetSession | null;
  activeDisaster: NaturalDisasterEvent | null;
  lastMove: MoveSequence | null;
  ladders: BoardLink[];
  snakes: BoardLink[];
  wildTiles: number[];
  trapTiles: number[];
  chat: ChatMessage[];
  eventLog: string[];
}

export interface PublicRoomListing {
  code: string;
  hostName: string;
  mode: GameMode;
  playerCount: number;
  maxPlayers: number;
  spectatorCount: number;
  phase: MatchPhase;
}

export type ClientToServerMessage =
  | {
      type: 'register_presence';
      accountId: string;
      previousGuestId?: string;
      displayName: string;
      friendCode: string;
      avatar: AvatarConfig;
      clientToken: string;
      wins: number;
      gamesPlayed: number;
      savedFriendIds?: string[];
    }
  | {
      type: 'create_room';
      playerName: string;
      avatar: AvatarConfig;
      settings: RoomSettings;
      clientToken: string;
      accountId?: string;
    }
  | {
      type: 'join_room';
      code: string;
      playerName: string;
      avatar: AvatarConfig;
      clientToken: string;
      accountId?: string;
    }
  | {
      type: 'spectate_room';
      code: string;
      playerName: string;
      avatar: AvatarConfig;
      clientToken: string;
      accountId?: string;
      queueForNext?: boolean;
    }
  | {
      type: 'queue_next_match';
      queued: boolean;
    }
  | {
      type: 'quick_match';
      playerName: string;
      avatar: AvatarConfig;
      mode: GameMode;
      mapTheme?: MapTheme;
      randomWeather?: boolean;
      clientToken: string;
      accountId?: string;
    }
  | {
      type: 'reconnect';
      code: string;
      clientToken: string;
      accountId?: string;
    }
  | {
      type: 'update_avatar';
      avatar: AvatarConfig;
      playerName?: string;
    }
  | {
      type: 'toggle_ready';
    }
  | {
      type: 'update_settings';
      settings: Partial<RoomSettings>;
    }
  | {
      type: 'add_bot';
      count?: number;
    }
  | {
      type: 'remove_bot';
      botId: string;
    }
  | {
      type: 'kick_player';
      playerId: string;
    }
  | {
      type: 'start_match';
    }
  | {
      type: 'lobby_move';
      x: number;
      z: number;
      rotY: number;
    }
  | {
      type: 'send_emote';
      emote: EmoteType;
    }
  | {
      type: 'send_chat';
      text: string;
    }
  | {
      type: 'roll_dice';
    }
  | {
      type: 'pick_wild_card';
      index: number;
    }
  | {
      type: 'dismiss_wild_card';
    }
  | {
      type: 'pick_double_dice';
      choice: 'A' | 'B';
    }
  | {
      type: 'pick_swap_target';
      targetPlayerId: string;
    }
  | {
      type: 'play_again';
    }
  | {
      type: 'leave_room';
    }
  | {
      type: 'send_friend_request';
      query: string;
    }
  | {
      type: 'respond_friend_request';
      requestId: string;
      accept: boolean;
    }
  | {
      type: 'remove_friend';
      targetAccountId: string;
    }
  | {
      type: 'send_lobby_invite';
      targetAccountId: string;
    }
  | {
      type: 'send_join_request';
      targetAccountId: string;
    }
  | {
      type: 'respond_join_request';
      requestId: string;
      accept: boolean;
    };

export type ServerToClientMessage =
  | {
      type: 'connected';
      serverTime: number;
    }
  | {
      type: 'room_joined';
      playerId: string;
      clientToken: string;
      room: RoomState;
      isSpectator?: boolean;
    }
  | {
      type: 'room_state';
      room: RoomState;
    }
  | {
      type: 'dice_rolled';
      playerId: string;
      diceValue: number;
      rollId: string;
      move: MoveSequence;
    }
  | {
      type: 'wild_card_revealed';
      playerId: string;
      selectedIndex: number;
      card: WildCard;
      blockedByShield: boolean;
      move: MoveSequence | null;
      extraTurn: boolean;
    }
  | {
      type: 'natural_disaster';
      disaster: NaturalDisasterEvent;
    }
  | {
      type: 'social_state';
      myFriendCode: string;
      friends: FriendEntry[];
      incomingFriendRequests: FriendRequestItem[];
      outgoingFriendRequests: FriendRequestItem[];
      incomingInvites: LobbyInviteItem[];
      incomingJoinRequests: JoinRequestItem[];
      leaderboard: LeaderboardEntry[];
    }
  | {
      type: 'social_notice';
      level: 'info' | 'success' | 'error';
      message: string;
    }
  | {
      type: 'join_request_accepted';
      roomCode: string;
      asSpectator: boolean;
    }
  | {
      type: 'error';
      message: string;
    };
