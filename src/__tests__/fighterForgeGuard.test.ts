import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  COSMETICS_BY_SLOT,
  HAIR_COLOR_SWATCHES_BY_LINEAGE,
  SCAR_STYLES,
} from '../data/cosmeticsCatalog';
import {
  createInitialFighter,
  LINEAGES,
  LINEAGE_LIST,
  STARTER_APPEARANCE,
} from '../utils/progressionMath';
import {
  assertValidFighterCreatePayload,
  FIGHTER_PROFILE_KEYS,
  validateFighterCreatePayload,
} from '../utils/fighterForgeGuard';
import { FighterProfile } from '../types/game';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const APPEARANCE_ID_RE = /^[a-zA-Z0-9_-]{1,50}$/;

function makeValidFighter(overrides: Partial<FighterProfile> = {}): FighterProfile {
  return {
    ...createInitialFighter({
      uid: 'uid-test-forge-123',
      name: 'Kael',
      lineage: 'primal',
      appearance: STARTER_APPEARANCE.primal,
      weeklyTarget: 4,
      nowMs: 1_767_177_600_000,
    }),
    ...overrides,
  };
}

describe('fighterForgeGuard — valid starter payloads', () => {
  it('passes for every lineage and every weeklyTarget (2..6)', () => {
    for (const def of LINEAGE_LIST) {
      for (const weeklyTarget of [2, 3, 4, 5, 6]) {
        const fighter = createInitialFighter({
          uid: `uid-${def.id}-${weeklyTarget}`,
          name: `${def.shortName} Hero`,
          lineage: def.id,
          appearance: STARTER_APPEARANCE[def.id],
          weeklyTarget,
          nowMs: 1_767_177_600_000,
        });
        const res = validateFighterCreatePayload(fighter);
        expect(res.errors).toEqual([]);
        expect(res.ok).toBe(true);
        expect(Object.keys(res.sanitized)).toHaveLength(FIGHTER_PROFILE_KEYS.length);
      }
    }
  });

  it('passes with carried-over user preferences', () => {
    const fighter = createInitialFighter({
      uid: 'uid-prefs',
      name: 'Vex',
      lineage: 'cyber',
      appearance: STARTER_APPEARANCE.cyber,
      weeklyTarget: 3,
      unitWeight: 'kg',
      unitDistance: 'km',
      soundMuted: true,
      nowMs: 1_767_177_600_000,
    });
    const sanitized = assertValidFighterCreatePayload(fighter);
    expect(sanitized.unitWeight).toBe('kg');
    expect(sanitized.unitDistance).toBe('km');
    expect(sanitized.soundMuted).toBe(true);
  });

  it('sanitizes edge-case names (newlines, excess length, blank)', () => {
    const cases = [
      { input: 'Kael\nSon\r\nGoku', expected: 'Kael Son Goku' },
      { input: 'A'.repeat(65), expected: 'A'.repeat(40) },
      { input: '   \n\t  ', expected: 'Gravity Fighter' },
    ];
    for (const tc of cases) {
      const fighter = createInitialFighter({
        uid: 'uid-name-edge',
        name: tc.input,
        lineage: 'veridian',
        appearance: STARTER_APPEARANCE.veridian,
        weeklyTarget: 4,
        nowMs: 1_767_177_600_000,
      });
      expect(fighter.name).toBe(tc.expected);
      expect(validateFighterCreatePayload(fighter).ok).toBe(true);
    }
  });
});

describe('catalog & appearance compatibility with firestore.rules', () => {
  it('all starter appearances, lineage swatches, and cosmetics match rule regexes', () => {
    for (const def of LINEAGE_LIST) {
      const app = STARTER_APPEARANCE[def.id];
      for (const hex of [
        app.skinColor,
        app.hairColor,
        app.eyeColor,
        app.auraColor,
        app.scouterColor,
      ]) {
        expect(hex).toMatch(HEX_COLOR_RE);
      }
      for (const id of [
        app.hairStyle,
        app.eyeStyle,
        app.scarStyle,
        app.topId,
        app.bottomId,
        app.bootsId,
        app.accessoryId,
        app.auraPresetId,
      ]) {
        expect(id).toMatch(APPEARANCE_ID_RE);
      }

      for (const sw of def.skinOptions) expect(sw.hex).toMatch(HEX_COLOR_RE);
      for (const sw of def.eyeOptions) expect(sw.hex).toMatch(HEX_COLOR_RE);
      expect(def.defaultAuraPresetId).toMatch(APPEARANCE_ID_RE);
      expect(def.defaultAura).toMatch(HEX_COLOR_RE);
    }

    for (const swatches of Object.values(HAIR_COLOR_SWATCHES_BY_LINEAGE)) {
      for (const sw of swatches) {
        expect(sw.hex).toMatch(HEX_COLOR_RE);
      }
    }

    for (const scar of SCAR_STYLES) {
      expect(scar.id).toMatch(APPEARANCE_ID_RE);
    }

    for (const items of Object.values(COSMETICS_BY_SLOT)) {
      for (const item of items) {
        expect(item.id).toMatch(APPEARANCE_ID_RE);
      }
    }

    expect(Object.keys(LINEAGES)).toEqual(['primal', 'cyber', 'veridian', 'frost']);
  });
});

describe('fighterForgeGuard — negative validation tests', () => {
  it('rejects missing or extra top-level keys', () => {
    const missing = makeValidFighter() as unknown as Record<string, unknown>;
    delete missing.soundMuted;
    expect(validateFighterCreatePayload(missing as unknown as FighterProfile).ok).toBe(false);

    const extra = { ...makeValidFighter(), unexpectedField: 123 } as unknown as FighterProfile;
    expect(validateFighterCreatePayload(extra).ok).toBe(false);
    expect(() => assertValidFighterCreatePayload(extra)).toThrow(/Invalid fighter create payload/);
  });

  it('rejects tampered starter level, zeni, or battlePoints', () => {
    expect(validateFighterCreatePayload(makeValidFighter({ level: 2 })).ok).toBe(false);
    expect(validateFighterCreatePayload(makeValidFighter({ zeni: 100 })).ok).toBe(false);
    expect(validateFighterCreatePayload(makeValidFighter({ battlePoints: 50 })).ok).toBe(false);
  });

  it('rejects invalid hex color and invalid appearance ID', () => {
    const badHex = makeValidFighter({
      appearance: { ...STARTER_APPEARANCE.primal, skinColor: 'not-a-hex' },
    });
    expect(validateFighterCreatePayload(badHex).ok).toBe(false);

    const badId = makeValidFighter({
      appearance: { ...STARTER_APPEARANCE.primal, hairStyle: 'bad,id!' },
    });
    expect(validateFighterCreatePayload(badId).ok).toBe(false);
  });

  it('rejects tampered unlockedScars, unlockedMoves, and equippedMoves', () => {
    expect(
      validateFighterCreatePayload(makeValidFighter({ unlockedScars: ['none', 'scar_eye'] })).ok
    ).toBe(false);
    expect(
      validateFighterCreatePayload(
        makeValidFighter({ unlockedMoves: ['tech_1', 'tech_2'] })
      ).ok
    ).toBe(false);
    expect(
      validateFighterCreatePayload(makeValidFighter({ equippedMoves: ['other_tech'] })).ok
    ).toBe(false);
  });

  it('rejects invalid currentWeekKey, newline in name, and non-zero weeklyBoard.unlockedSlots', () => {
    expect(
      validateFighterCreatePayload(makeValidFighter({ currentWeekKey: '2026-W99' })).ok
    ).toBe(false);
    expect(
      validateFighterCreatePayload(makeValidFighter({ name: 'Bad\nName' })).ok
    ).toBe(false);
    const valid = makeValidFighter();
    expect(
      validateFighterCreatePayload(
        makeValidFighter({
          weeklyBoard: { ...valid.weeklyBoard, unlockedSlots: 1 },
        })
      ).ok
    ).toBe(false);
  });

  it('rejects capsuleShop offer with kind bean or extra key', () => {
    const valid = makeValidFighter();
    const withBeanOffer = makeValidFighter({
      capsuleShop: {
        weekKey: valid.currentWeekKey,
        offers: [
          {
            slotId: 'slot_1',
            kind: 'bean',
            itemId: 'recovery_bean',
            name: 'Recovery Bean',
            rarity: 'legendary',
            basePriceZeni: 500,
            purchased: false,
          },
        ],
      },
    });
    expect(validateFighterCreatePayload(withBeanOffer).ok).toBe(false);

    const withExtraOfferKey = makeValidFighter({
      capsuleShop: {
        weekKey: valid.currentWeekKey,
        offers: [
          {
            slotId: 'slot_1',
            kind: 'equipment',
            itemId: 'eq_1',
            name: 'Weighted Belt',
            rarity: 'common',
            basePriceZeni: 100,
            purchased: false,
            extra: true,
          } as unknown as NonNullable<FighterProfile['capsuleShop']>['offers'][number],
        ],
      },
    });
    expect(validateFighterCreatePayload(withExtraOfferKey).ok).toBe(false);
  });
});

describe('firestore.rules static audit invariants', () => {
  const rulesText = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');

  it('uses single-pass isValidFighterCreate and routeFighterUpdate on fighters', () => {
    expect(rulesText).toMatch(
      /allow create:\s*if isOwner\(userId\) && isValidFighterCreate\(request\.resource\.data, userId\);/
    );
    expect(rulesText).not.toMatch(/isFreshFighter\s*&&\s*isValidFighter/);
    expect(rulesText).toMatch(
      /allow update:\s*if isOwner\(userId\) && routeFighterUpdate\(request\.resource\.data, resource\.data\);/
    );
  });

  it('enforces 48-key fighter schema, denies list, and keeps default deny', () => {
    expect(rulesText).toMatch(/d\.size\(\)\s*==\s*48/);
    expect(rulesText).toMatch(/allow list:\s*if false;/);
    expect(rulesText).toMatch(
      /match \/\{document=\*\*\}\s*\{\s*allow read, write:\s*if false;\s*\}/
    );
  });

  it('blocks Recovery Beans from Capsule Shop offers', () => {
    expect(rulesText).toMatch(/o\.kind in \["equipment", "cosmetic"\]/);
    expect(rulesText).not.toMatch(/o\.kind in \["equipment", "cosmetic", "bean"\]/);
  });

  it('enforces tightened starter unlock invariants on create', () => {
    expect(rulesText).toMatch(/d\.unlockedScars == \["none"\]/);
    expect(rulesText).toMatch(/d\.equippedMoves == d\.unlockedMoves/);
  });
});
