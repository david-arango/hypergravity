import React from 'react';
import {
  CheckCircle2,
  Coins,
  Crosshair,
  Lock,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { BattleLog, FighterProfile, SagaBoss } from '../../types/game';
import { SAGA_BOSSES, SAGA_NAME } from '../../data/sagaBosses';
import { BossAvatarSVG } from './BossAvatarSVG';

export interface SagaArenaProps {
  fighter: FighterProfile;
  battleLogs: BattleLog[];
  onSelectBoss: (boss: SagaBoss, isReplay: boolean) => void;
}

const MIN_ACTION_BP = 18;

export function SagaArena({ fighter, battleLogs, onSelectBoss }: SagaArenaProps) {
  const defeatedSet = new Set(fighter.defeatedBossIds || []);
  const defeatedCount = SAGA_BOSSES.filter((b) => defeatedSet.has(b.id)).length;
  const totalBosses = SAGA_BOSSES.length;
  const progressPct = Math.round((defeatedCount / totalBosses) * 100);

  const recentLogs = [...(battleLogs || [])]
    .sort((a, b) => (b.completedAtMs || 0) - (a.completedAtMs || 0))
    .slice(0, 8);

  return (
    <div className="hg-col" style={{ gap: 16 }}>
      {/* Streamlined Saga Header & Progress */}
      <section
        className="hg-panel"
        style={{
          background:
            'radial-gradient(ellipse 65% 90% at 92% 10%, rgba(245, 158, 11, 0.14), transparent 65%), linear-gradient(180deg, #1b2432 0%, #121924 100%)',
        }}
      >
        <div className="hg-between" style={{ flexWrap: 'wrap', gap: 14 }}>
          <div style={{ flex: '1 1 280px' }}>
            <span className="hg-section-kicker">{SAGA_NAME}</span>
            <h1
              className="font-display"
              style={{
                fontSize: '1.45rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginTop: 2,
              }}
            >
              Boss Sagas
            </h1>
            <p className="hg-secondary hg-text-sm" style={{ margin: '4px 0 0', maxWidth: 520 }}>
              Spend banked Battle Points to challenge escalating orbital bosses. First clears unlock trophy gear, a Signature Move, and +1 Recovery Bean.
            </p>
          </div>

          <div
            style={{
              flex: '0 1 220px',
              minWidth: 190,
              background: 'rgba(10, 14, 20, 0.9)',
              border: '2px solid var(--ink-hard)',
              borderLeft: '4px solid var(--accent-amber)',
              borderRadius: 8,
              padding: '10px 13px',
            }}
          >
            <div className="hg-between" style={{ marginBottom: 4 }}>
              <span className="hg-text-xs font-mono hg-muted" style={{ letterSpacing: '0.08em' }}>
                SAGA PROGRESS
              </span>
              <Trophy size={14} color="var(--accent-gold)" />
            </div>
            <div
              className="scouter-num"
              style={{
                fontSize: '1.5rem',
                fontWeight: 800,
                color:
                  defeatedCount === totalBosses
                    ? 'var(--accent-emerald-bright)'
                    : 'var(--accent-gold)',
                lineHeight: 1.05,
              }}
            >
              {defeatedCount}
              <span style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
                {' '}
                / {totalBosses} Cleared
              </span>
            </div>
            <div className="hg-bar-track" style={{ height: 7, marginTop: 7 }}>
              <div
                className="hg-bar-fill xp"
                style={{
                  width: `${progressPct}%`,
                  background:
                    defeatedCount === totalBosses
                      ? 'linear-gradient(90deg, #059669, #34d399)'
                      : undefined,
                }}
              />
            </div>
          </div>
        </div>

        {fighter.battlePoints < MIN_ACTION_BP && (
          <div
            style={{
              marginTop: 12,
              padding: '8px 12px',
              borderRadius: 6,
              border: '1px solid var(--accent-amber)',
              background: 'rgba(245, 158, 11, 0.12)',
              color: '#fde68a',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Zap size={15} color="var(--accent-gold)" style={{ flexShrink: 0 }} />
            <span className="hg-text-xs">
              <strong>Low Battle Points ({fighter.battlePoints} BP).</strong> At least{' '}
              {MIN_ACTION_BP} BP is required per duel turn—log a valid workout in Gravity Gym to bank +100 BP.
            </span>
          </div>
        )}
      </section>

      {/* 5-Boss Progression Ladder */}
      <section className="hg-col" style={{ gap: 0 }}>
        {SAGA_BOSSES.map((boss, idx) => {
          const isDefeated = defeatedSet.has(boss.id);
          const prevBoss = idx > 0 ? SAGA_BOSSES[idx - 1] : null;
          const isUnlocked = idx === 0 || (prevBoss ? defeatedSet.has(prevBoss.id) : true);
          const bpReady = fighter.battlePoints >= boss.minBpGate;
          const lvReady = fighter.level >= boss.recommendedLevel;
          const canEnter = isUnlocked && fighter.battlePoints >= Math.max(MIN_ACTION_BP, boss.minBpGate);

          return (
            <React.Fragment key={boss.id}>
              {idx > 0 && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    paddingLeft: 28,
                    height: 16,
                  }}
                  aria-hidden="true"
                >
                  <div
                    style={{
                      width: 4,
                      height: '100%',
                      background: isUnlocked ? 'var(--accent-amber)' : 'var(--border-steel)',
                      borderLeft: '1px solid var(--ink-hard)',
                      borderRight: '1px solid var(--ink-hard)',
                    }}
                  />
                </div>
              )}

              <article
                className="hg-panel"
                style={{
                  padding: 0,
                  overflow: 'hidden',
                  borderColor: isDefeated
                    ? '#065f46'
                    : isUnlocked
                    ? 'var(--ink-hard)'
                    : '#1f2937',
                  opacity: isUnlocked ? 1 : 0.72,
                  boxShadow: isUnlocked ? 'var(--shadow-ink)' : '0 2px 0 #040609',
                }}
              >
                <div
                  style={{
                    height: 4,
                    background: isUnlocked ? boss.themeColor : 'var(--border-steel)',
                  }}
                />

                <div className="hg-boss-split">
                  {/* Boss Scouter Viewport */}
                  <div
                    className="hg-boss-viewport"
                    style={{
                      background: isUnlocked
                        ? `radial-gradient(ellipse 70% 65% at 50% 58%, ${boss.themeColor}2b, transparent 74%), linear-gradient(180deg, #101620 0%, #0b0f16 100%)`
                        : 'linear-gradient(180deg, #0f141c 0%, #0a0d12 100%)',
                    }}
                  >
                    <div
                      className="hg-between"
                      style={{
                        position: 'absolute',
                        top: 9,
                        left: 10,
                        right: 10,
                        zIndex: 2,
                      }}
                    >
                      <span
                        className="hg-badge"
                        style={{
                          background: 'rgba(10,14,20,0.88)',
                          color: isUnlocked ? boss.accentColor : 'var(--text-muted)',
                          borderColor: isUnlocked ? boss.themeColor : 'var(--border-steel)',
                        }}
                      >
                        STAGE 0{boss.order}
                      </span>
                      {isDefeated ? (
                        <span className="hg-badge hg-badge-emerald">
                          <CheckCircle2 size={11} /> CLEARED
                        </span>
                      ) : isUnlocked ? (
                        <span className="hg-badge hg-badge-amber">
                          <Crosshair size={11} /> READY
                        </span>
                      ) : (
                        <span className="hg-badge hg-badge-muted">
                          <Lock size={11} /> LOCKED
                        </span>
                      )}
                    </div>

                    <div
                      style={{
                        marginTop: 12,
                        filter: isUnlocked ? 'none' : 'grayscale(1) brightness(0.32)',
                      }}
                    >
                      <BossAvatarSVG bossId={boss.id} size={132} actionState="idle" />
                    </div>

                    {!isUnlocked && (
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: 'rgba(6, 9, 14, 0.35)',
                        }}
                      >
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: '50%',
                            background: '#0f1620',
                            border: '2px solid var(--border-bright)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: 'var(--shadow-ink)',
                          }}
                        >
                          <Lock size={20} color="var(--text-secondary)" />
                        </div>
                      </div>
                    )}

                    <div
                      className="scouter-num"
                      style={{
                        position: 'absolute',
                        bottom: 7,
                        left: 10,
                        right: 10,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '2px 8px',
                        background: 'rgba(7, 10, 15, 0.88)',
                        border: '1px solid var(--border-steel)',
                        borderRadius: 4,
                        fontSize: '0.7rem',
                        color: isUnlocked ? boss.accentColor : 'var(--text-muted)',
                      }}
                    >
                      <span>PL</span>
                      <strong>{boss.powerLevelDisplay.toLocaleString()}</strong>
                    </div>
                  </div>

                  {/* Boss Details & Rewards */}
                  <div className="hg-boss-body">
                    <div className="hg-col" style={{ gap: 6 }}>
                      <div className="hg-between" style={{ flexWrap: 'wrap', alignItems: 'flex-start', gap: 8 }}>
                        <div>
                          <div
                            className="hg-text-xs font-mono"
                            style={{ color: boss.accentColor, letterSpacing: '0.08em' }}
                          >
                            {boss.title.toUpperCase()}
                          </div>
                          <h2
                            className="font-display"
                            style={{
                              fontSize: '1.24rem',
                              fontWeight: 700,
                              color: 'var(--text-primary)',
                              textTransform: 'uppercase',
                            }}
                          >
                            {boss.name}
                          </h2>
                        </div>

                        <div className="hg-row-wrap" style={{ gap: 5 }}>
                          <span className={`hg-badge ${bpReady ? 'hg-badge-emerald' : 'hg-badge-amber'}`}>
                            <Zap size={11} /> Min {boss.minBpGate} BP
                          </span>
                          <span className={`hg-badge ${lvReady ? 'hg-badge-emerald' : 'hg-badge-muted'}`}>
                            Rec Lv {boss.recommendedLevel}
                          </span>
                        </div>
                      </div>

                      <div className="font-mono hg-text-xs hg-muted">
                        HP {Math.round(120 + 14 * boss.attributes.end).toLocaleString()} · STR {boss.attributes.str} · SPD {boss.attributes.spd} · END {boss.attributes.end} · KI {boss.attributes.ki}
                      </div>

                      <p className="hg-secondary hg-text-sm" style={{ margin: 0 }}>
                        {boss.description}
                      </p>
                    </div>

                    {/* Rewards & Action Row */}
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        paddingTop: 10,
                        borderTop: '1px solid var(--border-steel)',
                      }}
                    >
                      <div className="hg-row-wrap" style={{ gap: 5, flex: '1 1 220px' }}>
                        <span className="hg-badge hg-badge-amber">
                          <Coins size={11} />{' '}
                          {isDefeated
                            ? '0 Zeni / Replay'
                            : `${boss.roll1ZeniReward} Zeni (85%)`}
                        </span>
                        <span
                          className={`hg-badge ${isDefeated ? 'hg-badge-emerald' : 'hg-badge-cyan'}`}
                          title={boss.droppedCosmeticName}
                        >
                          <Trophy size={11} /> {boss.droppedCosmeticName}
                          {isDefeated ? ' ✓' : ''}
                        </span>
                        <span
                          className={`hg-badge ${isDefeated ? 'hg-badge-emerald' : 'hg-badge-cyan'}`}
                          title={boss.droppedMoveName}
                        >
                          <Sparkles size={11} /> {boss.droppedMoveName}
                          {isDefeated ? ' ✓' : ''}
                        </span>
                        {!isDefeated && (
                          <span className="hg-badge hg-badge-emerald">+1 Bean</span>
                        )}
                      </div>

                      <div style={{ flexShrink: 0 }}>
                        {!isUnlocked ? (
                          <button type="button" className="hg-btn hg-btn-ghost" disabled>
                            <Lock size={15} /> Locked
                          </button>
                        ) : isDefeated ? (
                          <button
                            type="button"
                            className="hg-btn hg-btn-cyan"
                            disabled={!canEnter}
                            onClick={() => onSelectBoss(boss, true)}
                          >
                            <RotateCcw size={15} />
                            {canEnter ? 'Replay Duel' : `Need ${MIN_ACTION_BP}+ BP`}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={
                              boss.order === totalBosses
                                ? 'hg-btn hg-btn-danger'
                                : 'hg-btn hg-btn-primary'
                            }
                            disabled={!canEnter}
                            onClick={() => onSelectBoss(boss, false)}
                          >
                            <Swords size={16} />
                            {canEnter ? 'Engage Duel' : `Need ${MIN_ACTION_BP}+ BP`}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </React.Fragment>
          );
        })}
      </section>

      {/* Responsive Battle History (Stacked Cards on Mobile, Table on Desktop) */}
      <section className="hg-panel">
        <div className="hg-panel-header">
          <div className="hg-panel-title">
            <Swords size={17} color="var(--accent-amber)" />
            Battle History
          </div>
          {recentLogs.length > 0 && (
            <span className="hg-badge hg-badge-muted">Last {recentLogs.length}</span>
          )}
        </div>

        {recentLogs.length === 0 ? (
          <div
            className="hg-secondary hg-text-sm"
            style={{
              padding: '18px 12px',
              textAlign: 'center',
              background: 'var(--bg-input)',
              borderRadius: 8,
              border: '1px dashed var(--border-steel)',
            }}
          >
            No recorded duels yet. Challenge <strong>Pod Recon Radok</strong> once you bank Battle Points from a workout.
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards (<640px) */}
            <div className="hg-mobile-list">
              {recentLogs.map((log, idx) => {
                const badgeClass =
                  log.outcome === 'victory'
                    ? 'hg-badge-emerald'
                    : log.outcome === 'defeat'
                    ? 'hg-badge-red'
                    : 'hg-badge-muted';
                const dateLabel = log.completedAtMs
                  ? new Date(log.completedAtMs).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })
                  : '—';
                return (
                  <div
                    key={log.id || `${log.bossId}-${log.completedAtMs}-${idx}`}
                    style={{
                      background: 'var(--bg-input)',
                      border: '2px solid var(--ink-hard)',
                      borderRadius: 8,
                      padding: '10px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                    }}
                  >
                    <div className="hg-between">
                      <strong className="font-display" style={{ fontSize: '0.95rem' }}>
                        {log.bossName}
                      </strong>
                      <span className={`hg-badge ${badgeClass}`}>
                        {log.outcome.toUpperCase()}
                      </span>
                    </div>
                    <div className="hg-between font-mono hg-text-xs hg-muted">
                      <span>
                        {dateLabel} · {log.isReplay ? 'Replay' : 'Saga'} · {log.turnsTaken}T
                      </span>
                      <span>
                        <span style={{ color: 'var(--accent-sky)' }}>-{log.bpSpent} BP</span>
                        {log.zeniEarned > 0 && (
                          <span style={{ color: 'var(--accent-gold)', marginLeft: 8 }}>
                            +{log.zeniEarned} Zeni
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>=640px) */}
            <div className="hg-desktop-table">
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.84rem',
                }}
              >
                <thead>
                  <tr
                    className="font-mono hg-muted hg-text-xs"
                    style={{
                      textAlign: 'left',
                      borderBottom: '1px solid var(--border-steel)',
                      textTransform: 'uppercase',
                    }}
                  >
                    <th style={{ padding: '8px 10px' }}>Target</th>
                    <th style={{ padding: '8px 10px' }}>Mode</th>
                    <th style={{ padding: '8px 10px' }}>Result</th>
                    <th style={{ padding: '8px 10px' }}>Turns</th>
                    <th style={{ padding: '8px 10px' }}>BP Spent</th>
                    <th style={{ padding: '8px 10px' }}>Zeni</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLogs.map((log, idx) => {
                    const badgeClass =
                      log.outcome === 'victory'
                        ? 'hg-badge-emerald'
                        : log.outcome === 'defeat'
                        ? 'hg-badge-red'
                        : 'hg-badge-muted';
                    const dateLabel = log.completedAtMs
                      ? new Date(log.completedAtMs).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })
                      : '—';
                    return (
                      <tr
                        key={log.id || `${log.bossId}-${log.completedAtMs}-${idx}`}
                        style={{
                          borderBottom:
                            idx === recentLogs.length - 1
                              ? 'none'
                              : '1px solid rgba(44,58,79,0.55)',
                        }}
                      >
                        <td style={{ padding: '10px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {log.bossName}
                        </td>
                        <td style={{ padding: '10px' }}>
                          <span className="hg-badge hg-badge-muted">
                            {log.isReplay ? 'REPLAY' : 'SAGA'}
                          </span>
                        </td>
                        <td style={{ padding: '10px' }}>
                          <span className={`hg-badge ${badgeClass}`}>
                            {log.outcome.toUpperCase()}
                          </span>
                        </td>
                        <td className="scouter-num" style={{ padding: '10px' }}>
                          {log.turnsTaken}
                        </td>
                        <td className="scouter-num" style={{ padding: '10px', color: 'var(--accent-sky)' }}>
                          -{log.bpSpent} BP
                        </td>
                        <td className="scouter-num" style={{ padding: '10px', color: 'var(--accent-gold)' }}>
                          {log.zeniEarned > 0 ? `+${log.zeniEarned}` : '0'}
                        </td>
                        <td
                          className="font-mono hg-muted hg-text-xs"
                          style={{ padding: '10px', textAlign: 'right' }}
                        >
                          {dateLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default SagaArena;
