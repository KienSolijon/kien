import type { BoardLink, GameMode } from './types.ts';

export type { BoardLink };

export const BOARD_SIZE = 10;
export const TILE_SIZE = 1.6;
export const BOARD_SPAN = BOARD_SIZE * TILE_SIZE; // 16 units (-8 to +8)

export const LADDERS: BoardLink[] = [
  { from: 3, to: 22, label: 'Bamboo Climb' },
  { from: 8, to: 26, label: 'Sunlit Rungs' },
  { from: 20, to: 41, label: 'Palm Ascent' },
  { from: 28, to: 76, label: 'Skyway Ladder' },
  { from: 36, to: 57, label: 'Amber Steps' },
  { from: 50, to: 69, label: 'Tiki Bridge' },
  { from: 62, to: 81, label: 'Golden Flight' },
  { from: 71, to: 92, label: 'Summit Climb' },
];

export const SNAKES: BoardLink[] = [
  { from: 17, to: 6, label: 'Coral Viper' },
  { from: 32, to: 10, label: 'Emerald Boa' },
  { from: 48, to: 29, label: 'Jade Python' },
  { from: 54, to: 34, label: 'Sunset Adder' },
  { from: 66, to: 45, label: 'Lagoon Cobra' },
  { from: 83, to: 59, label: 'Crimson Fang' },
  { from: 94, to: 73, label: 'Ruby Serpent' },
  { from: 98, to: 78, label: 'Apex Hydra' },
];

export const WILD_TILES_STANDARD: number[] = [5, 13, 24, 38, 43, 55, 64, 74, 86, 95];
export const WILD_TILES_CHAOS: number[] = [
  4, 9, 13, 19, 24, 30, 38, 43, 49, 55, 60, 64, 70, 74, 80, 86, 91, 95,
];

const LADDER_LABELS = [
  'Bamboo Climb',
  'Sunlit Rungs',
  'Palm Ascent',
  'Skyway Ladder',
  'Amber Steps',
  'Tiki Bridge',
  'Golden Flight',
  'Summit Climb',
];

const SNAKE_LABELS = [
  'Coral Viper',
  'Emerald Boa',
  'Jade Python',
  'Sunset Adder',
  'Lagoon Cobra',
  'Crimson Fang',
  'Ruby Serpent',
  'Apex Hydra',
];

export function getWildTilesForMode(mode: GameMode): number[] {
  if (mode === 'classic') return [];
  if (mode === 'chaos') return [...WILD_TILES_CHAOS];
  return [...WILD_TILES_STANDARD];
}

export function getLadderFrom(tile: number, ladders: BoardLink[] = LADDERS): BoardLink | undefined {
  return ladders.find((l) => l.from === tile);
}

export function getSnakeFrom(tile: number, snakes: BoardLink[] = SNAKES): BoardLink | undefined {
  return snakes.find((s) => s.from === tile);
}

/**
 * Generates a fresh randomized board layout of 8 ladders, 8 snakes, and Wild Card tiles
 * with zero endpoint collisions and safe distance spans across rows.
 */
export function generateRandomBoardLayout(
  mode: GameMode,
  rng: () => number = Math.random
): { ladders: BoardLink[]; snakes: BoardLink[]; wildTiles: number[] } {
  const occupied = new Set<number>([1, 100]);
  const ladders: BoardLink[] = [];
  const snakes: BoardLink[] = [];

  const randInt = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;

  // 8 ladders spread across board bands so early, mid, and late climbs feel balanced
  const ladderFromBands: Array<[number, number, number, number]> = [
    [2, 12, 18, 30],
    [7, 19, 20, 32],
    [18, 30, 22, 36],
    [26, 40, 24, 42],
    [35, 50, 18, 32],
    [48, 62, 18, 28],
    [58, 72, 16, 26],
    [70, 84, 12, 22],
  ];

  for (let i = 0; i < ladderFromBands.length; i++) {
    const [minFrom, maxFrom, minGain, maxGain] = ladderFromBands[i];
    let placed = false;
    for (let attempt = 0; attempt < 120; attempt++) {
      const from = randInt(minFrom, maxFrom);
      const to = randInt(from + minGain, Math.min(97, from + maxGain));
      if (to <= from + 10 || occupied.has(from) || occupied.has(to)) continue;
      if (Math.floor((from - 1) / 10) === Math.floor((to - 1) / 10)) continue;
      occupied.add(from);
      occupied.add(to);
      ladders.push({ from, to, label: LADDER_LABELS[i % LADDER_LABELS.length] });
      placed = true;
      break;
    }
    if (!placed) {
      for (let from = 2; from <= 84 && !placed; from++) {
        if (occupied.has(from)) continue;
        const to = Math.min(97, from + 16);
        if (!occupied.has(to) && to > from + 10) {
          occupied.add(from);
          occupied.add(to);
          ladders.push({ from, to, label: LADDER_LABELS[i % LADDER_LABELS.length] });
          placed = true;
        }
      }
    }
  }

  // 8 snakes spread across board bands (never landing on 1, never starting on 100)
  const snakeFromBands: Array<[number, number, number, number]> = [
    [15, 25, 11, 18],
    [26, 39, 14, 24],
    [40, 53, 14, 24],
    [52, 65, 15, 25],
    [64, 77, 16, 26],
    [76, 87, 16, 26],
    [86, 95, 15, 26],
    [93, 99, 15, 25],
  ];

  for (let i = 0; i < snakeFromBands.length; i++) {
    const [minFrom, maxFrom, minDrop, maxDrop] = snakeFromBands[i];
    let placed = false;
    for (let attempt = 0; attempt < 120; attempt++) {
      const from = randInt(minFrom, maxFrom);
      const to = randInt(Math.max(2, from - maxDrop), Math.max(2, from - minDrop));
      if (from - to < 10 || occupied.has(from) || occupied.has(to)) continue;
      if (Math.floor((from - 1) / 10) === Math.floor((to - 1) / 10)) continue;
      occupied.add(from);
      occupied.add(to);
      snakes.push({ from, to, label: SNAKE_LABELS[i % SNAKE_LABELS.length] });
      placed = true;
      break;
    }
    if (!placed) {
      for (let from = 99; from >= 14 && !placed; from--) {
        if (occupied.has(from)) continue;
        const to = Math.max(2, from - 14);
        if (!occupied.has(to) && from - to >= 10) {
          occupied.add(from);
          occupied.add(to);
          snakes.push({ from, to, label: SNAKE_LABELS[i % SNAKE_LABELS.length] });
          placed = true;
        }
      }
    }
  }

  ladders.sort((a, b) => a.from - b.from);
  snakes.sort((a, b) => a.from - b.from);

  // Pick randomized Wild Card tiles from remaining unoccupied tiles in [3..97]
  const wildCount = mode === 'classic' ? 0 : mode === 'chaos' ? 18 : 10;
  const available: number[] = [];
  for (let t = 3; t <= 97; t++) {
    if (!occupied.has(t)) available.push(t);
  }
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = available[i];
    available[i] = available[j];
    available[j] = tmp;
  }
  const wildTiles = available.slice(0, wildCount).sort((a, b) => a - b);

  return { ladders, snakes, wildTiles };
}

/**
 * Converts a tile number (1..100) into zero-based (row, col) on the 10x10 boustrophedon board.
 * Row 0 is bottom (tiles 1..10 left-to-right), Row 1 goes right-to-left (11..20), etc.
 */
export function tileToGrid(tile: number): { row: number; col: number } {
  const clamped = Math.max(1, Math.min(100, Math.floor(tile)));
  const zero = clamped - 1;
  const row = Math.floor(zero / BOARD_SIZE);
  const offsetInRow = zero % BOARD_SIZE;
  const col = row % 2 === 0 ? offsetInRow : BOARD_SIZE - 1 - offsetInRow;
  return { row, col };
}

/**
 * Converts a tile (1..100) to 3D world (x, z) coordinates centered around (0, 0).
 * Row 0 (bottom) sits at +Z; Row 9 (top / tile 100) sits at -Z.
 */
export function tileToWorld3D(tile: number): { x: number; z: number } {
  const { row, col } = tileToGrid(tile);
  const half = BOARD_SPAN / 2;
  const x = -half + TILE_SIZE * 0.5 + col * TILE_SIZE;
  const z = half - TILE_SIZE * 0.5 - row * TILE_SIZE;
  return { x, z };
}

/**
 * Computes a deterministic sub-slot offset inside a tile so up to 10 characters
 * sharing a single tile stand in a neat circle without overlapping.
 */
export function getSlotOffsetOnTile(slotIndex: number, totalOnTile = 10): { dx: number; dz: number } {
  if (totalOnTile <= 1) return { dx: 0, dz: 0 };
  const angle = (slotIndex / Math.max(2, totalOnTile)) * Math.PI * 2;
  const radius = 0.48;
  return {
    dx: Math.cos(angle) * radius,
    dz: Math.sin(angle) * radius,
  };
}
