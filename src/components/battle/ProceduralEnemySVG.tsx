import React, { useId } from 'react';
import { EnemyArchetype, EnemyModelVariant, EnemyTier } from '../../types/game';

export interface ProceduralEnemySVGProps {
  tier: EnemyTier;
  archetype: EnemyArchetype;
  variant?: EnemyModelVariant;
  isBandit?: boolean;
  size?: number;
  actionState?: 'idle' | 'attack' | 'hit' | 'guard' | 'ultimate';
}

const INK = '#0b0e14';

interface ArchetypePalette {
  armorLight: string;
  armorMid: string;
  armorDark: string;
  skin: string;
  skinShadow: string;
  glow: string;
  accent: string;
}

const MODEL_PALETTES: Record<EnemyArchetype, [ArchetypePalette, ArchetypePalette, ArchetypePalette, ArchetypePalette]> = {
  bruiser: [
    { armorLight: '#fb923c', armorMid: '#c2410c', armorDark: '#431407', skin: '#d97706', skinShadow: '#92400e', glow: '#fbbf24', accent: '#fef08a' },
    { armorLight: '#f87171', armorMid: '#991b1b', armorDark: '#450a0a', skin: '#b91c1c', skinShadow: '#7f1d1d', glow: '#facc15', accent: '#fef08a' },
    { armorLight: '#f59e0b', armorMid: '#78350f', armorDark: '#292524', skin: '#94a3b8', skinShadow: '#475569', glow: '#38bdf8', accent: '#bae6fd' },
    { armorLight: '#d97706', armorMid: '#713f12', armorDark: '#1c1917', skin: '#a16207', skinShadow: '#713f12', glow: '#a3e635', accent: '#ecfccb' },
  ],
  speedster: [
    { armorLight: '#38bdf8', armorMid: '#0369a1', armorDark: '#0c4a6e', skin: '#94a3b8', skinShadow: '#475569', glow: '#22d3ee', accent: '#cffafe' },
    { armorLight: '#2dd4bf', armorMid: '#0f766e', armorDark: '#134e4a', skin: '#64748b', skinShadow: '#334155', glow: '#5eead4', accent: '#ccfbf1' },
    { armorLight: '#60a5fa', armorMid: '#1d4ed8', armorDark: '#1e3a8a', skin: '#cbd5e1', skinShadow: '#64748b', glow: '#93c5fd', accent: '#dbeafe' },
    { armorLight: '#38bdf8', armorMid: '#0f766e', armorDark: '#0f172a', skin: '#94a3b8', skinShadow: '#475569', glow: '#bef264', accent: '#ecfccb' },
  ],
  tank: [
    { armorLight: '#94a3b8', armorMid: '#475569', armorDark: '#1e293b', skin: '#64748b', skinShadow: '#334155', glow: '#38bdf8', accent: '#e2e8f0' },
    { armorLight: '#64748b', armorMid: '#334155', armorDark: '#0f172a', skin: '#475569', skinShadow: '#1e293b', glow: '#10b981', accent: '#a7f3d0' },
    { armorLight: '#a8a29e', armorMid: '#57534e', armorDark: '#292524', skin: '#78716c', skinShadow: '#44403c', glow: '#f59e0b', accent: '#fde68a' },
    { armorLight: '#cbd5e1', armorMid: '#475569', armorDark: '#1e293b', skin: '#94a3b8', skinShadow: '#475569', glow: '#fb7185', accent: '#ffe4e6' },
  ],
  ki_caster: [
    { armorLight: '#c084fc', armorMid: '#7e22ce', armorDark: '#3b0764', skin: '#a78bfa', skinShadow: '#5b21b6', glow: '#e879f9', accent: '#fae8ff' },
    { armorLight: '#818cf8', armorMid: '#3730a3', armorDark: '#1e1b4b', skin: '#6366f1', skinShadow: '#312e81', glow: '#38bdf8', accent: '#e0f2fe' },
    { armorLight: '#e879f9', armorMid: '#86198f', armorDark: '#4a044e', skin: '#c084fc', skinShadow: '#6b21a8', glow: '#fb7185', accent: '#ffe4e6' },
    { armorLight: '#a78bfa', armorMid: '#5b21b6', armorDark: '#2e1065', skin: '#c4b5fd', skinShadow: '#6d28d9', glow: '#facc15', accent: '#fef9c3' },
  ],
};

export const PROCEDURAL_MODEL_NAMES: Record<EnemyArchetype, [string, string, string, string]> = {
  bruiser: ['Titan Brawler', 'Oni Berserker', 'Cyber-Slugger', 'Wasteland Crusher'],
  speedster: ['Cyber-Strider', 'Phantom Ninja', 'Jet Interceptor', 'Volt Sprinter'],
  tank: ['Juggernaut', 'Bastion Golem', 'Rhino Dreadnought', 'Mecha-Colossus'],
  ki_caster: ['Void Mystic', 'Astral Oracle', 'Crimson Warlock', 'Solar Sage'],
};

export const ProceduralEnemySVG: React.FC<ProceduralEnemySVGProps> = ({
  tier,
  archetype,
  variant = 0,
  isBandit = false,
  size = 140,
  actionState = 'idle',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeVariant: EnemyModelVariant = ([0, 1, 2, 3].includes(variant) ? variant : 0) as EnemyModelVariant;
  const basePal = (MODEL_PALETTES[archetype] || MODEL_PALETTES.bruiser)[safeVariant];
  const pal: ArchetypePalette = isBandit
    ? {
        ...basePal,
        armorMid: '#991b1b',
        armorDark: '#1f2937',
        glow: '#facc15',
        accent: '#fef08a',
      }
    : basePal;

  const height = Math.round(size * (340 / 280));
  const stateClass =
    actionState === 'hit'
      ? 'anim-shake'
      : actionState === 'idle'
      ? 'anim-float'
      : '';

  const lungeTransform =
    actionState === 'attack'
      ? 'translate(-10px, 2px) scale(1.03)'
      : actionState === 'ultimate'
      ? 'scale(1.05)'
      : actionState === 'guard'
      ? 'translate(4px, 0px)'
      : 'none';

  const tierScale = 0.94 + tier * 0.025;

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 280 340"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={stateClass}
      role="img"
      aria-label={`${isBandit ? 'Bandit ' : ''}Tier ${tier} ${archetype} model ${safeVariant + 1}`}
      style={{
        display: 'block',
        overflow: 'visible',
        transform: lungeTransform,
        transition: 'transform 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
        filter:
          actionState === 'hit'
            ? 'brightness(1.65) contrast(1.15)'
            : actionState === 'ultimate'
            ? `drop-shadow(0 0 18px ${pal.glow})`
            : tier >= 4
            ? `drop-shadow(0 0 12px ${pal.glow}55)`
            : 'none',
      }}
    >
      <defs>
        <radialGradient id={`bg-${uid}`} cx="50%" cy="54%" r="52%">
          <stop offset="0%" stopColor={pal.glow} stopOpacity={actionState === 'ultimate' ? 0.55 : 0.18 + tier * 0.07} />
          <stop offset="65%" stopColor={pal.glow} stopOpacity="0.06" />
          <stop offset="100%" stopColor={pal.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`armor-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={pal.armorLight} />
          <stop offset="50%" stopColor={pal.armorMid} />
          <stop offset="100%" stopColor={pal.armorDark} />
        </linearGradient>
        <linearGradient id={`dark-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.armorDark} />
          <stop offset="100%" stopColor="#090d16" />
        </linearGradient>
        <radialGradient id={`orb-${uid}`} cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor={pal.glow} />
          <stop offset="100%" stopColor={pal.armorMid} />
        </radialGradient>
      </defs>

      {/* Ambient Tier Aura */}
      <ellipse cx="140" cy="180" rx={94 + tier * 7} ry={116 + tier * 5} fill={`url(#bg-${uid})`} />

      {/* Tier 3-4 Energy Spikes */}
      {tier >= 3 && (
        <g opacity={tier >= 4 ? 0.85 : 0.48}>
          <polygon
            points="140,26 156,74 206,52 178,98 232,116 184,144 220,192 170,182 176,236 140,198 104,236 110,182 60,192 96,144 48,116 102,98 74,52 124,74"
            fill={pal.glow}
            fillOpacity={tier >= 4 ? 0.18 : 0.1}
            stroke={pal.glow}
            strokeWidth={tier >= 4 ? 2 : 1.4}
          />
        </g>
      )}

      {/* Back Energy Ring on Ultimate */}
      {actionState === 'ultimate' && (
        <g data-vfx="enemy-ultimate-ring" opacity="0.92">
          <polygon
            points="140,18 162,76 226,48 188,108 258,126 196,158 242,216 176,204 186,274 140,224 94,274 104,204 38,216 84,158 22,126 92,108 54,48 118,76"
            fill={pal.glow}
            fillOpacity="0.24"
            stroke={pal.glow}
            strokeWidth="2.5"
          />
        </g>
      )}

      {/* Ground shadow */}
      <ellipse cx="140" cy="312" rx={68 + tier * 3} ry="11" fill="#040609" fillOpacity="0.72" />

      <g transform={`translate(140, 306) scale(${tierScale}) translate(-140, -306)`}>
        {/* Optional Bandit Tattered Cloak */}
        {isBandit && (
          <path
            d="M84 114 L196 114 L226 276 L186 262 L162 282 L140 264 L118 282 L94 262 L54 276 Z"
            fill="#18181b"
            stroke={INK}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
        )}

        {/* Speedster Back Accessories by Model */}
        {archetype === 'speedster' && safeVariant === 0 && (
          <path
            d="M160 110 Q218 96 248 134 Q214 134 198 154 Q230 162 252 192 Q200 182 164 148 Z"
            fill={`url(#armor-${uid})`}
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        )}
        {archetype === 'speedster' && safeVariant === 2 && (
          <g>
            <path d="M98 118 L42 86 L62 138 L98 148 Z" fill={pal.armorDark} stroke={pal.glow} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M182 118 L238 86 L218 138 L182 148 Z" fill={pal.armorDark} stroke={pal.glow} strokeWidth="2.4" strokeLinejoin="round" />
          </g>
        )}

        {/* Tier 4 Apex Wing Fins */}
        {tier >= 4 && (
          <g>
            <path d="M92 126 L30 74 L52 132 L26 144 L82 166 Z" fill={pal.armorDark} stroke={pal.glow} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M188 126 L250 74 L228 132 L254 144 L198 166 Z" fill={pal.armorDark} stroke={pal.glow} strokeWidth="2.4" strokeLinejoin="round" />
          </g>
        )}

        {/* Ki Caster Back Rings / Halo */}
        {archetype === 'ki_caster' && (tier >= 3 || safeVariant === 1 || safeVariant === 3) && (
          <circle
            cx="140"
            cy="78"
            r={safeVariant === 3 ? 46 : 42}
            fill="none"
            stroke={pal.glow}
            strokeWidth="3"
            strokeDasharray={safeVariant === 3 ? '5 7' : '10 6'}
            opacity="0.85"
          />
        )}

        {/* Legs & Boots */}
        <path
          d={archetype === 'tank' ? 'M108 198 L82 296 L116 298 L134 212 Z' : 'M112 196 L90 296 L118 298 L134 210 Z'}
          fill={`url(#dark-${uid})`}
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d={archetype === 'tank' ? 'M172 198 L198 296 L164 298 L146 212 Z' : 'M168 196 L190 296 L162 298 L146 210 Z'}
          fill={`url(#dark-${uid})`}
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path d="M84 268 L120 268 L118 302 L78 302 Q80 282 84 268 Z" fill={`url(#armor-${uid})`} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M160 268 L196 268 L202 302 L162 302 Q160 282 160 268 Z" fill={`url(#armor-${uid})`} stroke={INK} strokeWidth="3" strokeLinejoin="round" />

        {/* Ki Caster Flowing Battle Sash */}
        {archetype === 'ki_caster' && (
          <path
            d="M108 190 L172 190 L188 264 L140 248 L92 264 Z"
            fill={`url(#armor-${uid})`}
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}

        {/* Torso */}
        {archetype === 'tank' ? (
          <path d="M78 112 Q140 96 202 112 L182 198 Q140 208 98 198 Z" fill={`url(#armor-${uid})`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        ) : archetype === 'speedster' ? (
          <path d="M96 114 Q140 102 184 114 L164 196 Q140 204 116 196 Z" fill={`url(#armor-${uid})`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
        ) : (
          <path d="M88 112 Q140 98 192 112 L172 198 Q140 206 108 198 Z" fill={archetype === 'bruiser' && safeVariant === 1 ? pal.skin : `url(#armor-${uid})`} stroke={INK} strokeWidth="3.3" strokeLinejoin="round" />
        )}

        {/* Chest Detail per Archetype & Model */}
        {archetype === 'bruiser' && safeVariant === 0 && (
          <g>
            <path d="M96 118 L140 164 L184 118" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <path d="M96 118 L140 164 L184 118" stroke={pal.glow} strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="140" cy="158" r="9" fill={pal.armorDark} stroke={pal.glow} strokeWidth="2.5" />
          </g>
        )}
        {archetype === 'bruiser' && safeVariant === 1 && (
          <g>
            <path d="M94 114 L172 186" stroke={pal.armorDark} strokeWidth="10" strokeLinecap="round" />
            <path d="M124 134 L156 154" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          </g>
        )}
        {archetype === 'bruiser' && safeVariant === 2 && (
          <g>
            <rect x="114" y="124" width="20" height="30" rx="4" fill={pal.armorDark} stroke={pal.glow} strokeWidth="2" />
            <rect x="146" y="124" width="20" height="30" rx="4" fill={pal.armorDark} stroke={pal.glow} strokeWidth="2" />
          </g>
        )}
        {archetype === 'bruiser' && safeVariant === 3 && (
          <g>
            <path d="M106 126 L174 126 L160 172 L120 172 Z" fill={pal.armorDark} stroke={INK} strokeWidth="2.6" />
            <line x1="120" y1="146" x2="160" y2="146" stroke={pal.glow} strokeWidth="3" />
          </g>
        )}

        {archetype === 'speedster' && (
          <g>
            {safeVariant === 1 ? (
              <>
                <path d="M104 118 L172 180" stroke={pal.armorDark} strokeWidth="7" strokeLinecap="round" />
                <path d="M176 118 L108 180" stroke={pal.armorDark} strokeWidth="7" strokeLinecap="round" />
              </>
            ) : (
              <>
                <polygon points="140,122 158,146 140,176 122,146" fill={pal.armorDark} stroke={pal.glow} strokeWidth="2.4" />
                <polygon points="140,132 148,146 140,164 132,146" fill={pal.glow} />
              </>
            )}
          </g>
        )}

        {archetype === 'tank' && (
          <g>
            {safeVariant === 1 ? (
              <rect x="108" y="122" width="64" height="54" rx="6" fill={pal.armorDark} stroke={pal.glow} strokeWidth="2.6" />
            ) : safeVariant === 2 ? (
              <>
                <path d="M100 128 L180 128 L168 176 L112 176 Z" fill={pal.armorDark} stroke={INK} strokeWidth="3" />
                <circle cx="114" cy="140" r="3" fill={pal.accent} />
                <circle cx="166" cy="140" r="3" fill={pal.accent} />
              </>
            ) : safeVariant === 3 ? (
              <>
                <circle cx="122" cy="146" r="11" fill={`url(#orb-${uid})`} stroke={INK} strokeWidth="2.2" />
                <circle cx="158" cy="146" r="11" fill={`url(#orb-${uid})`} stroke={INK} strokeWidth="2.2" />
              </>
            ) : (
              <>
                <polygon points="116,126 164,126 174,154 156,180 124,180 106,154" fill={pal.armorDark} stroke={INK} strokeWidth="3" />
                <circle cx="140" cy="152" r="14" fill={`url(#orb-${uid})`} stroke={INK} strokeWidth="2.5" />
              </>
            )}
          </g>
        )}

        {archetype === 'ki_caster' && (
          <g>
            <path d="M112 116 L140 174 L168 116" fill={pal.armorDark} stroke={pal.glow} strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="140" cy="146" r={safeVariant === 2 ? 10 : 8} fill={`url(#orb-${uid})`} stroke={INK} strokeWidth="2" />
          </g>
        )}

        {/* Belt / Waist Guard */}
        <rect x="104" y="186" width="72" height="14" rx="4" fill={pal.armorDark} stroke={INK} strokeWidth="2.8" />
        <rect x="130" y="184" width="20" height="18" rx="4" fill={pal.glow} stroke={INK} strokeWidth="2.4" />

        {/* Arms */}
        <path
          d={archetype === 'tank' ? 'M82 120 Q52 148 56 196 L82 198 Q84 158 98 136 Z' : 'M90 120 Q62 150 64 194 L84 196 Q88 158 102 136 Z'}
          fill={archetype === 'bruiser' ? pal.skin : `url(#armor-${uid})`}
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d={archetype === 'tank' ? 'M198 120 Q228 148 224 196 L198 198 Q196 158 182 136 Z' : 'M190 120 Q218 150 216 194 L196 196 Q192 158 178 136 Z'}
          fill={archetype === 'bruiser' ? pal.skin : `url(#armor-${uid})`}
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        {/* Archetype + Model Weapons / Gauntlets / Orbs */}
        {archetype === 'speedster' && (safeVariant === 0 || safeVariant === 2) && (
          <>
            <polygon points="64,174 34,214 66,204" fill={pal.glow} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <polygon points="216,174 246,214 214,204" fill={pal.glow} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          </>
        )}
        {archetype === 'speedster' && safeVariant === 1 && (
          <>
            <polygon points="56,192 42,232 68,202" fill="#e2e8f0" stroke={INK} strokeWidth="2.4" />
            <polygon points="224,192 238,232 212,202" fill="#e2e8f0" stroke={INK} strokeWidth="2.4" />
          </>
        )}
        {archetype === 'speedster' && safeVariant === 3 && (
          <>
            <polyline points="54,182 40,196 58,204 42,222" stroke={pal.glow} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="226,182 240,196 222,204 238,222" stroke={pal.glow} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {archetype === 'bruiser' && (
          <>
            <rect x="52" y="182" width="34" height="26" rx={safeVariant === 1 ? 12 : 7} fill={pal.armorDark} stroke={INK} strokeWidth="2.8" />
            <rect x="194" y="182" width="34" height="26" rx={safeVariant === 1 ? 12 : 7} fill={pal.armorDark} stroke={INK} strokeWidth="2.8" />
            {safeVariant === 1 && (
              <>
                <circle cx="52" cy="195" r="4" fill={pal.glow} stroke={INK} strokeWidth="1.6" />
                <circle cx="228" cy="195" r="4" fill={pal.glow} stroke={INK} strokeWidth="1.6" />
              </>
            )}
          </>
        )}
        {archetype === 'tank' && (
          <>
            <rect x="46" y="176" width="40" height="32" rx={safeVariant === 1 ? 3 : 8} fill={`url(#armor-${uid})`} stroke={INK} strokeWidth="3" />
            <rect x="194" y="176" width="40" height="32" rx={safeVariant === 1 ? 3 : 8} fill={`url(#armor-${uid})`} stroke={INK} strokeWidth="3" />
          </>
        )}
        {archetype === 'ki_caster' && (
          <>
            <circle cx="64" cy="204" r={10 + tier * 1.5} fill={`url(#orb-${uid})`} stroke={pal.glow} strokeWidth="2" />
            <circle cx="216" cy="204" r={10 + tier * 1.5} fill={`url(#orb-${uid})`} stroke={pal.glow} strokeWidth="2" />
          </>
        )}

        {/* Tier 2+ Shoulder Pauldrons */}
        {tier >= 2 && (
          <g>
            {archetype === 'tank' ? (
              <>
                <path d="M50 128 Q62 84 106 106 L96 136 Q68 140 50 128 Z" fill={`url(#armor-${uid})`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
                <path d="M230 128 Q218 84 174 106 L184 136 Q212 140 230 128 Z" fill={`url(#armor-${uid})`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
              </>
            ) : (
              <>
                <path d="M64 126 Q74 92 108 108 L98 132 Z" fill={pal.armorDark} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
                <path d="M216 126 Q206 92 172 108 L182 132 Z" fill={pal.armorDark} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
              </>
            )}
            {tier >= 3 && (
              <>
                <polygon points="68,104 46,82 82,102" fill={pal.glow} stroke={INK} strokeWidth="2.2" />
                <polygon points="212,104 234,82 198,102" fill={pal.glow} stroke={INK} strokeWidth="2.2" />
              </>
            )}
          </g>
        )}

        {/* Neck */}
        <rect x="128" y="92" width="24" height="22" rx="6" fill={pal.skinShadow} stroke={INK} strokeWidth="2.8" />

        {/* Head & Model-Specific Helmets / Faces */}
        {archetype === 'tank' && (
          <g>
            <path
              d={
                safeVariant === 1
                  ? 'M110 52 L170 52 L172 96 L108 96 Z'
                  : 'M110 62 Q140 42 170 62 L174 94 Q140 108 106 94 Z'
              }
              fill={`url(#armor-${uid})`}
              stroke={INK}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {safeVariant === 1 ? (
              <>
                <path d="M116 68 L164 68 L164 76 L144 76 L144 92 L136 92 L136 76 L116 76 Z" fill="#090d16" />
                <line x1="120" y1="72" x2="160" y2="72" stroke={pal.glow} strokeWidth="3" />
              </>
            ) : (
              <>
                <path d="M114 74 L166 74 L162 84 L118 84 Z" fill="#090d16" stroke={INK} strokeWidth="2" />
                <line x1="122" y1="79" x2="158" y2="79" stroke={pal.glow} strokeWidth="3.5" strokeLinecap="round" />
              </>
            )}
            {safeVariant === 2 && (
              <polygon points="134,64 140,34 146,64" fill={pal.glow} stroke={INK} strokeWidth="2.2" />
            )}
            {safeVariant === 3 && (
              <>
                <line x1="118" y1="54" x2="112" y2="30" stroke={pal.glow} strokeWidth="3.2" strokeLinecap="round" />
                <line x1="162" y1="54" x2="168" y2="30" stroke={pal.glow} strokeWidth="3.2" strokeLinecap="round" />
              </>
            )}
          </g>
        )}

        {archetype === 'speedster' && (
          <g>
            <path
              d="M112 60 Q140 40 168 60 L164 94 Q140 108 116 94 Z"
              fill={safeVariant === 3 ? pal.skin : pal.armorDark}
              stroke={INK}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {safeVariant === 1 ? (
              <>
                <rect x="116" y="66" width="48" height="14" rx="4" fill="#090d16" />
                <polygon points="122,70 134,74 122,76" fill={pal.glow} />
                <polygon points="158,70 146,74 158,76" fill={pal.glow} />
              </>
            ) : (
              <path
                d="M114 68 Q140 76 166 68 L160 84 Q140 90 120 84 Z"
                fill={pal.glow}
                fillOpacity="0.88"
                stroke={INK}
                strokeWidth="2.4"
              />
            )}
            {safeVariant === 0 && (
              <polygon points="134,48 140,26 146,48" fill={pal.glow} stroke={INK} strokeWidth="2.2" />
            )}
            {safeVariant === 2 && (
              <>
                <polygon points="114,60 94,40 122,52" fill={pal.glow} stroke={INK} strokeWidth="2" />
                <polygon points="166,60 186,40 158,52" fill={pal.glow} stroke={INK} strokeWidth="2" />
              </>
            )}
            {safeVariant === 3 && (
              <path
                d="M114 58 L108 34 L126 46 L140 24 L154 46 L172 34 L166 58 Z"
                fill={pal.glow}
                stroke={INK}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            )}
          </g>
        )}

        {(archetype === 'bruiser' || archetype === 'ki_caster') && (
          <g>
            <path
              d="M114 58 Q140 44 166 58 L164 84 Q154 102 140 104 Q126 102 116 84 Z"
              fill={pal.skin}
              stroke={INK}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {archetype === 'bruiser' && safeVariant === 0 && (
              <path d="M112 64 L102 44 L120 50 L128 28 L140 46 L154 26 L160 50 L178 44 L168 64 Q140 54 112 64 Z" fill={pal.armorDark} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            )}
            {archetype === 'bruiser' && safeVariant === 1 && (
              <>
                <polygon points="118,54 110,30 128,48" fill={pal.glow} stroke={INK} strokeWidth="2.2" />
                <polygon points="162,54 170,30 152,48" fill={pal.glow} stroke={INK} strokeWidth="2.2" />
              </>
            )}
            {archetype === 'bruiser' && safeVariant === 2 && (
              <path d="M114 82 L166 82 L162 100 L118 100 Z" fill={pal.armorDark} stroke={INK} strokeWidth="2.4" />
            )}
            {archetype === 'bruiser' && safeVariant === 3 && (
              <polygon points="133,56 140,22 147,56" fill={pal.glow} stroke={INK} strokeWidth="2.4" />
            )}

            {archetype === 'ki_caster' && safeVariant === 0 && (
              <>
                <path d="M114 62 Q140 40 166 62 L156 50 L140 34 L124 50 Z" fill={pal.armorDark} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
                <polygon points="140,54 146,62 140,70 134,62" fill={pal.glow} stroke={INK} strokeWidth="1.8" />
              </>
            )}
            {archetype === 'ki_caster' && safeVariant === 1 && (
              <path d="M106 72 Q140 32 174 72 L168 96 Q140 54 112 96 Z" fill={pal.armorDark} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            )}
            {archetype === 'ki_caster' && safeVariant === 2 && (
              <path d="M110 62 L96 34 L128 50 L140 40 L152 50 L184 34 L170 62 Z" fill={pal.armorDark} stroke={pal.glow} strokeWidth="2.2" strokeLinejoin="round" />
            )}
            {archetype === 'ki_caster' && safeVariant === 3 && (
              <rect x="114" y="54" width="52" height="9" rx="3" fill={pal.glow} stroke={INK} strokeWidth="2" />
            )}

            {/* Eyes */}
            <polygon points="120,70 135,75 123,78" fill="#ffffff" stroke={INK} strokeWidth="1.6" />
            <polygon points="160,70 145,75 157,78" fill="#ffffff" stroke={INK} strokeWidth="1.6" />
            <circle cx="127" cy="74" r="2.2" fill={pal.glow} />
            <circle cx="153" cy="74" r="2.2" fill={pal.glow} />

            {/* Bruiser Scouter / Visor */}
            {archetype === 'bruiser' && (safeVariant === 0 || safeVariant === 2) && (
              <rect x="144" y="67" width="22" height="13" rx="3" fill={pal.glow} fillOpacity="0.6" stroke={INK} strokeWidth="2" />
            )}
            {archetype === 'bruiser' && safeVariant === 3 && (
              <rect x="116" y="67" width="48" height="12" rx="3" fill={pal.glow} fillOpacity="0.7" stroke={INK} strokeWidth="2" />
            )}

            <path d="M132 90 Q140 87 148 90" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        )}

        {/* Tier 3-4 Horns */}
        {tier >= 3 && (
          <g>
            <path d="M116 58 Q96 38 102 20 Q114 36 124 52 Z" fill={pal.glow} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M164 58 Q184 38 178 20 Q166 36 156 52 Z" fill={pal.glow} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          </g>
        )}

        {/* Bandit Face Mask / Bandana */}
        {isBandit && (
          <path d="M114 80 Q140 86 166 80 L162 100 Q140 108 118 100 Z" fill="#b91c1c" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        )}
      </g>

      {/* Attack Speed Lines */}
      {actionState === 'attack' && (
        <g data-vfx="enemy-attack-lines" stroke="#f8fafc" strokeWidth="3.5" strokeLinecap="round" opacity="0.92">
          <path d="M22 108 L76 122" />
          <path d="M12 156 L82 156" />
          <path d="M28 206 L74 190" />
          <path d="M62 84 L38 66" stroke={pal.glow} strokeWidth="4" />
        </g>
      )}

      {/* Guard Barrier Dome */}
      {actionState === 'guard' && (
        <g data-vfx="enemy-guard-dome">
          <polygon
            points="140,42 232,96 232,232 140,286 48,232 48,96"
            fill="#38bdf8"
            fillOpacity="0.16"
            stroke="#67e8f9"
            strokeWidth="4"
          />
          <polygon
            points="140,58 216,104 216,222 140,268 64,222 64,104"
            fill="none"
            stroke="#f8fafc"
            strokeWidth="2"
            strokeDasharray="10 8"
            opacity="0.7"
          />
          <path d="M74 114 L118 82" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
        </g>
      )}

      {/* Hit Star Burst */}
      {actionState === 'hit' && (
        <g data-vfx="enemy-hit-burst">
          <polygon
            points="116,112 134,142 170,130 144,158 176,184 136,178 128,216 112,180 72,186 100,158 76,128 110,142"
            fill="#fef08a"
            stroke={INK}
            strokeWidth="3.5"
          />
          <circle cx="122" cy="160" r="16" fill="#ffffff" />
        </g>
      )}

      {/* Ultimate Charge Sphere */}
      {actionState === 'ultimate' && (
        <g data-vfx="enemy-ultimate-orb">
          <circle cx="66" cy="156" r="34" fill={pal.glow} fillOpacity="0.35" />
          <circle cx="66" cy="156" r="24" fill={`url(#orb-${uid})`} stroke="#fff7ed" strokeWidth="3" />
          <path
            d="M40 132 L26 118 M92 130 L104 116 M42 182 L28 196 M90 184 L104 198"
            stroke="#fef08a"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Tier + Model Badge */}
      <g transform="translate(10, 10)">
        <rect width={56} height={22} rx={5} fill="#0b0f16" stroke={pal.glow} strokeWidth={1.8} />
        <text x={28} y={15} textAnchor="middle" fontSize={10} fontWeight={800} fontFamily="monospace" fill={pal.glow}>
          T{tier}·M{safeVariant + 1}
        </text>
      </g>
      {isBandit && (
        <g transform="translate(202, 10)">
          <rect width={68} height={22} rx={5} fill="#7f1d1d" stroke="#facc15" strokeWidth={1.8} />
          <text x={34} y={15} textAnchor="middle" fontSize={10} fontWeight={800} fontFamily="monospace" fill="#fef08a">
            BANDIT
          </text>
        </g>
      )}
    </svg>
  );
};
