import type { GameMode, WildCard, WildCardId } from './types.ts';

export const WILD_CARD_CATALOG: Record<WildCardId, WildCard> = {
  lucky_boost: {
    id: 'lucky_boost',
    name: 'Lucky Boost',
    polarity: 'good',
    description: 'Surge forward 5 tiles along the board.',
    badgeText: '+5 TILES',
    backStyle: 'sunburst',
  },
  super_ladder: {
    id: 'super_ladder',
    name: 'Super Ladder',
    polarity: 'good',
    description: 'Vault upward to the next ladder summit or +12 tiles.',
    badgeText: 'SKY CLIMB',
    backStyle: 'prism',
  },
  extra_turn: {
    id: 'extra_turn',
    name: 'Extra Turn',
    polarity: 'good',
    description: 'Keep the spotlight and roll the dice again immediately!',
    badgeText: 'ROLL AGAIN',
    backStyle: 'sunburst',
  },
  snake_protection: {
    id: 'snake_protection',
    name: 'Snake Protection',
    polarity: 'good',
    description: 'Gain a Serpent Ward that blocks the next snake slide.',
    badgeText: 'SNAKE WARD',
    backStyle: 'serpent',
  },
  double_dice: {
    id: 'double_dice',
    name: 'Double Dice',
    polarity: 'good',
    description: 'Roll two dice and pick whichever result suits you best.',
    badgeText: '2X CHOICE',
    backStyle: 'prism',
  },
  player_swap: {
    id: 'player_swap',
    name: 'Player Swap',
    polarity: 'good',
    description: 'Swap tiles with any rival — or roll again if you are in 1st place!',
    badgeText: 'SWAP / ROLL',
    backStyle: 'prism',
  },
  golden_shield: {
    id: 'golden_shield',
    name: 'Golden Shield',
    polarity: 'good',
    description: 'Protect yourself automatically from one negative Wild Card.',
    badgeText: 'CARD SHIELD',
    backStyle: 'sunburst',
  },
  lucky_escape: {
    id: 'lucky_escape',
    name: 'Lucky Escape',
    polarity: 'good',
    description: 'Clear curses, gain a Shield, and hop +2 tiles ahead.',
    badgeText: 'CLEANSE +2',
    backStyle: 'sunburst',
  },
  snake_attack: {
    id: 'snake_attack',
    name: 'Snake Attack',
    polarity: 'bad',
    description: 'An ambush viper drives you backward 5 tiles.',
    badgeText: '-5 TILES',
    backStyle: 'serpent',
  },
  broken_ladder: {
    id: 'broken_ladder',
    name: 'Broken Ladder',
    polarity: 'bad',
    description: 'Snapped rungs! Lose your very next turn.',
    badgeText: 'SKIP TURN',
    backStyle: 'serpent',
  },
  reverse_movement: {
    id: 'reverse_movement',
    name: 'Reverse Movement',
    polarity: 'bad',
    description: 'Slippery tiles send you backward 3 tiles.',
    badgeText: '-3 TILES',
    backStyle: 'prism',
  },
  steal_a_turn: {
    id: 'steal_a_turn',
    name: 'Steal a Turn',
    polarity: 'bad',
    description: 'Hand your next turn over to the player behind you.',
    badgeText: 'LOSE TURN',
    backStyle: 'prism',
  },
  heavy_curse: {
    id: 'heavy_curse',
    name: 'Heavy Curse',
    polarity: 'bad',
    description: 'A heavy hex drags you backward 8 tiles.',
    badgeText: '-8 TILES',
    backStyle: 'serpent',
  },
  dice_freeze: {
    id: 'dice_freeze',
    name: 'Dice Freeze',
    polarity: 'bad',
    description: 'Your dice freeze solid. Skip your next turn.',
    badgeText: 'FROZEN',
    backStyle: 'prism',
  },
  position_swap: {
    id: 'position_swap',
    name: 'Position Swap',
    polarity: 'bad',
    description: 'Trade places with the player in last place (or swap with the leader if behind).',
    badgeText: 'CHAOS SWAP',
    backStyle: 'serpent',
  },
  trap_tile: {
    id: 'trap_tile',
    name: 'Trap Tile',
    polarity: 'bad',
    description: 'Spring a snare on your spot and tumble back 4 tiles.',
    badgeText: 'SNARE -4',
    backStyle: 'serpent',
  },
};

export const GOOD_CARD_IDS: WildCardId[] = [
  'lucky_boost',
  'super_ladder',
  'extra_turn',
  'snake_protection',
  'double_dice',
  'player_swap',
  'golden_shield',
  'lucky_escape',
];

export const BAD_CARD_IDS: WildCardId[] = [
  'snake_attack',
  'broken_ladder',
  'reverse_movement',
  'steal_a_turn',
  'heavy_curse',
  'dice_freeze',
  'position_swap',
  'trap_tile',
];

/**
 * Generates exactly 3 unique Wild Cards mixing good and bad effects randomly.
 * Does NOT guarantee a good card (can be 0, 1, 2, or 3 good cards depending on odds).
 */
export function generateWildCardChoices(
  mode: GameMode,
  rng: () => number = Math.random,
  playerCount = 2
): WildCard[] {
  const goodChance = mode === 'chaos' ? 0.38 : 0.52;
  const availableGood = GOOD_CARD_IDS.filter((id) =>
    playerCount < 2 ? id !== 'player_swap' : true
  );
  const availableBad = BAD_CARD_IDS.filter((id) =>
    playerCount < 2 ? id !== 'position_swap' : true
  );

  const chosenIds = new Set<WildCardId>();
  const backStyles: Array<'sunburst' | 'serpent' | 'prism'> = ['sunburst', 'serpent', 'prism'];
  const result: WildCard[] = [];

  for (let i = 0; i < 3; i++) {
    const pickGood = rng() < goodChance;
    const pool = (pickGood ? availableGood : availableBad).filter((id) => !chosenIds.has(id));
    const fallbackPool = [...availableGood, ...availableBad].filter((id) => !chosenIds.has(id));
    const activePool = pool.length > 0 ? pool : fallbackPool;
    const pickedId = activePool[Math.floor(rng() * activePool.length)] ?? 'lucky_boost';
    chosenIds.add(pickedId);
    result.push({
      ...WILD_CARD_CATALOG[pickedId],
      backStyle: backStyles[i],
    });
  }

  return result;
}
