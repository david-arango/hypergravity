import React from 'react';
import { EnemyArchetype, EnemyTier } from '../../types/game';

export interface ProceduralEnemySVGProps {
  tier: EnemyTier;
  archetype: EnemyArchetype;
  isBandit?: boolean;
  size?: number;
  actionState?: 'idle' | 'attack' | 'hit' | 'guard';
}

const ARCHETYPE_COLORS: Record<EnemyArchetype, { primary: string; secondary: string; glow: string }> = {
  bruiser: { primary: '#b45309', secondary: '#451a03', glow: '#f59e0b' },
  speedster: { primary: '#0284c7', secondary: '#0c4a6e', glow: '#38bdf8' },
  tank: { primary: '#475569', secondary: '#1e293b', glow: '#94a3b8' },
  ki_caster: { primary: '#7e22ce', secondary: '#3b0764', glow: '#c084fc' },
};

export const ProceduralEnemySVG: React.FC<ProceduralEnemySVGProps> = ({
  tier,
  archetype,
  isBandit = false,
  size = 140,
  actionState = 'idle',
}) => {
  const pal = isBandit
    ? { primary: '#991b1b', secondary: '#1f2937', glow: '#facc15' }
    : ARCHETYPE_COLORS[archetype] || ARCHETYPE_COLORS.bruiser;

  const shoulderHalf = 22 + tier * 5;
  const heightScale = 0.92 + tier * 0.04;
  const hornCount = tier >= 4 ? 2 : tier === 3 ? 1 : 0;
  const transform =
    actionState === 'attack'
      ? 'translate(-8, 0) scale(1.03)'
      : actionState === 'hit'
      ? 'translate(8, 0)'
      : actionState === 'guard'
      ? 'scale(0.97)'
      : undefined;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      role="img"
      aria-label={`${isBandit ? 'Bandit ' : ''}Tier ${tier} ${archetype}`}
      style={{
        display: 'block',
        transition: 'transform 160ms ease',
        transform,
        overflow: 'visible',
      }}
    >
      {/* Tier Aura */}
      <ellipse
        cx={90}
        cy={102}
        rx={42 + tier * 6}
        ry={58 + tier * 4}
        fill={pal.glow}
        opacity={0.14 + tier * 0.04}
      />

      {/* Ground shadow */}
      <ellipse cx={90} cy={164} rx={44 + tier * 4} ry={7} fill="#040609" opacity={0.65} />

      <g transform={`translate(90, 162) scale(1, ${heightScale}) translate(-90, -162)`}>
        {/* Optional Bandit cloak */}
        {isBandit && (
          <path
            d={`M ${90 - shoulderHalf - 8} 76 L ${90 + shoulderHalf + 8} 76 L ${90 + shoulderHalf + 18} 152 L 90 144 L ${90 - shoulderHalf - 18} 152 Z`}
            fill="#1f2937"
            stroke="#040609"
            strokeWidth={3}
            strokeLinejoin="round"
          />
        )}

        {/* Legs */}
        <path
          d={`M 68 122 L 58 158 L 76 158 L 86 126 Z`}
          fill={pal.secondary}
          stroke="#040609"
          strokeWidth={2.8}
        />
        <path
          d={`M 112 122 L 122 158 L 104 158 L 94 126 Z`}
          fill={pal.secondary}
          stroke="#040609"
          strokeWidth={2.8}
        />

        {/* Torso silhouette varies by Tier */}
        <path
          d={`M ${90 - shoulderHalf} 74 Q 90 66 ${90 + shoulderHalf} 74 L ${108 + tier * 2} 124 L ${72 - tier * 2} 124 Z`}
          fill={pal.primary}
          stroke="#040609"
          strokeWidth={3}
          strokeLinejoin="round"
        />
        {/* Chest core plate */}
        <polygon
          points={`90,82 ${102 + tier},96 90,114 ${78 - tier},96`}
          fill={pal.secondary}
          stroke={pal.glow}
          strokeWidth={2}
        />

        {/* Tier 2+ Pauldrons */}
        {tier >= 2 && (
          <>
            <ellipse
              cx={90 - shoulderHalf}
              cy={77}
              rx={10 + tier}
              ry={8 + tier * 0.5}
              fill={pal.secondary}
              stroke="#040609"
              strokeWidth={2.6}
            />
            <ellipse
              cx={90 + shoulderHalf}
              cy={77}
              rx={10 + tier}
              ry={8 + tier * 0.5}
              fill={pal.secondary}
              stroke="#040609"
              strokeWidth={2.6}
            />
          </>
        )}

        {/* Arms */}
        <path
          d={`M ${90 - shoulderHalf} 80 L ${74 - shoulderHalf * 0.6} 118 L ${84 - shoulderHalf * 0.4} 122 L ${96 - shoulderHalf * 0.7} 88 Z`}
          fill={pal.primary}
          stroke="#040609"
          strokeWidth={2.6}
        />
        <path
          d={`M ${90 + shoulderHalf} 80 L ${106 + shoulderHalf * 0.6} 118 L ${96 + shoulderHalf * 0.4} 122 L ${84 + shoulderHalf * 0.7} 88 Z`}
          fill={pal.primary}
          stroke="#040609"
          strokeWidth={2.6}
        />

        {/* Head */}
        <rect
          x={72}
          y={40}
          width={36}
          height={32}
          rx={archetype === 'tank' ? 6 : 12}
          fill={pal.secondary}
          stroke="#040609"
          strokeWidth={3}
        />

        {/* Horns / Crest for Tier 3-4 */}
        {hornCount === 1 && (
          <polygon points="84,42 90,22 96,42" fill={pal.glow} stroke="#040609" strokeWidth={2.4} />
        )}
        {hornCount === 2 && (
          <>
            <polygon points="73,44 60,18 82,40" fill={pal.glow} stroke="#040609" strokeWidth={2.4} />
            <polygon points="107,44 120,18 98,40" fill={pal.glow} stroke="#040609" strokeWidth={2.4} />
          </>
        )}

        {/* Glowing Eyes */}
        <polygon points="77,52 87,56 77,59" fill={pal.glow} />
        <polygon points="103,52 93,56 103,59" fill={pal.glow} />

        {/* Bandit scarf / visor badge */}
        {isBandit && (
          <rect x={71} y={60} width={38} height={10} rx={3} fill="#dc2626" stroke="#040609" strokeWidth={2.2} />
        )}
      </g>

      {/* Tier badge */}
      <g transform="translate(8, 8)">
        <rect width={38} height={18} rx={4} fill="#0b0f16" stroke={pal.glow} strokeWidth={1.6} />
        <text
          x={19}
          y={13}
          textAnchor="middle"
          fontSize={10}
          fontWeight={800}
          fontFamily="monospace"
          fill={pal.glow}
        >
          T{tier}
        </text>
      </g>
      {isBandit && (
        <g transform="translate(114, 8)">
          <rect width={58} height={18} rx={4} fill="#7f1d1d" stroke="#facc15" strokeWidth={1.6} />
          <text
            x={29}
            y={13}
            textAnchor="middle"
            fontSize={9}
            fontWeight={800}
            fontFamily="monospace"
            fill="#fef08a"
          >
            BANDIT
          </text>
        </g>
      )}
    </svg>
  );
};
