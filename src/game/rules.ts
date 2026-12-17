import {
  getLadderFrom,
  getSnakeFrom,
  getWildTilesForMode,
  LADDERS,
  SNAKES,
} from './boardData.ts';
import type {
  BoardLink,
  GameMode,
  MoveSequence,
  PlayerState,
  WildCard,
} from './types.ts';

export interface BouncePathResult {
  path: number[];
  finalTile: number;
  bouncedFrom100: boolean;
}

/**
 * Exact Tile 100 finish rule:
 * Players walk step-by-step forward. If they hit 100 with steps remaining,
 * they turn around and walk backward for the remaining steps.
 * Example: tile 99 + roll 3 => path [100, 99, 98], finalTile 98, bouncedFrom100 true.
 */
export function computeBounceBackPath(
  startTile: number,
  steps: number
): BouncePathResult {
  if (steps <= 0) {
    return { path: [], finalTile: startTile, bouncedFrom100: false };
  }

  let current = startTile;
  let direction = 1;
  let bounced = false;
  const path: number[] = [];

  for (let i = 0; i < steps; i++) {
    if (current === 100 && direction === 1) {
      direction = -1;
      bounced = true;
    }
    current += direction;
    if (current < 1) {
      current = 1;
      direction = 1;
    }
    path.push(current);
  }

  return {
    path,
    finalTile: current,
    bouncedFrom100: bounced,
  };
}

export function computeBackwardPath(startTile: number, steps: number): number[] {
  const path: number[] = [];
  let current = startTile;
  for (let i = 0; i < steps; i++) {
    if (current <= 1) break;
    current -= 1;
    path.push(current);
  }
  return path;
}

export interface LandingResolution {
  move: MoveSequence;
  triggersWildCard: boolean;
  wonGame: boolean;
  consumedSnakeShield: boolean;
  triggeredTrap: boolean;
}

export function resolveDiceMove(args: {
  moveId: string;
  player: PlayerState;
  diceValue: number;
  mode: GameMode;
  wildTiles: number[];
  trapTiles: number[];
  ladders?: BoardLink[];
  snakes?: BoardLink[];
}): LandingResolution {
  const {
    moveId,
    player,
    diceValue,
    mode,
    wildTiles,
    trapTiles,
    ladders = LADDERS,
    snakes = SNAKES,
  } = args;
  const fromTile = player.tile;
  const { path, finalTile: landedTile, bouncedFrom100 } = computeBounceBackPath(
    fromTile,
    diceValue
  );

  if (landedTile === 100) {
    return {
      move: {
        id: moveId,
        playerId: player.id,
        diceValue,
        fromTile,
        walkPath: path,
        bounceFrom100: bouncedFrom100,
        transitionType: 'none',
        transitionFrom: null,
        transitionTo: null,
        finalTile: 100,
        summary: `${player.name} rolled ${diceValue} and reached Tile 100 to win!`,
      },
      triggersWildCard: false,
      wonGame: true,
      consumedSnakeShield: false,
      triggeredTrap: false,
    };
  }

  // Check Ladder
  const ladder = getLadderFrom(landedTile, ladders);
  if (ladder) {
    return {
      move: {
        id: moveId,
        playerId: player.id,
        diceValue,
        fromTile,
        walkPath: path,
        bounceFrom100: bouncedFrom100,
        transitionType: 'ladder',
        transitionFrom: ladder.from,
        transitionTo: ladder.to,
        finalTile: ladder.to,
        summary: `${player.name} rolled ${diceValue}, landed on ${landedTile}, and climbed ${ladder.label} to ${ladder.to}!`,
      },
      triggersWildCard: false,
      wonGame: ladder.to === 100,
      consumedSnakeShield: false,
      triggeredTrap: false,
    };
  }

  // Check Snake
  const snake = getSnakeFrom(landedTile, snakes);
  if (snake) {
    if (player.snakeShields > 0) {
      return {
        move: {
          id: moveId,
          playerId: player.id,
          diceValue,
          fromTile,
          walkPath: path,
          bounceFrom100: bouncedFrom100,
          transitionType: 'none',
          transitionFrom: null,
          transitionTo: null,
          finalTile: landedTile,
          shieldConsumed: 'snake',
          summary: `${player.name} blocked ${snake.label} at Tile ${landedTile} using Snake Protection!`,
        },
        triggersWildCard: false,
        wonGame: false,
        consumedSnakeShield: true,
        triggeredTrap: false,
      };
    }

    return {
      move: {
        id: moveId,
        playerId: player.id,
        diceValue,
        fromTile,
        walkPath: path,
        bounceFrom100: bouncedFrom100,
        transitionType: 'snake',
        transitionFrom: snake.from,
        transitionTo: snake.to,
        finalTile: snake.to,
        summary: `${player.name} rolled ${diceValue} and slid down ${snake.label} (${snake.from} -> ${snake.to})!`,
      },
      triggersWildCard: false,
      wonGame: false,
      consumedSnakeShield: false,
      triggeredTrap: false,
    };
  }

  // Check Trap Tile placed by Wild Card
  if (trapTiles.includes(landedTile)) {
    const fallbackTile = Math.max(1, landedTile - 4);
    return {
      move: {
        id: moveId,
        playerId: player.id,
        diceValue,
        fromTile,
        walkPath: path,
        bounceFrom100: bouncedFrom100,
        transitionType: 'card_jump',
        transitionFrom: landedTile,
        transitionTo: fallbackTile,
        finalTile: fallbackTile,
        summary: `${player.name} stepped on a Trap Tile at ${landedTile} and tumbled back to ${fallbackTile}!`,
      },
      triggersWildCard: false,
      wonGame: false,
      consumedSnakeShield: false,
      triggeredTrap: true,
    };
  }

  // Check Wild Card Tile (only in wild / chaos modes)
  const activeWildTiles = wildTiles.length > 0 ? wildTiles : getWildTilesForMode(mode);
  const triggersWildCard = mode !== 'classic' && activeWildTiles.includes(landedTile);

  const bounceNote = bouncedFrom100 ? ' (bounced back from 100!)' : '';
  return {
    move: {
      id: moveId,
      playerId: player.id,
      diceValue,
      fromTile,
      walkPath: path,
      bounceFrom100: bouncedFrom100,
      transitionType: 'none',
      transitionFrom: null,
      transitionTo: null,
      finalTile: landedTile,
      summary: triggersWildCard
        ? `${player.name} rolled ${diceValue} onto Wild Tile ${landedTile}${bounceNote}!`
        : `${player.name} rolled ${diceValue} to Tile ${landedTile}${bounceNote}.`,
    },
    triggersWildCard,
    wonGame: false,
    consumedSnakeShield: false,
    triggeredTrap: false,
  };
}

export interface WildCardOutcome {
  blockedByShield: boolean;
  extraTurn: boolean;
  needsDoubleDice: boolean;
  needsSwapTarget: boolean;
  move: MoveSequence | null;
  playerUpdates: Array<{
    playerId: string;
    tile?: number;
    skipTurns?: number;
    statusEffect?: 'paralyzed' | 'frozen' | null;
    snakeShields?: number;
    goldenShields?: number;
  }>;
  addTrapTile?: number;
  summary: string;
  wonPlayerId?: string;
}

export function applyWildCardEffect(args: {
  moveId: string;
  card: WildCard;
  player: PlayerState;
  allPlayers: PlayerState[];
  currentTurnIndex: number;
  ladders?: BoardLink[];
}): WildCardOutcome {
  const {
    moveId,
    card,
    player,
    allPlayers,
    currentTurnIndex,
    ladders = LADDERS,
  } = args;

  // Golden Shield protects from one negative card automatically
  if (card.polarity === 'bad' && player.goldenShields > 0) {
    return {
      blockedByShield: true,
      extraTurn: false,
      needsDoubleDice: false,
      needsSwapTarget: false,
      move: null,
      playerUpdates: [
        {
          playerId: player.id,
          goldenShields: player.goldenShields - 1,
        },
      ],
      summary: `${player.name}'s Golden Shield shattered and blocked ${card.name}!`,
    };
  }

  switch (card.id) {
    case 'lucky_boost': {
      const { path, finalTile, bouncedFrom100 } = computeBounceBackPath(player.tile, 5);
      const ladder = getLadderFrom(finalTile, ladders);
      const finalAfterLink = ladder ? ladder.to : finalTile;
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: {
          id: moveId,
          playerId: player.id,
          diceValue: null,
          fromTile: player.tile,
          walkPath: path,
          bounceFrom100: bouncedFrom100,
          transitionType: ladder ? 'ladder' : 'none',
          transitionFrom: ladder ? ladder.from : null,
          transitionTo: ladder ? ladder.to : null,
          finalTile: finalAfterLink,
          summary: `${player.name} drew Lucky Boost (+5) and dashed to Tile ${finalAfterLink}!`,
        },
        playerUpdates: [{ playerId: player.id, tile: finalAfterLink }],
        summary: `${player.name} drew Lucky Boost and surged to Tile ${finalAfterLink}!`,
        wonPlayerId: finalAfterLink === 100 ? player.id : undefined,
      };
    }

    case 'super_ladder': {
      const nextLadder = [...ladders]
        .sort((a, b) => a.from - b.from)
        .find((l) => l.from > player.tile);
      const targetTile = nextLadder ? nextLadder.to : Math.min(99, player.tile + 12);
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: {
          id: moveId,
          playerId: player.id,
          diceValue: null,
          fromTile: player.tile,
          walkPath: [],
          bounceFrom100: false,
          transitionType: 'ladder',
          transitionFrom: player.tile,
          transitionTo: targetTile,
          finalTile: targetTile,
          summary: `${player.name} drew Super Ladder and soared to Tile ${targetTile}!`,
        },
        playerUpdates: [{ playerId: player.id, tile: targetTile }],
        summary: `${player.name} climbed the Super Ladder straight to Tile ${targetTile}!`,
        wonPlayerId: targetTile === 100 ? player.id : undefined,
      };
    }

    case 'extra_turn':
      return {
        blockedByShield: false,
        extraTurn: true,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: null,
        playerUpdates: [],
        summary: `${player.name} drew Extra Turn and gets to roll again!`,
      };

    case 'snake_protection':
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: null,
        playerUpdates: [{ playerId: player.id, snakeShields: player.snakeShields + 1 }],
        summary: `${player.name} gained Snake Protection (ignores the next snake)!`,
      };

    case 'double_dice':
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: true,
        needsSwapTarget: false,
        move: null,
        playerUpdates: [],
        summary: `${player.name} triggered Double Dice — rolling two dice!`,
      };

    case 'player_swap': {
      const hasRivalAhead = allPlayers.some(
        (other) => other.id !== player.id && other.tile > player.tile
      );
      if (allPlayers.length < 2 || !hasRivalAhead) {
        return {
          blockedByShield: false,
          extraTurn: true,
          needsDoubleDice: false,
          needsSwapTarget: false,
          move: null,
          playerUpdates: [],
          summary: `${player.name} is in 1st place! Player Swap grants an Extra Roll!`,
        };
      }
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: true,
        move: null,
        playerUpdates: [],
        summary: `${player.name} drew Player Swap — picking a player to trade places with!`,
      };
    }

    case 'golden_shield':
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: null,
        playerUpdates: [{ playerId: player.id, goldenShields: player.goldenShields + 1 }],
        summary: `${player.name} equipped a Golden Shield against bad Wild Cards!`,
      };

    case 'lucky_escape': {
      const { path, finalTile, bouncedFrom100 } = computeBounceBackPath(player.tile, 2);
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: {
          id: moveId,
          playerId: player.id,
          diceValue: null,
          fromTile: player.tile,
          walkPath: path,
          bounceFrom100: bouncedFrom100,
          transitionType: 'none',
          transitionFrom: null,
          transitionTo: null,
          finalTile,
          summary: `${player.name} used Lucky Escape: cleared skips, +1 Shield, and hopped to Tile ${finalTile}!`,
        },
        playerUpdates: [
          {
            playerId: player.id,
            tile: finalTile,
            skipTurns: 0,
            statusEffect: null,
            goldenShields: player.goldenShields + 1,
          },
        ],
        summary: `${player.name} triggered Lucky Escape (+2 tiles & Golden Shield)!`,
        wonPlayerId: finalTile === 100 ? player.id : undefined,
      };
    }

    case 'snake_attack': {
      const path = computeBackwardPath(player.tile, 5);
      const finalTile = path.length > 0 ? path[path.length - 1] : 1;
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: {
          id: moveId,
          playerId: player.id,
          diceValue: null,
          fromTile: player.tile,
          walkPath: path,
          bounceFrom100: false,
          transitionType: 'card_jump',
          transitionFrom: player.tile,
          transitionTo: finalTile,
          finalTile,
          summary: `${player.name} suffered a Snake Attack (-5) back to Tile ${finalTile}!`,
        },
        playerUpdates: [{ playerId: player.id, tile: finalTile }],
        summary: `${player.name} was ambushed by Snake Attack (-5 tiles to ${finalTile})!`,
      };
    }

    case 'broken_ladder':
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: null,
        playerUpdates: [{ playerId: player.id, skipTurns: player.skipTurns + 1 }],
        summary: `${player.name} drew Broken Ladder and loses their next turn!`,
      };

    case 'reverse_movement': {
      const path = computeBackwardPath(player.tile, 3);
      const finalTile = path.length > 0 ? path[path.length - 1] : 1;
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: {
          id: moveId,
          playerId: player.id,
          diceValue: null,
          fromTile: player.tile,
          walkPath: path,
          bounceFrom100: false,
          transitionType: 'none',
          transitionFrom: null,
          transitionTo: null,
          finalTile,
          summary: `${player.name} hit Reverse Movement (-3) to Tile ${finalTile}!`,
        },
        playerUpdates: [{ playerId: player.id, tile: finalTile }],
        summary: `${player.name} stumbled backward 3 tiles to Tile ${finalTile}!`,
      };
    }

    case 'steal_a_turn': {
      const nextIndex = (currentTurnIndex + 1) % allPlayers.length;
      const recipient = allPlayers[nextIndex];
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: null,
        playerUpdates: [{ playerId: player.id, skipTurns: player.skipTurns + 1 }],
        summary: `${player.name} lost their next turn to ${recipient?.name ?? 'the next player'}!`,
      };
    }

    case 'heavy_curse': {
      const path = computeBackwardPath(player.tile, 8);
      const finalTile = path.length > 0 ? path[path.length - 1] : 1;
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: {
          id: moveId,
          playerId: player.id,
          diceValue: null,
          fromTile: player.tile,
          walkPath: path,
          bounceFrom100: false,
          transitionType: 'card_jump',
          transitionFrom: player.tile,
          transitionTo: finalTile,
          finalTile,
          summary: `${player.name} took Heavy Curse (-8) down to Tile ${finalTile}!`,
        },
        playerUpdates: [{ playerId: player.id, tile: finalTile }],
        summary: `${player.name} suffered Heavy Curse (-8 tiles to ${finalTile})!`,
      };
    }

    case 'dice_freeze':
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: null,
        playerUpdates: [
          {
            playerId: player.id,
            skipTurns: player.skipTurns + 1,
            statusEffect: 'frozen',
          },
        ],
        summary: `${player.name}'s dice froze! Skipping their next turn.`,
      };

    case 'position_swap': {
      const behind = allPlayers
        .filter((p) => p.id !== player.id && p.tile < player.tile)
        .sort((a, b) => b.tile - a.tile);

      if (behind.length === 0) {
        const path = computeBackwardPath(player.tile, 6);
        const finalTile = path.length > 0 ? path[path.length - 1] : 1;
        return {
          blockedByShield: false,
          extraTurn: false,
          needsDoubleDice: false,
          needsSwapTarget: false,
          move: {
            id: moveId,
            playerId: player.id,
            diceValue: null,
            fromTile: player.tile,
            walkPath: path,
            bounceFrom100: false,
            transitionType: 'card_jump',
            transitionFrom: player.tile,
            transitionTo: finalTile,
            finalTile,
            summary: `${player.name} is already in last place! Position Swap pushes them back -6 tiles to Tile ${finalTile}.`,
          },
          playerUpdates: [{ playerId: player.id, tile: finalTile }],
          summary: `Position Swap! No one is behind ${player.name}, so they drop -6 tiles to Tile ${finalTile}!`,
        };
      }

      const target = behind[0];
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: {
          id: moveId,
          playerId: player.id,
          diceValue: null,
          fromTile: player.tile,
          walkPath: [],
          bounceFrom100: false,
          transitionType: 'swap',
          transitionFrom: player.tile,
          transitionTo: target.tile,
          finalTile: target.tile,
          summary: `${player.name} swapped behind with ${target.name} (Tile ${player.tile} <-> ${target.tile})!`,
        },
        playerUpdates: [
          { playerId: player.id, tile: target.tile },
          { playerId: target.id, tile: player.tile },
        ],
        summary: `Position Swap! ${player.name} traded Tile ${player.tile} backward with ${target.name} at Tile ${target.tile}!`,
      };
    }

    case 'trap_tile': {
      const path = computeBackwardPath(player.tile, 4);
      const finalTile = path.length > 0 ? path[path.length - 1] : 1;
      return {
        blockedByShield: false,
        extraTurn: false,
        needsDoubleDice: false,
        needsSwapTarget: false,
        move: {
          id: moveId,
          playerId: player.id,
          diceValue: null,
          fromTile: player.tile,
          walkPath: path,
          bounceFrom100: false,
          transitionType: 'card_jump',
          transitionFrom: player.tile,
          transitionTo: finalTile,
          finalTile,
          summary: `${player.name} sprung a Trap Tile at ${player.tile} and bounced back to ${finalTile}!`,
        },
        playerUpdates: [{ playerId: player.id, tile: finalTile }],
        addTrapTile: player.tile,
        summary: `Trap Tile sprung at ${player.tile}! ${player.name} tumbled back to ${finalTile}.`,
      };
    }
  }
}

export function advanceTurnIndex(
  players: PlayerState[],
  currentIndex: number
): {
  nextIndex: number;
  skippedPlayers: string[];
  skippedDetails: Array<{ name: string; reason: 'paralyzed' | 'frozen' | null }>;
} {
  if (players.length === 0) return { nextIndex: 0, skippedPlayers: [], skippedDetails: [] };
  const skippedPlayers: string[] = [];
  const skippedDetails: Array<{ name: string; reason: 'paralyzed' | 'frozen' | null }> = [];
  let idx = (currentIndex + 1) % players.length;

  for (let attempts = 0; attempts < players.length; attempts++) {
    const candidate = players[idx];
    if (candidate.skipTurns > 0) {
      const reason = candidate.statusEffect ?? null;
      candidate.skipTurns -= 1;
      if (candidate.skipTurns === 0) {
        candidate.statusEffect = null;
      }
      skippedPlayers.push(candidate.name);
      skippedDetails.push({ name: candidate.name, reason });
      idx = (idx + 1) % players.length;
    } else {
      return { nextIndex: idx, skippedPlayers, skippedDetails };
    }
  }

  return { nextIndex: idx, skippedPlayers, skippedDetails };
}
