import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Eye,
  Lock,
  RotateCcw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  ActiveEquipmentItem,
  FighterAppearance,
  FighterProfile,
  ItemRarity,
  ShopStockOffer,
} from '../../types/game';
import {
  CAPSULE_SHOP_COSMETIC_POOL,
  getCosmeticById,
  getScarStyleById,
  parseScarShopId,
  toScarShopId,
} from '../../data/cosmeticsCatalog';
import {
  getDiscountedPrice,
  getEquipmentById,
  getEquipmentGateLabel,
  isEquipmentGateMet,
  SALVAGE_RATE,
} from '../../data/equipmentCatalog';
import { generateWeeklyCapsuleShop } from '../../utils/encounterEngine';
import { getAttributeLevels, getNextMondayResetMs } from '../../utils/progressionMath';
import { FighterAvatarSVG } from './FighterAvatarSVG';
import { EquipmentThumbnailSVG, RewardThumbnailSVG } from './ActiveEquipmentSVG';

export interface CapsuleShopProps {
  fighter: FighterProfile;
  nowMs: number;
  onBuyOffer: (slotId: string) => void;
  onOpenDeck?: () => void;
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

function applyOfferPreview(
  base: FighterAppearance,
  offer: ShopStockOffer
): { appearance: FighterAppearance; isAura: boolean } {
  const scarId = parseScarShopId(offer.itemId);
  if (scarId) {
    return { appearance: { ...base, scarStyle: scarId }, isAura: false };
  }
  const item = getCosmeticById(offer.itemId);
  if (!item) return { appearance: base, isAura: false };
  switch (item.slot) {
    case 'hair':
      return { appearance: { ...base, hairStyle: item.id }, isAura: false };
    case 'top':
      return { appearance: { ...base, topId: item.id }, isAura: false };
    case 'bottom':
      return { appearance: { ...base, bottomId: item.id }, isAura: false };
    case 'boots':
      return { appearance: { ...base, bootsId: item.id }, isAura: false };
    case 'accessory':
      return { appearance: { ...base, accessoryId: item.id }, isAura: false };
    case 'aura':
      return {
        appearance: { ...base, auraPresetId: item.id, auraColor: item.accentColor },
        isAura: true,
      };
    default:
      return { appearance: base, isAura: false };
  }
}

function CapsuleShopIcon() {
  return (
    <svg
      width={52}
      height={44}
      viewBox="0 0 64 54"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Capsule Shop storefront"
      data-visual="capsule-shop-svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <rect x="6" y="24" width="52" height="26" rx="4" fill="#1e293b" stroke="#0b0e14" strokeWidth="3" />
      <path d="M12 24 C12 8, 52 8, 52 24 Z" fill="#38bdf8" stroke="#0b0e14" strokeWidth="3" />
      <path d="M22 24 C22 12, 42 12, 42 24" fill="#e0f2fe" fillOpacity="0.45" />
      <rect x="2" y="21" width="60" height="7" rx="3" fill="#f59e0b" stroke="#0b0e14" strokeWidth="2.5" />
      <rect x="25" y="33" width="14" height="17" rx="2" fill="#0f172a" stroke="#67e8f9" strokeWidth="2" />
      <rect x="11" y="33" width="10" height="9" rx="2" fill="#fbbf24" fillOpacity="0.7" stroke="#0b0e14" strokeWidth="1.8" />
      <rect x="43" y="33" width="10" height="9" rx="2" fill="#fbbf24" fillOpacity="0.7" stroke="#0b0e14" strokeWidth="1.8" />
      <circle cx="32" cy="14" r="3.5" fill="#fef08a" stroke="#0b0e14" strokeWidth="1.6" />
    </svg>
  );
}

export const CapsuleShop: React.FC<CapsuleShopProps> = ({
  fighter,
  nowMs,
  onBuyOffer,
}) => {
  const [previewOffer, setPreviewOffer] = useState<ShopStockOffer | null>(null);
  const [previewEquipmentId, setPreviewEquipmentId] = useState<string | null>(null);
  const isFrost = fighter.lineage === 'frost';
  const attrLevels = useMemo(() => getAttributeLevels(fighter.attributes), [fighter.attributes]);

  const shopSnapshot = useMemo(() => {
    if (fighter.capsuleShop) return fighter.capsuleShop;
    return generateWeeklyCapsuleShop({
      weekKey: fighter.currentWeekKey,
      uid: fighter.uid,
      ownedEquipmentIds: fighter.unlockedEquipment,
      ownedCosmeticIds: [
        ...fighter.unlockedCosmetics,
        ...fighter.unlockedScars.map(toScarShopId),
        ...fighter.unlockedAuras,
      ],
      defeatedBossIds: fighter.defeatedBossIds,
      cosmeticPool: CAPSULE_SHOP_COSMETIC_POOL,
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

  const previewMeta = useMemo(() => {
    if (!previewOffer) return { appearance: fighter.appearance, isAura: false };
    return applyOfferPreview(fighter.appearance, previewOffer);
  }, [fighter.appearance, previewOffer]);

  const previewLabel = previewEquipmentId
    ? getEquipmentById(previewEquipmentId)?.name ?? null
    : previewOffer?.name ?? null;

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
          <div className="hg-row" style={{ gap: 12 }}>
            <div>
              <div className="hg-section-kicker">Weekly Rotating Stock</div>
              <h1 className="hg-panel-title" style={{ fontSize: '1.35rem', marginTop: 2 }}>
                <ShoppingBag size={20} color="#fbbf24" />
                Capsule Shop
              </h1>
            </div>
            <CapsuleShopIcon />
          </div>

          <div className="hg-row-wrap" style={{ gap: 8 }}>
            <span className="hg-stat-chip" style={{ color: '#e2e8f0' }}>
              <Clock size={14} color="#38bdf8" />
              Rotates in {countdownText}
            </span>
            {isFrost && (
              <span className="hg-badge hg-badge-cyan">
                <Sparkles size={11} /> Frost -15% Discount Active
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Main Split: Compact Pinned Try-On Preview + 6 Weekly Slots */}
      <div className="creator-split">
        {/* Left / Mobile-Pinned: Compact Loadout Preview */}
        <div className="fighter-stage creator-preview-card shop-preview-card">
          <div className="hg-between" style={{ width: '100%', marginBottom: 4 }}>
            <span className="hg-section-kicker">
              {previewLabel ? `Try-On · ${previewLabel}` : 'Loadout Preview'}
            </span>
            {previewLabel && (
              <button
                type="button"
                onClick={() => {
                  setPreviewOffer(null);
                  setPreviewEquipmentId(null);
                }}
                className="hg-btn hg-btn-ghost hg-btn-sm"
                style={{ minHeight: 28, padding: '2px 8px', fontSize: '0.66rem' }}
              >
                <RotateCcw size={12} /> Reset
              </button>
            )}
          </div>

          <div className="creator-preview-avatar">
            <div className="hg-avatar-stage-svg">
              <FighterAvatarSVG
                lineage={fighter.lineage}
                appearance={previewMeta.appearance}
                level={fighter.level}
                activeFormIndex={0}
                activeEquipmentId={previewEquipmentId ?? fighter.activeEquipmentId}
                charging={Boolean(previewLabel) || previewMeta.isAura}
                size={180}
              />
            </div>
            <div className="fighter-stage-ground" />
          </div>
        </div>

        {/* Right: 3 Active Equipment + 3 Cosmetics (Armor / Scars / Auras) */}
        <div className="hg-col creator-options-panel" style={{ gap: 14 }}>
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
                  const salvage = Math.round(offer.basePriceZeni * SALVAGE_RATE);
                  const gateMet = eq ? isEquipmentGateMet(eq, attrLevels) : true;
                  const bonuses = eq ? formatEquipmentBonuses(eq) : [];
                  const isPreviewing = previewEquipmentId === offer.itemId;

                  return (
                    <div
                      key={offer.slotId}
                      style={{
                        background: offer.purchased ? 'rgba(16, 185, 129, 0.06)' : '#0e141d',
                        border: `2px solid ${
                          offer.purchased ? '#10b981' : isPreviewing ? '#38bdf8' : '#243044'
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
                          <EquipmentThumbnailSVG equipmentId={offer.itemId} size={40} />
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

                      <div className="hg-row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewOffer(null);
                            setPreviewEquipmentId(isPreviewing ? null : offer.itemId);
                          }}
                          className={`hg-btn hg-btn-sm ${isPreviewing ? 'hg-btn-cyan' : 'hg-btn-ghost'}`}
                          title={`Preview ${offer.name}`}
                          aria-label={`Preview ${offer.name}`}
                          style={{ minWidth: 40, padding: '6px 9px' }}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          disabled={offer.purchased || !canAfford}
                          onClick={() => {
                            onBuyOffer(offer.slotId);
                            if (isPreviewing) setPreviewEquipmentId(null);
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

          {/* Section 2: Cosmetics (Armor, Scars & Auras) */}
          <section className="hg-panel hg-col" style={{ gap: 10 }}>
            <div className="hg-between" style={{ flexWrap: 'wrap', gap: 6 }}>
              <h2 className="hg-panel-title" style={{ fontSize: '1.05rem' }}>
                Cosmetics &amp; Styles
              </h2>
              <span className="font-mono hg-text-xs hg-muted">
                {cosmeticOffers.length} Weekly Slot{cosmeticOffers.length === 1 ? '' : 's'}
              </span>
            </div>

            {cosmeticOffers.length === 0 ? (
              <div className="hg-text-sm hg-muted" style={{ padding: '12px 0' }}>
                No Cosmetics stocked this week.
              </div>
            ) : (
              <div className="hg-grid-2" style={{ gap: 10 }}>
                {cosmeticOffers.map((offer) => {
                  const scarId = parseScarShopId(offer.itemId);
                  const scarStyle = scarId ? getScarStyleById(scarId) : undefined;
                  const item = !scarId ? getCosmeticById(offer.itemId) : undefined;
                  const rarity = RARITY_BADGE_MAP[offer.rarity];
                  const price = getDiscountedPrice(offer.basePriceZeni, isFrost);
                  const canAfford = fighter.zeni >= price;
                  const owned = scarId
                    ? fighter.unlockedScars.includes(scarId)
                    : item?.slot === 'aura'
                    ? fighter.unlockedAuras.includes(offer.itemId)
                    : fighter.unlockedCosmetics.includes(offer.itemId);
                  const salvage = Math.round(offer.basePriceZeni * SALVAGE_RATE);
                  const isPreviewing = previewOffer?.slotId === offer.slotId;
                  const typeLabel = scarId
                    ? 'Face Scar'
                    : item?.slot === 'aura'
                    ? 'Aura Preset'
                    : 'Cosmetic Armor';
                  const slotTag = scarId ? 'SCAR' : item ? item.slot.toUpperCase() : 'STYLE';
                  const thumbKind = scarId ? 'scar' : item?.slot === 'aura' ? 'aura' : 'cosmetic';
                  const description = scarStyle?.description ?? item?.description;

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
                            <span className="hg-badge hg-badge-muted">{slotTag}</span>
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
                          <RewardThumbnailSVG
                            kind={thumbKind}
                            accentColor={item?.accentColor ?? '#ef4444'}
                            rarity={offer.rarity}
                            size={40}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div
                              className="font-display"
                              style={{ fontWeight: 700, fontSize: '0.94rem', color: '#f3f6fb' }}
                            >
                              {offer.name}
                            </div>
                            <div className="hg-text-xs hg-muted">{typeLabel}</div>
                          </div>
                        </div>

                        {description && (
                          <p className="hg-text-xs hg-secondary" style={{ margin: 0, lineHeight: 1.38 }}>
                            {description}
                          </p>
                        )}

                        {!offer.purchased && owned && (
                          <div className="font-mono hg-text-xs" style={{ color: 'var(--accent-gold)' }}>
                            Owned (+{salvage.toLocaleString()}z salvage)
                          </div>
                        )}
                      </div>

                      <div className="hg-row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewEquipmentId(null);
                            setPreviewOffer(isPreviewing ? null : offer);
                          }}
                          className={`hg-btn hg-btn-sm ${
                            isPreviewing ? 'hg-btn-cyan' : 'hg-btn-ghost'
                          }`}
                          title={`Try on ${offer.name}`}
                          aria-label={`Try on ${offer.name}`}
                          style={{ minWidth: 40, padding: '6px 9px' }}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          disabled={offer.purchased || !canAfford}
                          onClick={() => {
                            onBuyOffer(offer.slotId);
                            if (isPreviewing) setPreviewOffer(null);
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
