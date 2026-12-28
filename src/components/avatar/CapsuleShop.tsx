import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Eye,
  Lock,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  CosmeticItem,
  CosmeticSlot,
  FighterAppearance,
  FighterProfile,
  SignatureMove,
} from '../../types/game';
import {
  BOSS_SOURCE_LABELS,
  COSMETICS_BY_SLOT,
  SIGNATURE_MOVES,
  getSignatureMoveById,
} from '../../data/cosmeticsCatalog';
import { FighterAvatarSVG } from './FighterAvatarSVG';

export interface CapsuleShopProps {
  fighter: FighterProfile;
  onBuyCosmetic: (item: CosmeticItem) => void;
  onEquipCosmetic: (slot: CosmeticSlot, itemId: string) => void;
  onBuyMove: (move: SignatureMove) => void;
  onToggleEquipMove: (moveId: string) => void;
}

type ShopCategory = CosmeticSlot | 'moves';

const SHOP_TABS: { id: ShopCategory; label: string }[] = [
  { id: 'top', label: 'Tops' },
  { id: 'bottom', label: 'Bottoms' },
  { id: 'boots', label: 'Boots' },
  { id: 'accessory', label: 'Accessories' },
  { id: 'hair', label: 'Hair' },
  { id: 'aura', label: 'Auras' },
  { id: 'moves', label: 'Signature Moves' },
];

const RARITY_BADGE_MAP: Record<CosmeticItem['rarity'], { label: string; cls: string }> = {
  standard: { label: 'Standard', cls: 'hg-badge hg-badge-muted' },
  rare: { label: 'Rare', cls: 'hg-badge hg-badge-cyan' },
  epic: { label: 'Epic', cls: 'hg-badge hg-badge-amber' },
  legendary: { label: 'Legendary', cls: 'hg-badge hg-badge-red' },
};

function applyPreviewToAppearance(
  base: FighterAppearance,
  item: CosmeticItem
): FighterAppearance {
  switch (item.slot) {
    case 'hair':
      return { ...base, hairStyle: item.id };
    case 'top':
      return { ...base, topId: item.id };
    case 'bottom':
      return { ...base, bottomId: item.id };
    case 'boots':
      return { ...base, bootsId: item.id };
    case 'accessory':
      return { ...base, accessoryId: item.id };
    case 'aura':
      return { ...base, auraColor: item.accentColor };
    default:
      return base;
  }
}

export const CapsuleShop: React.FC<CapsuleShopProps> = ({
  fighter,
  onBuyCosmetic,
  onEquipCosmetic,
  onBuyMove,
  onToggleEquipMove,
}) => {
  const [category, setCategory] = useState<ShopCategory>('top');
  const [previewItem, setPreviewItem] = useState<CosmeticItem | null>(null);
  const [previewBeam, setPreviewBeam] = useState<boolean>(false);

  const previewAppearance = useMemo(() => {
    if (!previewItem) return fighter.appearance;
    return applyPreviewToAppearance(fighter.appearance, previewItem);
  }, [fighter.appearance, previewItem]);

  const equippedMoves = useMemo(() => {
    return fighter.equippedMoves
      .slice(0, 3)
      .map((id) => getSignatureMoveById(id))
      .filter((m): m is SignatureMove => Boolean(m));
  }, [fighter.equippedMoves]);

  const isCosmeticOwned = (item: CosmeticItem): boolean => {
    return item.source === 'starter' || fighter.unlockedCosmetics.includes(item.id);
  };

  const isCosmeticEquipped = (item: CosmeticItem): boolean => {
    switch (item.slot) {
      case 'hair':
        return fighter.appearance.hairStyle === item.id;
      case 'top':
        return fighter.appearance.topId === item.id;
      case 'bottom':
        return fighter.appearance.bottomId === item.id;
      case 'boots':
        return fighter.appearance.bootsId === item.id;
      case 'accessory':
        return fighter.appearance.accessoryId === item.id;
      case 'aura':
        return fighter.appearance.auraColor.toLowerCase() === item.accentColor.toLowerCase();
      default:
        return false;
    }
  };

  const getTabOwnedCount = (tabId: ShopCategory): { owned: number; total: number } => {
    if (tabId === 'moves') {
      const owned = SIGNATURE_MOVES.filter(
        (m) => m.source === 'starter' || fighter.unlockedMoves.includes(m.id)
      ).length;
      return { owned, total: SIGNATURE_MOVES.length };
    }
    const list = COSMETICS_BY_SLOT[tabId];
    const owned = list.filter((i) => isCosmeticOwned(i)).length;
    return { owned, total: list.length };
  };

  const getBossLabel = (bossId?: string): string => {
    if (!bossId) return 'Saga Boss';
    return BOSS_SOURCE_LABELS[bossId] || 'Saga Boss';
  };

  const currentItems = category === 'moves' ? [] : COSMETICS_BY_SLOT[category];

  return (
    <div className="hg-col" style={{ gap: 18 }}>
      {/* Top Banner: Header + Zeni Balance + Move Loadout Bar */}
      <div className="hg-panel">
        <div className="hg-between" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div className="hg-section-kicker">Capsule Armory & Technique Vault</div>
            <h2 className="hg-panel-title" style={{ fontSize: '1.25rem', marginTop: 2 }}>
              <ShoppingBag size={20} color="#fbbf24" />
              Capsule Shop
            </h2>
          </div>

          <div className="hg-row-wrap" style={{ gap: 10 }}>
            <div className="hg-stat-chip zeni" style={{ fontSize: '0.96rem', padding: '7px 14px' }}>
              <Coins size={16} />
              <span>{fighter.zeni.toLocaleString()} Zeni</span>
            </div>
            <div className="hg-stat-chip" style={{ color: '#e2e8f0' }}>
              <Trophy size={15} color="#fbbf24" />
              <span>{fighter.defeatedBossIds.length} / 5 Boss Trophies</span>
            </div>
          </div>
        </div>

        {/* Equipped Signature Move Loadout Bar (Up to 3) */}
        <div
          style={{
            marginTop: 14,
            paddingTop: 12,
            borderTop: '1px solid var(--border-steel)',
          }}
        >
          <div className="hg-between" style={{ marginBottom: 8 }}>
            <span className="hg-section-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Swords size={13} /> Equipped Signature Move Loadout
            </span>
            <span className="font-mono hg-text-xs hg-secondary">
              {equippedMoves.length} / 3 Slots Filled
            </span>
          </div>

          <div className="hg-grid-3" style={{ gap: 8 }}>
            {[0, 1, 2].map((slotIdx) => {
              const move = equippedMoves[slotIdx];
              if (!move) {
                return (
                  <div
                    key={slotIdx}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '2px dashed #2c3a4f',
                      background: '#0e141d',
                      color: 'var(--text-muted)',
                      fontSize: '0.78rem',
                      fontFamily: 'var(--font-mono)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    EMPTY SLOT {slotIdx + 1}
                  </div>
                );
              }
              return (
                <div
                  key={move.id}
                  style={{
                    padding: '9px 11px',
                    borderRadius: 8,
                    border: '2px solid #040609',
                    borderLeft: `4px solid ${move.beamColor}`,
                    background: '#111720',
                    boxShadow: '0 2px 0 #040609',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      className="font-display"
                      style={{
                        fontWeight: 700,
                        fontSize: '0.84rem',
                        color: '#f3f6fb',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {move.name}
                    </div>
                    <div className="font-mono hg-text-xs hg-secondary">
                      {move.kiCost} Ki · {move.powerMultiplier}×{move.hitCount > 1 ? ` (${move.hitCount} hits)` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleEquipMove(move.id)}
                    className="hg-btn hg-btn-ghost hg-btn-sm"
                    style={{ padding: '4px 8px', fontSize: '0.68rem' }}
                    title="Unequip move"
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Split: Live Fighter Preview + Catalog Grid */}
      <div
        className="deck-grid"
        style={{ alignItems: 'start' }}
      >
        {/* Left: Live Preview Stage */}
        <div
          className="fighter-stage"
          style={{ position: 'sticky', top: 76 }}
        >
          <div className="hg-between" style={{ width: '100%', marginBottom: 6 }}>
            <span className="hg-section-kicker">
              {previewItem ? `Try-On // ${previewItem.name}` : 'Live Loadout Preview'}
            </span>
            {previewItem && (
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="hg-btn hg-btn-ghost hg-btn-sm"
                style={{ padding: '3px 8px', fontSize: '0.66rem' }}
              >
                <RotateCcw size={12} /> Reset
              </button>
            )}
          </div>

          <FighterAvatarSVG
            lineage={fighter.lineage}
            appearance={previewAppearance}
            level={fighter.level}
            activeFormIndex={fighter.activeFormIndex}
            charging={Boolean(previewItem?.slot === 'aura') || previewBeam}
            actionState={previewBeam ? 'beam' : 'idle'}
            size={285}
          />
          <div className="fighter-stage-ground" />

          <div className="hg-between" style={{ width: '100%', marginTop: 12 }}>
            <div>
              <div className="font-display" style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                {fighter.name}
              </div>
              <div className="font-mono hg-text-xs hg-muted">
                LV {fighter.level} · PL {fighter.powerLevel.toLocaleString()}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreviewBeam((v) => !v)}
              className={`hg-btn hg-btn-sm ${
                previewBeam ? 'hg-btn-cyan' : 'hg-btn-ghost'
              }`}
            >
              <Zap size={13} />
              {previewBeam ? 'Beam ON' : 'Beam Pose'}
            </button>
          </div>

          {previewItem && (
            <div
              style={{
                width: '100%',
                marginTop: 10,
                padding: '8px 10px',
                borderRadius: 6,
                background: 'rgba(14, 165, 233, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                fontSize: '0.75rem',
                color: '#bae6fd',
              }}
            >
              Previewing unequipped item: <strong>{previewItem.name}</strong>
              {!isCosmeticOwned(previewItem) && previewItem.source === 'shop'
                ? ` — ${previewItem.priceZeni} Zeni`
                : !isCosmeticOwned(previewItem) && previewItem.source === 'boss'
                  ? ` — Trophy drop from ${getBossLabel(previewItem.bossSourceId)}`
                  : ''}
            </div>
          )}
        </div>

        {/* Right: Category Tabs & Catalog Cards */}
        <div className="hg-panel hg-col" style={{ gap: 16 }}>
          <div className="hg-row-wrap" style={{ gap: 6 }}>
            {SHOP_TABS.map((tab) => {
              const counts = getTabOwnedCount(tab.id);
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCategory(tab.id);
                    if (tab.id !== 'moves') setPreviewBeam(false);
                  }}
                  className={`hg-btn hg-btn-sm ${
                    active ? 'hg-btn-primary' : 'hg-btn-ghost'
                  }`}
                  style={{ gap: 6 }}
                >
                  <span>{tab.label}</span>
                  <span
                    className="font-mono"
                    style={{
                      fontSize: '0.65rem',
                      opacity: active ? 0.85 : 0.65,
                    }}
                  >
                    {counts.owned}/{counts.total}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Cosmetic Slot Grid */}
          {category !== 'moves' && (
            <div className="hg-grid-2" style={{ gap: 12 }}>
              {currentItems.map((item) => {
                const owned = isCosmeticOwned(item);
                const equipped = isCosmeticEquipped(item);
                const isBossDrop = item.source === 'boss';
                const canAfford = fighter.zeni >= item.priceZeni;
                const isPreviewing = previewItem?.id === item.id;
                const rarity = RARITY_BADGE_MAP[item.rarity];

                return (
                  <div
                    key={item.id}
                    style={{
                      background: equipped
                        ? 'rgba(16, 185, 129, 0.08)'
                        : '#0e141d',
                      border: `2px solid ${
                        equipped
                          ? '#10b981'
                          : isPreviewing
                            ? '#38bdf8'
                            : owned
                              ? '#425573'
                              : '#243044'
                      }`,
                      borderRadius: 10,
                      padding: 13,
                      boxShadow: '0 3px 0 #040609',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div className="hg-col" style={{ gap: 7 }}>
                      <div className="hg-between">
                        <span className={rarity.cls}>{rarity.label}</span>
                        {equipped ? (
                          <span className="hg-badge hg-badge-emerald">
                            <Check size={11} /> Equipped
                          </span>
                        ) : owned ? (
                          <span className="hg-badge hg-badge-cyan">Owned</span>
                        ) : isBossDrop ? (
                          <span className="hg-badge hg-badge-red">
                            <Trophy size={10} /> Boss Drop
                          </span>
                        ) : (
                          <span className="hg-badge hg-badge-amber">
                            {item.priceZeni} Zeni
                          </span>
                        )}
                      </div>

                      <div className="hg-row" style={{ gap: 9 }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 8,
                            border: '2px solid #040609',
                            background: item.secondaryColor
                              ? `linear-gradient(135deg, ${item.accentColor} 52%, ${item.secondaryColor} 52%)`
                              : item.accentColor,
                            boxShadow: '0 2px 0 #040609',
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <div
                            className="font-display"
                            style={{ fontWeight: 700, fontSize: '0.94rem', color: '#f3f6fb' }}
                          >
                            {item.name}
                          </div>
                          <div className="hg-text-xs hg-muted">
                            {item.slot.toUpperCase()}
                            {item.source === 'starter' ? ' · Starter' : ''}
                          </div>
                        </div>
                      </div>

                      <p className="hg-text-xs hg-secondary" style={{ margin: 0, lineHeight: 1.4 }}>
                        {item.description}
                      </p>
                    </div>

                    <div className="hg-row" style={{ gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => setPreviewItem(isPreviewing ? null : item)}
                        className={`hg-btn hg-btn-sm ${
                          isPreviewing ? 'hg-btn-cyan' : 'hg-btn-ghost'
                        }`}
                        title="Try on preview stage"
                        style={{ padding: '7px 9px' }}
                      >
                        <Eye size={14} />
                      </button>

                      {equipped ? (
                        <button
                          type="button"
                          disabled
                          className="hg-btn hg-btn-sm hg-btn-emerald"
                          style={{ flex: 1, opacity: 0.9 }}
                        >
                          <Check size={14} /> Equipped
                        </button>
                      ) : owned ? (
                        <button
                          type="button"
                          onClick={() => {
                            onEquipCosmetic(item.slot, item.id);
                            if (isPreviewing) setPreviewItem(null);
                          }}
                          className="hg-btn hg-btn-sm hg-btn-cyan"
                          style={{ flex: 1 }}
                        >
                          Equip
                        </button>
                      ) : isBossDrop ? (
                        <div
                          style={{
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 5,
                            padding: '6px 8px',
                            borderRadius: 6,
                            background: 'rgba(239, 68, 68, 0.14)',
                            border: '1px solid rgba(239, 68, 68, 0.45)',
                            color: '#fca5a5',
                            fontSize: '0.72rem',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 700,
                          }}
                        >
                          <Lock size={12} />
                          Defeat {getBossLabel(item.bossSourceId)}
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            onBuyCosmetic(item);
                            if (isPreviewing) setPreviewItem(null);
                          }}
                          className="hg-btn hg-btn-sm hg-btn-primary"
                          style={{ flex: 1 }}
                        >
                          <Coins size={13} />
                          {canAfford
                            ? `Buy · ${item.priceZeni}`
                            : `Need ${(item.priceZeni - fighter.zeni).toLocaleString()} More`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Signature Moves Grid */}
          {category === 'moves' && (
            <div className="hg-grid-2" style={{ gap: 12 }}>
              {SIGNATURE_MOVES.map((move) => {
                const owned =
                  move.source === 'starter' || fighter.unlockedMoves.includes(move.id);
                const equipped = fighter.equippedMoves.includes(move.id);
                const isBossDrop = move.source === 'boss';
                const canAfford = fighter.zeni >= move.priceZeni;
                const loadoutFull = fighter.equippedMoves.length >= 3 && !equipped;

                return (
                  <div
                    key={move.id}
                    style={{
                      background: equipped
                        ? 'rgba(16, 185, 129, 0.08)'
                        : '#0e141d',
                      border: `2px solid ${
                        equipped ? '#10b981' : owned ? '#425573' : '#243044'
                      }`,
                      borderRadius: 10,
                      padding: 13,
                      boxShadow: '0 3px 0 #040609',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div className="hg-col" style={{ gap: 7 }}>
                      <div className="hg-between">
                        <span className="hg-badge hg-badge-muted">{move.shortName}</span>
                        {equipped ? (
                          <span className="hg-badge hg-badge-emerald">
                            <Check size={11} /> Equipped
                          </span>
                        ) : owned ? (
                          <span className="hg-badge hg-badge-cyan">Owned</span>
                        ) : isBossDrop ? (
                          <span className="hg-badge hg-badge-red">
                            <Trophy size={10} /> Boss Drop
                          </span>
                        ) : (
                          <span className="hg-badge hg-badge-amber">
                            {move.priceZeni} Zeni
                          </span>
                        )}
                      </div>

                      {/* Beam preview ribbon */}
                      <div
                        style={{
                          height: 10,
                          borderRadius: 99,
                          border: '1.5px solid #040609',
                          background: `linear-gradient(90deg, ${move.beamColor} 0%, ${move.beamCoreColor} 65%, ${move.beamColor} 100%)`,
                        }}
                      />

                      <div
                        className="font-display"
                        style={{ fontWeight: 700, fontSize: '0.96rem', color: '#f3f6fb' }}
                      >
                        {move.name}
                      </div>

                      <p className="hg-text-xs hg-secondary" style={{ margin: 0, lineHeight: 1.4 }}>
                        {move.description}
                      </p>

                      <div className="hg-row-wrap" style={{ gap: 6 }}>
                        <span className="hg-badge hg-badge-cyan">{move.kiCost} Ki</span>
                        <span className="hg-badge hg-badge-amber">
                          {move.powerMultiplier}× DMG
                        </span>
                        <span className="hg-badge hg-badge-muted">
                          {move.hitCount} {move.hitCount > 1 ? 'Hits' : 'Hit'}
                        </span>
                      </div>
                    </div>

                    <div>
                      {equipped ? (
                        <button
                          type="button"
                          onClick={() => onToggleEquipMove(move.id)}
                          className="hg-btn hg-btn-sm hg-btn-ghost"
                          style={{ width: '100%' }}
                        >
                          Unequip Move
                        </button>
                      ) : owned ? (
                        <button
                          type="button"
                          disabled={loadoutFull}
                          onClick={() => onToggleEquipMove(move.id)}
                          className="hg-btn hg-btn-sm hg-btn-cyan"
                          style={{ width: '100%' }}
                        >
                          <Sparkles size={13} />
                          {loadoutFull ? 'Loadout Full (3/3)' : 'Equip Move'}
                        </button>
                      ) : isBossDrop ? (
                        <div
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 5,
                            padding: '6px 8px',
                            borderRadius: 6,
                            background: 'rgba(239, 68, 68, 0.14)',
                            border: '1px solid rgba(239, 68, 68, 0.45)',
                            color: '#fca5a5',
                            fontSize: '0.72rem',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 700,
                          }}
                        >
                          <Lock size={12} />
                          Defeat {getBossLabel(move.bossSourceId)}
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyMove(move)}
                          className="hg-btn hg-btn-sm hg-btn-primary"
                          style={{ width: '100%' }}
                        >
                          <Coins size={13} />
                          {canAfford
                            ? `Buy · ${move.priceZeni} Zeni`
                            : `Need ${(move.priceZeni - fighter.zeni).toLocaleString()} More`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
