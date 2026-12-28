---
version: alpha
name: HyperGravity
description: Mobile-first 90s cel-shaded anime martial arts workout RPG PWA with a dark tactical Scouter and Capsule HUD.
colors:
  bg-void: "#0a0e14"
  bg-carbon: "#111720"
  bg-panel: "#171f2b"
  bg-panel-elev: "#1e2838"
  bg-input: "#0e141d"
  ink-hard: "#040609"
  border-steel: "#2c3a4f"
  border-bright: "#425573"
  text-primary: "#f3f6fb"
  text-secondary: "#a8b5c8"
  text-muted: "#728299"
  accent-amber: "#f59e0b"
  accent-gold: "#fbbf24"
  accent-orange: "#f97316"
  accent-vermilion: "#ef4444"
  accent-emerald: "#10b981"
  accent-emerald-bright: "#34d399"
  accent-cyan: "#0ea5e9"
  accent-sky: "#38bdf8"
typography:
  display:
    fontFamily: Chakra Petch
    letterSpacing: 0.02em
  body:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    lineHeight: 1.45
  mono:
    fontFamily: JetBrains Mono
rounded:
  sm: 6px
  md: 10px
  lg: 14px
omitted:
  - section: spacing
    reason: "Global stylesheet defines shell chrome heights rather than a named spacing token scale."
  - section: motion
    reason: "Animations are defined as task-specific CSS keyframes rather than semantic motion tokens."
  - section: components
    reason: "Shared UI primitives use CSS classes and multi-stop gradients rather than a flat component token map."
---

## Overview

HyperGravity is a mobile-first 90s cel-shaded anime martial arts workout RPG Progressive Web App. Its interface uses a dark tactical Capsule and Scouter HUD designed for high-contrast legibility during gym sessions while foregrounding cel-shaded fighter progression, Power Level readouts, and turn-based Boss Saga duels.

## Colors

The interface operates exclusively in a dark tactical theme built on deep slate-void canvases, elevated steel panels, and crisp hard-ink outlines that echo cel-shaded anime linework.

- **Surfaces and borders:** Layer panel surfaces above the void and carbon canvas, recessed inputs beneath panel backgrounds, and elevated surfaces for hover states and ghost actions. Outline primary containers, controls, and avatars with the hard-ink border color, reserving steel borders for internal dividers and inactive form fields.
- **Text hierarchy:** Use primary text for titles, readouts, and active values; secondary text for descriptions and metadata; and muted text for inactive navigation items, column labels, and hints.
- **Semantic accents:** Reserve amber and gold for primary calls to action, XP progression, Zeni currency, streak highlights, and active focus states. Use cyan and sky for Battle Points, Ki energy, and active shield-freeze states. Use emerald for Scouter power readouts, active condition indicators, HP/weekly progress fills, and Recovery Bean items. Use vermilion for Rust decay alerts, destructive actions, and boss threat indicators.

## Typography

Three typefaces divide martial display chrome, body copy, and scouter telemetry:

- **Display:** Apply to headings, brand wordmarks, panel titles, navigation labels, toast notifications, and button labels. Render panel titles, navigation labels, and buttons in uppercase with bold weight for crisp scanability.
- **Body:** Apply as the default font for descriptions, form inputs, workout instructions, and modal prose.
- **Monospace:** Apply to Scouter Power Level values, level indicators, workout timers, set counters, stat tiles, badges, and uppercase section kickers. Enable tabular numerals on numeric telemetry so counters do not shift horizontally as values change.

## Layout

Design mobile-first around a single-column vertical flow that expands into multi-column grids as viewport width increases.

- **Application shell:** Keep the topbar sticky across all authenticated views, displaying brand identity on the left, horizontally scrollable resource chips in the center, and compact utility icon buttons on the right. Anchor primary five-tab navigation to the bottom edge on compact viewports, then transition it into a fixed left navigation rail on desktop viewports while removing bottom shell padding.
- **Workspace grids:** Stack avatar stage and control panels vertically on narrow screens, switching to a side-by-side split on wider viewports with top-aligned columns. Expand card collections progressively from one column on phones to two or three columns on tablet and desktop screens.
- **Fixed overlays:** Position bottom-anchored overlays above the bottom navigation bar on mobile viewports, and lower them near the bottom viewport edge once navigation moves to the left rail on desktop. Center modals inside a scrollable full-viewport backdrop with constrained maximum height.

## Elevation & Depth

Communicate interactive depth through cel-shaded hard borders and crisp downward offset shadows rather than diffuse elevation blurs.

- **Tactile controls and panels:** Pair hard-ink borders with solid downward ink shadows on panels, stat chips, avatar stages, and buttons. On button hover, lift slightly and deepen the downward shadow; on active press, compress downward and shorten the shadow to reinforce tactile click feedback.
- **Modals and floating layers:** Combine blurred dark backdrops and soft lift shadows with hard-ink frames to separate dialogs and toast notifications from the underlying workspace.

## Shapes

Maintain consistent rounded rectangles across the HUD, escalating corner radius from compact inputs and buttons to standard panels and large hero containers such as fighter stages and modals. Use chamfered corner clips selectively for specialized tactical callout containers, and full pill radii for compact notification counters.

## Components

Reuse the shared CSS primitive classes across all tabs and overlays rather than authoring ad-hoc surface chrome:

- **Panels:** Group related controls inside bordered panel containers with a bottom-divided header pairing an uppercase display title on the left and a status badge or summary readout on the right.
- **Buttons:** Use the tactile button primitive for all actions, choosing semantic variants strictly by role—primary amber for the main action, cyan for battle/Ki actions, emerald for recovery or completion actions, danger vermilion for destructive or combat-warning actions, and ghost for secondary or inactive toggles.
- **Badges:** Display status and resource metadata with uppercase monospace badges, matching variant color strictly to semantic state (emerald for active/prime, cyan for shielded/Ki, amber for warning/Zeni/XP, red for Rust/decay/boss drops, and muted for neutral tags).
- **Progress bars:** Frame resource meters inside recessed dark tracks with hard-ink borders, using distinct semantic fills for XP, HP/weekly progress, boss HP, Ki, and Battle Points.
- **Inputs:** Render form fields on the recessed input surface with steel borders that highlight in amber on focus.
- **Toasts and modals:** Present transient feedback in centered fixed toasts above active navigation chrome, and present multi-step editors or reward summaries inside scrollable centered modal dialogs.
