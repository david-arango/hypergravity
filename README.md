# HyperGravity — Anime Martial Arts Workout RPG

<div align="center">

[![CI](https://github.com/david-arango/hypergravity/actions/workflows/ci.yml/badge.svg)](https://github.com/david-arango/hypergravity/actions/workflows/ci.yml)
[![Release Pipeline](https://github.com/david-arango/hypergravity/actions/workflows/release.yml/badge.svg)](https://github.com/david-arango/hypergravity/actions/workflows/release.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0b0e14)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![Firestore](https://img.shields.io/badge/Firestore-Enterprise-FFCA28?logo=firebase&logoColor=0b0e14)
![Cloud Run](https://img.shields.io/badge/Cloud%20Run-Live-4285F4?logo=googlecloud&logoColor=white)

**A mobile-first 90s cel-shaded anime workout RPG Progressive Web App where structured real-world training grows your Power Level, sculpts physique tiers up to Level 50, unlocks infinite transformations past Level 50, and fuels turn-based Boss Saga duels.**

[Live App](https://hypergravity-r7yhdbqlqq-ue.a.run.app) • [Branching Rules](AGENTS.md)

</div>

---

## Overview & Philosophy

Most workout trackers feel like spreadsheets, and most gamified fitness apps collapse once logging gets clunky mid-set. **HyperGravity** fuses a high-contrast, fast gym logger with classic martial arts progression:

- **Visible Physique & Power Evolution**: Create a custom cel-shaded warrior across 5 original lineages and preview evolution from Level 1 through Level 175+ Overdrive forms.
- **Classic RPG Power Curve (Uncapped)**: Level 1 → 2 takes 1 valid workout (`100 XP`), scaling via `round(100 * L^0.54)` (~2 years of consistent 5×/week training to hit Level 100 with an active streak).
- **Consistency & Rust Decay**: Rest days stay safe inside a 72h buffer (84h for Veridian). Skipping training drops your active form, dims your aura into a visible **Rusty / Slumped** state, and drains XP/levels—until a return workout triggers a **Zenkai Comeback Boost (`2.0×` / `2.15×` XP)** back to your peak level.
- **Offline-Resilient Gym Sync**: Signed-in progress caches locally in IndexedDB and syncs automatically via Cloud Firestore when reception returns.

---

## Core Features

| Feature | Description |
|---|---|
| **Modular Paper-Doll Creator** | 5 lineages (*Primal, Terran, Veridian, Cyber, Frost*), masc/fem frames, 12 hairstyles, 6 tops, 6 bottoms, 5 boots, 7 accessories, 6 auras, scars, tails, and an Evolution Preview slider. |
| **Structured Hybrid Tracker** | 36 exercises spanning weighted sets, bodyweight reps, timed holds, and cardio (`lbs/kg` & `mi/km`), 7 starter splits, custom routine builder, auto-filled previous sets, set tags, and music-safe Web Audio rest timers. |
| **Effort & PR XP Engine** | Daily set taper, Epley 1RM PR *Limit Breaker* bonuses, valid session gate (`3+ working sets` or `15m+ cardio`), and daily BP slots cap (1000 workouts/day, indicated as ∞ in UI). |
| **PvE Boss Sagas** | *The Orbital Vanguard Saga* (5 bosses) with sequential unlocks, manual replay, and 60–90s tactical 1v1 duels spending banked **Battle Points (BP)** with telegraphed boss intents and all 5 lineage perks. |
| **Capsule Shop & Cosmetics** | 42 cosmetics + 8 Signature Techniques (3-slot loadout) earned via Zeni, shop purchases, and exclusive Saga Boss trophy drops. |
| **Scouter Analytics** | Power Level history chart, 6-week sets/tonnage bars, PR / 1RM leaderboard, live idle countdown, and Recovery Bean (`+24h` decay freeze). |

---

## Architecture & Tech Stack

```text
┌─────────────────────────────────────────────────────────────┐
│                   React 19 + Vite PWA UI                    │
│  Command Deck • Gravity Gym • Boss Sagas • Capsule Shop     │
│  Scouter Stats • Modular Cel-Shaded SVG Renderer            │
│  Theme: Vanilla CSS Dark Tactical Capsule/Scouter HUD       │
└──────────────────────────────┬──────────────────────────────┘
                               │ Auth-Gated Realtime Snapshots
                               ▼
┌─────────────────────────────────────────────────────────────┐
│            Firebase Auth (Google Sign-In) & SDK             │
│  • Persistent IndexedDB Offline Cache                       │
│  • Owner-Scoped Firestore Security Rules (firestore.rules)  │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│      Cloud Firestore Enterprise (hypergravity-db)           │
│  Collections: fighters / workouts / routines / battles      │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│        Express Static Server (server.js / Node 22)          │
│  • Serves Vite ./dist bundle & /api/health on Google Cloud  │
│    Run (Starter Tier)                                       │
└─────────────────────────────────────────────────────────────┘
```

---

## Project Structure

```text
.
├── .github/workflows/
│   ├── ci.yml                     # Lint rules, Vitest unit tests & production build on dev
│   └── release.yml                # Versioned GitHub Release archive on main
├── public/                        # PWA manifest and app icons
├── src/
│   ├── __tests__/                 # Vitest unit tests for math, decay, rewards & catalogs
│   ├── components/
│   │   ├── analytics/             # ScouterAnalytics SVG charts & decay telemetry
│   │   ├── avatar/                # FighterAvatarSVG, CharacterCreator, CapsuleShop
│   │   ├── battle/                # BossAvatarSVG, SagaArena, BossDuelStage
│   │   └── workout/               # WorkoutHub, ActiveWorkoutSession, RoutineBuilderModal, PowerUpModal
│   ├── data/                      # cosmeticsCatalog, exerciseLibrary, sagaBosses
│   ├── services/                  # firestoreService auth-scoped CRUD & subscriptions
│   ├── styles/                    # Vanilla CSS Scouter HUD design system
│   ├── types/                     # Shared TypeScript contracts
│   ├── utils/                     # progressionMath engine & Web Audio synthesizer
│   ├── App.tsx                    # Main app shell & state orchestration
│   ├── firebase.ts                # Firebase initialization & popup sign-in guard
│   └── main.tsx                   # React entry point
├── AGENTS.md                      # Branching & PR workflow rules
├── firebase-blueprint.json        # Collection schema blueprint
├── firestore.rules                # Owner-scoped O(1) validated security rules
├── server.js                      # Production Express server for Cloud Run
└── version.properties             # Semantic build version source of truth
```

---

## Development & Build Instructions

### Prerequisites
- Node.js 22+
- npm 10+

### Local Commands

```bash
# Install dependencies
npm install

# Run local dev server
npm run dev

# Run unit tests
npm test

# Lint Firestore security rules
npm run lint:rules

# Build production bundle
npm run build

# Start production Express server (serves ./dist on $PORT or 8080)
npm start
```

---

## Continuous Integration & Release Pipeline

The repository mirrors the automated GitHub Actions structure of `base`:

1. **`CI` (`.github/workflows/ci.yml`)**
   - Triggers on every push and pull request targeting `dev` (cancels superseded runs).
   - Runs `npm ci`, `npm run lint:rules`, `npm test`, and `node --check server.js && npm run build` in the required `Unit Tests` job.

2. **`Release Pipeline` (`.github/workflows/release.yml`)**
   - Triggers on merge to `main` (serialized with `cancel-in-progress: false`).
   - Auto-increments `build=` in `version.properties`, syncs `package.json` / `package-lock.json`, runs rules lint, unit tests, server syntax check, and production build.
   - Stages `release-assets/HyperGravity-v<version>.tar.gz`, `release-assets/hypergravity.tar.gz`, `release-assets/firestore.rules`, and `release-assets/SHA256SUMS.txt`.
   - When `RELEASE_DEPLOY_KEY` is configured, commits the version bump to `main` (`[skip ci]`), tags `v<version>`, and syncs the release commit back to `dev`. Without it, tags `HEAD` and emits a notice so GitHub Release publishing still succeeds.
   - Publishes the GitHub Release (`Release v<version>`) with generated release notes and all staged `release-assets/*`.
   - Conditionally releases `firestore.rules` and deploys to Google Cloud Run when deployment credentials are configured (otherwise skips gracefully with a notice).

### Optional Repository Secrets & Variables

| Name | Type | Purpose |
|---|---|---|
| `RELEASE_DEPLOY_KEY` | Secret | SSH deploy key with write access to push version bumps to `main` and sync releases back to `dev` (bypassing branch protection). |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` + `GCP_SERVICE_ACCOUNT` | Secret | Preferred passwordless Workload Identity Federation auth for Cloud Run & Firestore CD. |
| `GCP_SA_KEY` | Secret | Alternative Service Account JSON key for Cloud Run & Firestore CD. |
| `GCP_PROJECT_ID` | Variable | Google Cloud project ID (default: `aqueous-biplane-xtpdm`). |
| `GCP_REGION` | Variable | Cloud Run deployment region (default: `us-east1`). |
| `CLOUD_RUN_SERVICE` | Variable | Cloud Run service name (default: `hypergravity`). |
| `FIRESTORE_DB` | Variable | Named Firestore database ID (default: `hypergravity-db`). |

---

## Contributing & Branching Rules

As defined in [`AGENTS.md`](AGENTS.md):
- **Base integration branch**: `dev`
- **Production release branch**: `main`
- Branch all feature, fix, and chore work from `dev`, and open pull requests targeting `dev` after passing the `Unit Tests` check.
- Direct pushes or merges into `main` are reserved exclusively for approved releases.

---

## License

HyperGravity is developed as an open personal fitness RPG project. All rights reserved.
