import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceTurnIndex,
  applyWildCardEffect,
  computeBounceBackPath,
  resolveDiceMove,
} from './rules.ts';
import { generateRandomBoardLayout, tileToGrid, tileToWorld3D } from './boardData.ts';
import { generateWildCardChoices, WILD_CARD_CATALOG } from './wildCards.ts';
import {
  applySkinPreset,
  AVATAR_SKIN_PRESETS,
  countPurchasedSkins,
  getLockedItemsInAvatar,
  getOwnedCatalogItems,
  getShopCatalogItems,
  isSkinUnlocked,
  OUTFIT_CATALOG,
  purchaseCoinSkin,
  WIN_CHEST_COINS,
} from './shopCatalog.ts';
import {
  ALL_MAP_THEMES,
  pickDisasterForWeather,
  pickRandomMapTheme,
  resolveNaturalDisaster,
} from './disasters.ts';
import { DEFAULT_AVATAR, type PlayerState } from './types.ts';

function makePlayer(overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    id: 'p1',
    name: 'Tester',
    slotIndex: 0,
    isBot: false,
    isHost: true,
    isReady: true,
    connected: true,
    tile: 1,
    skipTurns: 0,
    snakeShields: 0,
    goldenShields: 0,
    avatar: { ...DEFAULT_AVATAR },
    lobbyPos: { x: 0, z: 0, rotY: 0 },
    inactiveStrikes: 0,
    ...overrides,
  };
}

test('Tile 100 exact finish and bounce-back examples match specification', () => {
  // Tile 99 + roll 3 = 100 -> 99 -> 98
  const ex1 = computeBounceBackPath(99, 3);
  assert.deepEqual(ex1.path, [100, 99, 98]);
  assert.equal(ex1.finalTile, 98);
  assert.equal(ex1.bouncedFrom100, true);

  // Tile 98 + roll 3 = 99 -> 100 -> 99
  const ex2 = computeBounceBackPath(98, 3);
  assert.deepEqual(ex2.path, [99, 100, 99]);
  assert.equal(ex2.finalTile, 99);
  assert.equal(ex2.bouncedFrom100, true);

  // Tile 99 + roll 2 = 100 -> 99
  const ex3 = computeBounceBackPath(99, 2);
  assert.deepEqual(ex3.path, [100, 99]);
  assert.equal(ex3.finalTile, 99);
  assert.equal(ex3.bouncedFrom100, true);

  // Tile 97 + roll 3 = 98 -> 99 -> 100 (win!)
  const ex4 = computeBounceBackPath(97, 3);
  assert.deepEqual(ex4.path, [98, 99, 100]);
  assert.equal(ex4.finalTile, 100);
  assert.equal(ex4.bouncedFrom100, false);
});

test('Boustrophedon 10x10 board coordinates map zig-zag rows accurately', () => {
  assert.deepEqual(tileToGrid(1), { row: 0, col: 0 });
  assert.deepEqual(tileToGrid(10), { row: 0, col: 9 });
  assert.deepEqual(tileToGrid(11), { row: 1, col: 9 });
  assert.deepEqual(tileToGrid(20), { row: 1, col: 0 });
  assert.deepEqual(tileToGrid(100), { row: 9, col: 0 });

  const t1 = tileToWorld3D(1);
  const t100 = tileToWorld3D(100);
  assert.equal(t1.x, t100.x); // Tile 1 (col 0) and Tile 100 (col 0) share X column
  assert.ok(t1.z > t100.z); // Tile 1 is at front (+Z), Tile 100 is at back (-Z)
});

test('Ladder climb and Snake slide + Snake Protection work cleanly', () => {
  const climber = makePlayer({ tile: 1 });
  const ladderRes = resolveDiceMove({
    moveId: 'm1',
    player: climber,
    diceValue: 2, // lands on tile 3 -> ladder to 22
    mode: 'wild',
    wildTiles: [5],
    trapTiles: [],
  });
  assert.equal(ladderRes.move.transitionType, 'ladder');
  assert.equal(ladderRes.move.finalTile, 22);
  assert.equal(ladderRes.wonGame, false);

  const protectedPlayer = makePlayer({ tile: 12, snakeShields: 1 });
  const snakeBlocked = resolveDiceMove({
    moveId: 'm2',
    player: protectedPlayer,
    diceValue: 5, // lands on tile 17 -> Coral Viper (17->6)
    mode: 'wild',
    wildTiles: [5],
    trapTiles: [],
  });
  assert.equal(snakeBlocked.move.transitionType, 'none');
  assert.equal(snakeBlocked.move.finalTile, 17);
  assert.equal(snakeBlocked.consumedSnakeShield, true);
});

test('Wild card generator randomly deals either 3 unique Good cards or 3 unique Bad cards', () => {
  let sawAllGood = false;
  let sawAllBad = false;
  for (let i = 0; i < 60; i++) {
    const cards = generateWildCardChoices('wild', Math.random, 4);
    assert.equal(cards.length, 3);
    const ids = new Set(cards.map((c) => c.id));
    assert.equal(ids.size, 3);
    const allGood = cards.every((c) => c.polarity === 'good');
    const allBad = cards.every((c) => c.polarity === 'bad');
    assert.equal(allGood || allBad, true);
    if (allGood) sawAllGood = true;
    if (allBad) sawAllBad = true;
  }
  assert.equal(sawAllGood, true);
  assert.equal(sawAllBad, true);
});

test('Golden Shield blocks negative Wild Cards and consumes shield', () => {
  const p = makePlayer({ tile: 30, goldenShields: 1 });
  const outcome = applyWildCardEffect({
    moveId: 'wc1',
    card: WILD_CARD_CATALOG.heavy_curse,
    player: p,
    allPlayers: [p],
    currentTurnIndex: 0,
  });
  assert.equal(outcome.blockedByShield, true);
  assert.equal(outcome.playerUpdates[0].goldenShields, 0);
  assert.equal(outcome.move, null);
});

test('Wild Card effects update tiles, swaps, extra turns, and turn skips properly', () => {
  const p1 = makePlayer({ id: 'p1', name: 'Alice', tile: 20 });
  const p2 = makePlayer({ id: 'p2', name: 'Bob', tile: 75, slotIndex: 1 });

  const boost = applyWildCardEffect({
    moveId: 'wc2',
    card: WILD_CARD_CATALOG.lucky_boost,
    player: p1,
    allPlayers: [p1, p2],
    currentTurnIndex: 0,
  });
  assert.equal(boost.playerUpdates[0].tile, 25);

  const curse = applyWildCardEffect({
    moveId: 'wc3',
    card: WILD_CARD_CATALOG.heavy_curse,
    player: p1,
    allPlayers: [p1, p2],
    currentTurnIndex: 0,
  });
  assert.equal(curse.playerUpdates[0].tile, 12);

  const pBehind = makePlayer({ id: 'p_behind', name: 'Cara', tile: 42, slotIndex: 2 });
  // Bad Position Swap: if someone is behind you, swap with the person behind you (never 1st place ahead)
  const posSwapFromMid = applyWildCardEffect({
    moveId: 'wc4a',
    card: WILD_CARD_CATALOG.position_swap,
    player: pBehind, // tile 42 (behind p2=75, ahead of p1=20)
    allPlayers: [p1, p2, pBehind],
    currentTurnIndex: 2,
  });
  assert.equal(posSwapFromMid.playerUpdates.find((u) => u.playerId === 'p_behind')?.tile, 20);
  assert.equal(posSwapFromMid.playerUpdates.find((u) => u.playerId === 'p1')?.tile, 42);
  assert.equal(posSwapFromMid.playerUpdates.find((u) => u.playerId === 'p2'), undefined);

  // Bad Position Swap: if nobody is behind you (last place), move -6 tiles only
  const posSwapWhenLast = applyWildCardEffect({
    moveId: 'wc4b',
    card: WILD_CARD_CATALOG.position_swap,
    player: p1, // tile 20 (last place)
    allPlayers: [p1, p2],
    currentTurnIndex: 0,
  });
  assert.equal(posSwapWhenLast.playerUpdates.find((u) => u.playerId === 'p1')?.tile, 14);
  assert.equal(posSwapWhenLast.playerUpdates.find((u) => u.playerId === 'p2'), undefined);

  const extra = applyWildCardEffect({
    moveId: 'wc5',
    card: WILD_CARD_CATALOG.extra_turn,
    player: p1,
    allPlayers: [p1, p2],
    currentTurnIndex: 0,
  });
  assert.equal(extra.extraTurn, true);

  const freeze = applyWildCardEffect({
    moveId: 'wc6',
    card: WILD_CARD_CATALOG.dice_freeze,
    player: p1,
    allPlayers: [p1, p2],
    currentTurnIndex: 0,
  });
  assert.equal(freeze.playerUpdates[0].skipTurns, 1);

  // Player Swap: when behind a rival, player chooses swap target
  const swapWhenBehind = applyWildCardEffect({
    moveId: 'wc7',
    card: WILD_CARD_CATALOG.player_swap,
    player: p1, // tile 20 vs p2 tile 75
    allPlayers: [p1, p2],
    currentTurnIndex: 0,
  });
  assert.equal(swapWhenBehind.needsSwapTarget, true);
  assert.equal(swapWhenBehind.extraTurn, false);

  // Player Swap: 1st place (strict lead) grants an extra roll instead of swapping
  const swapWhenLeader = applyWildCardEffect({
    moveId: 'wc8',
    card: WILD_CARD_CATALOG.player_swap,
    player: p2, // tile 75 vs p1 tile 20
    allPlayers: [p1, p2],
    currentTurnIndex: 1,
  });
  assert.equal(swapWhenLeader.needsSwapTarget, false);
  assert.equal(swapWhenLeader.extraTurn, true);

  // Player Swap: tied for 1st (nobody strictly ahead) also grants an extra roll
  const p3 = makePlayer({ id: 'p3', name: 'Cara', tile: 75, slotIndex: 2 });
  const swapWhenTiedFirst = applyWildCardEffect({
    moveId: 'wc9',
    card: WILD_CARD_CATALOG.player_swap,
    player: p2,
    allPlayers: [p1, p2, p3],
    currentTurnIndex: 1,
  });
  assert.equal(swapWhenTiedFirst.needsSwapTarget, false);
  assert.equal(swapWhenTiedFirst.extraTurn, true);
});

test('Turn advancement skips players with skipTurns > 0', () => {
  const players = [
    makePlayer({ id: 'p1', name: 'One', slotIndex: 0 }),
    makePlayer({ id: 'p2', name: 'Two', slotIndex: 1, skipTurns: 1 }),
    makePlayer({ id: 'p3', name: 'Three', slotIndex: 2 }),
  ];
  const res = advanceTurnIndex(players, 0);
  assert.equal(res.nextIndex, 2);
  assert.deepEqual(res.skippedPlayers, ['Two']);
  assert.equal(players[1].skipTurns, 0);
});

test('Skin shop supports coin purchases from 1000-coin wins and blocks real-money bypass', () => {
  assert.equal(WIN_CHEST_COINS, 1000);
  assert.equal(isSkinUnlocked('outfit', 'explorer', []), true);
  assert.equal(isSkinUnlocked('outfit', 'pirate', []), false);

  const denied = purchaseCoinSkin({ coins: 200, unlockedSkins: [], category: 'outfit', id: 'pirate' });
  assert.equal(denied.ok, false);

  const bought = purchaseCoinSkin({ coins: WIN_CHEST_COINS, unlockedSkins: [], category: 'outfit', id: 'pirate' });
  assert.equal(bought.ok, true);
  assert.equal(bought.coins, 500);
  assert.equal(isSkinUnlocked('outfit', 'pirate', bought.unlockedSkins), true);

  const realMoney = purchaseCoinSkin({ coins: 9999, unlockedSkins: [], category: 'outfit', id: 'royal' });
  assert.equal(realMoney.ok, false);

  const lockedList = getLockedItemsInAvatar({ ...DEFAULT_AVATAR, outfit: 'royal', hat: 'crown' }, []);
  assert.equal(lockedList.length, 2);

  // Owned vs. Shop split: Avatar displays owned/purchased skins only; Shop displays remaining skins
  const ownedBefore = getOwnedCatalogItems(OUTFIT_CATALOG, []);
  const shopBefore = getShopCatalogItems(OUTFIT_CATALOG, []);
  assert.equal(ownedBefore.every((i) => i.currency === 'free'), true);
  assert.equal(shopBefore.every((i) => i.currency !== 'free'), true);
  assert.equal(ownedBefore.length + shopBefore.length, OUTFIT_CATALOG.length);
  assert.equal(countPurchasedSkins([]), 0);

  const ownedAfter = getOwnedCatalogItems(OUTFIT_CATALOG, bought.unlockedSkins);
  const shopAfter = getShopCatalogItems(OUTFIT_CATALOG, bought.unlockedSkins);
  assert.equal(ownedAfter.some((i) => i.id === 'pirate'), true);
  assert.equal(shopAfter.some((i) => i.id === 'pirate'), false);
  assert.equal(countPurchasedSkins(bought.unlockedSkins), 1);
});

test('All 10 character skin presets are available and unlocked for free', () => {
  assert.equal(AVATAR_SKIN_PRESETS.length, 10);
  const expectedIds = [
    'classic',
    'astro',
    'dino',
    'shadow',
    'cyber',
    'explorer',
    'tiger',
    'knight',
    'diver',
    'steampunk',
  ];
  assert.deepEqual(
    AVATAR_SKIN_PRESETS.map((p) => p.id),
    expectedIds
  );
  for (const preset of AVATAR_SKIN_PRESETS) {
    const candidate = applySkinPreset(
      { ...DEFAULT_AVATAR, emote: 'cheer', victoryDance: 'disco' },
      preset.id
    );
    assert.deepEqual(getLockedItemsInAvatar(candidate, []), []);
    assert.equal(candidate.outfit, preset.patch.outfit);
    assert.equal(candidate.hat, preset.patch.hat);
    assert.equal(candidate.emote, 'cheer');
    assert.equal(candidate.victoryDance, 'disco');
  }
  const unchanged = applySkinPreset(DEFAULT_AVATAR, 'nonexistent_skin');
  assert.deepEqual(unchanged, DEFAULT_AVATAR);
});

test('generateRandomBoardLayout produces disjoint snakes, ladders, and mode wild tiles', () => {
  const layoutA = generateRandomBoardLayout('wild');
  const layoutB = generateRandomBoardLayout('chaos');

  assert.equal(layoutA.ladders.length, 8);
  assert.equal(layoutA.snakes.length, 8);
  assert.equal(layoutA.wildTiles.length, 10);

  assert.equal(layoutB.ladders.length, 8);
  assert.equal(layoutB.snakes.length, 8);
  assert.equal(layoutB.wildTiles.length, 18);

  const classic = generateRandomBoardLayout('classic');
  assert.equal(classic.wildTiles.length, 0);

  const used = new Set<number>();
  for (const l of layoutA.ladders) {
    assert.ok(l.from > 1 && l.to < 100 && l.to > l.from);
    assert.equal(used.has(l.from), false);
    assert.equal(used.has(l.to), false);
    used.add(l.from);
    used.add(l.to);
  }
  for (const s of layoutA.snakes) {
    assert.ok(s.from < 100 && s.to > 1 && s.from > s.to);
    assert.equal(used.has(s.from), false);
    assert.equal(used.has(s.to), false);
    used.add(s.from);
    used.add(s.to);
  }
  for (const w of layoutA.wildTiles) {
    assert.ok(w >= 3 && w <= 97);
    assert.equal(used.has(w), false);
  }

  // Dynamic ladders & snakes passed into resolveDiceMove work cleanly
  const customLadderRes = resolveDiceMove({
    moveId: 'dyn1',
    player: makePlayer({ tile: 4 }),
    diceValue: 3, // lands on 7
    mode: 'wild',
    wildTiles: [],
    trapTiles: [],
    ladders: [{ from: 7, to: 31, label: 'Custom Ladder' }],
    snakes: [],
  });
  assert.equal(customLadderRes.move.transitionType, 'ladder');
  assert.equal(customLadderRes.move.finalTile, 31);
});

test('Spring map theme & random weather picker support all 6 seasons', () => {
  assert.equal(ALL_MAP_THEMES.includes('spring'), true);
  assert.equal(ALL_MAP_THEMES.length, 6);
  for (let i = 0; i < 20; i++) {
    const picked = pickRandomMapTheme('spring');
    assert.notEqual(picked, 'spring');
    assert.equal(ALL_MAP_THEMES.includes(picked), true);
  }
  assert.equal(pickDisasterForWeather('storm', () => 0.1), 'lightning_strike');
  assert.equal(pickDisasterForWeather('snow', () => 0.1), 'blizzard');
});

test('Natural disasters apply earthquake scatter, lightning paralysis, tsunami, tornado, meteor shower, blizzard, and shield blocks', () => {
  const p1 = makePlayer({ id: 'p1', name: 'A', tile: 45, slotIndex: 0 });
  const p2 = makePlayer({ id: 'p2', name: 'B', tile: 60, slotIndex: 1 });
  const shielded = makePlayer({ id: 'p3', name: 'C', tile: 70, slotIndex: 2, goldenShields: 1 });

  // Earthquake scatters EVERY player to random tiles [3..94]
  const p4 = makePlayer({ id: 'p4', name: 'D', tile: 25, slotIndex: 3 });
  const p5 = makePlayer({ id: 'p5', name: 'E', tile: 88, slotIndex: 4 });
  const quake = resolveNaturalDisaster({
    id: 'd_quake',
    type: 'earthquake',
    weather: 'spring',
    players: [p1, p2, p4, p5],
    rng: () => 0.25,
  });
  assert.equal(quake.disaster.targetPlayerIds.length, 4);
  assert.equal(quake.disaster.playerMoves.length, 4);
  for (const mv of quake.disaster.playerMoves) {
    assert.ok(mv.toTile >= 2 && mv.toTile <= 94);
    assert.notEqual(mv.toTile, mv.fromTile);
  }

  // Lightning strike paralyzes victim so they cannot roll next turn
  const lightning = resolveNaturalDisaster({
    id: 'd_bolt',
    type: 'lightning_strike',
    weather: 'storm',
    players: [p1],
    rng: () => 0.4,
  });
  assert.deepEqual(lightning.disaster.paralyzedPlayerIds, ['p1']);
  const p1Update = lightning.updates.find((u) => u.playerId === 'p1');
  assert.equal(p1Update?.statusEffect, 'paralyzed');
  assert.equal(p1Update?.skipTurns, 1);

  // Golden shield blocks tsunami / lightning cleanly
  const blocked = resolveNaturalDisaster({
    id: 'd_shield',
    type: 'lightning_strike',
    weather: 'storm',
    players: [shielded],
    rng: () => 0.2,
  });
  assert.equal(blocked.disaster.paralyzedPlayerIds.length, 0);
  assert.equal(blocked.updates[0]?.goldenShields, 0);

  // Tsunami, tornado, meteor shower, and blizzard resolve cleanly
  const tsunami = resolveNaturalDisaster({
    id: 'd_tsunami',
    type: 'tsunami',
    weather: 'rain',
    players: [p1, p2],
    rng: () => 0.5,
  });
  assert.ok(tsunami.disaster.playerMoves[0].toTile < tsunami.disaster.playerMoves[0].fromTile);

  const tornado = resolveNaturalDisaster({
    id: 'd_tornado',
    type: 'tornado',
    weather: 'fall',
    players: [p1, p2],
    rng: () => 0.3,
  });
  assert.equal(tornado.disaster.playerMoves.length, 2);

  const meteor = resolveNaturalDisaster({
    id: 'd_meteor',
    type: 'meteor_shower',
    weather: 'summer',
    players: [p1, p2],
    rng: () => 0.6,
  });
  assert.ok(meteor.disaster.targetTiles.length >= 3);

  const blizzard = resolveNaturalDisaster({
    id: 'd_blizzard',
    type: 'blizzard',
    weather: 'snow',
    players: [p1],
    rng: () => 0.2,
  });
  assert.deepEqual(blizzard.disaster.frozenPlayerIds, ['p1']);
  assert.equal(blizzard.updates[0]?.statusEffect, 'frozen');

  // Paralyzed player gets skipped & cleared after skip turn
  const turnPlayers = [
    makePlayer({ id: 'p1', name: 'One', slotIndex: 0 }),
    makePlayer({ id: 'p2', name: 'BoltVictim', slotIndex: 1, skipTurns: 1, statusEffect: 'paralyzed' }),
    makePlayer({ id: 'p3', name: 'Three', slotIndex: 2 }),
  ];
  const adv = advanceTurnIndex(turnPlayers, 0);
  assert.equal(adv.nextIndex, 2);
  assert.equal(adv.skippedDetails[0]?.reason, 'paralyzed');
  assert.equal(turnPlayers[1].skipTurns, 0);
  assert.equal(turnPlayers[1].statusEffect, null);
});
