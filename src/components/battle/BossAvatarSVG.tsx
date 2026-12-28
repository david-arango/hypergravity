import React, { useId } from 'react';

export interface BossAvatarSVGProps {
  bossId: string;
  size?: number;
  actionState?: 'idle' | 'attack' | 'guard' | 'hit' | 'ultimate';
  className?: string;
}

const INK = '#0b0e14';

function getBossGlowColor(bossId: string): string {
  switch (bossId) {
    case 'boss_radok':
      return '#10b981';
    case 'boss_nappor':
      return '#f97316';
    case 'boss_ginyar':
      return '#ef4444';
    case 'boss_vex':
      return '#38bdf8';
    case 'boss_zeroth':
    default:
      return '#f59e0b';
  }
}

export function BossAvatarSVG({
  bossId,
  size = 240,
  actionState = 'idle',
  className = '',
}: BossAvatarSVGProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const glowColor = getBossGlowColor(bossId);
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

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 280 340"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${stateClass} ${className}`.trim()}
      style={{
        display: 'block',
        overflow: 'visible',
        transform: lungeTransform,
        transition: 'transform 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
        filter:
          actionState === 'hit'
            ? 'brightness(1.65) contrast(1.15)'
            : actionState === 'ultimate'
            ? `drop-shadow(0 0 18px ${glowColor})`
            : 'none',
      }}
      role="img"
      aria-label={`Boss portrait ${bossId}`}
    >
      <defs>
        <radialGradient id={`bg-${uid}`} cx="50%" cy="54%" r="52%">
          <stop offset="0%" stopColor={glowColor} stopOpacity={actionState === 'ultimate' ? 0.55 : 0.24} />
          <stop offset="65%" stopColor={glowColor} stopOpacity="0.06" />
          <stop offset="100%" stopColor={glowColor} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`orb-${uid}`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="45%" stopColor={glowColor} />
          <stop offset="100%" stopColor="#b91c1c" />
        </radialGradient>
        <linearGradient id={`armor-slate-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="55%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={`armor-gold-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`armor-ivory-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="65%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
      </defs>

      {/* Ambient Aura Halo */}
      <ellipse cx="140" cy="180" rx="116" ry="132" fill={`url(#bg-${uid})`} />

      {/* Ground shadow */}
      <ellipse cx="140" cy="312" rx="76" ry="12" fill="#040609" fillOpacity="0.72" />

      {/* Back Energy Ring on Ultimate */}
      {actionState === 'ultimate' && (
        <g opacity="0.9">
          <polygon
            points="140,18 162,76 226,48 188,108 258,126 196,158 242,216 176,204 186,274 140,224 94,274 104,204 38,216 84,158 22,126 92,108 54,48 118,76"
            fill={glowColor}
            fillOpacity="0.22"
            stroke={glowColor}
            strokeWidth="2.5"
          />
        </g>
      )}

      {/* Boss Illustration Switch */}
      {bossId === 'boss_radok' && <RadokArt uid={uid} />}
      {bossId === 'boss_nappor' && <NapporArt uid={uid} />}
      {bossId === 'boss_ginyar' && <GinyarArt uid={uid} />}
      {bossId === 'boss_vex' && <VexArt uid={uid} />}
      {bossId === 'boss_zeroth' && <ZerothArt uid={uid} actionState={actionState} />}
      {!['boss_radok', 'boss_nappor', 'boss_ginyar', 'boss_vex', 'boss_zeroth'].includes(bossId) && (
        <RadokArt uid={uid} />
      )}

      {/* Attack Speed Lines */}
      {actionState === 'attack' && (
        <g stroke="#f8fafc" strokeWidth="3.5" strokeLinecap="round" opacity="0.92">
          <path d="M22 108 L76 122" />
          <path d="M12 156 L82 156" />
          <path d="M28 206 L74 190" />
          <path d="M62 84 L38 66" stroke={glowColor} strokeWidth="4" />
        </g>
      )}

      {/* Guard Barrier Dome */}
      {actionState === 'guard' && (
        <g>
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
        <g>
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
      {actionState === 'ultimate' && bossId !== 'boss_zeroth' && (
        <g>
          <circle cx="66" cy="156" r="34" fill={glowColor} fillOpacity="0.35" />
          <circle cx="66" cy="156" r="24" fill={`url(#orb-${uid})`} stroke="#fff7ed" strokeWidth="3" />
          <path d="M40 132 L26 118 M92 130 L104 116 M42 182 L28 196 M90 184 L104 198" stroke="#fef08a" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/* 1. Pod Recon Radok — Long wild spiked obsidian hair, emerald scouter, hover pod rim */
function RadokArt({ uid }: { uid: string }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* Floating Hover Pod rim behind */}
      <ellipse cx="148" cy="274" rx="88" ry="26" fill="#1e293b" stroke={INK} strokeWidth="4" />
      <ellipse cx="148" cy="268" rx="74" ry="18" fill="#334155" stroke={INK} strokeWidth="2.5" />
      <path d="M98 286 L198 286" stroke="#10b981" strokeWidth="4" strokeOpacity="0.85" />
      <ellipse cx="148" cy="296" rx="46" ry="7" fill="#10b981" fillOpacity="0.35" />

      {/* Massive Wild Spiked Hair Mane (back) */}
      <path
        d="M96 58 L54 78 L72 108 L34 144 L64 166 L32 214 L74 226 L58 268 L112 248 L142 262 L176 244 L224 264 L208 220 L248 206 L214 166 L244 134 L208 106 L224 72 L182 54 L154 22 L124 44 Z"
        fill="#131922"
        stroke={INK}
        strokeWidth="4"
      />
      {/* Hair cel highlight spikes */}
      <path d="M126 50 L152 34 L164 62 L138 66 Z" fill="#2c3a4f" />
      <path d="M72 114 L52 142 L80 144 Z" fill="#263345" />
      <path d="M206 112 L226 138 L198 142 Z" fill="#263345" />

      {/* Wrapped Fighter Tail */}
      <path
        d="M92 222 C76 222 68 236 86 242 C108 248 164 242 192 232"
        fill="none"
        stroke="#5c3a21"
        strokeWidth="12"
      />
      <path
        d="M92 222 C76 222 68 236 86 242 C108 248 164 242 192 232"
        fill="none"
        stroke={INK}
        strokeWidth="2.5"
        strokeDasharray="6 18"
      />

      {/* Legs / Stance */}
      <path d="M104 228 L92 292 L128 292 L138 236 Z" fill="#1e293b" stroke={INK} strokeWidth="4" />
      <path d="M174 228 L188 292 L150 292 L144 236 Z" fill="#141c27" stroke={INK} strokeWidth="4" />
      {/* Boots */}
      <path d="M90 278 L128 278 L130 298 L82 298 Z" fill="#e2e8f0" stroke={INK} strokeWidth="3.5" />
      <path d="M150 278 L188 278 L196 298 L148 298 Z" fill="#cbd5e1" stroke={INK} strokeWidth="3.5" />
      <rect x="88" y="274" width="42" height="8" rx="2" fill="#10b981" stroke={INK} strokeWidth="2.5" />
      <rect x="148" y="274" width="42" height="8" rx="2" fill="#10b981" stroke={INK} strokeWidth="2.5" />

      {/* Torso Battle Armor */}
      <path d="M92 146 L188 146 L176 232 L104 232 Z" fill={`url(#armor-slate-${uid})`} stroke={INK} strokeWidth="4" />
      {/* Armor Ribs & Emerald Chest Core */}
      <path d="M104 166 L176 166 L170 218 L110 218 Z" fill="#d97706" fillOpacity="0.12" stroke="#f59e0b" strokeWidth="2" />
      <path d="M106 162 L174 162 L168 188 L112 188 Z" fill="#e2e8f0" stroke={INK} strokeWidth="3" />
      <path d="M116 196 L164 196 L162 216 L118 216 Z" fill="#475569" stroke={INK} strokeWidth="2.5" />
      <path d="M112 162 L112 188 M168 162 L168 188" stroke="#10b981" strokeWidth="5" />
      {/* Shoulder Straps */}
      <rect x="108" y="138" width="18" height="32" rx="3" fill="#b45309" stroke={INK} strokeWidth="3" />
      <rect x="154" y="138" width="18" height="32" rx="3" fill="#b45309" stroke={INK} strokeWidth="3" />

      {/* Huge Angular Shoulder Pauldrons */}
      <path d="M62 142 L116 130 L108 176 L58 172 Z" fill="#1e293b" stroke={INK} strokeWidth="4" />
      <path d="M68 144 L112 135 L108 152 L64 156 Z" fill="#e2e8f0" stroke={INK} strokeWidth="2.5" />
      <path d="M218 142 L164 130 L172 176 L222 172 Z" fill="#0f172a" stroke={INK} strokeWidth="4" />
      <path d="M212 144 L168 135 L172 152 L216 156 Z" fill="#cbd5e1" stroke={INK} strokeWidth="2.5" />

      {/* Muscular Arms + Gauntlets */}
      <path d="M68 172 L52 214 L84 224 L104 186 Z" fill="#e0a97f" stroke={INK} strokeWidth="3.5" />
      <path d="M212 172 L224 214 L192 224 L176 186 Z" fill="#c68652" stroke={INK} strokeWidth="3.5" />
      {/* Emerald Forearm Bracers */}
      <path d="M46 202 L82 214 L76 238 L40 226 Z" fill="#10b981" stroke={INK} strokeWidth="3.5" />
      <path d="M230 202 L194 214 L200 238 L236 226 Z" fill="#059669" stroke={INK} strokeWidth="3.5" />
      {/* Clenched Fists */}
      <circle cx="56" cy="236" r="14" fill="#e0a97f" stroke={INK} strokeWidth="3.5" />
      <circle cx="220" cy="236" r="14" fill="#c68652" stroke={INK} strokeWidth="3.5" />

      {/* Neck & Head */}
      <rect x="122" y="122" width="36" height="24" rx="4" fill="#c68652" stroke={INK} strokeWidth="3.5" />
      <path d="M104 82 Q140 68 176 82 L172 126 Q140 144 108 126 Z" fill="#e0a97f" stroke={INK} strokeWidth="4" />
      {/* Hair Fringe / Widow's Peak */}
      <path d="M100 84 L116 70 L128 88 L140 68 L152 88 L166 72 L180 86 L176 62 L140 50 L104 62 Z" fill="#131922" stroke={INK} strokeWidth="3.5" />
      {/* Fierce Brows & Eyes */}
      <path d="M112 95 L134 102" stroke={INK} strokeWidth="4" />
      <path d="M168 95 L146 102" stroke={INK} strokeWidth="4" />
      <polygon points="116,101 132,105 128,111 116,108" fill="#ffffff" stroke={INK} strokeWidth="2" />
      <circle cx="125" cy="106" r="2.8" fill={INK} />
      <polygon points="164,101 148,105 152,111 164,108" fill="#ffffff" stroke={INK} strokeWidth="2" />
      <circle cx="155" cy="106" r="2.8" fill={INK} />
      {/* Smirk */}
      <path d="M126 122 Q144 128 158 118" fill="none" stroke={INK} strokeWidth="3" />
      <path d="M132 123 L152 120" stroke="#ffffff" strokeWidth="2.5" />

      {/* Recon Emerald Scouter (over left/right viewer eye) */}
      <rect x="172" y="92" width="12" height="22" rx="3" fill="#e2e8f0" stroke={INK} strokeWidth="3" />
      <rect x="142" y="95" width="32" height="19" rx="3" fill="#10b981" fillOpacity="0.62" stroke="#34d399" strokeWidth="2.5" />
      <path d="M148 100 L166 100 M152 108 L160 108" stroke="#ecfdf5" strokeWidth="1.5" />
    </g>
  );
}

/* 2. Bio-Brute Nappor — Hulking bald juggernaut, brass armor, mustache, cracked ground */
function NapporArt({ uid }: { uid: string }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* Seismic floor crack & molten glow */}
      <path d="M40 310 L96 296 L124 316 L160 294 L208 318 L244 298" stroke="#f97316" strokeWidth="4" fill="none" opacity="0.85" />
      <path d="M68 292 L82 276 M212 288 L228 272" stroke="#fbbf24" strokeWidth="3" />

      {/* Heavy Boots & Massive Legs */}
      <path d="M74 226 L62 302 L126 302 L134 234 Z" fill="#1e293b" stroke={INK} strokeWidth="4" />
      <path d="M206 226 L218 302 L154 302 L146 234 Z" fill="#111827" stroke={INK} strokeWidth="4" />
      <path d="M58 274 L126 274 L130 306 L52 306 Z" fill="#d97706" stroke={INK} strokeWidth="4" />
      <path d="M154 274 L222 274 L228 306 L150 306 Z" fill="#b45309" stroke={INK} strokeWidth="4" />
      <rect x="64" y="274" width="58" height="10" fill="#fef08a" stroke={INK} strokeWidth="2.5" />
      <rect x="158" y="274" width="58" height="10" fill="#fde68a" stroke={INK} strokeWidth="2.5" />

      {/* Massive Barrel Torso */}
      <path d="M56 122 L224 122 L202 238 L78 238 Z" fill={`url(#armor-gold-${uid})`} stroke={INK} strokeWidth="4.5" />
      {/* Reinforced Charcoal Siege Vest */}
      <path d="M72 134 L208 134 L194 218 L86 218 Z" fill="#1f2937" stroke={INK} strokeWidth="4" />
      {/* Brass Rib Armor Plates */}
      <rect x="86" y="148" width="108" height="22" rx="4" fill="#d97706" stroke={INK} strokeWidth="3" />
      <rect x="94" y="176" width="92" height="18" rx="3" fill="#b45309" stroke={INK} strokeWidth="3" />
      <rect x="102" y="198" width="76" height="16" rx="3" fill="#92400e" stroke={INK} strokeWidth="2.5" />
      {/* Rivets */}
      <circle cx="96" cy="159" r="3" fill="#fef08a" />
      <circle cx="184" cy="159" r="3" fill="#fef08a" />
      <circle cx="140" cy="159" r="4" fill="#f97316" stroke={INK} strokeWidth="1.5" />

      {/* Giant Flanged Shoulder Pads */}
      <path d="M24 128 L94 110 L88 174 L28 164 Z" fill="#f59e0b" stroke={INK} strokeWidth="4.5" />
      <path d="M32 134 L88 118 L86 142 L30 146 Z" fill="#fef08a" />
      <path d="M256 128 L186 110 L192 174 L252 164 Z" fill="#b45309" stroke={INK} strokeWidth="4.5" />
      <path d="M248 134 L192 118 L194 142 L250 146 Z" fill="#fbbf24" />

      {/* Enormous Muscular Arms */}
      <path d="M36 164 L18 228 L66 244 L86 178 Z" fill="#d8a075" stroke={INK} strokeWidth="4" />
      <path d="M244 164 L262 228 L214 244 L194 178 Z" fill="#b97a4b" stroke={INK} strokeWidth="4" />
      {/* Muscle shading */}
      <path d="M44 186 Q60 194 64 218" stroke="#8f5830" strokeWidth="3.5" fill="none" />
      <path d="M236 186 Q220 194 216 218" stroke="#6d3f1e" strokeWidth="3.5" fill="none" />
      {/* Heavy Brass Vambraces */}
      <path d="M16 216 L66 232 L62 260 L14 244 Z" fill="#334155" stroke={INK} strokeWidth="4" />
      <path d="M264 216 L214 232 L218 260 L266 244 Z" fill="#1e293b" stroke={INK} strokeWidth="4" />
      {/* Massive Fists */}
      <circle cx="38" cy="264" r="20" fill="#d8a075" stroke={INK} strokeWidth="4" />
      <circle cx="242" cy="264" r="20" fill="#b97a4b" stroke={INK} strokeWidth="4" />
      <path d="M26 266 L50 266 M230 266 L254 266" stroke={INK} strokeWidth="3" />

      {/* Thick Trap Neck */}
      <path d="M98 106 L182 106 L196 130 L84 130 Z" fill="#b97a4b" stroke={INK} strokeWidth="4" />

      {/* Bald Heavy Head */}
      <path d="M98 52 Q140 24 182 52 L180 108 Q140 128 100 108 Z" fill="#d8a075" stroke={INK} strokeWidth="4.5" />
      {/* Head cel highlight */}
      <ellipse cx="122" cy="48" rx="18" ry="8" fill="#f9dec8" fillOpacity="0.6" transform="rotate(-14 122 48)" />
      {/* Armored Brow Ridge Scars */}
      <path d="M110 72 L134 78 M170 72 L146 78" stroke={INK} strokeWidth="5" />
      <path d="M112 80 L132 82 L128 88 L114 86 Z" fill="#ffffff" stroke={INK} strokeWidth="2.5" />
      <circle cx="123" cy="84" r="2.8" fill={INK} />
      <path d="M168 80 L148 82 L152 88 L166 86 Z" fill="#ffffff" stroke={INK} strokeWidth="2.5" />
      <circle cx="157" cy="84" r="2.8" fill={INK} />

      {/* Thick Bristling Mustache & Goatee */}
      <path d="M108 98 Q140 88 172 98 L166 112 Q140 102 114 112 Z" fill="#451a03" stroke={INK} strokeWidth="3" />
      <path d="M126 112 L140 122 L154 112 Z" fill="#451a03" stroke={INK} strokeWidth="2.5" />
      {/* Shouting Grin */}
      <rect x="124" y="100" width="32" height="9" rx="2" fill="#f8fafc" stroke={INK} strokeWidth="2" />

      {/* Amber Siege Scouter */}
      <rect x="178" y="68" width="12" height="24" rx="3" fill="#475569" stroke={INK} strokeWidth="3" />
      <rect x="142" y="72" width="38" height="20" rx="3" fill="#f59e0b" fillOpacity="0.62" stroke="#fde68a" strokeWidth="2.5" />
      <path d="M148 79 L172 79" stroke="#fffbeb" strokeWidth="2" />
    </g>
  );
}

/* 3. Captain Ginyar — Crimson & Ivory Spec-Ops Commander with sweeping twin horns (NO purple!) */
function GinyarArt({ uid }: { uid: string }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* Dramatic Sweeping Commander Horns (back) */}
      <path d="M104 66 Q58 56 38 14 Q74 28 112 52 Z" fill="#1e293b" stroke={INK} strokeWidth="4" />
      <path d="M176 66 Q222 56 242 14 Q206 28 168 52 Z" fill="#0f172a" stroke={INK} strokeWidth="4" />
      <path d="M54 24 L98 54" stroke="#cbd5e1" strokeWidth="3" strokeOpacity="0.65" />

      {/* Stance Legs */}
      <path d="M102 224 L82 298 L122 298 L138 232 Z" fill="#1f2937" stroke={INK} strokeWidth="4" />
      <path d="M178 224 L198 298 L158 298 L142 232 Z" fill="#111827" stroke={INK} strokeWidth="4" />
      {/* Ivory Spec-Ops Boots */}
      <path d="M78 272 L124 272 L126 302 L72 302 Z" fill={`url(#armor-ivory-${uid})`} stroke={INK} strokeWidth="3.5" />
      <path d="M156 272 L202 272 L208 302 L154 302 Z" fill={`url(#armor-ivory-${uid})`} stroke={INK} strokeWidth="3.5" />
      <path d="M78 272 L124 272 L124 284 L78 284 Z" fill="#ef4444" stroke={INK} strokeWidth="2.5" />
      <path d="M156 272 L202 272 L202 284 L156 284 Z" fill="#dc2626" stroke={INK} strokeWidth="2.5" />

      {/* Spec-Ops Torso Armor (Ivory + Crimson + Slate) */}
      <path d="M88 128 L192 128 L178 230 L102 230 Z" fill={`url(#armor-ivory-${uid})`} stroke={INK} strokeWidth="4" />
      <path d="M102 184 L178 184 L174 230 L106 230 Z" fill="#1e293b" stroke={INK} strokeWidth="3.5" />
      {/* Tactical Crimson Chest Emblem */}
      <path d="M114 144 L166 144 L154 176 L126 176 Z" fill="#dc2626" stroke={INK} strokeWidth="3" />
      <polygon points="140,148 150,160 140,172 130,160" fill="#fbbf24" stroke={INK} strokeWidth="2" />
      {/* High Collar Shoulder Flanges */}
      <path d="M98 118 L116 128 L108 152 L88 140 Z" fill="#dc2626" stroke={INK} strokeWidth="3" />
      <path d="M182 118 L164 128 L172 152 L192 140 Z" fill="#b91c1c" stroke={INK} strokeWidth="3" />

      {/* Angular Ivory Shoulder Pauldrons */}
      <path d="M46 130 L106 118 L102 162 L44 156 Z" fill={`url(#armor-ivory-${uid})`} stroke={INK} strokeWidth="4" />
      <path d="M234 130 L174 118 L178 162 L236 156 Z" fill="#cbd5e1" stroke={INK} strokeWidth="4" />
      <rect x="48" y="138" width="52" height="8" fill="#ef4444" stroke={INK} strokeWidth="2" />
      <rect x="180" y="138" width="52" height="8" fill="#dc2626" stroke={INK} strokeWidth="2" />

      {/* Dramatic Spec-Ops Command Pose Arms */}
      {/* Left arm raised across brow/sky */}
      <path d="M56 156 L30 112 L54 94 L84 148 Z" fill="#b91c1c" stroke={INK} strokeWidth="4" />
      <path d="M26 96 L52 80 L64 102 L38 118 Z" fill="#f8fafc" stroke={INK} strokeWidth="3.5" />
      <circle cx="38" cy="82" r="14" fill="#f8fafc" stroke={INK} strokeWidth="3.5" />

      {/* Right arm cocked at hip */}
      <path d="M224 156 L248 202 L212 222 L190 176 Z" fill="#991b1b" stroke={INK} strokeWidth="4" />
      <circle cx="206" cy="218" r="15" fill="#e2e8f0" stroke={INK} strokeWidth="3.5" />

      {/* Thick Crimson Neck with Bio-Ridges */}
      <rect x="122" y="106" width="36" height="28" rx="4" fill="#991b1b" stroke={INK} strokeWidth="3.5" />
      <path d="M128 112 L152 112 M130 120 L150 120" stroke="#7f1d1d" strokeWidth="2.5" />

      {/* Head with Veined Brow & Tactical Crimson-Tan Skin */}
      <path d="M104 62 Q140 36 176 62 L172 108 Q140 128 108 108 Z" fill="#dc2626" stroke={INK} strokeWidth="4" />
      {/* Crown Armor Plate */}
      <path d="M116 48 Q140 40 164 48 L156 66 L124 66 Z" fill="#f8fafc" stroke={INK} strokeWidth="3" />
      {/* Sharp Brow & Eyes */}
      <path d="M110 74 L134 80 M170 74 L146 80" stroke={INK} strokeWidth="4.5" />
      <polygon points="114,80 132,84 128,90 116,87" fill="#fef08a" stroke={INK} strokeWidth="2" />
      <circle cx="124" cy="85" r="2.5" fill={INK} />
      <polygon points="166,80 148,84 152,90 164,87" fill="#fef08a" stroke={INK} strokeWidth="2" />
      <circle cx="156" cy="85" r="2.5" fill={INK} />
      {/* Confident Tactical Grin */}
      <path d="M122 104 Q140 114 158 102" fill="none" stroke={INK} strokeWidth="3" />
      <path d="M126 105 L154 103" stroke="#ffffff" strokeWidth="3" />

      {/* Elite Spec-Ops Orange-Gold Scouter */}
      <rect x="174" y="70" width="14" height="24" rx="3" fill="#0f172a" stroke={INK} strokeWidth="3" />
      <polygon points="140,73 176,73 176,94 146,94 140,86" fill="#fb923c" fillOpacity="0.68" stroke="#fef08a" strokeWidth="2.5" />
      <circle cx="158" cy="83" r="5" fill="none" stroke="#fff7ed" strokeWidth="1.8" />
      <path d="M158 76 L158 90 M151 83 L165 83" stroke="#fff7ed" strokeWidth="1.4" />
    </g>
  );
}

/* 4. Elite Prince Vex — Flame-swept hair, royal cobalt & gold vanguard suit */
function VexArt({ uid }: { uid: string }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* Crisp Cobalt-Gold Electric Rim */}
      <path d="M58 128 L76 112 L68 142" stroke="#38bdf8" strokeWidth="3" fill="none" opacity="0.8" />
      <path d="M222 122 L204 108 L214 138" stroke="#fbbf24" strokeWidth="3" fill="none" opacity="0.8" />

      {/* Athletic Stance Legs */}
      <path d="M104 218 L92 296 L128 296 L138 228 Z" fill="#0c4a6e" stroke={INK} strokeWidth="4" />
      <path d="M176 218 L188 296 L152 296 L142 228 Z" fill="#082f49" stroke={INK} strokeWidth="4" />
      {/* Royal Ivory-Gold Boots */}
      <path d="M88 270 L129 270 L132 302 L82 302 Z" fill={`url(#armor-ivory-${uid})`} stroke={INK} strokeWidth="3.5" />
      <path d="M151 270 L192 270 L198 302 L148 302 Z" fill="#cbd5e1" stroke={INK} strokeWidth="3.5" />
      <path d="M88 270 L129 270 L129 282 L88 282 Z" fill="#f59e0b" stroke={INK} strokeWidth="2.5" />
      <path d="M151 270 L192 270 L192 282 L151 282 Z" fill="#d97706" stroke={INK} strokeWidth="2.5" />

      {/* Waist Royal Belt & Capelet */}
      <path d="M98 214 L182 214 L188 240 L92 240 Z" fill="#b45309" stroke={INK} strokeWidth="3.5" />
      <rect x="128" y="216" width="24" height="18" rx="3" fill="#fef08a" stroke={INK} strokeWidth="2.5" />

      {/* Royal Vanguard Battle Suit Torso */}
      <path d="M92 134 L188 134 L178 218 L102 218 Z" fill="#0284c7" stroke={INK} strokeWidth="4" />
      {/* Ivory Cuirass with Gold Ribbed Trim */}
      <path d="M98 138 L182 138 L172 198 L108 198 Z" fill={`url(#armor-ivory-${uid})`} stroke={INK} strokeWidth="3.5" />
      <path d="M110 156 L170 156 M114 170 L166 170 M116 184 L164 184" stroke="#94a3b8" strokeWidth="2.5" />
      <path d="M112 138 L118 198 M168 138 L162 198" stroke="#f59e0b" strokeWidth="6" />
      {/* Royal Crest */}
      <polygon points="140,144 152,158 140,170 128,158" fill="#0284c7" stroke={INK} strokeWidth="2.5" />

      {/* Flared Royal Gold Pauldrons */}
      <path d="M56 128 L108 118 L104 158 L54 154 Z" fill={`url(#armor-gold-${uid})`} stroke={INK} strokeWidth="4" />
      <path d="M224 128 L172 118 L176 158 L226 154 Z" fill="#d97706" stroke={INK} strokeWidth="4" />

      {/* Battle-Ready Arms */}
      <path d="M62 154 L46 198 L76 210 L96 168 Z" fill="#0284c7" stroke={INK} strokeWidth="3.5" />
      <path d="M218 154 L234 198 L204 210 L184 168 Z" fill="#0369a1" stroke={INK} strokeWidth="3.5" />
      {/* White Royal Gloves */}
      <path d="M40 192 L78 206 L70 232 L34 216 Z" fill="#f8fafc" stroke={INK} strokeWidth="3.5" />
      <path d="M240 192 L202 206 L210 232 L246 216 Z" fill="#e2e8f0" stroke={INK} strokeWidth="3.5" />
      <circle cx="48" cy="222" r="14" fill="#f8fafc" stroke={INK} strokeWidth="3.5" />
      <circle cx="232" cy="222" r="14" fill="#e2e8f0" stroke={INK} strokeWidth="3.5" />

      {/* Tall Flame-Swept Royal Hair */}
      <path
        d="M96 92 L82 64 L102 68 L94 34 L120 48 L128 12 L144 40 L164 16 L166 48 L194 32 L182 68 L202 62 L184 94 Z"
        fill="#0f172a"
        stroke={INK}
        strokeWidth="4"
      />
      {/* Crisp blue-slate specular highlights */}
      <path d="M126 24 L132 52 L116 54 Z" fill="#334155" />
      <path d="M160 28 L158 54 L172 52 Z" fill="#334155" />

      {/* Neck & Fierce Face */}
      <rect x="124" y="116" width="32" height="22" rx="4" fill="#e0a97f" stroke={INK} strokeWidth="3.5" />
      <path d="M106 76 Q140 64 174 76 L170 116 Q140 134 110 116 Z" fill="#f2c4a2" stroke={INK} strokeWidth="4" />
      {/* Sharp Widow's Peak */}
      <path d="M104 76 L124 72 L140 90 L156 72 L176 76 L172 60 L108 60 Z" fill="#0f172a" stroke={INK} strokeWidth="3" />
      {/* Proud Intense Eyes */}
      <path d="M114 91 L135 97 M166 91 L145 97" stroke={INK} strokeWidth="4" />
      <polygon points="116,97 132,100 128,105 117,103" fill="#ffffff" stroke={INK} strokeWidth="2" />
      <circle cx="125" cy="101" r="2.6" fill={INK} />
      <polygon points="164,97 148,100 152,105 163,103" fill="#ffffff" stroke={INK} strokeWidth="2" />
      <circle cx="155" cy="101" r="2.6" fill={INK} />
      {/* Confident Side Smirk */}
      <path d="M128 117 Q144 120 154 113" fill="none" stroke={INK} strokeWidth="3" />

      {/* Crimson Tactical Scouter */}
      <rect x="172" y="88" width="12" height="20" rx="3" fill="#f8fafc" stroke={INK} strokeWidth="2.5" />
      <rect x="142" y="90" width="31" height="17" rx="3" fill="#ef4444" fillOpacity="0.62" stroke="#fca5a5" strokeWidth="2" />
    </g>
  );
}

/* 5. Lord Zeroth — First Form — Hover throne pod, curved black horns, weighted crimson cape, solar orb */
function ZerothArt({
  uid,
  actionState,
}: {
  uid: string;
  actionState: BossAvatarSVGProps['actionState'];
}) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* Billowing Royal Crimson Weighted Cape */}
      <path
        d="M92 140 L48 258 L98 282 L140 264 L182 282 L232 258 L188 140 Z"
        fill="#991b1b"
        stroke={INK}
        strokeWidth="4.5"
      />
      <path d="M98 152 L66 248 L106 266 L116 154 Z" fill="#dc2626" opacity="0.65" />

      {/* Whipping Armored Tyrant Tail */}
      <path
        d="M174 236 C214 236 248 214 240 176 C234 150 250 132 260 122"
        fill="none"
        stroke="#cbd5e1"
        strokeWidth="12"
      />
      <path
        d="M174 236 C214 236 248 214 240 176 C234 150 250 132 260 122"
        fill="none"
        stroke={INK}
        strokeWidth="2.5"
        strokeDasharray="10 14"
      />

      {/* Sleek Dark-Brass Spherical Hover Pod */}
      <path d="M58 212 C58 292 222 292 222 212 L206 202 C206 244 74 244 74 202 Z" fill={`url(#armor-slate-${uid})`} stroke={INK} strokeWidth="4.5" />
      <ellipse cx="140" cy="212" rx="82" ry="18" fill="#1e293b" stroke={INK} strokeWidth="4" />
      <ellipse cx="140" cy="210" rx="68" ry="11" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
      {/* Brass Pod Rim Lights */}
      <circle cx="90" cy="236" r="5" fill="#fbbf24" stroke={INK} strokeWidth="2" />
      <circle cx="140" cy="248" r="7" fill="#ef4444" stroke={INK} strokeWidth="2.5" />
      <circle cx="190" cy="236" r="5" fill="#fbbf24" stroke={INK} strokeWidth="2" />
      {/* Pod Hover Thruster Glow */}
      <ellipse cx="140" cy="284" rx="52" ry="9" fill="#f59e0b" fillOpacity="0.45" />
      <ellipse cx="140" cy="282" rx="28" ry="4" fill="#fef08a" fillOpacity="0.7" />

      {/* Tyrant Upper Body & Gold-Crimson Armor */}
      <path d="M98 134 L182 134 L172 214 L108 214 Z" fill="#1e293b" stroke={INK} strokeWidth="4" />
      <path d="M104 140 L176 140 L168 192 L112 192 Z" fill={`url(#armor-ivory-${uid})`} stroke={INK} strokeWidth="3.5" />
      {/* Crimson Chest Bio-Gem */}
      <ellipse cx="140" cy="162" rx="18" ry="14" fill="#dc2626" stroke="#f59e0b" strokeWidth="3.5" />
      <ellipse cx="134" cy="156" rx="6" ry="4" fill="#fca5a5" fillOpacity="0.8" />

      {/* Flared Sovereign Collar & Gold Pauldrons */}
      <path d="M92 126 L112 104 L126 132 Z" fill="#f59e0b" stroke={INK} strokeWidth="3.5" />
      <path d="M188 126 L168 104 L154 132 Z" fill="#d97706" stroke={INK} strokeWidth="3.5" />
      <path d="M62 136 L112 124 L108 166 L58 158 Z" fill={`url(#armor-gold-${uid})`} stroke={INK} strokeWidth="4" />
      <path d="M218 136 L168 124 L172 166 L222 158 Z" fill="#b45309" stroke={INK} strokeWidth="4" />

      {/* Slender Clawed Arms (Left raised with Solar Orb) */}
      <path d="M68 158 L42 134 L62 118 L92 150 Z" fill="#cbd5e1" stroke={INK} strokeWidth="3.5" />
      <path d="M40 120 L54 106 L64 120 L48 132 Z" fill="#e2e8f0" stroke={INK} strokeWidth="3" />
      {/* Right arm draped over pod rim */}
      <path d="M212 158 L226 196 L194 214 L184 176 Z" fill="#94a3b8" stroke={INK} strokeWidth="3.5" />
      <circle cx="198" cy="212" r="11" fill="#cbd5e1" stroke={INK} strokeWidth="3" />

      {/* Sweeping Obsidian Horns */}
      <path d="M108 74 L56 44 L44 64 L96 86 Z" fill="#0f172a" stroke={INK} strokeWidth="4" />
      <path d="M172 74 L224 44 L236 64 L184 86 Z" fill="#0f172a" stroke={INK} strokeWidth="4" />
      <path d="M64 52 L100 72" stroke="#475569" strokeWidth="2.5" />

      {/* Smooth Horned Sovereign Head */}
      <path d="M104 68 Q140 34 176 68 L170 116 Q140 134 110 116 Z" fill="#f1f5f9" stroke={INK} strokeWidth="4" />
      {/* Metallic Cranial Dome Panel */}
      <ellipse cx="140" cy="54" rx="22" ry="11" fill="#dc2626" stroke={INK} strokeWidth="3" />
      <ellipse cx="134" cy="50" rx="8" ry="3.5" fill="#fecaca" fillOpacity="0.8" />
      {/* CheekBio Markings */}
      <path d="M114 94 L118 112 M166 94 L162 112" stroke="#64748b" strokeWidth="2.5" />
      {/* Menacing Vermilion Eyes */}
      <path d="M112 86 L134 94 M168 86 L146 94" stroke={INK} strokeWidth="4" />
      <polygon points="116,92 132,96 128,101 116,99" fill="#ef4444" stroke={INK} strokeWidth="2" />
      <circle cx="124" cy="96" r="2.2" fill="#fef08a" />
      <polygon points="164,92 148,96 152,101 164,99" fill="#ef4444" stroke={INK} strokeWidth="2" />
      <circle cx="156" cy="96" r="2.2" fill="#fef08a" />
      {/* Calm Cold Smirk */}
      <path d="M128 114 Q142 118 154 111" fill="none" stroke={INK} strokeWidth="2.8" />

      {/* Floating Supernova Ember Sphere above raised finger */}
      <g>
        <circle
          cx="46"
          cy={actionState === 'ultimate' ? 68 : 86}
          r={actionState === 'ultimate' ? 42 : 16}
          fill="#ef4444"
          fillOpacity={actionState === 'ultimate' ? 0.35 : 0.25}
        />
        <circle
          cx="46"
          cy={actionState === 'ultimate' ? 68 : 86}
          r={actionState === 'ultimate' ? 28 : 10}
          fill={`url(#orb-${uid})`}
          stroke="#fef08a"
          strokeWidth={actionState === 'ultimate' ? 3 : 2}
        />
        {actionState === 'ultimate' && (
          <path
            d="M12 42 L26 56 M82 40 L68 54 M12 94 L28 80 M82 96 L68 82 M46 20 L46 34"
            stroke="#fde047"
            strokeWidth="3.5"
          />
        )}
      </g>
    </g>
  );
}

export default BossAvatarSVG;
