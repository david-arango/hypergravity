import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Lock,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { CosmeticSlot, FighterProfile, ItemRarity } from '../../types/game';
import { ACTIVE_EQUIPMENT_CATALOG } from '../../data/equipmentCatalog';
import { TECHNIQUES_CATALOG } from '../../data/techniquesCatalog';
import { COSMETICS_BY_SLOT } from '../../data/cosmeticsCatalog';
import { getAttributeLevels } from '../../utils/progressionMath';
import { validateCombatLoadout } from '../../utils/combatEngine';
import { FighterAvatarSVG } from '../avatar/FighterAvatarSVG';

type LoadoutTab = 'equipment' | 'techniques' | 'cosmetics';

const RARITY_BADGE: Record<ItemRarity, string> = {
  common: 'hg-badge-muted',
  uncommon: 'hg-badge-emerald',
  rare: 'hg-badge-cyan',
  epic: 'hg-badge-amber',
  legendary: 'hg-badge-red',
};

function formatGates(gates: { str?: number; spd?: number; end?: number; ki?: number }): string {
  const parts = Object.entries(gates)
    .filter(([, v]) => typeof v === 'number' && v > 0)
    .map(([k, v]) => `${k.toUpperCase()} ${v}`);
  return parts.length > 0 ? parts.join(' & ') : 'No Gate';
}

function formatEquipmentBonusSummary(eq: (typeof ACTIVE_EQUIPMENT_CATALOG)[number]): string {
  const s = eq.statBonuses;
  const parts: string[] = [];
  if (s.meleeDamageFlat) parts.push(`+${s.meleeDamageFlat} Melee`);
  if (s.meleeDamagePct) parts.push(`+${Math.round(s.meleeDamagePct * 100)}% Melee`);
  if (s.maxBlockPctBonus) parts.push(`+${Math.round(s.maxBlockPctBonus * 100)}% Max Block`);
  if (s.attackSpeedFlat) parts.push(`+${s.attackSpeedFlat} SPD`);
  if (s.dodgeChanceBonus) parts.push(`+${Math.round(s.dodgeChanceBonus * 100)}% Dodge`);
  if (s.maxHpFlat) parts.push(`+${s.maxHpFlat} HP`);
  if (s.passiveDrBonus) parts.push(`+${Math.round(s.passiveDrBonus * 100)}% DR`);
  if (s.maxKiFlat) parts.push(`+${s.maxKiFlat} Ki`);
  if (s.critChanceBonus) parts.push(`+${Math.round(s.critChanceBonus * 100)}% Crit`);
  if (s.critMultiplierBonus) parts.push(`+${Math.round(s.critMultiplierBonus * 100)}% Crit DMG`);
  if (eq.passiveDescription) parts.push(eq.passiveDescription);
  return parts.join(' · ') || eq.description;
}

export interface DeckLoadoutPanelProps {
  fighter: FighterProfile;
  onEquipEquipment: (equipmentId: string | null) => void;
  onToggleEquipMove: (moveId: string) => void;
  onEquipCosmetic: (slot: CosmeticSlot, itemId: string) => void;
  onClose?: () => void;
}

export const DeckLoadoutPanel: React.FC<DeckLoadoutPanelProps> = ({
  fighter,
  onEquipEquipment,
  onToggleEquipMove,
  onEquipCosmetic,
  onClose,
}) => {
  const [tab, setTab] = useState<LoadoutTab>('equipment');
  const [armorSlot, setArmorSlot] = useState<'top' | 'bottom' | 'boots' | 'accessory'>('top');

  const attrLevels = useMemo(() => getAttributeLevels(fighter.attributes), [fighter.attributes]);
  const loadoutCheck = useMemo(
    () =>
      validateCombatLoadout({
        attributes: attrLevels,
        activeEquipmentId: fighter.activeEquipmentId,
        equippedMoveIds: fighter.equippedMoves,
      }),
    [attrLevels, fighter.activeEquipmentId, fighter.equippedMoves]
  );

  const ownedEquipment = useMemo(
    () => ACTIVE_EQUIPMENT_CATALOG.filter((eq) => fighter.unlockedEquipment.includes(eq.id)),
    [fighter.unlockedEquipment]
  );

  const activeEq = useMemo(
    () => ACTIVE_EQUIPMENT_CATALOG.find((eq) => eq.id === fighter.activeEquipmentId) ?? null,
    [fighter.activeEquipmentId]
  );

  const unlockedTechniques = useMemo(
    () => TECHNIQUES_CATALOG.filter((tech) => fighter.unlockedMoves.includes(tech.id)),
    [fighter.unlockedMoves]
  );

  const armorItems = useMemo(() => {
    return COSMETICS_BY_SLOT[armorSlot].filter(
      (item) =>
        (item.source === 'starter' && (!item.lineageId || item.lineageId === fighter.lineage)) ||
        fighter.unlockedCosmetics.includes(item.id)
    );
  }, [armorSlot, fighter.lineage, fighter.unlockedCosmetics]);

  const getEquippedCosmeticId = (slot: 'top' | 'bottom' | 'boots' | 'accessory'): string => {
    switch (slot) {
      case 'top':
        return fighter.appearance.topId;
      case 'bottom':
        return fighter.appearance.bottomId;
      case 'boots':
        return fighter.appearance.bootsId;
      case 'accessory':
        return fighter.appearance.accessoryId;
    }
  };

  return (
    <div className="creator-split" aria-label="Loadout Manager">
      {/* Pinned Preview Column (matches Restyle layout) */}
      <div className="fighter-stage creator-preview-card">
        <div className="hg-between" style={{ width: '100%', marginBottom: 6 }}>
          <span className="hg-section-kicker">Loadout Preview</span>
          <span className="hg-badge hg-badge-muted">
            {fighter.equippedMoves.length}/3 Moves · {activeEq ? '1/1 Gear' : '0/1 Gear'}
          </span>
        </div>

        <div className="creator-preview-avatar">
          <div className="hg-avatar-stage-svg">
            <FighterAvatarSVG
              lineage={fighter.lineage}
              appearance={fighter.appearance}
              level={fighter.level}
              activeFormIndex={0}
              activeEquipmentId={fighter.activeEquipmentId}
              size={220}
            />
          </div>
          <div className="fighter-stage-ground" />
        </div>

        <div className="hg-row-wrap creator-preview-badges" style={{ justifyContent: 'center', marginTop: 8, gap: 6 }}>
          <span className="hg-badge hg-badge-cyan">
            {activeEq ? activeEq.name : 'No Active Gear'}
          </span>
          <span className="hg-badge hg-badge-amber">
            {fighter.equippedMoves.length}/3 Techniques
          </span>
        </div>
      </div>

      {/* Options Column */}
      <section className="hg-panel hg-col creator-options-panel" style={{ gap: 14 }}>
        <div className="hg-panel-header" style={{ marginBottom: 0, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <span className="hg-section-kicker">Gear & Skills</span>
            <h2 className="hg-panel-title" style={{ marginTop: 2 }}>
              <Swords size={18} style={{ color: 'var(--accent-sky)' }} />
              Loadout Manager
            </h2>
          </div>
          {onClose && (
            <button
              type="button"
              className="hg-btn-icon"
              aria-label="Close Loadout Manager"
              onClick={onClose}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {!loadoutCheck.valid && (
          <div
            className="rust-banner"
            style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 4 }}
          >
            <span className="hg-row" style={{ gap: 6, fontWeight: 700 }}>
              <AlertTriangle size={15} /> Combat Entry Locked (Rusty Stat Gates)
            </span>
            <span className="hg-text-xs">{loadoutCheck.errorMessage}</span>
          </div>
        )}

        <div className="hg-pill-strip">
          {(
            [
              { id: 'equipment', label: 'Active Gear', icon: <Shield size={13} /> },
              { id: 'techniques', label: 'Techniques', icon: <Sparkles size={13} /> },
              { id: 'cosmetics', label: 'Armor', icon: <Swords size={13} /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              className={`hg-btn hg-btn-sm ${tab === t.id ? 'hg-btn-primary' : 'hg-btn-ghost'}`}
              onClick={() => setTab(t.id)}
              style={{ flex: 1 }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {tab === 'equipment' && (
          <div className="hg-col" style={{ gap: 8 }}>
            {fighter.activeEquipmentId && (
              <div
                className="hg-between"
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-steel)',
                }}
              >
                <span className="hg-text-xs hg-secondary">
                  Equipped: <strong>{activeEq?.name || fighter.activeEquipmentId}</strong>
                </span>
                <button
                  type="button"
                  className="hg-btn hg-btn-sm hg-btn-ghost"
                  onClick={() => onEquipEquipment(null)}
                >
                  Unequip
                </button>
              </div>
            )}

            {ownedEquipment.length === 0 ? (
              <div
                className="hg-text-sm hg-muted"
                style={{
                  padding: '14px',
                  textAlign: 'center',
                  background: 'var(--bg-input)',
                  borderRadius: 8,
                }}
              >
                No Active Equipment owned yet. Visit the weekly Capsule Shop, Wandering Merchants, Loot Caches, or Saga Bosses.
              </div>
            ) : (
              <div className="hg-grid-2" style={{ gap: 8 }}>
                {ownedEquipment.map((eq) => {
                  const isEquipped = fighter.activeEquipmentId === eq.id;
                  const isLocked = loadoutCheck.lockedEquipmentId === eq.id;
                  const gateMet = Object.entries(eq.gates).every(
                    ([k, req]) => (attrLevels[k as keyof typeof attrLevels] ?? 1) >= (req ?? 0)
                  );
                  return (
                    <div
                      key={eq.id}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        background: isLocked
                          ? 'rgba(239, 68, 68, 0.12)'
                          : isEquipped
                          ? 'rgba(16, 185, 129, 0.1)'
                          : 'var(--bg-input)',
                        border: `2px solid ${isLocked ? '#ef4444' : isEquipped ? '#10b981' : 'var(--border-steel)'}`,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div>
                        <div className="hg-between" style={{ gap: 6, marginBottom: 4 }}>
                          <span className={`hg-badge ${RARITY_BADGE[eq.rarity]}`}>{eq.rarity}</span>
                          {isLocked ? (
                            <span className="hg-badge hg-badge-red">
                              <Lock size={10} /> LOCKED
                            </span>
                          ) : isEquipped ? (
                            <span className="hg-badge hg-badge-emerald">
                              <Check size={10} /> Equipped
                            </span>
                          ) : null}
                        </div>
                        <div className="font-display" style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                          {eq.name}
                        </div>
                        <div className="hg-text-xs hg-secondary" style={{ marginTop: 2 }}>
                          {formatEquipmentBonusSummary(eq)}
                        </div>
                        <div
                          className="font-mono hg-text-xs"
                          style={{ marginTop: 4, color: gateMet ? 'var(--text-muted)' : '#fca5a5' }}
                        >
                          Gate: {formatGates(eq.gates)}
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`hg-btn hg-btn-sm ${isEquipped ? 'hg-btn-ghost' : 'hg-btn-cyan'}`}
                        disabled={!isEquipped && !gateMet}
                        onClick={() => onEquipEquipment(isEquipped ? null : eq.id)}
                        style={{ width: '100%' }}
                      >
                        {isEquipped ? 'Unequip' : gateMet ? 'Equip Gear' : 'Stat Gate Unmet'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'techniques' && (
          <div className="hg-col" style={{ gap: 8 }}>
            {unlockedTechniques.length === 0 ? (
              <div
                className="hg-text-sm hg-muted"
                style={{
                  padding: '14px',
                  textAlign: 'center',
                  background: 'var(--bg-input)',
                  borderRadius: 8,
                }}
              >
                No Techniques unlocked yet. Reach Attribute Milestones or defeat Saga Bosses.
              </div>
            ) : (
              <div className="hg-grid-2" style={{ gap: 8 }}>
                {unlockedTechniques.map((tech) => {
                  const equipped = fighter.equippedMoves.includes(tech.id);
                  const isLockedEquipped = loadoutCheck.lockedTechniqueIds.includes(tech.id);
                  const gateMet = Object.entries(tech.gates).every(
                    ([k, req]) => (attrLevels[k as keyof typeof attrLevels] ?? 1) >= (req ?? 0)
                  );
                  const loadoutFull = fighter.equippedMoves.length >= 3 && !equipped;
                  return (
                    <div
                      key={tech.id}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        background: isLockedEquipped
                          ? 'rgba(239, 68, 68, 0.12)'
                          : equipped
                          ? 'rgba(16, 185, 129, 0.1)'
                          : 'var(--bg-input)',
                        border: `2px solid ${
                          isLockedEquipped ? '#ef4444' : equipped ? '#10b981' : 'var(--border-bright)'
                        }`,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div>
                        <div className="hg-between" style={{ gap: 6, marginBottom: 4 }}>
                          <span className="hg-badge hg-badge-muted">{tech.shortName}</span>
                          {isLockedEquipped ? (
                            <span className="hg-badge hg-badge-red">
                              <Lock size={10} /> LOCKED
                            </span>
                          ) : equipped ? (
                            <span className="hg-badge hg-badge-emerald">
                              <Check size={10} /> Equipped
                            </span>
                          ) : (
                            <span className="hg-badge hg-badge-cyan">Unlocked</span>
                          )}
                        </div>
                        <div className="font-display" style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                          {tech.name}
                        </div>
                        <p className="hg-text-xs hg-secondary" style={{ margin: '2px 0 6px' }}>
                          {tech.description}
                        </p>
                        <div className="hg-row-wrap" style={{ gap: 4 }}>
                          <span className="hg-badge hg-badge-cyan">
                            {tech.kiCostPctMax
                              ? `${Math.round(tech.kiCostPctMax * 100)}% Max Ki`
                              : `${tech.kiCost} Ki`}
                          </span>
                          {tech.isQuickAction && (
                            <span className="hg-badge hg-badge-amber">⚡ Quick</span>
                          )}
                          {tech.cooldownTurns > 0 && (
                            <span className="hg-badge hg-badge-muted">{tech.cooldownTurns}t CD</span>
                          )}
                          {tech.maxUsesPerBattle && (
                            <span className="hg-badge hg-badge-amber">{tech.maxUsesPerBattle}/fight</span>
                          )}
                          <span className={`hg-badge ${gateMet ? 'hg-badge-muted' : 'hg-badge-red'}`}>
                            {formatGates(tech.gates)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className={`hg-btn hg-btn-sm ${equipped ? 'hg-btn-ghost' : 'hg-btn-cyan'}`}
                        disabled={
                          (!equipped && (loadoutFull || !gateMet)) ||
                          (equipped && fighter.equippedMoves.length <= 1)
                        }
                        onClick={() => onToggleEquipMove(tech.id)}
                        style={{ width: '100%' }}
                      >
                        {equipped
                          ? fighter.equippedMoves.length <= 1
                            ? 'Min 1 Equipped'
                            : 'Unequip'
                          : loadoutFull
                          ? 'Slots Full (3/3)'
                          : gateMet
                          ? 'Equip Move'
                          : 'Stat Gate Unmet'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'cosmetics' && (
          <div className="hg-col" style={{ gap: 10 }}>
            <div className="hg-pill-strip">
              {(['top', 'bottom', 'boots', 'accessory'] as const).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  className={`hg-btn hg-btn-sm ${armorSlot === slot ? 'hg-btn-cyan' : 'hg-btn-ghost'}`}
                  onClick={() => setArmorSlot(slot)}
                  style={{ flex: 1, textTransform: 'capitalize' }}
                >
                  {slot}
                </button>
              ))}
            </div>
            <div className="hg-grid-2" style={{ gap: 8 }}>
              {armorItems.map((item) => {
                const equipped = getEquippedCosmeticId(armorSlot) === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onEquipCosmetic(armorSlot, item.id)}
                    style={{
                      textAlign: 'left',
                      padding: 10,
                      borderRadius: 8,
                      background: equipped ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-input)',
                      border: `2px solid ${equipped ? '#10b981' : 'var(--border-steel)'}`,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div className="hg-between" style={{ width: '100%' }}>
                      <span className={`hg-badge ${RARITY_BADGE[item.rarity]}`}>{item.rarity}</span>
                      {equipped && <Check size={14} color="#10b981" />}
                    </div>
                    <span
                      className="font-display"
                      style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}
                    >
                      {item.name}
                    </span>
                    <span className="hg-text-xs hg-muted">{item.description}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {onClose && (
          <div
            className="hg-row"
            style={{
              justifyContent: 'flex-end',
              paddingTop: 12,
              borderTop: '1px solid var(--border-steel)',
            }}
          >
            <button type="button" className="hg-btn hg-btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
