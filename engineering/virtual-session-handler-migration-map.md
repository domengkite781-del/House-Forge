# Virtual Session Handler Migration Map

Source audited: Stage 2 House Builder `scripts/ots/hotem/ots_placer.js` (3,313 lines).

This map is based on the actual Stage 2 source artifact. It is a migration checklist, not a claim that the table-free UI has already been implemented.

## Handler dependency map

| Handler | Lines (approx.) | Remaining table dependencies | Migration requirement |
|---|---:|---|---|
| `StructureMenu` | 509–669 | block location/type; table config; camera target; display entity; table-state loop; cleanup | Accept an explicit session/context, own display entity lifecycle, and use session anchor for camera and loop |
| `playerControlsWithDelay` | 671–948 | `block.permutation.getState`, block type | Read explicit session phase and mode; keep the current movement/grid logic |
| `handleAccept` | 950–1094 | table raycast, block state, display lookup, type-based transitions | Route by player session and session-owned display entity; preserve all selected/build/cancel/done branches |
| `handleBack` | 1096–1135 | table raycast, table state, display lookup | Route back navigation through the player's session |
| `handleBuild` | 1271 onward | anchor location/center, table state writes, entity lookup, completion | Convert placement origin/orientation and completion state to explicit session data |
| `handleSelect` | 2015 onward | anchor location/center, table type/permutation writes, table geometry | Move preview, marker offsets, protected bounds and plot origin into session context |
| `handleCancel` | 1595 onward | table location/dimension/state, table removal and restoration | Separate cancellation of a build from deletion of a physical table; preserve refund/cleanup behavior |
| `handleDone` | 2579 onward | table location/center and physical table removal | Complete session and clean display/preview entities without removing a world block |
| `playerExitInteraction` | 2743 onward | display interaction reset and dummy cleanup | End only the UI camera/input layer; do not destroy a selected/build session |
| `structureDirection` | 2661 onward | cardinal direction from block permutation | Read direction from session snapshot |

## Static dependency counts by handler

Counts below are direct textual references in each function body, not inferred runtime calls.

| Handler | location | dimension | center() | typeId | permutation | setType() | setPermutation() | table raycast | display lookup |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| StructureMenu | 4 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| playerControlsWithDelay | 0 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| handleAccept | 1 | 2 | 0 | 2 | 1 | 0 | 0 | 1 | 1 |
| handleBack | 1 | 1 | 0 | 2 | 1 | 0 | 0 | 1 | 1 |
| handleBuild | 10 | 0 | 5 | 2 | 0 | 0 | 1 | 0 | 1 |
| handleSelect | 26 | 1 | 7 | 2 | 0 | 0 | 1 | 0 | 0 |
| handleCancel | 15 | 2 | 5 | 1 | 2 | 5 | 0 | 0 | 1 |
| handleDone | 2 | 1 | 4 | 0 | 0 | 1 | 0 | 0 | 0 |
| playerExitInteraction | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| structureDirection | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 |

## Non-negotiable behavior to preserve

1. The original joystick movement, category grid, slot selection, cost display, matching badges and confirmation behavior.
2. Preview geometry, marker offsets, rotation, mega-house plot origin, protected volume and cleanup.
3. Emerald checks/refunds, concurrent-build lock, ticking areas, progress, build completion and undo/remove.
4. Per-player isolation: one player's session must never read another player's display entity or menu phase.
5. UI exit and build-session exit are different operations. Closing the camera/menu after choosing a structure must not discard the session needed for build/cancel/done.
6. Table removal is a separate final migration step. No table blocks, recipes, guidebook/plushie items, or old assets are removed by this milestone.

## Current state

- `virtual_session_store.js`: per-player state model with validated lifecycle transitions.
- `virtual_anchor_context.js`: data-only anchor context with coordinate helpers.
- Both modules are copied into the Stage 3B source artifact by the Stage 3B workflow.
- The original `ots_placer.js` remains unchanged in Stage 3B.
- The new context is deliberately not a fake Bedrock `Block` and has no `setType` or `setPermutation` methods.
- The Compass House Builder route is not yet connected to the original joystick interface.

## Next engineering sequence

1. Introduce a typed menu context into `StructureMenu` and `playerControlsWithDelay`.
2. Replace accept/back raycasts with the active per-player session lookup.
3. Replace display entity coordinate lookup with the session's display entity id.
4. Convert selection/preview geometry to context coordinates and session direction.
5. Convert build/cancel/done table-state writes and table removal to explicit session transitions and world-safe cleanup.
6. Verify all legacy physical-table flows remain functional during migration.
7. Only after in-game verification, remove player-facing legacy items, recipes and table components.
