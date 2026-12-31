import { describe, expect, it } from 'vitest';
import {
  applyRestyleCheckout,
  calculateRestyleCost,
} from '../utils/restylePricing';
import {
  createInitialFighter,
  STARTER_APPEARANCE,
  switchFighterLineage,
} from '../utils/progressionMath';
import { validateCombatLoadout } from '../utils/combatEngine';
import { LINEAGES } from '../utils/progressionMath';

const BASE_MS = Date.UTC(2026, 11, 2, 12, 0, 0);

describe('v2 Restyle Pricing, Lineage Switch & Deck Lockouts', () => {
  it('charges 0 Zeni for free lineage hair, owned armor, and name changes', () => {
    const f = createInitialFighter({
      uid: 'u1',
      name: 'Kael',
      lineage: 'primal',
      appearance: STARTER_APPEARANCE.primal,
      weeklyTarget: 4,
      nowMs: BASE_MS,
    });
    const nextHair = LINEAGES.primal.hairStyleIds[2];
    const cost = calculateRestyleCost({
      fighter: f,
      nextName: 'Kael Prime',
      nextAppearance: {
        ...f.appearance,
        hairStyle: nextHair,
      },
    });
    expect(cost.totalZeni).toBe(0);
    expect(cost.sessionFeeZeni).toBe(0);
    expect(cost.scarUnlockZeni).toBe(0);
    expect(cost.auraUnlockZeni).toBe(0);
  });

  it('charges 250 Zeni per new scar, 400 Zeni per new aura, and 300 Zeni flat general-trait fee', () => {
    const f = {
      ...createInitialFighter({
        uid: 'u1',
        name: 'Kael',
        lineage: 'primal',
        appearance: STARTER_APPEARANCE.primal,
        weeklyTarget: 4,
        nowMs: BASE_MS,
      }),
      zeni: 1000,
    };

    const nextApp = {
      ...f.appearance,
      scarStyle: 'brow_slash', // +250
      auraPresetId: 'aura_crimson', // +400
      auraColor: '#ef4444',
      skinColor: '#7a4928', // +300 flat fee
      eyeColor: '#dc2626', // covered by flat 300 fee
    };

    const res = applyRestyleCheckout(f, { nextName: 'Kael', nextAppearance: nextApp }, BASE_MS);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.cost.totalZeni).toBe(950);
    expect(res.updatedFighter.zeni).toBe(50);
    expect(res.updatedFighter.unlockedScars).toContain('brow_slash');
    expect(res.updatedFighter.unlockedAuras).toContain('aura_crimson');

    // Insufficient Zeni rejected cleanly
    const fail = applyRestyleCheckout(
      { ...f, zeni: 200 },
      { nextName: 'Kael', nextAppearance: nextApp },
      BASE_MS
    );
    expect(fail.ok).toBe(false);
  });

  it('switches lineage for 3,000 Zeni preserving levels/peaks/equipment/bosses and swapping starter move', () => {
    const f = {
      ...createInitialFighter({
        uid: 'u1',
        name: 'Kael',
        lineage: 'primal',
        appearance: STARTER_APPEARANCE.primal,
        weeklyTarget: 4,
        nowMs: BASE_MS,
      }),
      level: 30,
      peakLevel: 32,
      zeni: 3200,
      unlockedEquipment: ['eq_weighted_bracers'],
      defeatedBossIds: ['boss_radok'],
    };

    const poor = switchFighterLineage({ ...f, zeni: 2999 }, 'frost', BASE_MS);
    expect(poor.ok).toBe(false);

    const ok = switchFighterLineage(f, 'frost', BASE_MS);
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    expect(ok.updatedFighter.lineage).toBe('frost');
    expect(ok.updatedFighter.zeni).toBe(200);
    expect(ok.updatedFighter.level).toBe(30);
    expect(ok.updatedFighter.peakLevel).toBe(32);
    expect(ok.updatedFighter.unlockedEquipment).toEqual(['eq_weighted_bracers']);
    expect(ok.updatedFighter.defeatedBossIds).toEqual(['boss_radok']);
    expect(ok.updatedFighter.equippedMoves).toContain(LINEAGES.frost.starterTechniqueId);
    expect(ok.updatedFighter.unlockedMoves).not.toContain(LINEAGES.primal.starterTechniqueId);
  });

  it('detects Rusty LOCKED gear and techniques and clears lockout once swapped out in Deck', () => {
    const lockedCheck = validateCombatLoadout({
      attributes: { str: 8, spd: 8, end: 8, ki: 8 },
      activeEquipmentId: 'eq_worldbreaker_fists',
      equippedMoveIds: ['tech_meteor_breaker'],
    });
    expect(lockedCheck.valid).toBe(false);
    expect(lockedCheck.lockedEquipmentId).toBe('eq_worldbreaker_fists');
    expect(lockedCheck.lockedTechniqueIds).toEqual(['tech_meteor_breaker']);

    const cleared = validateCombatLoadout({
      attributes: { str: 8, spd: 8, end: 8, ki: 8 },
      activeEquipmentId: null,
      equippedMoveIds: [LINEAGES.primal.starterTechniqueId],
    });
    expect(cleared.valid).toBe(true);
  });
});
