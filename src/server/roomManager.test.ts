import test from 'node:test';
import assert from 'node:assert/strict';
import { NATURAL_DISASTER_INTERVAL_MS, RoomManager } from './roomManager.ts';
import { DEFAULT_AVATAR, type ServerToClientMessage } from '../game/types.ts';
import { WILD_CARD_CATALOG } from '../game/wildCards.ts';

test('RoomManager supports up to 10 players, prevents 11th, and handles reconnect', () => {
  const sent: Array<{ code: string; msg: ServerToClientMessage }> = [];
  const manager = new RoomManager(
    (code, msg) => sent.push({ code, msg }),
    () => {}
  );

  const created = manager.createRoom({
    playerName: 'Host',
    avatar: DEFAULT_AVATAR,
    settings: { mode: 'wild', mapTheme: 'summer', isPrivate: true, maxPlayers: 10, turnTimeoutSec: 25 },
    clientToken: 'tok_host',
  });
  assert.equal(created.room.code.length, 6);
  assert.equal(created.room.players.length, 1);

  for (let i = 2; i <= 10; i++) {
    const joined = manager.joinRoom({
      code: created.room.code,
      playerName: `Player ${i}`,
      avatar: DEFAULT_AVATAR,
      clientToken: `tok_${i}`,
    });
    assert.equal(joined.ok, true);
  }

  const room = manager.getRoom(created.room.code)!;
  assert.equal(room.players.length, 10);

  // 11th player rejected
  const eleventh = manager.joinRoom({
    code: created.room.code,
    playerName: 'Player 11',
    avatar: DEFAULT_AVATAR,
    clientToken: 'tok_11',
  });
  assert.equal(eleventh.ok, false);

  // Start match & test disconnect + reconnect
  const started = manager.startMatch(created.room.code, created.playerId);
  assert.equal(started.ok, true);
  assert.equal(room.phase, 'rolling');

  const p2 = room.players[1];
  manager.handleDisconnect(created.room.code, p2.id);
  assert.equal(p2.connected, false);

  const reconnected = manager.reconnect({
    code: created.room.code,
    clientToken: 'tok_2',
  });
  assert.equal(reconnected.ok, true);
  assert.equal(p2.connected, true);
});

test('RoomManager automatically skips inactive player after turn timeout', () => {
  const manager = new RoomManager(() => {}, () => {});
  const created = manager.createRoom({
    playerName: 'Host',
    avatar: DEFAULT_AVATAR,
    settings: { mode: 'classic', mapTheme: 'snow', isPrivate: false, maxPlayers: 4, turnTimeoutSec: 15 },
    clientToken: 'tok_1',
  });
  manager.joinRoom({
    code: created.room.code,
    playerName: 'Friend',
    avatar: DEFAULT_AVATAR,
    clientToken: 'tok_2',
  });
  manager.startMatch(created.room.code, created.playerId);

  const room = manager.getRoom(created.room.code)!;
  assert.equal(room.currentTurnIndex, 0);

  // Simulate timeout passing
  manager.tickTimeouts(room.turnExpiresAt + 100);
  assert.equal(room.currentTurnIndex, 1);
  assert.equal(room.players[0].inactiveStrikes, 1);
});

test('RoomManager leaveRoom cleans up room when last human leaves finished match', () => {
  const manager = new RoomManager(() => {}, () => {});
  const created = manager.createRoom({
    playerName: 'Winner',
    avatar: DEFAULT_AVATAR,
    settings: { mode: 'wild', mapTheme: 'storm', isPrivate: true, maxPlayers: 4, turnTimeoutSec: 25 },
    clientToken: 'tok_w',
  });
  manager.addBot(created.room.code, created.playerId, 1);
  manager.startMatch(created.room.code, created.playerId);
  const room = manager.getRoom(created.room.code)!;
  assert.equal(room.settings.mapTheme, 'storm');
  assert.equal(room.ladders.length, 8);
  assert.equal(room.snakes.length, 8);

  const firstLadders = JSON.stringify(room.ladders);
  room.phase = 'finished';
  room.winnerId = created.playerId;

  manager.playAgain(created.room.code, created.playerId);
  assert.equal(room.ladders.length, 8);
  assert.equal(room.snakes.length, 8);
  assert.notEqual(JSON.stringify(room.ladders), firstLadders);

  room.phase = 'finished';
  room.winnerId = created.playerId;
  manager.leaveRoom(created.room.code, created.playerId);
  assert.equal(manager.getRoom(created.room.code), undefined);
});

test('RoomManager supports spring map and randomWeather on startMatch and playAgain', () => {
  const manager = new RoomManager(() => {}, () => {});
  const created = manager.createRoom({
    playerName: 'WeatherHost',
    avatar: DEFAULT_AVATAR,
    settings: {
      mode: 'wild',
      mapTheme: 'spring',
      randomWeather: true,
      isPrivate: true,
      maxPlayers: 4,
      turnTimeoutSec: 25,
    },
    clientToken: 'tok_rw',
  });
  manager.addBot(created.room.code, created.playerId, 1);
  manager.startMatch(created.room.code, created.playerId);
  const room = manager.getRoom(created.room.code)!;
  assert.equal(room.settings.randomWeather, true);
  assert.notEqual(room.settings.mapTheme, undefined);

  const prevTheme = room.settings.mapTheme;
  room.phase = 'finished';
  room.winnerId = created.playerId;
  manager.playAgain(created.room.code, created.playerId);
  assert.notEqual(room.settings.mapTheme, prevTheme);
});

test('RoomManager triggers natural disasters on a 3-minute interval', () => {
  assert.equal(NATURAL_DISASTER_INTERVAL_MS, 3 * 60 * 1000);

  const disasterEvents: ServerToClientMessage[] = [];
  const manager = new RoomManager(
    (_code, msg) => {
      if (msg.type === 'natural_disaster') disasterEvents.push(msg);
    },
    () => {}
  );

  const created = manager.createRoom({
    playerName: 'TimerHost',
    avatar: DEFAULT_AVATAR,
    settings: {
      mode: 'wild',
      mapTheme: 'storm',
      randomWeather: false,
      isPrivate: true,
      maxPlayers: 4,
      turnTimeoutSec: 90,
    },
    clientToken: 'tok_disaster_3m',
  });
  manager.joinRoom({
    code: created.room.code,
    playerName: 'Friend',
    avatar: DEFAULT_AVATAR,
    clientToken: 'tok_disaster_p2',
  });
  manager.startMatch(created.room.code, created.playerId);

  const room = manager.getRoom(created.room.code)!;
  const startMs = room.turnStartedAt;

  // Before 3 minutes elapse (2m59s), no disaster fires
  manager.tickTimeouts(startMs + NATURAL_DISASTER_INTERVAL_MS - 1000);
  assert.equal(room.phase, 'rolling');
  assert.equal(disasterEvents.length, 0);

  // Right at 3 minutes, natural disaster triggers cleanly
  manager.tickTimeouts(startMs + NATURAL_DISASTER_INTERVAL_MS + 50);
  assert.equal(room.phase, 'disaster');
  assert.ok(room.activeDisaster);
  assert.equal(disasterEvents.length, 1);

  manager.leaveRoom(created.room.code, created.playerId);
});

test('RoomManager dismissWildCard immediately closes revealed Wild Card without waiting 4.5s', () => {
  const manager = new RoomManager(() => {}, () => {});
  const created = manager.createRoom({
    playerName: 'CardHost',
    avatar: DEFAULT_AVATAR,
    settings: { mode: 'wild', mapTheme: 'summer', isPrivate: true, maxPlayers: 4, turnTimeoutSec: 25 },
    clientToken: 'tok_wc_1',
  });
  manager.addBot(created.room.code, created.playerId, 1);
  manager.startMatch(created.room.code, created.playerId);
  const room = manager.getRoom(created.room.code)!;

  room.wildTiles = [12];
  room.phase = 'wild_card';
  room.wildCardSession = {
    playerId: created.playerId,
    tile: 12,
    choices: [
      WILD_CARD_CATALOG.lucky_boost,
      WILD_CARD_CATALOG.snake_protection,
      WILD_CARD_CATALOG.golden_shield,
    ],
    selectedIndex: null,
    revealedCard: null,
    blockedByShield: false,
    expiresAt: Date.now() + 20_000,
  };

  manager.pickWildCard(created.room.code, created.playerId, 0);
  assert.equal(room.phase, 'wild_card');
  assert.ok(room.wildCardSession?.revealedCard);

  // Dismiss early
  manager.dismissWildCard(created.room.code, created.playerId);
  assert.notEqual(room.phase, 'wild_card');
  assert.equal(room.wildCardSession, null);

  manager.leaveRoom(created.room.code, created.playerId);
});

test('RoomManager triggers another Wild Card choice when a -4 card lands player on a Wild Tile', () => {
  const manager = new RoomManager(() => {}, () => {});
  const created = manager.createRoom({
    playerName: 'ChainHost',
    avatar: DEFAULT_AVATAR,
    settings: { mode: 'wild', mapTheme: 'summer', isPrivate: true, maxPlayers: 4, turnTimeoutSec: 25 },
    clientToken: 'tok_wc_chain',
  });
  manager.addBot(created.room.code, created.playerId, 1);
  manager.startMatch(created.room.code, created.playerId);
  const room = manager.getRoom(created.room.code)!;

  // Player stands on Wild Tile 20, and Tile 16 is also a Wild Tile
  const host = room.players[0];
  host.tile = 20;
  room.wildTiles = [16, 20];
  room.phase = 'wild_card';
  room.wildCardSession = {
    playerId: created.playerId,
    tile: 20,
    choices: [
      WILD_CARD_CATALOG.trap_tile,
      WILD_CARD_CATALOG.reverse_movement,
      WILD_CARD_CATALOG.snake_attack,
    ],
    selectedIndex: null,
    revealedCard: null,
    blockedByShield: false,
    expiresAt: Date.now() + 20_000,
  };

  // Pick Trap Tile (-4) -> moves from 20 to 16 (another Wild Tile)
  manager.pickWildCard(created.room.code, created.playerId, 0);
  manager.dismissWildCard(created.room.code, created.playerId);

  assert.equal(host.tile, 16);
  assert.equal(room.phase, 'wild_card');
  assert.ok(room.wildCardSession);
  assert.equal(room.wildCardSession?.playerId, created.playerId);
  assert.equal(room.wildCardSession?.tile, 16);
  assert.equal(room.wildCardSession?.selectedIndex, null);
  assert.equal(room.wildCardSession?.revealedCard, null);
  assert.equal(room.wildCardSession?.choices.length, 3);

  // Follow-up non-moving card finishes the turn cleanly
  room.wildCardSession!.choices = [
    WILD_CARD_CATALOG.golden_shield,
    WILD_CARD_CATALOG.snake_protection,
    WILD_CARD_CATALOG.extra_turn,
  ];
  manager.pickWildCard(created.room.code, created.playerId, 0);
  manager.dismissWildCard(created.room.code, created.playerId);

  assert.equal(host.tile, 16);
  assert.equal(room.phase, 'rolling');
  assert.equal(room.wildCardSession, null);
  assert.equal(room.currentTurnIndex, 1);

  manager.leaveRoom(created.room.code, created.playerId);
});

test('RoomManager deduplicates disconnected lobby account when reopened with new clientToken', () => {
  const manager = new RoomManager(() => {}, () => {});
  const created = manager.createRoom({
    playerName: 'Host',
    avatar: DEFAULT_AVATAR,
    settings: { mode: 'wild', mapTheme: 'summer', isPrivate: false, maxPlayers: 4, turnTimeoutSec: 25 },
    clientToken: 'tok_host_dedupe',
    accountId: 'acc_host_1',
  });

  const firstJoin = manager.joinRoom({
    code: created.room.code,
    playerName: 'Kien',
    avatar: DEFAULT_AVATAR,
    clientToken: 'tok_kien_1',
    accountId: 'acc_kien',
  });
  assert.equal(firstJoin.ok, true);
  if (!firstJoin.ok) return;
  assert.equal(created.room.players.length, 2);

  // Player accidentally closes browser in lobby
  manager.handleDisconnect(created.room.code, firstJoin.playerId);
  assert.equal(created.room.players[1].connected, false);

  // Player reopens with a fresh token under same accountId -> reuses exact same slot (no duplicate!)
  const reopenJoin = manager.joinRoom({
    code: created.room.code,
    playerName: 'Kien',
    avatar: DEFAULT_AVATAR,
    clientToken: 'tok_kien_new_tab',
    accountId: 'acc_kien',
  });
  assert.equal(reopenJoin.ok, true);
  if (!reopenJoin.ok) return;
  assert.equal(reopenJoin.playerId, firstJoin.playerId);
  assert.equal(created.room.players.length, 2);
  assert.equal(created.room.players[1].connected, true);

  manager.leaveRoom(created.room.code, created.playerId);
});

test('RoomManager supports live spectating, next-match queuing, and automatic promotion on playAgain', () => {
  const promoted: Array<{ code: string; spectatorId: string; playerId: string }> = [];
  const manager = new RoomManager(
    () => {},
    () => {},
    {
      onSpectatorPromoted: (code, spectatorId, playerId) =>
        promoted.push({ code, spectatorId, playerId }),
    }
  );
  const created = manager.createRoom({
    playerName: 'Host',
    avatar: DEFAULT_AVATAR,
    settings: { mode: 'wild', mapTheme: 'summer', isPrivate: false, maxPlayers: 4, turnTimeoutSec: 25 },
    clientToken: 'tok_spec_host',
    accountId: 'acc_spec_host',
  });
  manager.addBot(created.room.code, created.playerId, 1);
  manager.startMatch(created.room.code, created.playerId);

  const spec = manager.spectateRoom({
    code: created.room.code,
    playerName: 'Watcher',
    avatar: DEFAULT_AVATAR,
    clientToken: 'tok_watcher',
    accountId: 'acc_watcher',
    queueForNext: true,
  });
  assert.equal(spec.ok, true);
  if (!spec.ok) return;
  assert.equal(created.room.spectators.length, 1);
  assert.equal(created.room.spectators[0].queuedForNextMatch, true);

  const listings = manager.getPublicRooms();
  assert.equal(listings.some((l) => l.code === created.room.code && l.spectatorCount === 1), true);

  created.room.phase = 'finished';
  created.room.winnerId = created.playerId;
  manager.playAgain(created.room.code, created.playerId);

  assert.equal(created.room.spectators.length, 0);
  assert.equal(promoted.length, 1);
  assert.equal(
    created.room.players.some((p) => p.id === promoted[0]?.playerId && p.name === 'Watcher'),
    true
  );

  manager.leaveRoom(created.room.code, created.playerId);
});

test('SocialManager tracks leaderboard wins/matches, friend requests, online status, and mid-match join requests', async () => {
  const { SocialManager } = await import('./socialManager.ts');
  const social = new SocialManager({ persistPath: null });

  const alice = social.registerPresence({
    accountId: 'acc_alice',
    displayName: 'Alice',
    friendCode: 'ALICE1',
    avatar: DEFAULT_AVATAR,
    wins: 3,
    gamesPlayed: 5,
  });
  const bob = social.registerPresence({
    accountId: 'acc_bob',
    displayName: 'Bob',
    friendCode: 'BOB222',
    avatar: DEFAULT_AVATAR,
    wins: 1,
    gamesPlayed: 4,
  });

  const reqRes = social.sendFriendRequest(alice.accountId, bob.friendCode);
  assert.equal(reqRes.ok, true);

  const bobPending = social.buildSocialStateFor(bob.accountId, [], () => undefined);
  assert.equal(bobPending.incomingFriendRequests.length, 1);

  const accRes = social.respondFriendRequest(
    bob.accountId,
    bobPending.incomingFriendRequests[0].id,
    true
  );
  assert.equal(accRes.ok, true);

  const manager = new RoomManager(() => {}, () => {});
  const created = manager.createRoom({
    playerName: 'Alice',
    avatar: DEFAULT_AVATAR,
    settings: { mode: 'wild', mapTheme: 'summer', isPrivate: true, maxPlayers: 4, turnTimeoutSec: 25 },
    clientToken: 'tok_a',
    accountId: 'acc_alice',
  });
  manager.addBot(created.room.code, created.playerId, 1);
  manager.startMatch(created.room.code, created.playerId);

  const live = [
    { accountId: 'acc_alice', clientToken: 'tok_a', roomCode: created.room.code, playerId: created.playerId },
    { accountId: 'acc_bob', clientToken: 'tok_b', roomCode: null, playerId: null },
  ];

  const bobState = social.buildSocialStateFor('acc_bob', live, (c) => manager.getRoom(c));
  assert.equal(bobState.friends.length, 1);
  assert.equal(bobState.friends[0].status, 'playing');
  assert.equal(bobState.friends[0].roomCode, created.room.code);
  assert.equal(bobState.leaderboard[0].accountId, 'acc_alice');
  assert.equal(bobState.leaderboard[0].wins, 3);
  assert.equal(bobState.leaderboard[0].gamesPlayed, 5);

  // Mid-match join request + accept
  const jr = social.addJoinRequest('acc_bob', 'acc_alice', created.room.code);
  assert.equal(jr.ok, true);
  if (!jr.ok) return;
  const popped = social.popJoinRequest('acc_alice', jr.request.id);
  assert.ok(popped);
  assert.equal(popped?.fromAccountId, 'acc_bob');

  manager.leaveRoom(created.room.code, created.playerId);
});

test('SocialManager migrates guest profile to signed-in account and keeps single #1 leader', async () => {
  const { SocialManager } = await import('./socialManager.ts');
  const social = new SocialManager({ persistPath: null });

  social.registerPresence({
    accountId: 'guest_temp123',
    displayName: 'Hero',
    friendCode: 'GUEST1',
    avatar: DEFAULT_AVATAR,
    wins: 3,
    gamesPlayed: 5,
  });
  social.registerPresence({
    accountId: 'acc_rival',
    displayName: 'Rival',
    friendCode: 'RIVAL2',
    avatar: DEFAULT_AVATAR,
    wins: 2,
    gamesPlayed: 4,
  });
  social.registerPresence({
    accountId: 'acc_third',
    displayName: 'RunnerUp',
    friendCode: 'RUN333',
    avatar: DEFAULT_AVATAR,
    wins: 1,
    gamesPlayed: 3,
  });

  // User signs into persistent account and passes previousGuestId
  social.registerPresence({
    accountId: 'acc_hero',
    previousGuestId: 'guest_temp123',
    displayName: 'Hero',
    friendCode: 'HERO99',
    avatar: DEFAULT_AVATAR,
    wins: 3,
    gamesPlayed: 5,
  });

  const lb = social.getLeaderboard(
    [{ accountId: 'acc_hero', clientToken: 't1', roomCode: null, playerId: null }],
    () => undefined
  );
  assert.equal(lb.length, 3);
  assert.equal(lb.some((e) => e.accountId === 'guest_temp123'), false);
  assert.equal(lb[0]?.accountId, 'acc_hero');
  assert.equal(lb[0]?.wins, 3);
  assert.equal(lb[1]?.accountId, 'acc_rival');
  assert.equal(lb[1]?.wins, 2);
});
