/// <reference types="vite/client" />
import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Gift,
  Lock,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  BattleLog,
  EncounterSlot,
  EnemyArchetype,
  EnemyModelVariant,
  EnemyTier,
  FighterProfile,
  SagaBoss,
  ShopStockOffer,
} from '../../types/game';
import { SAGA_BOSSES } from '../../data/sagaBosses';
import { getDiscountedPrice } from '../../data/equipmentCatalog';
import { getAttributeLevels } from '../../utils/progressionMath';
import {
  getBattleEntryBpCost,
  MODIFIER_DEFINITIONS,
  validateCombatLoadout,
} from '../../utils/combatEngine';
import { BossAvatarSVG } from './BossAvatarSVG';
import { PROCEDURAL_MODEL_NAMES, ProceduralEnemySVG } from './ProceduralEnemySVG';

export interface RadarHubProps {
  fighter: FighterProfile;
  battleLogs: BattleLog[];
  onStartProceduralEncounter: (slot: EncounterSlot) => void;
  onFleeProceduralEncounter: (slotId: string) => void;
  onBuyMerchantOffer: (slotId: string, offer: ShopStockOffer) => void;
  onDismissMerchant: (slotId: string) => void;
  onOpenLootCache: (slotId: string) => void;
  onSelectBoss: (boss: SagaBoss, isReplay: boolean) => void;
  onOpenDeck: () => void;
}

const RARITY_BADGE: Record<string, string> = {
  common: 'hg-badge-muted',
  uncommon: 'hg-badge-emerald',
  rare: 'hg-badge-cyan',
  epic: 'hg-badge-amber',
  legendary: 'hg-badge-red',
};

export const RadarHub: React.FC<RadarHubProps> = ({
  fighter,
  battleLogs,
  onStartProceduralEncounter,
  onFleeProceduralEncounter,
  onBuyMerchantOffer,
  onDismissMerchant,
  onOpenLootCache,
  onSelectBoss,
  onOpenDeck,
}) => {
  const [openMerchantId, setOpenMerchantId] = useState<string | null>(null);
  const [showDevGallery, setShowDevGallery] = useState(false);
  const [devBanditMode, setDevBanditMode] = useState(false);
  const [devGalleryTier, setDevGalleryTier] = useState<EnemyTier | 'all'>(2);
  const isFrost = fighter.lineage === 'frost';
  const defeatedSet = useMemo(() => new Set(fighter.defeatedBossIds || []), [fighter.defeatedBossIds]);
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

  const activeSlots = useMemo(
    () => (fighter.activeEncounters || []).filter((e) => e.status === 'active'),
    [fighter.activeEncounters]
  );

  const sortedHistory = useMemo(
    () => [...battleLogs].sort((a, b) => (b.completedAtMs || 0) - (a.completedAtMs || 0)).slice(0, 15),
    [battleLogs]
  );

  return (
    <div className="hg-col" style={{ gap: 14 }}>
      {/* Header */}
      <section className="hg-panel">
        <div className="hg-between" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <span className="hg-section-kicker">Weekly Encounters & Orbital Vanguard</span>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 700, textTransform: 'uppercase', marginTop: 2 }}>
              Radar
            </h1>
          </div>
          <div className="hg-row-wrap" style={{ gap: 6 }}>
            <span className="hg-badge hg-badge-cyan">
              <Zap size={12} /> {fighter.battlePoints} BP
            </span>
            <span className="hg-badge hg-badge-amber">
              <Coins size={12} /> {fighter.zeni.toLocaleString()} Zeni
            </span>
            {fighter.prSurgeStacks > 0 && (
              <span className="hg-badge hg-badge-emerald">
                PR Surge ×{fighter.prSurgeStacks} (+{fighter.prSurgeStacks * 50}%)
              </span>
            )}
            {import.meta.env.DEV && (
              <button
                type="button"
                className={`hg-btn hg-btn-sm ${showDevGallery ? 'hg-btn-primary' : 'hg-btn-cyan'}`}
                onClick={() => setShowDevGallery((v) => !v)}
              >
                {showDevGallery ? 'Hide Enemy Gallery' : 'Dev: Enemy Gallery'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* DEV-ONLY PROCEDURAL ENEMY GALLERY */}
      {import.meta.env.DEV && showDevGallery && (
        <section className="hg-panel">
          <div className="hg-between" style={{ flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div>
              <span className="hg-section-kicker">Dev Preview · 4 Archetypes × 4 Models × 4 Tiers (64)</span>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, textTransform: 'uppercase', marginTop: 2 }}>
                Procedural Enemy Gallery
              </h2>
            </div>
            <div className="hg-row-wrap" style={{ gap: 6 }}>
              {(['all', 1, 2, 3, 4] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`hg-btn hg-btn-sm ${devGalleryTier === t ? 'hg-btn-cyan' : 'hg-btn-ghost'}`}
                  onClick={() => setDevGalleryTier(t)}
                >
                  {t === 'all' ? 'All Tiers (64)' : `Tier ${t}`}
                </button>
              ))}
              <button
                type="button"
                className={`hg-btn hg-btn-sm ${devBanditMode ? 'hg-btn-primary' : 'hg-btn-ghost'}`}
                onClick={() => setDevBanditMode((v) => !v)}
              >
                <Skull size={14} /> {devBanditMode ? 'Bandit: ON' : 'Bandit: OFF'}
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 10,
            }}
          >
            {(['bruiser', 'speedster', 'tank', 'ki_caster'] as EnemyArchetype[]).flatMap(
              (archetype) =>
                ([0, 1, 2, 3] as EnemyModelVariant[]).flatMap((variant) => {
                  const tiers: EnemyTier[] =
                    devGalleryTier === 'all' ? [1, 2, 3, 4] : [devGalleryTier];
                  return tiers.map((tier) => (
                    <div
                      key={`${archetype}-${variant}-${tier}`}
                      style={{
                        padding: 10,
                        borderRadius: 10,
                        border: '1px solid var(--border-bright)',
                        background: 'var(--bg-input)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <ProceduralEnemySVG
                        tier={tier}
                        archetype={archetype}
                        variant={variant}
                        isBandit={devBanditMode}
                        size={112}
                      />
                      <div
                        className="font-display"
                        style={{ fontSize: '0.82rem', fontWeight: 700, textAlign: 'center' }}
                      >
                        {PROCEDURAL_MODEL_NAMES[archetype][variant]}
                      </div>
                      <div
                        className="font-mono hg-text-xs hg-muted"
                        style={{ textTransform: 'uppercase' }}
                      >
                        {archetype.replace('_', ' ')} · T{tier} · M{variant + 1}
                      </div>
                    </div>
                  ));
                })
            )}
          </div>
        </section>
      )}

      {/* Deck Lockout Guard */}
      {!loadoutCheck.valid && (
        <section
          className="rust-banner"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <strong className="hg-row" style={{ gap: 6 }}>
              <AlertTriangle size={15} /> Combat Locked — Rusty Equipment/Technique Equipped
            </strong>
            <div className="hg-text-xs" style={{ marginTop: 2 }}>
              {loadoutCheck.errorMessage}
            </div>
          </div>
          <button type="button" className="hg-btn hg-btn-primary hg-btn-sm" onClick={onOpenDeck}>
            Fix Loadout in Deck
          </button>
        </section>
      )}

      {/* ACTIVE ENCOUNTERS */}
      <section className="hg-panel">
        <div className="hg-panel-header">
          <h2 className="hg-panel-title">
            <Swords size={18} style={{ color: 'var(--accent-gold)' }} />
            Active Weekly Encounters
            <span className="hg-badge hg-badge-muted">{activeSlots.length}</span>
          </h2>
          <span className="font-mono hg-text-xs hg-muted">Resets Mon 00:00</span>
        </div>

        {activeSlots.length === 0 ? (
          <div
            className="hg-text-sm hg-muted"
            style={{
              padding: '18px 14px',
              textAlign: 'center',
              background: 'var(--bg-input)',
              borderRadius: 8,
              border: '1px solid var(--border-steel)',
            }}
          >
            No active encounters right now. Complete a qualifying workout in Gravity Gym to reveal your next Goal Board slot immediately.
          </div>
        ) : (
          <div className="hg-col" style={{ gap: 10 }}>
            {activeSlots.map((slot) => {
              if (slot.kind === 'cache') {
                return (
                  <div
                    key={slot.id}
                    className="hg-between"
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: '2px solid var(--accent-emerald)',
                      background: 'rgba(16, 185, 129, 0.08)',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <div className="hg-row" style={{ gap: 10 }}>
                      <Gift size={26} color="#34d399" />
                      <div>
                        <span className="hg-badge hg-badge-emerald">Loot Cache · Slot {slot.slotIndex + 1}</span>
                        <div className="font-display" style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: 2 }}>
                          Supply Pod Ready
                        </div>
                        <div className="hg-text-xs hg-secondary">
                          Zeni + Gear/Cosmetic drop + 25% +50 BP + 5% rare Recovery Bean
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="hg-btn hg-btn-emerald"
                      onClick={() => onOpenLootCache(slot.id)}
                    >
                      <Gift size={15} /> Open Cache
                    </button>
                  </div>
                );
              }

              if (slot.kind === 'merchant' && slot.merchant) {
                const merchant = slot.merchant;
                const expanded = openMerchantId === slot.id;
                return (
                  <div
                    key={slot.id}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: '2px solid var(--accent-amber)',
                      background: 'rgba(245, 158, 11, 0.08)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div className="hg-between" style={{ flexWrap: 'wrap', gap: 10 }}>
                      <div className="hg-row" style={{ gap: 10 }}>
                        <ShoppingBag size={24} color="#fbbf24" />
                        <div>
                          <span className="hg-badge hg-badge-amber">
                            Wandering Merchant {isFrost ? '· Frost -15%' : ''}
                          </span>
                          <div className="font-display" style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: 2 }}>
                            {merchant.name}
                          </div>
                          <div className="hg-text-xs hg-secondary">
                            {merchant.offers.filter((o) => !o.purchased).length} offers left · stays open until Dismissed or Monday reset
                          </div>
                        </div>
                      </div>
                      <div className="hg-row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className="hg-btn hg-btn-sm hg-btn-primary"
                          onClick={() => setOpenMerchantId(expanded ? null : slot.id)}
                        >
                          {expanded ? 'Hide Wares' : 'Browse Wares'}
                        </button>
                        <button
                          type="button"
                          className="hg-btn hg-btn-sm hg-btn-ghost"
                          onClick={() => onDismissMerchant(slot.id)}
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="hg-grid-2" style={{ gap: 8 }}>
                        {merchant.offers.map((offer) => {
                          const price = getDiscountedPrice(offer.basePriceZeni, isFrost);
                          const canAfford = fighter.zeni >= price;
                          return (
                            <div
                              key={offer.slotId}
                              style={{
                                padding: 10,
                                borderRadius: 8,
                                background: 'var(--bg-input)',
                                border: `1px solid ${offer.purchased ? 'var(--border-steel)' : 'var(--border-bright)'}`,
                                opacity: offer.purchased ? 0.55 : 1,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 6,
                                justifyContent: 'space-between',
                              }}
                            >
                              <div>
                                <div className="hg-between" style={{ gap: 6 }}>
                                  <span className={`hg-badge ${RARITY_BADGE[offer.rarity] || 'hg-badge-muted'}`}>
                                    {offer.kind === 'bean' ? 'RARE BEAN' : offer.rarity}
                                  </span>
                                  <span className="font-mono hg-text-xs" style={{ color: 'var(--accent-gold)' }}>
                                    {price.toLocaleString()}z
                                    {isFrost && offer.basePriceZeni !== price && (
                                      <span className="hg-muted" style={{ textDecoration: 'line-through', marginLeft: 4 }}>
                                        {offer.basePriceZeni}
                                      </span>
                                    )}
                                  </span>
                                </div>
                                <div className="font-display" style={{ fontWeight: 700, marginTop: 4 }}>
                                  {offer.name}
                                </div>
                                <div className="hg-text-xs hg-muted">
                                  {offer.kind === 'bean'
                                    ? 'Freezes decay for +24h (max 3 stacks)'
                                    : offer.kind === 'equipment'
                                    ? 'Active Equipment'
                                    : 'Cosmetic Armor'}
                                </div>
                              </div>
                              <button
                                type="button"
                                className={`hg-btn hg-btn-sm ${offer.purchased ? 'hg-btn-ghost' : 'hg-btn-primary'}`}
                                disabled={offer.purchased || !canAfford}
                                onClick={() => onBuyMerchantOffer(slot.id, offer)}
                                style={{ width: '100%' }}
                              >
                                {offer.purchased ? 'Purchased' : canAfford ? `Buy · ${price.toLocaleString()}z` : `Need ${price - fighter.zeni}z`}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              if (slot.kind === 'combat' && slot.enemy) {
                const enemy = slot.enemy;
                const entryFee = getBattleEntryBpCost({
                  encounterType: 'procedural',
                  enemyTier: enemy.tier,
                });
                const bpReady = fighter.battlePoints >= entryFee;
                return (
                  <div
                    key={slot.id}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: `2px solid ${enemy.isBandit ? '#ef4444' : 'var(--border-bright)'}`,
                      background: enemy.isBandit ? 'rgba(239, 68, 68, 0.08)' : 'var(--bg-input)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <ProceduralEnemySVG
                      tier={enemy.tier}
                      archetype={enemy.archetype}
                      variant={enemy.modelVariant}
                      isBandit={enemy.isBandit}
                      size={104}
                    />
                    <div style={{ flex: '1 1 220px' }}>
                      <div className="hg-row-wrap" style={{ gap: 5, marginBottom: 4 }}>
                        <span className={`hg-badge ${enemy.isBandit ? 'hg-badge-red' : 'hg-badge-cyan'}`}>
                          {enemy.isBandit ? <Skull size={11} /> : <Swords size={11} />}
                          Tier {enemy.tier} · PL {enemy.powerLevel}
                        </span>
                        <span className={`hg-badge ${bpReady ? 'hg-badge-emerald' : 'hg-badge-red'}`}>
                          Entry: {entryFee} BP · Refund on Win
                        </span>
                        {slot.isPrOverride && (
                          <span className="hg-badge hg-badge-amber">PR Override</span>
                        )}
                        {enemy.modifiers.map((modId) => (
                          <span key={modId} className="hg-badge hg-badge-muted" title={MODIFIER_DEFINITIONS[modId]?.description}>
                            {MODIFIER_DEFINITIONS[modId]?.name || modId}
                          </span>
                        ))}
                      </div>
                      <div className="font-display" style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                        {enemy.name}
                      </div>
                      <div className="font-mono hg-text-xs hg-muted" style={{ marginTop: 2 }}>
                        STR {enemy.attributes.str} · SPD {enemy.attributes.spd} · END {enemy.attributes.end} · KI {enemy.attributes.ki}
                      </div>
                      {enemy.isBandit && (
                        <div className="hg-text-xs" style={{ color: '#fca5a5', marginTop: 4, fontWeight: 600 }}>
                          Bandit Stakes: Win +{enemy.banditPurseZeni} Zeni · Defeat forfeits 100% of current Zeni!
                        </div>
                      )}
                    </div>
                    <div className="hg-col" style={{ gap: 6, minWidth: 132 }}>
                      <button
                        type="button"
                        className="hg-btn hg-btn-primary hg-btn-sm"
                        disabled={!loadoutCheck.valid || !bpReady}
                        onClick={() => onStartProceduralEncounter(slot)}
                      >
                        <Swords size={14} /> {bpReady ? `Fight (${entryFee} BP)` : `Need ${entryFee} BP`}
                      </button>
                      <button
                        type="button"
                        className="hg-btn hg-btn-ghost hg-btn-sm"
                        onClick={() => onFleeProceduralEncounter(slot.id)}
                      >
                        Flee
                      </button>
                    </div>
                  </div>
                );
              }
              return null;
            })}
          </div>
        )}
      </section>

      {/* ORBITAL VANGUARD SAGA */}
      <section className="hg-panel">
        <div className="hg-panel-header">
          <h2 className="hg-panel-title">
            <Trophy size={18} style={{ color: 'var(--accent-gold)' }} />
            Orbital Vanguard Saga
          </h2>
          <span className="font-mono hg-text-xs hg-muted">
            {fighter.defeatedBossIds.length} / {SAGA_BOSSES.length} Cleared
          </span>
        </div>

        <div className="hg-col" style={{ gap: 10 }}>
          {SAGA_BOSSES.map((boss, idx) => {
            const isDefeated = defeatedSet.has(boss.id);
            const prevBoss = idx > 0 ? SAGA_BOSSES[idx - 1] : null;
            const isUnlocked = idx === 0 || (prevBoss ? defeatedSet.has(prevBoss.id) : true);
            const entryFee = getBattleEntryBpCost({
              encounterType: 'saga',
              minBpGate: boss.minBpGate,
              isReplay: isDefeated,
            });
            const bpReady = isDefeated || fighter.battlePoints >= entryFee;
            const canEnter = isUnlocked && bpReady && loadoutCheck.valid;

            return (
              <article
                key={boss.id}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  border: `2px solid ${isDefeated ? '#065f46' : isUnlocked ? 'var(--border-bright)' : 'var(--border-steel)'}`,
                  background: 'var(--bg-input)',
                  opacity: isUnlocked ? 1 : 0.65,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <BossAvatarSVG bossId={boss.id} size={94} actionState="idle" />
                <div style={{ flex: '1 1 240px' }}>
                  <div className="hg-row-wrap" style={{ gap: 5, marginBottom: 3 }}>
                    <span className="hg-badge hg-badge-muted">STAGE 0{boss.order}</span>
                    {isDefeated ? (
                      <span className="hg-badge hg-badge-emerald">
                        <CheckCircle2 size={11} /> CLEARED
                      </span>
                    ) : isUnlocked ? (
                      <span className="hg-badge hg-badge-amber">READY</span>
                    ) : (
                      <span className="hg-badge hg-badge-muted">
                        <Lock size={11} /> LOCKED
                      </span>
                    )}
                    {isDefeated ? (
                      <span className="hg-badge hg-badge-cyan">Free Replay · 0 BP</span>
                    ) : (
                      <span className={`hg-badge ${bpReady ? 'hg-badge-emerald' : 'hg-badge-red'}`}>
                        Entry: {entryFee} BP · No Retreat
                      </span>
                    )}
                    <span className="hg-badge hg-badge-muted">Rec Lv {boss.recommendedLevel}</span>
                  </div>
                  <div className="font-display" style={{ fontWeight: 700, fontSize: '1.14rem' }}>
                    {boss.name} <span className="hg-text-xs hg-muted">({boss.title})</span>
                  </div>
                  <div className="font-mono hg-text-xs hg-muted" style={{ marginTop: 2 }}>
                    STR {boss.attributes.str} · SPD {boss.attributes.spd} · END {boss.attributes.end} · KI {boss.attributes.ki}
                  </div>
                  <div className="hg-row-wrap" style={{ gap: 5, marginTop: 6 }}>
                    {isDefeated ? (
                      <span className="hg-badge hg-badge-muted">
                        Free Replay · 0 BP · 0 Rewards
                      </span>
                    ) : (
                      <>
                        <span className="hg-badge hg-badge-cyan">
                          <Sparkles size={10} /> {boss.droppedMoveName}
                        </span>
                        <span className="hg-badge hg-badge-amber">
                          Roll 1: {boss.roll1ZeniReward}z (85%) / Bean (15%)
                        </span>
                        <span className="hg-badge hg-badge-emerald">
                          Roll 2: 50% {boss.droppedCosmeticName} / 50% Sig Gear
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className={`hg-btn hg-btn-sm ${isDefeated ? 'hg-btn-ghost' : 'hg-btn-primary'}`}
                  disabled={!canEnter}
                  onClick={() => onSelectBoss(boss, isDefeated)}
                >
                  {!isUnlocked
                    ? 'Locked'
                    : isDefeated
                    ? 'Replay (0 BP)'
                    : !bpReady
                    ? `Need ${entryFee} BP`
                    : `Challenge (${entryFee} BP)`}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* UNIFIED BATTLE & ENCOUNTER HISTORY */}
      <section className="hg-panel">
        <div className="hg-panel-header">
          <h2 className="hg-panel-title">Encounter History</h2>
          <span className="font-mono hg-text-xs hg-muted">Last {sortedHistory.length}</span>
        </div>
        {sortedHistory.length === 0 ? (
          <div className="hg-text-xs hg-muted">No battles logged yet.</div>
        ) : (
          <div className="hg-col" style={{ gap: 6 }}>
            {sortedHistory.map((log) => (
              <div
                key={log.id || `${log.bossId}-${log.completedAtMs}`}
                className="hg-between"
                style={{
                  padding: '8px 10px',
                  borderRadius: 6,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-steel)',
                  flexWrap: 'wrap',
                  gap: 6,
                }}
              >
                <div className="hg-row-wrap" style={{ gap: 6 }}>
                  <span
                    className={`hg-badge ${
                      log.outcome === 'victory'
                        ? 'hg-badge-emerald'
                        : log.outcome === 'defeat'
                        ? 'hg-badge-red'
                        : 'hg-badge-muted'
                    }`}
                  >
                    {log.outcome.toUpperCase()}
                  </span>
                  <strong style={{ fontSize: '0.88rem' }}>{log.bossName}</strong>
                  <span className="hg-badge hg-badge-muted">
                    {log.encounterType === 'saga' ? 'Saga' : `T${log.enemyTier || 1}`}
                    {log.isBandit ? ' Bandit' : ''}
                    {log.isReplay ? ' Replay' : ''}
                  </span>
                </div>
                <div className="font-mono hg-text-xs hg-secondary" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span>{log.turnsTaken}t</span>
                  <span>
                    {log.isReplay && log.bpSpent === 0
                      ? 'Free Replay'
                      : log.emboldenedRefund
                      ? 'BP Refunded'
                      : `-${log.bpSpent} BP`}
                  </span>
                  {log.zeniEarned > 0 && <span style={{ color: 'var(--accent-gold)' }}>+{log.zeniEarned}z</span>}
                  {(log.zeniLost || 0) > 0 && <span style={{ color: '#fca5a5' }}>-{log.zeniLost}z</span>}
                  {(log.salvageZeni || 0) > 0 && <span style={{ color: 'var(--accent-sky)' }}>+{log.salvageZeni}z Salvage</span>}
                  {log.recoveryBeanAwarded && <span style={{ color: '#34d399' }}>+1 Bean</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
