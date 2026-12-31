import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Eye,
  Lock,
  RotateCcw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  ActiveEquipmentItem,
  EncounterSlot,
  FighterAppearance,
  FighterProfile,
  ItemRarity,
  ShopStockOffer,
} from '../../types/game';
import {
  getCosmeticById,
  getScarStyleById,
  parseScarShopId,
} from '../../data/cosmeticsCatalog';
import {
  getDiscountedPrice,
  getEquipmentById,
  getEquipmentGateLabel,
  isEquipmentGateMet,
  SALVAGE_RATE,
} from '../../data/equipmentCatalog';
import { getAttributeLevels } from '../../utils/progressionMath';
import { FighterAvatarSVG } from '../avatar/FighterAvatarSVG';
import { EquipmentThumbnailSVG, RewardThumbnailSVG } from '../avatar/ActiveEquipmentSVG';

export interface WanderingMerchantPageProps {
  fighter: FighterProfile;
  slot: EncounterSlot;
  onBuyOffer: (slotId: string, offer: ShopStockOffer) => void;
  onDismiss: (slotId: string) => void;
  onBack: () => void;
}

const RARITY_BADGE_MAP: Record<ItemRarity, { label: string; cls: string }> = {
  common: { label: 'Common', cls: 'hg-badge hg-badge-muted' },
  uncommon: { label: 'Uncommon', cls: 'hg-badge hg-badge-emerald' },
  rare: { label: 'Rare', cls: 'hg-badge hg-badge-cyan' },
  epic: { label: 'Epic', cls: 'hg-badge hg-badge-amber' },
  legendary: { label: 'Legendary', cls: 'hg-badge hg-badge-red' },
};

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
  if (scarId) return { appearance: { ...base, scarStyle: scarId }, isAura: false };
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

function HoodedMerchantIcon() {
  return (
    <svg
      width={52}
      height={48}
      viewBox="0 0 64 60"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Wandering Merchant"
      data-visual="wandering-merchant-svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <path d="M10 54 L18 28 Q32 22 46 28 L54 54 Z" fill="#78350f" stroke="#0b0e14" strokeWidth="3" strokeLinejoin="round" />
      <path d="M18 28 C18 10, 46 10, 46 28 L42 36 H22 Z" fill="#92400e" stroke="#0b0e14" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="32" cy="28" rx="9" ry="7" fill="#0b0e14" />
      <circle cx="28.5" cy="27.5" r="2.2" fill="#facc15" />
      <circle cx="35.5" cy="27.5" r="2.2" fill="#facc15" />
      <path d="M22 36 L32 42 L42 36" fill="none" stroke="#f59e0b" strokeWidth="2.8" strokeLinejoin="round" />
      <rect x="44" y="34" width="12" height="16" rx="4" fill="#d97706" stroke="#0b0e14" strokeWidth="2.4" />
      <circle cx="50" cy="42" r="2.5" fill="#fef08a" />
    </svg>
  );
}

export const WanderingMerchantPage: React.FC<WanderingMerchantPageProps> = ({
  fighter,
  slot,
  onBuyOffer,
  onDismiss,
  onBack,
}) => {
  const [previewOffer, setPreviewOffer] = useState<ShopStockOffer | null>(null);
  const [previewEquipmentId, setPreviewEquipmentId] = useState<string | null>(null);
  const merchant = slot.merchant;
  const isFrost = fighter.lineage === 'frost';
  const attrLevels = useMemo(() => getAttributeLevels(fighter.attributes), [fighter.attributes]);

  const previewMeta = useMemo(() => {
    if (!previewOffer) return { appearance: fighter.appearance, isAura: false };
    return applyOfferPreview(fighter.appearance, previewOffer);
  }, [fighter.appearance, previewOffer]);

  if (!merchant) return null;

  const previewLabel = previewEquipmentId
    ? getEquipmentById(previewEquipmentId)?.name ?? null
    : previewOffer?.name ?? null;

  const equipmentOffers = merchant.offers.filter((o) => o.kind === 'equipment');
  const cosmeticOffers = merchant.offers.filter((o) => o.kind === 'cosmetic');
  const beanOffers = merchant.offers.filter((o) => o.kind === 'bean');

  const renderPriceRow = (offer: ShopStockOffer) => {
    const price = getDiscountedPrice(offer.basePriceZeni, isFrost);
    return (
      <span className="hg-badge hg-badge-amber font-mono">
        <Coins size={11} />
        {price.toLocaleString()}z
        {isFrost && offer.basePriceZeni !== price && (
          <span style={{ textDecoration: 'line-through', opacity: 0.65, marginLeft: 4 }}>
            {offer.basePriceZeni.toLocaleString()}
          </span>
        )}
      </span>
    );
  };

  return (
    <div className="hg-col" style={{ gap: 14 }}>
      {/* Dedicated Wandering Merchant Header */}
      <section className="hg-panel">
        <div className="hg-between" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div className="hg-row" style={{ gap: 12 }}>
            <button
              type="button"
              className="hg-btn-icon"
              aria-label="Back to Radar"
              onClick={onBack}
            >
              <ArrowLeft size={17} />
            </button>
            <div>
              <div className="hg-section-kicker">Wandering Merchant</div>
              <h1 className="hg-panel-title" style={{ fontSize: '1.35rem', marginTop: 2 }}>
                <ShoppingBag size={20} color="#fbbf24" />
                {merchant.name}
              </h1>
            </div>
            <HoodedMerchantIcon />
          </div>

          <div className="hg-row-wrap" style={{ gap: 8 }}>
            {isFrost && (
              <span className="hg-badge hg-badge-cyan">
                <Sparkles size={11} /> Frost -15% Discount Active
              </span>
            )}
            <button
              type="button"
              className="hg-btn hg-btn-ghost hg-btn-sm"
              onClick={() => onDismiss(slot.id)}
            >
              Dismiss Merchant
            </button>
          </div>
        </div>
      </section>

      {/* Main Split: Compact Pinned Preview + Merchant Stock */}
      <div className="creator-split">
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

        <div className="hg-col creator-options-panel" style={{ gap: 14 }}>
          {equipmentOffers.length > 0 && (
            <section className="hg-panel hg-col" style={{ gap: 10 }}>
              <div className="hg-between">
                <h2 className="hg-panel-title" style={{ fontSize: '1.05rem' }}>
                  Active Equipment
                </h2>
                <span className="font-mono hg-text-xs hg-muted">
                  {equipmentOffers.length} Offer{equipmentOffers.length === 1 ? '' : 's'}
                </span>
              </div>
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
                            {eq && <span className="hg-badge hg-badge-muted">{eq.archetype.toUpperCase()}</span>}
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
                            <div className="font-display" style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                              {offer.name}
                            </div>
                            {eq && (
                              <div className="font-mono hg-text-xs" style={{ color: gateMet ? 'var(--text-muted)' : '#fca5a5' }}>
                                {!gateMet && <Lock size={10} style={{ verticalAlign: -1, marginRight: 3 }} />}
                                {getEquipmentGateLabel(eq)}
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
                          <p className="hg-text-xs hg-secondary" style={{ margin: 0 }}>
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
                            onBuyOffer(slot.id, offer);
                            if (isPreviewing) setPreviewEquipmentId(null);
                          }}
                          className={`hg-btn hg-btn-sm ${offer.purchased ? 'hg-btn-emerald' : 'hg-btn-primary'}`}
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
            </section>
          )}

          {cosmeticOffers.length > 0 && (
            <section className="hg-panel hg-col" style={{ gap: 10 }}>
              <div className="hg-between">
                <h2 className="hg-panel-title" style={{ fontSize: '1.05rem' }}>
                  Cosmetics &amp; Styles
                </h2>
                <span className="font-mono hg-text-xs hg-muted">
                  {cosmeticOffers.length} Offer{cosmeticOffers.length === 1 ? '' : 's'}
                </span>
              </div>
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
                  const thumbKind = scarId ? 'scar' : item?.slot === 'aura' ? 'aura' : 'cosmetic';
                  const typeLabel = scarId ? 'Face Scar' : item?.slot === 'aura' ? 'Aura Preset' : 'Cosmetic Armor';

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
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 10,
                        opacity: offer.purchased ? 0.72 : 1,
                      }}
                    >
                      <div className="hg-col" style={{ gap: 6 }}>
                        <div className="hg-between" style={{ flexWrap: 'wrap', gap: 6 }}>
                          <span className={rarity.cls}>{rarity.label}</span>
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
                            <div className="font-display" style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                              {offer.name}
                            </div>
                            <div className="hg-text-xs hg-muted">{typeLabel}</div>
                          </div>
                        </div>
                        {(scarStyle?.description ?? item?.description) && (
                          <p className="hg-text-xs hg-secondary" style={{ margin: 0 }}>
                            {scarStyle?.description ?? item?.description}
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
                          className={`hg-btn hg-btn-sm ${isPreviewing ? 'hg-btn-cyan' : 'hg-btn-ghost'}`}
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
                            onBuyOffer(slot.id, offer);
                            if (isPreviewing) setPreviewOffer(null);
                          }}
                          className={`hg-btn hg-btn-sm ${offer.purchased ? 'hg-btn-emerald' : 'hg-btn-primary'}`}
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
            </section>
          )}

          {beanOffers.length > 0 && (
            <section className="hg-panel hg-col" style={{ gap: 10 }}>
              <h2 className="hg-panel-title" style={{ fontSize: '1.05rem' }}>
                Rare Supply
              </h2>
              {beanOffers.map((offer) => {
                const price = getDiscountedPrice(offer.basePriceZeni, isFrost);
                const canAfford = fighter.zeni >= price;
                return (
                  <div
                    key={offer.slotId}
                    className="hg-between"
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: `2px solid ${offer.purchased ? '#10b981' : '#f59e0b'}`,
                      background: 'rgba(16, 185, 129, 0.08)',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <div className="hg-row" style={{ gap: 10 }}>
                      <RewardThumbnailSVG kind="bean" rarity="legendary" size={40} />
                      <div>
                        <div className="font-display" style={{ fontWeight: 700 }}>{offer.name}</div>
                        <div className="hg-text-xs hg-muted">Freezes decay for +24h (max 3 stacks)</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={offer.purchased || !canAfford}
                      onClick={() => onBuyOffer(slot.id, offer)}
                      className={`hg-btn hg-btn-sm ${offer.purchased ? 'hg-btn-emerald' : 'hg-btn-primary'}`}
                    >
                      {offer.purchased ? 'Purchased' : `Buy · ${price.toLocaleString()}z`}
                    </button>
                  </div>
                );
              })}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
