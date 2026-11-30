# HouseForge virtual-anchor deep audit

Date: 2026-11-30
Source: `HouseForge-Ultimate-Stage2-Source.zip`, extracted from the Stage 2 source artifact.
Scope: original House Builder `scripts/ots/hotem/ots_placer.js` and the existing virtual-anchor foundation.

## Result

**The current virtual-anchor file is a data facade only. It is not yet wired into the House Builder runtime.** It must not be described as a working table-free implementation.

The Stage 2 launcher still routes the House Builder button to a message instructing players to use the physical Builder Table or Plot Table. Buildmatica Plus is launched directly through `freshMenu(player)`.

## Confirmed source dependencies

The Stage 2 `ots_placer.js` is 3,314 lines / 128,992 characters. Static scan found:

| Usage | Count |
|---|---:|
| `block.location` | 92 |
| `block.dimension` | 30 |
| `block.center()` | 30 |
| `block.typeId` | 20 |
| `block.permutation` | 11 |
| `block.setType()` | 7 |
| `block.setPermutation()` | 5 |
| `getEntitiesAtBlockLocation()` | 10 |
| `getBlockFromViewDirection()` | 3 |

The two table-specific raycasts are in `handleAccept` and `handleBack`. The third raycast belongs to the Hammer tool and must remain a real-world block raycast.

## Runtime call graph

1. `onInteractBuilderTable` / `onInteractPlotTable` resolve the display entity at the physical table coordinate and call `StructureMenu(player, block, dimension, displayEntity)`.
2. `StructureMenu` configures the free camera from `block.location`, starts the joystick loop, and passes the block into `playerControlsWithDelay`.
3. `playerControlsWithDelay` reads `block.permutation.getState(config.stateKey)` to distinguish default, selected, and completed phases.
4. Accept/back handlers raycast for a physical table and resolve its display entity by coordinate.
5. Accept can dispatch to `handleSelect`, `handleBuild`, `handleCancel`, or `handleDone`.
6. Selection/build/cancel/done routines continue using the anchor coordinate and table state after the menu exits. Therefore the session cannot be discarded when the UI closes.
7. `playerExitInteraction` restores camera/HUD/input and removes the menu dummy, but does not complete the selected structure lifecycle.

## Migration blockers

- The current facade does not implement the full Bedrock Block API. It is unsafe to pass it to code that expects a genuine Block.
- `handleAccept` and `handleBack` need player-session lookup rather than table raycasts; the Hammer raycast must not be changed.
- Display entity ownership and coordinate lookup must become session-owned, while retaining the existing display entity's properties and animations.
- Anchor phase/category/slot state must survive UI close, preview, confirm, build, cancel, done, and removal.
- Table-dependent cleanup and protected-volume bookkeeping must be audited before any table blocks, recipes, entities, or assets are deleted.
- Mega-house orientation, marker offsets, plot origins, and protected build volumes must continue to use a stable anchor coordinate.
- Multiple players need independent sessions; disconnect, death, dimension change, script error, and reload need cleanup/recovery paths.

## Safe implementation sequence

1. Add explicit per-player session state and lifecycle transitions, retaining a stable anchor coordinate and display entity reference.
2. Refactor `StructureMenu` and the joystick loop to consume a session context.
3. Replace only the two table raycasts in accept/back with session lookup.
4. Migrate state reads/writes and all post-menu build/preview/cancel/done handlers to session state.
5. Replace coordinate-based display-entity lookup with the session-owned entity.
6. Run automated static checks: no table raycasts in menu controls, no unresolved table-only state access, no session leaks, and unchanged Hammer behavior.
7. Only after Bedrock runtime tests pass, remove player-facing Builder/Plot Table items, recipes, placement components, and obsolete entry points.

## Validation boundary

No gameplay code was modified by this audit. The existing table-based flow remains intact. A packaging pass alone is not evidence of a table-free UI or successful structure placement.
