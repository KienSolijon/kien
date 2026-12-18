import type {
  AccessoryStyle,
  AvatarConfig,
  GlassesStyle,
  HatStyle,
  OutfitStyle,
  ShoeStyle,
  VictoryDanceType,
} from './types';

export const WIN_CHEST_COINS = 1000;

export type SkinCategory =
  | 'outfit'
  | 'hat'
  | 'glasses'
  | 'accessory'
  | 'shoes'
  | 'victoryDance';

export type SkinCurrency = 'free' | 'coins' | 'real_money';

export interface SkinCatalogItem<T extends string = string> {
  category: SkinCategory;
  id: T;
  label: string;
  currency: SkinCurrency;
  coinPrice?: number;
  usdPrice?: string;
}

export const OUTFIT_CATALOG: Array<SkinCatalogItem<OutfitStyle>> = [
  { category: 'outfit', id: 'mecha', label: 'Bot Armor', currency: 'free' },
  { category: 'outfit', id: 'explorer', label: 'Explorer', currency: 'free' },
  { category: 'outfit', id: 'tracksuit', label: 'Sport', currency: 'free' },
  { category: 'outfit', id: 'pirate', label: 'Pirate', currency: 'coins', coinPrice: 500 },
  { category: 'outfit', id: 'wizard', label: 'Wizard', currency: 'coins', coinPrice: 1000 },
  { category: 'outfit', id: 'royal', label: 'Royal', currency: 'real_money', usdPrice: '$1.99' },
  { category: 'outfit', id: 'astronaut', label: 'Astro', currency: 'real_money', usdPrice: '$2.99' },
];

export const HAT_CATALOG: Array<SkinCatalogItem<HatStyle>> = [
  { category: 'hat', id: 'none', label: 'None', currency: 'free' },
  { category: 'hat', id: 'helmet', label: 'Bot Helmet', currency: 'free' },
  { category: 'hat', id: 'cap', label: 'Cap', currency: 'free' },
  { category: 'hat', id: 'headband', label: 'Band', currency: 'free' },
  { category: 'hat', id: 'tophat', label: 'Top Hat', currency: 'coins', coinPrice: 400 },
  { category: 'hat', id: 'wizard_hat', label: 'Wizard', currency: 'coins', coinPrice: 750 },
  { category: 'hat', id: 'crown', label: 'Crown', currency: 'real_money', usdPrice: '$1.99' },
];

export const GLASSES_CATALOG: Array<SkinCatalogItem<GlassesStyle>> = [
  { category: 'glasses', id: 'none', label: 'None', currency: 'free' },
  { category: 'glasses', id: 'round', label: 'Round', currency: 'free' },
  { category: 'glasses', id: 'shades', label: 'Shades', currency: 'coins', coinPrice: 300 },
  { category: 'glasses', id: 'monocle', label: 'Monocle', currency: 'coins', coinPrice: 500 },
  { category: 'glasses', id: 'visor', label: 'Visor', currency: 'real_money', usdPrice: '$0.99' },
];

export const ACCESSORY_CATALOG: Array<SkinCatalogItem<AccessoryStyle>> = [
  { category: 'accessory', id: 'none', label: 'None', currency: 'free' },
  { category: 'accessory', id: 'backpack', label: 'Pack', currency: 'free' },
  { category: 'accessory', id: 'scarf', label: 'Scarf', currency: 'free' },
  { category: 'accessory', id: 'cape', label: 'Cape', currency: 'coins', coinPrice: 600 },
  { category: 'accessory', id: 'wings', label: 'Wings', currency: 'real_money', usdPrice: '$2.99' },
];

export const SHOE_CATALOG: Array<SkinCatalogItem<ShoeStyle>> = [
  { category: 'shoes', id: 'sneakers', label: 'Sneakers', currency: 'free' },
  { category: 'shoes', id: 'loafers', label: 'Loafers', currency: 'free' },
  { category: 'shoes', id: 'boots', label: 'Boots', currency: 'coins', coinPrice: 400 },
  { category: 'shoes', id: 'rocket_boots', label: 'Rockets', currency: 'real_money', usdPrice: '$1.99' },
];

export const VICTORY_DANCE_CATALOG: Array<SkinCatalogItem<VictoryDanceType>> = [
  { category: 'victoryDance', id: 'spin_jump', label: 'Spin Jump', currency: 'free' },
  { category: 'victoryDance', id: 'disco', label: 'Disco', currency: 'free' },
  { category: 'victoryDance', id: 'royal_bow', label: 'Royal Bow', currency: 'coins', coinPrice: 500 },
  { category: 'victoryDance', id: 'flip', label: 'Backflip', currency: 'real_money', usdPrice: '$1.49' },
];

export const ALL_SKIN_ITEMS: SkinCatalogItem[] = [
  ...OUTFIT_CATALOG,
  ...HAT_CATALOG,
  ...GLASSES_CATALOG,
  ...ACCESSORY_CATALOG,
  ...SHOE_CATALOG,
  ...VICTORY_DANCE_CATALOG,
];

export function getSkinKey(category: SkinCategory, id: string): string {
  return `${category}:${id}`;
}

export function findSkinItem(category: SkinCategory, id: string): SkinCatalogItem | undefined {
  return ALL_SKIN_ITEMS.find((item) => item.category === category && item.id === id);
}

export function isSkinUnlocked(
  category: SkinCategory,
  id: string,
  unlockedSkins: string[]
): boolean {
  const item = findSkinItem(category, id);
  if (!item || item.currency === 'free') return true;
  return unlockedSkins.includes(getSkinKey(category, id));
}

export function getLockedItemsInAvatar(
  avatar: AvatarConfig,
  unlockedSkins: string[]
): SkinCatalogItem[] {
  const checks: Array<[SkinCategory, string]> = [
    ['outfit', avatar.outfit],
    ['hat', avatar.hat],
    ['glasses', avatar.glasses],
    ['accessory', avatar.accessory],
    ['shoes', avatar.shoes],
    ['victoryDance', avatar.victoryDance],
  ];
  const locked: SkinCatalogItem[] = [];
  for (const [cat, id] of checks) {
    if (!isSkinUnlocked(cat, id, unlockedSkins)) {
      const item = findSkinItem(cat, id);
      if (item) locked.push(item);
    }
  }
  return locked;
}

export function purchaseCoinSkin(args: {
  coins: number;
  unlockedSkins: string[];
  category: SkinCategory;
  id: string;
}): { ok: boolean; error?: string; coins: number; unlockedSkins: string[] } {
  const item = findSkinItem(args.category, args.id);
  if (!item) {
    return { ok: false, error: 'Skin item not found.', coins: args.coins, unlockedSkins: args.unlockedSkins };
  }
  const key = getSkinKey(args.category, args.id);
  if (item.currency === 'free' || args.unlockedSkins.includes(key)) {
    return { ok: true, coins: args.coins, unlockedSkins: args.unlockedSkins };
  }
  if (item.currency === 'real_money') {
    return {
      ok: false,
      error: `Real-money store purchase (${item.usdPrice}) is required for ${item.label}.`,
      coins: args.coins,
      unlockedSkins: args.unlockedSkins,
    };
  }
  const price = item.coinPrice ?? 0;
  if (args.coins < price) {
    return {
      ok: false,
      error: `Need ${price} Coins (you have ${args.coins}). Win Tile 100 for +${WIN_CHEST_COINS} Coins!`,
      coins: args.coins,
      unlockedSkins: args.unlockedSkins,
    };
  }
  return {
    ok: true,
    coins: args.coins - price,
    unlockedSkins: [...args.unlockedSkins, key],
  };
}

export function getOwnedCatalogItems<T extends string>(
  items: Array<SkinCatalogItem<T>>,
  unlockedSkins: string[]
): Array<SkinCatalogItem<T>> {
  return items.filter((item) => isSkinUnlocked(item.category, item.id, unlockedSkins));
}

export function getShopCatalogItems<T extends string>(
  items: Array<SkinCatalogItem<T>>,
  unlockedSkins: string[]
): Array<SkinCatalogItem<T>> {
  return items.filter((item) => !isSkinUnlocked(item.category, item.id, unlockedSkins));
}

export function countPurchasedSkins(unlockedSkins: string[]): number {
  const unique = new Set(unlockedSkins);
  let count = 0;
  for (const item of ALL_SKIN_ITEMS) {
    if (item.currency !== 'free' && unique.has(getSkinKey(item.category, item.id))) {
      count++;
    }
  }
  return count;
}
