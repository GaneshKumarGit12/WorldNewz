---
name: dvcubie2026-game-management
description: Guidelines and instructions for running, debugging, and maintaining the DVCubie2026 Cube-Merging Snake Arena game in WorldNewzs (worldnewzs.in/games/dvcubie2026). Covers the modular Phaser + React architecture, preserved contracts, design tokens, gameplay rules, server-side score validation, and SignalR/Three.js reference specifications.
---

# DVCubie2026 Snake Arena Architecture

This document is the canonical architecture, rules, and maintenance guide for **DVCubie2026** (`worldnewzs.in/games/dvcubie2026`).

---

## 1. Modular File Map

### Frontend (`worldnewz_UI/src/games/dvcubie2026/`)
- **`DVCubie2026Scene.ts`**: Phaser scene orchestrator (input handling, pointer + keyboard controls, delta-scaled Sprint, throttled React event dispatch, shutdown cleanup).
- **`scene/types.ts`**: Strongly typed `Snake`, `SnakeSegment`, `BoosterType`, `SkinId`, `ArenaRanking`, and Phaser↔React event payloads.
- **`scene/config.ts`**: Arena dimensions, speeds, timers, bot names, booster configs, color tokens, and all 5 cube skins (`default`, `neon`, `gold`, `magma`, `matrix`).
- **`scene/textures.ts`**: Isometric cube (with soft drop shadows and high-contrast 4/8/16 separation), obstacle, and dark-center/stroked-label booster orb texture generators.
- **`scene/spawner.ts`**: Food, obstacle (bounded retries), booster, and safe-distance bot spawn helpers.
- **`scene/snake.ts`**: Snake lifecycle, kinematic trail follow, Y-depth sorting (`setDepth(y)`), glowing player accent ring, 2.5s spawn shield visual, cascade merges, and leak-free collider/tag destruction.
- **`scene/ai.ts`**: Combat-aware bot steering (flee larger / chase equal-or-smaller within 320 px, booster seeking within 250 px, food harvesting, obstacle repulsion within 120 px).
- **`scene/collisions.ts`**: Guarded PVP head-to-head and head-to-body resolution (respecting spawn shields), food & booster pickups (with immediate post-booster cascade merge), and lightweight tweened merge particles.
- **`scene/minimap.ts`**: Camera-fixed bottom-left live Arena Minimap (`setScrollFactor(0)`, responsive on Phaser resize).
- **`GameWrapper.tsx`**: Top-level React container coordinating hooks, font readiness (`Outfit`), Phaser lifecycle, and screen routing.
- **`themes.ts`**: 3 switchable themes (`christmas` default, `newyear2027`, `classic`) + dynamic scoped MUI theme generator (`createArcadeMuiTheme`) ensuring `Outfit` typography across all screens.
- **`components/`**: `IsometricCubeIcon.tsx` (3D cube emblem/shop previews), `FestiveBackdrop.tsx` (GPU-accelerated fairy lights, snowfall & gold starlight), `MilestoneBanner.tsx` (128 / 1K / 1M celebration popups), `ShareModal.tsx` (unified 5-platform Social Share Hub for Facebook, Twitter/X, Pinterest, Instagram, YouTube).
- **`utils/scoreCard.ts`**: 1200×630 HTML5 Canvas HD Festive Score Card PNG generator + share caption builder.
- **`styles.ts`**: Shared arcade design tokens, animations, and reusable MUI `sx` presets.
- **`utils/format.ts`**: `formatCubeValue` (`K` / `M` formatting).
- **`hooks/useGameAudio.ts`**: Single reused `AudioContext` SFX synthesizer + ambient music loop with live ref-backed mute/vibration toggles.
- **`hooks/useGameStorage.ts`**: Typed persistence for all 12 preserved `localStorage` keys (never overwrites header preferences on unmount).
- **`hooks/useLeaderboard.ts`**: Global leaderboard fetching + SignalR `/hubs/leaderboard` subscription + fallback polling with strict unmount cleanup.
- **`screens/`**: `HomeScreen.tsx`, `TutorialScreen.tsx`, `GameplayHud.tsx`, `PauseOverlay.tsx`, `GameOverScreen.tsx`, `VictoryScreen.tsx`, `LeaderboardScreen.tsx`, `ShopScreen.tsx`, `ProfileScreen.tsx`, `SettingsDialog.tsx`.

### Backend (`WorldNewzWebAPI/`)
- **`Controllers/GameController.cs`**: `GET /api/game/leaderboard` and `POST /api/game/score` with strict server-side score validation (accepts `550_000_000` or powers of two in `[2, 536_870_912]`), cache invalidation, and SignalR `UpdateLeaderboard` broadcast.
- **`Hubs/LeaderboardHub.cs`**: Real-time hub mapped at `/hubs/leaderboard`.

---

## 2. Preserved Contracts (Do Not Break)

- **Public Route**: `/games/dvcubie2026`
- **LocalStorage Keys**:
  `dvcubie_sound`, `dvcubie_music`, `dvcubie_vibration`, `dvcubie_coins`, `dvcubie_unlocked_skins`, `dvcubie_equipped_skin`, `dvcubie_tutorial_played`, `dvcubie_submitted_name`, `dvcubie_hide_search`, `dvcubie_hide_badges`, `dvcubie_theme`, `dvcubie_festive_fx`, `dvcubie2026_highscore`, `dvcubie2026_best_ct_ms`, `dvcubie2026_best_name`, `dvcubie2026_achievements`
- **API & SignalR**: `GET /game/leaderboard` (returns `completionTimeMs` & sorts ties by fastest CT), `POST /game/score` (`{ username, points, completionTimeMs? }`), hub `/hubs/leaderboard`, event `UpdateLeaderboard`
- **Window Event**: `dvcubie-settings-changed`
- **Phaser Events**: `score-changed`, `elapsed-time-changed`, `boost-cooldown-changed`, `toast-alert`, `next-cube-changed`, `arena-rankings-updated`, `booster-activated`, `booster-tick`, `booster-deactivated`, `coin-earned`, `cube-merged`, `snake-grown`, `milestone-reached`, `game-over`, `game-completed`

---

## 3. Design Tokens & Visual Identity

| Token | Hex | Use |
|---|---|---|
| `--page` | `#070514` | Fullscreen backdrop |
| `--shell` | `#15112E` | Arcade cabinet & modal panels |
| `--arena` | `#0B0D1C` | Phaser arena floor |
| `--grid` | `#1E2240` | 80 px arena grid |
| `--accent` | `#A855F7` | Player ring, highlights & focus |
| `--best` | `#FBBF24` | Best score & Gold Medal |

- **Typography**: `Outfit` loaded via Google Fonts in `worldnewz_UI/index.html` with `"Inter", sans-serif` fallback. Awaited via `document.fonts.ready` before Phaser creates canvas textures.
- **2.5D Isometric Depth**: Every cube and obstacle includes a soft ground shadow and sorts dynamically by `setDepth(y)`. Player head displays an `#A855F7` ground ring.

---

## 4. Gameplay Mechanics

- **Arena**: 2000×2000 world, 80 px grid, smooth camera follow, 120 food cubes (refilled below 110, weighted `2, 2, 2, 4, 4, 8, 16`), 25 slate blockers, 12 booster orbs, 7 AI bots (`ShadowCube`, `Matrix99`, `AlphaNull`, `Vortex2026`, `BlitzCube`, `NullPoint`, `DeltaV`).
- **Player Spawn & Protection**: Player starts at `(1000, 1000)` as value `4`, speed `130`, with a **2.5-second spawn shield** (immune to PVP damage; still collects food & boosters). Defeated bots respawn after 3 s at least `380 px` from the player with a 2.5 s shield.
- **Score & Next Cube**: Score equals the head cube's value. When the player collects loose food, the pre-rolled **Next Cube** (`2, 4, 8, 16`) is applied (doubling head if equal, otherwise appended and cascade-merged). Bots use the food's own value.
- **Boosters**:
  - `1X`: head `×2`, speed `×1.45` for 10 s
  - `2X`: head `×4`, speed `×1.45` for 10 s
  - `/1`: head `÷2` (min 2), speed `×0.65` for 8 s
  - `/2`: head `÷4` (min 2), speed `×0.65` for 8 s
  - Picking up a booster immediately runs `cascadeMerge` if the new head value matches a tail segment.
- **Controls**:
  - **Pointer / Touch**: Moving the cursor or dragging on touch steers toward `pointer.worldX/worldY` (updated with `updateWorldPoint(camera)` every frame; player stays still until first input). Hold mouse button or mobile Sprint button to sprint (`×1.8` speed, delta-scaled drain/refill).
  - **Keyboard**: `Arrow` keys or `WASD` for 8-way steering, `Space` to sprint. Seamlessly switches between keyboard and pointer based on latest input.
- **PVP Rules**:
  - Head vs Head: larger wins; tie doubles collider and eliminates victim.
  - Head vs Body: larger cuts tail from hit segment onward into loose food; smaller kills attacker; equal doubles attacker and removes hit segment.
- **Victory Condition**: Reaching head value $\ge 500,000,000$ ends the match with a fixed `550M` Champion score. Only a **player** victory updates `dvcubie2026_highscore` and unlocks `gold_medal_merge`.

---

## 5. Multi-Player Reference Architecture (Future SignalR / Three.js)

If transitioning to server-authoritative multiplayer via ASP.NET Core SignalR + React Three Fiber:
- **Client → Server**: `JoinArena { name }`, `Move { x, y }`, `Dash { active }`
- **Server → Client**: `Snapshot (ArenaStateDelta)`, `PlayerSpawned { playerId }`, `PlayerDied { playerId, killerId? }`
- **Three.js Checklist**: Use `<Instances>` / `<Instance>` for cubes, disable antialiasing on mobile, cap `dpr` at `Math.min(window.devicePixelRatio, 2)`, and use an orthographic camera at `position={[40, 50, 40]}` with `zoom={14}`.
