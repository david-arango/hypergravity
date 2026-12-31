import { FighterProfile, LineageId } from '../types/game';
import { sanitizeForFirestore } from './battlePersistence';

export const FIGHTER_PROFILE_KEYS = [
  'schemaVersion',
  'uid',
  'name',
  'lineage',
  'appearance',
  'level',
  'currentXp',
  'totalXpEarned',
  'peakLevel',
  'powerLevel',
  'attributes',
  'activeEquipmentId',
  'unlockedEquipment',
  'unlockedScars',
  'unlockedAuras',
  'battlePoints',
  'zeni',
  'recoveryBeans',
  'weeklyTarget',
  'pendingWeeklyTarget',
  'streakActive',
  'streakWeeks',
  'workoutsThisWeek',
  'currentWeekKey',
  'cardioXpToday',
  'mobilityXpToday',
  'workingSetsToday',
  'lastWorkoutDayKey',
  'zenkaiActive',
  'activeFormIndex',
  'prSurgeStacks',
  'weeklyBoard',
  'activeEncounters',
  'capsuleShop',
  'activeBattle',
  'equippedMoves',
  'unlockedCosmetics',
  'unlockedMoves',
  'defeatedBossIds',
  'unitWeight',
  'unitDistance',
  'soundMuted',
  'lastWorkoutAtMs',
  'decayAppliedAtMs',
  'decayTicksApplied',
  'decayFreezeUntilMs',
  'createdAt',
  'updatedAt',
] as const;

export const APPEARANCE_KEYS = [
  'bodyFrame',
  'skinColor',
  'hairStyle',
  'hairColor',
  'eyeStyle',
  'eyeColor',
  'scarStyle',
  'tailEnabled',
  'topId',
  'bottomId',
  'bootsId',
  'accessoryId',
  'auraColor',
  'auraPresetId',
  'scouterColor',
] as const;

const VALID_LINEAGES: ReadonlySet<string> = new Set<LineageId>([
  'primal',
  'cyber',
  'veridian',
  'frost',
]);
const VALID_STARTER_AURAS: ReadonlySet<string> = new Set([
  'aura_amber',
  'aura_cyan',
  'aura_emerald',
  'aura_frost',
]);
const VALID_RARITIES: ReadonlySet<string> = new Set([
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
]);
const VALID_SHOP_KINDS: ReadonlySet<string> = new Set(['equipment', 'cosmetic']);
const VALID_UNIT_WEIGHTS: ReadonlySet<string> = new Set(['lbs', 'kg']);
const VALID_UNIT_DISTANCES: ReadonlySet<string> = new Set(['mi', 'km']);

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const APPEARANCE_ID_RE = /^[a-zA-Z0-9_-]{1,50}$/;
const ISO_WEEK_RE = /^[0-9]{4}-W(0[1-9]|[1-4][0-9]|5[0-3])$/;
const ISO_TIMESTAMP_RE =
  /^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]([.][0-9]{1,9})?(Z|[+-]([01][0-9]|2[0-3]):[0-5][0-9])$/;
const FIGHTER_NAME_RE = /^.{1,40}$/;
const OFFER_SLOT_OR_ITEM_RE = /^.{1,80}$/;
const OFFER_NAME_RE = /^.{1,100}$/;

export interface FighterForgeValidationResult {
  ok: boolean;
  errors: string[];
  sanitized: FighterProfile;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function hasExactKeys(obj: Record<string, unknown>, expected: readonly string[]): boolean {
  const keys = Object.keys(obj);
  if (keys.length !== expected.length) return false;
  const expectedSet = new Set(expected);
  return keys.every((k) => expectedSet.has(k));
}

function isNonNegativeInt(val: unknown): val is number {
  return typeof val === 'number' && Number.isInteger(val) && val >= 0;
}

function isValidIsoTimestamp(val: unknown): boolean {
  return typeof val === 'string' && val.length >= 20 && val.length <= 35 && ISO_TIMESTAMP_RE.test(val);
}

/**
 * Validates a fighter creation payload against the exact invariants enforced by
 * `isValidFighterCreate` in `firestore.rules`.
 */
export function validateFighterCreatePayload(
  fighter: FighterProfile
): FighterForgeValidationResult {
  const sanitized = sanitizeForFirestore(fighter);
  const errors: string[] = [];
  const d: unknown = sanitized;

  if (!isPlainObject(d)) {
    return { ok: false, errors: ['Fighter payload must be a plain object.'], sanitized };
  }

  if (!hasExactKeys(d, FIGHTER_PROFILE_KEYS)) {
    const actualKeys = new Set(Object.keys(d));
    const expectedSet = new Set<string>(FIGHTER_PROFILE_KEYS);
    const missing = FIGHTER_PROFILE_KEYS.filter((k) => !actualKeys.has(k));
    const extra = Object.keys(d).filter((k) => !expectedSet.has(k));
    errors.push(
      `Fighter payload must contain the exact ${FIGHTER_PROFILE_KEYS.length} keys (got ${actualKeys.size}; missing: [${missing.join(', ')}]; extra: [${extra.join(', ')}]).`
    );
  }

  if (d.schemaVersion !== 2 || !Number.isInteger(d.schemaVersion)) {
    errors.push('schemaVersion must be integer 2.');
  }
  if (typeof d.uid !== 'string' || d.uid.length < 1 || d.uid.length > 128) {
    errors.push('uid must be a non-empty string up to 128 chars.');
  }
  if (typeof d.name !== 'string' || !FIGHTER_NAME_RE.test(d.name)) {
    errors.push('name must be 1–40 single-line characters.');
  }
  if (typeof d.lineage !== 'string' || !VALID_LINEAGES.has(d.lineage)) {
    errors.push('lineage must be one of primal, cyber, veridian, frost.');
  }

  // Appearance (15 keys)
  if (!isPlainObject(d.appearance) || !hasExactKeys(d.appearance, APPEARANCE_KEYS)) {
    errors.push(`appearance must be a map with the exact ${APPEARANCE_KEYS.length} keys.`);
  } else {
    const a = d.appearance;
    if (a.bodyFrame !== 'masc' && a.bodyFrame !== 'fem') {
      errors.push('appearance.bodyFrame must be masc or fem.');
    }
    if (typeof a.tailEnabled !== 'boolean') {
      errors.push('appearance.tailEnabled must be a boolean.');
    }
    for (const key of ['skinColor', 'hairColor', 'eyeColor', 'auraColor', 'scouterColor'] as const) {
      if (typeof a[key] !== 'string' || !HEX_COLOR_RE.test(a[key])) {
        errors.push(`appearance.${key} must be a 6-digit hex color.`);
      }
    }
    for (const key of [
      'hairStyle',
      'eyeStyle',
      'scarStyle',
      'topId',
      'bottomId',
      'bootsId',
      'accessoryId',
      'auraPresetId',
    ] as const) {
      if (typeof a[key] !== 'string' || !APPEARANCE_ID_RE.test(a[key])) {
        errors.push(`appearance.${key} must match /^[a-zA-Z0-9_-]{1,50}$/.`);
      }
    }
  }

  // Starter unlocks & moves
  if (
    !Array.isArray(d.unlockedScars) ||
    d.unlockedScars.length !== 1 ||
    d.unlockedScars[0] !== 'none'
  ) {
    errors.push('unlockedScars must be ["none"].');
  }
  if (
    !Array.isArray(d.unlockedAuras) ||
    d.unlockedAuras.length !== 1 ||
    typeof d.unlockedAuras[0] !== 'string' ||
    !VALID_STARTER_AURAS.has(d.unlockedAuras[0])
  ) {
    errors.push('unlockedAuras must contain exactly one valid starter aura ID.');
  }
  if (
    !Array.isArray(d.unlockedMoves) ||
    d.unlockedMoves.length !== 1 ||
    typeof d.unlockedMoves[0] !== 'string' ||
    d.unlockedMoves[0].length < 1 ||
    d.unlockedMoves[0].length > 80
  ) {
    errors.push('unlockedMoves must contain exactly one valid starter move ID (1–80 chars).');
  }
  if (
    !Array.isArray(d.equippedMoves) ||
    !Array.isArray(d.unlockedMoves) ||
    d.equippedMoves.length !== d.unlockedMoves.length ||
    d.equippedMoves.some((m, i) => m !== (d.unlockedMoves as unknown[])[i])
  ) {
    errors.push('equippedMoves must match unlockedMoves on create.');
  }
  if (
    !Array.isArray(d.unlockedCosmetics) ||
    d.unlockedCosmetics.length > 20 ||
    d.unlockedCosmetics.some((c) => typeof c !== 'string') ||
    (d.unlockedCosmetics.length > 0 && d.unlockedCosmetics.join(',').length > 1000)
  ) {
    errors.push('unlockedCosmetics must be a string list of at most 20 items (<= 1000 bytes joined).');
  }

  // Weekly target & week/day keys
  if (
    typeof d.weeklyTarget !== 'number' ||
    !Number.isInteger(d.weeklyTarget) ||
    d.weeklyTarget < 2 ||
    d.weeklyTarget > 6
  ) {
    errors.push('weeklyTarget must be an integer between 2 and 6.');
  }
  if (typeof d.currentWeekKey !== 'string' || !ISO_WEEK_RE.test(d.currentWeekKey)) {
    errors.push('currentWeekKey must match ISO week format YYYY-Www.');
  }
  if (d.lastWorkoutDayKey !== '') {
    errors.push('lastWorkoutDayKey must be empty string on create.');
  }

  // Weekly board
  if (
    !isPlainObject(d.weeklyBoard) ||
    !hasExactKeys(d.weeklyBoard, ['weekKey', 'targetSlots', 'unlockedSlots'])
  ) {
    errors.push('weeklyBoard must contain exact keys weekKey, targetSlots, unlockedSlots.');
  } else {
    if (d.weeklyBoard.weekKey !== d.currentWeekKey) {
      errors.push('weeklyBoard.weekKey must match currentWeekKey.');
    }
    if (
      typeof d.weeklyBoard.targetSlots !== 'number' ||
      !Number.isInteger(d.weeklyBoard.targetSlots) ||
      d.weeklyBoard.targetSlots !== d.weeklyTarget
    ) {
      errors.push('weeklyBoard.targetSlots must equal weeklyTarget.');
    }
    if (d.weeklyBoard.unlockedSlots !== 0) {
      errors.push('weeklyBoard.unlockedSlots must be 0 on create.');
    }
  }

  // Capsule shop
  if (d.capsuleShop !== null) {
    if (
      !isPlainObject(d.capsuleShop) ||
      !hasExactKeys(d.capsuleShop, ['weekKey', 'offers'])
    ) {
      errors.push('capsuleShop must be null or a map with exact keys weekKey, offers.');
    } else {
      if (
        typeof d.capsuleShop.weekKey !== 'string' ||
        !ISO_WEEK_RE.test(d.capsuleShop.weekKey)
      ) {
        errors.push('capsuleShop.weekKey must match ISO week format YYYY-Www.');
      }
      if (!Array.isArray(d.capsuleShop.offers) || d.capsuleShop.offers.length > 10) {
        errors.push('capsuleShop.offers must be a list of at most 10 offers.');
      } else {
        d.capsuleShop.offers.forEach((offer, idx) => {
          if (
            !isPlainObject(offer) ||
            !hasExactKeys(offer, [
              'slotId',
              'kind',
              'itemId',
              'name',
              'rarity',
              'basePriceZeni',
              'purchased',
            ])
          ) {
            errors.push(`capsuleShop.offers[${idx}] must have the exact 7 offer keys.`);
            return;
          }
          if (typeof offer.slotId !== 'string' || !OFFER_SLOT_OR_ITEM_RE.test(offer.slotId)) {
            errors.push(`capsuleShop.offers[${idx}].slotId must be 1–80 chars.`);
          }
          if (typeof offer.kind !== 'string' || !VALID_SHOP_KINDS.has(offer.kind)) {
            errors.push(`capsuleShop.offers[${idx}].kind must be equipment or cosmetic.`);
          }
          if (typeof offer.itemId !== 'string' || !OFFER_SLOT_OR_ITEM_RE.test(offer.itemId)) {
            errors.push(`capsuleShop.offers[${idx}].itemId must be 1–80 chars.`);
          }
          if (typeof offer.name !== 'string' || !OFFER_NAME_RE.test(offer.name)) {
            errors.push(`capsuleShop.offers[${idx}].name must be 1–100 chars.`);
          }
          if (typeof offer.rarity !== 'string' || !VALID_RARITIES.has(offer.rarity)) {
            errors.push(`capsuleShop.offers[${idx}].rarity is invalid.`);
          }
          if (
            typeof offer.basePriceZeni !== 'number' ||
            !Number.isInteger(offer.basePriceZeni) ||
            offer.basePriceZeni < 0 ||
            offer.basePriceZeni > 100000
          ) {
            errors.push(`capsuleShop.offers[${idx}].basePriceZeni must be an integer 0..100000.`);
          }
          if (typeof offer.purchased !== 'boolean') {
            errors.push(`capsuleShop.offers[${idx}].purchased must be a boolean.`);
          }
        });
      }
    }
  }

  // Preferences & timestamps
  if (typeof d.unitWeight !== 'string' || !VALID_UNIT_WEIGHTS.has(d.unitWeight)) {
    errors.push('unitWeight must be lbs or kg.');
  }
  if (typeof d.unitDistance !== 'string' || !VALID_UNIT_DISTANCES.has(d.unitDistance)) {
    errors.push('unitDistance must be mi or km.');
  }
  if (typeof d.soundMuted !== 'boolean') {
    errors.push('soundMuted must be a boolean.');
  }
  if (!isNonNegativeInt(d.lastWorkoutAtMs)) {
    errors.push('lastWorkoutAtMs must be a non-negative integer.');
  }
  if (!isNonNegativeInt(d.decayAppliedAtMs)) {
    errors.push('decayAppliedAtMs must be a non-negative integer.');
  }
  if (!isValidIsoTimestamp(d.createdAt)) {
    errors.push('createdAt must be a valid ISO-8601 timestamp string.');
  }
  if (!isValidIsoTimestamp(d.updatedAt)) {
    errors.push('updatedAt must be a valid ISO-8601 timestamp string.');
  }

  // Starter progression values
  if (
    typeof d.powerLevel !== 'number' ||
    !Number.isFinite(d.powerLevel) ||
    d.powerLevel < 0 ||
    d.powerLevel > 1000
  ) {
    errors.push('powerLevel must be a finite number between 0 and 1000.');
  }

  if (
    !isPlainObject(d.attributes) ||
    !hasExactKeys(d.attributes, ['str', 'spd', 'end', 'ki'])
  ) {
    errors.push('attributes must contain exact keys str, spd, end, ki.');
  } else {
    for (const stat of ['str', 'spd', 'end', 'ki'] as const) {
      const entry = d.attributes[stat];
      if (
        !isPlainObject(entry) ||
        !hasExactKeys(entry, ['level', 'currentXp', 'peakLevel']) ||
        entry.level !== 1 ||
        entry.currentXp !== 0 ||
        entry.peakLevel !== 1
      ) {
        errors.push(`attributes.${stat} must be { level: 1, currentXp: 0, peakLevel: 1 }.`);
      }
    }
  }

  const exactStarterValues: ReadonlyArray<[keyof FighterProfile, unknown]> = [
    ['level', 1],
    ['peakLevel', 1],
    ['currentXp', 0],
    ['totalXpEarned', 0],
    ['battlePoints', 0],
    ['zeni', 0],
    ['recoveryBeans', 0],
    ['streakActive', false],
    ['streakWeeks', 0],
    ['workoutsThisWeek', 0],
    ['cardioXpToday', 0],
    ['mobilityXpToday', 0],
    ['workingSetsToday', 0],
    ['zenkaiActive', false],
    ['activeFormIndex', 0],
    ['prSurgeStacks', 0],
    ['decayTicksApplied', 0],
    ['decayFreezeUntilMs', 0],
    ['activeEquipmentId', null],
    ['pendingWeeklyTarget', null],
    ['activeBattle', null],
  ];
  for (const [key, expected] of exactStarterValues) {
    if (d[key] !== expected) {
      errors.push(`${key} must be ${JSON.stringify(expected)} on create.`);
    }
  }

  for (const key of ['unlockedEquipment', 'activeEncounters', 'defeatedBossIds'] as const) {
    if (!Array.isArray(d[key]) || d[key].length !== 0) {
      errors.push(`${key} must be empty on create.`);
    }
  }

  return { ok: errors.length === 0, errors, sanitized };
}

/**
 * Validates and returns a Firestore-safe fighter creation payload, throwing a
 * descriptive error if any rule invariant is violated.
 */
export function assertValidFighterCreatePayload(fighter: FighterProfile): FighterProfile {
  const result = validateFighterCreatePayload(fighter);
  if (!result.ok) {
    throw new Error(`Invalid fighter create payload: ${result.errors.join(' ')}`);
  }
  return result.sanitized;
}
