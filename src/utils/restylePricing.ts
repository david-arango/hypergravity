import { FighterAppearance, FighterProfile } from '../types/game';
import {
  AURA_UNLOCK_PRICE_ZENI,
  getCosmeticById,
  RESTYLE_SESSION_FEE_ZENI,
  SCAR_UNLOCK_PRICE_ZENI,
} from '../data/cosmeticsCatalog';

export interface RestyleCostBreakdown {
  totalZeni: number;
  scarUnlockZeni: number;
  auraUnlockZeni: number;
  sessionFeeZeni: number;
  newScarsToUnlock: string[];
  newAurasToUnlock: string[];
  hasGeneralChanges: boolean;
}

const GENERAL_TRAIT_KEYS: (keyof FighterAppearance)[] = [
  'bodyFrame',
  'skinColor',
  'hairColor',
  'eyeStyle',
  'eyeColor',
  'tailEnabled',
  'scouterColor',
];

/**
 * Computes itemized Restyle checkout pricing in edit mode.
 * - Swapping lineage hairs (4 free), owned armor, owned scars, owned auras, or fighter name: 0 Zeni.
 * - Unlocking a new scar: 250 Zeni.
 * - Unlocking a new base aura preset: 400 Zeni.
 * - Changing any general trait (skin, hair color, eyes, bodyFrame, tail, scouter): flat 300 Zeni session fee.
 */
export function calculateRestyleCost(params: {
  fighter: FighterProfile;
  nextAppearance: FighterAppearance;
  nextName: string;
}): RestyleCostBreakdown {
  const { fighter, nextAppearance } = params;
  const current = fighter.appearance;

  const newScarsToUnlock: string[] = [];
  if (
    nextAppearance.scarStyle !== 'none' &&
    !fighter.unlockedScars.includes(nextAppearance.scarStyle)
  ) {
    newScarsToUnlock.push(nextAppearance.scarStyle);
  }

  const newAurasToUnlock: string[] = [];
  if (
    nextAppearance.auraPresetId &&
    !fighter.unlockedAuras.includes(nextAppearance.auraPresetId)
  ) {
    newAurasToUnlock.push(nextAppearance.auraPresetId);
  }

  const hasGeneralChanges = GENERAL_TRAIT_KEYS.some(
    (key) => nextAppearance[key] !== current[key]
  );

  const scarUnlockZeni = newScarsToUnlock.length * SCAR_UNLOCK_PRICE_ZENI;
  const auraUnlockZeni = newAurasToUnlock.reduce((sum, auraId) => {
    const item = getCosmeticById(auraId);
    return sum + (item?.priceZeni ?? AURA_UNLOCK_PRICE_ZENI);
  }, 0);
  const sessionFeeZeni = hasGeneralChanges ? RESTYLE_SESSION_FEE_ZENI : 0;

  return {
    totalZeni: scarUnlockZeni + auraUnlockZeni + sessionFeeZeni,
    scarUnlockZeni,
    auraUnlockZeni,
    sessionFeeZeni,
    newScarsToUnlock,
    newAurasToUnlock,
    hasGeneralChanges,
  };
}

export function applyRestyleCheckout(
  fighter: FighterProfile,
  params: {
    nextName: string;
    nextAppearance: FighterAppearance;
  },
  nowMs: number = Date.now()
):
  | { ok: true; updatedFighter: FighterProfile; cost: RestyleCostBreakdown }
  | { ok: false; error: string; cost: RestyleCostBreakdown } {
  const cost = calculateRestyleCost({
    fighter,
    nextAppearance: params.nextAppearance,
    nextName: params.nextName,
  });

  if (fighter.zeni < cost.totalZeni) {
    return {
      ok: false,
      cost,
      error: `Need ${cost.totalZeni.toLocaleString()} Zeni to apply these restyle changes (you have ${fighter.zeni.toLocaleString()} Zeni).`,
    };
  }

  const cleanedName = params.nextName.trim().slice(0, 40) || fighter.name;
  const unlockedScars = Array.from(
    new Set([...fighter.unlockedScars, ...cost.newScarsToUnlock])
  );
  const unlockedAuras = Array.from(
    new Set([...fighter.unlockedAuras, ...cost.newAurasToUnlock])
  );

  return {
    ok: true,
    cost,
    updatedFighter: {
      ...fighter,
      name: cleanedName,
      zeni: fighter.zeni - cost.totalZeni,
      appearance: { ...params.nextAppearance },
      unlockedScars,
      unlockedAuras,
      updatedAt: new Date(nowMs).toISOString(),
    },
  };
}
