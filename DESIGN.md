---
version: alpha
name: HyperGravity
description: Mobile-first 90s cel-shaded anime martial arts workout RPG PWA with a dark tactical Scouter and Capsule HUD.
colors:
  primary: "{colors.accent-amber}"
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
    fontWeight: 700
    letterSpacing: 0.02em
  heading-lg:
    fontFamily: Chakra Petch
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: 0.03em
  heading-md:
    fontFamily: Chakra Petch
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: 0.04em
  body:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.45
  input:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.35
  mono:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1.3
  kicker:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: 0.12em
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  base: 16px
  lg: 24px
  xl: 32px
  tap-min: 44px
  topbar-height: 56px
  nav-height: 64px
  rail-width: 88px
rounded:
  sm: 6px
  md: 10px
  lg: 14px
  pill: 9999px
motion:
  press-feedback:
    duration: 100ms
    delay: 0ms
    timingFunction: cubic-bezier(0.23, 1, 0.32, 1)
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.23, 1, 0.32, 1)
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  meter-fill:
    duration: 320ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
components:
  app-shell:
    backgroundColor: "{colors.bg-void}"
    textColor: "{colors.text-primary}"
  nav-bar:
    backgroundColor: "{colors.bg-carbon}"
    textColor: "{colors.text-muted}"
    typography: "{typography.display}"
    height: "{spacing.nav-height}"
  nav-item-active:
    backgroundColor: "{colors.bg-carbon}"
    textColor: "{colors.accent-gold}"
    typography: "{typography.display}"
  panel:
    backgroundColor: "{colors.bg-panel}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: "{spacing.base}"
  panel-divider:
    backgroundColor: "{colors.border-steel}"
    height: 1px
  panel-accent-rule:
    backgroundColor: "{colors.border-bright}"
    height: 2px
  power-readout:
    backgroundColor: "{colors.bg-void}"
    textColor: "{colors.accent-emerald-bright}"
    typography: "{typography.mono}"
    rounded: "{rounded.sm}"
    padding: "{spacing.md}"
  button-primary:
    backgroundColor: "{colors.accent-amber}"
    textColor: "{colors.ink-hard}"
    typography: "{typography.display}"
    rounded: "{rounded.sm}"
    padding: "{spacing.md}"
    height: "{spacing.tap-min}"
  button-cyan:
    backgroundColor: "{colors.accent-cyan}"
    textColor: "{colors.ink-hard}"
    typography: "{typography.display}"
    rounded: "{rounded.sm}"
    padding: "{spacing.md}"
    height: "{spacing.tap-min}"
  button-emerald:
    backgroundColor: "{colors.accent-emerald}"
    textColor: "{colors.ink-hard}"
    typography: "{typography.display}"
    rounded: "{rounded.sm}"
    padding: "{spacing.md}"
    height: "{spacing.tap-min}"
  button-danger:
    backgroundColor: "{colors.accent-vermilion}"
    textColor: "{colors.ink-hard}"
    typography: "{typography.display}"
    rounded: "{rounded.sm}"
    padding: "{spacing.md}"
    height: "{spacing.tap-min}"
  button-ghost:
    backgroundColor: "{colors.bg-panel-elev}"
    textColor: "{colors.text-primary}"
    typography: "{typography.display}"
    rounded: "{rounded.sm}"
    padding: "{spacing.md}"
    height: "{spacing.tap-min}"
  input-field:
    backgroundColor: "{colors.bg-input}"
    textColor: "{colors.text-primary}"
    typography: "{typography.input}"
    rounded: "{rounded.sm}"
    padding: 10px
    height: "{spacing.tap-min}"
  stat-chip-bp:
    backgroundColor: "{colors.bg-panel}"
    textColor: "{colors.accent-sky}"
    typography: "{typography.mono}"
    rounded: "{rounded.sm}"
    padding: 6px
  stat-chip-zeni:
    backgroundColor: "{colors.bg-panel}"
    textColor: "{colors.accent-gold}"
    typography: "{typography.mono}"
    rounded: "{rounded.sm}"
    padding: 6px
  stat-chip-streak:
    backgroundColor: "{colors.bg-panel}"
    textColor: "{colors.accent-orange}"
    typography: "{typography.mono}"
    rounded: "{rounded.sm}"
    padding: 6px
  badge:
    backgroundColor: "{colors.bg-input}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.kicker}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
---

## Overview

HyperGravity is a mobile-first 90s cel-shaded anime martial arts workout RPG Progressive Web App. Its interface pairs a dark tactical Capsule and Scouter HUD with mobile-native one-handed gym ergonomics: every view opens directly inside the active task with one dominant focal point, crisp hard-ink outlines, tabular telemetry, and thumb-friendly controls legible between heavy sets.

## Colors

The interface operates exclusively in a dark tactical theme built on deep slate-void canvases, elevated steel panels, and crisp hard-ink outlines that echo cel-shaded anime linework. Align browser `theme-color` metadata with `{colors.bg-void}` so mobile status bars blend seamlessly into the topbar.

- **Surfaces and borders:** Layer `{colors.bg-panel}` containers above `{colors.bg-void}` and `{colors.bg-carbon}`, sink form controls and data tracks into `{colors.bg-input}`, and reserve `{colors.bg-panel-elev}` for ghost buttons and active hover layers. Frame primary containers, tactile buttons, and fighter stages with `{colors.ink-hard}` borders, using `{colors.border-steel}` for internal dividers and resting input outlines.
- **Text hierarchy:** Set primary titles, active values, and set numbers in `{colors.text-primary}`; supporting copy in `{colors.text-secondary}`; and inactive navigation labels, table headers, and hints in `{colors.text-muted}`.
- **Semantic accents:** Limit each panel to one primary semantic accent driver. Reserve `{colors.accent-amber}` and `{colors.accent-gold}` for the primary CTA, XP progress, Zeni currency, streaks, and focus rings. Use `{colors.accent-cyan}` and `{colors.accent-sky}` for Battle Points (`BP`), Ki energy, and shield-frozen states. Use `{colors.accent-emerald}` and `{colors.accent-emerald-bright}` for Scouter Power Level (`PL`) readouts, prime/valid session states, HP/weekly progress, and Recovery Beans. Reserve `{colors.accent-vermilion}` strictly for Rust decay alerts, boss threat telegraphs, and destructive actions.

## Typography

Three typefaces separate martial display chrome, readable interface prose, and Scouter numeric telemetry:

- **Display (`{typography.display}`):** Apply to headings, wordmarks, panel titles, navigation tabs, toast banners, and buttons. Render buttons, navigation labels, and panel headers in bold uppercase; avoid decorative body italics or stacked uppercase paragraphs.
- **Body and inputs (`{typography.body}`, `{typography.input}`):** Apply to descriptions, helper text, and form controls. Enforce at least `{typography.input}` (`16px`) on all `<input>`, `<select>`, and `<textarea>` elements on touch devices (`@media (pointer: coarse)`) so iOS Safari never auto-zooms the viewport during mid-set entry—never disable pinch-zoom in the viewport meta tag.
- **Monospace (`{typography.mono}`, `{typography.kicker}`):** Apply to Power Level readouts, timers, set tables, resource chips, badges, and concise section kickers. Always enable `font-variant-numeric: tabular-nums` on live counters, clocks, and stat columns to prevent horizontal jitter.

## Layout

Design mobile-first for one-handed portrait gym operation, expanding cleanly into two- and three-column tactical workspaces on wider screens.

- **Viewport and safe areas:** Size the application shell, loading view, and modal backdrops with `100dvh` (`min-height: 100dvh`) rather than `100vh`, paired with `viewport-fit=cover` and `interactive-widget=resizes-content`. Pad sticky headers with `env(safe-area-inset-top, 0px)` and bottom bars/overlays with `env(safe-area-inset-bottom, 0px)`. Disable root pull-to-refresh rubber-banding via `overscroll-behavior-y: none` while applying `overscroll-behavior: contain` to scrollable modals and drawers.
- **Streamlined shell chrome:** Keep the sticky topbar compact (`{spacing.topbar-height}`), showing fighter identity on the left, only essential core currencies (`BP` and `Zeni`, plus an active status alert when Rusty) in the center, and a single compact utility/preferences trigger on the right rather than a crowded row of icon toggles. Anchor the five-tab navigation bar (`{spacing.nav-height}` plus bottom safe-area inset) to the bottom thumb zone below `960px`, transitioning to a fixed `{spacing.rail-width}` left rail at `960px` and above.
- **Single-focus workspaces:** Open every tab on the primary action without introductory lore blocks or duplicate currency banners. Stack the fighter preview stage above controls on phones (keeping mobile preview height compact so customization and shop items remain visible without excessive scrolling), and switch to a sticky side-by-side split on desktop (`900px+`).
- **Fixed overlays:** Anchor floating bars (rest timer, toasts) above `{spacing.nav-height}` plus `env(safe-area-inset-bottom, 0px)` on mobile and drop them to `{spacing.lg}` (`24px`) from the bottom edge at `960px+`. Center fixed overlays with `left: 0; right: 0; margin-inline: auto` rather than `transform: translateX(-50%)` so entrance keyframe transforms never shift horizontal alignment.

## Elevation & Depth

Communicate depth through cel-shaded hard-ink outlines and solid downward offset shadows rather than soft drop-shadow glow.

- **Tactile panels and controls:** Pair `2px` `{colors.ink-hard}` borders with crisp downward ink shadows (`0 3px 0` on buttons, `0 4px 0` on panels, `0 7px 0` on hero fighter stages). Compress buttons downward (`translateY(2px)` with `0 1px 0` shadow) immediately on `:active` press; gate upward hover lift (`translateY(-1px)`) strictly behind `@media (hover: hover) and (pointer: fine)` so touch taps never stick in a hovered state.
- **Floating layers:** Separate active workout headers, floating rest timers, toasts, and modal dialogs from underlying panels using `{colors.ink-hard}` frames, `{colors.border-steel}` outer rings, and dark backdrop blur on modal overlays.

## Shapes

Use `{rounded.sm}` for buttons, inputs, stat chips, and badges; `{rounded.md}` for tactical panels and list cards; `{rounded.lg}` for hero fighter stages and modal dialogs; and `{rounded.pill}` for notification dots and beam ribbons. Reserve chamfered polygon clips selectively for special callout containers, and never mix soft pill buttons with rectangular HUD controls in the same action row.

## Motion & Micro-interaction

Prioritize instant tactile responsiveness during workouts and save expressive animation for combat impacts and progression milestones.

- **Frequency discipline:** High-frequency gym interactions—typing weight/reps, completing sets, cycling set tags, switching category filters—use `{motion.press-feedback}` (`100ms`) or `{motion.state-change}` (`150ms`) with zero entrance delay. Reserve `{motion.surface-enter}` (`240ms`, starting from `scale(0.95)` and `opacity: 0`, never `scale(0)`) for modals, drawers, and floating bars, and reserve celebratory choreography for workout completion and Boss Duels.
- **Touch platform hygiene:** Apply `-webkit-tap-highlight-color: transparent` alongside `:active` states, `touch-action: manipulation` on all interactive controls to remove tap delay, `touch-action: pan-x` on horizontal filter strips, and `user-select: none` on buttons, tabs, and badges (never on `body` or copyable data).
- **Compositor & reduced-motion rules:** Animate explicit properties (`transform`, `opacity`, `border-color`, `background-color`, `box-shadow`, or progress `width` via `{motion.meter-fill}`)—never `transition: all`. Under `@media (prefers-reduced-motion: reduce)`, pause infinite ambient animations (aura pulse, avatar float, lightning flicker) and replace transform entrances or hit shakes with fast opacity changes.

## Voice & Content Strategy

Write interface copy like a clean tactical Scouter readout: immediate, scannable in three seconds, and free of filler.

- **Tone of voice:** Crisp, tactical, and encouraging. Evoke 90s martial-arts training telemetry without verbose lore paragraphs, repetitive instructions, or exclamation-mark clutter.
- **Capitalization:** Use uppercase strictly for compact HUD chrome (panel headers, navigation tabs, buttons, badges, stat codes, and 1–3 word section kickers). Use sentence case for all descriptions, alert details, form placeholders, empty states, and error messages.
- **Canonical terminology:** Use one term per concept across every screen:
  - **Command Deck** (nav: `Deck`), **Gravity Gym** (nav: `Gym`), **Boss Sagas** (nav: `Sagas`), **Capsule Shop** (nav: `Shop`), **Scouter Stats** (nav: `Stats`).
  - **Power Level (`PL`)** for fighter combat rating; **Battle Points (`BP`)** for duel energy (never "Battle Power").
  - **Zeni** for currency; **Recovery Bean** (short: `Bean`) for +24h decay shields.
  - **Prime**, **Shielded**, **Rust Warning**, and **Rust** for consistency states—always paired with their matching semantic badge color.
  - **Working Sets** for non-warmup completed sets (`WK`, `DR`, `FL`).
  - **Signature Moves** (short: `Moves`) for equippable Ki attacks, and canonical catalog names for all boss trophy cosmetics and moves across Sagas, Duels, Shop, and Restyle views.
- **Button and action labels:** Lead with a clear 2–4 word verb phrase naming the outcome (`Start Workout`, `Resume Workout`, `Finish Workout`, `Save Routine`, `Engage Duel`, `Replay Duel`, `Use Bean (+24h)`). Place resource costs compactly beside or inside the action (`Buy · 220 Zeni`, `28 BP · +18 Ki`).
- **Empty, confirmation, and error states:** Empty states state what belongs in the view in one sentence with a single primary action button. Destructive or lossy actions (`Discard`, `Delete`, `Retreat` after spending BP, `Sign Out`) require an explicit confirmation step or separated placement away from primary thumb targets. Errors state what failed and the immediate recovery action.
- **Numbers, dates, and units:** Format large integers with locale thousands separators (`12,000`), multipliers to at most two decimals (`1.25×`), elapsed/rest clocks as `MM:SS` (`H:MM:SS` over an hour), dates as short month + day (`Dec 28`), and respect the user's active weight (`lbs`/`kg`) and distance (`mi`/`km`) preferences everywhere.

## Components

Build all views from the shared tactical primitives rather than one-off inline card chrome:

- **Panels (`{components.panel}`):** Group related controls under a single divided header with an uppercase display title on the left and at most one live status badge or counter on the right. Avoid nesting panels three layers deep.
- **Buttons (`{components.button-primary}`, `{components.button-cyan}`, `{components.button-emerald}`, `{components.button-danger}`, `{components.button-ghost}`):** Guarantee a `{spacing.tap-min}` (`44px`) touch height on primary workflow controls and set-row completion triggers (`36px–40px` minimum on secondary compact chips). Assign semantic variants strictly by function: amber primary for the screen's main forward action, cyan for `BP`/Ki/equip actions, emerald for set/workout completion and Recovery Beans, danger vermilion for confirmed destructive actions or final-boss threats, and ghost for secondary toggles. Every icon-only button requires an explicit `aria-label`.
- **Inputs (`{components.input-field}`):** Render on `{colors.bg-input}` with `{colors.border-steel}` borders that shift to `{colors.accent-amber}` on focus. Pair numeric workout inputs with `inputMode="decimal"` or `inputMode="numeric"`, select-on-focus behavior, and previous-session values as placeholders so sets can be logged in one tap.
- **Badges and stat chips (`{components.badge}`, `{components.stat-chip-bp}`, `{components.stat-chip-zeni}`):** Match badge variant strictly to live state—emerald for `PRIME` / `CLEARED` / `EQUIPPED`, cyan for `SHIELDED` / `OWNED` / `BP`, amber for `RUST WARNING` / `READY` / `ZENI`, red for `RUST` / `ULTIMATE` / `DEFEAT`, and muted for neutral metadata. Never hardcode a positive emerald badge onto a dynamic status readout that can render warning or error states.
- **Immutable vs. editable fields:** In edit modals (such as Fighter Restyle), display immutable attributes like `Lineage` as a locked read-only summary badge rather than rendering an interactive picker whose selection is discarded on save.

## Do's and Don'ts

- Do keep one primary CTA and one dominant focal subject per screen so a lifter mid-workout can act in under three seconds.
- Don't duplicate persistent topbar currencies or settings toggles inside redundant sub-headers unless the panel directly mutates or breaks down that resource.
- Do enforce `16px` minimum input font size on coarse pointers, `44px` primary tap targets, `100dvh` shell sizing, and `env(safe-area-inset-*)` padding on fixed bars.
- Don't leave `:hover` transforms ungated on touch devices, use `100vh` on app shells, or combine `transform: translateX(-50%)` centering with transform keyframe animations on the same element.
- Do derive boss trophy cosmetic and move names from a single canonical catalog source across Saga cards, Duel modals, Shop items, and Wardrobe slots.
- Don't render interactive controls for immutable profile fields or hardcode static semantic badge colors onto dynamic status indicators.
