# HouseForge virtual-session migration — source findings

Source inspected: Stage 2 generated Behavior Pack, original `scripts/ots/hotem/ots_placer.js`.

## Verified dependency counts

| Dependency | Occurrences |
|---|---:|
| `block.location` | 92 |
| `block.dimension` | 30 |
| `block.center()` | 30 |
| `block.typeId` | 20 |
| `block.permutation` | 11 |
| `block.setType()` | 7 |
| `block.setPermutation()` | 5 |
| `getBlockFromViewDirection()` | 3 |
| `getEntitiesAtBlockLocation()` | 10 |

## Handler map

- `StructureMenu` (line 509): creates the menu dummy/display and camera context from the table location.
- `playerControlsWithDelay` (line 671): reads the table permutation state while processing joystick movement.
- `handleAccept` (line 950): raycasts for table blocks, resolves table state and display entity, then dispatches select/build/cancel/done.
- `handleBack` (line 1096): raycasts for table blocks and changes the current menu state.
- `handleBuild` (line 1271): uses table center/location, type and permutation state during build setup and lifecycle.
- `handleSelect` (line 2015): uses table center/location, type and permutation state for selection/preview.
- `playerExitInteraction` (line 2743): restores camera/HUD/input and cleans up interaction state.

## Required migration sequence

1. Replace the implicit table-block parameter with a typed session context.
2. Route joystick navigation and accept/back actions through the player's session.
3. Replace table permutation state with explicit session phase/category/selection fields.
4. Replace display-entity lookup by table coordinate with a session-owned entity ID.
5. Replace every table-center/location use with the virtual anchor coordinate helpers.
6. Preserve mega-house plot origin, orientation, bounds and protected-volume behavior.
7. Migrate build completion/cancel/refund/cleanup before removing table assets and recipes.

## Safety boundary

The new `engineering/virtual-build-session.js` is only a session-data foundation. It does not emulate the Minecraft Block API and is not yet imported by `ots_placer.js`. The original table flow remains necessary until all seven migration steps are implemented and tested in Bedrock.

No player-facing items, recipes, blocks, structures, or original scripts were deleted.
