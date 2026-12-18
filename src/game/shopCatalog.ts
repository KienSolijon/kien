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
  { category: 'outfit', id: 'mecha', label: 'Classic', currency: 'free' },
  { category: 'outfit', id: 'astronaut', label: 'Astro', currency: 'free' },
  { category: 'outfit', id: 'dino', label: 'Dino', currency: 'free' },
  { category: 'outfit', id: 'shadow', label: 'Shadow', currency: 'free' },
  { category: 'outfit', id: 'cyber', label: 'Cyber', currency: 'free' },
  { category: 'outfit', id: 'explorer', label: 'Explorer', currency: 'free' },
  { category: 'outfit', id: 'tiger', label: 'Tiger', currency: 'free' },
  { category: 'outfit', id: 'knight', label: 'Knight', currency: 'free' },
  { category: 'outfit', id: 'diver', label: 'Diver', currency: 'free' },
  { category: 'outfit', id: 'steampunk', label: 'Steampunk', currency: 'free' },
  { category: 'outfit', id: 'tracksuit', label: 'Sport', currency: 'free' },
  { category: 'outfit', id: 'pirate', label: 'Pirate', currency: 'coins', coinPrice: 500 },
  { category: 'outfit', id: 'wizard', label: 'Wizard', currency: 'coins', coinPrice: 1000 },
  { category: 'outfit', id: 'royal', label: 'Royal', currency: 'real_money', usdPrice: '$1.99' },
];

export const HAT_CATALOG: Array<SkinCatalogItem<HatStyle>> = [
  { category: 'hat', id: 'none', label: 'None', currency: 'free' },
  { category: 'hat', id: 'helmet', label: 'Bot Helmet', currency: 'free' },
  { category: 'hat', id: 'astro_helmet', label: 'Astro Dome', currency: 'free' },
  { category: 'hat', id: 'dino_hood', label: 'Dino Hood', currency: 'free' },
  { category: 'hat', id: 'ninja_hood', label: 'Shadow Hood', currency: 'free' },
  { category: 'hat', id: 'cyber_helmet', label: 'Cyber Helm', currency: 'free' },
  { category: 'hat', id: 'safari_hat', label: 'Safari Hat', currency: 'free' },
  { category: 'hat', id: 'tiger_hood', label: 'Tiger Hood', currency: 'free' },
  { category: 'hat', id: 'knight_helm', label: 'Knight Helm', currency: 'free' },
  { category: 'hat', id: 'diver_mask', label: 'Dive Mask', currency: 'free' },
  { category: 'hat', id: 'aviator_hat', label: 'Aviator Cap', currency: 'free' },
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
  { category: 'accessory', id: 'katana', label: 'Katana', currency: 'free' },
  { category: 'accessory', id: 'scuba_tank', label: 'Air Tank', currency: 'free' },
  { category: 'accessory', id: 'cape', label: 'Cape', currency: 'coins', coinPrice: 600 },
  { category: 'accessory', id: 'wings', label: 'Wings', currency: 'real_money', usdPrice: '$2.99' },
];

export const SHOE_CATALOG: Array<SkinCatalogItem<ShoeStyle>> = [
  { category: 'shoes', id: 'sneakers', label: 'Sneakers', currency: 'free' },
  { category: 'shoes', id: 'loafers', label: 'Loafers', currency: 'free' },
  { category: 'shoes', id: 'boots', label: 'Boots', currency: 'free' },
  { category: 'shoes', id: 'flippers', label: 'Flippers', currency: 'free' },
  { category: 'shoes', id: 'rocket_boots', label: 'Rockets', currency: 'real_money', usdPrice: '$1.99' },
];

export const VICTORY_DANCE_CATALOG: Array<SkinCatalogItem<VictoryDanceType>> = [
  { category: 'victoryDance', id: 'spin_jump', label: 'Spin Jump', currency: 'free' },
  { category: 'victoryDance', id: 'disco', label: 'Disco', currency: 'free' },
  { category: 'victoryDance', id: 'royal_bow', label: 'Royal Bow', currency: 'coins', coinPrice: 500 },
  { category: 'victoryDance', id: 'flip', label: 'Backflip', currency: 'real_money', usdPrice: '$1.49' },
];

export interface AvatarSkinPreset {
  id: string;
  label: string;
  accentColor: string;
  patch: Partial<AvatarConfig>;
}

export const AVATAR_SKIN_PRESETS: AvatarSkinPreset[] = [
  {
    id: 'classic',
    label: 'Classic',
    accentColor: '#38BDF8',
    patch: {
      outfit: 'mecha',
      outfitColor: '#38BDF8',
      hat: 'helmet',
      glasses: 'none',
      accessory: 'none',
      shoes: 'sneakers',
      hairstyle: 'spiky',
      hairColor: '#2B1B17',
    },
  },
  {
    id: 'astro',
    label: 'Astro',
    accentColor: '#F97316',
    patch: {
      outfit: 'astronaut',
      outfitColor: '#F8FAFC',
      hat: 'astro_helmet',
      glasses: 'none',
      accessory: 'none',
      shoes: 'boots',
      hairstyle: 'bob',
      hairColor: '#5C3A21',
    },
  },
  {
    id: 'dino',
    label: 'Dino',
    accentColor: '#84CC16',
    patch: {
      outfit: 'dino',
      outfitColor: '#84CC16',
      hat: 'dino_hood',
      glasses: 'none',
      accessory: 'none',
      shoes: 'sneakers',
      hairstyle: 'spiky',
      hairColor: '#2B1B17',
    },
  },
  {
    id: 'shadow',
    label: 'Shadow',
    accentColor: '#DC2626',
    patch: {
      outfit: 'shadow',
      outfitColor: '#1E293B',
      hat: 'ninja_hood',
      glasses: 'none',
      accessory: 'katana',
      shoes: 'sneakers',
      hairstyle: 'spiky',
      hairColor: '#1C1917',
    },
  },
  {
    id: 'cyber',
    label: 'Cyber',
    accentColor: '#EC4899',
    patch: {
      outfit: 'cyber',
      outfitColor: '#EC4899',
      hat: 'cyber_helmet',
      glasses: 'none',
      accessory: 'none',
      shoes: 'sneakers',
      hairstyle: 'mohawk',
      hairColor: '#EC4899',
    },
  },
  {
    id: 'explorer',
    label: 'Explorer',
    accentColor: '#C2B280',
    patch: {
      outfit: 'explorer',
      outfitColor: '#C2B280',
      hat: 'safari_hat',
      glasses: 'none',
      accessory: 'backpack',
      shoes: 'boots',
      hairstyle: 'bob',
      hairColor: '#5C3A21',
    },
  },
  {
    id: 'tiger',
    label: 'Tiger',
    accentColor: '#F97316',
    patch: {
      outfit: 'tiger',
      outfitColor: '#F97316',
      hat: 'tiger_hood',
      glasses: 'none',
      accessory: 'none',
      shoes: 'sneakers',
      hairstyle: 'curly',
      hairColor: '#5C3A21',
    },
  },
  {
    id: 'knight',
    label: 'Knight',
    accentColor: '#94A3B8',
    patch: {
      outfit: 'knight',
      outfitColor: '#94A3B8',
      hat: 'knight_helm',
      glasses: 'none',
      accessory: 'none',
      shoes: 'boots',
      hairstyle: 'spiky',
      hairColor: '#2B1B17',
    },
  },
  {
    id: 'diver',
    label: 'Diver',
    accentColor: '#0D9488',
    patch: {
      outfit: 'diver',
      outfitColor: '#0D9488',
      hat: 'diver_mask',
      glasses: 'none',
      accessory: 'scuba_tank',
      shoes: 'flippers',
      hairstyle: 'bob',
      hairColor: '#1C1917',
    },
  },
  {
    id: 'steampunk',
    label: 'Steampunk',
    accentColor: '#78350F',
    patch: {
      outfit: 'steampunk',
      outfitColor: '#78350F',
      hat: 'aviator_hat',
      glasses: 'none',
      accessory: 'none',
      shoes: 'boots',
      hairstyle: 'spiky',
      hairColor: '#5C3A21',
    },
  },
];

export function applySkinPreset(current: AvatarConfig, presetId: string): AvatarConfig {
  const preset = AVATAR_SKIN_PRESETS.find((p) => p.id === presetId);
  if (!preset) return current;
  return {
    ...current,
    ...preset.patch,
  };
}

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
