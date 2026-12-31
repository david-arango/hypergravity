import React from 'react';
import { ItemRarity } from '../../types/rpgV2';

export interface EquipmentPoint {
  x: number;
  y: number;
}

export interface EquipmentAnatomyAnchors {
  cx: number;
  shY: number;
  shX: number;
  waistY: number;
  faceW: number;
  forearmR: number;
  fistR: number;
  calfW: number;
  lElbow: EquipmentPoint;
  rElbow: EquipmentPoint;
  lWrist: EquipmentPoint;
  rWrist: EquipmentPoint;
  lAnkle: EquipmentPoint;
  rAnkle: EquipmentPoint;
}

export interface ActiveEquipmentLayerProps {
  equipmentId?: string | null;
  layer: 'legs' | 'torso' | 'arms' | 'head';
  anchors: EquipmentAnatomyAnchors;
  actionState?: 'idle' | 'attack' | 'guard' | 'hit' | 'beam';
  uid: string;
}

const INK = '#0b0e14';

const EQUIPMENT_LAYER_MAP: Record<string, 'legs' | 'torso' | 'arms' | 'head'> = {
  eq_pulse_anklets: 'legs',
  eq_ion_thrusters: 'legs',
  eq_boss_radok_thrusters: 'legs',
  eq_vanguard_aegis: 'torso',
  eq_bastion_core: 'torso',
  eq_juggernaut_harness: 'torso',
  eq_tempest_rig: 'torso',
  eq_hypergravity_crown_core: 'torso',
  eq_boss_ginyar_core: 'torso',
  eq_boss_zeroth_singularity: 'torso',
  eq_iron_knuckles: 'arms',
  eq_gravity_hammer: 'arms',
  eq_zephyr_blades: 'arms',
  eq_ceramic_buckler: 'arms',
  eq_novice_focus_band: 'arms',
  eq_titan_gauntlets: 'arms',
  eq_reactive_bulwark: 'arms',
  eq_prism_resonator: 'arms',
  eq_colossus_maul: 'arms',
  eq_phantom_edges: 'arms',
  eq_solar_capacitor: 'arms',
  eq_worldbreaker_fists: 'arms',
  eq_chronoshift_blades: 'arms',
  eq_eternal_aegis: 'arms',
  eq_boss_nappor_gauntlets: 'arms',
  eq_boss_vex_bracers: 'arms',
  eq_harmonic_scouter: 'head',
  eq_starcore_lens: 'head',
};

export function getEquipmentLayer(equipmentId: string | null | undefined): 'legs' | 'torso' | 'arms' | 'head' | null {
  if (!equipmentId) return null;
  return EQUIPMENT_LAYER_MAP[equipmentId] ?? null;
}

function forearmAngleDeg(el: EquipmentPoint, wr: EquipmentPoint): number {
  return (Math.atan2(wr.y - el.y, wr.x - el.x) * 180) / Math.PI;
}

function forearmMid(el: EquipmentPoint, wr: EquipmentPoint, t = 0.65): EquipmentPoint {
  return {
    x: el.x + (wr.x - el.x) * t,
    y: el.y + (wr.y - el.y) * t,
  };
}

export const ActiveEquipmentLayer: React.FC<ActiveEquipmentLayerProps> = ({
  equipmentId,
  layer,
  anchors,
  actionState = 'idle',
}) => {
  if (!equipmentId || EQUIPMENT_LAYER_MAP[equipmentId] !== layer) {
    return null;
  }

  const {
    cx,
    shY,
    shX,
    waistY,
    faceW,
    forearmR,
    fistR,
    calfW,
    lElbow,
    rElbow,
    lWrist,
    rWrist,
    lAnkle,
    rAnkle,
  } = anchors;

  const chestY = shY + Math.round((waistY - shY) * 0.36);
  const chestW = Math.max(18, Math.round(shX * 0.56));
  const lAng = forearmAngleDeg(lElbow, lWrist);
  const rAng = forearmAngleDeg(rElbow, rWrist);
  const lMid = forearmMid(lElbow, lWrist, 0.58);
  const rMid = forearmMid(rElbow, rWrist, 0.58);
  const lGrip = forearmMid(lElbow, lWrist, 0.92);
  const rGrip = forearmMid(rElbow, rWrist, 0.92);
  const isAttacking = actionState === 'attack' || actionState === 'beam';
  const leftEyeX = cx - Math.max(6, faceW * 0.48);

  if (layer === 'legs') {
    switch (equipmentId) {
      case 'eq_pulse_anklets':
        return (
          <g data-equipment-id="eq_pulse_anklets" strokeLinejoin="round" strokeLinecap="round">
            {([
              { ank: lAnkle, dir: -1 },
              { ank: rAnkle, dir: 1 },
            ] as const).map(({ ank, dir }, idx) => (
              <g key={idx} transform={`translate(${ank.x}, ${ank.y - 6})`}>
                <rect x={-calfW - 2} y={-5} width={calfW * 2 + 4} height={9} rx={4} fill="#0c4a6e" stroke={INK} strokeWidth={2.2} />
                <rect x={-calfW} y={-2.5} width={calfW * 2} height={4} rx={2} fill="#38bdf8" />
                <path d={`M ${dir * (calfW + 2)} -4 L ${dir * (calfW + 7)} -0.5 L ${dir * (calfW + 2)} 3`} fill="none" stroke="#bae6fd" strokeWidth={2} />
              </g>
            ))}
          </g>
        );
      case 'eq_ion_thrusters':
        return (
          <g data-equipment-id="eq_ion_thrusters" strokeLinejoin="round" strokeLinecap="round">
            {([
              { ank: lAnkle, dir: -1 },
              { ank: rAnkle, dir: 1 },
            ] as const).map(({ ank, dir }, idx) => (
              <g key={idx} transform={`translate(${ank.x + dir * (calfW + 2)}, ${ank.y - 3})`}>
                <polygon points={`0,-10 ${dir * 12},-6 ${dir * 14},6 ${dir * 2},9 0,4`} fill="#0284c7" stroke={INK} strokeWidth={2.2} />
                <polygon points={`${dir * 3},-5 ${dir * 10},-3 ${dir * 10},3 ${dir * 3},5`} fill="#e0f2fe" />
                <path d={`M ${dir * 8} 8 L ${dir * 13} 18 L ${dir * 5} 12 Z`} fill="#38bdf8" opacity={0.85} />
              </g>
            ))}
          </g>
        );
      case 'eq_boss_radok_thrusters':
        return (
          <g data-equipment-id="eq_boss_radok_thrusters" strokeLinejoin="round" strokeLinecap="round">
            {([
              { ank: lAnkle, dir: -1 },
              { ank: rAnkle, dir: 1 },
            ] as const).map(({ ank, dir }, idx) => (
              <g key={idx} transform={`translate(${ank.x}, ${ank.y - 5})`}>
                <rect x={-calfW - 3} y={-6} width={calfW * 2 + 6} height={11} rx={3} fill="#1e293b" stroke={INK} strokeWidth={2.3} />
                <path
                  d={`M ${dir * (calfW + 1)} -12 L ${dir * (calfW + 15)} -7 L ${dir * (calfW + 17)} 7 L ${dir * (calfW + 3)} 11 Z`}
                  fill="#065f46"
                  stroke={INK}
                  strokeWidth={2.3}
                />
                <line x1={dir * (calfW + 6)} y1={-6} x2={dir * (calfW + 13)} y2={-4} stroke="#34d399" strokeWidth={2.4} />
                <polygon points={`${dir * 7},10 ${dir * 16},10 ${dir * 14},21 ${dir * 8},18`} fill="#10b981" opacity={0.85} />
              </g>
            ))}
          </g>
        );
      default:
        return null;
    }
  }

  if (layer === 'torso') {
    switch (equipmentId) {
      case 'eq_vanguard_aegis':
        return (
          <g data-equipment-id="eq_vanguard_aegis" strokeLinejoin="round" strokeLinecap="round">
            <path d={`M ${cx - chestW * 0.65} ${shY + 2} L ${cx - 8} ${chestY - 7} M ${cx + chestW * 0.65} ${shY + 2} L ${cx + 8} ${chestY - 7}`} stroke="#475569" strokeWidth={4} />
            <polygon
              points={`${cx},${chestY - 12} ${cx + 14},${chestY - 4} ${cx + 14},${chestY + 10} ${cx},${chestY + 18} ${cx - 14},${chestY + 10} ${cx - 14},${chestY - 4}`}
              fill="#334155"
              stroke={INK}
              strokeWidth={2.5}
            />
            <polygon
              points={`${cx},${chestY - 6} ${cx + 8},${chestY - 1} ${cx + 8},${chestY + 7} ${cx},${chestY + 12} ${cx - 8},${chestY + 7} ${cx - 8},${chestY - 1}`}
              fill="#94a3b8"
              stroke={INK}
              strokeWidth={1.6}
            />
            <circle cx={cx} cy={chestY + 3} r={4.2} fill="#38bdf8" stroke={INK} strokeWidth={1.4} />
          </g>
        );
      case 'eq_bastion_core':
        return (
          <g data-equipment-id="eq_bastion_core" strokeLinejoin="round" strokeLinecap="round">
            <rect x={cx - chestW * 0.72} y={chestY - 11} width={8} height={waistY - chestY + 6} rx={3} fill="#475569" stroke={INK} strokeWidth={2.2} />
            <rect x={cx + chestW * 0.72 - 8} y={chestY - 11} width={8} height={waistY - chestY + 6} rx={3} fill="#475569" stroke={INK} strokeWidth={2.2} />
            <rect x={cx - 13} y={chestY - 10} width={26} height={24} rx={5} fill="#1e293b" stroke={INK} strokeWidth={2.5} />
            <path d={`M ${cx - 7} ${chestY - 4} L ${cx + 7} ${chestY - 4} M ${cx - 7} ${chestY + 2} L ${cx + 7} ${chestY + 2} M ${cx - 7} ${chestY + 8} L ${cx + 7} ${chestY + 8}`} stroke="#cbd5e1" strokeWidth={2.4} />
            <circle cx={cx} cy={chestY + 2} r={4} fill="#67e8f9" />
          </g>
        );
      case 'eq_juggernaut_harness':
        return (
          <g data-equipment-id="eq_juggernaut_harness" strokeLinejoin="round" strokeLinecap="round">
            <path d={`M ${cx - chestW} ${shY + 3} L ${cx - 10} ${chestY + 6} L ${cx + 10} ${chestY + 6} L ${cx + chestW} ${shY + 3}`} fill="none" stroke="#ea580c" strokeWidth={6} />
            <path d={`M ${cx - chestW} ${shY + 3} L ${cx - 10} ${chestY + 6} L ${cx + 10} ${chestY + 6} L ${cx + chestW} ${shY + 3}`} fill="none" stroke={INK} strokeWidth={2} />
            <rect x={cx - 16} y={chestY - 8} width={32} height={20} rx={4} fill="#7c2d12" stroke={INK} strokeWidth={2.5} />
            <rect x={cx - 11} y={chestY - 3} width={7} height={10} rx={2} fill="#fb923c" />
            <rect x={cx + 4} y={chestY - 3} width={7} height={10} rx={2} fill="#fb923c" />
            <circle cx={cx} cy={chestY + 2} r={3.5} fill="#fef08a" stroke={INK} strokeWidth={1.2} />
          </g>
        );
      case 'eq_tempest_rig':
        return (
          <g data-equipment-id="eq_tempest_rig" strokeLinejoin="round" strokeLinecap="round">
            <path d={`M ${cx - chestW * 0.78} ${shY + 4} L ${cx + chestW * 0.62} ${waistY - 4} M ${cx + chestW * 0.78} ${shY + 4} L ${cx - chestW * 0.62} ${waistY - 4}`} stroke="#0e7490" strokeWidth={5.5} />
            <path d={`M ${cx - chestW * 0.78} ${shY + 4} L ${cx + chestW * 0.62} ${waistY - 4} M ${cx + chestW * 0.78} ${shY + 4} L ${cx - chestW * 0.62} ${waistY - 4}`} stroke="#22d3ee" strokeWidth={1.8} />
            <polygon points={`${cx},${chestY - 10} ${cx + 12},${chestY + 2} ${cx},${chestY + 14} ${cx - 12},${chestY + 2}`} fill="#083344" stroke={INK} strokeWidth={2.4} />
            <circle cx={cx} cy={chestY + 2} r={4.5} fill="#67e8f9" />
            <circle cx={cx - chestW * 0.55} cy={shY + 10} r={3.4} fill="#22d3ee" stroke={INK} strokeWidth={1.4} />
            <circle cx={cx + chestW * 0.55} cy={shY + 10} r={3.4} fill="#22d3ee" stroke={INK} strokeWidth={1.4} />
          </g>
        );
      case 'eq_hypergravity_crown_core':
        return (
          <g data-equipment-id="eq_hypergravity_crown_core" strokeLinejoin="round" strokeLinecap="round">
            <ellipse cx={cx} cy={chestY + 2} rx={22} ry={8} fill="none" stroke="#facc15" strokeWidth={2.6} transform={`rotate(-18 ${cx} ${chestY + 2})`} />
            <path d={`M ${cx - chestW * 0.8} ${shY + 4} L ${cx - 12} ${chestY - 6} L ${cx} ${chestY - 14} L ${cx + 12} ${chestY - 6} L ${cx + chestW * 0.8} ${shY + 4}`} fill="#1e293b" stroke="#f59e0b" strokeWidth={2.4} />
            <polygon points={`${cx},${chestY - 12} ${cx + 12},${chestY + 2} ${cx},${chestY + 16} ${cx - 12},${chestY + 2}`} fill="#f59e0b" stroke={INK} strokeWidth={2.5} />
            <polygon points={`${cx},${chestY - 5} ${cx + 6},${chestY + 2} ${cx},${chestY + 9} ${cx - 6},${chestY + 2}`} fill="#fef9c3" />
          </g>
        );
      case 'eq_boss_ginyar_core':
        return (
          <g data-equipment-id="eq_boss_ginyar_core" strokeLinejoin="round" strokeLinecap="round">
            <path d={`M ${cx - 22} ${chestY - 6} L ${cx - 10} ${chestY - 14} L ${cx} ${chestY - 8} L ${cx + 10} ${chestY - 14} L ${cx + 22} ${chestY - 6} L ${cx + 14} ${chestY + 12} L ${cx} ${chestY + 17} L ${cx - 14} ${chestY + 12} Z`} fill="#991b1b" stroke={INK} strokeWidth={2.5} />
            <circle cx={cx} cy={chestY + 2} r={7.5} fill="#0f172a" stroke="#f87171" strokeWidth={2.2} />
            <circle cx={cx} cy={chestY + 2} r={3.6} fill="#fecaca" />
            <path d={`M ${cx - 10} ${chestY + 2} L ${cx - 4} ${chestY + 2} M ${cx + 4} ${chestY + 2} L ${cx + 10} ${chestY + 2}`} stroke="#facc15" strokeWidth={1.8} />
          </g>
        );
      case 'eq_boss_zeroth_singularity':
        return (
          <g data-equipment-id="eq_boss_zeroth_singularity" strokeLinejoin="round" strokeLinecap="round">
            <ellipse cx={cx} cy={chestY + 2} rx={21} ry={10} fill="none" stroke="#f59e0b" strokeWidth={3} />
            <ellipse cx={cx} cy={chestY + 2} rx={17} ry={6.5} fill="none" stroke="#fef08a" strokeWidth={1.6} transform={`rotate(24 ${cx} ${chestY + 2})`} />
            <circle cx={cx} cy={chestY + 2} r={11} fill="#b45309" stroke={INK} strokeWidth={2.4} />
            <circle cx={cx} cy={chestY + 2} r={6.5} fill="#090d16" stroke="#fde047" strokeWidth={1.8} />
            <circle cx={cx} cy={chestY + 2} r={2.2} fill="#ffffff" />
          </g>
        );
      default:
        return null;
    }
  }

  if (layer === 'arms') {
    switch (equipmentId) {
      case 'eq_iron_knuckles':
        return (
          <g data-equipment-id="eq_iron_knuckles" strokeLinejoin="round" strokeLinecap="round">
            {([
              { el: lElbow, wr: lWrist, ang: lAng },
              { el: rElbow, wr: rWrist, ang: rAng },
            ] as const).map(({ wr, ang }, idx) => (
              <g key={idx} transform={`translate(${wr.x}, ${wr.y + 1}) rotate(${ang})`}>
                <rect x={-fistR * 0.45} y={-fistR - 2} width={fistR * 1.15} height={fistR * 2 + 4} rx={3} fill="#94a3b8" stroke={INK} strokeWidth={2.2} />
                <line x1={fistR * 0.4} y1={-fistR} x2={fistR * 0.4} y2={fistR} stroke="#f59e0b" strokeWidth={2.2} />
                <circle cx={fistR * 0.65} cy={-fistR * 0.55} r={2} fill="#e2e8f0" stroke={INK} strokeWidth={1} />
                <circle cx={fistR * 0.65} cy={fistR * 0.55} r={2} fill="#e2e8f0" stroke={INK} strokeWidth={1} />
              </g>
            ))}
          </g>
        );
      case 'eq_gravity_hammer':
        return (
          <g data-equipment-id="eq_gravity_hammer" strokeLinejoin="round" strokeLinecap="round">
            <g transform={`translate(${rGrip.x}, ${rGrip.y}) rotate(${isAttacking ? rAng - 10 : rAng - 72})`}>
              <rect x={-6} y={-5} width={44} height={6} rx={2.5} fill="#78350f" stroke={INK} strokeWidth={2.2} />
              <rect x={28} y={-18} width={22} height={32} rx={4} fill="#475569" stroke={INK} strokeWidth={2.5} />
              <rect x={31} y={-14} width={16} height={6} rx={1.5} fill="#f97316" />
              <rect x={31} y={4} width={16} height={6} rx={1.5} fill="#f97316" />
            </g>
          </g>
        );
      case 'eq_zephyr_blades':
        return (
          <g data-equipment-id="eq_zephyr_blades" strokeLinejoin="round" strokeLinecap="round">
            {([
              { mid: lMid, ang: lAng, dir: -1 },
              { mid: rMid, ang: rAng, dir: 1 },
            ] as const).map(({ mid, ang, dir }, idx) => (
              <g key={idx} transform={`translate(${mid.x}, ${mid.y}) rotate(${ang})`}>
                <path
                  d={`M -12 ${dir * (forearmR + 1)} L 34 ${dir * (forearmR + 10)} L 20 ${dir * (forearmR + 1)} Z`}
                  fill="#22d3ee"
                  stroke={INK}
                  strokeWidth={2.1}
                />
                <rect x={-10} y={-forearmR - 1} width={16} height={forearmR * 2 + 2} rx={3} fill="#0e7490" stroke={INK} strokeWidth={2} />
              </g>
            ))}
          </g>
        );
      case 'eq_ceramic_buckler':
        return (
          <g data-equipment-id="eq_ceramic_buckler" strokeLinejoin="round" strokeLinecap="round">
            <g transform={`translate(${lMid.x - 4}, ${lMid.y}) rotate(${lAng - 90})`}>
              <ellipse cx={0} cy={0} rx={13} ry={17} fill="#e2e8f0" stroke={INK} strokeWidth={2.5} />
              <ellipse cx={0} cy={0} rx={8} ry={11} fill="#94a3b8" stroke={INK} strokeWidth={1.6} />
              <circle cx={0} cy={0} r={4} fill="#334155" stroke={INK} strokeWidth={1.4} />
            </g>
          </g>
        );
      case 'eq_novice_focus_band':
        return (
          <g data-equipment-id="eq_novice_focus_band" strokeLinejoin="round" strokeLinecap="round">
            {([
              { mid: lMid, ang: lAng },
              { mid: rMid, ang: rAng },
            ] as const).map(({ mid, ang }, idx) => (
              <g key={idx} transform={`translate(${mid.x}, ${mid.y}) rotate(${ang})`}>
                <rect x={-5} y={-forearmR - 2} width={10} height={forearmR * 2 + 4} rx={3} fill="#065f46" stroke={INK} strokeWidth={2.2} />
                <polygon points="0,-5 4,0 0,5 -4,0" fill="#34d399" stroke={INK} strokeWidth={1.1} />
              </g>
            ))}
          </g>
        );
      case 'eq_titan_gauntlets':
        return (
          <g data-equipment-id="eq_titan_gauntlets" strokeLinejoin="round" strokeLinecap="round">
            {([
              { mid: lMid, wr: lWrist, ang: lAng },
              { mid: rMid, wr: rWrist, ang: rAng },
            ] as const).map(({ wr, ang }, idx) => (
              <g key={idx} transform={`translate(${wr.x}, ${wr.y}) rotate(${ang})`}>
                <rect x={-20} y={-fistR - 5} width={28} height={fistR * 2 + 10} rx={6} fill="#9a3412" stroke={INK} strokeWidth={2.6} />
                <rect x={-12} y={-fistR - 2} width={8} height={fistR * 2 + 4} rx={2} fill="#ea580c" stroke={INK} strokeWidth={1.6} />
                <line x1={2} y1={-fistR - 2} x2={2} y2={fistR + 2} stroke="#fbbf24" strokeWidth={3} />
              </g>
            ))}
          </g>
        );
      case 'eq_reactive_bulwark':
        return (
          <g data-equipment-id="eq_reactive_bulwark" strokeLinejoin="round" strokeLinecap="round">
            <g transform={`translate(${lMid.x - 5}, ${lMid.y}) rotate(${lAng - 90})`}>
              <polygon points="0,-24 17,-12 17,12 0,24 -17,12 -17,-12" fill="#0f766e" stroke={INK} strokeWidth={2.6} />
              <polygon points="0,-16 10,-7 10,7 0,16 -10,7 -10,-7" fill="#14b8a6" stroke={INK} strokeWidth={1.6} />
              <circle cx={0} cy={0} r={4.5} fill="#99f6e4" />
              <path d="M -18 -6 L -24 -10 M -18 6 L -24 10 M 18 -6 L 24 -10" stroke="#5eead4" strokeWidth={2.4} />
            </g>
          </g>
        );
      case 'eq_prism_resonator':
        return (
          <g data-equipment-id="eq_prism_resonator" strokeLinejoin="round" strokeLinecap="round">
            <g transform={`translate(${rMid.x}, ${rMid.y}) rotate(${rAng})`}>
              <rect x={-8} y={-forearmR - 3} width={16} height={forearmR * 2 + 6} rx={4} fill="#581c87" stroke={INK} strokeWidth={2.4} />
              <polygon points="0,-14 7,-5 0,4 -7,-5" fill="#e879f9" stroke={INK} strokeWidth={1.7} />
              <polygon points="14,-18 18,-12 14,-6 10,-12" fill="#c084fc" stroke={INK} strokeWidth={1.3} />
              <polygon points="12,10 16,15 12,20 8,15" fill="#fae8ff" stroke={INK} strokeWidth={1.2} />
            </g>
          </g>
        );
      case 'eq_colossus_maul':
        return (
          <g data-equipment-id="eq_colossus_maul" strokeLinejoin="round" strokeLinecap="round">
            <g transform={`translate(${rGrip.x}, ${rGrip.y}) rotate(${isAttacking ? rAng - 14 : rAng - 68})`}>
              <rect x={-10} y={-4} width={56} height={7} rx={3} fill="#334155" stroke={INK} strokeWidth={2.3} />
              <polygon points="32,-24 58,-20 62,0 58,20 32,24 28,0" fill="#7f1d1d" stroke={INK} strokeWidth={2.7} />
              <rect x={36} y={-14} width={16} height={28} rx={3} fill="#475569" stroke={INK} strokeWidth={1.8} />
              <circle cx={44} cy={0} r={5} fill="#ef4444" stroke="#fef08a" strokeWidth={1.6} />
            </g>
          </g>
        );
      case 'eq_phantom_edges':
        return (
          <g data-equipment-id="eq_phantom_edges" strokeLinejoin="round" strokeLinecap="round">
            {([
              { wr: lWrist, ang: lAng, dir: -1 },
              { wr: rWrist, ang: rAng, dir: 1 },
            ] as const).map(({ wr, ang, dir }, idx) => (
              <g key={idx} transform={`translate(${wr.x}, ${wr.y}) rotate(${ang})`}>
                <path
                  d={`M -4 ${dir * 2} L 34 ${dir * 12} L 24 ${dir * 1} L 39 ${dir * -4} L 12 ${dir * -6} Z`}
                  fill="#6366f1"
                  stroke={INK}
                  strokeWidth={2.2}
                />
                <path d={`M 6 ${dir * 2} L 30 ${dir * 9}`} stroke="#e0e7ff" strokeWidth={1.8} />
              </g>
            ))}
          </g>
        );
      case 'eq_solar_capacitor':
        return (
          <g data-equipment-id="eq_solar_capacitor" strokeLinejoin="round" strokeLinecap="round">
            {([
              { mid: lMid, ang: lAng, dir: -1 },
              { mid: rMid, ang: rAng, dir: 1 },
            ] as const).map(({ mid, ang, dir }, idx) => (
              <g key={idx} transform={`translate(${mid.x}, ${mid.y}) rotate(${ang})`}>
                <rect x={-11} y={-forearmR - 4} width={22} height={forearmR * 2 + 8} rx={6} fill="#713f12" stroke={INK} strokeWidth={2.4} />
                <rect x={-7} y={dir * (forearmR - 2) - 3} width={14} height={6} rx={2} fill="#facc15" stroke={INK} strokeWidth={1.3} />
                <line x1={-4} y1={-forearmR - 3} x2={-4} y2={forearmR + 3} stroke="#fde047" strokeWidth={2} />
                <line x1={4} y1={-forearmR - 3} x2={4} y2={forearmR + 3} stroke="#fde047" strokeWidth={2} />
              </g>
            ))}
          </g>
        );
      case 'eq_worldbreaker_fists':
        return (
          <g data-equipment-id="eq_worldbreaker_fists" strokeLinejoin="round" strokeLinecap="round">
            {([
              { wr: lWrist, ang: lAng, dir: -1 },
              { wr: rWrist, ang: rAng, dir: 1 },
            ] as const).map(({ wr, ang, dir }, idx) => (
              <g key={idx} transform={`translate(${wr.x}, ${wr.y}) rotate(${ang})`}>
                <path
                  d={`M -24 ${-fistR - 5} L 8 ${-fistR - 7} L 15 0 L 8 ${fistR + 7} L -24 ${fistR + 5} Z`}
                  fill="#991b1b"
                  stroke={INK}
                  strokeWidth={2.7}
                />
                <polygon points={`-12,${dir * (fistR + 5)} -2,${dir * (fistR + 14)} 4,${dir * (fistR + 5)}`} fill="#f59e0b" stroke={INK} strokeWidth={1.9} />
                <path d="M -16 -3 L -4 2 L 6 -3 M -10 5 L 2 4" stroke="#fef08a" strokeWidth={2} fill="none" />
              </g>
            ))}
          </g>
        );
      case 'eq_chronoshift_blades':
        return (
          <g data-equipment-id="eq_chronoshift_blades" strokeLinejoin="round" strokeLinecap="round">
            {([
              { wr: lWrist, ang: lAng, dir: -1 },
              { wr: rWrist, ang: rAng, dir: 1 },
            ] as const).map(({ wr, ang, dir }, idx) => (
              <g key={idx} transform={`translate(${wr.x}, ${wr.y}) rotate(${ang})`}>
                <circle cx={-3} cy={0} r={8} fill="#1e293b" stroke="#38bdf8" strokeWidth={2.2} />
                <path
                  d={`M 2 ${-3 * dir} L 42 ${4 * dir} L 34 ${-5 * dir} L 4 -6 Z`}
                  fill="#38bdf8"
                  stroke={INK}
                  strokeWidth={2.1}
                />
                <line x1={6} y1={-1 * dir} x2={34} y2={2 * dir} stroke="#e0f2fe" strokeWidth={2} />
              </g>
            ))}
          </g>
        );
      case 'eq_eternal_aegis':
        return (
          <g data-equipment-id="eq_eternal_aegis" strokeLinejoin="round" strokeLinecap="round">
            <g transform={`translate(${lMid.x - 6}, ${lMid.y}) rotate(${lAng - 90})`}>
              <path d="M 0 -27 L 20 -13 L 16 14 L 0 28 L -16 14 L -20 -13 Z" fill="#0d9488" stroke={INK} strokeWidth={2.8} />
              <path d="M 0 -19 L 12 -9 L 9 10 L 0 19 L -9 10 L -12 -9 Z" fill="#facc15" stroke={INK} strokeWidth={1.7} />
              <circle cx={0} cy={-1} r={5} fill="#ccfbf1" stroke="#0f766e" strokeWidth={1.6} />
              <path d="M -22 -14 L -28 -22 L -16 -18 M 22 -14 L 28 -22 L 16 -18" fill="#5eead4" stroke={INK} strokeWidth={1.5} />
            </g>
          </g>
        );
      case 'eq_boss_nappor_gauntlets':
        return (
          <g data-equipment-id="eq_boss_nappor_gauntlets" strokeLinejoin="round" strokeLinecap="round">
            {([
              { wr: lWrist, ang: lAng, dir: -1 },
              { wr: rWrist, ang: rAng, dir: 1 },
            ] as const).map(({ wr, ang, dir }, idx) => (
              <g key={idx} transform={`translate(${wr.x}, ${wr.y}) rotate(${ang})`}>
                <rect x={-22} y={-fistR - 5} width={30} height={fistR * 2 + 10} rx={4} fill="#b45309" stroke={INK} strokeWidth={2.6} />
                <polygon points={`4,${-fistR} 12,${-fistR * 0.6} 4,${-fistR * 0.2}`} fill="#fef08a" stroke={INK} strokeWidth={1.4} />
                <polygon points={`4,${fistR * 0.2} 12,${fistR * 0.6} 4,${fistR}`} fill="#fef08a" stroke={INK} strokeWidth={1.4} />
                <rect x={-15} y={dir * 2 - 4} width={10} height={8} rx={1.5} fill="#f97316" stroke={INK} strokeWidth={1.4} />
              </g>
            ))}
          </g>
        );
      case 'eq_boss_vex_bracers':
        return (
          <g data-equipment-id="eq_boss_vex_bracers" strokeLinejoin="round" strokeLinecap="round">
            {([
              { mid: lMid, ang: lAng, dir: -1 },
              { mid: rMid, ang: rAng, dir: 1 },
            ] as const).map(({ mid, ang, dir }, idx) => (
              <g key={idx} transform={`translate(${mid.x}, ${mid.y}) rotate(${ang})`}>
                <path
                  d={`M -14 ${-forearmR - 3} L 12 ${-forearmR - 4} L 16 0 L 12 ${forearmR + 4} L -14 ${forearmR + 3} Z`}
                  fill="#0284c7"
                  stroke={INK}
                  strokeWidth={2.4}
                />
                <path d={`M -10 ${dir * forearmR} L -18 ${dir * (forearmR + 9)} L 2 ${dir * (forearmR + 2)} Z`} fill="#facc15" stroke={INK} strokeWidth={1.6} />
                <line x1={-6} y1={0} x2={10} y2={0} stroke="#e0f2fe" strokeWidth={2.2} />
              </g>
            ))}
          </g>
        );
      default:
        return null;
    }
  }

  if (layer === 'head') {
    switch (equipmentId) {
      case 'eq_harmonic_scouter':
        return (
          <g data-equipment-id="eq_harmonic_scouter" strokeLinejoin="round" strokeLinecap="round">
            <rect x={cx - faceW - 5} y={73} width={7} height={13} rx={2} fill="#1e293b" stroke={INK} strokeWidth={1.8} />
            <line x1={cx - faceW - 3} y1={73} x2={cx - faceW - 8} y2={62} stroke="#34d399" strokeWidth={2.2} />
            <rect x={leftEyeX - 8} y={73} width={15} height={12} rx={3} fill="#10b981" fillOpacity={0.55} stroke="#d1fae5" strokeWidth={1.8} />
            <circle cx={leftEyeX - 0.5} cy={79} r={3.5} fill="none" stroke="#ecfdf5" strokeWidth={1.2} />
          </g>
        );
      case 'eq_starcore_lens':
        return (
          <g data-equipment-id="eq_starcore_lens" strokeLinejoin="round" strokeLinecap="round">
            <path d={`M ${cx - faceW - 4} 75 L ${leftEyeX - 9} 72 L ${leftEyeX + 8} 74 L ${leftEyeX + 6} 85 L ${leftEyeX - 8} 86 Z`} fill="#facc15" fillOpacity={0.62} stroke="#b45309" strokeWidth={2.1} />
            <polygon points={`${leftEyeX - 1},74 ${leftEyeX + 1.5},79 ${leftEyeX - 1},84 ${leftEyeX - 3.5},79`} fill="#ffffff" />
            <path d={`M ${cx - faceW - 4} 75 L ${cx - faceW - 9} 65`} stroke="#fde047" strokeWidth={2.2} />
          </g>
        );
      default:
        return null;
    }
  }

  return null;
};

/* =========================================================
   STANDALONE 64x64 EQUIPMENT THUMBNAIL SVG (28 UNIQUE ICONS)
   ========================================================= */

export interface EquipmentThumbnailSVGProps {
  equipmentId: string;
  size?: number;
  className?: string;
}

export const EquipmentThumbnailSVG: React.FC<EquipmentThumbnailSVGProps> = ({
  equipmentId,
  size = 40,
  className = '',
}) => {
  const renderIcon = () => {
    switch (equipmentId) {
      case 'eq_iron_knuckles':
        return (
          <g>
            <rect x="12" y="22" width="40" height="20" rx="8" fill="#94a3b8" stroke={INK} strokeWidth="3.2" />
            <circle cx="20" cy="32" r="4" fill="#0f172a" />
            <circle cx="32" cy="32" r="4" fill="#0f172a" />
            <circle cx="44" cy="32" r="4" fill="#0f172a" />
            <rect x="16" y="42" width="32" height="6" rx="2" fill="#f59e0b" stroke={INK} strokeWidth="2.4" />
          </g>
        );
      case 'eq_pulse_anklets':
        return (
          <g>
            <ellipse cx="32" cy="32" rx="20" ry="11" fill="none" stroke="#0c4a6e" strokeWidth="10" />
            <ellipse cx="32" cy="32" rx="20" ry="11" fill="none" stroke="#38bdf8" strokeWidth="4.5" />
            <path d="M22 20 L32 13 L42 20" fill="none" stroke="#bae6fd" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M22 44 L32 51 L42 44" fill="none" stroke="#bae6fd" strokeWidth="3.2" strokeLinecap="round" />
          </g>
        );
      case 'eq_ceramic_buckler':
        return (
          <g>
            <circle cx="32" cy="32" r="21" fill="#e2e8f0" stroke={INK} strokeWidth="3.2" />
            <circle cx="32" cy="32" r="13" fill="#94a3b8" stroke={INK} strokeWidth="2.5" />
            <circle cx="32" cy="32" r="5" fill="#334155" stroke={INK} strokeWidth="2" />
          </g>
        );
      case 'eq_novice_focus_band':
        return (
          <g>
            <rect x="12" y="21" width="40" height="22" rx="9" fill="#065f46" stroke={INK} strokeWidth="3.2" />
            <polygon points="32,16 42,32 32,48 22,32" fill="#34d399" stroke={INK} strokeWidth="2.6" />
            <circle cx="32" cy="32" r="4" fill="#d1fae5" />
          </g>
        );
      case 'eq_gravity_hammer':
        return (
          <g transform="rotate(-32 32 32)">
            <rect x="28" y="24" width="8" height="32" rx="3" fill="#78350f" stroke={INK} strokeWidth="2.8" />
            <rect x="12" y="10" width="40" height="20" rx="5" fill="#475569" stroke={INK} strokeWidth="3.2" />
            <rect x="16" y="14" width="32" height="5" rx="1.5" fill="#f97316" />
          </g>
        );
      case 'eq_zephyr_blades':
        return (
          <g>
            <path d="M12 48 L48 12 L52 24 L26 52 Z" fill="#22d3ee" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d="M18 42 L44 16" stroke="#ecfeff" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="10" y="42" width="14" height="10" rx="3" fill="#0e7490" stroke={INK} strokeWidth="2.6" transform="rotate(-45 17 47)" />
          </g>
        );
      case 'eq_vanguard_aegis':
        return (
          <g>
            <polygon points="32,8 52,20 52,44 32,56 12,44 12,20" fill="#334155" stroke={INK} strokeWidth="3.2" />
            <polygon points="32,16 44,24 44,40 32,48 20,40 20,24" fill="#94a3b8" stroke={INK} strokeWidth="2.2" />
            <circle cx="32" cy="32" r="6" fill="#38bdf8" stroke={INK} strokeWidth="2" />
          </g>
        );
      case 'eq_harmonic_scouter':
        return (
          <g>
            <rect x="10" y="20" width="10" height="24" rx="3" fill="#1e293b" stroke={INK} strokeWidth="2.8" />
            <line x1="15" y1="20" x2="10" y2="9" stroke="#34d399" strokeWidth="3" strokeLinecap="round" />
            <rect x="20" y="22" width="34" height="20" rx="5" fill="#10b981" fillOpacity="0.72" stroke="#d1fae5" strokeWidth="2.8" />
            <circle cx="37" cy="32" r="6" fill="none" stroke="#ecfdf5" strokeWidth="2" />
          </g>
        );
      case 'eq_titan_gauntlets':
        return (
          <g>
            <rect x="14" y="14" width="36" height="36" rx="9" fill="#9a3412" stroke={INK} strokeWidth="3.2" />
            <rect x="20" y="22" width="24" height="12" rx="3" fill="#ea580c" stroke={INK} strokeWidth="2.4" />
            <line x1="18" y1="42" x2="46" y2="42" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      case 'eq_ion_thrusters':
        return (
          <g>
            <polygon points="18,12 46,18 48,38 22,42" fill="#0284c7" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <polygon points="24,20 40,23 40,33 24,35" fill="#e0f2fe" />
            <polygon points="24,42 42,40 34,56" fill="#38bdf8" stroke={INK} strokeWidth="2" />
          </g>
        );
      case 'eq_reactive_bulwark':
        return (
          <g>
            <polygon points="32,7 53,20 53,44 32,57 11,44 11,20" fill="#0f766e" stroke={INK} strokeWidth="3.2" />
            <polygon points="32,16 44,24 44,40 32,48 20,40 20,24" fill="#14b8a6" stroke={INK} strokeWidth="2.2" />
            <circle cx="32" cy="32" r="6" fill="#99f6e4" />
          </g>
        );
      case 'eq_prism_resonator':
        return (
          <g>
            <polygon points="32,7 48,32 32,57 16,32" fill="#a855f7" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <polygon points="32,15 41,32 32,49 23,32" fill="#e879f9" />
            <polygon points="32,21 36,32 32,43 28,32" fill="#fae8ff" />
          </g>
        );
      case 'eq_colossus_maul':
        return (
          <g transform="rotate(-35 32 32)">
            <rect x="28" y="26" width="8" height="32" rx="3" fill="#334155" stroke={INK} strokeWidth="2.8" />
            <polygon points="10,12 54,12 58,24 54,32 10,32 6,24" fill="#7f1d1d" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <circle cx="32" cy="22" r="6" fill="#ef4444" stroke="#fef08a" strokeWidth="2" />
          </g>
        );
      case 'eq_phantom_edges':
        return (
          <g>
            <path d="M10 50 L28 16 L36 28 L52 10 L44 38 L24 54 Z" fill="#6366f1" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d="M22 44 L44 20" stroke="#e0e7ff" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );
      case 'eq_bastion_core':
        return (
          <g>
            <rect x="13" y="12" width="38" height="40" rx="8" fill="#1e293b" stroke={INK} strokeWidth="3.2" />
            <rect x="20" y="20" width="24" height="24" rx="4" fill="#475569" stroke={INK} strokeWidth="2.2" />
            <circle cx="32" cy="32" r="7" fill="#67e8f9" stroke={INK} strokeWidth="2" />
          </g>
        );
      case 'eq_solar_capacitor':
        return (
          <g>
            <rect x="18" y="10" width="28" height="44" rx="10" fill="#713f12" stroke={INK} strokeWidth="3.2" />
            <rect x="22" y="18" width="20" height="28" rx="4" fill="#eab308" stroke={INK} strokeWidth="2.2" />
            <path d="M22 27 H42 M22 37 H42" stroke="#fef9c3" strokeWidth="2.5" />
          </g>
        );
      case 'eq_juggernaut_harness':
        return (
          <g>
            <path d="M10 14 L26 24 H38 L54 14 L50 50 H14 Z" fill="#7c2d12" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <rect x="20" y="28" width="9" height="14" rx="2" fill="#fb923c" stroke={INK} strokeWidth="2" />
            <rect x="35" y="28" width="9" height="14" rx="2" fill="#fb923c" stroke={INK} strokeWidth="2" />
          </g>
        );
      case 'eq_tempest_rig':
        return (
          <g>
            <path d="M12 12 L52 52 M52 12 L12 52" stroke="#0e7490" strokeWidth="10" strokeLinecap="round" />
            <path d="M12 12 L52 52 M52 12 L12 52" stroke="#22d3ee" strokeWidth="3.5" strokeLinecap="round" />
            <polygon points="32,16 46,32 32,48 18,32" fill="#083344" stroke={INK} strokeWidth="2.8" />
            <circle cx="32" cy="32" r="6" fill="#67e8f9" />
          </g>
        );
      case 'eq_worldbreaker_fists':
        return (
          <g>
            <path d="M12 20 L48 16 L54 32 L48 48 L12 44 Z" fill="#991b1b" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <polygon points="24,18 32,6 40,18" fill="#f59e0b" stroke={INK} strokeWidth="2.4" />
            <path d="M20 30 L34 36 L44 26" fill="none" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      case 'eq_chronoshift_blades':
        return (
          <g>
            <circle cx="20" cy="44" r="10" fill="#1e293b" stroke="#38bdf8" strokeWidth="3" />
            <path d="M24 38 L52 10 L54 22 L32 44 Z" fill="#38bdf8" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <line x1="28" y1="36" x2="48" y2="16" stroke="#e0f2fe" strokeWidth="2.4" />
          </g>
        );
      case 'eq_eternal_aegis':
        return (
          <g>
            <path d="M32 6 L54 20 L48 46 L32 58 L16 46 L10 20 Z" fill="#0d9488" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M32 15 L44 24 L40 41 L32 49 L24 41 L20 24 Z" fill="#facc15" stroke={INK} strokeWidth="2.2" />
            <circle cx="32" cy="31" r="6" fill="#ccfbf1" />
          </g>
        );
      case 'eq_starcore_lens':
        return (
          <g>
            <polygon points="10,24 54,18 50,44 14,46" fill="#facc15" fillOpacity="0.8" stroke="#b45309" strokeWidth="3.2" strokeLinejoin="round" />
            <polygon points="32,16 36,32 32,48 28,32" fill="#ffffff" />
            <polygon points="18,32 32,28 46,32 32,36" fill="#ffffff" />
          </g>
        );
      case 'eq_hypergravity_crown_core':
        return (
          <g>
            <ellipse cx="32" cy="32" rx="25" ry="10" fill="none" stroke="#facc15" strokeWidth="3.2" transform="rotate(-18 32 32)" />
            <polygon points="32,10 48,32 32,54 16,32" fill="#f59e0b" stroke={INK} strokeWidth="3.2" />
            <polygon points="32,20 40,32 32,44 24,32" fill="#fef9c3" />
          </g>
        );
      case 'eq_boss_radok_thrusters':
        return (
          <g>
            <path d="M16 10 L46 18 L50 38 L22 44 Z" fill="#065f46" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <line x1="22" y1="22" x2="42" y2="26" stroke="#34d399" strokeWidth="3.5" strokeLinecap="round" />
            <polygon points="24,42 42,40 34,56" fill="#10b981" stroke={INK} strokeWidth="2" />
          </g>
        );
      case 'eq_boss_nappor_gauntlets':
        return (
          <g>
            <rect x="12" y="18" width="36" height="28" rx="6" fill="#b45309" stroke={INK} strokeWidth="3.2" />
            <polygon points="46,20 56,26 46,30" fill="#fef08a" stroke={INK} strokeWidth="2" />
            <polygon points="46,34 56,40 46,44" fill="#fef08a" stroke={INK} strokeWidth="2" />
            <rect x="18" y="25" width="16" height="14" rx="2" fill="#f97316" stroke={INK} strokeWidth="2" />
          </g>
        );
      case 'eq_boss_ginyar_core':
        return (
          <g>
            <path d="M8 22 L22 10 L32 18 L42 10 L56 22 L46 46 L32 54 L18 46 Z" fill="#991b1b" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <circle cx="32" cy="33" r="10" fill="#0f172a" stroke="#f87171" strokeWidth="2.8" />
            <circle cx="32" cy="33" r="4.5" fill="#fecaca" />
          </g>
        );
      case 'eq_boss_vex_bracers':
        return (
          <g>
            <path d="M14 14 H50 L54 32 L50 50 H14 Z" fill="#0284c7" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <polygon points="14,16 4,6 24,14" fill="#facc15" stroke={INK} strokeWidth="2" />
            <line x1="20" y1="32" x2="46" y2="32" stroke="#e0f2fe" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        );
      case 'eq_boss_zeroth_singularity':
        return (
          <g>
            <ellipse cx="32" cy="32" rx="26" ry="12" fill="none" stroke="#f59e0b" strokeWidth="3.4" />
            <circle cx="32" cy="32" r="15" fill="#b45309" stroke={INK} strokeWidth="3" />
            <circle cx="32" cy="32" r="8" fill="#090d16" stroke="#fde047" strokeWidth="2.4" />
            <circle cx="32" cy="32" r="2.6" fill="#ffffff" />
          </g>
        );
      default:
        return (
          <g>
            <rect x="14" y="14" width="36" height="36" rx="8" fill="#334155" stroke={INK} strokeWidth="3" />
            <circle cx="32" cy="32" r="10" fill="#38bdf8" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      data-equipment-thumb={equipmentId}
      role="img"
      aria-label={`Equipment icon ${equipmentId}`}
      style={{ display: 'block', flexShrink: 0 }}
    >
      <rect x="2" y="2" width="60" height="60" rx="12" fill="#0b1018" stroke="#2c3a4f" strokeWidth="2.5" />
      {renderIcon()}
    </svg>
  );
};

/* =========================================================
   REUSABLE REWARD THUMBNAIL SVG (COSMETICS / TECH / BEAN / ZENI)
   ========================================================= */

export interface RewardThumbnailSVGProps {
  kind: 'equipment' | 'cosmetic' | 'technique' | 'bean' | 'zeni' | 'bp' | 'scar' | 'aura';
  itemId?: string;
  accentColor?: string;
  rarity?: ItemRarity;
  size?: number;
}

const RARITY_BORDER: Record<ItemRarity, string> = {
  common: '#64748b',
  uncommon: '#10b981',
  rare: '#38bdf8',
  epic: '#f59e0b',
  legendary: '#ef4444',
};

export const RewardThumbnailSVG: React.FC<RewardThumbnailSVGProps> = ({
  kind,
  itemId = '',
  accentColor = '#38bdf8',
  rarity = 'common',
  size = 40,
}) => {
  if (kind === 'equipment' && itemId) {
    return <EquipmentThumbnailSVG equipmentId={itemId} size={size} />;
  }

  const border = RARITY_BORDER[rarity];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      data-reward-thumb={kind}
      role="img"
      aria-label={`Reward thumbnail ${kind}`}
      style={{ display: 'block', flexShrink: 0 }}
    >
      <rect x="2" y="2" width="60" height="60" rx="12" fill="#0b1018" stroke={border} strokeWidth="2.8" />
      {kind === 'bean' && (
        <g>
          <path d="M18 42 C14 26, 28 14, 46 20 C52 34, 38 50, 18 42 Z" fill="#10b981" stroke={INK} strokeWidth="3.2" />
          <path d="M24 38 C28 28, 36 24, 42 24" stroke="#a7f3d0" strokeWidth="3" strokeLinecap="round" />
          <path d="M44 18 L52 12" stroke="#34d399" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}
      {kind === 'zeni' && (
        <g>
          <circle cx="32" cy="32" r="19" fill="#f59e0b" stroke={INK} strokeWidth="3.2" />
          <circle cx="32" cy="32" r="13" fill="#fbbf24" stroke="#92400e" strokeWidth="2" />
          <text x="32" y="40" textAnchor="middle" fontSize="22" fontWeight="900" fontFamily="monospace" fill="#78350f">Z</text>
        </g>
      )}
      {kind === 'bp' && (
        <g>
          <polygon points="36,8 16,35 30,35 28,56 48,29 34,29" fill="#38bdf8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        </g>
      )}
      {kind === 'technique' && (
        <g>
          <circle cx="32" cy="32" r="18" fill={accentColor} fillOpacity="0.28" stroke={accentColor} strokeWidth="2.5" />
          <polygon points="32,12 37,26 52,32 37,38 32,52 27,38 12,32 27,26" fill={accentColor} stroke="#ffffff" strokeWidth="2" />
        </g>
      )}
      {kind === 'cosmetic' && (
        <g>
          <path d="M18 16 L26 12 H38 L46 16 L54 26 L44 32 V50 H20 V32 L10 26 Z" fill={accentColor} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M26 12 L32 24 L38 12" stroke="#f8fafc" strokeWidth="2.5" strokeLinejoin="round" />
        </g>
      )}
      {kind === 'scar' && (
        <g>
          <circle cx="32" cy="32" r="18" fill="#d97706" fillOpacity="0.22" stroke="#94a3b8" strokeWidth="2.4" />
          <path d="M20 20 L44 44 M42 22 L22 42" stroke="#ef4444" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      )}
      {kind === 'aura' && (
        <g>
          <path d="M32 8 C42 22 50 28 48 42 C46 52 38 56 32 56 C26 56 18 52 16 42 C14 28 22 22 32 8 Z" fill={accentColor} stroke={INK} strokeWidth="3" />
          <path d="M32 22 C38 30 41 35 40 43 C39 49 35 51 32 51 C29 51 25 49 24 43 C23 35 26 30 32 22 Z" fill="#ffffff" fillOpacity="0.78" />
        </g>
      )}
    </svg>
  );
};
