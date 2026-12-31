import {
  ActiveEquipmentItem,
  AttributeKey,
  AttributeValues,
  ItemRarity,
} from '../types/rpgV2';

export const RARITY_BASE_PRICES: Record<ItemRarity, number> = {
  common: 150,
  uncommon: 350,
  rare: 700,
  epic: 1400,
  legendary: 2500,
};

export const SALVAGE_RATE = 0.3;

export function getSalvageValue(rarity: ItemRarity): number {
  return Math.round(RARITY_BASE_PRICES[rarity] * SALVAGE_RATE);
}

export function getDiscountedPrice(basePriceZeni: number, isFrost: boolean): number {
  if (!isFrost) return basePriceZeni;
  return Math.max(1, Math.round(basePriceZeni * 0.85));
}

export const ACTIVE_EQUIPMENT_CATALOG: ActiveEquipmentItem[] = [
  // =====================================
  // COMMON (4 items, Gate Lv 5–10)
  // =====================================
  {
    id: 'eq_iron_knuckles',
    name: 'Iron Knuckle Wraps',
    rarity: 'common',
    archetype: 'str',
    gates: { str: 5 },
    statBonuses: { meleeDamageFlat: 5, maxBlockPctBonus: 0.03 },
    priceZeni: RARITY_BASE_PRICES.common,
    source: 'general',
    accentColor: '#f59e0b',
    description: 'Weighted steel knuckles forged for crisp melee output and steadier Active Guard.',
  },
  {
    id: 'eq_pulse_anklets',
    name: 'Pulse Anklets',
    rarity: 'common',
    archetype: 'spd',
    gates: { spd: 5 },
    statBonuses: { attackSpeedFlat: 2, dodgeChanceBonus: 0.02 },
    priceZeni: RARITY_BASE_PRICES.common,
    source: 'general',
    accentColor: '#38bdf8',
    description: 'Featherweight kinetic bands that sharpen footwork and evasion timing.',
  },
  {
    id: 'eq_ceramic_buckler',
    name: 'Ceramic Buckler',
    rarity: 'common',
    archetype: 'end',
    gates: { end: 5 },
    statBonuses: { maxHpFlat: 25, passiveDrBonus: 0.02 },
    priceZeni: RARITY_BASE_PRICES.common,
    source: 'general',
    accentColor: '#94a3b8',
    description: 'Compact kinetic shield plating offering reliable durability.',
  },
  {
    id: 'eq_novice_focus_band',
    name: 'Novice Focus Band',
    rarity: 'common',
    archetype: 'ki',
    gates: { ki: 5 },
    statBonuses: { maxKiFlat: 10, critChanceBonus: 0.02 },
    priceZeni: RARITY_BASE_PRICES.common,
    source: 'general',
    accentColor: '#10b981',
    description: 'Conductive wrist focus stabilizing early Ki output.',
  },

  // =====================================
  // UNCOMMON (4 items, Gate Lv 15–20)
  // =====================================
  {
    id: 'eq_gravity_hammer',
    name: 'Gravity War-Hammer',
    rarity: 'uncommon',
    archetype: 'str',
    gates: { str: 15 },
    statBonuses: { meleeDamageFlat: 11, maxBlockPctBonus: 0.05 },
    priceZeni: RARITY_BASE_PRICES.uncommon,
    source: 'general',
    accentColor: '#f97316',
    description: 'Dense impact hammer rewarding high-STR combatants with heavy guards.',
  },
  {
    id: 'eq_zephyr_blades',
    name: 'Zephyr Edge Blades',
    rarity: 'uncommon',
    archetype: 'spd',
    gates: { spd: 15 },
    statBonuses: { attackSpeedFlat: 4, dodgeChanceBonus: 0.04 },
    priceZeni: RARITY_BASE_PRICES.uncommon,
    source: 'general',
    accentColor: '#22d3ee',
    description: 'Aerodynamic forearm blades tuned for multi-strike rhythm.',
  },
  {
    id: 'eq_vanguard_aegis',
    name: 'Vanguard Aegis Core',
    rarity: 'uncommon',
    archetype: 'end',
    gates: { end: 15 },
    statBonuses: { maxHpFlat: 55, passiveDrBonus: 0.04 },
    priceZeni: RARITY_BASE_PRICES.uncommon,
    source: 'general',
    accentColor: '#64748b',
    description: 'Reinforced chest core dampening heavy blows across extended fights.',
  },
  {
    id: 'eq_harmonic_scouter',
    name: 'Harmonic Scouter Amp',
    rarity: 'uncommon',
    archetype: 'ki',
    gates: { ki: 15 },
    statBonuses: { maxKiFlat: 18, critChanceBonus: 0.04 },
    priceZeni: RARITY_BASE_PRICES.uncommon,
    source: 'general',
    accentColor: '#34d399',
    description: 'Precision targeting monocle elevating burst reliability and Ki reserves.',
  },

  // =====================================
  // RARE (4 items, Gate Lv 25–30, tactical passives)
  // =====================================
  {
    id: 'eq_titan_gauntlets',
    name: 'Titan Shock Gauntlets',
    rarity: 'rare',
    archetype: 'str',
    gates: { str: 25 },
    statBonuses: { meleeDamageFlat: 16, meleeDamagePct: 0.06, maxBlockPctBonus: 0.06 },
    passiveTag: 'guard_ki_surge',
    passiveDescription: 'Active Guard generates +6 extra Ki.',
    priceZeni: RARITY_BASE_PRICES.rare,
    source: 'general',
    accentColor: '#ea580c',
    description: 'Shock-absorbing heavy gauntlets that recycle blocked kinetic force into Ki.',
  },
  {
    id: 'eq_ion_thrusters',
    name: 'Ion Dash Thrusters',
    rarity: 'rare',
    archetype: 'spd',
    gates: { spd: 25 },
    statBonuses: { attackSpeedFlat: 6, dodgeChanceBonus: 0.05 },
    passiveTag: 'dodge_counter',
    passiveDescription: 'Successful dodges deal light counter-damage.',
    priceZeni: RARITY_BASE_PRICES.rare,
    source: 'general',
    accentColor: '#0ea5e9',
    description: 'Micro-thruster heel rigs allowing instant counter-lunges off evaded blows.',
  },
  {
    id: 'eq_reactive_bulwark',
    name: 'Reactive Bulwark Plate',
    rarity: 'rare',
    archetype: 'end',
    gates: { end: 25 },
    statBonuses: { maxHpFlat: 95, passiveDrBonus: 0.05 },
    passiveTag: 'thorn_guard',
    passiveDescription: 'Active Guard reflects 20% of blocked damage.',
    priceZeni: RARITY_BASE_PRICES.rare,
    source: 'general',
    accentColor: '#0f766e',
    description: 'Layered kinetic carapace rigged with retaliatory discharge coils.',
  },
  {
    id: 'eq_prism_resonator',
    name: 'Prism Ki Resonator',
    rarity: 'rare',
    archetype: 'ki',
    gates: { ki: 25 },
    statBonuses: { maxKiFlat: 26, critChanceBonus: 0.05, critMultiplierBonus: 0.1 },
    passiveTag: 'crit_ki_refund',
    passiveDescription: 'Critical Hits refund 8 Ki.',
    priceZeni: RARITY_BASE_PRICES.rare,
    source: 'general',
    accentColor: '#a855f7',
    description: 'Crystalline amplifier converting critical discharges back into usable Ki.',
  },

  // =====================================
  // EPIC (6 items: 4 single + 2 dual hybrids, Gate Lv 35–40)
  // =====================================
  {
    id: 'eq_colossus_maul',
    name: 'Colossus Gravity Maul',
    rarity: 'epic',
    archetype: 'str',
    gates: { str: 35 },
    statBonuses: { meleeDamageFlat: 22, meleeDamagePct: 0.1, maxBlockPctBonus: 0.08 },
    passiveTag: 'armor_shred',
    passiveDescription: 'Strikes ignore 20% of target passive DR.',
    priceZeni: RARITY_BASE_PRICES.epic,
    source: 'general',
    accentColor: '#dc2626',
    description: 'Monumental tungsten maul capable of fracturing hardened bio-armor.',
  },
  {
    id: 'eq_phantom_edges',
    name: 'Phantom Twin Edges',
    rarity: 'epic',
    archetype: 'spd',
    gates: { spd: 35 },
    statBonuses: { attackSpeedFlat: 9, dodgeChanceBonus: 0.07 },
    passiveTag: 'opening_momentum',
    passiveDescription: 'Turn 1 attacks deal +20% bonus damage.',
    priceZeni: RARITY_BASE_PRICES.epic,
    source: 'general',
    accentColor: '#6366f1',
    description: 'Phase-edged blades rewarding aggressive opening bursts.',
  },
  {
    id: 'eq_bastion_core',
    name: 'Citadel Aegis Core',
    rarity: 'epic',
    archetype: 'end',
    gates: { end: 35 },
    statBonuses: { maxHpFlat: 140, passiveDrBonus: 0.07 },
    passiveTag: 'adaptive_aegis',
    passiveDescription: 'Active Guard minimum block floor rises to 45%.',
    priceZeni: RARITY_BASE_PRICES.epic,
    source: 'general',
    accentColor: '#475569',
    description: 'Orbital-grade defensive harness stabilizing guard consistency under siege.',
  },
  {
    id: 'eq_solar_capacitor',
    name: 'Solar Ki Capacitor',
    rarity: 'epic',
    archetype: 'ki',
    gates: { ki: 35 },
    statBonuses: { maxKiFlat: 36, critChanceBonus: 0.07, critMultiplierBonus: 0.15 },
    passiveTag: 'meditation_efficiency',
    passiveDescription: 'Ki Charge restores +12 extra Ki.',
    priceZeni: RARITY_BASE_PRICES.epic,
    source: 'general',
    accentColor: '#eab308',
    description: 'High-density capacitor supercharging recovery turns.',
  },
  {
    id: 'eq_juggernaut_harness',
    name: 'Juggernaut Harness',
    rarity: 'epic',
    archetype: 'hybrid',
    gates: { str: 35, end: 35 },
    statBonuses: { meleeDamagePct: 0.08, maxHpFlat: 100, passiveDrBonus: 0.05, maxBlockPctBonus: 0.06 },
    passiveTag: 'low_hp_fury',
    passiveDescription: 'Deals +20% damage while below 50% HP.',
    priceZeni: RARITY_BASE_PRICES.epic,
    source: 'general',
    accentColor: '#f97316',
    description: 'Heavy dual-locked exoskeleton turning attrition battles into lethal comebacks.',
  },
  {
    id: 'eq_tempest_rig',
    name: 'Tempest Reflex Rig',
    rarity: 'epic',
    archetype: 'hybrid',
    gates: { spd: 35, ki: 35 },
    statBonuses: { attackSpeedFlat: 7, dodgeChanceBonus: 0.05, maxKiFlat: 24, critChanceBonus: 0.05 },
    passiveTag: 'crit_ki_refund',
    passiveDescription: 'Critical Hits refund 8 Ki.',
    priceZeni: RARITY_BASE_PRICES.epic,
    source: 'general',
    accentColor: '#06b6d4',
    description: 'Hybrid accelerator sustaining relentless crit-fueled combo chains.',
  },

  // =====================================
  // LEGENDARY (5 items: 4 archetype + 1 dual hybrid, Gate Lv 45–50)
  // =====================================
  {
    id: 'eq_worldbreaker_fists',
    name: 'Worldbreaker Gauntlets',
    rarity: 'legendary',
    archetype: 'str',
    gates: { str: 45 },
    statBonuses: { meleeDamageFlat: 30, meleeDamagePct: 0.14, maxBlockPctBonus: 0.1 },
    passiveTag: 'execute_burst',
    passiveDescription: 'Deals +25% bonus damage to enemies below 35% HP.',
    priceZeni: RARITY_BASE_PRICES.legendary,
    source: 'general',
    accentColor: '#ef4444',
    description: 'Apex gravity-forged gauntlets built to shatter weakened tyrants.',
  },
  {
    id: 'eq_chronoshift_blades',
    name: 'Chronoshift Blades',
    rarity: 'legendary',
    archetype: 'spd',
    gates: { spd: 45 },
    statBonuses: { attackSpeedFlat: 12, dodgeChanceBonus: 0.09 },
    passiveTag: 'opening_momentum',
    passiveDescription: 'Turn 1 attacks deal +20% bonus damage.',
    priceZeni: RARITY_BASE_PRICES.legendary,
    source: 'general',
    accentColor: '#38bdf8',
    description: 'Hyper-velocity blades cutting cleanly ahead of enemy reaction windows.',
  },
  {
    id: 'eq_eternal_aegis',
    name: 'Eternal Orbital Aegis',
    rarity: 'legendary',
    archetype: 'end',
    gates: { end: 45 },
    statBonuses: { maxHpFlat: 210, passiveDrBonus: 0.09 },
    passiveTag: 'thorn_guard',
    passiveDescription: 'Active Guard reflects 20% of blocked damage.',
    priceZeni: RARITY_BASE_PRICES.legendary,
    source: 'general',
    accentColor: '#14b8a6',
    description: 'Relic battleship plating forged into an impenetrable personal shield.',
  },
  {
    id: 'eq_starcore_lens',
    name: 'Starcore Amplifier',
    rarity: 'legendary',
    archetype: 'ki',
    gates: { ki: 45 },
    statBonuses: { maxKiFlat: 48, critChanceBonus: 0.09, critMultiplierBonus: 0.25 },
    passiveTag: 'crit_ki_refund',
    passiveDescription: 'Critical Hits refund 8 Ki.',
    priceZeni: RARITY_BASE_PRICES.legendary,
    source: 'general',
    accentColor: '#facc15',
    description: 'Miniature solar condenser pushing Critical multipliers to their 1.75× cap.',
  },
  {
    id: 'eq_hypergravity_crown_core',
    name: 'Hypergravity Apex Core',
    rarity: 'legendary',
    archetype: 'hybrid',
    gates: { str: 50, end: 50 },
    statBonuses: {
      meleeDamagePct: 0.12,
      maxHpFlat: 150,
      passiveDrBonus: 0.07,
      maxBlockPctBonus: 0.08,
      maxKiFlat: 20,
    },
    passiveTag: 'apex_dominion',
    passiveDescription: 'Combines +6 Ki on Active Guard and +20% damage below 50% HP.',
    priceZeni: RARITY_BASE_PRICES.legendary,
    source: 'general',
    accentColor: '#f59e0b',
    description: 'Legendary dual-gate relic harmonizing absolute offense with unyielding defense.',
  },

  // =====================================
  // BOSS SIGNATURE ACTIVE EQUIPMENT (5)
  // =====================================
  {
    id: 'eq_boss_radok_thrusters',
    name: 'Radok Scout Thrusters',
    rarity: 'uncommon',
    archetype: 'hybrid',
    gates: { spd: 3, str: 3 },
    statBonuses: { attackSpeedFlat: 3, meleeDamageFlat: 7, dodgeChanceBonus: 0.02 },
    passiveTag: 'opening_momentum',
    passiveDescription: 'Turn 1 attacks deal +20% bonus damage.',
    priceZeni: RARITY_BASE_PRICES.uncommon,
    source: 'boss',
    bossSourceId: 'boss_radok',
    accentColor: '#10b981',
    description: 'Orbital pod recon boosters stripped from Radok for brutal opening strikes.',
  },
  {
    id: 'eq_boss_nappor_gauntlets',
    name: 'Nappor Siege Gauntlets',
    rarity: 'rare',
    archetype: 'hybrid',
    gates: { str: 8, end: 7 },
    statBonuses: { meleeDamageFlat: 14, maxHpFlat: 60, maxBlockPctBonus: 0.05 },
    passiveTag: 'armor_shred',
    passiveDescription: 'Strikes ignore 20% of target passive DR.',
    priceZeni: RARITY_BASE_PRICES.rare,
    source: 'boss',
    bossSourceId: 'boss_nappor',
    accentColor: '#f97316',
    description: 'Brass siegebreaker gauntlets engineered to crack fortified lines.',
  },
  {
    id: 'eq_boss_ginyar_core',
    name: 'Ginyar Scouter Core',
    rarity: 'rare',
    archetype: 'hybrid',
    gates: { spd: 15, ki: 13 },
    statBonuses: { attackSpeedFlat: 5, maxKiFlat: 20, critChanceBonus: 0.04 },
    passiveTag: 'crit_ki_refund',
    passiveDescription: 'Critical Hits refund 8 Ki.',
    priceZeni: RARITY_BASE_PRICES.rare,
    source: 'boss',
    bossSourceId: 'boss_ginyar',
    accentColor: '#ef4444',
    description: 'Command-grade tactical targeting core synced for multi-hit crit chains.',
  },
  {
    id: 'eq_boss_vex_bracers',
    name: 'Vex Royal Overdrive Bracers',
    rarity: 'epic',
    archetype: 'hybrid',
    gates: { str: 21, ki: 20 },
    statBonuses: { meleeDamagePct: 0.09, maxKiFlat: 28, critChanceBonus: 0.06, critMultiplierBonus: 0.12 },
    passiveTag: 'execute_burst',
    passiveDescription: 'Deals +25% bonus damage to enemies below 35% HP.',
    priceZeni: RARITY_BASE_PRICES.epic,
    source: 'boss',
    bossSourceId: 'boss_vex',
    accentColor: '#0284c7',
    description: 'Gilded royal bracers built for merciless finishing barrages.',
  },
  {
    id: 'eq_boss_zeroth_singularity',
    name: 'Zeroth Singularity Core',
    rarity: 'legendary',
    archetype: 'hybrid',
    gates: { end: 30, ki: 28 },
    statBonuses: { maxHpFlat: 170, passiveDrBonus: 0.08, maxKiFlat: 40, critMultiplierBonus: 0.2 },
    passiveTag: 'apex_dominion',
    passiveDescription: 'Combines +6 Ki on Active Guard and +20% damage below 50% HP.',
    priceZeni: RARITY_BASE_PRICES.legendary,
    source: 'boss',
    bossSourceId: 'boss_zeroth',
    accentColor: '#eab308',
    description: 'Sovereign hover-pod core humming with collapsed solar gravity.',
  },
];

export function getEquipmentById(id: string | null | undefined): ActiveEquipmentItem | undefined {
  if (!id) return undefined;
  return ACTIVE_EQUIPMENT_CATALOG.find((item) => item.id === id);
}

export function getBossSignatureEquipment(bossId: string): ActiveEquipmentItem | undefined {
  return ACTIVE_EQUIPMENT_CATALOG.find(
    (item) => item.source === 'boss' && item.bossSourceId === bossId
  );
}

export function getEquipmentByRarity(
  rarity: ItemRarity,
  defeatedBossIds: string[] = []
): ActiveEquipmentItem[] {
  const defeatedSet = new Set(defeatedBossIds);
  return ACTIVE_EQUIPMENT_CATALOG.filter((item) => {
    if (item.rarity !== rarity) return false;
    if (item.source === 'boss') {
      return Boolean(item.bossSourceId && defeatedSet.has(item.bossSourceId));
    }
    return true;
  });
}

export function isEquipmentGateMet(
  item: ActiveEquipmentItem,
  attrLevels: AttributeValues
): boolean {
  const entries = Object.entries(item.gates) as [AttributeKey, number | undefined][];
  for (const [key, req] of entries) {
    if (typeof req === 'number' && (attrLevels[key] ?? 1) < req) {
      return false;
    }
  }
  return true;
}

export function getEquipmentGateLabel(item: ActiveEquipmentItem): string {
  const entries = Object.entries(item.gates) as [AttributeKey, number | undefined][];
  const parts = entries
    .filter(([, req]) => typeof req === 'number' && req > 0)
    .map(([key, req]) => `${key.toUpperCase()} Lv ${req}`);
  return parts.length > 0 ? parts.join(' & ') : 'No Gate';
}
