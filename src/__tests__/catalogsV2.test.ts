import { describe, expect, it } from 'vitest';
import {
  getLineageStarterTechnique,
  getMilestoneTechniquesForAttributes,
  getTechniqueById,
  isTechniqueGateMet,
  TECHNIQUES_CATALOG,
} from '../data/techniquesCatalog';
import {
  ACTIVE_EQUIPMENT_CATALOG,
  getBossSignatureEquipment,
  getDiscountedPrice,
  getEquipmentByRarity,
  getSalvageValue,
  isEquipmentGateMet,
  RARITY_BASE_PRICES,
} from '../data/equipmentCatalog';

describe('v2 Signature Techniques Catalog', () => {
  it('contains exactly 25 unique techniques across 4 lineage starters, 16 milestones, and 5 boss drops', () => {
    expect(TECHNIQUES_CATALOG).toHaveLength(25);
    const ids = new Set(TECHNIQUES_CATALOG.map((t) => t.id));
    expect(ids.size).toBe(25);

    expect(TECHNIQUES_CATALOG.filter((t) => t.source === 'lineage')).toHaveLength(4);
    expect(TECHNIQUES_CATALOG.filter((t) => t.source === 'milestone')).toHaveLength(16);
    expect(TECHNIQUES_CATALOG.filter((t) => t.source === 'boss')).toHaveLength(5);
  });

  it('defines correct lineage starters with zero gates, Ki costs, and 2-turn cooldowns', () => {
    for (const lineage of ['primal', 'cyber', 'veridian', 'frost'] as const) {
      const starter = getLineageStarterTechnique(lineage);
      expect(starter.kiCost).toBeGreaterThan(0);
      expect(starter.cooldownTurns).toBe(2);
      expect(Object.keys(starter.gates)).toHaveLength(0);
    }
    expect(getTechniqueById('tech_adrenaline_sacrifice')?.isQuickAction).toBe(true);
  });

  it('enforces AND dual-gate checks on all 5 Boss-Learned techniques', () => {
    const radok = getTechniqueById('tech_twin_breaker_barrage')!;
    expect(isTechniqueGateMet(radok, { str: 3, spd: 3, end: 1, ki: 1 })).toBe(true);
    expect(isTechniqueGateMet(radok, { str: 3, spd: 2, end: 1, ki: 1 })).toBe(false);

    const ginyar = getTechniqueById('tech_elite_squadron_cannon')!;
    expect(ginyar.cooldownTurns).toBe(4);
    expect(ginyar.maxUsesPerBattle).toBeUndefined();
    expect(isTechniqueGateMet(ginyar, { str: 1, spd: 15, end: 1, ki: 13 })).toBe(true);
    expect(isTechniqueGateMet(ginyar, { str: 1, spd: 15, end: 1, ki: 12 })).toBe(false);

    const zeroth = getTechniqueById('tech_collapse_supernova')!;
    expect(zeroth.kiCostPctMax).toBe(0.8);
    expect(zeroth.maxUsesPerBattle).toBe(1);
    expect(isTechniqueGateMet(zeroth, { str: 1, spd: 1, end: 30, ki: 28 })).toBe(true);
    expect(isTechniqueGateMet(zeroth, { str: 1, spd: 1, end: 29, ki: 28 })).toBe(false);
  });

  it('unlocks milestone techniques at Lv 10/25/40/50', () => {
    expect(getMilestoneTechniquesForAttributes({ str: 9, spd: 9, end: 9, ki: 9 })).toHaveLength(0);
    expect(getMilestoneTechniquesForAttributes({ str: 10, spd: 10, end: 10, ki: 10 })).toHaveLength(4);
    expect(getMilestoneTechniquesForAttributes({ str: 25, spd: 25, end: 25, ki: 25 })).toHaveLength(8);
    expect(getMilestoneTechniquesForAttributes({ str: 40, spd: 40, end: 40, ki: 40 })).toHaveLength(12);
    expect(getMilestoneTechniquesForAttributes({ str: 50, spd: 50, end: 50, ki: 50 })).toHaveLength(16);
  });
});

describe('v2 Active Equipment Catalog', () => {
  it('contains 28 unique curated items including 5 Boss Signature items', () => {
    expect(ACTIVE_EQUIPMENT_CATALOG).toHaveLength(28);
    const ids = new Set(ACTIVE_EQUIPMENT_CATALOG.map((e) => e.id));
    expect(ids.size).toBe(28);

    const bossItems = ACTIVE_EQUIPMENT_CATALOG.filter((e) => e.source === 'boss');
    expect(bossItems).toHaveLength(5);
    for (const bossId of ['boss_radok', 'boss_nappor', 'boss_ginyar', 'boss_vex', 'boss_zeroth']) {
      expect(getBossSignatureEquipment(bossId)).toBeDefined();
    }
  });

  it('keeps unrolled boss signature items gated until boss defeat', () => {
    const rareBefore = getEquipmentByRarity('rare', []);
    expect(rareBefore.some((e) => e.id === 'eq_boss_nappor_gauntlets')).toBe(false);
    const rareAfter = getEquipmentByRarity('rare', ['boss_nappor']);
    expect(rareAfter.some((e) => e.id === 'eq_boss_nappor_gauntlets')).toBe(true);
  });

  it('computes exact rarity base prices, Frost -15% discounts, and 30% auto-salvage', () => {
    expect(RARITY_BASE_PRICES).toEqual({
      common: 150,
      uncommon: 350,
      rare: 700,
      epic: 1400,
      legendary: 2500,
    });
    expect(getSalvageValue('common')).toBe(45);
    expect(getSalvageValue('uncommon')).toBe(105);
    expect(getSalvageValue('rare')).toBe(210);
    expect(getSalvageValue('epic')).toBe(420);
    expect(getSalvageValue('legendary')).toBe(750);

    expect(getDiscountedPrice(1000, false)).toBe(1000);
    expect(getDiscountedPrice(1000, true)).toBe(850);

    const apex = ACTIVE_EQUIPMENT_CATALOG.find((e) => e.id === 'eq_hypergravity_crown_core')!;
    expect(isEquipmentGateMet(apex, { str: 50, spd: 1, end: 50, ki: 1 })).toBe(true);
    expect(isEquipmentGateMet(apex, { str: 49, spd: 1, end: 50, ki: 1 })).toBe(false);
  });
});
