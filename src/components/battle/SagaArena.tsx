import React from 'react';
import {
  CheckCircle2,
  Coins,
  Crosshair,
  Flame,
  Lock,
  RotateCcw,
  Shield,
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
    <div className="hg-col" style={{ gap: 20 }}>
      {/* Top Tactical Header & BP Pool */}
      <section
        className="hg-panel"
        style={{
          background:
            'radial-gradient(ellipse 65% 90% at 92% 10%, rgba(245, 158, 11, 0.14), transparent 65%), linear-gradient(180deg, #1b2432 0%, #121924 100%)',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: 16,
            alignItems: 'center',
          }}
        >
          <div className="hg-col" style={{ gap: 6 }}>
            <span className="hg-section-kicker">{SAGA_NAME}</span>
            <h1
              className="font-display"
              style={{
                fontSize: 'clamp(1.45rem, 3.2vw, 2rem)',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--text-primary)',
                lineHeight: 1.08,
              }}
            >
              Boss Saga Arena
            </h1>
            <p className="hg-secondary hg-text-sm" style={{ margin: 0, maxWidth: 520 }}>
              Spend Battle Points banked in the Gravity Chamber to challenge five escalating orbital bosses. First clears unlock exclusive gear, signature moves, and a Recovery Bean.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 10,
            }}
          >
            {/* Banked BP Pool */}
            <div
              style={{
                background: 'rgba(10, 14, 20, 0.9)',
                border: '2px solid var(--ink-hard)',
                borderLeft: '4px solid var(--accent-sky)',
                borderRadius: 8,
                padding: '12px 14px',
              }}
            >
              <div className="hg-between" style={{ marginBottom: 4 }}>
                <span className="hg-text-xs font-mono hg-muted" style={{ letterSpacing: '0.1em' }}>
                  BANKED BP POOL
                </span>
                <Zap size={14} color="var(--accent-sky)" />
              </div>
              <div
                className="scouter-num"
                style={{
                  fontSize: '1.8rem',
                  fontWeight: 800,
                  color: fighter.battlePoints >= MIN_ACTION_BP ? 'var(--accent-sky)' : '#fca5a5',
                  lineHeight: 1.05,
                }}
              >
                {fighter.battlePoints.toLocaleString()}
                <span style={{ fontSize: '0.8rem', marginLeft: 5, color: 'var(--text-muted)' }}>
                  BP
                </span>
              </div>
              <div className="hg-text-xs hg-muted" style={{ marginTop: 4 }}>
                {fighter.battlePoints < MIN_ACTION_BP
                  ? 'Train in the Chamber to earn BP'
                  : 'Spent per turn during duels'}
              </div>
            </div>

            {/* Saga Progress */}
            <div
              style={{
                background: 'rgba(10, 14, 20, 0.9)',
                border: '2px solid var(--ink-hard)',
                borderLeft: '4px solid var(--accent-amber)',
                borderRadius: 8,
                padding: '12px 14px',
              }}
            >
              <div className="hg-between" style={{ marginBottom: 4 }}>
                <span className="hg-text-xs font-mono hg-muted" style={{ letterSpacing: '0.1em' }}>
                  SAGA CLEAR
                </span>
                <Trophy size={14} color="var(--accent-gold)" />
              </div>
              <div
                className="scouter-num"
                style={{
                  fontSize: '1.8rem',
                  fontWeight: 800,
                  color: defeatedCount === totalBosses ? 'var(--accent-emerald-bright)' : 'var(--accent-gold)',
                  lineHeight: 1.05,
                }}
              >
                {defeatedCount}
                <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>
                  {' '}
                  / {totalBosses}
                </span>
              </div>
              <div className="hg-bar-track" style={{ height: 8, marginTop: 7 }}>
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
        </div>
      </section>

      {/* Low BP Advisory */}
      {fighter.battlePoints < MIN_ACTION_BP && (
        <div
          className="rust-banner"
          style={{
            marginBottom: 0,
            background: 'linear-gradient(90deg, #2d1f06 0%, #1c1507 100%)',
            color: '#fde68a',
            borderColor: 'var(--ink-hard)',
          }}
        >
          <div className="hg-row">
            <Zap size={18} color="var(--accent-gold)" />
            <span className="hg-text-sm">
              <strong>Low Battle Points ({fighter.battlePoints} BP).</strong> You need at least {MIN_ACTION_BP} BP to execute a tactical action in a Boss Duel. Log a workout to bank +100 BP.
            </span>
          </div>
        </div>
      )}

      {/* 5-Boss Progression Ladder */}
      <section className="hg-col" style={{ gap: 0 }}>
        {SAGA_BOSSES.map((boss, idx) => {
          const isDefeated = defeatedSet.has(boss.id);
          const prevBoss = idx > 0 ? SAGA_BOSSES[idx - 1] : null;
          const isUnlocked = idx === 0 || (prevBoss ? defeatedSet.has(prevBoss.id) : true);
          const bpReady = fighter.battlePoints >= boss.recommendedBp;
          const lvReady = fighter.level >= boss.recommendedLevel;
          const canEnter = isUnlocked && fighter.battlePoints >= MIN_ACTION_BP;

          return (
            <React.Fragment key={boss.id}>
              {/* Vertical Connector Rail */}
              {idx > 0 && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    paddingLeft: 34,
                    height: 20,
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
                  <span className="hg-text-xs font-mono hg-muted">
                    {isUnlocked ? 'SECTOR UNLOCKED' : 'CLEAR PREVIOUS TARGET'}
                  </span>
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
                {/* Accent Top Strip */}
                <div
                  style={{
                    height: 5,
                    background: isUnlocked ? boss.themeColor : 'var(--border-steel)',
                  }}
                />

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'stretch',
                  }}
                >
                  {/* Boss Scouter Viewport */}
                  <div
                    style={{
                      position: 'relative',
                      flex: '1 1 210px',
                      minHeight: 205,
                      padding: '14px 12px 6px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: isUnlocked
                        ? `radial-gradient(ellipse 70% 65% at 50% 58%, ${boss.themeColor}2b, transparent 74%), linear-gradient(180deg, #101620 0%, #0b0f16 100%)`
                        : 'linear-gradient(180deg, #0f141c 0%, #0a0d12 100%)',
                      borderRight: '2px solid var(--ink-hard)',
                      borderBottom: '1px solid var(--ink-hard)',
                    }}
                  >
                    <div
                      className="hg-between"
                      style={{
                        position: 'absolute',
                        top: 10,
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
                        marginTop: 14,
                        filter: isUnlocked ? 'none' : 'grayscale(1) brightness(0.32)',
                      }}
                    >
                      <BossAvatarSVG bossId={boss.id} size={142} actionState="idle" />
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
                            width: 48,
                            height: 48,
                            borderRadius: '50%',
                            background: '#0f1620',
                            border: '2px solid var(--border-bright)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: 'var(--shadow-ink)',
                          }}
                        >
                          <Lock size={22} color="var(--text-secondary)" />
                        </div>
                      </div>
                    )}

                    {/* Scouter Power Level Footer */}
                    <div
                      className="scouter-num"
                      style={{
                        position: 'absolute',
                        bottom: 8,
                        left: 10,
                        right: 10,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '3px 8px',
                        background: 'rgba(7, 10, 15, 0.88)',
                        border: '1px solid var(--border-steel)',
                        borderRadius: 4,
                        fontSize: '0.72rem',
                        color: isUnlocked ? boss.accentColor : 'var(--text-muted)',
                      }}
                    >
                      <span>SCOUTER PL</span>
                      <strong>{boss.powerLevelDisplay.toLocaleString()}</strong>
                    </div>
                  </div>

                  {/* Boss Details & Rewards */}
                  <div
                    className="hg-col"
                    style={{
                      flex: '999 1 320px',
                      padding: '16px 18px',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div className="hg-col" style={{ gap: 8 }}>
                      <div className="hg-between" style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
                        <div>
                          <div className="hg-text-xs font-mono" style={{ color: boss.accentColor, letterSpacing: '0.1em' }}>
                            {boss.title.toUpperCase()}
                          </div>
                          <h2
                            className="font-display"
                            style={{
                              fontSize: '1.35rem',
                              fontWeight: 700,
                              color: 'var(--text-primary)',
                              textTransform: 'uppercase',
                            }}
                          >
                            {boss.name}
                          </h2>
                        </div>

                        {/* Boss Core Stats */}
                        <div className="hg-row-wrap" style={{ gap: 6 }}>
                          <span className="hg-badge hg-badge-red">HP {boss.maxHp.toLocaleString()}</span>
                          <span className="hg-badge hg-badge-amber">ATK {boss.attack}</span>
                          <span className="hg-badge hg-badge-muted">
                            <Shield size={11} /> DEF {boss.defense}
                          </span>
                        </div>
                      </div>

                      <p className="hg-secondary hg-text-sm" style={{ margin: 0 }}>
                        {boss.description}
                      </p>

                      {/* Readiness Badges */}
                      <div className="hg-row-wrap" style={{ gap: 6 }}>
                        <span className={`hg-badge ${bpReady ? 'hg-badge-emerald' : 'hg-badge-amber'}`}>
                          <Zap size={11} /> REC {boss.recommendedBp} BP
                        </span>
                        <span className="hg-badge hg-badge-cyan">
                          <Flame size={11} /> ~{boss.recommendedWorkouts} Workouts
                        </span>
                        <span className={`hg-badge ${lvReady ? 'hg-badge-emerald' : 'hg-badge-muted'}`}>
                          REC LV {boss.recommendedLevel}
                        </span>
                      </div>
                    </div>

                    {/* Rewards & Action Row */}
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        paddingTop: 10,
                        borderTop: '1px solid var(--border-steel)',
                      }}
                    >
                      <div className="hg-col" style={{ gap: 5, flex: '1 1 260px' }}>
                        <span className="hg-text-xs font-mono hg-muted" style={{ letterSpacing: '0.08em' }}>
                          {isDefeated ? 'REPLAY FARM REWARD (TROPHIES CLAIMED)' : 'FIRST-CLEAR TROPHY DROPS'}
                        </span>
                        <div className="hg-row-wrap" style={{ gap: 6 }}>
                          <span className="hg-badge hg-badge-amber">
                            <Coins size={11} />{' '}
                            {isDefeated
                              ? `${boss.replayZeniReward} Zeni / Replay`
                              : `${boss.zeniReward} Zeni`}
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
                            <span className="hg-badge hg-badge-emerald">
                              +1 Recovery Bean
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ flexShrink: 0 }}>
                        {!isUnlocked ? (
                          <button className="hg-btn hg-btn-ghost" disabled>
                            <Lock size={15} /> Defeat {prevBoss?.name || 'Previous Boss'}
                          </button>
                        ) : isDefeated ? (
                          <button
                            className="hg-btn hg-btn-cyan"
                            disabled={!canEnter}
                            onClick={() => onSelectBoss(boss, true)}
                          >
                            <RotateCcw size={15} />
                            {canEnter ? 'Replay Duel' : `Need ${MIN_ACTION_BP}+ BP`}
                          </button>
                        ) : (
                          <button
                            className={boss.order === totalBosses ? 'hg-btn hg-btn-danger' : 'hg-btn hg-btn-primary'}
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

      {/* Battle History Table (Last 8 Duels) */}
      <section className="hg-panel">
        <div className="hg-panel-header">
          <div className="hg-panel-title">
            <Swords size={17} color="var(--accent-amber)" />
            Battle History
          </div>
          <span className="hg-badge hg-badge-muted">Last {recentLogs.length} Duels</span>
        </div>

        {recentLogs.length === 0 ? (
          <div
            className="hg-secondary hg-text-sm"
            style={{
              padding: '22px 12px',
              textAlign: 'center',
              background: 'var(--bg-input)',
              borderRadius: 8,
              border: '1px dashed var(--border-steel)',
            }}
          >
            No recorded duels yet. Challenge <strong>Pod Recon Radok</strong> once you have banked BP from your workouts.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '0.84rem',
                minWidth: 560,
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
                          idx === recentLogs.length - 1 ? 'none' : '1px solid rgba(44,58,79,0.55)',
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
        )}
      </section>
    </div>
  );
}

export default SagaArena;
