import React, { useId } from 'react';
import { FighterAppearance, LineageId } from '../../types/game';
import {
  getPhysiqueTier,
  getUnlockedTransformations,
} from '../../utils/progressionMath';
import { ActiveEquipmentLayer } from './ActiveEquipmentSVG';

export interface FighterAvatarSVGProps {
  lineage: LineageId;
  appearance: FighterAppearance;
  level: number;
  activeFormIndex?: number;
  activeEquipmentId?: string | null;
  isRusty?: boolean;
  consistencyState?: 'prime' | 'streak' | 'zenkai' | 'rusty';
  size?: number;
  charging?: boolean;
  actionState?: 'idle' | 'attack' | 'guard' | 'hit' | 'beam';
  bodyOutlineColor?: string;
  className?: string;
}

const INK = '#0b0e14';

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function shadeHex(hex: string, percent: number): string {
  const clean = (hex || '#94a3b8').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const factor = percent / 100;
  const nr = factor < 0 ? r * (1 + factor) : r + (255 - r) * factor;
  const ng = factor < 0 ? g * (1 + factor) : g + (255 - g) * factor;
  const nb = factor < 0 ? b * (1 + factor) : b + (255 - b) * factor;
  return `#${clampByte(nr).toString(16).padStart(2, '0')}${clampByte(ng)
    .toString(16)
    .padStart(2, '0')}${clampByte(nb).toString(16).padStart(2, '0')}`;
}

interface Pt {
  x: number;
  y: number;
}

/**
 * Generates an organic muscular anime limb hull between two joints with
 * mid-bulge and end tapers for crisp cel-shaded biceps, forearms, and calves.
 */
function limbPath(
  a: Pt,
  b: Pt,
  rA: number,
  rMid: number,
  rB: number
): { hull: string; shadow: string } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const midX = a.x + dx * 0.45;
  const midY = a.y + dy * 0.45;

  const aL = { x: a.x + nx * rA, y: a.y + ny * rA };
  const aR = { x: a.x - nx * rA, y: a.y - ny * rA };
  const mL = { x: midX + nx * rMid, y: midY + ny * rMid };
  const mR = { x: midX - nx * rMid, y: midY - ny * rMid };
  const bL = { x: b.x + nx * rB, y: b.y + ny * rB };
  const bR = { x: b.x - nx * rB, y: b.y - ny * rB };

  const f = (n: number) => n.toFixed(1);
  const hull = `M ${f(aL.x)} ${f(aL.y)} Q ${f(mL.x)} ${f(mL.y)} ${f(bL.x)} ${f(bL.y)} L ${f(bR.x)} ${f(bR.y)} Q ${f(mR.x)} ${f(mR.y)} ${f(aR.x)} ${f(aR.y)} Z`;

  // Hard cel-shadow wedge running along one edge
  const sMidA = { x: a.x + nx * (rA * 0.1), y: a.y + ny * (rA * 0.1) };
  const sMidB = { x: midX + nx * (rMid * 0.05), y: midY + ny * (rMid * 0.05) };
  const sEnd = { x: b.x + nx * (rB * 0.1), y: b.y + ny * (rB * 0.1) };
  const shadow = `M ${f(sMidA.x)} ${f(sMidA.y)} Q ${f(sMidB.x)} ${f(sMidB.y)} ${f(sEnd.x)} ${f(sEnd.y)} L ${f(bR.x)} ${f(bR.y)} Q ${f(mR.x)} ${f(mR.y)} ${f(aR.x)} ${f(aR.y)} Z`;

  return { hull, shadow };
}

interface PhysiqueSpec {
  shoulderW: number;
  waistW: number;
  hipW: number;
  neckW: number;
  trapLift: number;
  shoulderY: number;
  deltR: number;
  bicepR: number;
  forearmR: number;
  fistR: number;
  thighW: number;
  calfW: number;
  stanceSpread: number;
  faceW: number;
  jawY: number;
}

export function getPhysiqueSpec(tier: 1 | 2 | 3 | 4 | 5, isFem: boolean): PhysiqueSpec {
  const masc: Record<1 | 2 | 3 | 4 | 5, PhysiqueSpec> = {
    1: {
      shoulderW: 29,
      waistW: 20,
      hipW: 22,
      neckW: 8.5,
      trapLift: 0,
      shoulderY: 130,
      deltR: 9.5,
      bicepR: 8.5,
      forearmR: 7,
      fistR: 7.5,
      thighW: 12.5,
      calfW: 9.5,
      stanceSpread: 21,
      faceW: 15,
      jawY: 103,
    },
    2: {
      shoulderW: 36,
      waistW: 19.5,
      hipW: 23.5,
      neckW: 10,
      trapLift: 4,
      shoulderY: 128,
      deltR: 12,
      bicepR: 10.5,
      forearmR: 8.2,
      fistR: 8.5,
      thighW: 14.5,
      calfW: 11,
      stanceSpread: 24,
      faceW: 15.5,
      jawY: 104,
    },
    3: {
      shoulderW: 44,
      waistW: 20,
      hipW: 25,
      neckW: 11.5,
      trapLift: 8.5,
      shoulderY: 126,
      deltR: 15,
      bicepR: 13.5,
      forearmR: 10,
      fistR: 9.5,
      thighW: 17,
      calfW: 12.5,
      stanceSpread: 27,
      faceW: 16,
      jawY: 104.5,
    },
    4: {
      shoulderW: 51,
      waistW: 22,
      hipW: 27,
      neckW: 13.5,
      trapLift: 13,
      shoulderY: 124,
      deltR: 18,
      bicepR: 16,
      forearmR: 11.8,
      fistR: 10.5,
      thighW: 19.5,
      calfW: 14,
      stanceSpread: 30,
      faceW: 16.5,
      jawY: 105,
    },
    5: {
      shoulderW: 57,
      waistW: 24.5,
      hipW: 29.5,
      neckW: 15.5,
      trapLift: 17,
      shoulderY: 122,
      deltR: 21,
      bicepR: 18.8,
      forearmR: 13.8,
      fistR: 11.5,
      thighW: 22,
      calfW: 15.8,
      stanceSpread: 33,
      faceW: 17,
      jawY: 105.5,
    },
  };

  const fem: Record<1 | 2 | 3 | 4 | 5, PhysiqueSpec> = {
    1: {
      shoulderW: 24,
      waistW: 14.5,
      hipW: 22,
      neckW: 7,
      trapLift: 0,
      shoulderY: 132,
      deltR: 7.5,
      bicepR: 6.5,
      forearmR: 5.5,
      fistR: 6.5,
      thighW: 11.5,
      calfW: 8.5,
      stanceSpread: 18,
      faceW: 14,
      jawY: 102,
    },
    2: {
      shoulderW: 28,
      waistW: 14.5,
      hipW: 23.5,
      neckW: 8,
      trapLift: 2.5,
      shoulderY: 130,
      deltR: 9,
      bicepR: 7.8,
      forearmR: 6.5,
      fistR: 7,
      thighW: 13,
      calfW: 9.5,
      stanceSpread: 21,
      faceW: 14.2,
      jawY: 102.5,
    },
    3: {
      shoulderW: 33,
      waistW: 15,
      hipW: 25,
      neckW: 9,
      trapLift: 5.5,
      shoulderY: 129,
      deltR: 11.5,
      bicepR: 9.8,
      forearmR: 7.8,
      fistR: 7.8,
      thighW: 15,
      calfW: 11,
      stanceSpread: 24,
      faceW: 14.5,
      jawY: 103,
    },
    4: {
      shoulderW: 38,
      waistW: 16.5,
      hipW: 26.5,
      neckW: 10.2,
      trapLift: 8.5,
      shoulderY: 127,
      deltR: 13.8,
      bicepR: 11.8,
      forearmR: 9,
      fistR: 8.5,
      thighW: 16.8,
      calfW: 12.2,
      stanceSpread: 26,
      faceW: 14.8,
      jawY: 103.5,
    },
    5: {
      shoulderW: 43,
      waistW: 18,
      hipW: 28,
      neckW: 11.5,
      trapLift: 12,
      shoulderY: 126,
      deltR: 16,
      bicepR: 13.8,
      forearmR: 10.5,
      fistR: 9.2,
      thighW: 18.8,
      calfW: 13.5,
      stanceSpread: 29,
      faceW: 15,
      jawY: 104,
    },
  };

  return isFem ? fem[tier] : masc[tier];
}

export function applyLineageSilhouette(base: PhysiqueSpec, lineage: LineageId): PhysiqueSpec {
  switch (lineage) {
    case 'primal':
      return {
        ...base,
        shoulderW: Math.round(base.shoulderW * 1.12),
        shoulderY: base.shoulderY - 4,
        trapLift: base.trapLift + 4,
        deltR: base.deltR + 1.5,
        bicepR: base.bicepR + 1.5,
        forearmR: base.forearmR + 1,
        faceW: base.faceW + 1.2,
        jawY: base.jawY + 1.5,
        stanceSpread: base.stanceSpread + 4,
      };
    case 'cyber':
      return {
        ...base,
        shoulderW: Math.round(base.shoulderW * 0.92),
        shoulderY: base.shoulderY - 4,
        waistW: Math.round(base.waistW * 0.88),
        hipW: Math.round(base.hipW * 0.92),
        deltR: Math.max(8, base.deltR - 1.2),
        bicepR: Math.max(7.5, base.bicepR - 1),
        faceW: base.faceW - 0.6,
        stanceSpread: base.stanceSpread + 2,
      };
    case 'veridian':
      return {
        ...base,
        shoulderW: Math.round(base.shoulderW * 0.95),
        waistW: Math.round(base.waistW * 0.96),
        shoulderY: base.shoulderY - 6,
        faceW: base.faceW - 1,
        jawY: base.jawY + 1.5,
        stanceSpread: Math.max(17, base.stanceSpread - 3),
      };
    case 'frost':
      return {
        ...base,
        shoulderW: Math.round(base.shoulderW * 1.14),
        shoulderY: base.shoulderY - 4,
        waistW: Math.round(base.waistW * 1.08),
        hipW: Math.round(base.hipW * 1.06),
        neckW: base.neckW + 2,
        trapLift: base.trapLift + 5,
        deltR: base.deltR + 1.5,
        stanceSpread: base.stanceSpread + 3,
      };
  }
}

function normalizeHairStyle(style: string): string {
  switch (style) {
    case 'hair_primal_bald':
      return 'hair_bald_01';
    case 'hair_primal_spikes':
      return 'hair_spiky_01';
    case 'hair_primal_crest':
      return 'hair_apex_spikes';
    case 'hair_primal_mane':
      return 'hair_mane_01';
    case 'hair_primal_dreads':
      return 'hair_dreads_01';
    case 'hair_cyber_undercut':
      return 'hair_swept_01';
    case 'hair_cyber_fringe':
      return 'hair_bob_01';
    case 'hair_cyber_cables':
      return 'hair_twin_bangs';
    case 'hair_cyber_mohawk':
      return 'hair_mohawk_01';
    case 'hair_cyber_topknot':
      return 'hair_cyber_topknot';
    case 'hair_veridian_topknot':
      return 'hair_veridian_sage';
    case 'hair_veridian_braid':
      return 'hair_veridian_whiskers';
    case 'hair_veridian_wind':
      return 'hair_veridian_lotus';
    case 'hair_veridian_crop':
      return 'hair_veridian_spire';
    case 'hair_frost_crest':
      return 'hair_frost_spires';
    case 'hair_frost_fringe':
      return 'hair_frost_ram';
    case 'hair_frost_braid_crown':
      return 'hair_frost_antlers';
    case 'hair_frost_crop':
      return 'hair_frost_tusks';
    default:
      return style;
  }
}

function getTopPalette(topId: string): {
  primary: string;
  secondary: string;
  accent: string;
  sleeves: 'tank' | 'short' | 'long' | 'gi' | 'armor';
} {
  switch (topId) {
    case 'top_primal_gi':
      return { primary: '#f97316', secondary: '#78350f', accent: '#fbbf24', sleeves: 'gi' };
    case 'top_cyber_weave':
      return { primary: '#1e293b', secondary: '#0f172a', accent: '#06b6d4', sleeves: 'long' };
    case 'top_veridian_tunic':
      return { primary: '#065f46', secondary: '#d1fae5', accent: '#34d399', sleeves: 'gi' };
    case 'top_frost_lamellar':
      return { primary: '#334155', secondary: '#1e293b', accent: '#bae6fd', sleeves: 'armor' };
    case 'top_sparring_harness':
      return { primary: '#b45309', secondary: '#451a03', accent: '#fde68a', sleeves: 'tank' };
    case 'top_starforge_cuirass':
      return { primary: '#f59e0b', secondary: '#1e293b', accent: '#f8fafc', sleeves: 'armor' };
    case 'top_gravity_tank':
      return { primary: '#334155', secondary: '#1e293b', accent: '#38bdf8', sleeves: 'tank' };
    case 'top_slacker_tracksuit':
      return { primary: '#0f766e', secondary: '#f1f5f9', accent: '#f59e0b', sleeves: 'long' };
    case 'top_vanguard_armor':
      return { primary: '#f1f5f9', secondary: '#1e293b', accent: '#b45309', sleeves: 'armor' };
    case 'top_royal_suit':
      return { primary: '#1d4ed8', secondary: '#f8fafc', accent: '#facc15', sleeves: 'armor' };
    case 'top_weighted_gi':
      return { primary: '#1e3a8a', secondary: '#ef4444', accent: '#e2e8f0', sleeves: 'gi' };
    case 'top_dojo_gi':
    default:
      return { primary: '#f97316', secondary: '#1e3a8a', accent: '#fbbf24', sleeves: 'gi' };
  }
}

function getBottomPalette(bottomId: string): {
  primary: string;
  accent: string;
  baggy: boolean;
  armored: boolean;
  cyber: boolean;
} {
  switch (bottomId) {
    case 'bot_primal_pants':
      return { primary: '#ea580c', accent: '#a16207', baggy: true, armored: false, cyber: false };
    case 'bot_cyber_pants':
      return { primary: '#0f172a', accent: '#22d3ee', baggy: false, armored: false, cyber: true };
    case 'bot_veridian_pants':
      return { primary: '#047857', accent: '#fef08a', baggy: true, armored: false, cyber: false };
    case 'bot_frost_pants':
      return { primary: '#1e293b', accent: '#93c5fd', baggy: false, armored: true, cyber: false };
    case 'bot_sovereign_faulds':
      return { primary: '#0f172a', accent: '#facc15', baggy: false, armored: true, cyber: false };
    case 'bot_battle_tights':
      return { primary: '#1e293b', accent: '#475569', baggy: false, armored: false, cyber: false };
    case 'bot_training_joggers':
      return { primary: '#334155', accent: '#f59e0b', baggy: false, armored: false, cyber: false };
    case 'bot_armored_greaves':
      return { primary: '#1e293b', accent: '#e2e8f0', baggy: false, armored: true, cyber: false };
    case 'bot_crimson_gi_pants':
      return { primary: '#dc2626', accent: '#0f172a', baggy: true, armored: false, cyber: false };
    case 'bot_cyber_leggings':
      return { primary: '#0f172a', accent: '#22d3ee', baggy: false, armored: false, cyber: true };
    case 'bot_gi_pants':
    default:
      return { primary: '#ea580c', accent: '#1e3a8a', baggy: true, armored: false, cyber: false };
  }
}

function getBootPalette(bootsId: string): {
  primary: string;
  trim: string;
  sole: string;
  isWraps: boolean;
  isHeavy: boolean;
  isShinGuard: boolean;
} {
  switch (bootsId) {
    case 'boot_primal_sandals':
      return { primary: '#92400e', trim: '#fef3c7', sole: '#451a03', isWraps: true, isHeavy: false, isShinGuard: false };
    case 'boot_cyber_runners':
      return { primary: '#1e293b', trim: '#06b6d4', sole: '#0f172a', isWraps: false, isHeavy: false, isShinGuard: true };
    case 'boot_veridian_slippers':
      return { primary: '#065f46', trim: '#e2e8f0', sole: '#022c22', isWraps: true, isHeavy: false, isShinGuard: false };
    case 'boot_frost_greaves':
      return { primary: '#475569', trim: '#bae6fd', sole: '#1e293b', isWraps: false, isHeavy: true, isShinGuard: false };
    case 'boot_nova_striders':
      return { primary: '#f97316', trim: '#fef08a', sole: '#7c2d12', isWraps: false, isHeavy: false, isShinGuard: true };
    case 'boot_wrist_wraps':
      return { primary: '#f1f5f9', trim: '#1e293b', sole: '#0f172a', isWraps: true, isHeavy: false, isShinGuard: false };
    case 'boot_heavy_sabatons':
      return { primary: '#475569', trim: '#f59e0b', sole: '#1e293b', isWraps: false, isHeavy: true, isShinGuard: false };
    case 'boot_golden_boots':
      return { primary: '#f8fafc', trim: '#facc15', sole: '#b45309', isWraps: false, isHeavy: false, isShinGuard: true };
    case 'boot_shin_guards':
      return { primary: '#1e293b', trim: '#38bdf8', sole: '#0f172a', isWraps: false, isHeavy: false, isShinGuard: true };
    case 'boot_martial_boots':
    default:
      return { primary: '#1e3a8a', trim: '#ef4444', sole: '#0f172a', isWraps: false, isHeavy: false, isShinGuard: false };
  }
}

function renderBackHair(rawStyle: string, color: string, shadow: string, hi: string) {
  const style = normalizeHairStyle(rawStyle);
  switch (style) {
    case 'hair_ponytail_01':
      return (
        <g>
          <path
            d="M 140 50 Q 158 46 168 58 Q 186 78 184 114 Q 174 104 166 88 Q 160 72 150 64 Z"
            fill={color}
            stroke={INK}
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
          <path
            d="M 164 62 Q 178 82 178 106 Q 172 95 164 78 Z"
            fill={shadow}
            opacity={0.75}
          />
          <rect
            x={149}
            y={50}
            width={11}
            height={7}
            rx={3}
            transform="rotate(28 154 53)"
            fill="#f59e0b"
            stroke={INK}
            strokeWidth={2}
          />
        </g>
      );
    case 'hair_bob_01':
      return (
        <path
          d="M 118 68 Q 112 92 117 110 L 163 110 Q 168 92 162 68 Z"
          fill={shadow}
          stroke={INK}
          strokeWidth={2.8}
          strokeLinejoin="round"
        />
      );
    case 'hair_twin_bangs':
      return (
        <path
          d="M 117 62 L 106 80 L 115 84 L 109 102 L 122 96 L 158 96 L 171 102 L 165 84 L 174 80 L 163 62 Z"
          fill={shadow}
          stroke={INK}
          strokeWidth={2.6}
          strokeLinejoin="round"
        />
      );
    case 'hair_mane_01':
      return (
        <g>
          <path
            d="M 118 54 L 98 66 L 108 79 L 94 96 L 105 110 L 96 132 L 116 124 L 120 144 L 140 134 L 160 144 L 164 124 L 184 132 L 175 110 L 186 96 L 172 79 L 182 66 L 162 54 Z"
            fill={color}
            stroke={INK}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <path
            d="M 140 60 L 162 54 L 174 86 L 164 124 L 150 134 L 140 112 Z"
            fill={shadow}
            opacity={0.7}
          />
          <path d="M 108 72 L 118 98 L 109 116" fill="none" stroke={hi} strokeWidth={2} opacity={0.45} />
        </g>
      );
    case 'hair_dreads_01':
      return (
        <g>
          <path
            d="M 122 58 Q 106 82 108 116 L 116 120 Q 115 88 126 66 Z"
            fill={color}
            stroke={INK}
            strokeWidth={2.4}
          />
          <path
            d="M 158 58 Q 174 82 172 116 L 164 120 Q 165 88 154 66 Z"
            fill={shadow}
            stroke={INK}
            strokeWidth={2.4}
          />
          <path
            d="M 131 58 Q 122 92 122 126 L 130 128 Q 133 92 138 64 Z"
            fill={shadow}
            stroke={INK}
            strokeWidth={2.1}
          />
          <path
            d="M 149 58 Q 158 92 158 126 L 150 128 Q 147 92 142 64 Z"
            fill={color}
            stroke={INK}
            strokeWidth={2.1}
          />
          {/* Gold ring at the tip of every dreadlock */}
          <rect x={107} y={113} width={10} height={4.5} rx={1.5} fill="#fbbf24" stroke={INK} strokeWidth={1.4} />
          <rect x={163} y={113} width={10} height={4.5} rx={1.5} fill="#fbbf24" stroke={INK} strokeWidth={1.4} />
          <rect x={121} y={122} width={10} height={4.5} rx={1.5} fill="#fbbf24" stroke={INK} strokeWidth={1.4} />
          <rect x={149} y={122} width={10} height={4.5} rx={1.5} fill="#fbbf24" stroke={INK} strokeWidth={1.4} />
        </g>
      );
    default:
      return null;
  }
}

function renderFrontHair(
  rawStyle: string,
  color: string,
  shadow: string,
  hi: string,
  skinHi: string,
  isSuperSpike: boolean
) {
  const style = normalizeHairStyle(rawStyle);
  const spikeBoost = isSuperSpike ? -5 : 0;
  switch (style) {
    case 'hair_bald_01':
      return (
        <g>
          {/* Crisp anime chrome-dome specular glint */}
          <path
            d="M 127 64 Q 132 56 141 58 Q 134 62 130 68 Z"
            fill={skinHi}
            opacity={0.78}
          />
          <circle cx={129} cy={70} r={2} fill="#ffffff" opacity={0.45} />
        </g>
      );
    case 'hair_spiky_01':
      return (
        <g>
          <path
            d={`M 122 72 L 106 67 L 116 58 L 99 ${46 + spikeBoost} L 122 50 L 116 ${31 + spikeBoost} L 134 45 L 142 ${25 + spikeBoost} L 150 45 L 167 ${30 + spikeBoost} L 161 50 L 182 ${45 + spikeBoost} L 165 59 L 176 68 L 158 72 L 155 62 L 148 77 L 142 63 L 134 79 L 130 62 L 123 73 Z`}
            fill={color}
            stroke={INK}
            strokeWidth={2.9}
            strokeLinejoin="round"
          />
          <path
            d={`M 142 ${26 + spikeBoost} L 150 45 L 167 ${30 + spikeBoost} L 161 50 L 182 ${45 + spikeBoost} L 165 59 L 176 68 L 158 72 L 155 62 L 148 77 L 144 58 Z`}
            fill={shadow}
            opacity={0.62}
          />
          <path
            d={`M 123 54 L 136 48 L 141 ${35 + spikeBoost} L 144 49 L 155 52 L 144 55 L 133 56 Z`}
            fill={hi}
            opacity={0.55}
          />
        </g>
      );
    case 'hair_spiky_02':
      return (
        <g>
          <path
            d={`M 123 73 L 117 61 L 111 ${48 + spikeBoost} L 125 51 L 124 ${29 + spikeBoost} L 137 44 L 145 ${20 + spikeBoost} L 153 43 L 166 ${26 + spikeBoost} L 163 49 L 177 ${41 + spikeBoost} L 164 60 L 158 72 L 152 61 L 141 72 L 134 61 L 127 72 Z`}
            fill={color}
            stroke={INK}
            strokeWidth={2.9}
            strokeLinejoin="round"
          />
          <path
            d={`M 145 ${21 + spikeBoost} L 153 43 L 166 ${26 + spikeBoost} L 163 49 L 177 ${41 + spikeBoost} L 164 60 L 158 72 L 146 57 Z`}
            fill={shadow}
            opacity={0.6}
          />
          <path
            d={`M 124 52 L 134 45 L 142 ${32 + spikeBoost} L 145 48 L 130 56 Z`}
            fill={hi}
            opacity={0.58}
          />
        </g>
      );
    case 'hair_swept_01':
      return (
        <g>
          <path
            d="M 122 75 L 115 62 L 117 48 L 132 45 L 152 38 L 174 36 L 166 50 L 181 53 L 166 64 L 170 74 L 157 72 L 151 62 L 140 60 L 132 76 L 128 63 Z"
            fill={color}
            stroke={INK}
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
          <path
            d="M 152 38 L 174 36 L 166 50 L 181 53 L 166 64 L 152 57 Z"
            fill={shadow}
            opacity={0.65}
          />
          <path d="M 125 53 Q 141 44 162 43 L 153 49 Q 137 51 128 58 Z" fill={hi} opacity={0.55} />
        </g>
      );
    case 'hair_flat_01':
      return (
        <g>
          <path
            d="M 123 76 L 120 62 Q 124 49 140 49 Q 157 49 160 62 L 157 76 L 153 64 L 147 68 L 141 61 L 134 69 L 128 63 Z"
            fill={color}
            stroke={INK}
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
          <path
            d="M 140 49 Q 157 49 160 62 L 157 76 L 153 64 L 146 65 L 143 53 Z"
            fill={shadow}
            opacity={0.58}
          />
          <path d="M 126 57 Q 135 52 146 53 L 143 56 Q 134 56 128 60 Z" fill={hi} opacity={0.55} />
        </g>
      );
    case 'hair_ponytail_01':
      return (
        <g>
          <path
            d="M 122 74 L 121 61 Q 126 49 142 50 Q 156 50 159 63 L 157 74 L 151 62 L 144 65 L 136 62 L 129 67 Z"
            fill={color}
            stroke={INK}
            strokeWidth={2.7}
            strokeLinejoin="round"
          />
          <path d="M 128 58 Q 138 52 149 54" fill="none" stroke={hi} strokeWidth={2.6} opacity={0.6} />
        </g>
      );
    case 'hair_bob_01':
      return (
        <g>
          <path
            d="M 118 96 Q 116 66 125 54 Q 140 46 155 54 Q 164 66 162 96 L 155 90 L 153 69 L 145 79 L 140 64 L 133 78 L 126 68 L 123 91 Z"
            fill={color}
            stroke={INK}
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
          <path d="M 140 49 Q 153 52 160 66 L 162 96 L 155 90 L 153 69 L 146 58 Z" fill={shadow} opacity={0.55} />
          <path d="M 126 60 Q 138 53 151 58 L 147 62 Q 138 58 128 64 Z" fill={hi} opacity={0.55} />
        </g>
      );
    case 'hair_apex_spikes':
      return (
        <g>
          <path
            d={`M 122 72 L 99 67 L 111 54 L 89 ${38 + spikeBoost} L 116 44 L 106 ${21 + spikeBoost} L 129 37 L 140 ${11 + spikeBoost} L 151 37 L 174 ${21 + spikeBoost} L 164 44 L 191 ${38 + spikeBoost} L 169 54 L 181 67 L 158 72 L 157 88 L 152 67 L 146 80 L 140 61 L 134 80 L 128 67 L 123 88 Z`}
            fill={color}
            stroke={INK}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <path
            d={`M 140 ${12 + spikeBoost} L 151 37 L 174 ${21 + spikeBoost} L 164 44 L 191 ${38 + spikeBoost} L 169 54 L 181 67 L 158 72 L 153 61 L 143 52 Z`}
            fill={shadow}
            opacity={0.62}
          />
          <path
            d={`M 121 48 L 134 40 L 140 ${22 + spikeBoost} L 145 40 L 156 47 L 140 50 Z`}
            fill={hi}
            opacity={0.62}
          />
        </g>
      );
    case 'hair_mohawk_01':
      return (
        <g>
          {/* Shaved sides */}
          <path
            d="M 123 76 L 123 61 Q 127 56 132 55 L 132 68 Z"
            fill={shadow}
            opacity={0.45}
          />
          <path
            d="M 157 76 L 157 61 Q 153 56 148 55 L 148 68 Z"
            fill={shadow}
            opacity={0.45}
          />
          {/* Blade mohawk */}
          <path
            d={`M 131 66 L 130 ${42 + spikeBoost} L 137 46 L 141 ${21 + spikeBoost} L 149 38 L 154 ${28 + spikeBoost} L 150 65 L 141 61 Z`}
            fill={color}
            stroke={INK}
            strokeWidth={2.9}
            strokeLinejoin="round"
          />
          <path
            d={`M 141 ${22 + spikeBoost} L 149 38 L 154 ${28 + spikeBoost} L 150 65 L 142 59 Z`}
            fill={shadow}
            opacity={0.65}
          />
          <path d={`M 135 50 L 140 ${30 + spikeBoost} L 142 48 Z`} fill={hi} opacity={0.6} />
        </g>
      );
    case 'hair_twin_bangs':
      return (
        <g>
          <path
            d={`M 121 98 L 116 74 L 112 52 L 126 48 L 134 ${32 + spikeBoost} L 142 45 L 153 ${29 + spikeBoost} L 159 48 L 171 53 L 164 76 L 159 98 L 152 82 L 152 62 L 144 69 L 140 59 L 134 69 L 128 62 L 128 82 Z`}
            fill={color}
            stroke={INK}
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
          <path d="M 144 45 L 159 48 L 171 53 L 164 76 L 159 98 L 152 82 L 152 62 Z" fill={shadow} opacity={0.6} />
          <path d="M 124 56 Q 139 48 156 54 L 148 58 Q 137 54 127 60 Z" fill={hi} opacity={0.55} />
        </g>
      );
    case 'hair_mane_01':
      return (
        <g>
          <path
            d={`M 120 75 L 110 64 L 116 49 L 127 46 L 129 ${29 + spikeBoost} L 141 44 L 149 ${27 + spikeBoost} L 155 46 L 169 44 L 165 60 L 172 68 L 158 75 L 153 61 L 146 76 L 140 59 L 133 77 L 126 62 Z`}
            fill={color}
            stroke={INK}
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
          <path d="M 143 44 L 165 46 L 165 60 L 172 68 L 158 75 L 153 61 L 145 59 Z" fill={shadow} opacity={0.62} />
          <path d="M 124 54 L 138 47 L 153 51 L 142 56 Z" fill={hi} opacity={0.55} />
        </g>
      );
    case 'hair_dreads_01':
      return (
        <g>
          <path
            d="M 122 72 Q 120 50 140 48 Q 160 50 158 72 L 151 64 L 146 72 L 140 62 L 134 72 L 128 64 Z"
            fill={color}
            stroke={INK}
            strokeWidth={2.7}
            strokeLinejoin="round"
          />
          {/* Forehead ridges */}
          <path d="M 129 52 L 133 67 M 137 49 L 140 63 M 145 49 L 147 67 M 151 52 L 154 65" stroke={shadow} strokeWidth={2.2} strokeLinecap="round" />
          <path d="M 127 55 Q 140 49 152 55" fill="none" stroke={hi} strokeWidth={2} opacity={0.5} />
        </g>
      );
    case 'hair_cyber_topknot':
      return (
        <g>
          {/* Shaved cyberpunk sides */}
          <path
            d="M 123 76 L 123 60 Q 128 54 134 53 L 134 65 Z"
            fill={shadow}
            opacity={0.42}
          />
          <path
            d="M 157 76 L 157 60 Q 152 54 146 53 L 146 65 Z"
            fill={shadow}
            opacity={0.42}
          />
          {/* Pulled-tight crown hair */}
          <path
            d="M 130 66 Q 132 50 140 48 Q 148 50 150 66 L 145 61 L 140 65 L 135 61 Z"
            fill={color}
            stroke={INK}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          {/* Small sharp crown top-knot */}
          <path
            d="M 136 48 L 133 34 L 140 27 L 147 34 L 144 48 Z"
            fill={color}
            stroke={INK}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          <path d="M 140 28 L 147 34 L 144 48 L 140 48 Z" fill={shadow} opacity={0.6} />
          {/* Cyber tie band */}
          <rect x={135} y={44} width={10} height={4} rx={1.5} fill="#06b6d4" stroke={INK} strokeWidth={1.5} />
        </g>
      );
    default:
      return null;
  }
}

function renderVeridianAntennae(rawStyle: string, skin: string, skinShadow: string, skinHi: string) {
  const style = normalizeHairStyle(rawStyle);
  switch (style) {
    case 'hair_veridian_lotus':
      return (
        <g>
          {/* Swept-back leaf-tipped antennae */}
          <path d="M 135 61 Q 120 46 106 54 Q 112 64 126 62" fill={skin} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M 145 61 Q 160 46 174 54 Q 168 64 154 62" fill={skinShadow} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M 122 54 Q 115 54 110 56" stroke={skinHi} strokeWidth={1.5} strokeLinecap="round" fill="none" />
        </g>
      );
    case 'hair_veridian_whiskers':
      return (
        <g>
          {/* Long trailing mystic antennae */}
          <path d="M 135 61 Q 118 48 104 76 Q 100 92 106 104" fill="none" stroke={INK} strokeWidth={5.4} strokeLinecap="round" />
          <path d="M 135 61 Q 118 48 104 76 Q 100 92 106 104" fill="none" stroke={skin} strokeWidth={2.6} strokeLinecap="round" />
          <path d="M 145 61 Q 162 48 176 76 Q 180 92 174 104" fill="none" stroke={INK} strokeWidth={5.4} strokeLinecap="round" />
          <path d="M 145 61 Q 162 48 176 76 Q 180 92 174 104" fill="none" stroke={skinShadow} strokeWidth={2.6} strokeLinecap="round" />
        </g>
      );
    case 'hair_veridian_spire':
      return (
        <g>
          {/* Upright twin-pronged mystic antennae */}
          <path d="M 134 62 L 125 36 L 131 32 L 137 56" fill={skin} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M 146 62 L 155 36 L 149 32 L 143 56" fill={skinShadow} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <circle cx={128} cy={34} r={2.2} fill={skinHi} stroke={INK} strokeWidth={1.4} />
          <circle cx={152} cy={34} r={2.2} fill={skinHi} stroke={INK} strokeWidth={1.4} />
        </g>
      );
    case 'hair_veridian_sage':
    default:
      return (
        <g>
          {/* Graceful curved Sage Tendrils */}
          <path d="M 135 62 Q 124 54 118 70" fill="none" stroke={INK} strokeWidth={5.2} strokeLinecap="round" />
          <path d="M 135 62 Q 124 54 118 70" fill="none" stroke={skin} strokeWidth={2.5} strokeLinecap="round" />
          <path d="M 145 62 Q 156 54 162 70" fill="none" stroke={INK} strokeWidth={5.2} strokeLinecap="round" />
          <path d="M 145 62 Q 156 54 162 70" fill="none" stroke={skinShadow} strokeWidth={2.5} strokeLinecap="round" />
        </g>
      );
  }
}

function renderFrostHorns(rawStyle: string) {
  const style = normalizeHairStyle(rawStyle);
  const collar = '#334155';

  switch (style) {
    case 'hair_frost_ram': {
      const base = '#e2e8f0';
      const shadow = '#94a3b8';
      const hi = '#ffffff';
      return (
        <g>
          {/* Compact Coiled Tundra Ram Horns (Glacial Ivory) */}
          <path
            d="M 122 63 C 113 56, 105 61, 107 72 C 108 78, 113 80, 118 77 C 114 76, 112 72, 113 68 C 114 65, 117 66, 121 71 Z"
            fill={base}
            stroke={INK}
            strokeWidth={2.3}
            strokeLinejoin="round"
          />
          <path
            d="M 118 77 C 114 76, 112 72, 113 68 C 114 65, 117 66, 121 71 L 121 68 C 116 64, 111 64, 110 69 C 109 74, 112 78, 118 77 Z"
            fill={shadow}
          />
          <path d="M 119 63 C 113 58, 108 62, 108 70" fill="none" stroke={hi} strokeWidth={1.3} strokeLinecap="round" opacity={0.85} />
          <path d="M 114 61 Q 115 65 116 67 M 109 64 Q 111 66 112 69" fill="none" stroke={INK} strokeWidth={1.1} opacity={0.45} strokeLinecap="round" />
          <path d="M 122 62.5 Q 119.5 67 121.5 71.5" fill="none" stroke={collar} strokeWidth={2.6} strokeLinecap="round" />

          <path
            d="M 158 63 C 167 56, 175 61, 173 72 C 172 78, 167 80, 162 77 C 166 76, 168 72, 167 68 C 166 65, 163 66, 159 71 Z"
            fill={base}
            stroke={INK}
            strokeWidth={2.3}
            strokeLinejoin="round"
          />
          <path
            d="M 162 77 C 166 76, 168 72, 167 68 C 166 65, 163 66, 159 71 L 159 68 C 164 64, 169 64, 170 69 C 171 74, 168 78, 162 77 Z"
            fill={shadow}
          />
          <path d="M 161 63 C 167 58, 172 62, 172 70" fill="none" stroke={hi} strokeWidth={1.3} strokeLinecap="round" opacity={0.85} />
          <path d="M 166 61 Q 165 65 164 67 M 171 64 Q 169 66 168 69" fill="none" stroke={INK} strokeWidth={1.1} opacity={0.45} strokeLinecap="round" />
          <path d="M 158 62.5 Q 160.5 67 158.5 71.5" fill="none" stroke={collar} strokeWidth={2.6} strokeLinecap="round" />
        </g>
      );
    }

    case 'hair_frost_antlers': {
      const base = '#38bdf8';
      const shadow = '#0284c7';
      const hi = '#e0f2fe';
      return (
        <g>
          {/* Compact Twin-Forked Monarch Antlers (Crystalline Ice Blue) */}
          <path
            d="M 122 63 C 115 60, 111 51, 110 40 C 113 46, 116 50, 118 52 C 120 49, 122 45, 123 41 C 123 47, 121 54, 119 58 C 119 63, 120 68, 121 71 Z"
            fill={base}
            stroke={INK}
            strokeWidth={2.3}
            strokeLinejoin="round"
          />
          <path
            d="M 119 58 C 119 63, 120 68, 121 71 L 122 68 C 120 65, 120 61, 120 57 C 122 52, 123 47, 123 41 C 121 47, 120 53, 119 58 Z"
            fill={shadow}
          />
          <path d="M 119 61 C 115 57, 112 50, 111 43" fill="none" stroke={hi} strokeWidth={1.3} strokeLinecap="round" opacity={0.9} />
          <path d="M 115 58 Q 117 59 119 58" fill="none" stroke={INK} strokeWidth={1.1} opacity={0.45} strokeLinecap="round" />
          <path d="M 122 62.5 Q 119.5 67 121.5 71.5" fill="none" stroke={collar} strokeWidth={2.6} strokeLinecap="round" />

          <path
            d="M 158 63 C 165 60, 169 51, 170 40 C 167 46, 164 50, 162 52 C 160 49, 158 45, 157 41 C 157 47, 159 54, 161 58 C 161 63, 160 68, 159 71 Z"
            fill={base}
            stroke={INK}
            strokeWidth={2.3}
            strokeLinejoin="round"
          />
          <path
            d="M 161 58 C 161 63, 160 68, 159 71 L 158 68 C 160 65, 160 61, 160 57 C 158 52, 157 47, 157 41 C 159 47, 160 53, 161 58 Z"
            fill={shadow}
          />
          <path d="M 161 61 C 165 57, 168 50, 169 43" fill="none" stroke={hi} strokeWidth={1.3} strokeLinecap="round" opacity={0.9} />
          <path d="M 165 58 Q 163 59 161 58" fill="none" stroke={INK} strokeWidth={1.1} opacity={0.45} strokeLinecap="round" />
          <path d="M 158 62.5 Q 160.5 67 158.5 71.5" fill="none" stroke={collar} strokeWidth={2.6} strokeLinecap="round" />
        </g>
      );
    }

    case 'hair_frost_tusks': {
      const base = '#eab308';
      const shadow = '#a16207';
      const hi = '#fef08a';
      return (
        <g>
          {/* Compact Bull / Sabre Shatter Tusks (Imperial Gold) */}
          <path
            d="M 122 65 C 114 65, 109 62, 106 52 C 104 64, 111 73, 121 73 Z"
            fill={base}
            stroke={INK}
            strokeWidth={2.3}
            strokeLinejoin="round"
          />
          <path
            d="M 106 52 C 104 64, 111 73, 121 73 L 121 70 C 113 70, 107 63, 106 52 Z"
            fill={shadow}
          />
          <path d="M 119 65.5 C 113 65, 109 61, 107 55" fill="none" stroke={hi} strokeWidth={1.3} strokeLinecap="round" opacity={0.9} />
          <path d="M 116 65 Q 115 69 116.5 72 M 111 63 Q 110 67 111.5 70" fill="none" stroke={INK} strokeWidth={1.1} opacity={0.45} strokeLinecap="round" />
          <path d="M 122 64.5 Q 119.5 69 121.5 73.5" fill="none" stroke={collar} strokeWidth={2.6} strokeLinecap="round" />

          <path
            d="M 158 65 C 166 65, 171 62, 174 52 C 176 64, 169 73, 159 73 Z"
            fill={base}
            stroke={INK}
            strokeWidth={2.3}
            strokeLinejoin="round"
          />
          <path
            d="M 174 52 C 176 64, 169 73, 159 73 L 159 70 C 167 70, 173 63, 174 52 Z"
            fill={shadow}
          />
          <path d="M 161 65.5 C 167 65, 171 61, 173 55" fill="none" stroke={hi} strokeWidth={1.3} strokeLinecap="round" opacity={0.9} />
          <path d="M 164 65 Q 165 69 163.5 72 M 169 63 Q 170 67 168.5 70" fill="none" stroke={INK} strokeWidth={1.1} opacity={0.45} strokeLinecap="round" />
          <path d="M 158 64.5 Q 160.5 69 158.5 73.5" fill="none" stroke={collar} strokeWidth={2.6} strokeLinecap="round" />
        </g>
      );
    }

    case 'hair_frost_spires':
    default: {
      const base = '#1e293b';
      const shadow = '#0f172a';
      const hi = '#64748b';
      return (
        <g>
          {/* Captain Ginyu Iconic Short Ribbed Conical Horns (Obsidian Charcoal) */}
          <path
            d="M 122 64 C 116 63, 110 61, 106 61 C 106 65, 112 71, 121 72 Z"
            fill={base}
            stroke={INK}
            strokeWidth={2.3}
            strokeLinejoin="round"
          />
          <path
            d="M 106 61 C 106 65, 112 71, 121 72 L 121 69 C 114 68, 108 64, 106 61 Z"
            fill={shadow}
          />
          <path d="M 120 64.5 C 115 63.5, 110 62, 108 61.8" fill="none" stroke={hi} strokeWidth={1.3} strokeLinecap="round" opacity={0.85} />
          <path d="M 117 63.5 Q 116 67.5 117.5 71 M 113 62.5 Q 112 66 113.5 69.5 M 109.5 61.8 Q 108.5 64.5 110 67" fill="none" stroke={hi} strokeWidth={1} opacity={0.5} strokeLinecap="round" />

          <path
            d="M 158 64 C 164 63, 170 61, 174 61 C 174 65, 168 71, 159 72 Z"
            fill={base}
            stroke={INK}
            strokeWidth={2.3}
            strokeLinejoin="round"
          />
          <path
            d="M 174 61 C 174 65, 168 71, 159 72 L 159 69 C 166 68, 172 64, 174 61 Z"
            fill={shadow}
          />
          <path d="M 160 64.5 C 165 63.5, 170 62, 172 61.8" fill="none" stroke={hi} strokeWidth={1.3} strokeLinecap="round" opacity={0.85} />
          <path d="M 163 63.5 Q 164 67.5 162.5 71 M 167 62.5 Q 168 66 166.5 69.5 M 170.5 61.8 Q 171.5 64.5 170 67" fill="none" stroke={hi} strokeWidth={1} opacity={0.5} strokeLinecap="round" />
        </g>
      );
    }
  }
}

function renderEyes(
  eyeStyle: string,
  eyeColor: string,
  isRusty: boolean,
  browDrop: number,
  lineage?: LineageId,
  browColor?: string,
  browShadowColor?: string
) {
  const browY = 72 + browDrop;
  const eyeY = 79 + (isRusty ? 2 : 0);

  if (eyeStyle === 'cyber_visor' && !isRusty) {
    return (
      <g>
        <path
          d="M 125 74 L 155 74 L 153 84 L 140 86 L 127 84 Z"
          fill={eyeColor}
          stroke={INK}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <path d="M 128 77 L 150 77 L 148 80 L 130 80 Z" fill="#ffffff" opacity={0.65} />
      </g>
    );
  }

  const lidOffset =
    eyeStyle === 'stoic' ? 1.8 : eyeStyle === 'sharp' ? 1 : eyeStyle === 'determined' ? -0.5 : 0.4;
  const pupilR = eyeStyle === 'sharp' ? 1.7 : eyeStyle === 'determined' ? 2.4 : 2.1;

  // Rusty eyes look slightly tired/half-lidded with angled worried brows; each lineage gets distinct brows
  const isFrostVillain = lineage === 'frost' && !isRusty;
  const isPrimalBrow = lineage === 'primal' && !isRusty;
  const isVeridianBrow = lineage === 'veridian' && !isRusty;
  const browStroke = isRusty ? 2.5 : isPrimalBrow ? 3.3 : 2.7;
  const activeBrowColor = !isRusty && browColor ? browColor : INK;

  const leftBrowPath = isRusty
    ? `M 126 ${browY + 2} L 137 ${browY - 1}`
    : isFrostVillain
    ? `M 126 ${browY - 0.8} L 138 ${browY + 3}`
    : isVeridianBrow || eyeStyle === 'fierce'
    ? `M 126 ${browY - 0.5} L 137 ${browY + 2.2}`
    : `M 126 ${browY} L 137 ${browY + 1.8}`;
  const rightBrowPath = isRusty
    ? `M 154 ${browY + 2} L 143 ${browY - 1}`
    : isFrostVillain
    ? `M 154 ${browY - 0.8} L 142 ${browY + 3}`
    : isVeridianBrow || eyeStyle === 'fierce'
    ? `M 154 ${browY - 0.5} L 143 ${browY + 2.2}`
    : `M 154 ${browY} L 143 ${browY + 1.8}`;

  const eyeH = isRusty ? 4.2 : 6 - lidOffset;

  return (
    <g>
      {/* Left eye */}
      <path
        d={`M 127 ${eyeY - 1} L 137 ${eyeY + 0.5} L 136 ${eyeY + eyeH} L 128 ${eyeY + eyeH - 0.5} Z`}
        fill="#f8fafc"
        stroke={INK}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <circle cx={133} cy={eyeY + eyeH * 0.48} r={pupilR} fill={eyeColor} />
      <circle cx={132.4} cy={eyeY + eyeH * 0.36} r={0.8} fill="#ffffff" />

      {/* Right eye */}
      <path
        d={`M 153 ${eyeY - 1} L 143 ${eyeY + 0.5} L 144 ${eyeY + eyeH} L 152 ${eyeY + eyeH - 0.5} Z`}
        fill="#f8fafc"
        stroke={INK}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <circle cx={147} cy={eyeY + eyeH * 0.48} r={pupilR} fill={eyeColor} />
      <circle cx={146.4} cy={eyeY + eyeH * 0.36} r={0.8} fill="#ffffff" />

      {/* Lineage-Distinct / Weary Brows */}
      {isVeridianBrow ? (
        <g>
          {/* Piccolo-inspired sculpted Namekian brow ridges */}
          <path
            d={`M 126 ${browY - 0.5} L 138 ${browY + 2.2} L 137 ${browY + 4.8} L 126.5 ${browY + 2.4} Z`}
            fill={activeBrowColor}
          />
          <path d={`M 126 ${browY - 0.5} L 138 ${browY + 2.2}`} stroke={INK} strokeWidth={1.3} strokeLinecap="round" fill="none" />
          <path d={`M 127 ${browY + 2.6} L 137 ${browY + 4.8}`} stroke={browShadowColor || INK} strokeWidth={1.4} strokeLinecap="round" fill="none" />

          <path
            d={`M 154 ${browY - 0.5} L 142 ${browY + 2.2} L 143 ${browY + 4.8} L 153.5 ${browY + 2.4} Z`}
            fill={activeBrowColor}
          />
          <path d={`M 154 ${browY - 0.5} L 142 ${browY + 2.2}`} stroke={INK} strokeWidth={1.3} strokeLinecap="round" fill="none" />
          <path d={`M 153 ${browY + 2.6} L 143 ${browY + 4.8}`} stroke={browShadowColor || INK} strokeWidth={1.4} strokeLinecap="round" fill="none" />

          {/* Center brow furrow */}
          <path d={`M 140 ${browY + 4} L 140 ${browY + 7.5}`} stroke={INK} strokeWidth={1.2} opacity={0.7} strokeLinecap="round" fill="none" />
        </g>
      ) : (
        <>
          <path d={leftBrowPath} stroke={activeBrowColor} strokeWidth={browStroke} strokeLinecap="round" fill="none" />
          <path d={rightBrowPath} stroke={activeBrowColor} strokeWidth={browStroke} strokeLinecap="round" fill="none" />
        </>
      )}
    </g>
  );
}

function renderScars(scarStyle: string) {
  switch (scarStyle) {
    case 'cheek_cross':
      return (
        <g stroke="#7f1d1d" strokeWidth={1.6} strokeLinecap="round" opacity={0.85}>
          <path d="M 129 88 L 135 94" />
          <path d="M 135 88 L 129 94" />
        </g>
      );
    case 'brow_slash':
      return (
        <path
          d="M 131 67 L 132 88"
          stroke="#7f1d1d"
          strokeWidth={1.6}
          strokeLinecap="round"
          opacity={0.85}
        />
      );
    case 'x_scar':
      return (
        <path
          d="M 145 87 L 153 96"
          stroke="#7f1d1d"
          strokeWidth={1.8}
          strokeLinecap="round"
          opacity={0.85}
        />
      );
    case 'cyber_lines':
      return (
        <g stroke="#334155" strokeWidth={1.15} strokeLinecap="round" fill="none" opacity={0.8}>
          <path d="M 126 83 L 131 87 L 131 99" />
          <path d="M 154 83 L 149 87 L 149 99" />
          <circle cx={126} cy={83} r={1} fill="#38bdf8" />
          <circle cx={154} cy={83} r={1} fill="#38bdf8" />
        </g>
      );
    case 'battle_band':
      return (
        <g>
          <rect
            x={134}
            y={82}
            width={12}
            height={4.2}
            rx={1}
            fill="#f1f5f9"
            stroke={INK}
            strokeWidth={1.3}
          />
          <line x1={137} y1={82} x2={137} y2={86.2} stroke="#94a3b8" strokeWidth={0.9} />
          <line x1={143} y1={82} x2={143} y2={86.2} stroke="#94a3b8" strokeWidth={0.9} />
        </g>
      );
    default:
      return null;
  }
}

export const FighterAvatarSVG: React.FC<FighterAvatarSVGProps> = ({
  lineage,
  appearance,
  level,
  activeFormIndex = 0,
  activeEquipmentId = null,
  isRusty = false,
  consistencyState,
  size = 280,
  charging = false,
  actionState = 'idle',
  bodyOutlineColor,
  className = '',
}) => {
  const bodyInk = bodyOutlineColor ?? INK;
  const rawUid = useId();
  const uid = rawUid.replace(/:/g, '');

  const effectiveState = consistencyState ?? (isRusty ? 'rusty' : 'prime');
  const effRusty = isRusty || effectiveState === 'rusty';
  const isHighEnergy = !effRusty && (effectiveState === 'streak' || effectiveState === 'zenkai');

  const physiqueTier = getPhysiqueTier(level);
  const spec = applyLineageSilhouette(
    getPhysiqueSpec(physiqueTier.tier, appearance.bodyFrame === 'fem'),
    lineage
  );
  const forms = getUnlockedTransformations(lineage, level);
  const safeFormIdx = effRusty ? 0 : Math.max(0, Math.min(activeFormIndex, forms.length - 1));
  const activeForm = forms[safeFormIdx] || forms[0];

  const isTransformed = !effRusty && activeForm.index > 0;
  const isOverdrive = isTransformed && activeForm.overdriveGrade > 0;
  const showAura = !effRusty && (isTransformed || charging || physiqueTier.tier >= 4 || isHighEnergy);
  const showLightning = !effRusty && (activeForm.lightning || charging || effectiveState === 'zenkai');

  const skin = appearance.skinColor || '#f2c4a2';
  const skinShadow = shadeHex(skin, -22);
  const skinHi = shadeHex(skin, 28);

  const hairColor = isTransformed && activeForm.hairColor ? activeForm.hairColor : appearance.hairColor || '#111827';
  const hairShadow = shadeHex(hairColor, -28);
  const hairHi = shadeHex(hairColor, 34);

  const eyeColor = isTransformed && activeForm.eyeColor ? activeForm.eyeColor : appearance.eyeColor || '#0f172a';
  const auraColor = isRusty
    ? '#7f1d1d'
    : isTransformed
      ? activeForm.auraColor
      : appearance.auraColor || '#f59e0b';
  const auraHi = shadeHex(auraColor, 55);

  const topPal = getTopPalette(appearance.topId);
  const topShadow = shadeHex(topPal.primary, -26);
  const topHi = shadeHex(topPal.primary, 24);

  const botPal = getBottomPalette(appearance.bottomId);
  const botShadow = shadeHex(botPal.primary, -26);

  const bootPal = getBootPalette(appearance.bootsId);
  const bootShadow = shadeHex(bootPal.primary, -24);

  const tailColor =
    isTransformed && activeForm.hairColor && activeForm.hairColor.toLowerCase().includes('f')
      ? shadeHex(hairColor, -10)
      : '#6b4226';
  const tailShadow = shadeHex(tailColor, -28);

  // Coordinates anchored cleanly inside viewBox 280x340
  const CX = 140;
  const hipY = 198;
  const waistY = 188;
  const shY = spec.shoulderY;
  const shX = spec.shoulderW;
  const trapY = 112.5 - spec.trapLift * 0.45;

  // Dynamic torso/head transforms for Rusty slump & Combat Action states
  let sceneTransform = '';
  let upperTransform = '';
  let headTransform = '';
  if (actionState === 'attack') {
    sceneTransform = 'translate(8, -2) rotate(4.5 140 270)';
  } else if (actionState === 'guard') {
    sceneTransform = 'translate(-2, 4)';
  } else if (actionState === 'hit') {
    sceneTransform = 'translate(-9, 3) rotate(-6.5 140 270)';
  } else if (actionState === 'beam') {
    sceneTransform = 'translate(4, -2)';
  }
  if (isRusty) {
    upperTransform = 'translate(0, 6) rotate(3.2 140 198)';
    headTransform = 'translate(2, 6) rotate(7.5 140 100)';
  }

  // Leg joint geometry
  const lHip: Pt = { x: CX - spec.hipW * 0.56, y: hipY };
  const rHip: Pt = { x: CX + spec.hipW * 0.56, y: hipY };
  const lKnee: Pt = { x: CX - spec.stanceSpread * 0.85, y: 252 };
  const rKnee: Pt = { x: CX + spec.stanceSpread * 0.85, y: 252 };
  const lAnkle: Pt = { x: CX - spec.stanceSpread, y: 294 };
  const rAnkle: Pt = { x: CX + spec.stanceSpread, y: 294 };

  const thighBaggy = botPal.baggy ? 1.25 : 1;
  const lThigh = limbPath(lHip, lKnee, spec.thighW * thighBaggy, spec.thighW * 1.06 * thighBaggy, spec.calfW * 1.05 * thighBaggy);
  const rThigh = limbPath(rHip, rKnee, spec.thighW * thighBaggy, spec.thighW * 1.06 * thighBaggy, spec.calfW * 1.05 * thighBaggy);
  const lShin = limbPath(lKnee, lAnkle, spec.calfW * thighBaggy, spec.calfW * 1.12 * (botPal.baggy ? 1.18 : 1), spec.calfW * 0.72);
  const rShin = limbPath(rKnee, rAnkle, spec.calfW * thighBaggy, spec.calfW * 1.12 * (botPal.baggy ? 1.18 : 1), spec.calfW * 0.72);

  // Arm joint geometry
  const lShoulder: Pt = { x: CX - shX * 0.94, y: shY + 4 };
  const rShoulder: Pt = { x: CX + shX * 0.94, y: shY + 4 };

  const lElbow: Pt =
    actionState === 'guard'
      ? { x: CX - shX * 0.82, y: shY + 34 }
      : actionState === 'beam'
        ? { x: CX - shX * 0.78, y: shY + 36 }
        : { x: CX - shX - 10, y: shY + 36 };
  const lWrist: Pt =
    actionState === 'guard'
      ? { x: CX - 10, y: shY + 12 }
      : actionState === 'beam'
        ? { x: CX + 4, y: shY + 38 }
        : { x: CX - shX - 3, y: shY + 71 };

  const rElbow: Pt =
    actionState === 'guard'
      ? { x: CX + shX * 0.82, y: shY + 34 }
      : actionState === 'beam'
        ? { x: CX + shX + 16, y: shY + 24 }
        : actionState === 'attack'
          ? { x: CX + shX + 18, y: shY + 26 }
          : { x: CX + shX + 10, y: shY + 36 };
  const rWrist: Pt =
    actionState === 'guard'
      ? { x: CX + 10, y: shY + 12 }
      : actionState === 'beam'
        ? { x: CX + shX + 36, y: shY + 22 }
        : actionState === 'attack'
          ? { x: CX + shX + 36, y: shY + 14 }
          : { x: CX + shX + 3, y: shY + 71 };

  const lUpperArm = limbPath(lShoulder, lElbow, spec.bicepR * 1.02, spec.bicepR * 1.12, spec.forearmR * 1.02);
  const lForearm = limbPath(lElbow, lWrist, spec.forearmR * 1.06, spec.forearmR * 1.14, spec.forearmR * 0.76);
  const rUpperArm = limbPath(rShoulder, rElbow, spec.bicepR * 1.02, spec.bicepR * 1.12, spec.forearmR * 1.02);
  const rForearm = limbPath(rElbow, rWrist, spec.forearmR * 1.06, spec.forearmR * 1.14, spec.forearmR * 0.76);
  const equipmentAnchors = {
    cx: CX,
    shY,
    shX,
    waistY,
    faceW: spec.faceW,
    forearmR: spec.forearmR,
    fistR: spec.fistR,
    calfW: spec.calfW,
    lElbow,
    rElbow,
    lWrist,
    rWrist,
    lAnkle,
    rAnkle,
  };

  // Scouter appearance
  const hasScouter =
    appearance.accessoryId === 'acc_scouter_emerald' ||
    appearance.accessoryId === 'acc_scouter_elite';
  const scouterTint = isRusty
    ? '#ef4444'
    : appearance.accessoryId === 'acc_scouter_elite'
      ? '#ef4444'
      : appearance.scouterColor || '#10b981';

  // Lightning bolt paths scaling with overdriveGrade
  const baseBolts = [
    'M 86 108 L 72 132 L 84 138 L 66 176',
    'M 196 98 L 214 128 L 200 134 L 220 174',
    'M 96 206 L 78 234 L 94 242 L 76 284',
  ];
  const extraBolts = [
    'M 190 206 L 208 232 L 194 240 L 212 280',
    'M 110 42 L 92 66 L 104 72 L 88 94',
    'M 174 38 L 194 60 L 180 68 L 198 92',
    'M 140 16 L 128 34 L 146 40 L 136 56',
  ];
  const boltCount = isOverdrive
    ? Math.min(7, 3 + activeForm.overdriveGrade)
    : showLightning
      ? 3
      : 0;
  const activeBolts = [...baseBolts, ...extraBolts].slice(0, boltCount);

  const svgHeight = size;
  const svgWidth = Math.round((size * 280) / 340);

  return (
    <svg
      width={svgWidth}
      height={svgHeight}
      viewBox="0 0 280 340"
      className={className}
      role="img"
      aria-label={`HyperGravity ${lineage} fighter level ${level}`}
      style={{ display: 'block', maxWidth: '100%' }}
    >
      <defs>
        <radialGradient id={`${uid}-aura-glow`} cx="50%" cy="56%" r="50%">
          <stop offset="0%" stopColor={auraColor} stopOpacity={isRusty ? 0.16 : isTransformed ? 0.56 : 0.34} />
          <stop offset="65%" stopColor={auraColor} stopOpacity={isRusty ? 0.05 : 0.16} />
          <stop offset="100%" stopColor={auraColor} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${uid}-beam-orb`} cx="45%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={1} />
          <stop offset="45%" stopColor={auraHi} stopOpacity={0.95} />
          <stop offset="80%" stopColor={auraColor} stopOpacity={0.65} />
          <stop offset="100%" stopColor={auraColor} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${uid}-scouter-lens`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={scouterTint} stopOpacity={0.78} />
          <stop offset="100%" stopColor={shadeHex(scouterTint, -30)} stopOpacity={0.48} />
        </linearGradient>
        <linearGradient id={`${uid}-cape`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>

      {/* =========================
          AURA & BACKGROUND FX
         ========================= */}
      <ellipse cx={CX} cy={190} rx={118} ry={136} fill={`url(#${uid}-aura-glow)`} />

      {isRusty && (
        <ellipse
          cx={CX}
          cy={186}
          rx={72}
          ry={110}
          fill="#7f1d1d"
          opacity={0.09}
        />
      )}

      {showAura && (
        <g className="anim-aura" style={{ transformOrigin: `${CX}px 312px` }}>
          {/* Outer roaring spiky DBZ flame silhouette */}
          <path
            d={`M 68 310 L 42 254 L 62 246 L 34 196 L 62 184 L 46 132 L 74 126 L 62 76 L 94 74 L 96 28 L 122 52 L 140 8 L 158 52 L 184 28 L 186 74 L 218 76 L 206 126 L 234 132 L 218 184 L 246 196 L 218 246 L 238 254 L 212 310 Z`}
            fill={auraColor}
            opacity={isTransformed || charging ? 0.56 : 0.24}
          />
          {/* Inner sharp white-hot core aura spikes */}
          <path
            d={`M 82 310 L 66 254 L 80 242 L 60 194 L 82 180 L 72 132 L 94 120 L 86 78 L 110 74 L 116 38 L 130 60 L 140 24 L 150 60 L 164 38 L 170 74 L 194 78 L 186 120 L 208 132 L 198 180 L 220 194 L 200 242 L 214 254 L 198 310 Z`}
            fill={auraHi}
            opacity={isTransformed || charging ? 0.52 : 0.16}
          />
        </g>
      )}

      {/* Tier 4/5 floating ground stones & rising Ki sparks */}
      {!isRusty && (physiqueTier.tier >= 4 || charging || isTransformed) && (
        <g opacity={0.85}>
          <circle cx={68} cy={272} r={2.8} fill={auraHi} />
          <circle cx={216} cy={258} r={2.4} fill={auraHi} />
          <circle cx={58} cy={170} r={2.1} fill={auraColor} />
          <circle cx={224} cy={156} r={2.5} fill={auraColor} />
          <polygon points="56,304 64,299 68,307" fill="#64748b" stroke={INK} strokeWidth={1.6} />
          <polygon points="218,302 227,296 229,305" fill="#475569" stroke={INK} strokeWidth={1.6} />
        </g>
      )}

      {/* Ground contact shadow */}
      <ellipse
        cx={CX}
        cy={318}
        rx={isRusty ? 52 : spec.stanceSpread + 34}
        ry={10}
        fill="#040609"
        opacity={0.62}
      />

      {/* Action state background effects */}
      {actionState === 'attack' && (
        <g stroke={auraHi} strokeWidth={2.5} strokeLinecap="round" opacity={0.68}>
          <line x1={18} y1={118} x2={72} y2={118} />
          <line x1={12} y1={154} x2={68} y2={154} />
          <line x1={26} y1={194} x2={78} y2={194} />
        </g>
      )}
      {actionState === 'hit' && (
        <g>
          <polygon
            points="140,88 158,128 202,118 176,154 214,174 170,186 184,226 142,198 112,232 114,188 70,178 106,150 84,114 126,128"
            fill="#fef08a"
            stroke="#ef4444"
            strokeWidth={3}
            opacity={0.85}
          />
        </g>
      )}

      {/* Main Fighter Scene Group */}
      <g transform={sceneTransform}>
        {/* =========================
            BACK ACCESSORIES & TAIL
           ========================= */}
        {appearance.accessoryId === 'acc_back_sword' && (
          <g>
            {/* Diagonal scabbard behind torso */}
            <path
              d={`M ${CX - 34} 226 L ${CX + 38} 102 L ${CX + 48} 108 L ${CX - 24} 232 Z`}
              fill="#1e293b"
              stroke={INK}
              strokeWidth={2.8}
              strokeLinejoin="round"
            />
            <line
              x1={CX - 28}
              y1={222}
              x2={CX + 42}
              y2={106}
              stroke="#64748b"
              strokeWidth={2}
            />
            {/* Hilt & crossguard over viewer-right shoulder */}
            <path
              d={`M ${CX + 30} 98 L ${CX + 58} 114`}
              stroke="#facc15"
              strokeWidth={6}
              strokeLinecap="round"
            />
            <path
              d={`M ${CX + 44} 105 L ${CX + 62} 74`}
              stroke="#f59e0b"
              strokeWidth={7}
              strokeLinecap="round"
            />
            <path
              d={`M ${CX + 44} 105 L ${CX + 62} 74`}
              stroke={INK}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeDasharray="2 5"
            />
            <circle cx={CX + 64} cy={71} r={4.5} fill="#fbbf24" stroke={INK} strokeWidth={2.2} />
          </g>
        )}

        {appearance.accessoryId === 'acc_weighted_cape' && (
          <g>
            <path
              d={`M ${CX - spec.shoulderW - 6} ${shY + 8} Q ${CX - spec.shoulderW - 22} 224 ${CX - spec.shoulderW - 14} 298 Q ${CX} 288 ${CX + spec.shoulderW + 14} 298 Q ${CX + spec.shoulderW + 22} 224 ${CX + spec.shoulderW + 6} ${shY + 8} Z`}
              fill={`url(#${uid}-cape)`}
              stroke={INK}
              strokeWidth={3}
              strokeLinejoin="round"
            />
            {/* Dramatic vertical fold shadows */}
            <path
              d={`M ${CX - 24} ${shY + 26} L ${CX - 34} 290 L ${CX - 18} 292 L ${CX - 10} ${shY + 28} Z`}
              fill="#cbd5e1"
              opacity={0.8}
            />
            <path
              d={`M ${CX + 22} ${shY + 24} L ${CX + 38} 292 L ${CX + 18} 292 L ${CX + 8} ${shY + 26} Z`}
              fill="#94a3b8"
              opacity={0.55}
            />
          </g>
        )}

        {/* Primal Monkey Tail (adopts sweeping tail curve, Primal only; Frost has no tail) */}
        {appearance.tailEnabled && lineage === 'primal' && (
          <g>
            <path
              d={`M ${CX + spec.hipW * 0.4} 204 C ${CX + 86} 218, ${CX + 106} 190, ${CX + 96} 162 C ${CX + 92} 150, ${CX + 84} 148, ${CX + 88} 164`}
              fill="none"
              stroke={INK}
              strokeWidth={15}
              strokeLinecap="round"
            />
            <path
              d={`M ${CX + spec.hipW * 0.4} 204 C ${CX + 86} 218, ${CX + 106} 190, ${CX + 96} 162 C ${CX + 92} 150, ${CX + 84} 148, ${CX + 88} 164`}
              fill="none"
              stroke={tailColor}
              strokeWidth={9.5}
              strokeLinecap="round"
            />
            <path
              d={`M ${CX + 56} 206 C ${CX + 86} 210, ${CX + 98} 190, ${CX + 94} 166`}
              fill="none"
              stroke={tailShadow}
              strokeWidth={2.8}
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Back hair layer rendered strictly behind torso, shoulders, and arms */}
        {(lineage === 'primal' || lineage === 'cyber') && (
          <g transform={upperTransform}>
            <g transform={headTransform}>
              {renderBackHair(appearance.hairStyle, hairColor, hairShadow, hairHi)}
            </g>
          </g>
        )}

        {/* =========================
            LEGS & BOTTOMS
           ========================= */}
        <g>
          {/* Left Thigh */}
          <path d={lThigh.hull} fill={botPal.primary} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={lThigh.shadow} fill={botShadow} opacity={0.78} />
          {/* Right Thigh */}
          <path d={rThigh.hull} fill={botPal.primary} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={rThigh.shadow} fill={botShadow} opacity={0.78} />

          {/* Left Shin */}
          <path d={lShin.hull} fill={botPal.primary} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={lShin.shadow} fill={botShadow} opacity={0.78} />
          {/* Right Shin */}
          <path d={rShin.hull} fill={botPal.primary} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={rShin.shadow} fill={botShadow} opacity={0.78} />

          {/* Pelvis gusset connecting thighs */}
          <path
            d={`M ${CX - spec.hipW} 192 L ${CX + spec.hipW} 192 L ${CX + spec.hipW * 0.92} 222 L ${CX} 230 L ${CX - spec.hipW * 0.92} 222 Z`}
            fill={botPal.primary}
            stroke={INK}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <path d={`M ${CX} 194 L ${CX + spec.hipW} 194 L ${CX + spec.hipW * 0.9} 222 L ${CX} 229 Z`} fill={botShadow} opacity={0.5} />

          {/* Baggy gi fold lines or tactical seam accents */}
          {botPal.baggy ? (
            <g stroke={INK} strokeWidth={1.8} fill="none" strokeLinecap="round" opacity={0.75}>
              <path d={`M ${lKnee.x - 9} 236 Q ${lKnee.x} 245 ${lKnee.x + 8} 238`} />
              <path d={`M ${rKnee.x - 8} 238 Q ${rKnee.x} 245 ${rKnee.x + 9} 236`} />
              <path d={`M ${lKnee.x - 6} 266 L ${lAnkle.x - 8} 280`} />
              <path d={`M ${rKnee.x + 6} 266 L ${rAnkle.x + 8} 280`} />
            </g>
          ) : (
            <g fill="none">
              {appearance.bottomId === 'bot_training_joggers' && (
                <>
                  <line x1={lHip.x - spec.thighW * 0.85} y1={206} x2={lAnkle.x - spec.calfW * 0.6} y2={288} stroke={botPal.accent} strokeWidth={3} />
                  <line x1={rHip.x + spec.thighW * 0.85} y1={206} x2={rAnkle.x + spec.calfW * 0.6} y2={288} stroke={botPal.accent} strokeWidth={3} />
                </>
              )}
              {botPal.cyber && (
                <>
                  <path d={`M ${lHip.x} 214 L ${lKnee.x} 252 L ${lAnkle.x} 282`} stroke={botPal.accent} strokeWidth={2.2} opacity={0.9} />
                  <path d={`M ${rHip.x} 214 L ${rKnee.x} 252 L ${rAnkle.x} 282`} stroke={botPal.accent} strokeWidth={2.2} opacity={0.9} />
                </>
              )}
              {botPal.armored && (
                <>
                  <path d={`M ${lHip.x - spec.thighW * 0.8} 206 L ${lKnee.x - 8} 244 L ${lKnee.x + 8} 240 L ${lHip.x + 4} 208 Z`} fill={botPal.accent} stroke={INK} strokeWidth={2.2} />
                  <path d={`M ${rHip.x + spec.thighW * 0.8} 206 L ${rKnee.x + 8} 244 L ${rKnee.x - 8} 240 L ${rHip.x - 4} 208 Z`} fill={botPal.accent} stroke={INK} strokeWidth={2.2} />
                </>
              )}
            </g>
          )}
        </g>

        {/* =========================
            BOOTS / ANKLE WRAPS
           ========================= */}
        {(['left', 'right'] as const).map((side) => {
          const isLeft = side === 'left';
          const ank = isLeft ? lAnkle : rAnkle;
          const dir = isLeft ? -1 : 1;
          const cuffTop = bootPal.isWraps ? 280 : 272;
          const bootW = spec.calfW * 0.96 + (bootPal.isHeavy ? 4 : 0);

          return (
            <g key={side}>
              {/* Boot shaft */}
              <path
                d={`M ${ank.x - bootW} ${cuffTop} L ${ank.x + bootW} ${cuffTop} L ${ank.x + bootW * 0.9} 304 L ${ank.x - bootW * 0.9} 304 Z`}
                fill={bootPal.primary}
                stroke={INK}
                strokeWidth={2.8}
                strokeLinejoin="round"
              />
              {/* Cel shadow right */}
              <path
                d={`M ${ank.x + 1} ${cuffTop + 2} L ${ank.x + bootW - 1} ${cuffTop + 2} L ${ank.x + bootW * 0.85} 303 L ${ank.x + 1} 303 Z`}
                fill={bootShadow}
                opacity={0.72}
              />
              {/* Foot toe box angled outward slightly */}
              <path
                d={`M ${ank.x - bootW * 0.92} 298 L ${ank.x + bootW * 0.92} 298 Q ${ank.x + dir * (bootW + 13)} 304 ${ank.x + dir * (bootW + 11)} 314 L ${ank.x - dir * (bootW * 0.85)} 315 Z`}
                fill={bootPal.isWraps ? '#1e293b' : bootPal.primary}
                stroke={INK}
                strokeWidth={2.8}
                strokeLinejoin="round"
              />
              {/* Sole */}
              <path
                d={`M ${ank.x - dir * (bootW * 0.86)} 313 L ${ank.x + dir * (bootW + 12)} 312 L ${ank.x + dir * (bootW + 11)} 318 L ${ank.x - dir * (bootW * 0.86)} 318 Z`}
                fill={bootPal.sole}
                stroke={INK}
                strokeWidth={2}
              />
              {/* Details by boot style */}
              {bootPal.isWraps && (
                <g stroke="#94a3b8" strokeWidth={1.6}>
                  <line x1={ank.x - bootW + 1} y1={286} x2={ank.x + bootW - 1} y2={288} />
                  <line x1={ank.x - bootW + 1} y1={293} x2={ank.x + bootW - 1} y2={295} />
                </g>
              )}
              {!bootPal.isWraps && (
                <>
                  {/* Cuff trim */}
                  <rect
                    x={ank.x - bootW - 1}
                    y={cuffTop}
                    width={bootW * 2 + 2}
                    height={6}
                    rx={2}
                    fill={bootPal.trim}
                    stroke={INK}
                    strokeWidth={2.2}
                  />
                  {/* Center stripe or shin guard plate */}
                  {bootPal.isShinGuard ? (
                    <path
                      d={`M ${ank.x - 5} ${cuffTop + 6} L ${ank.x + 5} ${cuffTop + 6} L ${ank.x + 4} 301 L ${ank.x - 4} 301 Z`}
                      fill={bootPal.trim}
                      stroke={INK}
                      strokeWidth={1.8}
                    />
                  ) : (
                    <line
                      x1={ank.x}
                      y1={cuffTop + 6}
                      x2={ank.x}
                      y2={300}
                      stroke={bootPal.trim}
                      strokeWidth={3.5}
                    />
                  )}
                </>
              )}
            </g>
          );
        })}

        <ActiveEquipmentLayer
          equipmentId={activeEquipmentId}
          layer="legs"
          anchors={equipmentAnchors}
          actionState={actionState}
          uid={uid}
        />

        {/* =========================
            UPPER BODY (Slumps when Rusty)
           ========================= */}
        <g transform={upperTransform}>
          {/* Torso Base / Neck / Traps */}
          <path
            d={`M ${CX - spec.neckW} 96 L ${CX + spec.neckW} 96 L ${CX + spec.neckW + 2} ${trapY} L ${CX + shX} ${shY} L ${CX + spec.waistW} ${waistY} L ${CX + spec.hipW} ${hipY} L ${CX - spec.hipW} ${hipY} L ${CX - spec.waistW} ${waistY} L ${CX - shX} ${shY} L ${CX - spec.neckW - 2} ${trapY} Z`}
            fill={skin}
            stroke={bodyInk}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          {/* Neck cel shadow */}
          <path
            d={`M ${CX - spec.neckW} 96 L ${CX + spec.neckW} 96 L ${CX + spec.neckW} 112 Q ${CX} 118 ${CX - spec.neckW} 110 Z`}
            fill={skinShadow}
            opacity={0.55}
          />
          {/* Clavicle & trap contour lines */}
          <path
            d={`M ${CX - spec.shoulderW * 0.56} ${shY + 6} Q ${CX} ${shY + 12} ${CX + spec.shoulderW * 0.56} ${shY + 6}`}
            fill="none"
            stroke={INK}
            strokeWidth={1.6}
            opacity={physiqueTier.tier >= 2 ? 0.68 : 0.35}
          />
          {physiqueTier.tier >= 3 && (
            <g stroke={INK} strokeWidth={1.5} opacity={0.55} fill="none">
              <path d={`M ${CX - spec.neckW - 2} ${114 - spec.trapLift * 0.4} L ${CX - spec.shoulderW * 0.52} ${shY + 2}`} />
              <path d={`M ${CX + spec.neckW + 2} ${114 - spec.trapLift * 0.4} L ${CX + spec.shoulderW * 0.52} ${shY + 2}`} />
            </g>
          )}

          {/* =========================
              TOP GARMENTS
             ========================= */}
          {appearance.topId === 'top_gravity_tank' && (
            <g>
              <path
                d={`M ${CX - shX * 0.85 - 1} ${shY - 1.5} L ${CX - spec.neckW - 3.5} ${trapY - 2} L ${CX - spec.neckW * 0.55} ${trapY} Q ${CX} ${shY + 14} ${CX + spec.neckW * 0.55} ${trapY} L ${CX + spec.neckW + 3.5} ${trapY - 2} L ${CX + shX * 0.85 + 1} ${shY - 1.5} L ${CX + shX * 0.7} ${shY + 22} Q ${CX + spec.waistW * 1.1} 158 ${CX + spec.waistW} ${waistY + 4} L ${CX - spec.waistW} ${waistY + 4} Q ${CX - spec.waistW * 1.1} 158 ${CX - shX * 0.7} ${shY + 22} Z`}
                fill={topPal.primary}
                stroke={INK}
                strokeWidth={2.8}
                strokeLinejoin="round"
              />
              <path
                d={`M ${CX + 4} ${shY + 8} L ${CX + spec.neckW + 2} ${trapY - 1} L ${CX + shX * 0.85} ${shY} L ${CX + shX * 0.7} ${shY + 22} L ${CX + spec.waistW} ${waistY + 4} L ${CX + 4} ${waistY + 4} Z`}
                fill={topShadow}
                opacity={0.7}
              />
              {/* Compression chest seam & physique striations */}
              <path
                d={`M ${CX - shX * 0.44} ${shY + 28} Q ${CX - 4} ${shY + 34} ${CX} ${shY + 29} Q ${CX + 4} ${shY + 34} ${CX + shX * 0.44} ${shY + 28}`}
                fill="none"
                stroke={INK}
                strokeWidth={physiqueTier.tier >= 3 ? 2.2 : 1.4}
                opacity={0.75}
              />
              {physiqueTier.tier >= 3 && (
                <g stroke={INK} strokeWidth={1.6} opacity={0.62}>
                  <line x1={CX} y1={shY + 22} x2={CX} y2={waistY - 2} />
                  <line x1={CX - 10} y1={shY + 42} x2={CX + 10} y2={shY + 42} />
                  {physiqueTier.tier >= 4 && (
                    <>
                      <line x1={CX - 9} y1={shY + 51} x2={CX + 9} y2={shY + 51} />
                      <line x1={CX - spec.waistW * 0.72} y1={shY + 38} x2={CX - spec.waistW * 0.55} y2={waistY - 5} />
                      <line x1={CX + spec.waistW * 0.72} y1={shY + 38} x2={CX + spec.waistW * 0.55} y2={waistY - 5} />
                    </>
                  )}
                </g>
              )}
              {/* Cyber chest core node for cyber lineage */}
              {lineage === 'cyber' && (
                <circle cx={CX} cy={shY + 24} r={5} fill="#0e141d" stroke="#22d3ee" strokeWidth={2} />
              )}
              <line x1={CX - 12} y1={shY + 18} x2={CX + 12} y2={shY + 18} stroke={topPal.accent} strokeWidth={2} opacity={0.75} />
            </g>
          )}

          {(appearance.topId === 'top_dojo_gi' ||
            appearance.topId === 'top_weighted_gi' ||
            appearance.topId === 'top_primal_gi' ||
            appearance.topId === 'top_veridian_tunic') && (
            <g>
              {/* Inner undershirt / V-neck */}
              <path
                d={`M ${CX - spec.neckW - 2} ${trapY - 1.5} L ${CX - spec.neckW * 0.5} ${trapY} Q ${CX} ${shY + 12} ${CX + spec.neckW * 0.5} ${trapY} L ${CX + spec.neckW + 2} ${trapY - 1.5} L ${CX + shX * 0.72} ${shY + 36} L ${CX - shX * 0.72} ${shY + 36} Z`}
                fill={
                  appearance.topId === 'top_weighted_gi'
                    ? '#0f172a'
                    : appearance.topId === 'top_primal_gi'
                      ? '#1e293b'
                      : topPal.secondary
                }
                stroke={INK}
                strokeWidth={2.6}
              />
              {/* Main overlapping gi / tunic */}
              <path
                d={`M ${CX - shX - 1} ${shY - 1.5} L ${CX - spec.neckW - 3.5} ${trapY - 2} L ${CX + 3} ${shY + 38} L ${CX + spec.neckW + 3.5} ${trapY - 2} L ${CX + shX + 1} ${shY - 1.5} L ${CX + spec.waistW + 6} ${waistY + 6} L ${CX - spec.waistW - 6} ${waistY + 6} Z`}
                fill={topPal.primary}
                stroke={INK}
                strokeWidth={3}
                strokeLinejoin="round"
              />
              {/* Cel shadow side */}
              <path
                d={`M ${CX + 2} ${shY + 38} L ${CX + spec.neckW + 3} ${trapY - 1.5} L ${CX + shX} ${shY} L ${CX + spec.waistW + 6} ${waistY + 6} L ${CX + 2} ${waistY + 6} Z`}
                fill={topShadow}
                opacity={0.72}
              />
              {/* Overlapping lapel line */}
              <path
                d={`M ${CX - spec.neckW - 3} ${trapY} L ${CX + 5} ${shY + 42} L ${CX + spec.neckW + 3} ${trapY}`}
                fill="none"
                stroke={appearance.topId === 'top_veridian_tunic' ? topPal.secondary : INK}
                strokeWidth={2.8}
              />
              {/* Weighted gi shoulder mantle pads */}
              {appearance.topId === 'top_weighted_gi' && (
                <g>
                  <path
                    d={`M ${CX - shX - 6} ${shY + 6} Q ${CX - shX * 0.55} ${shY - 12} ${CX - 10} ${shY - 4} L ${CX - 16} ${shY + 14} L ${CX - shX - 2} ${shY + 18} Z`}
                    fill="#f8fafc"
                    stroke={INK}
                    strokeWidth={2.8}
                    strokeLinejoin="round"
                  />
                  <path
                    d={`M ${CX + shX + 6} ${shY + 6} Q ${CX + shX * 0.55} ${shY - 12} ${CX + 10} ${shY - 4} L ${CX + 16} ${shY + 14} L ${CX + shX + 2} ${shY + 18} Z`}
                    fill="#cbd5e1"
                    stroke={INK}
                    strokeWidth={2.8}
                    strokeLinejoin="round"
                  />
                </g>
              )}
              {/* Small martial emblem patch on chest */}
              {(appearance.topId === 'top_dojo_gi' || appearance.topId === 'top_primal_gi') && (
                <circle cx={CX - spec.waistW * 0.65} cy={shY + 26} r={5.5} fill="#fef08a" stroke={INK} strokeWidth={1.8} />
              )}
              {/* Gi highlight wedge */}
              <path
                d={`M ${CX - shX * 0.65} ${shY + 6} L ${CX - shX * 0.35} ${shY + 10} L ${CX - spec.waistW * 0.62} ${waistY - 6} Z`}
                fill={topHi}
                opacity={0.34}
              />
            </g>
          )}

          {appearance.topId === 'top_cyber_weave' && (
            <g>
              <path
                d={`M ${CX - shX - 1} ${shY - 1.5} L ${CX - spec.neckW - 3.5} ${trapY - 2} L ${CX + spec.neckW + 3.5} ${trapY - 2} L ${CX + shX + 1} ${shY - 1.5} L ${CX + spec.waistW + 2} ${waistY + 6} L ${CX - spec.waistW - 2} ${waistY + 6} Z`}
                fill={topPal.primary}
                stroke={INK}
                strokeWidth={3}
                strokeLinejoin="round"
              />
              <path
                d={`M ${CX + 2} ${trapY} L ${CX + shX} ${shY + 1} L ${CX + spec.waistW + 2} ${waistY + 6} L ${CX + 2} ${waistY + 6} Z`}
                fill={topShadow}
                opacity={0.68}
              />
              {/* Glowing cyan telemetry seams & chest reactor */}
              <path
                d={`M ${CX - shX * 0.72} ${shY + 8} L ${CX - spec.waistW * 0.65} ${waistY} M ${CX + shX * 0.72} ${shY + 8} L ${CX + spec.waistW * 0.65} ${waistY}`}
                stroke={topPal.accent}
                strokeWidth={2.2}
                opacity={0.9}
              />
              <polygon
                points={`${CX},${shY + 14} ${CX + 8},${shY + 23} ${CX},${shY + 32} ${CX - 8},${shY + 23}`}
                fill="#0e141d"
                stroke={topPal.accent}
                strokeWidth={2.2}
              />
            </g>
          )}

          {appearance.topId === 'top_sparring_harness' && (
            <g>
              {/* Dark base compression tee */}
              <path
                d={`M ${CX - shX * 0.88 - 1} ${shY - 1.5} L ${CX - spec.neckW - 3.5} ${trapY - 2} Q ${CX} ${shY + 12} ${CX + spec.neckW + 3.5} ${trapY - 2} L ${CX + shX * 0.88 + 1} ${shY - 1.5} L ${CX + shX * 0.72} ${shY + 22} L ${CX + spec.waistW} ${waistY + 4} L ${CX - spec.waistW} ${waistY + 4} L ${CX - shX * 0.72} ${shY + 22} Z`}
                fill={topPal.secondary}
                stroke={INK}
                strokeWidth={2.6}
                strokeLinejoin="round"
              />
              {/* Padded sparring vest plates */}
              <path
                d={`M ${CX - shX * 0.76} ${shY + 1} L ${CX - spec.neckW - 2} ${trapY + 1} L ${CX - 4} ${shY + 14} L ${CX + 4} ${shY + 14} L ${CX + spec.neckW + 2} ${trapY + 1} L ${CX + shX * 0.76} ${shY + 1} L ${CX + spec.waistW + 2} ${waistY} L ${CX - spec.waistW - 2} ${waistY} Z`}
                fill={topPal.primary}
                stroke={INK}
                strokeWidth={2.8}
                strokeLinejoin="round"
              />
              <line x1={CX} y1={shY + 14} x2={CX} y2={waistY} stroke={topPal.accent} strokeWidth={2.5} />
              <line x1={CX - spec.waistW * 0.7} y1={shY + 30} x2={CX + spec.waistW * 0.7} y2={shY + 30} stroke={INK} strokeWidth={2} />
            </g>
          )}

          {(appearance.topId === 'top_frost_lamellar' || appearance.topId === 'top_starforge_cuirass') && (
            <g>
              <path
                d={`M ${CX - shX - 1} ${shY - 1.5} L ${CX - spec.neckW - 3.5} ${trapY - 2} L ${CX + spec.neckW + 3.5} ${trapY - 2} L ${CX + shX + 1} ${shY - 1.5} L ${CX + spec.waistW + 2} ${waistY + 6} L ${CX - spec.waistW - 2} ${waistY + 6} Z`}
                fill={topPal.secondary}
                stroke={INK}
                strokeWidth={3}
                strokeLinejoin="round"
              />
              {/* Segmented breastplate */}
              <path
                d={`M ${CX - shX * 0.88} ${shY + 2} L ${CX + shX * 0.88} ${shY + 2} L ${CX + spec.waistW + 3} ${waistY - 1} L ${CX - spec.waistW - 3} ${waistY - 1} Z`}
                fill={topPal.primary}
                stroke={INK}
                strokeWidth={2.8}
                strokeLinejoin="round"
              />
              <path
                d={`M ${CX + 2} ${shY + 3} L ${CX + shX * 0.88} ${shY + 2} L ${CX + spec.waistW + 3} ${waistY - 1} L ${CX + 2} ${waistY - 1} Z`}
                fill={topShadow}
                opacity={0.62}
              />
              {/* Lamellar / Starforge chest ribs & crest */}
              <line x1={CX - spec.waistW + 2} y1={shY + 30} x2={CX + spec.waistW - 2} y2={shY + 30} stroke={topPal.accent} strokeWidth={2.2} />
              <line x1={CX - spec.waistW + 2} y1={shY + 44} x2={CX + spec.waistW - 2} y2={shY + 44} stroke={topPal.accent} strokeWidth={2.2} />
              <polygon
                points={`${CX},${shY + 10} ${CX + 7},${shY + 19} ${CX},${shY + 27} ${CX - 7},${shY + 19}`}
                fill={topPal.accent}
                stroke={INK}
                strokeWidth={1.8}
              />
            </g>
          )}

          {appearance.topId === 'top_slacker_tracksuit' && (
            <g>
              <path
                d={`M ${CX - shX - 1} ${shY - 1.5} L ${CX - spec.neckW - 4} ${trapY - 2} L ${CX + spec.neckW + 4} ${trapY - 2} L ${CX + shX + 1} ${shY - 1.5} L ${CX + spec.waistW + 3} ${waistY + 6} L ${CX - spec.waistW - 3} ${waistY + 6} Z`}
                fill={topPal.primary}
                stroke={INK}
                strokeWidth={3}
                strokeLinejoin="round"
              />
              {/* Cream racing stripe across chest */}
              <rect
                x={CX - spec.shoulderW * 0.72}
                y={shY + 20}
                width={spec.shoulderW * 1.44}
                height={11}
                fill={topPal.secondary}
                stroke={INK}
                strokeWidth={2}
              />
              {/* Zipper line */}
              <line x1={CX} y1={trapY} x2={CX} y2={waistY + 5} stroke={INK} strokeWidth={2.5} />
              <line x1={CX + 3} y1={trapY} x2={CX + 3} y2={waistY + 5} stroke="#f59e0b" strokeWidth={1.2} />
            </g>
          )}

          {(appearance.topId === 'top_vanguard_armor' || appearance.topId === 'top_royal_suit') && (
            <g>
              {/* Dark undersuit base */}
              <path
                d={`M ${CX - shX - 1} ${shY - 1.5} L ${CX - spec.neckW - 3.5} ${trapY - 2} L ${CX + spec.neckW + 3.5} ${trapY - 2} L ${CX + shX + 1} ${shY - 1.5} L ${CX + spec.waistW} ${waistY + 8} L ${CX - spec.waistW} ${waistY + 8} Z`}
                fill={appearance.topId === 'top_royal_suit' ? topPal.primary : topPal.secondary}
                stroke={INK}
                strokeWidth={3}
                strokeLinejoin="round"
              />
              {/* Ribbed Battle Armor Cuirass */}
              <path
                d={`M ${CX - shX * 0.85} ${shY + 2} L ${CX + shX * 0.85} ${shY + 2} L ${CX + spec.waistW + 2} ${waistY - 2} L ${CX - spec.waistW - 2} ${waistY - 2} Z`}
                fill={appearance.topId === 'top_royal_suit' ? topPal.secondary : topPal.primary}
                stroke={INK}
                strokeWidth={2.8}
                strokeLinejoin="round"
              />
              {/* Gold/brown chest straps */}
              <path
                d={`M ${CX - shX * 0.56} ${shY + 2} L ${CX - shX * 0.4} ${shY + 28} L ${CX - spec.waistW * 0.72} ${shY + 28}`}
                fill="none"
                stroke={topPal.accent}
                strokeWidth={6}
                strokeLinejoin="round"
              />
              <path
                d={`M ${CX + shX * 0.56} ${shY + 2} L ${CX + shX * 0.4} ${shY + 28} L ${CX + spec.waistW * 0.72} ${shY + 28}`}
                fill="none"
                stroke={topPal.accent}
                strokeWidth={6}
                strokeLinejoin="round"
              />
              {/* Horizontal abdominal armor ribs */}
              <g stroke="#94a3b8" strokeWidth={2} opacity={0.8}>
                <line x1={CX - spec.waistW + 3} y1={shY + 34} x2={CX + spec.waistW - 3} y2={shY + 34} />
                <line x1={CX - spec.waistW + 3} y1={shY + 45} x2={CX + spec.waistW - 3} y2={shY + 45} />
                <line x1={CX - spec.waistW + 3} y1={shY + 55} x2={CX + spec.waistW - 3} y2={shY + 55} />
              </g>
              {/* Hip armor plates for Vanguard */}
              {appearance.topId === 'top_vanguard_armor' && (
                <g>
                  <path
                    d={`M ${CX - spec.hipW - 6} 214 L ${CX - spec.waistW} 191 L ${CX - 4} 194 L ${CX - 10} 218 Z`}
                    fill={topPal.accent}
                    stroke={INK}
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                  />
                  <path
                    d={`M ${CX + spec.hipW + 6} 214 L ${CX + spec.waistW} 191 L ${CX + 4} 194 L ${CX + 10} 218 Z`}
                    fill={shadeHex(topPal.accent, -20)}
                    stroke={INK}
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                  />
                </g>
              )}
              {/* Royal Suit gold crest */}
              {appearance.topId === 'top_royal_suit' && (
                <path
                  d={`M ${CX - 6} ${shY + 16} L ${CX + 6} ${shY + 16} L ${CX} ${shY + 26} Z`}
                  fill="#facc15"
                  stroke={INK}
                  strokeWidth={1.6}
                />
              )}
            </g>
          )}

          {/* Safe fallback so no character ever renders shirtless */}
          {![
            'top_gravity_tank',
            'top_dojo_gi',
            'top_weighted_gi',
            'top_primal_gi',
            'top_veridian_tunic',
            'top_cyber_weave',
            'top_sparring_harness',
            'top_frost_lamellar',
            'top_starforge_cuirass',
            'top_slacker_tracksuit',
            'top_vanguard_armor',
            'top_royal_suit',
          ].includes(appearance.topId) && (
            <g>
              <path
                d={`M ${CX - shX * 0.94} ${shY} L ${CX - spec.neckW - 2} ${trapY - 1} L ${CX + spec.neckW + 2} ${trapY - 1} L ${CX + shX * 0.94} ${shY} L ${CX + spec.waistW + 4} ${waistY + 6} L ${CX - spec.waistW - 4} ${waistY + 6} Z`}
                fill={topPal.primary}
                stroke={INK}
                strokeWidth={3}
                strokeLinejoin="round"
              />
              <path
                d={`M ${CX + 2} ${trapY} L ${CX + shX * 0.94} ${shY} L ${CX + spec.waistW + 4} ${waistY + 6} L ${CX + 2} ${waistY + 6} Z`}
                fill={topShadow}
                opacity={0.68}
              />
            </g>
          )}

          {/* Belt / Martial Sash */}
          <g>
            <rect
              x={CX - spec.waistW - 4}
              y={waistY}
              width={(spec.waistW + 4) * 2}
              height={11}
              rx={3}
              fill={
                appearance.topId === 'top_weighted_gi'
                  ? '#dc2626'
                  : appearance.topId === 'top_vanguard_armor' || appearance.topId === 'top_cyber_weave'
                    ? '#1e293b'
                    : appearance.topId === 'top_royal_suit' || appearance.topId === 'top_starforge_cuirass'
                      ? '#facc15'
                      : appearance.topId === 'top_slacker_tracksuit'
                        ? '#f1f5f9'
                        : appearance.topId === 'top_frost_lamellar'
                          ? '#bae6fd'
                          : topPal.secondary
              }
              stroke={INK}
              strokeWidth={2.6}
            />
            {(appearance.topId === 'top_dojo_gi' ||
              appearance.topId === 'top_weighted_gi' ||
              appearance.topId === 'top_primal_gi' ||
              appearance.topId === 'top_veridian_tunic') && (
              <g>
                <path
                  d={`M ${CX - 3} ${waistY + 8} L ${CX - 13} ${waistY + 34} L ${CX - 4} ${waistY + 31} L ${CX + 2} ${waistY + 10} Z`}
                  fill={appearance.topId === 'top_weighted_gi' ? '#dc2626' : topPal.secondary}
                  stroke={INK}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
                <path
                  d={`M ${CX + 2} ${waistY + 8} L ${CX + 13} ${waistY + 31} L ${CX + 5} ${waistY + 34} L ${CX - 2} ${waistY + 10} Z`}
                  fill={shadeHex(appearance.topId === 'top_weighted_gi' ? '#dc2626' : topPal.secondary, -18)}
                  stroke={INK}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
                <circle cx={CX} cy={waistY + 6} r={5} fill={appearance.topId === 'top_weighted_gi' ? '#dc2626' : topPal.secondary} stroke={INK} strokeWidth={2.3} />
              </g>
            )}
          </g>

          <ActiveEquipmentLayer
            equipmentId={activeEquipmentId}
            layer="torso"
            anchors={equipmentAnchors}
            actionState={actionState}
            uid={uid}
          />

          {/* =========================
              ARMS (Dynamic Muscular Limbs)
             ========================= */}
          {(['left', 'right'] as const).map((side) => {
            const isLeft = side === 'left';
            const sh = isLeft ? lShoulder : rShoulder;
            const el = isLeft ? lElbow : rElbow;
            const wr = isLeft ? lWrist : rWrist;
            const upper = isLeft ? lUpperArm : rUpperArm;
            const fore = isLeft ? lForearm : rForearm;
            const isLongSleeve =
              appearance.topId === 'top_slacker_tracksuit' ||
              appearance.topId === 'top_cyber_weave' ||
              appearance.topId === 'top_royal_suit';
            const isPauldronTop =
              appearance.topId === 'top_frost_lamellar' ||
              appearance.topId === 'top_starforge_cuirass' ||
              appearance.topId === 'top_vanguard_armor';
            const isRoyalGlove = appearance.topId === 'top_royal_suit';
            const isGiSleeve =
              appearance.topId === 'top_dojo_gi' ||
              appearance.topId === 'top_weighted_gi' ||
              appearance.topId === 'top_veridian_tunic';
            const armFill = isLongSleeve
              ? topPal.primary
              : appearance.topId === 'top_royal_suit'
                ? '#1d4ed8'
                : skin;
            const armShadow = shadeHex(armFill, -22);
            const hasWristband =
              isGiSleeve ||
              appearance.topId === 'top_primal_gi' ||
              appearance.topId === 'top_sparring_harness' ||
              appearance.bootsId === 'boot_wrist_wraps';
            const wbColor =
              appearance.bootsId === 'boot_wrist_wraps'
                ? '#f1f5f9'
                : appearance.topId === 'top_weighted_gi'
                  ? '#dc2626'
                  : appearance.topId === 'top_primal_gi'
                    ? '#78350f'
                    : appearance.topId === 'top_veridian_tunic'
                      ? '#d1fae5'
                      : '#1e3a8a';

            const shoulderFill = isLongSleeve ? topPal.primary : skin;
            const armInk = isLongSleeve ? INK : bodyInk;

            const elbowBumpX = el.x + (isLeft ? -spec.forearmR * 0.72 : spec.forearmR * 0.72);
            const elbowBumpR = spec.forearmR * 0.38;

            return (
              <g key={side}>
                {/* Seamless Arm Ink Outline Pass (eliminates elbow/shoulder seam lines) */}
                <circle cx={sh.x} cy={sh.y} r={spec.deltR} fill={armInk} stroke={armInk} strokeWidth={6} />
                <path d={upper.hull} fill={armInk} stroke={armInk} strokeWidth={6} strokeLinejoin="round" />
                <path d={fore.hull} fill={armInk} stroke={armInk} strokeWidth={6} strokeLinejoin="round" />
                <circle cx={elbowBumpX} cy={el.y} r={elbowBumpR} fill={armInk} stroke={armInk} strokeWidth={6} />

                {/* Seamless Arm Fill Pass */}
                <circle cx={sh.x} cy={sh.y} r={spec.deltR} fill={shoulderFill} stroke="none" />
                <path d={upper.hull} fill={armFill} stroke="none" />
                <path d={fore.hull} fill={armFill} stroke="none" />
                <circle cx={elbowBumpX} cy={el.y} r={elbowBumpR} fill={armFill} stroke="none" />
                <path d={upper.shadow} fill={armShadow} opacity={0.7} />
                <path d={fore.shadow} fill={armShadow} opacity={0.7} />

                {/* Inner elbow crease connected to inner elbow outline, curving upward */}
                <path
                  d={`M ${el.x + (isLeft ? spec.forearmR * 1.04 : -spec.forearmR * 1.04)} ${el.y} Q ${el.x + (isLeft ? spec.forearmR * 0.55 : -spec.forearmR * 0.55)} ${el.y - 1.2} ${el.x + (isLeft ? 1 : -1)} ${el.y - 3}`}
                  fill="none"
                  stroke={INK}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                {/* Cyber panel lines on forearms */}
                {lineage === 'cyber' && (
                  <circle cx={wr.x + (isLeft ? -4 : 4)} cy={wr.y - 12} r={2.2} fill="#22d3ee" stroke={INK} strokeWidth={1.2} />
                )}

                {/* Short gi sleeve cuff (aligned perpendicular to upper arm) */}
                {isGiSleeve && (
                  <path
                    d={`M ${sh.x - spec.deltR - 4.5} ${sh.y - spec.deltR * 0.35} Q ${sh.x} ${sh.y - spec.deltR * 2.2 - 3} ${sh.x + spec.deltR + 4.5} ${sh.y - spec.deltR * 0.35} L ${sh.x + spec.deltR + 4.8} ${sh.y + spec.deltR + 4.2} L ${sh.x - spec.deltR - 4.8} ${sh.y + spec.deltR + 4.2} Z`}
                    transform={`rotate(${((Math.atan2(el.y - sh.y, el.x - sh.x) * 180) / Math.PI - 90).toFixed(2)} ${sh.x} ${sh.y})`}
                    fill={topPal.primary}
                    stroke={INK}
                    strokeWidth={2.7}
                    strokeLinejoin="round"
                  />
                )}

                {/* Wristband / Battle Gloves */}
                {hasWristband && (
                  <circle
                    cx={wr.x}
                    cy={wr.y - 6}
                    r={spec.forearmR * 0.88}
                    fill={wbColor}
                    stroke={INK}
                    strokeWidth={2.4}
                  />
                )}
                {/* Clenched Martial Fist */}
                <circle
                  cx={wr.x}
                  cy={wr.y + 1}
                  r={spec.fistR}
                  fill={isRoyalGlove ? '#f8fafc' : skin}
                  stroke={INK}
                  strokeWidth={2.8}
                />
                <line
                  x1={wr.x - 3}
                  y1={wr.y + 2}
                  x2={wr.x + 3}
                  y2={wr.y + 2}
                  stroke={INK}
                  strokeWidth={1.5}
                />
              </g>
            );
          })}

          <ActiveEquipmentLayer
            equipmentId={activeEquipmentId}
            layer="arms"
            anchors={equipmentAnchors}
            actionState={actionState}
            uid={uid}
          />

          {/* Armored shoulder pauldrons (rendered in front of arms, anchored to lShoulder/rShoulder & deltR) */}
          {(appearance.topId === 'top_frost_lamellar' || appearance.topId === 'top_starforge_cuirass') && (
            <g>
              <path
                d={`M ${lShoulder.x - spec.deltR - 5} ${lShoulder.y + spec.deltR + 4} Q ${lShoulder.x - spec.deltR - 9} ${lShoulder.y - spec.deltR - 9} ${lShoulder.x + spec.deltR * 0.35} ${lShoulder.y - spec.deltR - 5.5} L ${CX - shX * 0.44} ${lShoulder.y - spec.deltR - 2} L ${CX - shX * 0.5} ${lShoulder.y + spec.deltR + 4} Q ${lShoulder.x} ${lShoulder.y + spec.deltR + 6} ${lShoulder.x - spec.deltR - 5} ${lShoulder.y + spec.deltR + 4} Z`}
                fill={topPal.primary}
                stroke={INK}
                strokeWidth={2.6}
                strokeLinejoin="round"
              />
              <path
                d={`M ${rShoulder.x + spec.deltR + 5} ${rShoulder.y + spec.deltR + 4} Q ${rShoulder.x + spec.deltR + 9} ${rShoulder.y - spec.deltR - 9} ${rShoulder.x - spec.deltR * 0.35} ${rShoulder.y - spec.deltR - 5.5} L ${CX + shX * 0.44} ${rShoulder.y - spec.deltR - 2} L ${CX + shX * 0.5} ${rShoulder.y + spec.deltR + 4} Q ${rShoulder.x} ${rShoulder.y + spec.deltR + 6} ${rShoulder.x + spec.deltR + 5} ${rShoulder.y + spec.deltR + 4} Z`}
                fill={topShadow}
                stroke={INK}
                strokeWidth={2.6}
                strokeLinejoin="round"
              />
            </g>
          )}
          {appearance.topId === 'top_vanguard_armor' && (
            <g>
              <path
                d={`M ${lShoulder.x - spec.deltR - 5} ${lShoulder.y + spec.deltR + 4} Q ${lShoulder.x - spec.deltR - 8} ${lShoulder.y - spec.deltR - 8} ${lShoulder.x + spec.deltR * 0.45} ${lShoulder.y - spec.deltR - 6} L ${CX - shX * 0.42} ${lShoulder.y - spec.deltR - 2} L ${CX - shX * 0.44} ${lShoulder.y + spec.deltR + 4} Q ${lShoulder.x} ${lShoulder.y + spec.deltR + 6} ${lShoulder.x - spec.deltR - 5} ${lShoulder.y + spec.deltR + 4} Z`}
                fill={topPal.primary}
                stroke={INK}
                strokeWidth={2.8}
                strokeLinejoin="round"
              />
              <path
                d={`M ${rShoulder.x + spec.deltR + 5} ${rShoulder.y + spec.deltR + 4} Q ${rShoulder.x + spec.deltR + 8} ${rShoulder.y - spec.deltR - 8} ${rShoulder.x - spec.deltR * 0.45} ${rShoulder.y - spec.deltR - 6} L ${CX + shX * 0.42} ${rShoulder.y - spec.deltR - 2} L ${CX + shX * 0.44} ${rShoulder.y + spec.deltR + 4} Q ${rShoulder.x} ${rShoulder.y + spec.deltR + 6} ${rShoulder.x + spec.deltR + 5} ${rShoulder.y + spec.deltR + 4} Z`}
                fill="#cbd5e1"
                stroke={INK}
                strokeWidth={2.8}
                strokeLinejoin="round"
              />
              <path
                d={`M ${lShoulder.x - spec.deltR - 2} ${lShoulder.y + spec.deltR - 1} Q ${lShoulder.x - spec.deltR} ${lShoulder.y - spec.deltR - 2} ${lShoulder.x + spec.deltR * 0.45} ${lShoulder.y - spec.deltR - 4}`}
                stroke={topPal.accent}
                strokeWidth={3.2}
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={`M ${rShoulder.x + spec.deltR + 2} ${rShoulder.y + spec.deltR - 1} Q ${rShoulder.x + spec.deltR} ${rShoulder.y - spec.deltR - 2} ${rShoulder.x - spec.deltR * 0.45} ${rShoulder.y - spec.deltR - 4}`}
                stroke={topPal.accent}
                strokeWidth={3.2}
                strokeLinecap="round"
                fill="none"
              />
            </g>
          )}

          {/* Weighted Cape Shoulder Mantle Collar */}
          {appearance.accessoryId === 'acc_weighted_cape' && (
            <path
              d={`M ${CX - spec.shoulderW - 8} ${shY + 8} Q ${CX - spec.shoulderW * 0.6} ${shY - 14} ${CX} ${shY - 6} Q ${CX + spec.shoulderW * 0.6} ${shY - 14} ${CX + spec.shoulderW + 8} ${shY + 8} L ${CX + spec.shoulderW * 0.82} ${shY + 22} Q ${CX} ${shY + 12} ${CX - spec.shoulderW * 0.82} ${shY + 22} Z`}
              fill="#f8fafc"
              stroke={INK}
              strokeWidth={3}
              strokeLinejoin="round"
            />
          )}

          {/* =========================
              HEAD, FACE, HAIR & ACCESSORIES
             ========================= */}
          <g transform={headTransform}>
            {/* Halo hovering behind/above crown */}
            {appearance.accessoryId === 'acc_halo' && (
              <g>
                <ellipse
                  cx={CX}
                  cy={16}
                  rx={32}
                  ry={7}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth={7}
                  opacity={0.4}
                />
                <ellipse
                  cx={CX}
                  cy={16}
                  rx={30}
                  ry={6}
                  fill="none"
                  stroke={INK}
                  strokeWidth={6}
                />
                <ellipse
                  cx={CX}
                  cy={16}
                  rx={30}
                  ry={6}
                  fill="none"
                  stroke="#fde047"
                  strokeWidth={3.2}
                />
              </g>
            )}

            {/* Ears (Veridian pointed / Human rounded) */}
            {lineage === 'veridian' ? (
              <g>
                <path
                  d={`M ${CX - spec.faceW + 1} 76 L ${CX - spec.faceW - 13} 62 L ${CX - spec.faceW - 7} 85 L ${CX - spec.faceW + 2.5} 87 Z`}
                  fill={skin}
                  stroke={INK}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                />
                <path
                  d={`M ${CX + spec.faceW - 1} 76 L ${CX + spec.faceW + 13} 62 L ${CX + spec.faceW + 7} 85 L ${CX + spec.faceW - 2.5} 87 Z`}
                  fill={skinShadow}
                  stroke={INK}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                />
              </g>
            ) : (
              <g>
                <ellipse cx={CX - spec.faceW - 1} cy={83} rx={4.2} ry={6.5} fill={skin} stroke={INK} strokeWidth={2.4} />
                <ellipse cx={CX + spec.faceW + 1} cy={83} rx={4.2} ry={6.5} fill={skinShadow} stroke={INK} strokeWidth={2.4} />
              </g>
            )}

            {/* Sculpted Lineage-Specific Head / Jaw Silhouette */}
            {lineage === 'primal' && (
              <path
                d={`M ${CX - spec.faceW} 70 Q ${CX - spec.faceW} 53 ${CX} 53 Q ${CX + spec.faceW} 53 ${CX + spec.faceW} 70 L ${CX + spec.faceW} 89 L ${CX + 9} ${spec.jawY - 1} L ${CX - 9} ${spec.jawY - 1} L ${CX - spec.faceW} 89 Z`}
                fill={skin}
                stroke={INK}
                strokeWidth={2.9}
                strokeLinejoin="round"
              />
            )}
            {lineage === 'cyber' && (
              <path
                d={`M ${CX - spec.faceW} 68 L ${CX - spec.faceW * 0.72} 53 L ${CX + spec.faceW * 0.72} 53 L ${CX + spec.faceW} 68 L ${CX + spec.faceW - 2} 86 L ${CX + 4} ${spec.jawY} L ${CX - 4} ${spec.jawY} L ${CX - spec.faceW + 2} 86 Z`}
                fill={skin}
                stroke={INK}
                strokeWidth={2.9}
                strokeLinejoin="round"
              />
            )}
            {lineage === 'veridian' && (
              <path
                d={`M ${CX - spec.faceW} 72 Q ${CX - spec.faceW} 52 ${CX} 52 Q ${CX + spec.faceW} 52 ${CX + spec.faceW} 72 L ${CX + spec.faceW - 2} 86 L ${CX + 5} ${spec.jawY - 1.5} L ${CX} ${spec.jawY + 2} L ${CX - 5} ${spec.jawY - 1.5} L ${CX - spec.faceW + 2} 86 Z`}
                fill={skin}
                stroke={INK}
                strokeWidth={2.9}
                strokeLinejoin="round"
              />
            )}
            {lineage === 'frost' && (
              <path
                d={`M ${CX - spec.faceW} 70 Q ${CX - spec.faceW} 52 ${CX} 52 Q ${CX + spec.faceW} 52 ${CX + spec.faceW} 70 L ${CX + spec.faceW - 3} 86 L ${CX + 6} ${spec.jawY} Q ${CX} ${spec.jawY + 2} ${CX - 6} ${spec.jawY} L ${CX - spec.faceW + 3} 86 Z`}
                fill={skin}
                stroke={INK}
                strokeWidth={2.9}
                strokeLinejoin="round"
              />
            )}
            {/* Cheek / jaw right-side cel shadow */}
            <path
              d={`M ${CX + 4} 54 Q ${CX + spec.faceW} 55 ${CX + spec.faceW} 72 L ${CX + spec.faceW - 2} 88 L ${CX + 4} ${spec.jawY} Q ${CX + 10} 86 ${CX + 8} 68 Z`}
              fill={skinShadow}
              opacity={0.42}
            />

            {/* Frost Smooth Forehead Bio-Gem Dome (old hardcoded side horn ridges removed) */}
            {lineage === 'frost' && (
              <g>
                <path
                  d={`M ${CX - spec.faceW + 1} 65 Q ${CX} 48 ${CX + spec.faceW - 1} 65 Q ${CX} 60 ${CX - spec.faceW + 1} 65 Z`}
                  fill="#0f172a"
                  opacity={0.22}
                />
                <ellipse
                  cx={CX}
                  cy={60}
                  rx={11}
                  ry={6.5}
                  fill={shadeHex(auraColor, -20)}
                  stroke={INK}
                  strokeWidth={2.1}
                />
                <ellipse cx={CX - 3} cy={58} rx={4} ry={2} fill="#ffffff" opacity={0.55} />
              </g>
            )}

            {/* Cyber Panel Seams */}
            {lineage === 'cyber' && (
              <g stroke="#334155" strokeWidth={1.1} opacity={0.7}>
                <line x1={CX - spec.faceW + 3} y1={72} x2={CX - spec.faceW + 6} y2={92} />
                <line x1={CX + spec.faceW - 3} y1={72} x2={CX + spec.faceW - 6} y2={92} />
              </g>
            )}

            {/* Face features */}
            {renderEyes(
              appearance.eyeStyle,
              eyeColor,
              isRusty,
              isRusty ? 2 : 0,
              lineage,
              lineage === 'veridian' ? skinHi : undefined,
              lineage === 'veridian' ? skinShadow : undefined
            )}
            {renderScars(appearance.scarStyle)}

            {/* Lineage-Distinct Nose */}
            {lineage === 'cyber' ? (
              <path
                d={`M ${CX} 84.5 L ${CX + 2} 89.5 L ${CX - 1} 90`}
                fill="none"
                stroke={INK}
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : lineage === 'veridian' ? (
              <path
                d={`M ${CX - 0.5} 85 Q ${CX + 1.5} 88.5 ${CX} 90.5`}
                fill="none"
                stroke={INK}
                strokeWidth={1.6}
                strokeLinecap="round"
              />
            ) : lineage === 'frost' ? (
              <g fill={INK} stroke={INK} strokeLinecap="round">
                <path
                  d={`M ${CX} 85.2 L ${CX} 88.8`}
                  fill="none"
                  strokeWidth={1.3}
                  opacity={0.75}
                />
                <circle cx={CX - 1.6} cy={89.8} r={0.75} stroke="none" />
                <circle cx={CX + 1.6} cy={89.8} r={0.75} stroke="none" />
              </g>
            ) : (
              <path
                d={`M ${CX - 1} 85 L ${CX + 2.5} 90 L ${CX - 1.5} 90.5`}
                fill="none"
                stroke={INK}
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Lineage-Distinct Mouth */}
            {isRusty ? (
              <path
                d={`M ${CX - 5} 96.5 Q ${CX} 94.5 ${CX + 5} 96.5`}
                fill="none"
                stroke={INK}
                strokeWidth={1.8}
                strokeLinecap="round"
              />
            ) : actionState === 'attack' || actionState === 'beam' ? (
              <path
                d={`M ${CX - 5.5} 94.5 L ${CX + 5.5} 94.5 L ${CX + 4} 99 L ${CX - 4} 99 Z`}
                fill="#f8fafc"
                stroke={INK}
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : lineage === 'cyber' ? (
              <path
                d={`M ${CX - 3.8} 96 L ${CX - 2.4} 95.3 L ${CX + 2.4} 95.3 L ${CX + 3.8} 96`}
                fill="none"
                stroke={INK}
                strokeWidth={1.7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : lineage === 'veridian' ? (
              <path
                d={`M ${CX - 4.5} 95.5 Q ${CX} 96.6 ${CX + 4.5} 95.5`}
                fill="none"
                stroke={INK}
                strokeWidth={1.7}
                strokeLinecap="round"
              />
            ) : lineage === 'frost' ? (
              <g>
                <path
                  d={`M ${CX - 5.2} 95.8 L ${CX + 0.5} 95.8 Q ${CX + 3.5} 95.8 ${CX + 5.5} 93.8`}
                  fill="none"
                  stroke={INK}
                  strokeWidth={1.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={`M ${CX - 1.5} 98 Q ${CX} 98.4 ${CX + 1.5} 98`}
                  fill="none"
                  stroke={skinShadow}
                  strokeWidth={1.1}
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <g>
                <path
                  d={`M ${CX - 5.5} 95.8 Q ${CX} 97.2 ${CX + 6} 94.2`}
                  fill="none"
                  stroke={INK}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={`M ${CX - 1.5} 98.5 L ${CX + 1.5} 98.5`}
                  fill="none"
                  stroke={skinShadow}
                  strokeWidth={1.2}
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Rusty Anime Sweat Drop */}
            {isRusty && (
              <g>
                <path
                  d={`M ${CX - spec.faceW + 3} 67 Q ${CX - spec.faceW - 1} 74 ${CX - spec.faceW + 3} 77 Q ${CX - spec.faceW + 7} 74 ${CX - spec.faceW + 3} 67 Z`}
                  fill="#7dd3fc"
                  stroke={INK}
                  strokeWidth={1.6}
                />
                <circle cx={CX - spec.faceW + 2} cy={73} r={1} fill="#ffffff" />
              </g>
            )}

            {/* Front Hair / Veridian Antennae / Frost Horns */}
            {lineage === 'veridian'
              ? renderVeridianAntennae(appearance.hairStyle, skin, skinShadow, skinHi)
              : lineage === 'frost'
              ? renderFrostHorns(appearance.hairStyle)
              : renderFrontHair(
                  appearance.hairStyle,
                  hairColor,
                  hairShadow,
                  hairHi,
                  skinHi,
                  isTransformed && activeForm.index >= 2
                )}

            {/* Headband Accessory */}
            {(appearance.accessoryId === 'acc_headband' || appearance.accessoryId === 'acc_dojo_wrap') && (
              <g>
                {/* Flowing wind tails on left */}
                <path
                  d={`M ${CX - spec.faceW} 68 Q ${CX - 34} 66 ${CX - 44} 82 L ${CX - 38} 84 Q ${CX - 28} 72 ${CX - spec.faceW + 1} 73 Z`}
                  fill="#dc2626"
                  stroke={INK}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
                <path
                  d={`M ${CX - spec.faceW} 71 Q ${CX - 30} 76 ${CX - 38} 96 L ${CX - 32} 97 Q ${CX - 24} 80 ${CX - spec.faceW + 1} 74 Z`}
                  fill="#b91c1c"
                  stroke={INK}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
                {/* Brow band */}
                <rect
                  x={CX - spec.faceW - 1}
                  y={64}
                  width={spec.faceW * 2 + 2}
                  height={7}
                  rx={2}
                  fill="#ef4444"
                  stroke={INK}
                  strokeWidth={2.2}
                />
                <rect
                  x={CX - 6}
                  y={65}
                  width={12}
                  height={5}
                  rx={1}
                  fill="#fbbf24"
                  stroke={INK}
                  strokeWidth={1.2}
                />
              </g>
            )}

            {/* Scouter Accessory (translucent glowing lens + target reticle) */}
            {hasScouter && (
              <g className={isRusty ? 'anim-flicker' : ''}>
                {/* Ear clamp chassis */}
                <rect
                  x={CX + spec.faceW - 1}
                  y={74}
                  width={8}
                  height={16}
                  rx={3}
                  fill="#e2e8f0"
                  stroke={INK}
                  strokeWidth={2.2}
                />
                {/* Translucent lens over viewer-right eye */}
                <rect
                  x={CX + 1}
                  y={72}
                  width={spec.faceW + 1}
                  height={15}
                  rx={2.5}
                  fill={`url(#${uid}-scouter-lens)`}
                  stroke={INK}
                  strokeWidth={2}
                />
                {/* Gloss stripe */}
                <line x1={CX + 3} y1={74} x2={CX + 8} y2={74} stroke="#ffffff" strokeWidth={1.4} opacity={0.8} />
                {/* Crosshair target reticle */}
                <circle
                  cx={CX + spec.faceW * 0.52}
                  cy={79.5}
                  r={3.8}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={0.9}
                  opacity={0.78}
                />
                <line
                  x1={CX + spec.faceW * 0.52 - 5}
                  y1={79.5}
                  x2={CX + spec.faceW * 0.52 + 5}
                  y2={79.5}
                  stroke="#ffffff"
                  strokeWidth={0.8}
                  opacity={0.7}
                />
              </g>
            )}
            <ActiveEquipmentLayer
              equipmentId={activeEquipmentId}
              layer="head"
              anchors={equipmentAnchors}
              actionState={actionState}
              uid={uid}
            />
          </g>
        </g>

        {/* =========================
            COMBAT ACTION OVERLAYS
           ========================= */}
        {actionState === 'guard' && (
          <g>
            <path
              d={`M ${CX - 54} 112 Q ${CX} 92 ${CX + 54} 112 L ${CX + 62} 226 Q ${CX} 248 ${CX - 62} 226 Z`}
              fill={auraColor}
              opacity={0.22}
              stroke={auraHi}
              strokeWidth={3}
            />
            <line x1={CX - 40} y1={134} x2={CX + 40} y2={208} stroke="#ffffff" strokeWidth={2.2} opacity={0.55} />
            <line x1={CX + 40} y1={134} x2={CX - 40} y2={208} stroke="#ffffff" strokeWidth={2.2} opacity={0.55} />
          </g>
        )}

        {actionState === 'beam' && (
          <g>
            <circle cx={rWrist.x + 8} cy={rWrist.y} r={34} fill={`url(#${uid}-beam-orb)`} />
            <circle cx={rWrist.x + 8} cy={rWrist.y} r={14} fill="#ffffff" />
            <ellipse
              cx={rWrist.x + 8}
              cy={rWrist.y}
              rx={28}
              ry={9}
              fill="none"
              stroke={auraHi}
              strokeWidth={2.5}
              opacity={0.9}
            />
            <ellipse
              cx={rWrist.x + 8}
              cy={rWrist.y}
              rx={9}
              ry={28}
              fill="none"
              stroke={auraHi}
              strokeWidth={2.5}
              opacity={0.9}
            />
          </g>
        )}
      </g>

      {/* =========================
          LIGHTNING ARCS (SSJ2 / OVERDRIVE)
         ========================= */}
      {showLightning &&
        activeBolts.map((d, i) => (
          <g
            key={d}
            className="anim-lightning"
            style={{ animationDelay: `${(i * 0.28).toFixed(2)}s` }}
          >
            <path
              d={d}
              fill="none"
              stroke={isOverdrive ? auraHi : '#38bdf8'}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.75}
            />
            <path
              d={d}
              fill="none"
              stroke="#ffffff"
              strokeWidth={2.1}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}

      {/* Hit flash overlay */}
      {actionState === 'hit' && (
        <rect x={0} y={0} width={280} height={340} fill="#ffffff" opacity={0.14} pointerEvents="none" />
      )}
    </svg>
  );
};
