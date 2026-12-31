import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ScouterAnalytics } from '../components/analytics/ScouterAnalytics';
import { CapsuleShop } from '../components/avatar/CapsuleShop';
import { WanderingMerchantPage } from '../components/battle/WanderingMerchantPage';
import { getDiscountedPrice, SALVAGE_RATE } from '../data/equipmentCatalog';
import {
  CAPSULE_SHOP_COSMETIC_POOL,
  COSMETIC_ARMOR_POOL,
  parseScarShopId,
  toScarShopId,
} from '../data/cosmeticsCatalog';
import {
  generateWanderingMerchant,
  generateWeeklyCapsuleShop,
  hasActionableEncounter,
} from '../utils/encounterEngine';
import {
  createInitialFighter,
  evaluateFighterDecay,
  getIsoWeekKey,
  STARTER_APPEARANCE,
} from '../utils/progressionMath';
import { isLegacyFighterProfile, purchaseCapsuleShopOffer } from '../utils/shopPurchase';
import { EncounterSlot, FighterProfile } from '../types/game';

function makeV2Fighter(overrides?: Partial<FighterProfile>): FighterProfile {
  const base = createInitialFighter({
    uid: 'user-pr6',
    name: 'Vanguard',
    lineage: 'primal',
    appearance: STARTER_APPEARANCE.primal,
    weeklyTarget: 3,
    nowMs: Date.UTC(2026, 11, 28, 12, 0, 0),
  });
  return { ...base, ...overrides };
}

describe('purchaseCapsuleShopOffer', () => {
  it('purchases an equipment offer, marks it purchased, and deducts full Zeni', () => {
    const fighter = makeV2Fighter({ zeni: 5000 });
    const eqOffer = fighter.capsuleShop!.offers.find((o) => o.kind === 'equipment')!;
    const res = purchaseCapsuleShopOffer(fighter, eqOffer.slotId);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.isDuplicate).toBe(false);
    expect(res.salvageZeni).toBe(0);
    expect(res.pricePaid).toBe(eqOffer.basePriceZeni);
    expect(res.updatedFighter.zeni).toBe(5000 - eqOffer.basePriceZeni);
    expect(res.updatedFighter.unlockedEquipment).toContain(eqOffer.itemId);
    expect(
      res.updatedFighter.capsuleShop!.offers.find((o) => o.slotId === eqOffer.slotId)?.purchased
    ).toBe(true);

    // Rejects buying the same weekly offer twice.
    const dupAttempt = purchaseCapsuleShopOffer(res.updatedFighter, eqOffer.slotId);
    expect(dupAttempt.ok).toBe(false);
  });

  it('applies Frost -15% discount and 30% duplicate salvage on owned cosmetic armor', () => {
    const fighter = makeV2Fighter({
      lineage: 'frost',
      zeni: 5000,
      capsuleShop: {
        weekKey: '2026-W53',
        offers: [
          {
            slotId: 'cap_armor_dup',
            kind: 'cosmetic',
            itemId: 'top_gravity_tank',
            name: 'Chamber Training Tank',
            rarity: 'common',
            basePriceZeni: 150,
            purchased: false,
          },
        ],
      },
    });
    const cosOffer = fighter.capsuleShop!.offers[0];
    const fighterWithOwned: FighterProfile = {
      ...fighter,
      unlockedCosmetics: [...fighter.unlockedCosmetics, cosOffer.itemId],
    };
    const expectedPrice = getDiscountedPrice(cosOffer.basePriceZeni, true);
    const expectedSalvage = Math.round(cosOffer.basePriceZeni * SALVAGE_RATE);

    const res = purchaseCapsuleShopOffer(fighterWithOwned, cosOffer.slotId);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.pricePaid).toBe(expectedPrice);
    expect(res.isDuplicate).toBe(true);
    expect(res.salvageZeni).toBe(expectedSalvage);
    expect(res.updatedFighter.zeni).toBe(5000 - expectedPrice + expectedSalvage);
  });

  it('unlocks scars and auras into unlockedScars/unlockedAuras at fixed prices', () => {
    const fighter = makeV2Fighter({
      zeni: 2000,
      capsuleShop: {
        weekKey: '2026-W53',
        offers: [
          {
            slotId: 'cap_scar_1',
            kind: 'cosmetic',
            itemId: toScarShopId('brow_slash'),
            name: 'Brow Slash',
            rarity: 'uncommon',
            basePriceZeni: 250,
            purchased: false,
          },
          {
            slotId: 'cap_aura_1',
            kind: 'cosmetic',
            itemId: 'aura_crimson',
            name: 'Kaio Crimson',
            rarity: 'rare',
            basePriceZeni: 400,
            purchased: false,
          },
        ],
      },
    });

    const scarRes = purchaseCapsuleShopOffer(fighter, 'cap_scar_1');
    expect(scarRes.ok).toBe(true);
    if (!scarRes.ok) return;
    expect(parseScarShopId(toScarShopId('brow_slash'))).toBe('brow_slash');
    expect(scarRes.updatedFighter.unlockedScars).toContain('brow_slash');
    expect(scarRes.updatedFighter.zeni).toBe(1750);

    const auraRes = purchaseCapsuleShopOffer(scarRes.updatedFighter, 'cap_aura_1');
    expect(auraRes.ok).toBe(true);
    if (!auraRes.ok) return;
    expect(auraRes.updatedFighter.unlockedAuras).toContain('aura_crimson');
    expect(auraRes.updatedFighter.zeni).toBe(1350);
  });

  it('rejects unaffordable offers and hard-blocks Recovery Beans in Capsule Shop', () => {
    const broke = makeV2Fighter({ zeni: 0 });
    const eqOffer = broke.capsuleShop!.offers[0];
    expect(purchaseCapsuleShopOffer(broke, eqOffer.slotId).ok).toBe(false);

    const injectedBean: FighterProfile = {
      ...makeV2Fighter({ zeni: 9999 }),
      capsuleShop: {
        weekKey: '2026-W53',
        offers: [
          {
            slotId: 'bad_bean_slot',
            kind: 'bean',
            itemId: 'item_recovery_bean',
            name: 'Recovery Bean',
            rarity: 'legendary',
            basePriceZeni: 1000,
            purchased: false,
          },
        ],
      },
    };
    const beanRes = purchaseCapsuleShopOffer(injectedBean, 'bad_bean_slot');
    expect(beanRes.ok).toBe(false);
    if (!beanRes.ok) expect(beanRes.error).toMatch(/never sold/i);
  });
});

describe('isLegacyFighterProfile', () => {
  it('detects legacy v1 profiles and accepts valid v2 profiles', () => {
    expect(isLegacyFighterProfile(null)).toBe(false);
    expect(isLegacyFighterProfile(makeV2Fighter())).toBe(false);

    const missingSchema = { ...makeV2Fighter() } as unknown as Record<string, unknown>;
    delete missingSchema.schemaVersion;
    expect(isLegacyFighterProfile(missingSchema as unknown as FighterProfile)).toBe(true);

    const missingAttrs = { ...makeV2Fighter() } as unknown as Record<string, unknown>;
    delete missingAttrs.attributes;
    expect(isLegacyFighterProfile(missingAttrs as unknown as FighterProfile)).toBe(true);

    const legacyTerran = { ...makeV2Fighter(), lineage: 'terran' } as unknown as FighterProfile;
    expect(isLegacyFighterProfile(legacyTerran)).toBe(true);
  });
});

describe('Monday rollover & weekly Capsule Shop invariants', () => {
  it('applies pendingWeeklyTarget, resets board, and refreshes shop without Recovery Beans', () => {
    const monday1Ms = Date.UTC(2026, 11, 21, 12, 0, 0);
    const monday2Ms = Date.UTC(2026, 11, 28, 12, 0, 0);
    const fighter = makeV2Fighter({
      currentWeekKey: getIsoWeekKey(monday1Ms),
      weeklyTarget: 3,
      pendingWeeklyTarget: 5,
      workoutsThisWeek: 3,
      lastWorkoutAtMs: monday2Ms - 6 * 3600000,
      weeklyBoard: {
        weekKey: getIsoWeekKey(monday1Ms),
        targetSlots: 3,
        unlockedSlots: 3,
      },
    });

    const evalRes = evaluateFighterDecay(fighter, monday2Ms);
    expect(evalRes.weekRolledOver).toBe(true);
    expect(evalRes.updatedFighter.weeklyTarget).toBe(5);
    expect(evalRes.updatedFighter.pendingWeeklyTarget).toBeNull();
    expect(evalRes.updatedFighter.weeklyBoard.targetSlots).toBe(5);
    expect(evalRes.updatedFighter.weeklyBoard.unlockedSlots).toBe(0);
    expect(evalRes.updatedFighter.capsuleShop?.weekKey).toBe(getIsoWeekKey(monday2Ms));
    expect(evalRes.updatedFighter.capsuleShop?.offers.length).toBe(6);
    expect(evalRes.updatedFighter.capsuleShop?.offers.some((o) => o.kind === 'bean')).toBe(false);

    // Confirm standalone generator also guarantees zero Beans and supports scars/auras pool.
    const freshShop = generateWeeklyCapsuleShop({
      weekKey: getIsoWeekKey(monday2Ms),
      uid: 'check-no-beans',
      ownedEquipmentIds: [],
      ownedCosmeticIds: [],
      defeatedBossIds: [],
      cosmeticPool: CAPSULE_SHOP_COSMETIC_POOL,
    });
    expect(freshShop.offers.filter((o) => o.kind === 'equipment').length).toBe(3);
    expect(freshShop.offers.filter((o) => o.kind === 'cosmetic').length).toBe(3);
    expect(freshShop.offers.some((o) => o.kind === 'bean')).toBe(false);
  });

  it('renders ScouterAnalytics without 72H BUFFER header text or Weekly Target edit buttons', () => {
    const nowMs = Date.UTC(2026, 11, 28, 12, 0, 0);
    const fighter = makeV2Fighter({ lastWorkoutAtMs: nowMs - 2 * 3600000 });
    const decayEval = evaluateFighterDecay(fighter, nowMs);
    const html = renderToStaticMarkup(
      React.createElement(ScouterAnalytics, {
        fighter,
        workouts: [],
        decayEval,
        nowMs,
        onConsumeBean: () => {},
      })
    );
    expect(html).not.toContain('72H BUFFER');
    expect(html).toContain('Adjust target in Settings');
    expect(html).not.toContain('>2×<');
    expect(html).not.toContain('>6×<');
  });

  it('renders cleaned CapsuleShop and dedicated WanderingMerchantPage with SVGs and previews', () => {
    const nowMs = Date.UTC(2026, 11, 28, 12, 0, 0);
    const fighter = makeV2Fighter({ zeni: 3000 });
    const shopHtml = renderToStaticMarkup(
      React.createElement(CapsuleShop, {
        fighter,
        nowMs,
        onBuyOffer: () => {},
      })
    );
    expect(shopHtml).toContain('data-visual="capsule-shop-svg"');
    expect(shopHtml).toContain('Rotates in ');
    expect(shopHtml).toContain('shop-preview-card');
    expect(shopHtml).not.toContain('Manage Loadout in Deck');
    expect(shopHtml).not.toContain('Equip in Deck');
    expect(shopHtml).not.toContain('Recovery Beans never appear here');
    expect(shopHtml).toContain('aria-label="Preview ');

    const merchSlot: EncounterSlot = {
      id: 'slot_merch_1',
      weekKey: fighter.currentWeekKey,
      slotIndex: 0,
      kind: 'merchant',
      isPrOverride: false,
      status: 'active',
      unlockedAtMs: nowMs,
      merchant: generateWanderingMerchant({
        id: 'merch_1',
        defeatedBossIds: [],
        ownedEquipmentIds: [],
        ownedCosmeticIds: [],
        cosmeticPool: COSMETIC_ARMOR_POOL,
        rng: () => 0.4,
      }),
    };
    expect(hasActionableEncounter(merchSlot)).toBe(true);
    const soldOut: EncounterSlot = {
      ...merchSlot,
      merchant: {
        ...merchSlot.merchant!,
        offers: merchSlot.merchant!.offers.map((o) => ({ ...o, purchased: true })),
      },
    };
    expect(hasActionableEncounter(soldOut)).toBe(false);

    const merchHtml = renderToStaticMarkup(
      React.createElement(WanderingMerchantPage, {
        fighter,
        slot: merchSlot,
        onBuyOffer: () => {},
        onDismiss: () => {},
        onBack: () => {},
      })
    );
    expect(merchHtml).toContain('data-visual="wandering-merchant-svg"');
    expect(merchHtml).toContain('shop-preview-card');
    expect(merchHtml).toContain('aria-label="Preview ');
  });
});
