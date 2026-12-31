import {
  ACTIVE_EQUIPMENT_CATALOG,
  getEquipmentById,
  isEquipmentGateMet,
} from '../data/equipmentCatalog';
import {
  getTechniqueById,
  isTechniqueGateMet,
} from '../data/techniquesCatalog';
import {
  ActiveBattleState,
  AttributeKey,
  AttributeValues,
  CombatActionInput,
  CombatantBuffState,
  CombatantState,
  CombatBeat,
  CombatPopupEvent,
  CombatResolutionSummary,
  DerivedCombatStats,
  EnemyArchetype,
  EnemyModelVariant,
  EnemyTier,
  LoadoutValidationResult,
  SignatureTechnique,
  TacticalModifierDefinition,
  TacticalModifierId,
  V2LineageId,
} from '../types/rpgV2';

export const COMBAT_BATTLE_ID_PREFIX = 'v3_';

export const PROCEDURAL_ENTRY_BP: Record<EnemyTier, number> = {
  1: 50,
  2: 75,
  3: 100,
  4: 125,
};

export const STRIKE_KI_GAIN = 12;
export const ACTIVE_GUARD_KI_GAIN = 15;
export const KI_CHARGE_MIN_GAIN = 35;
export const KI_CHARGE_MAX_PCT = 0.4;
export const CHARGE_FOCUS_BONUS = 0.15;

export const DODGE_CAP = 0.55;
export const CRIT_CAP = 0.45;
export const CRIT_MULT_BASE = 1.5;
export const CRIT_MULT_CAP = 1.75;
export const PASSIVE_DR_CAP = 0.4;
export const COMBINED_MITIGATION_CAP = 0.7;
export const MAX_BLOCK_CAP = 0.7;
export const MIN_BLOCK_BASE = 0.35;
export const ASYMPTOTIC_K = 30;

export type EnemyIntentType = 'assault' | 'heavy' | 'barrage' | 'fortify' | 'ultimate';

export interface EnemyIntentTemplate {
  type: EnemyIntentType;
  label: string;
  damageMultiplier: number;
  guardBonus?: number;
  telegraphText: string;
}

export const LINEAGE_STAT_AFFINITY: Record<
  V2LineageId,
  { buff: AttributeKey; nerf: AttributeKey }
> = {
  primal: { buff: 'str', nerf: 'ki' },
  cyber: { buff: 'spd', nerf: 'end' },
  veridian: { buff: 'ki', nerf: 'str' },
  frost: { buff: 'end', nerf: 'spd' },
};

export const MODIFIER_DEFINITIONS: Record<TacticalModifierId, TacticalModifierDefinition> = {
  high_gravity: {
    id: 'high_gravity',
    name: 'High Gravity',
    description: 'Increases Ki costs on Ki-spending Techniques by +5.',
    accentColor: '#a855f7',
    kiCostAdd: 5,
  },
  iron_shell: {
    id: 'iron_shell',
    name: 'Iron Shell',
    description: 'Raises enemy passive Damage Reduction by +12% (capped at 40%).',
    accentColor: '#94a3b8',
    drBonus: 0.12,
  },
  phantom_reflex: {
    id: 'phantom_reflex',
    name: 'Phantom Reflex',
    description: 'Boosts enemy Dodge chance by +12% (capped at 55%).',
    accentColor: '#38bdf8',
    dodgeBonus: 0.12,
  },
  berserker_tempo: {
    id: 'berserker_tempo',
    name: 'Berserker Tempo',
    description: 'Enemy damage escalates by +8% every turn.',
    accentColor: '#ef4444',
    damagePerTurnPct: 0.08,
  },
  ki_siphon: {
    id: 'ki_siphon',
    name: 'Ki Siphon',
    description: 'Enemy hits drain 8 Ki from the player.',
    accentColor: '#10b981',
    kiSiphonOnHit: 8,
  },
  thorns_plating: {
    id: 'thorns_plating',
    name: 'Thorns Plating',
    description: 'Reflects 15% of melee Strike damage back at the attacker.',
    accentColor: '#f97316',
    thornsPct: 0.15,
  },
  overclocked_reflexes: {
    id: 'overclocked_reflexes',
    name: 'Overclocked Reflexes',
    description: 'Boosts enemy Attack Speed by +20%.',
    accentColor: '#06b6d4',
    speedPctBonus: 0.2,
  },
  ruthless_precision: {
    id: 'ruthless_precision',
    name: 'Ruthless Precision',
    description: 'Raises enemy Critical Hit chance by +12% (capped at 45%).',
    accentColor: '#facc15',
    critChanceBonus: 0.12,
  },
};

export function isCurrentCombatBattle(state: ActiveBattleState | null | undefined): boolean {
  return Boolean(
    state &&
      typeof state.battleId === 'string' &&
      state.battleId.startsWith(COMBAT_BATTLE_ID_PREFIX)
  );
}

export function getBattleEntryBpCost(params: {
  encounterType: 'procedural' | 'saga';
  enemyTier?: EnemyTier;
  minBpGate?: number;
  isReplay?: boolean;
}): number {
  if (params.encounterType === 'saga') {
    return params.isReplay ? 0 : Math.max(0, Math.round(params.minBpGate ?? 200));
  }
  return PROCEDURAL_ENTRY_BP[params.enemyTier ?? 1];
}

export function getStrikeComboProfile(hitCount: 1 | 2 | 3 | 4): {
  hits: 1 | 2 | 3 | 4;
  perHitMult: number;
} {
  if (hitCount === 4) return { hits: 4, perHitMult: 0.38 };
  if (hitCount === 3) return { hits: 3, perHitMult: 0.45 };
  if (hitCount === 2) return { hits: 2, perHitMult: 0.6 };
  return { hits: 1, perHitMult: 1.0 };
}

export function getChargeKiGain(
  playerMaxKi: number,
  activeEquipmentId?: string | null
): number {
  const eq = getEquipmentById(activeEquipmentId);
  const baseGain = Math.max(KI_CHARGE_MIN_GAIN, Math.round(playerMaxKi * KI_CHARGE_MAX_PCT));
  return baseGain + (eq?.passiveTag === 'meditation_efficiency' ? 12 : 0);
}

export function getProceduralEnemyIntents(
  archetype: EnemyArchetype = 'bruiser',
  isBandit = false
): EnemyIntentTemplate[] {
  if (archetype === 'speedster') {
    return [
      {
        type: 'barrage',
        label: isBandit ? 'Bandit Blitz' : 'Blitz Flurry',
        damageMultiplier: 1.12,
        telegraphText: isBandit
          ? 'Feints low and primes a rapid flurry of strikes.'
          : 'Blurs side-to-side preparing a multi-hit combo.',
      },
      {
        type: 'assault',
        label: isBandit ? 'Sucker Punch' : 'Snap Rush',
        damageMultiplier: 1.0,
        telegraphText: 'Coils tight for a sharp darting strike.',
      },
      {
        type: 'barrage',
        label: isBandit ? 'Cutpurse Rush' : 'Afterimage Volley',
        damageMultiplier: 1.18,
        telegraphText: 'Sparks crackle around both fists for a fast volley.',
      },
    ];
  }
  if (archetype === 'tank') {
    return [
      {
        type: 'assault',
        label: isBandit ? 'Bandit Bash' : 'Shield Bash',
        damageMultiplier: 0.96,
        telegraphText: 'Steps forward behind heavy plating.',
      },
      {
        type: 'fortify',
        label: isBandit ? 'Scavenger Guard' : 'Iron Guard',
        damageMultiplier: 0,
        guardBonus: 0.35,
        telegraphText: 'Locks into a defensive shell — prime chance to Charge or shatter guard.',
      },
      {
        type: 'heavy',
        label: isBandit ? 'Vault Crusher' : 'Seismic Slam',
        damageMultiplier: 1.28,
        telegraphText: 'Draws back both arms for a crushing overhead blow.',
      },
    ];
  }
  if (archetype === 'ki_caster') {
    return [
      {
        type: 'assault',
        label: isBandit ? 'Bandit Void Blast' : 'Void Blast',
        damageMultiplier: 1.02,
        telegraphText: 'Condenses an armor-piercing orb of void energy.',
      },
      {
        type: 'heavy',
        label: isBandit ? 'Ambush Beam' : 'Focused Beam',
        damageMultiplier: 1.26,
        telegraphText: 'Crosses wrists as a humming armor-piercing beam charges up.',
      },
      {
        type: 'ultimate',
        label: isBandit ? 'Lootbreaker Nova' : 'Starburst Barrage',
        damageMultiplier: 1.48,
        telegraphText: 'Overcharges a blazing void aura — bracing with Guard is advised!',
      },
    ];
  }
  // bruiser (default)
  return [
    {
      type: 'assault',
      label: isBandit ? 'Bandit Smash' : 'Heavy Smash',
      damageMultiplier: 1.2,
      telegraphText: isBandit
        ? 'Circles hungrily for a direct smashing strike.'
        : 'Plants both feet and drives forward with a heavy smash.',
    },
    {
      type: 'heavy',
      label: isBandit ? 'Skullcracker' : 'Crushing Hook',
      damageMultiplier: 1.32,
      telegraphText: 'Winds up a brutal full-body swing.',
    },
    {
      type: 'assault',
      label: isBandit ? 'Street Takedown' : 'Pressing Drive',
      damageMultiplier: 1.05,
      telegraphText: 'Pushes forward relentlessly with lowered shoulders.',
    },
  ];
}

export function getCurrentEnemyIntent(
  state: ActiveBattleState
): EnemyIntentTemplate | null {
  if (!state.bossIntentTypes.length) return null;
  const idx = state.bossIntentIndex % state.bossIntentTypes.length;
  return {
    type: state.bossIntentTypes[idx],
    label: state.bossIntentNames[idx] ?? 'Strike',
    damageMultiplier: state.bossIntentMultipliers[idx] ?? 1,
    guardBonus: state.bossGuardBonus,
    telegraphText: state.bossIntentTelegraphs[idx] ?? 'Prepares to strike.',
  };
}

export function createEmptyBuffs(): CombatantBuffState {
  return {
    dodgeBonus: 0,
    dodgeBonusTurns: 0,
    drBonus: 0,
    drBonusTurns: 0,
    meleeDmgBonusPct: 0,
    meleeDmgBonusTurns: 0,
    counterDamageOnHit: 0,
    counterTurns: 0,
    afterimageEvadeActive: false,
    reflectBlockedPct: 0,
    reflectTurns: 0,
    fortifiedGuardActive: false,
    guaranteedCritNext: false,
    speedDebuffPct: 0,
    speedDebuffTurns: 0,
    deepMeditationTurnsLeft: 0,
    activeGuardBlockPct: 0,
    focusBonusPct: 0,
  };
}

function getLineageAttrStatMult(
  lineageId: V2LineageId | undefined,
  attr: AttributeKey
): number {
  if (!lineageId) return 1;
  const aff = LINEAGE_STAT_AFFINITY[lineageId];
  if (aff.buff === attr) return 1.15;
  if (aff.nerf === attr) return 0.9;
  return 1;
}

export function getEffectiveAttributeValues(
  baseAttributes: AttributeValues,
  formMult: number,
  prSurgeStacks: number
): AttributeValues {
  const combinedMult = Math.max(1, formMult + Math.max(0, prSurgeStacks) * 0.5);
  return {
    str: Math.max(1, baseAttributes.str * combinedMult),
    spd: Math.max(1, baseAttributes.spd * combinedMult),
    end: Math.max(1, baseAttributes.end * combinedMult),
    ki: Math.max(1, baseAttributes.ki * combinedMult),
  };
}

export function computeDerivedCombatStats(params: {
  baseAttributes: AttributeValues;
  lineageId?: V2LineageId;
  activeEquipmentId?: string | null;
  formMult?: number;
  prSurgeStacks?: number;
  modifiers?: TacticalModifierId[];
  buffs?: Partial<CombatantBuffState>;
  ignoreSpeedDebuff?: boolean;
}): DerivedCombatStats {
  const formMult = params.formMult ?? 1;
  const prSurgeStacks = params.prSurgeStacks ?? 0;
  const effectiveAttrs = getEffectiveAttributeValues(
    params.baseAttributes,
    formMult,
    prSurgeStacks
  );

  const equip = getEquipmentById(params.activeEquipmentId);
  const eqBonus = equip?.statBonuses ?? {};
  const modifiers = params.modifiers ?? [];
  const buffs = params.buffs ?? {};

  const strMult = getLineageAttrStatMult(params.lineageId, 'str');
  const spdMult = getLineageAttrStatMult(params.lineageId, 'spd');
  const endMult = getLineageAttrStatMult(params.lineageId, 'end');
  const kiMult = getLineageAttrStatMult(params.lineageId, 'ki');

  let modDr = 0;
  let modDodge = 0;
  let modSpeedPct = 0;
  let modCrit = 0;
  for (const modId of modifiers) {
    const def = MODIFIER_DEFINITIONS[modId];
    if (!def) continue;
    modDr += def.drBonus ?? 0;
    modDodge += def.dodgeBonus ?? 0;
    modSpeedPct += def.speedPctBonus ?? 0;
    modCrit += def.critChanceBonus ?? 0;
  }

  const rawMelee =
    (18 + 2.5 * effectiveAttrs.str) * strMult + (eqBonus.meleeDamageFlat ?? 0);
  const baseMeleeDmg = Math.max(
    1,
    Math.round(rawMelee * (1 + (eqBonus.meleeDamagePct ?? 0)))
  );

  const minBlockPct = equip?.passiveTag === 'adaptive_aegis' ? 0.45 : MIN_BLOCK_BASE;
  const rawMaxBlock =
    (0.45 + effectiveAttrs.str * 0.005) * strMult + (eqBonus.maxBlockPctBonus ?? 0);
  const maxBlockPct = Math.min(MAX_BLOCK_CAP, Math.max(minBlockPct, rawMaxBlock));

  const speedDebuffMult =
    !params.ignoreSpeedDebuff && (buffs.speedDebuffTurns ?? 0) > 0
      ? Math.max(0.2, 1 - (buffs.speedDebuffPct ?? 0))
      : 1;
  const rawSpeed =
    (effectiveAttrs.spd * spdMult + (eqBonus.attackSpeedFlat ?? 0)) *
    (1 + modSpeedPct) *
    speedDebuffMult;
  const attackSpeed = Math.max(1, Math.round(rawSpeed * 10) / 10);

  const maxAttacks: 1 | 2 | 3 | 4 =
    attackSpeed >= 40 ? 4 : attackSpeed >= 25 ? 3 : attackSpeed >= 10 ? 2 : 1;

  const rawDodge =
    ((DODGE_CAP * effectiveAttrs.spd) / (effectiveAttrs.spd + ASYMPTOTIC_K)) * spdMult +
    (eqBonus.dodgeChanceBonus ?? 0) +
    modDodge +
    ((buffs.dodgeBonusTurns ?? 0) > 0 ? buffs.dodgeBonus ?? 0 : 0);
  const dodgeChance = Math.min(DODGE_CAP, Math.max(0, rawDodge));

  const maxHp = Math.max(
    50,
    Math.round((120 + 14 * effectiveAttrs.end) * endMult + (eqBonus.maxHpFlat ?? 0))
  );

  const rawDr =
    ((PASSIVE_DR_CAP * effectiveAttrs.end) / (effectiveAttrs.end + ASYMPTOTIC_K)) * endMult +
    (eqBonus.passiveDrBonus ?? 0) +
    modDr +
    ((buffs.drBonusTurns ?? 0) > 0 ? buffs.drBonus ?? 0 : 0);
  const passiveDr = Math.min(PASSIVE_DR_CAP, Math.max(0, rawDr));

  const maxKi = Math.max(
    40,
    Math.round((60 + 2 * effectiveAttrs.ki) * kiMult + (eqBonus.maxKiFlat ?? 0))
  );

  const rawCrit =
    ((CRIT_CAP * effectiveAttrs.ki) / (effectiveAttrs.ki + ASYMPTOTIC_K)) * kiMult +
    (eqBonus.critChanceBonus ?? 0) +
    modCrit;
  const critChance = Math.min(CRIT_CAP, Math.max(0, rawCrit));

  const critMultiplier = Math.min(
    CRIT_MULT_CAP,
    Math.max(CRIT_MULT_BASE, CRIT_MULT_BASE + (eqBonus.critMultiplierBonus ?? 0))
  );

  return {
    effectiveAttrs,
    baseMeleeDmg,
    maxBlockPct,
    minBlockPct,
    attackSpeed,
    maxAttacks,
    dodgeChance,
    maxHp,
    passiveDr,
    maxKi,
    critChance,
    critMultiplier,
  };
}

export function resolveTurnOrder(
  playerSpd: number,
  enemySpd: number,
  isBossBattle: boolean
): 'player' | 'enemy' {
  if (playerSpd > enemySpd) return 'player';
  if (enemySpd > playerSpd) return 'enemy';
  return isBossBattle ? 'enemy' : 'player';
}

export function getTechniqueKiCost(
  tech: SignatureTechnique,
  maxKi: number,
  enemyModifiers: TacticalModifierId[] = []
): number {
  const base =
    typeof tech.kiCostPctMax === 'number'
      ? Math.round(maxKi * tech.kiCostPctMax)
      : tech.kiCost;
  if (base <= 0) return 0;
  const extra = enemyModifiers.includes('high_gravity') ? 5 : 0;
  return base + extra;
}

export function validateCombatLoadout(params: {
  attributes: AttributeValues;
  activeEquipmentId?: string | null;
  equippedMoveIds: string[];
}): LoadoutValidationResult {
  let lockedEquipmentId: string | null = null;
  let lockedEquipmentReason: string | null = null;
  const lockedTechniqueIds: string[] = [];
  const lockedTechniqueReasons: Record<string, string> = {};

  if (params.activeEquipmentId) {
    const eq = getEquipmentById(params.activeEquipmentId);
    if (eq && !isEquipmentGateMet(eq, params.attributes)) {
      lockedEquipmentId = eq.id;
      const reqs = Object.entries(eq.gates)
        .filter(([, v]) => typeof v === 'number')
        .map(([k, v]) => `${k.toUpperCase()} Lv ${v}`)
        .join(' & ');
      lockedEquipmentReason = `Requires ${reqs}`;
    }
  }

  for (const techId of params.equippedMoveIds) {
    const tech = getTechniqueById(techId);
    if (tech && !isTechniqueGateMet(tech, params.attributes)) {
      lockedTechniqueIds.push(tech.id);
      const reqs = Object.entries(tech.gates)
        .filter(([, v]) => typeof v === 'number')
        .map(([k, v]) => `${k.toUpperCase()} Lv ${v}`)
        .join(' & ');
      lockedTechniqueReasons[tech.id] = `Requires ${reqs}`;
    }
  }

  const valid = !lockedEquipmentId && lockedTechniqueIds.length === 0;
  let errorMessage: string | null = null;
  if (!valid) {
    const items: string[] = [];
    if (lockedEquipmentId) {
      const name =
        ACTIVE_EQUIPMENT_CATALOG.find((e) => e.id === lockedEquipmentId)?.name ??
        lockedEquipmentId;
      items.push(`${name} (${lockedEquipmentReason})`);
    }
    for (const tid of lockedTechniqueIds) {
      const name = getTechniqueById(tid)?.name ?? tid;
      items.push(`${name} (${lockedTechniqueReasons[tid]})`);
    }
    errorMessage = `Locked gear/techniques equipped: ${items.join(', ')}. Open the Deck menu to swap them out before entering combat.`;
  }

  return {
    valid,
    lockedEquipmentId,
    lockedEquipmentReason,
    lockedTechniqueIds,
    lockedTechniqueReasons,
    errorMessage,
  };
}

export function createInitialBattleState(params: {
  battleId: string;
  encounterType: 'procedural' | 'saga';
  encounterSlotId?: string;
  bossId?: string;
  isReplay?: boolean;
  isBandit?: boolean;
  banditPurseZeni?: number;
  enemyTier?: EnemyTier;
  enemyName: string;
  enemyPowerLevel: number;
  enemyAttributes: AttributeValues;
  enemyArchetype?: CombatantState['archetype'];
  enemyModelVariant?: EnemyModelVariant;
  enemyModifiers?: TacticalModifierId[];
  minBpGate?: number;
  bossIntents?: EnemyIntentTemplate[];
  playerName: string;
  playerPowerLevel: number;
  playerAttributes: AttributeValues;
  playerLineage: V2LineageId;
  activeEquipmentId?: string | null;
  equippedTechIds: string[];
  unlockedForms: {
    index: number;
    name: string;
    shortTag: string;
    powerMult: number;
    auraColor: string;
  }[];
  playerBp: number;
  playerZeni: number;
  prSurgeStacks: number;
  startedAtMs?: number;
}): { ok: true; state: ActiveBattleState } | { ok: false; error: string } {
  const loadoutCheck = validateCombatLoadout({
    attributes: params.playerAttributes,
    activeEquipmentId: params.activeEquipmentId,
    equippedMoveIds: params.equippedTechIds,
  });
  if (!loadoutCheck.valid) {
    return { ok: false, error: loadoutCheck.errorMessage ?? 'Loadout contains locked items.' };
  }

  const isSaga = params.encounterType === 'saga';
  const entryBpCost = getBattleEntryBpCost({
    encounterType: params.encounterType,
    enemyTier: params.enemyTier,
    minBpGate: params.minBpGate,
    isReplay: params.isReplay,
  });
  if (params.playerBp < entryBpCost) {
    return {
      ok: false,
      error: `Requires at least ${entryBpCost} BP to enter this encounter (you have ${params.playerBp} BP).`,
    };
  }

  const playerDerived = computeDerivedCombatStats({
    baseAttributes: params.playerAttributes,
    lineageId: params.playerLineage,
    activeEquipmentId: params.activeEquipmentId,
    formMult: 1,
    prSurgeStacks: params.prSurgeStacks,
  });

  const enemyModifiers = params.enemyModifiers ?? [];
  const enemyDerived = computeDerivedCombatStats({
    baseAttributes: params.enemyAttributes,
    modifiers: enemyModifiers,
  });

  const usesRemaining: Record<string, number> = {};
  for (const tid of params.equippedTechIds) {
    const tech = getTechniqueById(tid);
    if (tech?.maxUsesPerBattle) {
      usesRemaining[tid] = tech.maxUsesPerBattle;
    }
  }

  const firstActor = resolveTurnOrder(
    playerDerived.attackSpeed,
    enemyDerived.attackSpeed,
    isSaga
  );

  const playerState: CombatantState = {
    name: params.playerName,
    isBoss: false,
    powerLevel: params.playerPowerLevel,
    baseAttributes: { ...params.playerAttributes },
    lineageId: params.playerLineage,
    activeEquipmentId: params.activeEquipmentId ?? null,
    formIndex: 0,
    formMult: 1,
    prSurgeStacks: Math.max(0, params.prSurgeStacks),
    currentHp: playerDerived.maxHp,
    maxHp: playerDerived.maxHp,
    currentKi: Math.round(playerDerived.maxKi * 0.5),
    maxKi: playerDerived.maxKi,
    isGuarding: false,
    modifiers: [],
    buffs: createEmptyBuffs(),
  };

  const enemyState: CombatantState = {
    name: params.enemyName,
    isBoss: isSaga,
    ...(params.enemyArchetype !== undefined ? { archetype: params.enemyArchetype } : {}),
    ...(params.enemyTier !== undefined ? { tier: params.enemyTier } : {}),
    powerLevel: params.enemyPowerLevel,
    baseAttributes: { ...params.enemyAttributes },
    formIndex: 0,
    formMult: 1,
    prSurgeStacks: 0,
    currentHp: enemyDerived.maxHp,
    maxHp: enemyDerived.maxHp,
    currentKi: Math.round(enemyDerived.maxKi * 0.5),
    maxKi: enemyDerived.maxKi,
    isGuarding: false,
    modifiers: [...enemyModifiers],
    buffs: createEmptyBuffs(),
  };

  const intents =
    params.bossIntents && params.bossIntents.length > 0
      ? params.bossIntents
      : getProceduralEnemyIntents(params.enemyArchetype, Boolean(params.isBandit));
  const fortifyIntent = intents.find((i) => i.type === 'fortify');

  const log = [
    {
      turn: 1,
      actor: 'system' as const,
      text: `${params.enemyName} (PL ${params.enemyPowerLevel}) enters combat. ${
        firstActor === 'player'
          ? `${params.playerName} acts first.`
          : `${params.enemyName} holds initiative and strikes first on Engage!`
      }`,
    },
  ];
  if (params.prSurgeStacks > 0) {
    log.push({
      turn: 1,
      actor: 'system',
      text: `PR Combat Surge active: +${params.prSurgeStacks * 50}% all attributes for this battle!`,
    });
  }

  const versionedBattleId = params.battleId.startsWith(COMBAT_BATTLE_ID_PREFIX)
    ? params.battleId
    : `${COMBAT_BATTLE_ID_PREFIX}${params.battleId}`;

  return {
    ok: true,
    state: {
      battleId: versionedBattleId,
      encounterType: params.encounterType,
      ...(params.encounterSlotId !== undefined ? { encounterSlotId: params.encounterSlotId } : {}),
      ...(params.bossId !== undefined ? { bossId: params.bossId } : {}),
      isReplay: Boolean(params.isReplay),
      isBandit: Boolean(params.isBandit),
      banditPurseZeni: params.banditPurseZeni ?? 0,
      ...(params.enemyTier !== undefined ? { enemyTier: params.enemyTier } : {}),
      startedAtMs: params.startedAtMs ?? Date.now(),
      turn: 1,
      turnStarted: false,
      turnOwner: firstActor,
      enemyActedThisTurn: false,
      attacksUsedThisTurn: 0,
      tookActionThisTurn: false,
      playerCurrentBp: Math.max(0, params.playerBp - entryBpCost),
      bpSpent: entryBpCost,
      startingBp: params.playerBp,
      startingZeni: params.playerZeni,
      equippedTechIds: [...params.equippedTechIds],
      unlockedForms: [...params.unlockedForms],
      cooldowns: {},
      usesRemaining,
      bossIntentIndex: 0,
      bossIntentNames: intents.map((i) => i.label),
      bossIntentMultipliers: intents.map((i) => i.damageMultiplier),
      bossIntentTypes: intents.map((i) => i.type),
      bossIntentTelegraphs: intents.map((i) => i.telegraphText),
      bossGuardBonus: fortifyIntent?.guardBonus ?? intents[0]?.guardBonus ?? 0.35,
      bossFortified: false,
      player: playerState,
      enemy: enemyState,
      log,
      outcome: 'ongoing',
    },
  };
}

function cloneState(s: ActiveBattleState): ActiveBattleState {
  return {
    ...s,
    cooldowns: { ...s.cooldowns },
    usesRemaining: { ...s.usesRemaining },
    equippedTechIds: [...s.equippedTechIds],
    unlockedForms: [...s.unlockedForms],
    player: {
      ...s.player,
      baseAttributes: { ...s.player.baseAttributes },
      modifiers: [...s.player.modifiers],
      buffs: { ...s.player.buffs },
    },
    enemy: {
      ...s.enemy,
      baseAttributes: { ...s.enemy.baseAttributes },
      modifiers: [...s.enemy.modifiers],
      buffs: { ...s.enemy.buffs },
    },
    log: [...s.log],
  };
}

function getCombatantDerived(
  c: CombatantState,
  ignoreSpeedDebuff = false
): DerivedCombatStats {
  return computeDerivedCombatStats({
    baseAttributes: c.baseAttributes,
    lineageId: c.lineageId,
    activeEquipmentId: c.activeEquipmentId,
    formMult: c.formMult,
    prSurgeStacks: c.prSurgeStacks,
    modifiers: c.modifiers,
    buffs: c.buffs,
    ignoreSpeedDebuff,
  });
}

function tickBuffDurations(buffs: CombatantBuffState): void {
  if (buffs.dodgeBonusTurns > 0) {
    buffs.dodgeBonusTurns -= 1;
    if (buffs.dodgeBonusTurns === 0) buffs.dodgeBonus = 0;
  }
  if (buffs.drBonusTurns > 0) {
    buffs.drBonusTurns -= 1;
    if (buffs.drBonusTurns === 0) buffs.drBonus = 0;
  }
  if (buffs.meleeDmgBonusTurns > 0) {
    buffs.meleeDmgBonusTurns -= 1;
    if (buffs.meleeDmgBonusTurns === 0) buffs.meleeDmgBonusPct = 0;
  }
  if (buffs.counterTurns > 0) {
    buffs.counterTurns -= 1;
    if (buffs.counterTurns === 0) buffs.counterDamageOnHit = 0;
  }
  if (buffs.reflectTurns > 0) {
    buffs.reflectTurns -= 1;
    if (buffs.reflectTurns === 0) buffs.reflectBlockedPct = 0;
  }
  if (buffs.speedDebuffTurns > 0) {
    buffs.speedDebuffTurns -= 1;
    if (buffs.speedDebuffTurns === 0) buffs.speedDebuffPct = 0;
  }
}

function resolveHitDamage(params: {
  attacker: CombatantState;
  defender: CombatantState;
  rawDamage: number;
  isCrit: boolean;
  critMult: number;
  armorPiercePct?: number;
  shatterGuard?: boolean;
  bossFortifyPct?: number;
}): {
  finalDamage: number;
  blockedDamage: number;
  mitigatedByGuard: boolean;
} {
  const defenderDerived = getCombatantDerived(params.defender);
  let damage = params.rawDamage;

  if (params.isCrit) {
    damage *= params.critMult;
  }

  let guardBlockPct = 0;
  if (params.defender.isGuarding && !params.shatterGuard) {
    guardBlockPct = params.defender.buffs.activeGuardBlockPct;
  } else if (params.bossFortifyPct && params.bossFortifyPct > 0 && !params.shatterGuard) {
    guardBlockPct = params.bossFortifyPct;
  }

  const effectiveDr = Math.max(
    0,
    defenderDerived.passiveDr * (1 - Math.max(0, Math.min(1, params.armorPiercePct ?? 0)))
  );

  const combinedMitigation = Math.min(
    COMBINED_MITIGATION_CAP,
    guardBlockPct + effectiveDr
  );

  const mitigatedTotal = damage * combinedMitigation;
  const blockedDamage = guardBlockPct > 0 ? Math.round(damage * guardBlockPct) : 0;
  const finalDamage = Math.max(1, Math.round(damage - mitigatedTotal));

  return {
    finalDamage,
    blockedDamage,
    mitigatedByGuard: guardBlockPct > 0,
  };
}

function applyEquipmentDamageMult(
  attacker: CombatantState,
  defender: CombatantState,
  turn: number,
  damage: number
): number {
  const eq = getEquipmentById(attacker.activeEquipmentId);
  let mult = 1;
  if (eq?.passiveTag === 'opening_momentum' && turn === 1) {
    mult *= 1.2;
  }
  if (
    (eq?.passiveTag === 'low_hp_fury' || eq?.passiveTag === 'apex_dominion') &&
    attacker.currentHp / attacker.maxHp < 0.5
  ) {
    mult *= 1.2;
  }
  if (eq?.passiveTag === 'execute_burst' && defender.currentHp / defender.maxHp < 0.35) {
    mult *= 1.25;
  }
  if (attacker.buffs.meleeDmgBonusTurns > 0) {
    mult *= 1 + attacker.buffs.meleeDmgBonusPct;
  }
  return damage * mult;
}

interface EnemyPhaseMeta {
  intentType: EnemyIntentType;
  intentLabel: string;
  enemyAnim: CombatBeat['enemyAnim'];
  playerAnim: CombatBeat['playerAnim'];
  beamColor?: string;
  beamCoreColor?: string;
  beamDirection?: CombatBeat['beamDirection'];
  popups: CombatPopupEvent[];
}

const RANGED_BOSS_INTENT_PATTERN =
  /\b(beam|blast|volley|salvo|cannon|nova|ray|orb|sphere|sunday|breaker)\b/i;

function resolveEnemyBeamVfx(
  state: ActiveBattleState,
  intentType: EnemyIntentType,
  intentLabel: string
): { beamColor: string; beamCoreColor: string; beamDirection: 'enemy_to_player' } | null {
  if (intentType === 'fortify') return null;

  if (state.enemy.isBoss) {
    const isRanged =
      intentType === 'ultimate' || RANGED_BOSS_INTENT_PATTERN.test(intentLabel);
    if (!isRanged) return null;
    switch (state.bossId) {
      case 'boss_radok':
        return { beamColor: '#10b981', beamCoreColor: '#d1fae5', beamDirection: 'enemy_to_player' };
      case 'boss_nappor':
        return { beamColor: '#f97316', beamCoreColor: '#fef08a', beamDirection: 'enemy_to_player' };
      case 'boss_ginyar':
        return { beamColor: '#ef4444', beamCoreColor: '#fecaca', beamDirection: 'enemy_to_player' };
      case 'boss_vex':
        return { beamColor: '#38bdf8', beamCoreColor: '#fef08a', beamDirection: 'enemy_to_player' };
      case 'boss_zeroth':
        return { beamColor: '#f59e0b', beamCoreColor: '#fffbeb', beamDirection: 'enemy_to_player' };
      default:
        return { beamColor: '#ef4444', beamCoreColor: '#fef08a', beamDirection: 'enemy_to_player' };
    }
  }

  if (state.enemy.archetype === 'ki_caster' || intentType === 'ultimate') {
    if (state.isBandit) {
      return { beamColor: '#facc15', beamCoreColor: '#fef9c3', beamDirection: 'enemy_to_player' };
    }
    if (intentType === 'ultimate') {
      return { beamColor: '#e879f9', beamCoreColor: '#ffffff', beamDirection: 'enemy_to_player' };
    }
    return { beamColor: '#a855f7', beamCoreColor: '#fae8ff', beamDirection: 'enemy_to_player' };
  }

  return null;
}

function resolveEnemyPhase(state: ActiveBattleState, rng: () => number): EnemyPhaseMeta {
  const enemy = state.enemy;
  const player = state.player;
  const popups: CombatPopupEvent[] = [];

  if (state.outcome !== 'ongoing') {
    return {
      intentType: 'assault',
      intentLabel: 'Strike',
      enemyAnim: 'idle',
      playerAnim: 'idle',
      popups,
    };
  }

  const enemyDerived = getCombatantDerived(enemy);
  const playerDerived = getCombatantDerived(player);

  const berserkerBonus = enemy.modifiers.includes('berserker_tempo')
    ? Math.max(0, (state.turn - 1) * 0.08)
    : 0;
  const kiSiphon = enemy.modifiers.includes('ki_siphon') ? 8 : 0;

  let enemyAttacks = 1;
  let intentType: EnemyIntentType = 'assault';
  let intentLabel = state.isBandit ? 'Bandit Strike' : 'Strike';
  let intentMult = 1;
  let enemyArmorPiercePct = 0;

  if (state.bossIntentTypes.length > 0) {
    const idx = state.bossIntentIndex % state.bossIntentTypes.length;
    intentType = state.bossIntentTypes[idx];
    intentLabel = state.bossIntentNames[idx] ?? intentLabel;
    intentMult = state.bossIntentMultipliers[idx] ?? 1;
    if (intentType === 'fortify') {
      state.bossFortified = true;
      state.log.push({
        turn: state.turn,
        actor: 'enemy',
        text: `${enemy.name} uses ${intentLabel} and fortifies (${Math.round(state.bossGuardBonus * 100)}% reduction on next hit).`,
      });
      popups.push({
        target: 'enemy',
        text: `GUARD ${Math.round(state.bossGuardBonus * 100)}%`,
        color: '#67e8f9',
      });
      state.bossIntentIndex = (state.bossIntentIndex + 1) % state.bossIntentTypes.length;
      player.isGuarding = false;
      player.buffs.activeGuardBlockPct = 0;
      return {
        intentType,
        intentLabel,
        enemyAnim: 'guard',
        playerAnim: 'idle',
        popups,
      };
    }
    enemyAttacks =
      intentType === 'barrage'
        ? (Math.min(4, Math.max(2, enemyDerived.maxAttacks)) as 2 | 3 | 4)
        : 1;
  }

  if (!enemy.isBoss && enemy.archetype === 'ki_caster') {
    enemyArmorPiercePct = 0.3;
  }

  let anyHitLanded = false;
  let anyBlocked = false;

  const barragePerHitMult =
    enemyAttacks > 1
      ? getStrikeComboProfile(Math.min(4, enemyAttacks) as 1 | 2 | 3 | 4).perHitMult
      : 1;

  for (let hit = 0; hit < enemyAttacks; hit++) {
    if (player.currentHp <= 0 || enemy.currentHp <= 0) break;

    if (player.buffs.afterimageEvadeActive) {
      player.buffs.afterimageEvadeActive = false;
      const counterDmg = Math.max(1, Math.round(playerDerived.baseMeleeDmg * 0.75));
      enemy.currentHp = Math.max(0, enemy.currentHp - counterDmg);
      state.log.push({
        turn: state.turn,
        actor: 'player',
        text: `${player.name} vanishes with Afterimage Feint, evading ${intentLabel} and countering for ${counterDmg} DMG!`,
      });
      popups.push({ target: 'player', text: 'AFTERIMAGE!', color: '#38bdf8' });
      popups.push({ target: 'enemy', text: `-${counterDmg}`, color: '#38bdf8' });
      if (enemy.currentHp <= 0) {
        state.outcome = 'victory';
        player.isGuarding = false;
        player.buffs.activeGuardBlockPct = 0;
        return {
          intentType,
          intentLabel,
          enemyAnim: 'hit',
          playerAnim: 'attack',
          popups,
        };
      }
      continue;
    }

    // Evasion check (Deep Meditation leaves player wide open—cannot dodge!)
    const canDodge = player.buffs.deepMeditationTurnsLeft === 0;
    if (canDodge && rng() < playerDerived.dodgeChance) {
      state.log.push({
        turn: state.turn,
        actor: 'player',
        text: `${player.name} dodged ${enemy.name}'s ${intentLabel}!`,
      });
      popups.push({ target: 'player', text: 'DODGED!', color: '#67e8f9' });
      const eq = getEquipmentById(player.activeEquipmentId);
      if (eq?.passiveTag === 'dodge_counter') {
        const counterDmg = Math.max(1, Math.round(playerDerived.baseMeleeDmg * 0.5));
        enemy.currentHp = Math.max(0, enemy.currentHp - counterDmg);
        state.log.push({
          turn: state.turn,
          actor: 'player',
          text: `${eq.name} triggers dodge counter for ${counterDmg} DMG!`,
        });
        popups.push({ target: 'enemy', text: `-${counterDmg} CTR`, color: '#fbbf24' });
        if (enemy.currentHp <= 0) {
          state.outcome = 'victory';
          player.isGuarding = false;
          player.buffs.activeGuardBlockPct = 0;
          return {
            intentType,
            intentLabel,
            enemyAnim: 'hit',
            playerAnim: 'attack',
            popups,
          };
        }
      }
      continue;
    }

    const isCrit = rng() < enemyDerived.critChance;
    const rawDamage =
      enemyDerived.baseMeleeDmg * intentMult * (1 + berserkerBonus) * barragePerHitMult;

    const { finalDamage, blockedDamage, mitigatedByGuard } = resolveHitDamage({
      attacker: enemy,
      defender: player,
      rawDamage,
      isCrit,
      critMult: enemyDerived.critMultiplier,
      armorPiercePct: enemyArmorPiercePct,
    });

    player.currentHp = Math.max(0, player.currentHp - finalDamage);
    if (mitigatedByGuard) {
      anyBlocked = true;
      popups.push({
        target: 'player',
        text: `BLOCKED -${finalDamage}`,
        color: '#34d399',
      });
    } else {
      anyHitLanded = true;
      popups.push({
        target: 'player',
        text: `-${finalDamage}${isCrit ? ' CRIT!' : ''}`,
        color: isCrit ? '#fde047' : '#f87171',
      });
    }

    state.log.push({
      turn: state.turn,
      actor: 'enemy',
      text: `${enemy.name} lands ${intentLabel}${isCrit ? ' (CRIT!)' : ''} for ${finalDamage} DMG${
        mitigatedByGuard ? ` (blocked ${blockedDamage})` : ''
      }.`,
    });

    if (kiSiphon > 0) {
      const drained = Math.min(player.currentKi, kiSiphon);
      player.currentKi -= drained;
      if (drained > 0) {
        state.log.push({
          turn: state.turn,
          actor: 'enemy',
          text: `Ki Siphon drains ${drained} Ki.`,
        });
        popups.push({ target: 'player', text: `-${drained} KI`, color: '#c084fc' });
      }
    }

    if (player.buffs.counterTurns > 0 && player.buffs.counterDamageOnHit > 0) {
      const cDmg = Math.max(1, Math.round(player.buffs.counterDamageOnHit));
      enemy.currentHp = Math.max(0, enemy.currentHp - cDmg);
      state.log.push({
        turn: state.turn,
        actor: 'player',
        text: `Cryo Carapace retaliates for ${cDmg} DMG.`,
      });
      popups.push({ target: 'enemy', text: `-${cDmg} CTR`, color: '#38bdf8' });
    }
    const eq = getEquipmentById(player.activeEquipmentId);
    const reflectPct =
      (player.buffs.reflectTurns > 0 ? player.buffs.reflectBlockedPct : 0) +
      (mitigatedByGuard && eq?.passiveTag === 'thorn_guard' ? 0.2 : 0);
    if (reflectPct > 0 && blockedDamage > 0 && enemy.currentHp > 0) {
      const refl = Math.max(1, Math.round(blockedDamage * reflectPct));
      enemy.currentHp = Math.max(0, enemy.currentHp - refl);
      state.log.push({
        turn: state.turn,
        actor: 'player',
        text: `Reflects ${refl} blocked DMG back at ${enemy.name}!`,
      });
      popups.push({ target: 'enemy', text: `-${refl} REFL`, color: '#34d399' });
    }

    if (enemy.currentHp <= 0) {
      state.outcome = 'victory';
      player.isGuarding = false;
      player.buffs.activeGuardBlockPct = 0;
      return {
        intentType,
        intentLabel,
        enemyAnim: 'hit',
        playerAnim: anyBlocked ? 'guard' : 'idle',
        popups,
      };
    }
    if (player.currentHp <= 0) {
      state.outcome = 'defeat';
      state.defeatReason = 'hp';
      player.isGuarding = false;
      player.buffs.activeGuardBlockPct = 0;
      const beamVfx = resolveEnemyBeamVfx(state, intentType, intentLabel);
      return {
        intentType,
        intentLabel,
        enemyAnim: intentType === 'ultimate' ? 'ultimate' : 'attack',
        playerAnim: 'hit',
        ...(beamVfx ?? {}),
        popups,
      };
    }
  }

  if (state.bossIntentTypes.length > 0) {
    state.bossIntentIndex = (state.bossIntentIndex + 1) % state.bossIntentTypes.length;
  }
  player.isGuarding = false;
  player.buffs.activeGuardBlockPct = 0;

  const beamVfx = resolveEnemyBeamVfx(state, intentType, intentLabel);
  return {
    intentType,
    intentLabel,
    enemyAnim: intentType === 'ultimate' ? 'ultimate' : 'attack',
    playerAnim: anyBlocked && !anyHitLanded ? 'guard' : anyHitLanded ? 'hit' : 'idle',
    ...(beamVfx ?? {}),
    popups,
  };
}

function finalizeRoundTicks(state: ActiveBattleState): void {
  if (state.outcome !== 'ongoing') return;

  for (const key of Object.keys(state.cooldowns)) {
    if (state.cooldowns[key] > 0) {
      state.cooldowns[key] -= 1;
      if (state.cooldowns[key] <= 0) delete state.cooldowns[key];
    }
  }

  if (state.player.buffs.deepMeditationTurnsLeft > 0) {
    state.player.buffs.deepMeditationTurnsLeft -= 1;
    if (state.player.buffs.deepMeditationTurnsLeft === 0) {
      state.player.currentKi = state.player.maxKi;
      state.player.buffs.guaranteedCritNext = true;
      state.log.push({
        turn: state.turn,
        actor: 'player',
        text: `Deep Meditation complete! Ki refilled to ${state.player.maxKi} and next attack is a guaranteed CRIT!`,
      });
    }
  }

  tickBuffDurations(state.player.buffs);
  tickBuffDurations(state.enemy.buffs);

  state.enemy.isGuarding = false;
  state.enemy.buffs.activeGuardBlockPct = 0;

  state.turn += 1;
  state.attacksUsedThisTurn = 0;
  state.tookActionThisTurn = false;
  state.enemyActedThisTurn = false;
  state.turnOwner = 'player';
}

function executePlayerOffensiveHit(params: {
  state: ActiveBattleState;
  rawDamage: number;
  armorPiercePct?: number;
  shatterGuard?: boolean;
  critChanceBonus?: number;
  critMultOverride?: number;
  isMeleeStrike?: boolean;
  onCritKiRefund?: number;
  label: string;
  popups: CombatPopupEvent[];
  rng: () => number;
}): { landed: boolean } {
  const { state, rng, popups } = params;
  const player = state.player;
  const enemy = state.enemy;
  const pDerived = getCombatantDerived(player);
  const eDerived = getCombatantDerived(enemy);

  if (rng() < eDerived.dodgeChance) {
    state.log.push({
      turn: state.turn,
      actor: 'enemy',
      text: `${enemy.name} evaded ${params.label}!`,
    });
    popups.push({ target: 'enemy', text: 'EVADED', color: '#94a3b8' });
    return { landed: false };
  }

  const forcedCrit = player.buffs.guaranteedCritNext;
  if (forcedCrit) {
    player.buffs.guaranteedCritNext = false;
  }
  const effectiveCritChance = Math.min(
    CRIT_CAP,
    pDerived.critChance + (params.critChanceBonus ?? 0)
  );
  const isCrit = forcedCrit || rng() < effectiveCritChance;
  const critMult = Math.min(
    CRIT_MULT_CAP,
    Math.max(pDerived.critMultiplier, params.critMultOverride ?? pDerived.critMultiplier)
  );

  const boostedRaw = applyEquipmentDamageMult(player, enemy, state.turn, params.rawDamage);
  const bossFortifyPct = state.bossFortified ? state.bossGuardBonus : 0;
  if (params.shatterGuard && state.bossFortified) {
    state.bossFortified = false;
    state.log.push({
      turn: state.turn,
      actor: 'player',
      text: `${params.label} shatters ${enemy.name}'s guard!`,
    });
    popups.push({ target: 'enemy', text: 'SHATTER!', color: '#fb923c' });
  } else if (state.bossFortified) {
    state.bossFortified = false;
  }

  const eq = getEquipmentById(player.activeEquipmentId);
  const eqArmorShred = params.isMeleeStrike && eq?.passiveTag === 'armor_shred' ? 0.2 : 0;
  const { finalDamage } = resolveHitDamage({
    attacker: player,
    defender: enemy,
    rawDamage: boostedRaw,
    isCrit,
    critMult,
    armorPiercePct: (params.armorPiercePct ?? 0) + eqArmorShred,
    shatterGuard: params.shatterGuard,
    bossFortifyPct,
  });

  enemy.currentHp = Math.max(0, enemy.currentHp - finalDamage);
  popups.push({
    target: 'enemy',
    text: `-${finalDamage}${isCrit ? ' CRIT!' : ''}`,
    color: isCrit ? '#fde047' : '#f8fafc',
  });
  state.log.push({
    turn: state.turn,
    actor: 'player',
    text: `${player.name}'s ${params.label} deals ${finalDamage} DMG${isCrit ? ' (CRIT!)' : ''}.`,
  });

  if (isCrit) {
    const eqRefund = eq?.passiveTag === 'crit_ki_refund' ? 8 : 0;
    const totalRefund = (params.onCritKiRefund ?? 0) + eqRefund;
    if (totalRefund > 0) {
      player.currentKi = Math.min(player.maxKi, player.currentKi + totalRefund);
      popups.push({ target: 'player', text: `+${totalRefund} KI`, color: '#38bdf8' });
      state.log.push({
        turn: state.turn,
        actor: 'player',
        text: `Critical refund restores +${totalRefund} Ki.`,
      });
    }
  }

  if (params.isMeleeStrike && enemy.modifiers.includes('thorns_plating')) {
    const thorns = Math.max(1, Math.round(finalDamage * 0.15));
    player.currentHp = Math.max(0, player.currentHp - thorns);
    popups.push({ target: 'player', text: `-${thorns} THORNS`, color: '#fb923c' });
    state.log.push({
      turn: state.turn,
      actor: 'enemy',
      text: `Thorns Plating returns ${thorns} DMG.`,
    });
  }

  if (enemy.currentHp <= 0) {
    state.outcome = 'victory';
  } else if (player.currentHp <= 0) {
    state.outcome = 'defeat';
    state.defeatReason = 'hp';
  }

  return { landed: true };
}

export function engageBattle(
  prev: ActiveBattleState,
  rng: () => number = Math.random
): { state: ActiveBattleState; beats: CombatBeat[] } {
  if (prev.outcome !== 'ongoing' || prev.turnStarted) {
    return { state: prev, beats: [] };
  }

  const state = cloneState(prev);
  state.turnStarted = true;
  const beats: CombatBeat[] = [];

  if (state.turnOwner === 'enemy') {
    const enemyMeta = resolveEnemyPhase(state, rng);
    state.enemyActedThisTurn = true;
    if (state.outcome === 'ongoing') {
      state.turnOwner = 'player';
    }
    if (state.log.length > 200) state.log = state.log.slice(-200);
    beats.push({
      id: `${state.battleId}_open_${state.turn}`,
      actor: 'enemy',
      actionKind: 'enemy_opening',
      title: `${state.enemy.name} — ${enemyMeta.intentLabel}`,
      subtitle: 'Enemy Initiative!',
      playerAnim: enemyMeta.playerAnim,
      enemyAnim: enemyMeta.enemyAnim,
      ...(enemyMeta.beamColor
        ? {
            beamColor: enemyMeta.beamColor,
            beamCoreColor: enemyMeta.beamCoreColor,
            beamDirection: enemyMeta.beamDirection,
            beamLabel: enemyMeta.intentLabel,
          }
        : {}),
      popups: enemyMeta.popups,
      stateAfter: cloneState(state),
    });
  }

  return { state, beats };
}

export function resolveEnemyOpeningTurn(
  prev: ActiveBattleState,
  rng: () => number = Math.random
): ActiveBattleState {
  return engageBattle(prev, rng).state;
}

export function executeCombatRound(
  prev: ActiveBattleState,
  action: CombatActionInput,
  rng: () => number = Math.random
):
  | { ok: true; state: ActiveBattleState; beats: CombatBeat[] }
  | { ok: false; error: string } {
  if (prev.outcome !== 'ongoing') {
    return { ok: false, error: 'Battle has already concluded.' };
  }

  const state = cloneState(prev);
  const player = state.player;
  const enemy = state.enemy;
  const pDerived = getCombatantDerived(player);

  if (player.buffs.deepMeditationTurnsLeft > 0 && action.type !== 'end_turn') {
    return {
      ok: false,
      error: 'Channeling Deep Meditation — click Continue to advance.',
    };
  }
  if (action.type === 'end_turn' && player.buffs.deepMeditationTurnsLeft <= 0) {
    return {
      ok: false,
      error: 'Choose an action for this turn.',
    };
  }

  const beats: CombatBeat[] = [];
  const turnNum = state.turn;
  const finishWithEnemyBeat = (playerBeat: CombatBeat) => {
    beats.push(playerBeat);
    if (state.outcome === 'ongoing') {
      const enemyMeta = resolveEnemyPhase(state, rng);
      state.enemyActedThisTurn = true;
      if (state.outcome === 'ongoing') {
        finalizeRoundTicks(state);
      }
      if (state.log.length > 200) state.log = state.log.slice(-200);
      beats.push({
        id: `${state.battleId}_t${turnNum}_enemy`,
        actor: 'enemy',
        actionKind: enemyMeta.intentType,
        title: `${enemy.name} — ${enemyMeta.intentLabel}`,
        subtitle: 'Enemy Turn',
        playerAnim: enemyMeta.playerAnim,
        enemyAnim: enemyMeta.enemyAnim,
        ...(enemyMeta.beamColor
          ? {
              beamColor: enemyMeta.beamColor,
              beamCoreColor: enemyMeta.beamCoreColor,
              beamDirection: enemyMeta.beamDirection,
              beamLabel: enemyMeta.intentLabel,
            }
          : {}),
        popups: enemyMeta.popups,
        stateAfter: cloneState(state),
      });
    } else if (state.log.length > 200) {
      state.log = state.log.slice(-200);
    }
    return { ok: true as const, state, beats };
  };

  if (action.type === 'end_turn') {
    state.turnStarted = true;
    const popups: CombatPopupEvent[] = [
      { target: 'player', text: 'CHANNELING...', color: '#c084fc' },
    ];
    state.log.push({
      turn: state.turn,
      actor: 'player',
      text: `${player.name} continues Deep Meditation (${player.buffs.deepMeditationTurnsLeft} turn${
        player.buffs.deepMeditationTurnsLeft === 1 ? '' : 's'
      } left).`,
    });
    return finishWithEnemyBeat({
      id: `${state.battleId}_t${turnNum}_med`,
      actor: 'player',
      actionKind: 'meditate',
      title: 'Deep Meditation',
      subtitle: 'Channeling Ki...',
      playerAnim: 'beam',
      enemyAnim: 'idle',
      popups,
      stateAfter: cloneState(state),
    });
  }

  if (action.type === 'guard') {
    state.turnStarted = true;
    state.tookActionThisTurn = true;

    const eq = getEquipmentById(player.activeEquipmentId);
    const minB = pDerived.minBlockPct;
    const maxB = pDerived.maxBlockPct;
    const rolled = minB + rng() * Math.max(0, maxB - minB);
    player.isGuarding = true;
    player.buffs.activeGuardBlockPct = rolled;

    const kiGain =
      ACTIVE_GUARD_KI_GAIN +
      (eq?.passiveTag === 'guard_ki_surge' || eq?.passiveTag === 'apex_dominion' ? 6 : 0);
    player.currentKi = Math.min(player.maxKi, player.currentKi + kiGain);
    state.log.push({
      turn: state.turn,
      actor: 'player',
      text: `${player.name} braces in Active Guard (${Math.round(rolled * 100)}% block, +${kiGain} Ki).`,
    });

    return finishWithEnemyBeat({
      id: `${state.battleId}_t${turnNum}_guard`,
      actor: 'player',
      actionKind: 'guard',
      title: 'Active Guard',
      subtitle: `${Math.round(rolled * 100)}% Block`,
      playerAnim: 'guard',
      enemyAnim: 'idle',
      popups: [
        { target: 'player', text: `GUARD ${Math.round(rolled * 100)}%`, color: '#34d399' },
        { target: 'player', text: `+${kiGain} KI`, color: '#38bdf8' },
      ],
      stateAfter: cloneState(state),
    });
  }

  if (action.type === 'charge') {
    state.turnStarted = true;
    state.tookActionThisTurn = true;

    const kiGain = getChargeKiGain(player.maxKi, player.activeEquipmentId);
    player.currentKi = Math.min(player.maxKi, player.currentKi + kiGain);
    player.buffs.focusBonusPct = CHARGE_FOCUS_BONUS;
    state.log.push({
      turn: state.turn,
      actor: 'player',
      text: `${player.name} charges Ki (+${kiGain} Ki, +${Math.round(
        CHARGE_FOCUS_BONUS * 100
      )}% Focus on next attack).`,
    });

    return finishWithEnemyBeat({
      id: `${state.battleId}_t${turnNum}_charge`,
      actor: 'player',
      actionKind: 'charge',
      title: 'Ki Charge',
      subtitle: `+${kiGain} Ki · +${Math.round(CHARGE_FOCUS_BONUS * 100)}% Focus`,
      playerAnim: 'beam',
      enemyAnim: 'idle',
      popups: [
        { target: 'player', text: `+${kiGain} KI`, color: '#38bdf8' },
        {
          target: 'player',
          text: `+${Math.round(CHARGE_FOCUS_BONUS * 100)}% FOCUS`,
          color: '#fbbf24',
        },
      ],
      stateAfter: cloneState(state),
    });
  }

  if (action.type === 'transform') {
    const targetForm = state.unlockedForms.find((f) => f.index === action.formIndex);
    if (!targetForm || targetForm.index <= 0 || targetForm.index === player.formIndex) {
      return { ok: false, error: 'Invalid transformation form selected.' };
    }

    state.turnStarted = true;
    state.tookActionThisTurn = true;

    const oldMaxHp = player.maxHp;
    const oldMaxKi = player.maxKi;
    const hpRatio = oldMaxHp > 0 ? player.currentHp / oldMaxHp : 1;
    const kiRatio = oldMaxKi > 0 ? player.currentKi / oldMaxKi : 0.5;

    player.formIndex = targetForm.index;
    player.formMult = targetForm.powerMult;
    const nextDerived = getCombatantDerived(player);
    player.maxHp = nextDerived.maxHp;
    player.maxKi = nextDerived.maxKi;
    player.currentHp = Math.max(1, Math.round(hpRatio * nextDerived.maxHp));
    player.currentKi = Math.min(nextDerived.maxKi, Math.round(kiRatio * nextDerived.maxKi));

    state.log.push({
      turn: state.turn,
      actor: 'player',
      text: `${player.name} transforms into ${targetForm.name} (${targetForm.powerMult}× all attributes)!`,
    });

    return finishWithEnemyBeat({
      id: `${state.battleId}_t${turnNum}_transform`,
      actor: 'player',
      actionKind: 'transform',
      title: `${targetForm.name}!`,
      subtitle: `${targetForm.powerMult}× All Attributes`,
      playerAnim: 'beam',
      enemyAnim: 'idle',
      popups: [
        {
          target: 'player',
          text: `${targetForm.shortTag} ${targetForm.powerMult}×`,
          color: targetForm.auraColor || '#fbbf24',
        },
      ],
      stateAfter: cloneState(state),
    });
  }

  if (action.type === 'strike') {
    state.turnStarted = true;
    state.attacksUsedThisTurn = 1;
    state.tookActionThisTurn = true;

    const popups: CombatPopupEvent[] = [];
    player.currentKi = Math.min(player.maxKi, player.currentKi + STRIKE_KI_GAIN);
    popups.push({ target: 'player', text: `+${STRIKE_KI_GAIN} KI`, color: '#38bdf8' });

    const combo = getStrikeComboProfile(pDerived.maxAttacks);
    const focusMult = 1 + (player.buffs.focusBonusPct || 0);
    const perHitRaw = pDerived.baseMeleeDmg * combo.perHitMult * focusMult;
    let anyLanded = false;

    for (let i = 0; i < combo.hits && state.outcome === 'ongoing'; i++) {
      const label = combo.hits > 1 ? `Strike (${i + 1}/${combo.hits})` : 'Strike';
      const hit = executePlayerOffensiveHit({
        state,
        rawDamage: perHitRaw,
        isMeleeStrike: true,
        label,
        popups,
        rng,
      });
      if (hit.landed) anyLanded = true;
    }
    player.buffs.focusBonusPct = 0;

    return finishWithEnemyBeat({
      id: `${state.battleId}_t${turnNum}_strike`,
      actor: 'player',
      actionKind: 'strike',
      title: combo.hits > 1 ? `Strike Combo (${combo.hits}×)` : 'Strike',
      subtitle: focusMult > 1 ? `Focused +${Math.round((focusMult - 1) * 100)}%` : `+${STRIKE_KI_GAIN} Ki`,
      playerAnim: 'attack',
      enemyAnim: anyLanded ? 'hit' : 'idle',
      popups,
      stateAfter: cloneState(state),
    });
  }

  if (action.type === 'technique') {
    const tech = getTechniqueById(action.techId);
    if (!tech || !state.equippedTechIds.includes(tech.id)) {
      return { ok: false, error: 'Technique is not equipped.' };
    }
    if ((state.cooldowns[tech.id] ?? 0) > 0) {
      return { ok: false, error: `${tech.name} is on cooldown (${state.cooldowns[tech.id]}t).` };
    }
    if (tech.maxUsesPerBattle && (state.usesRemaining[tech.id] ?? 0) <= 0) {
      return { ok: false, error: `${tech.name} has no uses left this battle.` };
    }
    const kiCost = getTechniqueKiCost(tech, player.maxKi, enemy.modifiers);
    if (player.currentKi < kiCost) {
      return { ok: false, error: `Requires ${kiCost} Ki.` };
    }
    if (
      tech.effectTag === 'adrenaline_sacrifice' &&
      player.currentHp <= Math.round(player.maxHp * 0.25)
    ) {
      return { ok: false, error: 'Adrenaline Sacrifice requires HP above 25%.' };
    }

    state.turnStarted = true;
    player.currentKi -= kiCost;
    if (tech.cooldownTurns > 0) {
      state.cooldowns[tech.id] = tech.cooldownTurns;
    }
    if (tech.maxUsesPerBattle) {
      state.usesRemaining[tech.id] = Math.max(0, (state.usesRemaining[tech.id] ?? 1) - 1);
    }

    const popups: CombatPopupEvent[] = [];
    const focusMult = 1 + (player.buffs.focusBonusPct || 0);
    let anyLanded = false;
    let isDefensiveTech = false;
    let usedFocus = false;

    const runHit = (params: {
      rawDamage: number;
      armorPiercePct?: number;
      shatterGuard?: boolean;
      critChanceBonus?: number;
      critMultOverride?: number;
      isMeleeStrike?: boolean;
      onCritKiRefund?: number;
      label: string;
    }) => {
      usedFocus = true;
      const res = executePlayerOffensiveHit({
        ...params,
        state,
        rawDamage: params.rawDamage * focusMult,
        popups,
        rng,
      });
      if (res.landed) anyLanded = true;
    };

    switch (tech.effectTag) {
      case 'low_hp_bonus': {
        const lowBonus = player.currentHp / player.maxHp < 0.5 ? 1.4 : 1;
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier * lowBonus,
          isMeleeStrike: true,
          label: tech.name,
        });
        break;
      }
      case 'dodge_buff_2t': {
        player.buffs.dodgeBonus = 0.1;
        player.buffs.dodgeBonusTurns = 2;
        popups.push({ target: 'player', text: '+10% DODGE', color: '#38bdf8' });
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
          label: tech.name,
        });
        break;
      }
      case 'crit_ki_refund': {
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
          onCritKiRefund: 15,
          label: tech.name,
        });
        break;
      }
      case 'dr_counter_2t': {
        isDefensiveTech = true;
        player.buffs.drBonus = 0.15;
        player.buffs.drBonusTurns = 2;
        player.buffs.counterDamageOnHit = Math.round(pDerived.baseMeleeDmg * 0.45);
        player.buffs.counterTurns = 2;
        popups.push({ target: 'player', text: '+15% DR & CTR', color: '#38bdf8' });
        state.log.push({
          turn: state.turn,
          actor: 'player',
          text: `${player.name} activates ${tech.name} (+15% DR & counter-damage for 2 turns).`,
        });
        break;
      }
      case 'armor_pierce': {
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
          armorPiercePct: 0.35,
          isMeleeStrike: true,
          label: tech.name,
        });
        break;
      }
      case 'guard_shatter': {
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
          shatterGuard: true,
          isMeleeStrike: true,
          label: tech.name,
        });
        break;
      }
      case 'adrenaline_sacrifice': {
        const hpCost = Math.round(player.maxHp * 0.25);
        player.currentHp = Math.max(1, player.currentHp - hpCost);
        const kiGain = Math.round(player.maxKi * 0.6);
        player.currentKi = Math.min(player.maxKi, player.currentKi + kiGain);
        player.buffs.meleeDmgBonusPct = 0.35;
        player.buffs.meleeDmgBonusTurns = 1;
        popups.push({ target: 'player', text: `-${hpCost} HP`, color: '#f87171' });
        popups.push({ target: 'player', text: `+${kiGain} KI`, color: '#38bdf8' });
        popups.push({ target: 'player', text: '+35% DMG', color: '#fbbf24' });
        state.log.push({
          turn: state.turn,
          actor: 'player',
          text: `Adrenaline Sacrifice! -${hpCost} HP → +${kiGain} Ki & +35% melee damage this turn.`,
        });
        if (state.log.length > 200) state.log = state.log.slice(-200);
        // Quick Action: does NOT end the player's turn or trigger enemy attack!
        return {
          ok: true,
          state,
          beats: [
            {
              id: `${state.battleId}_t${turnNum}_quick_${tech.id}`,
              actor: 'player',
              actionKind: 'quick_action',
              title: tech.name,
              subtitle: 'Quick Action — still your turn!',
              playerAnim: 'beam',
              enemyAnim: 'idle',
              popups,
              stateAfter: cloneState(state),
            },
          ],
        };
      }
      case 'block_str_finisher': {
        const blockScale = 1 + pDerived.maxBlockPct;
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier * blockScale * 0.72,
          isMeleeStrike: true,
          label: tech.name,
        });
        break;
      }
      case 'dodge_buff_1t': {
        player.buffs.dodgeBonus = 0.08;
        player.buffs.dodgeBonusTurns = 1;
        popups.push({ target: 'player', text: '+8% DODGE', color: '#22d3ee' });
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
          label: tech.name,
        });
        break;
      }
      case 'afterimage_feint': {
        isDefensiveTech = true;
        player.buffs.afterimageEvadeActive = true;
        popups.push({ target: 'player', text: 'AFTERIMAGE READY', color: '#38bdf8' });
        state.log.push({
          turn: state.turn,
          actor: 'player',
          text: `${player.name} sets up ${tech.name} (evades next hit & counters).`,
        });
        break;
      }
      case 'speed_multi_hit': {
        const hits = Math.max(2, pDerived.maxAttacks);
        for (let i = 0; i < hits && state.outcome === 'ongoing'; i++) {
          runHit({
            rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
            label: `${tech.name} (${i + 1}/${hits})`,
          });
        }
        break;
      }
      case 'phantom_barrage': {
        const ignoreDebuff = getCombatantDerived(player, true);
        const hits = 4;
        for (let i = 0; i < hits && state.outcome === 'ongoing'; i++) {
          runHit({
            rawDamage: ignoreDebuff.baseMeleeDmg * tech.powerMultiplier,
            label: `${tech.name} (${i + 1}/${hits})`,
          });
        }
        break;
      }
      case 'iron_brace': {
        isDefensiveTech = true;
        player.buffs.drBonus = 0.14;
        player.buffs.drBonusTurns = 1;
        player.currentKi = Math.min(player.maxKi, player.currentKi + 16);
        popups.push({ target: 'player', text: '+14% DR', color: '#94a3b8' });
        popups.push({ target: 'player', text: '+16 KI', color: '#38bdf8' });
        state.log.push({
          turn: state.turn,
          actor: 'player',
          text: `${player.name} raises ${tech.name} (+14% DR for 1 turn, +16 Ki).`,
        });
        break;
      }
      case 'fortified_guard': {
        isDefensiveTech = true;
        const minB = pDerived.minBlockPct;
        const maxB = pDerived.maxBlockPct;
        const mid = (minB + maxB) / 2;
        const rolled = mid + rng() * Math.max(0, maxB - mid);
        player.isGuarding = true;
        player.buffs.fortifiedGuardActive = true;
        player.buffs.activeGuardBlockPct = rolled;
        player.currentKi = Math.min(player.maxKi, player.currentKi + 22);
        popups.push({ target: 'player', text: `GUARD ${Math.round(rolled * 100)}%`, color: '#34d399' });
        popups.push({ target: 'player', text: '+22 KI', color: '#38bdf8' });
        state.log.push({
          turn: state.turn,
          actor: 'player',
          text: `${tech.name}! High-roll guard (${Math.round(rolled * 100)}% block, +22 Ki).`,
        });
        break;
      }
      case 'second_wind': {
        isDefensiveTech = true;
        const heal = Math.round(player.maxHp * 0.35);
        player.currentHp = Math.min(player.maxHp, player.currentHp + heal);
        player.buffs.speedDebuffPct = 0;
        player.buffs.speedDebuffTurns = 0;
        popups.push({ target: 'player', text: `+${heal} HP`, color: '#34d399' });
        state.log.push({
          turn: state.turn,
          actor: 'player',
          text: `${tech.name} restores +${heal} HP and cleanses debuffs!`,
        });
        break;
      }
      case 'unbreakable_bastion': {
        isDefensiveTech = true;
        player.buffs.reflectBlockedPct = 0.55;
        player.buffs.reflectTurns = 2;
        player.isGuarding = true;
        player.buffs.activeGuardBlockPct = pDerived.maxBlockPct;
        popups.push({ target: 'player', text: 'REFLECT 55%', color: '#2dd4bf' });
        state.log.push({
          turn: state.turn,
          actor: 'player',
          text: `${tech.name} active! Reflects 55% of blocked damage for 2 turns.`,
        });
        break;
      }
      case 'crit_mult_boost': {
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
          critMultOverride: CRIT_MULT_CAP,
          label: tech.name,
        });
        break;
      }
      case 'deep_meditation': {
        isDefensiveTech = true;
        player.buffs.deepMeditationTurnsLeft = 2;
        popups.push({ target: 'player', text: 'MEDITATING (2T)', color: '#c084fc' });
        state.log.push({
          turn: state.turn,
          actor: 'player',
          text: `${player.name} begins ${tech.name}! Vulnerable for 2 consecutive turns to refill 100% Ki & guarantee next Crit.`,
        });
        break;
      }
      case 'nova_beam': {
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
          critChanceBonus: 0.15,
          label: tech.name,
        });
        break;
      }
      case 'supernova_overload': {
        const extraKi = player.currentKi;
        player.currentKi = 0;
        const scale = 1 + extraKi * 0.02;
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier * scale,
          label: `${tech.name} (+${extraKi} extra Ki)`,
        });
        break;
      }
      case 'twin_breaker': {
        for (let i = 0; i < 2 && state.outcome === 'ongoing'; i++) {
          runHit({
            rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
            shatterGuard: i === 0,
            label: `${tech.name} (${i + 1}/2)`,
          });
        }
        break;
      }
      case 'speed_debuff': {
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
          label: tech.name,
        });
        if (state.outcome === 'ongoing') {
          enemy.buffs.speedDebuffPct = 0.2;
          enemy.buffs.speedDebuffTurns = 2;
          popups.push({ target: 'enemy', text: '-20% SPD (2T)', color: '#fbbf24' });
          state.log.push({
            turn: state.turn,
            actor: 'player',
            text: `${enemy.name}'s Attack Speed reduced by 20% for 2 turns!`,
          });
        }
        break;
      }
      case 'squadron_volley': {
        for (let i = 0; i < 3 && state.outcome === 'ongoing'; i++) {
          runHit({
            rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
            onCritKiRefund: 10,
            label: `${tech.name} (${i + 1}/3)`,
          });
        }
        break;
      }
      case 'royal_nova': {
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
          critChanceBonus: 0.15,
          label: tech.name,
        });
        break;
      }
      case 'collapse_supernova': {
        runHit({
          rawDamage: pDerived.baseMeleeDmg * tech.powerMultiplier,
          label: tech.name,
        });
        const recoil = Math.max(1, Math.round(player.maxHp * 0.2));
        player.currentHp = Math.max(0, player.currentHp - recoil);
        popups.push({ target: 'player', text: `-${recoil} RECOIL`, color: '#f97316' });
        state.log.push({
          turn: state.turn,
          actor: 'system',
          text: `Collapse Supernova recoil inflicts ${recoil} self-damage!`,
        });
        if (player.currentHp <= 0) {
          state.outcome = 'defeat';
          state.defeatReason = 'recoil';
          state.log.push({
            turn: state.turn,
            actor: 'system',
            text: `${player.name} collapsed from self-recoil!`,
          });
        }
        break;
      }
    }

    if (usedFocus) {
      player.buffs.focusBonusPct = 0;
    }
    state.tookActionThisTurn = true;
    state.attacksUsedThisTurn = usedFocus ? 1 : 0;

    return finishWithEnemyBeat({
      id: `${state.battleId}_t${turnNum}_tech_${tech.id}`,
      actor: 'player',
      actionKind: 'technique',
      title: tech.name,
      subtitle:
        usedFocus && focusMult > 1
          ? `Focused +${Math.round((focusMult - 1) * 100)}%`
          : undefined,
      playerAnim: isDefensiveTech ? 'guard' : 'beam',
      enemyAnim: anyLanded ? 'hit' : 'idle',
      ...(usedFocus
        ? {
            beamColor: tech.beamColor,
            beamCoreColor: tech.beamCoreColor,
            beamDirection: 'player_to_enemy' as const,
            beamLabel: tech.shortName,
          }
        : {}),
      popups,
      stateAfter: cloneState(state),
    });
  }

  return { ok: false, error: 'Unsupported combat action.' };
}

export function executePlayerAction(
  prev: ActiveBattleState,
  action: CombatActionInput,
  rng: () => number = Math.random
):
  | { ok: true; state: ActiveBattleState; beats: CombatBeat[] }
  | { ok: false; error: string } {
  return executeCombatRound(prev, action, rng);
}

export function resolveBattleSettlement(
  state: ActiveBattleState
): CombatResolutionSummary {
  const outcome = state.outcome === 'victory' ? 'victory' : 'defeat';
  const isReplay = Boolean(state.isReplay);
  const emboldenedRefund = outcome === 'victory' && state.encounterType === 'procedural';

  let bpSpent = state.bpSpent;
  let nextBp = state.startingBp;
  if (isReplay) {
    bpSpent = 0;
    nextBp = state.startingBp;
  } else if (emboldenedRefund) {
    nextBp = state.startingBp;
  } else {
    nextBp = Math.max(0, state.startingBp - state.bpSpent);
  }

  let zeniDelta = 0;
  let zeniLost = 0;
  if (state.encounterType === 'procedural' && state.isBandit) {
    if (outcome === 'victory') {
      zeniDelta = state.banditPurseZeni;
    } else {
      zeniLost = state.startingZeni;
      zeniDelta = -zeniLost;
    }
  }

  const nextZeni = Math.max(0, state.startingZeni + zeniDelta);

  return {
    outcome,
    defeatReason: outcome === 'defeat' ? state.defeatReason : undefined,
    encounterType: state.encounterType,
    isReplay,
    emboldenedRefund,
    bpSpent,
    bpDelta: nextBp - state.startingBp,
    nextBp,
    zeniDelta,
    zeniLost,
    nextZeni,
    prStacksCleared: state.player.prSurgeStacks,
    turnsTaken: state.turn,
  };
}
