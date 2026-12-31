import { getDiscountedPrice, SALVAGE_RATE } from '../data/equipmentCatalog';
import { getCosmeticById, parseScarShopId } from '../data/cosmeticsCatalog';
import { FighterProfile } from '../types/game';
import { LINEAGES } from './progressionMath';

export interface ShopPurchaseSuccess {
  ok: true;
  updatedFighter: FighterProfile;
  pricePaid: number;
  salvageZeni: number;
  isDuplicate: boolean;
  message: string;
}

export interface ShopPurchaseFailure {
  ok: false;
  error: string;
}

export type ShopPurchaseResult = ShopPurchaseSuccess | ShopPurchaseFailure;

/**
 * Applies a purchase against the fighter's weekly rotating 6-slot Capsule Shop.
 * Hard invariant: Recovery Beans are never purchasable in the Capsule Shop.
 */
export function purchaseCapsuleShopOffer(
  fighter: FighterProfile,
  slotId: string
): ShopPurchaseResult {
  const shop = fighter.capsuleShop;
  if (!shop) {
    return { ok: false, error: 'Weekly Capsule Shop stock is still initializing.' };
  }

  const offer = shop.offers.find((o) => o.slotId === slotId);
  if (!offer) {
    return { ok: false, error: 'Shop offer not found.' };
  }
  if (offer.purchased) {
    return { ok: false, error: 'This weekly offer has already been purchased.' };
  }
  if (offer.kind === 'bean') {
    return { ok: false, error: 'Recovery Beans are never sold in the Capsule Shop.' };
  }

  const pricePaid = getDiscountedPrice(offer.basePriceZeni, fighter.lineage === 'frost');
  if (fighter.zeni < pricePaid) {
    return {
      ok: false,
      error: `Need ${(pricePaid - fighter.zeni).toLocaleString()} more Zeni.`,
    };
  }

  let nextZeni = fighter.zeni - pricePaid;
  let salvageZeni = 0;
  let isDuplicate = false;
  const nextEquipment = [...fighter.unlockedEquipment];
  const nextCosmetics = [...fighter.unlockedCosmetics];
  const nextScars = [...fighter.unlockedScars];
  const nextAuras = [...fighter.unlockedAuras];
  const dupSalvage = Math.round(offer.basePriceZeni * SALVAGE_RATE);
  let equipHint = 'Equip it in Deck.';

  if (offer.kind === 'equipment') {
    if (nextEquipment.includes(offer.itemId)) {
      isDuplicate = true;
      salvageZeni = dupSalvage;
      nextZeni += salvageZeni;
    } else {
      nextEquipment.push(offer.itemId);
    }
  } else {
    const scarId = parseScarShopId(offer.itemId);
    const cosItem = getCosmeticById(offer.itemId);
    if (scarId) {
      equipHint = 'Equip it in Restyle.';
      if (nextScars.includes(scarId)) {
        isDuplicate = true;
        salvageZeni = dupSalvage;
        nextZeni += salvageZeni;
      } else {
        nextScars.push(scarId);
      }
    } else if (cosItem?.slot === 'aura') {
      equipHint = 'Equip it in Restyle.';
      if (nextAuras.includes(offer.itemId)) {
        isDuplicate = true;
        salvageZeni = dupSalvage;
        nextZeni += salvageZeni;
      } else {
        nextAuras.push(offer.itemId);
      }
    } else {
      if (nextCosmetics.includes(offer.itemId)) {
        isDuplicate = true;
        salvageZeni = dupSalvage;
        nextZeni += salvageZeni;
      } else {
        nextCosmetics.push(offer.itemId);
      }
    }
  }

  const nextOffers = shop.offers.map((o) =>
    o.slotId === slotId ? { ...o, purchased: true } : o
  );

  const message = isDuplicate
    ? `Duplicate ${offer.name} auto-salvaged for +${salvageZeni.toLocaleString()} Zeni.`
    : `Purchased ${offer.name}! ${equipHint}`;

  return {
    ok: true,
    pricePaid,
    salvageZeni,
    isDuplicate,
    message,
    updatedFighter: {
      ...fighter,
      zeni: nextZeni,
      unlockedEquipment: nextEquipment,
      unlockedCosmetics: nextCosmetics,
      unlockedScars: nextScars,
      unlockedAuras: nextAuras,
      capsuleShop: {
        ...shop,
        offers: nextOffers,
      },
    },
  };
}

/**
 * Detects legacy v1 Firestore fighter documents so the clean-slate v2 rollout
 * can wipe outdated saves and route the user directly to Fighter Creation.
 */
export function isLegacyFighterProfile(profile: FighterProfile | null): boolean {
  if (!profile) return false;
  const raw = profile as unknown as Record<string, unknown>;
  if (raw.schemaVersion !== 2) return true;
  if (!profile.attributes || typeof profile.attributes !== 'object') return true;
  if (!(profile.lineage in LINEAGES)) return true;
  return false;
}
