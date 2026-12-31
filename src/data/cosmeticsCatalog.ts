import { CosmeticItem, CosmeticSlot, ItemRarity } from '../types/game';
import { RARITY_BASE_PRICES } from './equipmentCatalog';

export interface StyleOption {
  id: string;
  label: string;
  description: string;
  priceZeni?: number;
}

export interface ColorSwatch {
  id: string;
  name: string;
  hex: string;
}

export const SCAR_UNLOCK_PRICE_ZENI = 250;
export const BASE_AURA_UNLOCK_PRICE_ZENI = 200;
export const AURA_UNLOCK_PRICE_ZENI = 400;
export const RESTYLE_SESSION_FEE_ZENI = 300;
export const LINEAGE_SWITCH_FEE_ZENI = 3000;

export const BOSS_SOURCE_LABELS: Record<string, string> = {
  boss_radok: 'Radok',
  boss_nappor: 'Nappor',
  boss_ginyar: 'Captain Ginyar',
  boss_vex: 'Prince Vex',
  boss_zeroth: 'Lord Zeroth',
};

export const EYE_STYLES: StyleOption[] = [
  { id: 'fierce', label: 'Fierce', description: 'Sharp angled battle brows and intense gaze.' },
  { id: 'focused', label: 'Focused', description: 'Steady disciplined martial artist eyes.' },
  { id: 'stoic', label: 'Stoic', description: 'Cold calm stare with narrow upper lids.' },
  { id: 'sharp', label: 'Sharp', description: 'Sleek winged anime contour with tight pupils.' },
  { id: 'determined', label: 'Determined', description: 'Bold wide hero eyes blazing with resolve.' },
  { id: 'cyber_visor', label: 'Optic Visor', description: 'Glowing tactical targeting visor strip.' },
];

export const SCAR_STYLES: StyleOption[] = [
  { id: 'none', label: 'None', description: 'Clean unmarked battle visage.', priceZeni: 0 },
  { id: 'cheek_cross', label: 'Cheek Cross', description: 'Classic X-shaped scar across the cheek.', priceZeni: SCAR_UNLOCK_PRICE_ZENI },
  { id: 'brow_slash', label: 'Brow Slash', description: 'Vertical blade mark slicing one brow.', priceZeni: SCAR_UNLOCK_PRICE_ZENI },
  { id: 'x_scar', label: 'Jaw Clash', description: 'Rugged diagonal duel scar along the jaw.', priceZeni: SCAR_UNLOCK_PRICE_ZENI },
  { id: 'cyber_lines', label: 'Cyber Seams', description: 'Precision chassis panel lines along cheeks.', priceZeni: SCAR_UNLOCK_PRICE_ZENI },
  { id: 'battle_band', label: 'Warp Tape', description: 'Adhesive fighter bandage over the nose bridge.', priceZeni: SCAR_UNLOCK_PRICE_ZENI },
];

export const HAIR_COLOR_SWATCHES_BY_LINEAGE: Record<'primal' | 'cyber', ColorSwatch[]> = {
  primal: [
    { id: 'jet_black', name: 'Jet Black', hex: '#111827' },
    { id: 'dark_chestnut', name: 'Dark Chestnut', hex: '#4a2c1d' },
    { id: 'charcoal_ash', name: 'Charcoal Ash', hex: '#374151' },
    { id: 'crimson_flame', name: 'Crimson Flame', hex: '#b91c1c' },
    { id: 'burnt_auburn', name: 'Burnt Auburn', hex: '#9a3412' },
    { id: 'golden_ochre', name: 'Golden Ochre', hex: '#d97706' },
  ],
  cyber: [
    { id: 'electric_cyan', name: 'Electric Cyan', hex: '#00f0ff' },
    { id: 'neon_green', name: 'Neon Green', hex: '#39ff14' },
    { id: 'neon_red', name: 'Neon Red', hex: '#ff2442' },
    { id: 'neon_magenta', name: 'Neon Magenta', hex: '#ff2bd6' },
    { id: 'neon_violet', name: 'Neon Violet', hex: '#a855ff' },
    { id: 'neon_yellow', name: 'Neon Volt', hex: '#ffe600' },
  ],
};

export const HAIR_COLOR_SWATCHES: ColorSwatch[] = [
  ...HAIR_COLOR_SWATCHES_BY_LINEAGE.primal,
  ...HAIR_COLOR_SWATCHES_BY_LINEAGE.cyber,
];

export const SCOUTER_COLORS: ColorSwatch[] = [
  { id: 'emerald', name: 'Emerald', hex: '#10b981' },
  { id: 'crimson', name: 'Crimson', hex: '#ef4444' },
  { id: 'amber', name: 'Amber', hex: '#f59e0b' },
  { id: 'cyan', name: 'Cyan', hex: '#06b6d4' },
  { id: 'solar', name: 'Solar Gold', hex: '#facc15' },
];

export const COSMETIC_CATALOG: CosmeticItem[] = [
  // =====================================
  // LINEAGE CURATED HAIR / ANTENNAE / HORNS (16 = 4 per lineage, freely swappable)
  // =====================================
  // Primal (4 Hairstyles)
  { id: 'hair_primal_bald', slot: 'hair', lineageId: 'primal', name: 'Bald', description: 'Clean battle-hardened crown with zero drag.', priceZeni: 0, source: 'starter', accentColor: '#e0a97f', secondaryColor: '#b88454', rarity: 'common' },
  { id: 'hair_primal_spikes', slot: 'hair', lineageId: 'primal', name: 'Feral Spikes', description: 'Radial battle spikes bristling with raw Primal force.', priceZeni: 0, source: 'starter', accentColor: '#111827', secondaryColor: '#374151', rarity: 'common' },
  { id: 'hair_primal_mane', slot: 'hair', lineageId: 'primal', name: 'Swept Mane', description: 'Untamed lion-mane cascading past the shoulders.', priceZeni: 0, source: 'starter', accentColor: '#78350f', secondaryColor: '#f59e0b', rarity: 'common' },
  { id: 'hair_primal_dreads', slot: 'hair', lineageId: 'primal', name: 'Battle Dread-Locks', description: 'Heavy warrior locs tipped with forged gold rings.', priceZeni: 0, source: 'starter', accentColor: '#334155', secondaryColor: '#fbbf24', rarity: 'common' },

  // Cyber (4 Hairstyles)
  { id: 'hair_cyber_undercut', slot: 'hair', lineageId: 'cyber', name: 'Swept Undercut', description: 'Razor-angled tactical undercut built for high-speed dashes.', priceZeni: 0, source: 'starter', accentColor: '#334155', secondaryColor: '#38bdf8', rarity: 'common' },
  { id: 'hair_cyber_cables', slot: 'hair', lineageId: 'cyber', name: 'Twin-Tail Cables', description: 'Dual neural-weave cables streaming behind the temples.', priceZeni: 0, source: 'starter', accentColor: '#0284c7', secondaryColor: '#e0f2fe', rarity: 'common' },
  { id: 'hair_cyber_mohawk', slot: 'hair', lineageId: 'cyber', name: 'Sleek Mohawk', description: 'Precision shock crest paired with brushed chassis fades.', priceZeni: 0, source: 'starter', accentColor: '#06b6d4', secondaryColor: '#94a3b8', rarity: 'common' },
  { id: 'hair_cyber_topknot', slot: 'hair', lineageId: 'cyber', name: 'Top-Knot', description: 'Shaved orbital sides with hair pulled tight into a sharp crown knot.', priceZeni: 0, source: 'starter', accentColor: '#0f172a', secondaryColor: '#06b6d4', rarity: 'common' },

  // Veridian (4 Antennae — skin-matched)
  { id: 'hair_veridian_sage', slot: 'hair', lineageId: 'veridian', name: 'Sage Tendrils', description: 'Graceful curved antennae attuned to ambient Ki currents.', priceZeni: 0, source: 'starter', accentColor: '#52b788', secondaryColor: '#34d399', rarity: 'common' },
  { id: 'hair_veridian_lotus', slot: 'hair', lineageId: 'veridian', name: 'Lotus Fronds', description: 'Swept-back leaf-tipped antennae from high-gravity sanctuaries.', priceZeni: 0, source: 'starter', accentColor: '#2d6a4f', secondaryColor: '#6ee7b7', rarity: 'common' },
  { id: 'hair_veridian_whiskers', slot: 'hair', lineageId: 'veridian', name: 'Monk Whiskers', description: 'Long trailing mystic antennae honed by deep meditation.', priceZeni: 0, source: 'starter', accentColor: '#74c69d', secondaryColor: '#d1fae5', rarity: 'common' },
  { id: 'hair_veridian_spire', slot: 'hair', lineageId: 'veridian', name: 'Spire Feelers', description: 'Upright twin-pronged antennae channeling sharp focus.', priceZeni: 0, source: 'starter', accentColor: '#40916c', secondaryColor: '#a7f3d0', rarity: 'common' },

  // Frost (4 Horns)
  { id: 'hair_frost_spires', slot: 'hair', lineageId: 'frost', name: 'Glacial Spires', description: 'Short, ribbed obsidian horns jutting cleanly from the temples.', priceZeni: 0, source: 'starter', accentColor: '#1e293b', secondaryColor: '#64748b', rarity: 'common' },
  { id: 'hair_frost_ram', slot: 'hair', lineageId: 'frost', name: 'Tundra Ram Horns', description: 'Compact coiled ivory ram horns built to absorb punishing impact.', priceZeni: 0, source: 'starter', accentColor: '#e2e8f0', secondaryColor: '#94a3b8', rarity: 'common' },
  { id: 'hair_frost_antlers', slot: 'hair', lineageId: 'frost', name: 'Monarch Antlers', description: 'Crystalline ice-blue forked antlers crowning an unbreakable ruler.', priceZeni: 0, source: 'starter', accentColor: '#38bdf8', secondaryColor: '#0284c7', rarity: 'common' },
  { id: 'hair_frost_tusks', slot: 'hair', lineageId: 'frost', name: 'Shatter Tusks', description: 'Imperial gold bull horns hooking sharply upward from the brow.', priceZeni: 0, source: 'starter', accentColor: '#eab308', secondaryColor: '#a16207', rarity: 'common' },

  // =====================================
  // CHEST ARMOR / TOPS (Slot 1 of 4 Cosmetic Armor)
  // =====================================
  // 4 Fixed Lineage Starters
  { id: 'top_primal_gi', slot: 'top', lineageId: 'primal', name: 'Heavy Sleeveless Gi', description: 'Weathered sleeveless martial gi built for raw strength sessions.', priceZeni: 0, source: 'starter', accentColor: '#f97316', secondaryColor: '#78350f', rarity: 'common' },
  { id: 'top_cyber_weave', slot: 'top', lineageId: 'cyber', name: 'Tech-Weave Bodysuit', description: 'Fitted alloy-fiber compression suit with glowing telemetry seams.', priceZeni: 0, source: 'starter', accentColor: '#1e293b', secondaryColor: '#06b6d4', rarity: 'common' },
  { id: 'top_veridian_tunic', slot: 'top', lineageId: 'veridian', name: 'Loose Martial Tunic', description: 'Breathable ascetic dojo tunic paired with a wide meditation sash.', priceZeni: 0, source: 'starter', accentColor: '#065f46', secondaryColor: '#d1fae5', rarity: 'common' },
  { id: 'top_frost_lamellar', slot: 'top', lineageId: 'frost', name: 'Reinforced Lamellar Vest', description: 'Thermal-sleeved lamellar breastplate braced for impact.', priceZeni: 0, source: 'starter', accentColor: '#334155', secondaryColor: '#bae6fd', rarity: 'common' },
  // General 5-tier Cosmetic Tops
  { id: 'top_gravity_tank', slot: 'top', name: 'Chamber Training Tank', description: 'Low-drag compression tank accentuating physique tiers.', priceZeni: RARITY_BASE_PRICES.common, source: 'shop', accentColor: '#334155', secondaryColor: '#38bdf8', rarity: 'common' },
  { id: 'top_slacker_tracksuit', slot: 'top', name: 'Retro Track Jacket', description: 'Zip-up high-G warm-up jacket.', priceZeni: RARITY_BASE_PRICES.common, source: 'shop', accentColor: '#0f766e', secondaryColor: '#f1f5f9', rarity: 'common' },
  { id: 'top_sparring_harness', slot: 'top', name: 'Dojo Sparring Vest', description: 'Padded chest harness worn by orbital academy initiates.', priceZeni: RARITY_BASE_PRICES.uncommon, source: 'shop', accentColor: '#b45309', secondaryColor: '#fde68a', rarity: 'uncommon' },
  { id: 'top_weighted_gi', slot: 'top', name: 'Weighted Mantle Gi', description: 'Dense indigo tunic fitted with heavy gravity shoulder pads.', priceZeni: RARITY_BASE_PRICES.rare, source: 'shop', accentColor: '#1e3a8a', secondaryColor: '#ef4444', rarity: 'rare' },
  { id: 'top_starforge_cuirass', slot: 'top', name: 'Starforge Cuirass', description: 'Sculpted chrome-and-gold chest armor shimmering under load.', priceZeni: RARITY_BASE_PRICES.epic, source: 'shop', accentColor: '#f59e0b', secondaryColor: '#f8fafc', rarity: 'epic' },
  { id: 'top_vanguard_armor', slot: 'top', name: 'Vanguard Armor', description: 'Flared battle-plate cuirass and brass pauldrons from Nappor.', priceZeni: RARITY_BASE_PRICES.epic, source: 'boss', bossSourceId: 'boss_nappor', accentColor: '#e2e8f0', secondaryColor: '#b45309', rarity: 'epic' },
  { id: 'top_royal_suit', slot: 'top', name: 'Royal Battle Suit', description: 'Sleek cobalt flight suit clad in gilded royal chest armor.', priceZeni: RARITY_BASE_PRICES.legendary, source: 'boss', bossSourceId: 'boss_vex', accentColor: '#1d4ed8', secondaryColor: '#facc15', rarity: 'legendary' },

  // =====================================
  // PANTS / BOTTOMS (Slot 2 of 4 Cosmetic Armor)
  // =====================================
  { id: 'bot_primal_pants', slot: 'bottom', lineageId: 'primal', name: 'Rope-Belt Gi Pants', description: 'Roomy heavy-weave trousers bound with braided rope.', priceZeni: 0, source: 'starter', accentColor: '#ea580c', secondaryColor: '#a16207', rarity: 'common' },
  { id: 'bot_cyber_pants', slot: 'bottom', lineageId: 'cyber', name: 'Harness Runner Tights', description: 'Matte compression leggings ringed with utility straps.', priceZeni: 0, source: 'starter', accentColor: '#0f172a', secondaryColor: '#22d3ee', rarity: 'common' },
  { id: 'bot_veridian_pants', slot: 'bottom', lineageId: 'veridian', name: 'Wide-Sash Dojo Trousers', description: 'Flowing martial trousers knotted with an emerald waist sash.', priceZeni: 0, source: 'starter', accentColor: '#047857', secondaryColor: '#fef08a', rarity: 'common' },
  { id: 'bot_frost_pants', slot: 'bottom', lineageId: 'frost', name: 'Thermal Plated Pants', description: 'Insulated dark greaves built for extreme cold endurance.', priceZeni: 0, source: 'starter', accentColor: '#1e293b', secondaryColor: '#93c5fd', rarity: 'common' },
  { id: 'bot_training_joggers', slot: 'bottom', name: 'Chamber Joggers', description: 'Tapered dark chamber joggers striped with amber chevrons.', priceZeni: RARITY_BASE_PRICES.common, source: 'shop', accentColor: '#334155', secondaryColor: '#f59e0b', rarity: 'common' },
  { id: 'bot_crimson_gi_pants', slot: 'bottom', name: 'Crimson Gi Pants', description: 'Bold scarlet dojo trousers paired with obsidian waist wrap.', priceZeni: RARITY_BASE_PRICES.uncommon, source: 'shop', accentColor: '#dc2626', secondaryColor: '#0f172a', rarity: 'uncommon' },
  { id: 'bot_armored_greaves', slot: 'bottom', name: 'Armored Greaves', description: 'Reinforced thigh plating bolted over high-tension undersuit.', priceZeni: RARITY_BASE_PRICES.rare, source: 'shop', accentColor: '#cbd5e1', secondaryColor: '#334155', rarity: 'rare' },
  { id: 'bot_cyber_leggings', slot: 'bottom', name: 'Plasma Conduit Leggings', description: 'Alloy-weave greaves piped with glowing cyan energy lines.', priceZeni: RARITY_BASE_PRICES.epic, source: 'shop', accentColor: '#0f172a', secondaryColor: '#22d3ee', rarity: 'epic' },
  { id: 'bot_sovereign_faulds', slot: 'bottom', name: 'Sovereign War Faulds', description: 'Gilded battle waistplates draped over obsidian silk.', priceZeni: RARITY_BASE_PRICES.legendary, source: 'shop', accentColor: '#facc15', secondaryColor: '#0f172a', rarity: 'legendary' },

  // =====================================
  // BOOTS (Slot 3 of 4 Cosmetic Armor)
  // =====================================
  { id: 'boot_primal_sandals', slot: 'boots', lineageId: 'primal', name: 'Rugged Sandals', description: 'Thick-soled training sandals strapped across forearm-matched wraps.', priceZeni: 0, source: 'starter', accentColor: '#92400e', secondaryColor: '#fef3c7', rarity: 'common' },
  { id: 'boot_cyber_runners', slot: 'boots', lineageId: 'cyber', name: 'Runner Boots', description: 'Sleek shock-plated cyber boots tuned for sprint velocity.', priceZeni: 0, source: 'starter', accentColor: '#1e293b', secondaryColor: '#06b6d4', rarity: 'common' },
  { id: 'boot_veridian_slippers', slot: 'boots', lineageId: 'veridian', name: 'Soft Dojo Slippers', description: 'Silent ankle-wrapped cloth slippers built for balance.', priceZeni: 0, source: 'starter', accentColor: '#065f46', secondaryColor: '#e2e8f0', rarity: 'common' },
  { id: 'boot_frost_greaves', slot: 'boots', lineageId: 'frost', name: 'Armored Greaves', description: 'Heavy frost-iron boots anchoring an immovable stance.', priceZeni: 0, source: 'starter', accentColor: '#475569', secondaryColor: '#bae6fd', rarity: 'common' },
  { id: 'boot_martial_boots', slot: 'boots', name: 'Martial Tournament Boots', description: 'Classic cuffed navy arena boots with crimson center stripe.', priceZeni: RARITY_BASE_PRICES.common, source: 'shop', accentColor: '#1e3a8a', secondaryColor: '#ef4444', rarity: 'common' },
  { id: 'boot_heavy_sabatons', slot: 'boots', name: 'Heavy Iron Sabatons', description: 'Lead-lined chamber boots built for high-G presence.', priceZeni: RARITY_BASE_PRICES.uncommon, source: 'shop', accentColor: '#475569', secondaryColor: '#f59e0b', rarity: 'uncommon' },
  { id: 'boot_shin_guards', slot: 'boots', name: 'Titanium Shin Guards', description: 'Segmented plates strapped over responsive combat soles.', priceZeni: RARITY_BASE_PRICES.rare, source: 'shop', accentColor: '#94a3b8', secondaryColor: '#38bdf8', rarity: 'rare' },
  { id: 'boot_golden_boots', slot: 'boots', name: 'Gilded Arena Boots', description: 'White-and-gold strike boots reserved for champions.', priceZeni: RARITY_BASE_PRICES.epic, source: 'shop', accentColor: '#f8fafc', secondaryColor: '#facc15', rarity: 'epic' },
  { id: 'boot_nova_striders', slot: 'boots', name: 'Nova Striders', description: 'Radiant plasma-trimmed boots leaving faint ember arcs.', priceZeni: RARITY_BASE_PRICES.legendary, source: 'shop', accentColor: '#f97316', secondaryColor: '#fef08a', rarity: 'legendary' },

  // =====================================
  // HEADGEAR / ACCESSORY (Slot 4 of 4 Cosmetic Armor)
  // =====================================
  { id: 'acc_none', slot: 'accessory', name: 'None', description: 'Zero extra gear. Pure unobstructed silhouette.', priceZeni: 0, source: 'starter', accentColor: '#64748b', rarity: 'common' },
  { id: 'acc_headband', slot: 'accessory', name: 'Tactical Headband', description: 'Flowing crimson combat band with twin wind-whipped tails.', priceZeni: RARITY_BASE_PRICES.common, source: 'shop', accentColor: '#ef4444', secondaryColor: '#fbbf24', rarity: 'common' },
  { id: 'acc_dojo_wrap', slot: 'accessory', name: 'Iron Brow Band', description: 'Reinforced slate brow guard worn by veteran brawlers.', priceZeni: RARITY_BASE_PRICES.uncommon, source: 'shop', accentColor: '#475569', secondaryColor: '#e2e8f0', rarity: 'uncommon' },
  { id: 'acc_scouter_emerald', slot: 'accessory', name: 'Emerald Scouter', description: 'Single-eye tactical rangefinder trophy reclaimed from Radok.', priceZeni: RARITY_BASE_PRICES.rare, source: 'boss', bossSourceId: 'boss_radok', accentColor: '#10b981', secondaryColor: '#e2e8f0', rarity: 'rare' },
  { id: 'acc_scouter_elite', slot: 'accessory', name: 'Elite Scouter', description: 'High-capacity crimson optic unit won from Captain Ginyar.', priceZeni: RARITY_BASE_PRICES.epic, source: 'boss', bossSourceId: 'boss_ginyar', accentColor: '#ef4444', secondaryColor: '#f8fafc', rarity: 'epic' },
  { id: 'acc_back_sword', slot: 'accessory', name: 'Capsule Back Sword', description: 'Forged broadsword slung diagonally behind the shoulders.', priceZeni: RARITY_BASE_PRICES.epic, source: 'shop', accentColor: '#e2e8f0', secondaryColor: '#f59e0b', rarity: 'epic' },
  { id: 'acc_halo', slot: 'accessory', name: 'Otherworld Halo', description: 'Luminous golden training ring floating silently above the crown.', priceZeni: RARITY_BASE_PRICES.legendary, source: 'shop', accentColor: '#fde047', secondaryColor: '#f59e0b', rarity: 'legendary' },
  { id: 'acc_weighted_cape', slot: 'accessory', name: 'Weighted Cape', description: 'Heavy sovereign mantle and cape dropped by Lord Zeroth.', priceZeni: RARITY_BASE_PRICES.legendary, source: 'boss', bossSourceId: 'boss_zeroth', accentColor: '#f8fafc', secondaryColor: '#94a3b8', rarity: 'legendary' },

  // =====================================
  // BASE AURA PRESETS (200 Zeni for other lineage base auras, 400 Zeni for premium auras)
  // =====================================
  { id: 'aura_amber', slot: 'aura', lineageId: 'primal', name: 'Solar Amber', description: 'Golden-amber fighting spirit flaring upward.', priceZeni: BASE_AURA_UNLOCK_PRICE_ZENI, source: 'starter', accentColor: '#f59e0b', secondaryColor: '#fef08a', rarity: 'common' },
  { id: 'aura_cyan', slot: 'aura', lineageId: 'cyber', name: 'Capsule Cyan', description: 'Electric cyan shroud radiating crisp velocity.', priceZeni: BASE_AURA_UNLOCK_PRICE_ZENI, source: 'starter', accentColor: '#38bdf8', secondaryColor: '#e0f2fe', rarity: 'common' },
  { id: 'aura_emerald', slot: 'aura', lineageId: 'veridian', name: 'Sage Emerald', description: 'Harmonic jade aura humming with steady focus.', priceZeni: BASE_AURA_UNLOCK_PRICE_ZENI, source: 'starter', accentColor: '#34d399', secondaryColor: '#d1fae5', rarity: 'common' },
  { id: 'aura_frost', slot: 'aura', lineageId: 'frost', name: 'Glacial Rim', description: 'Crisp pale-blue aura shimmering with calm resilience.', priceZeni: BASE_AURA_UNLOCK_PRICE_ZENI, source: 'starter', accentColor: '#67e8f9', secondaryColor: '#f8fafc', rarity: 'common' },
  { id: 'aura_crimson', slot: 'aura', name: 'Kaio Crimson', description: 'Volatile scarlet overdrive shroud.', priceZeni: AURA_UNLOCK_PRICE_ZENI, source: 'shop', accentColor: '#ef4444', secondaryColor: '#fecaca', rarity: 'rare' },
  { id: 'aura_violet', slot: 'aura', name: 'Void Violet', description: 'Deep indigo-violet spirit flame crackling with pressure.', priceZeni: AURA_UNLOCK_PRICE_ZENI, source: 'shop', accentColor: '#a855f7', secondaryColor: '#f3e8ff', rarity: 'epic' },
  { id: 'aura_solar', slot: 'aura', name: 'Hyper Nova Gold', description: 'Champion gold flare honed past standard thresholds.', priceZeni: AURA_UNLOCK_PRICE_ZENI, source: 'shop', accentColor: '#facc15', secondaryColor: '#ffffff', rarity: 'epic' },
  { id: 'aura_plasma', slot: 'aura', name: 'White Plasma', description: 'Ultra-pure frost-white plasma sheath.', priceZeni: AURA_UNLOCK_PRICE_ZENI, source: 'shop', accentColor: '#e0f2fe', secondaryColor: '#38bdf8', rarity: 'legendary' },
];

export const COSMETICS_BY_SLOT: Record<CosmeticSlot, CosmeticItem[]> = {
  hair: COSMETIC_CATALOG.filter((item) => item.slot === 'hair'),
  top: COSMETIC_CATALOG.filter((item) => item.slot === 'top'),
  bottom: COSMETIC_CATALOG.filter((item) => item.slot === 'bottom'),
  boots: COSMETIC_CATALOG.filter((item) => item.slot === 'boots'),
  accessory: COSMETIC_CATALOG.filter((item) => item.slot === 'accessory'),
  aura: COSMETIC_CATALOG.filter((item) => item.slot === 'aura'),
};

export const COSMETIC_ARMOR_POOL: CosmeticItem[] = COSMETIC_CATALOG.filter(
  (item) => item.slot === 'top' || item.slot === 'bottom' || item.slot === 'boots' || item.slot === 'accessory'
);

export const SCAR_SHOP_PREFIX = 'scar_';

export function toScarShopId(scarId: string): string {
  return scarId.startsWith(SCAR_SHOP_PREFIX) ? scarId : `${SCAR_SHOP_PREFIX}${scarId}`;
}

export function parseScarShopId(itemId: string): string | null {
  if (!itemId.startsWith(SCAR_SHOP_PREFIX)) return null;
  const raw = itemId.slice(SCAR_SHOP_PREFIX.length);
  return SCAR_STYLES.some((s) => s.id === raw && s.id !== 'none') ? raw : null;
}

export function getScarStyleById(scarId: string): StyleOption | undefined {
  return SCAR_STYLES.find((s) => s.id === scarId);
}

export interface ShopCosmeticCandidate {
  id: string;
  name: string;
  rarity: ItemRarity;
  source?: 'starter' | 'shop' | 'boss' | 'general';
  bossSourceId?: string;
  priceZeni?: number;
}

export const SCAR_SHOP_POOL: ShopCosmeticCandidate[] = SCAR_STYLES.filter(
  (s) => s.id !== 'none'
).map((s) => ({
  id: toScarShopId(s.id),
  name: s.label,
  rarity: 'uncommon' as const,
  source: 'shop' as const,
  priceZeni: SCAR_UNLOCK_PRICE_ZENI,
}));

export const CAPSULE_SHOP_COSMETIC_POOL: ShopCosmeticCandidate[] = [
  ...COSMETIC_ARMOR_POOL,
  ...SCAR_SHOP_POOL,
  ...COSMETICS_BY_SLOT.aura
    .filter((a) => a.source === 'starter')
    .map((a) => ({
      id: a.id,
      name: a.name,
      rarity: 'common' as const,
      source: 'shop' as const,
      priceZeni: BASE_AURA_UNLOCK_PRICE_ZENI,
    })),
  ...COSMETICS_BY_SLOT.aura
    .filter((a) => a.id === 'aura_crimson')
    .map((a) => ({
      id: a.id,
      name: a.name,
      rarity: 'rare' as const,
      source: 'shop' as const,
      priceZeni: AURA_UNLOCK_PRICE_ZENI,
    })),
];

export const MERCHANT_COSMETIC_POOL: ShopCosmeticCandidate[] = [
  ...COSMETIC_ARMOR_POOL,
  ...SCAR_SHOP_POOL,
  ...COSMETICS_BY_SLOT.aura
    .filter((a) => a.source === 'shop')
    .map((a) => ({
      id: a.id,
      name: a.name,
      rarity: a.rarity,
      source: 'shop' as const,
      priceZeni: AURA_UNLOCK_PRICE_ZENI,
    })),
];

export const RARITY_ORDER: ItemRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export function getCosmeticById(id: string): CosmeticItem | undefined {
  return COSMETIC_CATALOG.find((item) => item.id === id);
}

export function getHairStylesForLineage(lineageId: string): CosmeticItem[] {
  return COSMETICS_BY_SLOT.hair.filter((h) => h.lineageId === lineageId);
}
