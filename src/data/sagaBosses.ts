import { SagaBoss } from '../types/game';
import { getCosmeticById } from './cosmeticsCatalog';
import { getBossSignatureEquipment } from './equipmentCatalog';
import { getTechniqueById } from './techniquesCatalog';

export const SAGA_NAME = 'The Orbital Vanguard Saga';

function cosmeticName(id: string, fallback: string): string {
  return getCosmeticById(id)?.name ?? fallback;
}

function techName(id: string, fallback: string): string {
  return getTechniqueById(id)?.name ?? fallback;
}

function equipName(bossId: string, fallback: string): string {
  return getBossSignatureEquipment(bossId)?.name ?? fallback;
}

function equipId(bossId: string, fallback: string): string {
  return getBossSignatureEquipment(bossId)?.id ?? fallback;
}

export const SAGA_BOSSES: SagaBoss[] = [
  {
    id: 'boss_radok',
    order: 1,
    sagaName: SAGA_NAME,
    name: 'Pod Recon Radok',
    title: 'Scout Enforcer',
    description:
      'Long-maned vanguard scout tracking high energy spikes from orbit. Relies on reckless twin-palm blasts and arrogant rushes.',
    archetype: 'speedster',
    recommendedWorkouts: 2,
    recommendedLevel: 2,
    minBpGate: 200,
    powerLevelDisplay: 1200,
    attributes: { str: 3, spd: 4, end: 2, ki: 2 },
    roll1ZeniReward: 200,
    droppedCosmeticId: 'acc_scouter_emerald',
    droppedCosmeticName: cosmeticName('acc_scouter_emerald', 'Emerald Scouter'),
    droppedEquipmentId: equipId('boss_radok', 'eq_boss_radok_thrusters'),
    droppedEquipmentName: equipName('boss_radok', 'Radok Scout Thrusters'),
    droppedMoveId: 'tech_twin_breaker_barrage',
    droppedMoveName: techName('tech_twin_breaker_barrage', 'Twin Breaker Barrage'),
    themeColor: '#10b981',
    accentColor: '#34d399',
    intents: [
      {
        type: 'assault',
        label: 'Pod Lunge',
        damageMultiplier: 1.0,
        telegraphText: 'Radok drops low and kicks up gravel for a straight rush.',
      },
      {
        type: 'barrage',
        label: 'Scatter Knuckle',
        damageMultiplier: 1.15,
        telegraphText: 'Flares rapid emerald sparks from both gauntlets.',
      },
      {
        type: 'fortify',
        label: 'Scouter Lock',
        damageMultiplier: 0,
        guardBonus: 0.3,
        telegraphText: 'Calibrates emerald lens and crosses gauntlets in a tight brace.',
      },
      {
        type: 'heavy',
        label: 'Crater Slam',
        damageMultiplier: 1.38,
        telegraphText: 'Winds up a crushing, ground-shaking haymaker.',
      },
      {
        type: 'ultimate',
        label: 'Double Sunday',
        damageMultiplier: 1.72,
        telegraphText: 'Splitting twin emerald energy spheres flare violently at his hips.',
      },
    ],
  },
  {
    id: 'boss_nappor',
    order: 2,
    sagaName: SAGA_NAME,
    name: 'Bio-Brute Nappor',
    title: 'Shock Siegebreaker',
    description:
      'Towering armored juggernaut built to shatter fortresses with seismic shockwaves and crushing overhead slams.',
    archetype: 'bruiser',
    recommendedWorkouts: 3,
    recommendedLevel: 6,
    minBpGate: 300,
    powerLevelDisplay: 4000,
    attributes: { str: 9, spd: 5, end: 8, ki: 5 },
    modifiers: ['iron_shell'],
    roll1ZeniReward: 350,
    droppedCosmeticId: 'top_vanguard_armor',
    droppedCosmeticName: cosmeticName('top_vanguard_armor', 'Vanguard Armor'),
    droppedEquipmentId: equipId('boss_nappor', 'eq_boss_nappor_gauntlets'),
    droppedEquipmentName: equipName('boss_nappor', 'Nappor Siege Gauntlets'),
    droppedMoveId: 'tech_seismic_crater_wave',
    droppedMoveName: techName('tech_seismic_crater_wave', 'Seismic Crater Wave'),
    themeColor: '#f97316',
    accentColor: '#fbbf24',
    intents: [
      {
        type: 'heavy',
        label: 'Armored Clothesline',
        damageMultiplier: 1.32,
        telegraphText: 'Nappor lowers his brass pauldrons to plow straight through.',
      },
      {
        type: 'assault',
        label: 'Vanguard Crush',
        damageMultiplier: 1.0,
        telegraphText: 'Advances with steady, bone-rattling stomps.',
      },
      {
        type: 'fortify',
        label: 'Iron Plating',
        damageMultiplier: 0,
        guardBonus: 0.35,
        telegraphText: 'Locks heavy siege armor plates together into a fortified stance.',
      },
      {
        type: 'barrage',
        label: 'Rubble Storm',
        damageMultiplier: 1.2,
        telegraphText: 'Rips jagged stone slabs from the floor in a violent volley.',
      },
      {
        type: 'ultimate',
        label: 'Seismic Breaker',
        damageMultiplier: 1.78,
        telegraphText: 'Raises two blazing fingers as the arena floor cracks and ignites amber.',
      },
    ],
  },
  {
    id: 'boss_ginyar',
    order: 3,
    sagaName: SAGA_NAME,
    name: 'Captain Ginyar',
    title: 'Spec-Ops Commander',
    description:
      'Decorated elite captain with horned bio-plating, disciplined strike choreography, and searing crimson cannon fire.',
    archetype: 'speedster',
    recommendedWorkouts: 4,
    recommendedLevel: 12,
    minBpGate: 400,
    powerLevelDisplay: 12000,
    attributes: { str: 12, spd: 16, end: 11, ki: 13 },
    modifiers: ['overclocked_reflexes'],
    roll1ZeniReward: 500,
    droppedCosmeticId: 'acc_scouter_elite',
    droppedCosmeticName: cosmeticName('acc_scouter_elite', 'Elite Scouter'),
    droppedEquipmentId: equipId('boss_ginyar', 'eq_boss_ginyar_core'),
    droppedEquipmentName: equipName('boss_ginyar', 'Ginyar Scouter Core'),
    droppedMoveId: 'tech_elite_squadron_cannon',
    droppedMoveName: techName('tech_elite_squadron_cannon', 'Elite Squadron Cannon'),
    themeColor: '#ef4444',
    accentColor: '#fb923c',
    intents: [
      {
        type: 'assault',
        label: 'Form Check Jab',
        damageMultiplier: 1.0,
        telegraphText: 'Snaps into a theatrical stance before lunging forward.',
      },
      {
        type: 'fortify',
        label: 'Squad Formation',
        damageMultiplier: 0,
        guardBonus: 0.32,
        telegraphText: 'Projects a disciplined tactical guard aura across his stance.',
      },
      {
        type: 'barrage',
        label: 'Crimson Flurry',
        damageMultiplier: 1.24,
        telegraphText: 'Feints left and right, priming a multi-hit combo.',
      },
      {
        type: 'heavy',
        label: 'Horned Blitz',
        damageMultiplier: 1.4,
        telegraphText: 'Scouter locks target velocity for a piercing drive kick.',
      },
      {
        type: 'ultimate',
        label: 'Milky Cannon',
        damageMultiplier: 1.85,
        telegraphText: 'A blinding molten-crimson orb spirals rapidly above Ginyar’s palm.',
      },
    ],
  },
  {
    id: 'boss_vex',
    order: 4,
    sagaName: SAGA_NAME,
    name: 'Elite Prince Vex',
    title: 'Exiled Aristocrat',
    description:
      'Relentless royal prodigy wielding razor-sharp combo pressure and devastating high-angle artillery beams.',
    archetype: 'ki_caster',
    recommendedWorkouts: 5,
    recommendedLevel: 18,
    minBpGate: 500,
    powerLevelDisplay: 22000,
    attributes: { str: 20, spd: 18, end: 17, ki: 21 },
    modifiers: ['ruthless_precision'],
    roll1ZeniReward: 750,
    droppedCosmeticId: 'top_royal_suit',
    droppedCosmeticName: cosmeticName('top_royal_suit', 'Royal Battle Suit'),
    droppedEquipmentId: equipId('boss_vex', 'eq_boss_vex_bracers'),
    droppedEquipmentName: equipName('boss_vex', 'Vex Royal Overdrive Bracers'),
    droppedMoveId: 'tech_royal_nova_blast',
    droppedMoveName: techName('tech_royal_nova_blast', 'Royal Nova Blast'),
    themeColor: '#0284c7',
    accentColor: '#fbbf24',
    intents: [
      {
        type: 'barrage',
        label: 'Royal Volley',
        damageMultiplier: 1.22,
        telegraphText: 'Vex sneers and unleashes crackling sky-blue darts.',
      },
      {
        type: 'assault',
        label: 'Prince Rush',
        damageMultiplier: 1.05,
        telegraphText: 'Vanishes behind an afterimage, closing distance instantly.',
      },
      {
        type: 'heavy',
        label: 'Sovereign Knee',
        damageMultiplier: 1.44,
        telegraphText: 'Soars upward to dive with crushing royal momentum.',
      },
      {
        type: 'fortify',
        label: 'Pride Barrier',
        damageMultiplier: 0,
        guardBonus: 0.36,
        telegraphText: 'Flares a dense gold-cobalt aura to shrug off incoming blows.',
      },
      {
        type: 'ultimate',
        label: 'Galick Nova',
        damageMultiplier: 1.9,
        telegraphText: 'Arches back in full overdrive—massive cobalt-gold beam incoming.',
      },
    ],
  },
  {
    id: 'boss_zeroth',
    order: 5,
    sagaName: SAGA_NAME,
    name: 'Lord Zeroth — First Form',
    title: 'Orbital Tyrant',
    description:
      'Supreme fleet ruler hovering aboard a brass war-pod. Calm, ruthless, and armed with star-crushing solar spheres.',
    archetype: 'tank',
    recommendedWorkouts: 6,
    recommendedLevel: 26,
    minBpGate: 600,
    powerLevelDisplay: 53000,
    attributes: { str: 26, spd: 24, end: 30, ki: 29 },
    modifiers: ['iron_shell', 'berserker_tempo'],
    roll1ZeniReward: 1000,
    droppedCosmeticId: 'acc_weighted_cape',
    droppedCosmeticName: cosmeticName('acc_weighted_cape', 'Weighted Cape'),
    droppedEquipmentId: equipId('boss_zeroth', 'eq_boss_zeroth_singularity'),
    droppedEquipmentName: equipName('boss_zeroth', 'Zeroth Singularity Core'),
    droppedMoveId: 'tech_collapse_supernova',
    droppedMoveName: techName('tech_collapse_supernova', 'Collapse Supernova'),
    themeColor: '#eab308',
    accentColor: '#ef4444',
    intents: [
      {
        type: 'assault',
        label: 'Death Lash',
        damageMultiplier: 1.08,
        telegraphText: 'His armored tail coils sharply below the hover pod.',
      },
      {
        type: 'heavy',
        label: 'Piercing Beam',
        damageMultiplier: 1.46,
        telegraphText: 'Raises a single glowing fingertip directly at your chest.',
      },
      {
        type: 'fortify',
        label: 'Orbital Aegis',
        damageMultiplier: 0,
        guardBonus: 0.38,
        telegraphText: 'Hover pod plates seal around Zeroth in gleaming brass energy.',
      },
      {
        type: 'barrage',
        label: 'Starfall Salvo',
        damageMultiplier: 1.28,
        telegraphText: 'Crimson micro-bolts erupt from every angle around his throne.',
      },
      {
        type: 'ultimate',
        label: 'Supernova Sphere',
        damageMultiplier: 1.98,
        telegraphText: 'A miniature roaring sun blooms violently above Zeroth’s fingertip.',
      },
    ],
  },
];

export function getBossById(id: string): SagaBoss | undefined {
  return SAGA_BOSSES.find((boss) => boss.id === id);
}
