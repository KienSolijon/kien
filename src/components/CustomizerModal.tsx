import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  CreditCard,
  Loader2,
  Lock,
  Palette,
  ShoppingBag,
  Shuffle,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {
  ACCESSORY_CATALOG,
  AVATAR_SKIN_PRESETS,
  GLASSES_CATALOG,
  HAT_CATALOG,
  OUTFIT_CATALOG,
  SHOE_CATALOG,
  VICTORY_DANCE_CATALOG,
  countPurchasedSkins,
  getLockedItemsInAvatar,
  getOwnedCatalogItems,
  getShopCatalogItems,
  isSkinUnlocked,
  type SkinCatalogItem,
  type SkinCategory,
} from '../game/shopCatalog';
import {
  AVATAR_PALETTE_SWATCHES,
  DEFAULT_AVATAR,
  type AvatarConfig,
  type EmoteType,
  type Hairstyle,
} from '../game/types';
import { AvatarPreviewCanvas } from '../three/AvatarPreviewCanvas';
import type { CharacterAnimMode } from '../three/characterBuilder';

interface CustomizerModalProps {
  avatar: AvatarConfig;
  playerName: string;
  coins: number;
  unlockedSkins: string[];
  initialTab?: 'shop' | 'studio';
  onPurchaseCoinSkin: (category: SkinCategory, id: string) => { ok: boolean; error?: string };
  onSave: (avatar: AvatarConfig, playerName: string) => void;
  onClose: () => void;
}

const HAIRSTYLES: Array<{ id: Hairstyle; label: string }> = [
  { id: 'spiky', label: 'Spiky' },
  { id: 'bob', label: 'Bob' },
  { id: 'mohawk', label: 'Mohawk' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'curly', label: 'Curly' },
  { id: 'crown_cut', label: 'Flat Top' },
];

const EMOTES: Array<{ id: EmoteType; label: string }> = [
  { id: 'wave', label: 'Wave' },
  { id: 'cheer', label: 'Cheer' },
  { id: 'laugh', label: 'Laugh' },
  { id: 'flex', label: 'Flex' },
];

export function CustomizerModal({
  avatar,
  playerName,
  coins,
  unlockedSkins,
  initialTab = 'studio',
  onPurchaseCoinSkin,
  onSave,
  onClose,
}: CustomizerModalProps) {
  const [activeTab, setActiveTab] = useState<'shop' | 'studio'>(initialTab);
  const [draft, setDraft] = useState<AvatarConfig>({ ...DEFAULT_AVATAR, ...avatar });
  const [nameDraft, setNameDraft] = useState(playerName);
  const [previewAnim, setPreviewAnim] = useState<CharacterAnimMode>('idle');
  const [shopNotice, setShopNotice] = useState<string | null>(null);
  const [realMoneyPrompt, setRealMoneyPrompt] = useState<SkinCatalogItem | null>(null);

  // Avatar loading screen state (runs when entering or switching to Avatar tab)
  const [previewReady, setPreviewReady] = useState(false);
  const [avatarLoadDone, setAvatarLoadDone] = useState(initialTab !== 'studio');
  const [avatarLoadSession, setAvatarLoadSession] = useState(initialTab === 'studio' ? 1 : 0);

  useEffect(() => {
    if (activeTab !== 'studio') {
      setAvatarLoadDone(true);
      return;
    }
    setAvatarLoadDone(false);
    const minTimer = window.setTimeout(() => {
      setAvatarLoadDone(true);
    }, 850);
    return () => window.clearTimeout(minTimer);
  }, [activeTab, avatarLoadSession]);

  // Safety fallback in case software WebGL takes extra time on first frame
  useEffect(() => {
    if (previewReady) return;
    const fallback = window.setTimeout(() => setPreviewReady(true), 1600);
    return () => window.clearTimeout(fallback);
  }, [previewReady]);

  const showAvatarLoader = activeTab === 'studio' && (!avatarLoadDone || !previewReady);

  const lockedSelected = getLockedItemsInAvatar(draft, unlockedSkins);
  const purchasedCount = countPurchasedSkins(unlockedSkins);

  const ownedOutfits = getOwnedCatalogItems(OUTFIT_CATALOG, unlockedSkins);
  const ownedHats = getOwnedCatalogItems(HAT_CATALOG, unlockedSkins);
  const ownedGlasses = getOwnedCatalogItems(GLASSES_CATALOG, unlockedSkins);
  const ownedAccessories = getOwnedCatalogItems(ACCESSORY_CATALOG, unlockedSkins);
  const ownedShoes = getOwnedCatalogItems(SHOE_CATALOG, unlockedSkins);
  const ownedDances = getOwnedCatalogItems(VICTORY_DANCE_CATALOG, unlockedSkins);

  const shopOutfits = getShopCatalogItems(OUTFIT_CATALOG, unlockedSkins);
  const shopHats = getShopCatalogItems(HAT_CATALOG, unlockedSkins);
  const shopGlasses = getShopCatalogItems(GLASSES_CATALOG, unlockedSkins);
  const shopAccessories = getShopCatalogItems(ACCESSORY_CATALOG, unlockedSkins);
  const shopShoes = getShopCatalogItems(SHOE_CATALOG, unlockedSkins);
  const shopDances = getShopCatalogItems(VICTORY_DANCE_CATALOG, unlockedSkins);
  const shopRemainingCount =
    shopOutfits.length +
    shopHats.length +
    shopGlasses.length +
    shopAccessories.length +
    shopShoes.length +
    shopDances.length;

  const resetLockedToSaved = useCallback(() => {
    setDraft((prev) => ({
      ...prev,
      outfit: isSkinUnlocked('outfit', prev.outfit, unlockedSkins) ? prev.outfit : avatar.outfit,
      hat: isSkinUnlocked('hat', prev.hat, unlockedSkins) ? prev.hat : avatar.hat,
      glasses: isSkinUnlocked('glasses', prev.glasses, unlockedSkins) ? prev.glasses : avatar.glasses,
      accessory: isSkinUnlocked('accessory', prev.accessory, unlockedSkins)
        ? prev.accessory
        : avatar.accessory,
      shoes: isSkinUnlocked('shoes', prev.shoes, unlockedSkins) ? prev.shoes : avatar.shoes,
      victoryDance: isSkinUnlocked('victoryDance', prev.victoryDance, unlockedSkins)
        ? prev.victoryDance
        : avatar.victoryDance,
    }));
    setShopNotice(null);
  }, [avatar, unlockedSkins]);

  const switchTab = (next: 'shop' | 'studio') => {
    if (next === activeTab) return;
    if (next === 'studio') {
      resetLockedToSaved();
      setAvatarLoadSession((s) => s + 1);
    } else {
      setShopNotice(null);
    }
    setActiveTab(next);
  };

  const randomizeOwned = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    setShopNotice(null);
    setDraft({
      hairstyle: pick(HAIRSTYLES).id,
      hairColor: pick(AVATAR_PALETTE_SWATCHES.hairColors),
      skinTone: pick(AVATAR_PALETTE_SWATCHES.skinTones),
      outfit: pick(ownedOutfits).id,
      outfitColor: pick(AVATAR_PALETTE_SWATCHES.outfitColors),
      hat: pick(ownedHats).id,
      glasses: pick(ownedGlasses).id,
      accessory: pick(ownedAccessories).id,
      shoes: pick(ownedShoes).id,
      emote: pick(EMOTES).id,
      victoryDance: pick(ownedDances).id,
    });
  };

  const handleBuyCoinItem = (item: SkinCatalogItem) => {
    const res = onPurchaseCoinSkin(item.category, item.id);
    if (res.ok) {
      setDraft((prev) => ({ ...prev, [item.category]: item.id }));
      setShopNotice(`Unlocked ${item.label}! Equipped & moved to your Avatar wardrobe.`);
    } else if (res.error) {
      setShopNotice(res.error);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Avatar Wardrobe and Skin Shop"
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {activeTab === 'shop' ? 'Skin Shop' : 'Avatar Wardrobe'}
            </h2>
            <p className="text-xs text-slate-500">
              {activeTab === 'shop'
                ? 'Unlock coin skins with Tile 100 rewards or browse premium skins'
                : 'Customize your look using your starter & purchased skins'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                data-testid="tab-shop-btn"
                onClick={() => switchTab('shop')}
                className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'shop' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-600'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Skin Shop
              </button>
              <button
                type="button"
                data-testid="tab-avatar-btn"
                onClick={() => switchTab('studio')}
                className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'studio' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                Avatar
              </button>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 text-xs font-extrabold font-mono-num flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              {coins.toLocaleString()} Coins
            </div>
            <button
              type="button"
              onClick={randomizeOwned}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Randomize
            </button>
            <button
              type="button"
              aria-label="Close customizer"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          </div>
        </div>

        {/* Content Body (relative so Avatar Loading Screen overlays smoothly) */}
        <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
          {showAvatarLoader && (
            <div
              data-testid="avatar-loading-screen"
              role="status"
              aria-live="polite"
              className="absolute inset-0 z-20 bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center gap-4"
            >
              <div className="relative w-16 h-16 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-sky-500/25 border-t-amber-400 animate-spin" />
                <Sparkles className="w-6 h-6 text-amber-300" />
              </div>
              <div className="space-y-1">
                <div className="text-lg font-extrabold tracking-tight">
                  Loading Avatar Wardrobe...
                </div>
                <p className="text-xs text-slate-300">
                  Preparing your 3D character and purchased skins
                </p>
              </div>
              <div className="w-48 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full w-2/3 bg-gradient-to-r from-sky-400 via-amber-400 to-emerald-400 rounded-full animate-pulse" />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-5 overflow-y-auto">
            {/* Left: 3D Live Preview & Unlock Bar */}
            <div className="md:col-span-5 flex flex-col gap-3">
              <AvatarPreviewCanvas
                avatar={draft}
                previewAnim={previewAnim}
                onReady={() => setPreviewReady(true)}
              />
              <div className="grid grid-cols-5 gap-1.5">
                {(
                  [
                    { id: 'idle', label: 'Idle' },
                    { id: 'walk', label: 'Walk' },
                    { id: 'climb', label: 'Climb' },
                    { id: 'emote', label: 'Emote' },
                    { id: 'victory', label: 'Dance' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPreviewAnim(m.id)}
                    className={`py-1.5 px-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      previewAnim === m.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {lockedSelected.length > 0 && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                    <span className="flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" />
                      Previewing Shop Skins ({lockedSelected.length})
                    </span>
                    <button
                      type="button"
                      onClick={resetLockedToSaved}
                      className="text-[11px] underline text-amber-800 hover:text-amber-950 cursor-pointer"
                    >
                      Reset Preview
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {lockedSelected.map((item) => (
                      <div
                        key={`${item.category}:${item.id}`}
                        className="flex items-center justify-between gap-2 bg-white rounded-lg px-2.5 py-1.5 border border-amber-200 text-xs"
                      >
                        <span className="font-bold text-slate-900">{item.label}</span>
                        {item.currency === 'coins' ? (
                          <button
                            type="button"
                            onClick={() => handleBuyCoinItem(item)}
                            className={`px-2.5 py-1 rounded-md font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                              coins >= (item.coinPrice ?? 0)
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            <Coins className="w-3 h-3" />
                            Buy {item.coinPrice}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setRealMoneyPrompt(item)}
                            className="px-2.5 py-1 rounded-md bg-violet-600 hover:bg-violet-500 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <CreditCard className="w-3 h-3" />
                            {item.usdPrice}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {shopNotice && (
                <div className="rounded-lg bg-slate-900 text-amber-300 px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2">
                  <span>{shopNotice}</span>
                  {activeTab === 'shop' && (
                    <button
                      type="button"
                      onClick={() => switchTab('studio')}
                      className="shrink-0 underline text-white hover:text-amber-200 cursor-pointer"
                    >
                      View Avatar
                    </button>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="customizer-name" className="block text-xs font-semibold text-slate-600 mb-1">
                  Display Name
                </label>
                <input
                  id="customizer-name"
                  type="text"
                  maxLength={24}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-900"
                />
              </div>
            </div>

            {/* Right: Avatar Owned Skins OR Skin Shop Unpurchased Skins */}
            <div className="md:col-span-7 space-y-3">
              {activeTab === 'studio' ? (
                <>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-950 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                      Showing only your owned &amp; purchased skins ({purchasedCount} purchased)
                    </span>
                    <button
                      type="button"
                      onClick={() => switchTab('shop')}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] shrink-0 cursor-pointer"
                    >
                      Get More in Shop
                    </button>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-600 mb-1.5">
                      Character Skins (1-Click Full Look)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                      {AVATAR_SKIN_PRESETS.map((preset) => {
                        const isActive =
                          draft.outfit === preset.patch.outfit && draft.hat === preset.patch.hat;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            data-testid={`skin-preset-${preset.id}`}
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                ...preset.patch,
                              }))
                            }
                            className={`px-2 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                                : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                              style={{ backgroundColor: preset.accentColor }}
                            />
                            <span className="whitespace-nowrap">{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1.5">Skin Tone</div>
                      <div className="flex flex-wrap gap-1.5">
                        {AVATAR_PALETTE_SWATCHES.skinTones.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-label={`Skin tone ${c}`}
                            onClick={() => setDraft({ ...draft, skinTone: c })}
                            style={{ backgroundColor: c }}
                            className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                              draft.skinTone === c ? 'border-slate-950 scale-110' : 'border-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1.5">Hair Color</div>
                      <div className="flex flex-wrap gap-1.5">
                        {AVATAR_PALETTE_SWATCHES.hairColors.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-label={`Hair color ${c}`}
                            onClick={() => setDraft({ ...draft, hairColor: c })}
                            style={{ backgroundColor: c }}
                            className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                              draft.hairColor === c ? 'border-slate-950 scale-110' : 'border-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-600 mb-1.5">Outfit Color</div>
                      <div className="flex flex-wrap gap-1.5">
                        {AVATAR_PALETTE_SWATCHES.outfitColors.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-label={`Outfit color ${c}`}
                            onClick={() => setDraft({ ...draft, outfitColor: c })}
                            style={{ backgroundColor: c }}
                            className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                              draft.outfitColor === c ? 'border-slate-950 scale-110' : 'border-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <FreeOptionRow
                    label="Hairstyle"
                    options={HAIRSTYLES}
                    value={draft.hairstyle}
                    onChange={(hairstyle) => setDraft({ ...draft, hairstyle })}
                  />

                  <ShopOptionRow
                    label="My Outfits"
                    items={ownedOutfits}
                    value={draft.outfit}
                    unlockedSkins={unlockedSkins}
                    onSelect={(outfit) => setDraft({ ...draft, outfit })}
                  />

                  <ShopOptionRow
                    label="My Hats & Crowns"
                    items={ownedHats}
                    value={draft.hat}
                    unlockedSkins={unlockedSkins}
                    onSelect={(hat) => setDraft({ ...draft, hat })}
                  />

                  <ShopOptionRow
                    label="My Glasses & Visors"
                    items={ownedGlasses}
                    value={draft.glasses}
                    unlockedSkins={unlockedSkins}
                    onSelect={(glasses) => setDraft({ ...draft, glasses })}
                  />

                  <ShopOptionRow
                    label="My Accessories & Wings"
                    items={ownedAccessories}
                    value={draft.accessory}
                    unlockedSkins={unlockedSkins}
                    onSelect={(accessory) => setDraft({ ...draft, accessory })}
                  />

                  <ShopOptionRow
                    label="My Shoes & Rockets"
                    items={ownedShoes}
                    value={draft.shoes}
                    unlockedSkins={unlockedSkins}
                    onSelect={(shoes) => setDraft({ ...draft, shoes })}
                  />

                  <FreeOptionRow
                    label="Signature Emote"
                    options={EMOTES}
                    value={draft.emote}
                    onChange={(emote) => {
                      setDraft({ ...draft, emote });
                      setPreviewAnim('emote');
                    }}
                  />

                  <ShopOptionRow
                    label="My Victory Dances"
                    items={ownedDances}
                    value={draft.victoryDance}
                    unlockedSkins={unlockedSkins}
                    onSelect={(victoryDance) => {
                      setDraft({ ...draft, victoryDance });
                      setPreviewAnim('victory');
                    }}
                  />
                </>
              ) : (
                <>
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950 flex items-center justify-between gap-2">
                    <span>
                      Click any unpurchased skin below to preview it in 3D, then buy to add it to your Avatar!
                    </span>
                    <span className="font-mono-num font-extrabold shrink-0">
                      {coins.toLocaleString()}c
                    </span>
                  </div>

                  {shopRemainingCount === 0 ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-3">
                      <div className="text-base font-extrabold text-emerald-950">
                        All Shop Skins Purchased!
                      </div>
                      <p className="text-xs text-emerald-800">
                        Every outfit, hat, visor, accessory, and dance is unlocked in your Avatar wardrobe.
                      </p>
                      <button
                        type="button"
                        onClick={() => switchTab('studio')}
                        className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                      >
                        Go to Avatar
                      </button>
                    </div>
                  ) : (
                    <>
                      {shopOutfits.length > 0 && (
                        <ShopOptionRow
                          label="Outfit Skins"
                          items={shopOutfits}
                          value={draft.outfit}
                          unlockedSkins={unlockedSkins}
                          onSelect={(outfit) => setDraft({ ...draft, outfit })}
                        />
                      )}

                      {shopHats.length > 0 && (
                        <ShopOptionRow
                          label="Hats & Crowns"
                          items={shopHats}
                          value={draft.hat}
                          unlockedSkins={unlockedSkins}
                          onSelect={(hat) => setDraft({ ...draft, hat })}
                        />
                      )}

                      {shopGlasses.length > 0 && (
                        <ShopOptionRow
                          label="Glasses & Visors"
                          items={shopGlasses}
                          value={draft.glasses}
                          unlockedSkins={unlockedSkins}
                          onSelect={(glasses) => setDraft({ ...draft, glasses })}
                        />
                      )}

                      {shopAccessories.length > 0 && (
                        <ShopOptionRow
                          label="Accessories & Wings"
                          items={shopAccessories}
                          value={draft.accessory}
                          unlockedSkins={unlockedSkins}
                          onSelect={(accessory) => setDraft({ ...draft, accessory })}
                        />
                      )}

                      {shopShoes.length > 0 && (
                        <ShopOptionRow
                          label="Shoes & Rockets"
                          items={shopShoes}
                          value={draft.shoes}
                          unlockedSkins={unlockedSkins}
                          onSelect={(shoes) => setDraft({ ...draft, shoes })}
                        />
                      )}

                      {shopDances.length > 0 && (
                        <ShopOptionRow
                          label="Victory Dances"
                          items={shopDances}
                          value={draft.victoryDance}
                          unlockedSkins={unlockedSkins}
                          onSelect={(victoryDance) => {
                            setDraft({ ...draft, victoryDance });
                            setPreviewAnim('victory');
                          }}
                        />
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <div className="text-xs text-slate-500">
            {lockedSelected.length > 0
              ? 'Buy or reset previewed Shop skins before saving your character.'
              : 'All selected cosmetics are unlocked!'}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={lockedSelected.length > 0 || showAvatarLoader}
              onClick={() => onSave(draft, nameDraft.trim() || 'Player')}
              className={`px-5 py-2 rounded-xl font-bold text-sm flex items-center gap-1.5 ${
                lockedSelected.length > 0 || showAvatarLoader
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
              }`}
            >
              {showAvatarLoader ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Save Character
            </button>
          </div>
        </div>
      </div>

      {/* Real-Money Store Checkout Notice */}
      {realMoneyPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Premium Skin Store"
          className="fixed inset-0 z-60 bg-slate-950/80 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-violet-700 font-extrabold text-base">
                <Sparkles className="w-5 h-5" />
                Premium Skin Store
              </div>
              <button
                type="button"
                aria-label="Close store checkout"
                onClick={() => setRealMoneyPrompt(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl bg-violet-50 border border-violet-200 p-3.5 space-y-1">
              <div className="text-sm font-extrabold text-slate-900">
                {realMoneyPrompt.label} ({realMoneyPrompt.usdPrice} USD)
              </div>
              <p className="text-xs text-slate-700">
                Real-money purchases require connecting a live payment processor (such as Stripe
                Checkout or app store billing) on the server. No card is charged in this preview.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRealMoneyPrompt(null)}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer"
            >
              Back to Shop
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function FreeOptionRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ id: T; label: string }>;
  value: T;
  onChange: (val: T) => void;
}) {
  return (
    <div>
      <div className="text-xs font-semibold text-slate-600 mb-1.5">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              value === opt.id
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ShopOptionRow<T extends string>({
  label,
  items,
  value,
  unlockedSkins,
  onSelect,
}: {
  label: string;
  items: Array<SkinCatalogItem<T>>;
  value: T;
  unlockedSkins: string[];
  onSelect: (val: T) => void;
}) {
  return (
    <div>
      <div className="text-xs font-semibold text-slate-600 mb-1.5">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => {
          const unlocked = isSkinUnlocked(item.category, item.id, unlockedSkins);
          const purchased = unlocked && item.currency !== 'free';
          const selected = value === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                selected
                  ? 'bg-slate-900 text-white'
                  : purchased
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
                  : unlocked
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : item.currency === 'real_money'
                  ? 'bg-violet-50 text-violet-900 border border-violet-200 hover:bg-violet-100'
                  : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              <span>{item.label}</span>
              {purchased && !selected && (
                <span className="text-[10px] font-bold text-emerald-700">Owned</span>
              )}
              {!unlocked && item.currency === 'coins' && (
                <span className="font-mono-num text-[10px] font-extrabold text-amber-600">
                  {item.coinPrice}c
                </span>
              )}
              {!unlocked && item.currency === 'real_money' && (
                <span className="font-mono-num text-[10px] font-extrabold text-violet-600">
                  {item.usdPrice}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
