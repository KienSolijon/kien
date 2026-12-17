import type {
  MapTheme,
  NaturalDisasterEvent,
  NaturalDisasterId,
  PlayerState,
} from './types.ts';

export const ALL_MAP_THEMES: MapTheme[] = [
  'summer',
  'spring',
  'snow',
  'fall',
  'rain',
  'storm',
];

export function pickRandomMapTheme(
  exclude?: MapTheme,
  rng: () => number = Math.random
): MapTheme {
  const pool = exclude ? ALL_MAP_THEMES.filter((t) => t !== exclude) : ALL_MAP_THEMES;
  return pool[Math.floor(rng() * pool.length)] ?? 'summer';
}

export interface NaturalDisasterDefinition {
  id: NaturalDisasterId;
  name: string;
  description: string;
}

export const NATURAL_DISASTER_CATALOG: Record<NaturalDisasterId, NaturalDisasterDefinition> = {
  earthquake: {
    id: 'earthquake',
    name: 'Earthquake',
    description: 'The island shakes violently, scattering EVERY player to random tiles!',
  },
  lightning_strike: {
    id: 'lightning_strike',
    name: 'Lightning Strike',
    description: 'Storm lightning strikes a player, paralyzing them so they cannot roll next turn!',
  },
  tsunami: {
    id: 'tsunami',
    name: 'Tsunami Wave',
    description: 'A giant tidal wave crashes across the board and washes players backward!',
  },
  tornado: {
    id: 'tornado',
    name: 'Tornado',
    description: 'A howling cyclone lifts players off the board and scrambles their spots!',
  },
  meteor_shower: {
    id: 'meteor_shower',
    name: 'Meteor Shower',
    description: 'Blazing meteors slam into tiles and blast players backward!',
  },
  blizzard: {
    id: 'blizzard',
    name: 'Blizzard',
    description: 'Freezing hail chills players back and freezes their dice for 1 turn!',
  },
};

export function pickDisasterForWeather(
  weather: MapTheme,
  rng: () => number = Math.random
): NaturalDisasterId {
  const weighted: Record<MapTheme, NaturalDisasterId[]> = {
    storm: ['lightning_strike', 'lightning_strike', 'lightning_strike', 'tornado', 'tsunami', 'earthquake'],
    rain: ['tsunami', 'tsunami', 'lightning_strike', 'earthquake', 'tornado'],
    snow: ['blizzard', 'blizzard', 'blizzard', 'earthquake', 'tornado'],
    fall: ['tornado', 'tornado', 'earthquake', 'meteor_shower', 'lightning_strike'],
    spring: ['earthquake', 'tornado', 'tsunami', 'meteor_shower', 'lightning_strike'],
    summer: ['meteor_shower', 'meteor_shower', 'earthquake', 'tsunami', 'tornado'],
  };
  const list = weighted[weather] ?? weighted.summer;
  return list[Math.floor(rng() * list.length)] ?? 'earthquake';
}

export interface DisasterResolution {
  disaster: NaturalDisasterEvent;
  updates: Array<{
    playerId: string;
    tile?: number;
    skipTurns?: number;
    statusEffect?: 'paralyzed' | 'frozen' | null;
    goldenShields?: number;
  }>;
  summary: string;
}

export function resolveNaturalDisaster(args: {
  id: string;
  type: NaturalDisasterId;
  weather: MapTheme;
  players: PlayerState[];
  rng?: () => number;
}): DisasterResolution {
  const { id, type, weather, players, rng = Math.random } = args;
  const def = NATURAL_DISASTER_CATALOG[type];
  const eligible = players.filter((p) => p.tile < 100);
  const pool = eligible.length > 0 ? eligible : players;

  const randInt = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
  const pickRandomTargets = (count: number): PlayerState[] => {
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, Math.min(count, shuffled.length));
  };

  const updates: DisasterResolution['updates'] = [];
  const playerMoves: NaturalDisasterEvent['playerMoves'] = [];
  const targetPlayerIds: string[] = [];
  const targetTiles: number[] = [];
  const paralyzedPlayerIds: string[] = [];
  const frozenPlayerIds: string[] = [];
  const shieldedNames: string[] = [];

  if (type === 'earthquake') {
    const victims = pool;
    for (const p of victims) {
      targetPlayerIds.push(p.id);
      if (p.goldenShields > 0) {
        updates.push({ playerId: p.id, goldenShields: p.goldenShields - 1 });
        targetTiles.push(p.tile);
        shieldedNames.push(p.name);
        continue;
      }
      let nextTile = randInt(3, 94);
      if (nextTile === p.tile) nextTile = p.tile < 50 ? p.tile + 7 : Math.max(2, p.tile - 7);
      updates.push({ playerId: p.id, tile: nextTile });
      playerMoves.push({ playerId: p.id, fromTile: p.tile, toTile: nextTile });
      targetTiles.push(nextTile);
    }
  } else if (type === 'lightning_strike') {
    const victims = pickRandomTargets(pool.length >= 4 ? 2 : 1);
    for (const p of victims) {
      targetPlayerIds.push(p.id);
      targetTiles.push(p.tile);
      if (p.goldenShields > 0) {
        updates.push({ playerId: p.id, goldenShields: p.goldenShields - 1 });
        shieldedNames.push(p.name);
        continue;
      }
      const nextTile = Math.max(1, p.tile - 1);
      updates.push({
        playerId: p.id,
        tile: nextTile,
        skipTurns: p.skipTurns + 1,
        statusEffect: 'paralyzed',
      });
      if (nextTile !== p.tile) {
        playerMoves.push({ playerId: p.id, fromTile: p.tile, toTile: nextTile });
      }
      paralyzedPlayerIds.push(p.id);
    }
  } else if (type === 'tsunami') {
    const sorted = [...pool].sort((a, b) => b.tile - a.tile);
    const victims = sorted.slice(0, Math.min(3, Math.max(1, Math.ceil(sorted.length / 2))));
    for (const p of victims) {
      targetPlayerIds.push(p.id);
      if (p.goldenShields > 0) {
        updates.push({ playerId: p.id, goldenShields: p.goldenShields - 1 });
        targetTiles.push(p.tile);
        shieldedNames.push(p.name);
        continue;
      }
      const pushBack = randInt(4, 7);
      const nextTile = Math.max(1, p.tile - pushBack);
      updates.push({ playerId: p.id, tile: nextTile });
      if (nextTile !== p.tile) {
        playerMoves.push({ playerId: p.id, fromTile: p.tile, toTile: nextTile });
      }
      targetTiles.push(nextTile);
    }
  } else if (type === 'tornado') {
    const victims = pickRandomTargets(pool.length >= 2 ? 2 : 1);
    const unshielded: PlayerState[] = [];
    for (const p of victims) {
      targetPlayerIds.push(p.id);
      targetTiles.push(p.tile);
      if (p.goldenShields > 0) {
        updates.push({ playerId: p.id, goldenShields: p.goldenShields - 1 });
        shieldedNames.push(p.name);
      } else {
        unshielded.push(p);
      }
    }
    if (unshielded.length === 2 && unshielded[0].tile !== unshielded[1].tile) {
      const [a, b] = unshielded;
      updates.push({ playerId: a.id, tile: b.tile });
      updates.push({ playerId: b.id, tile: a.tile });
      playerMoves.push({ playerId: a.id, fromTile: a.tile, toTile: b.tile });
      playerMoves.push({ playerId: b.id, fromTile: b.tile, toTile: a.tile });
    } else if (unshielded.length >= 1) {
      const a = unshielded[0];
      const delta = randInt(5, 11) * (rng() < 0.5 ? -1 : 1);
      const nextTile = Math.max(2, Math.min(94, a.tile + delta));
      updates.push({ playerId: a.id, tile: nextTile });
      playerMoves.push({ playerId: a.id, fromTile: a.tile, toTile: nextTile });
    }
  } else if (type === 'meteor_shower') {
    const victims = pickRandomTargets(Math.min(3, Math.max(1, Math.ceil(pool.length / 2))));
    for (const p of victims) {
      targetPlayerIds.push(p.id);
      targetTiles.push(p.tile);
      if (p.goldenShields > 0) {
        updates.push({ playerId: p.id, goldenShields: p.goldenShields - 1 });
        shieldedNames.push(p.name);
        continue;
      }
      const nextTile = Math.max(1, p.tile - randInt(4, 6));
      updates.push({ playerId: p.id, tile: nextTile });
      if (nextTile !== p.tile) {
        playerMoves.push({ playerId: p.id, fromTile: p.tile, toTile: nextTile });
      }
    }
    while (targetTiles.length < 3) {
      targetTiles.push(randInt(12, 92));
    }
  } else {
    // blizzard
    const victims = pickRandomTargets(pool.length >= 4 ? 2 : 1);
    for (const p of victims) {
      targetPlayerIds.push(p.id);
      targetTiles.push(p.tile);
      if (p.goldenShields > 0) {
        updates.push({ playerId: p.id, goldenShields: p.goldenShields - 1 });
        shieldedNames.push(p.name);
        continue;
      }
      const nextTile = Math.max(1, p.tile - 3);
      updates.push({
        playerId: p.id,
        tile: nextTile,
        skipTurns: p.skipTurns + 1,
        statusEffect: 'frozen',
      });
      if (nextTile !== p.tile) {
        playerMoves.push({ playerId: p.id, fromTile: p.tile, toTile: nextTile });
      }
      frozenPlayerIds.push(p.id);
    }
  }

  const hitNames = players
    .filter((p) => targetPlayerIds.includes(p.id) && !shieldedNames.includes(p.name))
    .map((p) => p.name);

  let summary = `${def.name}! `;
  if (type === 'lightning_strike' && hitNames.length > 0) {
    summary += `${hitNames.join(', ')} struck by lightning & paralyzed (cannot roll next turn)!`;
  } else if (type === 'earthquake' && hitNames.length > 0) {
    summary += `${hitNames.join(', ')} scattered to random tiles!`;
  } else if (type === 'blizzard' && hitNames.length > 0) {
    summary += `${hitNames.join(', ')} frozen by hail (-3 tiles & skip 1 turn)!`;
  } else if (hitNames.length > 0) {
    summary += `Hit ${hitNames.join(', ')}!`;
  } else {
    summary += def.description;
  }
  if (shieldedNames.length > 0) {
    summary += ` (${shieldedNames.join(', ')} blocked with Golden Shield!)`;
  }

  const disaster: NaturalDisasterEvent = {
    id,
    type,
    name: def.name,
    description: def.description,
    weather,
    targetPlayerIds,
    targetTiles,
    playerMoves,
    paralyzedPlayerIds,
    frozenPlayerIds,
    triggeredAt: Date.now(),
  };

  return { disaster, updates, summary };
}
