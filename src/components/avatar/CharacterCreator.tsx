import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  Lock,
  Shield,
  Sparkles,
  User,
  Zap,
} from 'lucide-react';
import {
  BodyFrame,
  CosmeticItem,
  FighterAppearance,
  FighterProfile,
  LineageId,
} from '../../types/game';
import {
  LINEAGES,
  LINEAGE_LIST,
  STARTER_APPEARANCE,
  computePowerLevel,
  getAttributeLevels,
  getPhysiqueTier,
  getUnlockedTransformations,
} from '../../utils/progressionMath';
import {
  AURA_UNLOCK_PRICE_ZENI,
  BOSS_SOURCE_LABELS,
  COSMETICS_BY_SLOT,
  EYE_STYLES,
  HAIR_COLOR_SWATCHES,
  LINEAGE_SWITCH_FEE_ZENI,
  RESTYLE_SESSION_FEE_ZENI,
  SCAR_STYLES,
  SCAR_UNLOCK_PRICE_ZENI,
  SCOUTER_COLORS,
  getHairStylesForLineage,
} from '../../data/cosmeticsCatalog';
import { calculateRestyleCost } from '../../utils/restylePricing';
import { FighterAvatarSVG } from './FighterAvatarSVG';

export interface CharacterCreatorProps {
  mode: 'create' | 'edit';
  initialName?: string;
  initialLineage?: LineageId;
  initialAppearance?: FighterAppearance;
  initialWeeklyTarget?: number;
  fighter?: FighterProfile;
  onSubmit: (data: {
    name: string;
    lineage: LineageId;
    appearance: FighterAppearance;
    weeklyTarget: number;
  }) => Promise<void> | void;
  onSwitchLineage?: (nextLineage: LineageId) => Promise<void> | void;
  isSaving?: boolean;
  submitLabel?: string;
  onCancel?: () => void;
}

type CreatorTab = 'identity' | 'body' | 'hair' | 'gear';

const EVOLUTION_LEVELS = [1, 10, 25, 40, 50, 75, 100, 175] as const;

const WEEKLY_TARGETS = [2, 3, 4, 5, 6] as const;

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  mode,
  initialName = '',
  initialLineage = 'primal',
  initialAppearance,
  initialWeeklyTarget = 4,
  fighter,
  onSubmit,
  onSwitchLineage,
  isSaving = false,
  submitLabel,
  onCancel,
}) => {
  const [name, setName] = useState<string>(initialName || fighter?.name || '');
  const [lineage, setLineage] = useState<LineageId>(
    initialLineage || fighter?.lineage || 'primal'
  );
  const [appearance, setAppearance] = useState<FighterAppearance>(() => ({
    ...(initialAppearance || fighter?.appearance || STARTER_APPEARANCE[initialLineage || 'primal']),
  }));
  const [weeklyTarget, setWeeklyTarget] = useState<number>(
    Math.max(2, Math.min(6, initialWeeklyTarget || fighter?.weeklyTarget || 4))
  );

  const [activeTab, setActiveTab] = useState<CreatorTab>('identity');
  const [showSimTools, setShowSimTools] = useState<boolean>(mode === 'create');
  const [pendingSwitchLineage, setPendingSwitchLineage] = useState<LineageId | null>(null);
  const [evoIndex, setEvoIndex] = useState<number>(() => {
    if (mode === 'edit' && fighter) {
      const idx = EVOLUTION_LEVELS.findIndex((lv) => lv >= fighter.level);
      return idx >= 0 ? idx : EVOLUTION_LEVELS.length - 1;
    }
    return 0;
  });
  const [previewFormIndex, setPreviewFormIndex] = useState<number>(
    mode === 'edit' && fighter ? fighter.activeFormIndex : 0
  );
  const [previewRust, setPreviewRust] = useState<boolean>(false);
  const [previewCharging, setPreviewCharging] = useState<boolean>(false);
  const [nameError, setNameError] = useState<string>('');

  const restyleCost = useMemo(() => {
    if (mode !== 'edit' || !fighter) {
      return {
        totalZeni: 0,
        scarUnlockZeni: 0,
        auraUnlockZeni: 0,
        sessionFeeZeni: 0,
        newScarsToUnlock: [] as string[],
        newAurasToUnlock: [] as string[],
        hasGeneralChanges: false,
      };
    }
    return calculateRestyleCost({
      fighter,
      nextAppearance: appearance,
      nextName: name,
    });
  }, [mode, fighter, appearance, name]);

  const previewLevel =
    mode === 'edit' && !showSimTools && fighter
      ? fighter.level
      : EVOLUTION_LEVELS[evoIndex];
  const physiqueTier = getPhysiqueTier(previewLevel);
  const unlockedForms = useMemo(
    () => getUnlockedTransformations(lineage, previewLevel),
    [lineage, previewLevel]
  );

  const safeFormIndex = previewRust
    ? 0
    : Math.min(previewFormIndex, Math.max(0, unlockedForms.length - 1));
  const activeForm = unlockedForms[safeFormIndex] || unlockedForms[0];

  const estimatedPowerLevel = useMemo(() => {
    if (mode === 'edit' && !showSimTools && fighter && !previewRust) {
      return computePowerLevel(fighter.level, getAttributeLevels(fighter.attributes), activeForm.powerMult);
    }
    const simulatedAttrs = {
      str: Math.round(1 + (previewLevel - 1) * 0.9),
      spd: Math.round(1 + (previewLevel - 1) * 0.9),
      end: Math.round(1 + (previewLevel - 1) * 0.9),
      ki: Math.round(1 + (previewLevel - 1) * 0.9),
    };
    const mult = previewRust ? 0.85 : activeForm.powerMult;
    return computePowerLevel(previewLevel, simulatedAttrs, mult);
  }, [mode, showSimTools, fighter, previewLevel, activeForm.powerMult, previewRust]);

  const isCosmeticUnlocked = (item: CosmeticItem): boolean => {
    if (item.source === 'starter' && (!item.lineageId || item.lineageId === lineage)) return true;
    if (mode === 'edit' && fighter) {
      if (item.slot === 'aura') return fighter.unlockedAuras.includes(item.id);
      return fighter.unlockedCosmetics.includes(item.id);
    }
    return false;
  };

  const getLockLabel = (item: CosmeticItem): string => {
    if (item.slot === 'aura') return `Unlock: ${AURA_UNLOCK_PRICE_ZENI} Zeni`;
    if (item.source === 'boss') {
      const bossName = item.bossSourceId
        ? BOSS_SOURCE_LABELS[item.bossSourceId] || 'Saga Boss'
        : 'Saga Boss';
      return `Drop: ${bossName}`;
    }
    return `${item.priceZeni} Zeni`;
  };

  const handleSelectLineage = (next: LineageId) => {
    if (mode === 'edit') return;
    setLineage(next);
    const preset = STARTER_APPEARANCE[next];
    setAppearance((prev) => ({
      ...preset,
      bodyFrame: prev.bodyFrame,
      eyeStyle: prev.eyeStyle,
      scarStyle: 'none',
    }));
    setPreviewFormIndex(0);
  };

  const updateAppearance = <K extends keyof FighterAppearance>(
    key: K,
    value: FighterAppearance[K]
  ) => {
    setAppearance((prev) => ({ ...prev, [key]: value }));
  };

  const handleEvoChange = (nextIdx: number) => {
    setEvoIndex(nextIdx);
    const nextForms = getUnlockedTransformations(lineage, EVOLUTION_LEVELS[nextIdx]);
    if (nextIdx >= 4 && nextForms.length > 1) {
      setPreviewFormIndex(nextForms.length - 1);
    } else {
      setPreviewFormIndex(0);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setNameError('Enter a fighter name to continue.');
      setActiveTab('identity');
      return;
    }
    setNameError('');
    await onSubmit({
      name: cleaned.slice(0, 40),
      lineage,
      appearance,
      weeklyTarget,
    });
  };

  const lineageDef = LINEAGES[lineage];

  const renderCosmeticCard = (
    item: CosmeticItem,
    selected: boolean,
    onSelect: () => void
  ) => {
    const unlocked = isCosmeticUnlocked(item);
    return (
      <button
        key={item.id}
        type="button"
        disabled={!unlocked}
        onClick={onSelect}
        style={{
          minHeight: 44,
          textAlign: 'left',
          padding: '9px 11px',
          borderRadius: 8,
          border: `2px solid ${
            selected ? '#fbbf24' : unlocked ? '#2c3a4f' : '#1b2432'
          }`,
          background: selected
            ? 'rgba(245, 158, 11, 0.14)'
            : unlocked
            ? '#0e141d'
            : '#0b0f16',
          opacity: unlocked ? 1 : 0.62,
          cursor: unlocked ? 'pointer' : 'not-allowed',
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
          position: 'relative',
          boxShadow: selected ? '0 3px 0 #040609' : 'none',
        }}
      >
        <div className="hg-between" style={{ width: '100%' }}>
          <div className="hg-row" style={{ gap: 6 }}>
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: 4,
                background: item.secondaryColor
                  ? `linear-gradient(135deg, ${item.accentColor} 50%, ${item.secondaryColor} 50%)`
                  : item.accentColor,
                border: '1.5px solid #040609',
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '0.82rem',
                color: selected ? '#fef08a' : '#f3f6fb',
              }}
            >
              {item.name}
            </span>
          </div>
          {selected ? (
            <Check size={14} color="#fbbf24" />
          ) : !unlocked ? (
            <Lock size={13} color="#728299" />
          ) : null}
        </div>
        {!unlocked && (
          <span
            className={
              item.source === 'boss'
                ? 'hg-badge hg-badge-red'
                : 'hg-badge hg-badge-amber'
            }
            style={{ alignSelf: 'flex-start', fontSize: '0.62rem' }}
          >
            {getLockLabel(item)}
          </span>
        )}
      </button>
    );
  };

  return (
    <form onSubmit={handleFormSubmit} className="hg-col" style={{ gap: 14 }}>
      <div className="deck-grid">
        {/* =========================
            LIVE PREVIEW STAGE (Desktop-only sticky via .fighter-stage-sticky)
           ========================= */}
        <div
          className={`fighter-stage fighter-stage-sticky ${
            previewRust ? 'rusty' : ''
          }`}
        >
          <div className={`power-readout-box ${previewRust ? 'rusty' : ''}`}>
            <div>
              <div className="hg-section-kicker">
                {previewRust
                  ? 'RUST PREVIEW'
                  : mode === 'edit' && !showSimTools
                  ? 'POWER LEVEL'
                  : 'EST. POWER LEVEL'}
              </div>
              <div className="hg-text-xs hg-secondary" style={{ marginTop: 1 }}>
                {name.trim() || 'Unnamed Fighter'} · {lineageDef.shortName}
              </div>
            </div>
            <div className="power-readout-value">
              {estimatedPowerLevel.toLocaleString()}
            </div>
          </div>

          <div className="hg-row-wrap" style={{ justifyContent: 'center', marginBottom: 2 }}>
            <span className="hg-badge hg-badge-cyan">
              LV {previewLevel === 175 && showSimTools ? '175+' : previewLevel}
            </span>
            <span className="hg-badge hg-badge-amber">
              T{physiqueTier.tier} · {physiqueTier.label}
            </span>
            <span
              className={`hg-badge ${
                previewRust
                  ? 'hg-badge-red'
                  : activeForm.index > 0
                  ? 'hg-badge-emerald'
                  : 'hg-badge-muted'
              }`}
            >
              {previewRust ? 'RUST' : activeForm.shortTag}
            </span>
          </div>

          <div className="hg-avatar-stage-svg">
            <FighterAvatarSVG
              lineage={lineage}
              appearance={appearance}
              level={previewLevel}
              activeFormIndex={safeFormIndex}
              isRusty={previewRust}
              charging={previewCharging && !previewRust}
              size={272}
            />
          </div>
          <div className="fighter-stage-ground" />

          {/* Evolution Preview Controls (Collapsible in edit mode so wardrobe stays compact) */}
          {mode === 'edit' && (
            <button
              type="button"
              className="hg-btn hg-btn-ghost hg-btn-sm"
              style={{ width: '100%', marginTop: 10 }}
              onClick={() => {
                setShowSimTools((v) => {
                  const next = !v;
                  if (!next && fighter) {
                    setPreviewRust(false);
                    setPreviewCharging(false);
                    setPreviewFormIndex(fighter.activeFormIndex);
                  }
                  return next;
                });
              }}
            >
              <Zap size={13} />
              {showSimTools ? 'Hide Evolution Simulator' : 'Evolution & Aura Simulator'}
              {showSimTools ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}

          {showSimTools && (
            <div
              style={{
                width: '100%',
                marginTop: 10,
                padding: '11px',
                background: 'rgba(10, 14, 20, 0.78)',
                border: '2px solid #040609',
                borderRadius: 8,
              }}
            >
              <div className="hg-between" style={{ marginBottom: 6 }}>
                <span
                  className="hg-section-kicker"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  <Zap size={13} /> Evolution Preview
                </span>
                <span
                  className="font-mono hg-text-xs"
                  style={{ color: '#fbbf24', fontWeight: 700 }}
                >
                  Lv {previewLevel === 175 ? '175+' : previewLevel} ·{' '}
                  {previewRust ? 'Rust' : activeForm.shortTag}
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={EVOLUTION_LEVELS.length - 1}
                step={1}
                value={evoIndex}
                onChange={(e) => handleEvoChange(Number(e.target.value))}
                aria-label="Evolution preview level"
                style={{ width: '100%', accentColor: '#f59e0b', cursor: 'pointer' }}
              />

              <div
                className="hg-between font-mono hg-text-xs hg-muted"
                style={{ marginTop: 2 }}
              >
                <span>Lv 1</span>
                <span>Lv 50 (Ascension)</span>
                <span>Lv 175+</span>
              </div>

              {unlockedForms.length > 1 && !previewRust && (
                <div className="hg-pill-strip" style={{ marginTop: 8 }}>
                  {unlockedForms.map((f) => (
                    <button
                      key={f.index}
                      type="button"
                      onClick={() => setPreviewFormIndex(f.index)}
                      className={`hg-btn hg-btn-sm ${
                        safeFormIndex === f.index ? 'hg-btn-primary' : 'hg-btn-ghost'
                      }`}
                      style={{ fontSize: '0.68rem', minHeight: 32, padding: '4px 9px' }}
                    >
                      {f.shortTag}
                    </button>
                  ))}
                </div>
              )}

              <div className="hg-grid-2" style={{ marginTop: 8, gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setPreviewRust((v) => !v)}
                  className={`hg-btn hg-btn-sm ${
                    previewRust ? 'hg-btn-danger' : 'hg-btn-ghost'
                  }`}
                  style={{ width: '100%' }}
                >
                  <AlertTriangle size={14} />
                  {previewRust ? 'Rust On' : 'Preview Rust'}
                </button>
                <button
                  type="button"
                  disabled={previewRust}
                  onClick={() => setPreviewCharging((v) => !v)}
                  className={`hg-btn hg-btn-sm ${
                    previewCharging && !previewRust ? 'hg-btn-cyan' : 'hg-btn-ghost'
                  }`}
                  style={{ width: '100%' }}
                >
                  <Flame size={14} />
                  {previewCharging ? 'Aura On' : 'Flare Aura'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* =========================
            CUSTOMIZER PANEL
           ========================= */}
        <div className="hg-panel hg-col" style={{ gap: 14 }}>
          <div className="hg-panel-header" style={{ marginBottom: 0 }}>
            <div>
              <div className="hg-section-kicker">
                {mode === 'create' ? 'Fighter Registry' : 'Capsule Wardrobe'}
              </div>
              <h2 className="hg-panel-title" style={{ marginTop: 2 }}>
                <User size={18} color="#fbbf24" />
                {mode === 'create' ? 'Customize Fighter' : 'Restyle Fighter'}
              </h2>
            </div>
          </div>

          {/* Section Tabs */}
          <div className="hg-pill-strip">
            {(
              [
                { id: 'identity', label: mode === 'edit' ? 'Profile' : 'Lineage' },
                { id: 'body', label: 'Body & Face' },
                { id: 'hair', label: 'Hair & Aura' },
                { id: 'gear', label: 'Gear' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`hg-btn hg-btn-sm ${
                  activeTab === t.id ? 'hg-btn-primary' : 'hg-btn-ghost'
                }`}
                style={{ flex: 1 }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: IDENTITY & LINEAGE */}
          {activeTab === 'identity' && (
            <div className="hg-col" style={{ gap: 14 }}>
              <div>
                <label
                  htmlFor="hg-fighter-name"
                  className="hg-section-kicker"
                  style={{ display: 'block', marginBottom: 6 }}
                >
                  Fighter Name
                </label>
                <input
                  id="hg-fighter-name"
                  type="text"
                  maxLength={40}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  placeholder="e.g. Kael, Vex, Sonya"
                  className="hg-input"
                />
                {nameError && (
                  <div className="hg-text-xs" style={{ color: '#fca5a5', marginTop: 4 }}>
                    {nameError}
                  </div>
                )}
              </div>

              <div>
                <div className="hg-between" style={{ marginBottom: 6 }}>
                  <span className="hg-section-kicker">Weekly Target</span>
                  <span
                    className="font-mono hg-text-xs"
                    style={{ color: '#fbbf24', fontWeight: 700 }}
                  >
                    {weeklyTarget} sessions / week
                  </span>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, 1fr)',
                    gap: 6,
                  }}
                >
                  {WEEKLY_TARGETS.map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setWeeklyTarget(days)}
                      className={`hg-btn hg-btn-sm ${
                        weeklyTarget === days ? 'hg-btn-primary' : 'hg-btn-ghost'
                      }`}
                    >
                      {days}×
                    </button>
                  ))}
                </div>
                <p className="hg-text-xs hg-muted" style={{ margin: '6px 0 0' }}>
                  Hit your weekly target to build your streak multiplier and avoid Rust decay.
                </p>
              </div>

              {/* Edit mode: 3,000 Zeni Lineage Switch with confirmation */}
              {mode === 'edit' && fighter ? (
                <div className="hg-col" style={{ gap: 8 }}>
                  <span className="hg-section-kicker">
                    Martial Lineage
                  </span>
                  <div
                    style={{
                      padding: '12px',
                      borderRadius: 8,
                      border: '2px solid var(--border-steel)',
                      background: 'var(--bg-input)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div className="hg-between" style={{ flexWrap: 'wrap', gap: 6 }}>
                      <div className="hg-row" style={{ gap: 8 }}>
                        <span
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: '50%',
                            background: lineageDef.defaultAura,
                            border: '1.5px solid #040609',
                          }}
                        />
                        <span className="font-display" style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                          {lineageDef.name}
                        </span>
                        <span className="hg-badge hg-badge-cyan">
                          +25% {lineageDef.buffAttr.toUpperCase()} / -15% {lineageDef.nerfAttr.toUpperCase()} XP
                        </span>
                        <span className="hg-badge hg-badge-amber">
                          +15% / -10% Stats
                        </span>
                      </div>
                    </div>
                    <div className="hg-text-xs" style={{ color: '#34d399', fontWeight: 600 }}>
                      <Shield size={11} style={{ verticalAlign: -1, marginRight: 4 }} />
                      {lineageDef.perkName}:{' '}
                      <span className="hg-secondary" style={{ fontWeight: 400 }}>
                        {lineageDef.perkDescription}
                      </span>
                    </div>
                  </div>

                  {onSwitchLineage && (
                    <div
                      style={{
                        padding: '11px 12px',
                        borderRadius: 8,
                        border: '2px solid var(--border-steel)',
                        background: '#0d131d',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div className="hg-between" style={{ flexWrap: 'wrap', gap: 6 }}>
                        <span className="font-display" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                          Switch Lineage ({LINEAGE_SWITCH_FEE_ZENI.toLocaleString()} Zeni)
                        </span>
                        <span className="hg-badge hg-badge-amber">
                          Balance: {fighter.zeni.toLocaleString()} Zeni
                        </span>
                      </div>
                      <div className="hg-grid-2" style={{ gap: 6 }}>
                        {LINEAGE_LIST.filter((def) => def.id !== fighter.lineage).map((def) => (
                          <button
                            key={def.id}
                            type="button"
                            className={`hg-btn hg-btn-sm ${
                              pendingSwitchLineage === def.id ? 'hg-btn-primary' : 'hg-btn-ghost'
                            }`}
                            onClick={() => setPendingSwitchLineage(def.id)}
                          >
                            {def.shortName} ({def.homageLabel})
                          </button>
                        ))}
                      </div>
                      {pendingSwitchLineage && (
                        <div
                          style={{
                            padding: '10px',
                            borderRadius: 6,
                            border: '1px solid var(--accent-amber)',
                            background: 'rgba(245, 158, 11, 0.1)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                          }}
                        >
                          <div className="hg-text-xs" style={{ color: '#fde68a' }}>
                            Switch to <strong>{LINEAGES[pendingSwitchLineage].name}</strong> for{' '}
                            <strong>{LINEAGE_SWITCH_FEE_ZENI.toLocaleString()} Zeni</strong>?
                            <br />
                            <span className="hg-secondary">
                              Swaps your starter technique & resets default visuals/starter outfit. Preserves levels, peaks, owned armor, active equipment, scars, auras, and boss clears.
                            </span>
                          </div>
                          <div className="hg-row" style={{ gap: 8 }}>
                            <button
                              type="button"
                              className="hg-btn hg-btn-sm hg-btn-primary"
                              disabled={isSaving || fighter.zeni < LINEAGE_SWITCH_FEE_ZENI}
                              onClick={async () => {
                                await onSwitchLineage(pendingSwitchLineage);
                                setPendingSwitchLineage(null);
                              }}
                            >
                              {fighter.zeni >= LINEAGE_SWITCH_FEE_ZENI
                                ? `Confirm Switch (${LINEAGE_SWITCH_FEE_ZENI.toLocaleString()} Zeni)`
                                : `Need ${(LINEAGE_SWITCH_FEE_ZENI - fighter.zeni).toLocaleString()} More Zeni`}
                            </button>
                            <button
                              type="button"
                              className="hg-btn hg-btn-sm hg-btn-ghost"
                              onClick={() => setPendingSwitchLineage(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <span
                    className="hg-section-kicker"
                    style={{ display: 'block', marginBottom: 8 }}
                  >
                    Select Lineage (4 Lineages)
                  </span>
                  <div className="hg-col" style={{ gap: 8 }}>
                    {LINEAGE_LIST.map((def) => {
                      const selected = lineage === def.id;
                      return (
                        <button
                          key={def.id}
                          type="button"
                          onClick={() => handleSelectLineage(def.id)}
                          style={{
                            textAlign: 'left',
                            padding: '11px 12px',
                            borderRadius: 8,
                            border: `2px solid ${selected ? '#fbbf24' : '#2c3a4f'}`,
                            background: selected ? 'rgba(245, 158, 11, 0.12)' : '#0e141d',
                            boxShadow: selected ? '0 3px 0 #040609' : 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 5,
                          }}
                        >
                          <div className="hg-between" style={{ width: '100%', flexWrap: 'wrap', gap: 6 }}>
                            <div className="hg-row-wrap" style={{ gap: 6 }}>
                              <span
                                style={{
                                  width: 12,
                                  height: 12,
                                  borderRadius: '50%',
                                  background: def.defaultAura,
                                  border: '1.5px solid #040609',
                                }}
                              />
                              <span
                                className="font-display"
                                style={{
                                  fontWeight: 700,
                                  fontSize: '0.95rem',
                                  color: selected ? '#fef08a' : '#f3f6fb',
                                }}
                              >
                                {def.name}
                              </span>
                              <span className="hg-badge hg-badge-cyan">
                                +25% {def.buffAttr.toUpperCase()} / -15% {def.nerfAttr.toUpperCase()} XP
                              </span>
                              <span className="hg-badge hg-badge-amber">
                                +15% / -10% Stats
                              </span>
                            </div>
                            {selected && (
                              <span className="hg-badge hg-badge-amber">Active</span>
                            )}
                          </div>
                          <div className="hg-text-xs hg-muted">{def.silhouetteNote}</div>
                          <div
                            className="hg-text-xs"
                            style={{ color: '#34d399', fontWeight: 600 }}
                          >
                            <Shield
                              size={11}
                              style={{ verticalAlign: -1, marginRight: 4 }}
                            />
                            {def.perkName}:{' '}
                            <span className="hg-secondary" style={{ fontWeight: 400 }}>
                              {def.perkDescription}
                            </span>
                          </div>
                          <div className="hg-row-wrap" style={{ gap: 4, marginTop: 2 }}>
                            {def.namedForms.map((nf) => (
                              <span
                                key={nf.level}
                                style={{
                                  fontSize: '0.62rem',
                                  fontFamily: 'var(--font-mono)',
                                  padding: '2px 5px',
                                  borderRadius: 4,
                                  background: '#141b26',
                                  border: `1px solid ${nf.auraColor}66`,
                                  color: '#e2e8f0',
                                }}
                              >
                                Lv{nf.level} {nf.shortTag}
                              </span>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: BODY & FACE */}
          {activeTab === 'body' && (
            <div className="hg-col" style={{ gap: 15 }}>
              {mode === 'edit' && (
                <div className="hg-text-xs font-mono" style={{ padding: '7px 10px', borderRadius: 6, background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.35)', color: '#bae6fd' }}>
                  Restyle Fee: changing Body Frame, Skin, Eyes, Hair Color, Tail, or Scouter costs a flat {RESTYLE_SESSION_FEE_ZENI} Zeni per checkout.
                </div>
              )}
              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  Body Frame
                </span>
                <div className="hg-grid-2" style={{ gap: 8 }}>
                  {(
                    [
                      { id: 'masc', label: 'Masculine Frame', desc: 'Broad heavy taper' },
                      { id: 'fem', label: 'Feminine Frame', desc: 'Athletic hourglass taper' },
                    ] as { id: BodyFrame; label: string; desc: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateAppearance('bodyFrame', opt.id)}
                      className={`hg-btn ${
                        appearance.bodyFrame === opt.id ? 'hg-btn-primary' : 'hg-btn-ghost'
                      }`}
                      style={{ flexDirection: 'column', gap: 2, padding: '10px' }}
                    >
                      <span>{opt.label}</span>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontFamily: 'var(--font-body)',
                          fontWeight: 500,
                          textTransform: 'none',
                          opacity: 0.82,
                        }}
                      >
                        {opt.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  Skin / Chassis Tone
                </span>
                <div className="hg-row-wrap" style={{ gap: 8 }}>
                  {lineageDef.skinOptions.map((sw) => {
                    const active = appearance.skinColor.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => updateAppearance('skinColor', sw.hex)}
                        aria-label={`Select skin tone ${sw.name}`}
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 8,
                          background: sw.hex,
                          border: active ? '3px solid #fbbf24' : '2px solid #040609',
                          boxShadow: active ? '0 0 0 2px #040609' : '0 2px 0 #040609',
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  Eye Style
                </span>
                <div className="hg-grid-2" style={{ gap: 6 }}>
                  {EYE_STYLES.map((opt) => {
                    const active = appearance.eyeStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateAppearance('eyeStyle', opt.id)}
                        className={`hg-btn hg-btn-sm ${
                          active ? 'hg-btn-cyan' : 'hg-btn-ghost'
                        }`}
                        style={{ justifyContent: 'space-between' }}
                      >
                        <span>{opt.label}</span>
                        {active && <Check size={13} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  Eye Color
                </span>
                <div className="hg-row-wrap" style={{ gap: 8 }}>
                  {lineageDef.eyeOptions.map((sw) => {
                    const active = appearance.eyeColor.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => updateAppearance('eyeColor', sw.hex)}
                        title={sw.name}
                        aria-label={`Eye color ${sw.name}`}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          background: sw.hex,
                          border: active ? '3px solid #fbbf24' : '2px solid #425573',
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  Scars & Markings ({mode === 'edit' ? `${SCAR_UNLOCK_PRICE_ZENI} Zeni to unlock` : 'Unlocked in Restyle'})
                </span>
                <div className="hg-grid-2" style={{ gap: 6 }}>
                  {SCAR_STYLES.map((opt) => {
                    const active = appearance.scarStyle === opt.id;
                    const owned =
                      opt.id === 'none' ||
                      (mode === 'edit' && Boolean(fighter?.unlockedScars.includes(opt.id)));
                    const disabled = mode === 'create' && opt.id !== 'none';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => updateAppearance('scarStyle', opt.id)}
                        className={`hg-btn hg-btn-sm ${
                          active ? 'hg-btn-cyan' : 'hg-btn-ghost'
                        }`}
                        style={{ justifyContent: 'space-between', opacity: disabled ? 0.5 : 1 }}
                      >
                        <span>{opt.label}</span>
                        {active ? (
                          <Check size={13} />
                        ) : owned ? null : (
                          <span className="font-mono" style={{ fontSize: '0.62rem', color: 'var(--accent-gold)' }}>
                            {SCAR_UNLOCK_PRICE_ZENI}z
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                style={{
                  padding: '11px 12px',
                  borderRadius: 8,
                  background: '#0e141d',
                  border: '2px solid #2c3a4f',
                }}
              >
                <div className="hg-between">
                  <div>
                    <div className="font-display" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                      {lineage === 'frost' ? 'Armored Bio-Tail' : 'Primal Monkey Tail'}
                    </div>
                    <div className="hg-text-xs hg-muted">
                      {lineage === 'primal' || lineage === 'frost'
                        ? 'Toggle lineage tail silhouette.'
                        : 'Available for Primal Warrior and Frost Sovereign lineages.'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={lineage !== 'primal' && lineage !== 'frost'}
                    onClick={() => updateAppearance('tailEnabled', !appearance.tailEnabled)}
                    className={`hg-btn hg-btn-sm ${
                      appearance.tailEnabled && (lineage === 'primal' || lineage === 'frost')
                        ? 'hg-btn-primary'
                        : 'hg-btn-ghost'
                    }`}
                  >
                    {appearance.tailEnabled ? 'Visible' : 'Hidden'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HAIR & AURA */}
          {activeTab === 'hair' && (
            <div className="hg-col" style={{ gap: 15 }}>
              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  {lineageDef.shortName} Hairstyles (4 Free)
                </span>
                <div className="hg-grid-2" style={{ gap: 7 }}>
                  {getHairStylesForLineage(lineage).map((item) =>
                    renderCosmeticCard(
                      item,
                      appearance.hairStyle === item.id,
                      () => updateAppearance('hairStyle', item.id)
                    )
                  )}
                </div>
              </div>

              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  Base Hair Color {mode === 'edit' ? `(${RESTYLE_SESSION_FEE_ZENI} Zeni Restyle Fee)` : ''}
                </span>
                <div className="hg-row-wrap" style={{ gap: 8 }}>
                  {HAIR_COLOR_SWATCHES.map((sw) => {
                    const active = appearance.hairColor.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => updateAppearance('hairColor', sw.hex)}
                        title={sw.name}
                        aria-label={`Hair color ${sw.name}`}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 8,
                          background: sw.hex,
                          border: active ? '3px solid #fbbf24' : '2px solid #425573',
                          boxShadow: '0 2px 0 #040609',
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  Base Aura Presets ({mode === 'edit' ? `${AURA_UNLOCK_PRICE_ZENI} Zeni to unlock` : '4 Starters Free'})
                </span>
                <div className="hg-grid-2" style={{ gap: 7 }}>
                  {COSMETICS_BY_SLOT.aura.map((item) => {
                    const owned =
                      item.source === 'starter' ||
                      (mode === 'edit' && Boolean(fighter?.unlockedAuras.includes(item.id)));
                    const canSelect = owned || mode === 'edit';
                    const selected =
                      appearance.auraPresetId === item.id ||
                      (!appearance.auraPresetId &&
                        appearance.auraColor.toLowerCase() === item.accentColor.toLowerCase());
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={!canSelect}
                        onClick={() => {
                          setAppearance((prev) => ({
                            ...prev,
                            auraPresetId: item.id,
                            auraColor: item.accentColor,
                          }));
                        }}
                        style={{
                          minHeight: 44,
                          textAlign: 'left',
                          padding: '9px 11px',
                          borderRadius: 8,
                          border: `2px solid ${selected ? '#fbbf24' : canSelect ? '#2c3a4f' : '#1b2432'}`,
                          background: selected ? 'rgba(245, 158, 11, 0.14)' : '#0e141d',
                          opacity: canSelect ? 1 : 0.56,
                          cursor: canSelect ? 'pointer' : 'not-allowed',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <div className="hg-between" style={{ width: '100%' }}>
                          <div className="hg-row" style={{ gap: 6 }}>
                            <span
                              style={{
                                width: 12,
                                height: 12,
                                borderRadius: '50%',
                                background: item.accentColor,
                                border: '1.5px solid #040609',
                              }}
                            />
                            <span className="font-display" style={{ fontWeight: 700, fontSize: '0.82rem', color: selected ? '#fef08a' : '#f3f6fb' }}>
                              {item.name}
                            </span>
                          </div>
                          {selected ? (
                            <Check size={13} color="#fbbf24" />
                          ) : !owned ? (
                            <span className="font-mono" style={{ fontSize: '0.62rem', color: 'var(--accent-gold)' }}>
                              {AURA_UNLOCK_PRICE_ZENI}z
                            </span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  Scouter Lens Tint
                </span>
                <div className="hg-row-wrap" style={{ gap: 8 }}>
                  {SCOUTER_COLORS.map((sw) => {
                    const active = appearance.scouterColor.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => updateAppearance('scouterColor', sw.hex)}
                        className={`hg-btn hg-btn-sm ${
                          active ? 'hg-btn-primary' : 'hg-btn-ghost'
                        }`}
                        style={{ gap: 6 }}
                      >
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            background: sw.hex,
                            border: '1px solid #040609',
                          }}
                        />
                        {sw.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: GEAR & ARMOR */}
          {activeTab === 'gear' && (
            <div className="hg-col" style={{ gap: 15 }}>
              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  Tops & Armor
                </span>
                <div className="hg-grid-2" style={{ gap: 7 }}>
                  {COSMETICS_BY_SLOT.top.map((item) =>
                    renderCosmeticCard(item, appearance.topId === item.id, () =>
                      updateAppearance('topId', item.id)
                    )
                  )}
                </div>
              </div>

              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  Bottoms
                </span>
                <div className="hg-grid-2" style={{ gap: 7 }}>
                  {COSMETICS_BY_SLOT.bottom.map((item) =>
                    renderCosmeticCard(item, appearance.bottomId === item.id, () =>
                      updateAppearance('bottomId', item.id)
                    )
                  )}
                </div>
              </div>

              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  Boots & Wraps
                </span>
                <div className="hg-grid-2" style={{ gap: 7 }}>
                  {COSMETICS_BY_SLOT.boots.map((item) =>
                    renderCosmeticCard(item, appearance.bootsId === item.id, () =>
                      updateAppearance('bootsId', item.id)
                    )
                  )}
                </div>
              </div>

              <div>
                <span className="hg-section-kicker" style={{ display: 'block', marginBottom: 6 }}>
                  Accessories & Scouters
                </span>
                <div className="hg-grid-2" style={{ gap: 7 }}>
                  {COSMETICS_BY_SLOT.accessory.map((item) =>
                    renderCosmeticCard(item, appearance.accessoryId === item.id, () =>
                      updateAppearance('accessoryId', item.id)
                    )
                  )}
                </div>
              </div>
              <p className="hg-text-xs hg-muted" style={{ margin: 0 }}>
                Equip owned gear freely for 0 Zeni. Unlock more in the weekly Capsule Shop, Merchants, Caches, and Boss Sagas.
              </p>
            </div>
          )}

          {/* Action Footer with Itemized Restyle Cost */}
          <div
            className="hg-col"
            style={{
              paddingTop: 12,
              borderTop: '1px solid var(--border-steel)',
              gap: 8,
            }}
          >
            {mode === 'edit' && fighter && (
              <div className="hg-between font-mono hg-text-xs" style={{ flexWrap: 'wrap', gap: 6 }}>
                <span className="hg-secondary">
                  {restyleCost.totalZeni === 0
                    ? 'Free Update (0 Zeni)'
                    : [
                        restyleCost.sessionFeeZeni > 0 ? `Restyle ${restyleCost.sessionFeeZeni}z` : null,
                        restyleCost.scarUnlockZeni > 0 ? `Scar ${restyleCost.scarUnlockZeni}z` : null,
                        restyleCost.auraUnlockZeni > 0 ? `Aura ${restyleCost.auraUnlockZeni}z` : null,
                      ]
                        .filter(Boolean)
                        .join(' + ')}
                </span>
                <span style={{ color: fighter.zeni >= restyleCost.totalZeni ? 'var(--accent-gold)' : '#fca5a5', fontWeight: 700 }}>
                  Total: {restyleCost.totalZeni.toLocaleString()} Zeni (Bal {fighter.zeni.toLocaleString()})
                </span>
              </div>
            )}
            <div className="hg-row" style={{ justifyContent: 'flex-end', gap: 10 }}>
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={isSaving}
                  className="hg-btn hg-btn-ghost"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={isSaving || (mode === 'edit' && Boolean(fighter && fighter.zeni < restyleCost.totalZeni))}
                className="hg-btn hg-btn-primary"
                style={{ flex: onCancel ? undefined : 1 }}
              >
                <Sparkles size={16} />
                {isSaving
                  ? 'Saving...'
                  : mode === 'edit' && restyleCost.totalZeni > 0
                  ? `Checkout (${restyleCost.totalZeni.toLocaleString()} Zeni)`
                  : submitLabel ||
                    (mode === 'create' ? 'Forge Fighter' : 'Save Profile')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};
