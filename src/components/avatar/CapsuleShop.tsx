import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Eye,
  Lock,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  ActiveEquipmentItem,
  CosmeticItem,
  FighterAppearance,
  FighterProfile,
  ItemRarity,
  ShopStockOffer,
} from '../../types/game';
import { COSMETIC_ARMOR_POOL, getCosmeticById } from '../../data/cosmeticsCatalog';
import {
  getDiscountedPrice,
  getEquipmentById,
  getEquipmentGateLabel,
  getSalvageValue,
  isEquipmentGateMet,
} from '../../data/equipmentCatalog';
import { generateWeeklyCapsuleShop } from '../../utils/encounterEngine';
import { getAttributeLevels, getNextMondayResetMs } from '../../utils/progressionMath';
import { FighterAvatarSVG } from './FighterAvatarSVG';

export interface CapsuleShopProps {
  fighter: FighterProfile;
  nowMs: number;
  onBuyOffer: (slotId: string) => void;
  onOpenDeck: () => void;
}

const RARITY_BADGE_MAP: Record<ItemRarity, { label: string; cls: string }> = {
  common: { label: 'Common', cls: 'hg-badge hg-badge-muted' },
  uncommon: { label: 'Uncommon', cls: 'hg-badge hg-badge-emerald' },
  rare: { label: 'Rare', cls: 'hg-badge hg-badge-cyan' },
  epic: { label: 'Epic', cls: 'hg-badge hg-badge-amber' },
  legendary: { label: 'Legendary', cls: 'hg-badge hg-badge-red' },
};

function formatResetCountdown(remainingMs: number): string {
  const safeMin = Math.max(0, Math.ceil(remainingMs / 60000));
  const days = Math.floor(safeMin / 1440);
  const hours = Math.floor((safeMin % 1440) / 60);
  const mins = safeMin % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function formatEquipmentBonuses(eq: ActiveEquipmentItem): string[] {
  const b = eq.statBonuses;
  const parts: string[] = [];
  if (b.meleeDamageFlat) parts.push(`+${b.meleeDamageFlat} Melee`);
  if (b.meleeDamagePct) parts.push(`+${Math.round(b.meleeDamagePct * 100)}% Melee`);
  if (b.attackSpeedFlat) parts.push(`+${b.attackSpeedFlat} Hits/T`);
  if (b.dodgeChanceBonus) parts.push(`+${Math.round(b.dodgeChanceBonus * 100)}% Dodge`);
  if (b.maxHpFlat) parts.push(`+${b.maxHpFlat} HP`);
  if (b.passiveDrBonus) parts.push(`+${Math.round(b.passiveDrBonus * 100)}% DR`);
  if (b.maxBlockPctBonus) parts.push(`+${Math.round(b.maxBlockPctBonus * 100)}% Block`);
  if (b.maxKiFlat) parts.push(`+${b.maxKiFlat} Ki`);
  if (b.critChanceBonus) parts.push(`+${Math.round(b.critChanceBonus * 100)}% Crit`);
  if (b.critMultiplierBonus) parts.push(`+${Math.round(b.critMultiplierBonus * 100)}% Crit DMG`);
  return parts;
}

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
  nowMs,
  onBuyOffer,
  onOpenDeck,
}) => {
  const [previewItem, setPreviewItem] = useState<CosmeticItem | null>(null);
  const isFrost = fighter.lineage === 'frost';
  const attrLevels = useMemo(() => getAttributeLevels(fighter.attributes), [fighter.attributes]);

  const shopSnapshot = useMemo(() => {
    if (fighter.capsuleShop) return fighter.capsuleShop;
    return generateWeeklyCapsuleShop({
      weekKey: fighter.currentWeekKey,
      uid: fighter.uid,
      ownedEquipmentIds: fighter.unlockedEquipment,
      ownedCosmeticIds: fighter.unlockedCosmetics,
      defeatedBossIds: fighter.defeatedBossIds,
      cosmeticPool: COSMETIC_ARMOR_POOL,
    });
  }, [fighter]);

  const equipmentOffers = useMemo(
    () => shopSnapshot.offers.filter((o) => o.kind === 'equipment'),
    [shopSnapshot.offers]
  );
  const cosmeticOffers = useMemo(
    () => shopSnapshot.offers.filter((o) => o.kind === 'cosmetic'),
    [shopSnapshot.offers]
  );

  const previewAppearance = useMemo(() => {
    if (!previewItem) return fighter.appearance;
    return applyPreviewToAppearance(fighter.appearance, previewItem);
  }, [fighter.appearance, previewItem]);

  const nextResetMs = getNextMondayResetMs(nowMs);
  const countdownText = formatResetCountdown(nextResetMs - nowMs);

  const renderPriceRow = (offer: ShopStockOffer) => {
    const price = getDiscountedPrice(offer.basePriceZeni, isFrost);
    return (
      <span className="hg-badge hg-badge-amber font-mono">
        <Coins size={11} />
        {price.toLocaleString()}z
        {isFrost && offer.basePriceZeni !== price && (
          <span
            style={{
              textDecoration: 'line-through',
              opacity: 0.65,
              marginLeft: 4,
            }}
          >
            {offer.basePriceZeni.toLocaleString()}
          </span>
        )}
      </span>
    );
  };

  return (
    <div className="hg-col" style={{ gap: 14 }}>
      {/* Weekly Shop Header */}
      <section className="hg-panel">
        <div className="hg-between" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div className="hg-section-kicker">Weekly Rotating Stock · Common–Rare</div>
            <h1 className="hg-panel-title" style={{ fontSize: '1.35rem', marginTop: 2 }}>
              <ShoppingBag size={20} color="#fbbf24" />
              Capsule Shop
            </h1>
          </div>

          <div className="hg-row-wrap" style={{ gap: 8 }}>
            <span className="hg-stat-chip" style={{ color: '#e2e8f0' }}>
              <Clock size={14} color="#38bdf8" />
              Resets {countdownText}
            </span>
            {isFrost && (
              <span className="hg-badge hg-badge-cyan">
                <Sparkles size={11} /> Frost -15% Discount Active
              </span>
            )}
            <button
              type="button"
              className="hg-btn hg-btn-cyan hg-btn-sm"
              onClick={onOpenDeck}
            >
              <Shield size={14} /> Manage Loadout in Deck
            </button>
          </div>
        </div>

        <p className="hg-text-xs hg-muted" style={{ margin: '10px 0 0', lineHeight: 1.45 }}>
          Active Equipment &amp; Cosmetic Armor rotate every Monday 00:00 (30% salvage on duplicates).
          Techniques unlock via Attribute Milestones &amp; Saga Bosses. Recovery Beans never appear here.
        </p>
      </section>

      {/* Main Split: Try-On Preview + 6 Weekly Slots */}
      <div className="deck-grid">
        {/* Left: Live Fighter Preview */}
        <div className="fighter-stage fighter-stage-sticky">
          <div className="hg-between" style={{ width: '100%', marginBottom: 4 }}>
            <span className="hg-section-kicker">
              {previewItem ? `Try-On · ${previewItem.name}` : 'Loadout Preview'}
            </span>
            {previewItem && (
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="hg-btn hg-btn-ghost hg-btn-sm"
                style={{ minHeight: 30, padding: '3px 8px', fontSize: '0.66rem' }}
              >
                <RotateCcw size={12} /> Reset
              </button>
            )}
          </div>

          <div className="hg-avatar-stage-svg">
            <FighterAvatarSVG
              lineage={fighter.lineage}
              appearance={previewAppearance}
              level={fighter.level}
              activeFormIndex={0}
              activeEquipmentId={fighter.activeEquipmentId}
              charging={Boolean(previewItem)}
              size={272}
            />
          </div>
          <div className="fighter-stage-ground" />

          <div className="hg-between" style={{ width: '100%', marginTop: 10 }}>
            <div>
              <div className="font-display" style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                {fighter.name}
              </div>
              <div className="font-mono hg-text-xs hg-muted">
                LV {fighter.level} · {fighter.zeni.toLocaleString()} Zeni
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenDeck}
              className="hg-btn hg-btn-ghost hg-btn-sm"
            >
              Equip in Deck
            </button>
          </div>
        </div>

        {/* Right: 3 Active Equipment + 3 Cosmetic Armor */}
        <div className="hg-col" style={{ gap: 14 }}>
          {/* Section 1: Active Equipment */}
          <section className="hg-panel hg-col" style={{ gap: 10 }}>
            <div className="hg-between" style={{ flexWrap: 'wrap', gap: 6 }}>
              <h2 className="hg-panel-title" style={{ fontSize: '1.05rem' }}>
                Active Equipment
              </h2>
              <span className="font-mono hg-text-xs hg-muted">
                {equipmentOffers.length} Weekly Slot{equipmentOffers.length === 1 ? '' : 's'}
              </span>
            </div>

            {equipmentOffers.length === 0 ? (
              <div className="hg-text-sm hg-muted" style={{ padding: '12px 0' }}>
                No Active Equipment stocked this week.
              </div>
            ) : (
              <div className="hg-grid-2" style={{ gap: 10 }}>
                {equipmentOffers.map((offer) => {
                  const eq = getEquipmentById(offer.itemId);
                  const rarity = RARITY_BADGE_MAP[offer.rarity];
                  const price = getDiscountedPrice(offer.basePriceZeni, isFrost);
                  const canAfford = fighter.zeni >= price;
                  const owned = fighter.unlockedEquipment.includes(offer.itemId);
                  const salvage = getSalvageValue(offer.rarity);
                  const gateMet = eq ? isEquipmentGateMet(eq, attrLevels) : true;
                  const bonuses = eq ? formatEquipmentBonuses(eq) : [];

                  return (
                    <div
                      key={offer.slotId}
                      style={{
                        background: offer.purchased ? 'rgba(16, 185, 129, 0.06)' : '#0e141d',
                        border: `2px solid ${offer.purchased ? '#10b981' : '#243044'}`,
                        borderRadius: 10,
                        padding: 12,
                        boxShadow: '0 3px 0 #040609',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 10,
                        opacity: offer.purchased ? 0.72 : 1,
                      }}
                    >
                      <div className="hg-col" style={{ gap: 6 }}>
                        <div className="hg-between" style={{ flexWrap: 'wrap', gap: 6 }}>
                          <div className="hg-row-wrap" style={{ gap: 5 }}>
                            <span className={rarity.cls}>{rarity.label}</span>
                            {eq && (
                              <span className="hg-badge hg-badge-muted">
                                {eq.archetype.toUpperCase()}
                              </span>
                            )}
                          </div>
                          {offer.purchased ? (
                            <span className="hg-badge hg-badge-emerald">
                              <Check size={11} /> Purchased
                            </span>
                          ) : (
                            renderPriceRow(offer)
                          )}
                        </div>

                        <div className="hg-row" style={{ gap: 9 }}>
                          <div
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 8,
                              border: '2px solid #040609',
                              background: eq?.accentColor || '#64748b',
                              boxShadow: '0 2px 0 #040609',
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div
                              className="font-display"
                              style={{ fontWeight: 700, fontSize: '0.94rem', color: '#f3f6fb' }}
                            >
                              {offer.name}
                            </div>
                            {eq && (
                              <div
                                className="font-mono hg-text-xs"
                                style={{ color: gateMet ? 'var(--text-muted)' : '#fca5a5' }}
                              >
                                {!gateMet && <Lock size={10} style={{ verticalAlign: -1, marginRight: 3 }} />}
                                {getEquipmentGateLabel(eq)}
                                {!gateMet ? ' (unmet — collect for later)' : ''}
                              </div>
                            )}
                          </div>
                        </div>

                        {bonuses.length > 0 && (
                          <div className="hg-row-wrap" style={{ gap: 4 }}>
                            {bonuses.map((label) => (
                              <span key={label} className="hg-badge hg-badge-cyan">
                                {label}
                              </span>
                            ))}
                          </div>
                        )}

                        {eq?.passiveDescription && (
                          <p className="hg-text-xs hg-secondary" style={{ margin: 0, lineHeight: 1.38 }}>
                            {eq.passiveDescription}
                          </p>
                        )}

                        {!offer.purchased && owned && (
                          <div className="font-mono hg-text-xs" style={{ color: 'var(--accent-gold)' }}>
                            Owned (+{salvage.toLocaleString()}z salvage)
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={offer.purchased || !canAfford}
                        onClick={() => onBuyOffer(offer.slotId)}
                        className={`hg-btn hg-btn-sm ${
                          offer.purchased ? 'hg-btn-emerald' : 'hg-btn-primary'
                        }`}
                        style={{ width: '100%' }}
                      >
                        {offer.purchased ? (
                          <>
                            <Check size={14} /> Purchased
                          </>
                        ) : canAfford ? (
                          <>
                            <Coins size={13} /> Buy · {price.toLocaleString()}z
                          </>
                        ) : (
                          `Need ${(price - fighter.zeni).toLocaleString()} More`
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Section 2: Cosmetic Armor */}
          <section className="hg-panel hg-col" style={{ gap: 10 }}>
            <div className="hg-between" style={{ flexWrap: 'wrap', gap: 6 }}>
              <h2 className="hg-panel-title" style={{ fontSize: '1.05rem' }}>
                Cosmetic Armor
              </h2>
              <span className="font-mono hg-text-xs hg-muted">
                {cosmeticOffers.length} Weekly Slot{cosmeticOffers.length === 1 ? '' : 's'}
              </span>
            </div>

            {cosmeticOffers.length === 0 ? (
              <div className="hg-text-sm hg-muted" style={{ padding: '12px 0' }}>
                No Cosmetic Armor stocked this week.
              </div>
            ) : (
              <div className="hg-grid-2" style={{ gap: 10 }}>
                {cosmeticOffers.map((offer) => {
                  const item = getCosmeticById(offer.itemId);
                  const rarity = RARITY_BADGE_MAP[offer.rarity];
                  const price = getDiscountedPrice(offer.basePriceZeni, isFrost);
                  const canAfford = fighter.zeni >= price;
                  const owned = fighter.unlockedCosmetics.includes(offer.itemId);
                  const salvage = getSalvageValue(offer.rarity);
                  const isPreviewing = Boolean(item && previewItem?.id === item.id);

                  return (
                    <div
                      key={offer.slotId}
                      style={{
                        background: offer.purchased ? 'rgba(16, 185, 129, 0.06)' : '#0e141d',
                        border: `2px solid ${
                          offer.purchased
                            ? '#10b981'
                            : isPreviewing
                            ? '#38bdf8'
                            : '#243044'
                        }`,
                        borderRadius: 10,
                        padding: 12,
                        boxShadow: '0 3px 0 #040609',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 10,
                        opacity: offer.purchased ? 0.72 : 1,
                      }}
                    >
                      <div className="hg-col" style={{ gap: 6 }}>
                        <div className="hg-between" style={{ flexWrap: 'wrap', gap: 6 }}>
                          <div className="hg-row-wrap" style={{ gap: 5 }}>
                            <span className={rarity.cls}>{rarity.label}</span>
                            {item && (
                              <span className="hg-badge hg-badge-muted">
                                {item.slot.toUpperCase()}
                              </span>
                            )}
                          </div>
                          {offer.purchased ? (
                            <span className="hg-badge hg-badge-emerald">
                              <Check size={11} /> Purchased
                            </span>
                          ) : (
                            renderPriceRow(offer)
                          )}
                        </div>

                        <div className="hg-row" style={{ gap: 9 }}>
                          <div
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 8,
                              border: '2px solid #040609',
                              background: item
                                ? item.secondaryColor
                                  ? `linear-gradient(135deg, ${item.accentColor} 52%, ${item.secondaryColor} 52%)`
                                  : item.accentColor
                                : '#64748b',
                              boxShadow: '0 2px 0 #040609',
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div
                              className="font-display"
                              style={{ fontWeight: 700, fontSize: '0.94rem', color: '#f3f6fb' }}
                            >
                              {offer.name}
                            </div>
                            <div className="hg-text-xs hg-muted">
                              Cosmetic Armor
                            </div>
                          </div>
                        </div>

                        {item?.description && (
                          <p className="hg-text-xs hg-secondary" style={{ margin: 0, lineHeight: 1.38 }}>
                            {item.description}
                          </p>
                        )}

                        {!offer.purchased && owned && (
                          <div className="font-mono hg-text-xs" style={{ color: 'var(--accent-gold)' }}>
                            Owned (+{salvage.toLocaleString()}z salvage)
                          </div>
                        )}
                      </div>

                      <div className="hg-row" style={{ gap: 6 }}>
                        {item && (
                          <button
                            type="button"
                            onClick={() => setPreviewItem(isPreviewing ? null : item)}
                            className={`hg-btn hg-btn-sm ${
                              isPreviewing ? 'hg-btn-cyan' : 'hg-btn-ghost'
                            }`}
                            title={`Try on ${offer.name}`}
                            aria-label={`Try on ${offer.name}`}
                            style={{ minWidth: 40, padding: '6px 9px' }}
                          >
                            <Eye size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={offer.purchased || !canAfford}
                          onClick={() => {
                            onBuyOffer(offer.slotId);
                            if (isPreviewing) setPreviewItem(null);
                          }}
                          className={`hg-btn hg-btn-sm ${
                            offer.purchased ? 'hg-btn-emerald' : 'hg-btn-primary'
                          }`}
                          style={{ flex: 1 }}
                        >
                          {offer.purchased ? (
                            <>
                              <Check size={14} /> Purchased
                            </>
                          ) : canAfford ? (
                            <>
                              <Coins size={13} /> Buy · {price.toLocaleString()}z
                            </>
                          ) : (
                            `Need ${(price - fighter.zeni).toLocaleString()} More`
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
