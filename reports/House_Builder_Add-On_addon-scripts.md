# Script Inventory — House.Builder.Add-On.addon.mcaddon

Scripts are sorted by likely architectural importance.
Priority is based on filename keywords, not a judgment
that the code is correct or safe.

## `House Builder Add-On BP/scripts/ots/hotem/structures_registry.js`

- Lines: 332
- Bytes: 41288
- Priority score: 3
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: house

## `House Builder Add-On BP/scripts/ots/hotem/main.js`

- Lines: 391
- Bytes: 8858
- Priority score: 2
- Imports: `./dev.js`, `./golem.js`, `./guidebook.js`, `./ots_commands.js`, `./ots_features.js`, `./ots_placer.js`, `./structures_registry.js`, `./village_tick_block.js`
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: `getStructureFromSlot`, `loadStructurePayload`
- Feature keywords: structure, place, build, menu, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/matching_preset.js`

- Lines: 30
- Bytes: 2971
- Priority score: 2
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: house, preset

## `House Builder Add-On BP/scripts/ots/hotem/ots_features.js`

- Lines: 393
- Bytes: 17455
- Priority score: 2
- Imports: `./main.js`, `./vanilla_blocks.js`, `./villager_preset.js`, `@minecraft/server`
- Events: None detected
- API symbols: `BlockPermutation`, `system`, `world`
- Classes: None detected
- Functions: `_placeFloorStructureLoaded`, `_placeStructurePreviewLoaded`, `createPreviewPalette`, `getBlockType`, `placeFloorStructure`, `placeStructurePreview`
- Feature keywords: structure, place, build, job, protect, village, preset, block, rotation, dimension, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_placer.js`

- Lines: 3314
- Bytes: 132902
- Priority score: 2
- Imports: `./main.js`, `./matching_preset.js`, `./ots_core`, `./ots_features`, `./ots_mega_house_tag.js`, `./ots_protect.js`, `./vanilla_blocks`, `@minecraft/server`, `@minecraft/server-ui`
- Events: `entityDie`, `entityHitBlock`, `entityLoad`, `entitySpawn`, `explosion`, `itemUse`, `playerBreakBlock`, `playerButtonInput`, `playerInteractWithBlock`, `playerSpawn`, `scriptEventReceive`, `startup`
- API symbols: `ActionFormData`, `BlockPermutation`, `ItemStack`, `MessageFormData`, `ModalFormData`, `system`, `world`
- Classes: None detected
- Functions: `Handle_beforeOnPlayerPlace`, `Handle_onBreak`, `Handle_onEntityFallOn`, `Handle_onPlace`, `Handle_onPlayerBreak`, `Handle_onPlayerInteract`, `Handle_onRandomTick`, `Handle_onStepOn`, `Handle_onTick`, `StructureMenu`, `acquireBuildSlot`, `afterBuildFinish`, `applyRememberedMenu`, `beforePlaceBuilderTable`, `beforePlacePlotTable`, `canReplace`, `createTickingArea`, `debug_confirm_message`, `debug_message`, `displayGrid`, `emeraldParticle`, `findChickenVillager`, `fireworkTeleport`, `getConfigByBlock`, `getConfigByEntity`, `getSelectedStructure`, `hammerDestroyArea`, `handleAccept`, `handleBack`, `handleBuild`, `handleCancel`, `handleDone`, `handleSelect`, `isBuildFull`, `isHousePlotBuilding`, `loop`, `onBreakBuilderTable`, `onBreakPlotTable`, `onInteractBuilderTable`, `onInteractPlotTable`, `onPlaceBuilderTable`, `onPlacePlotTable`, `placeNextDecor`, `placeNextFloorPart`, `playMenuSound`, `playerControlsWithDelay`, `playerExitInteraction`, `playerInventoryCheck`, `protectDecorLots`, `randomInSphere`, `rejectBuildFull`, `releaseBuildSlot`, `rememberTableMenu`, `removePreviewVillagers`, `removeTickingArea`, `restoreHouseAndCleanup`, `restoreNextFloorPart`, `restoreTable`, `setCameraWhileLoad`, `spawnDecorModel`, `structureDelete`, `structureDirection`, `updateMatchingIcons`, `updateSlotCost`, `warningMessageProtect`
- Feature keywords: structure, place, build, camera, menu, area, protect, village, house, preset, block, rotation, dimension, inventory, preview, animation, sound, permission

## `House Builder Add-On BP/scripts/ots/hotem/ots_protect.js`

- Lines: 138
- Bytes: 4760
- Priority score: 2
- Imports: `./main.js`, `./ots_core.js`, `@minecraft/server`
- Events: None detected
- API symbols: `world`
- Classes: None detected
- Functions: `clearProtectedVolumes`, `findProtectedVolumeAt`, `getStructureBoundingBox`, `isInsideVolume`, `loadProtectedVolumes`, `nextProtectedId`, `recordProtectedBuild`, `removeProtectedVolumeAtTable`, `removeProtectedVolumesByOwner`, `removeProtectedVolumesContaining`, `saveProtectedVolumes`
- Feature keywords: structure, build, protect, house, block, dimension

## `House Builder Add-On BP/scripts/ots/hotem/villager_preset.js`

- Lines: 317
- Bytes: 56686
- Priority score: 2
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: village, house, preset

## `House Builder Add-On BP/scripts/ots/hotem/golem.js`

- Lines: 128
- Bytes: 4196
- Priority score: 1
- Imports: `@minecraft/server`
- Events: `playerPlaceBlock`
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `addV`, `clearAndSpawn`, `handleLine`, `handleT`, `matchLine`, `matchT`, `scale`
- Feature keywords: place, job, village, block, dimension

## `House Builder Add-On BP/scripts/ots/hotem/guidebook.js`

- Lines: 1166
- Bytes: 54566
- Priority score: 1
- Imports: `./ots_protect.js`, `@minecraft/server`, `@minecraft/server-ui`
- Events: `itemUse`, `playerSpawn`
- API symbols: `ActionFormData`, `BlockPermutation`, `ItemStack`, `MessageFormData`, `ModalFormData`, `system`, `world`
- Classes: `FormBuilder`, `FormNavigation`
- Functions: `createItem`, `populateItemLists`
- Feature keywords: structure, build, menu, protect, village, house, block, dimension, inventory, selection, preview, sound, permission

## `House Builder Add-On BP/scripts/ots/hotem/ots_core.js`

- Lines: 815
- Bytes: 34714
- Priority score: 1
- Imports: `./main.js`, `./vanilla_blocks.js`, `@minecraft/server`
- Events: None detected
- API symbols: `BlockPermutation`, `system`, `world`
- Classes: None detected
- Functions: `_placeStructureLoaded`, `divideStructureIntoQuadrants`, `filterRunsByLayer`, `getPermFor`, `nextLayer`, `placeStructure`, `resolveWaterPerm`, `rotateCardinalDirection`, `rotateDirection16`, `rotatePillarAxis`, `rotatePoint`, `rotateStates`
- Feature keywords: structure, place, build, job, stand, village, block, rotation, animation

## `House Builder Add-On BP/scripts/ots/hotem/ots_mega_house_tag.js`

- Lines: 48
- Bytes: 1231
- Priority score: 1
- Imports: `@minecraft/server`
- Events: None detected
- API symbols: `world`
- Classes: None detected
- Functions: `clearMegaHouse`, `getMegaHouse`, `getMegaHouseLocations`, `k`, `load`, `save`, `setMegaHouse`
- Feature keywords: house

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/consite_mega.js`

- Lines: 99
- Bytes: 32958
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/consite_plot.js`

- Lines: 37
- Bytes: 12556
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/consite_single.js`

- Lines: 95
- Bytes: 28888
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_1.js`

- Lines: 59
- Bytes: 9738
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_10.js`

- Lines: 53
- Bytes: 8202
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_11.js`

- Lines: 71
- Bytes: 13631
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_12.js`

- Lines: 67
- Bytes: 22273
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_13.js`

- Lines: 55
- Bytes: 9107
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_14.js`

- Lines: 46
- Bytes: 6712
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_15.js`

- Lines: 42
- Bytes: 5602
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_16.js`

- Lines: 92
- Bytes: 23643
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_17.js`

- Lines: 43
- Bytes: 6998
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_18.js`

- Lines: 41
- Bytes: 6527
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_19.js`

- Lines: 33
- Bytes: 5950
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_2.js`

- Lines: 53
- Bytes: 8776
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_20.js`

- Lines: 43
- Bytes: 13612
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_3.js`

- Lines: 49
- Bytes: 8211
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_4.js`

- Lines: 62
- Bytes: 16106
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_5.js`

- Lines: 69
- Bytes: 15742
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_6.js`

- Lines: 67
- Bytes: 15198
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_7.js`

- Lines: 67
- Bytes: 13318
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_8.js`

- Lines: 89
- Bytes: 27261
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/env_9.js`

- Lines: 62
- Bytes: 9649
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_1.js`

- Lines: 46
- Bytes: 5768
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_10.js`

- Lines: 208
- Bytes: 39810
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_11.js`

- Lines: 131
- Bytes: 26864
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_12.js`

- Lines: 164
- Bytes: 34315
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_13.js`

- Lines: 178
- Bytes: 33618
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_14.js`

- Lines: 182
- Bytes: 39393
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_15.js`

- Lines: 65
- Bytes: 12218
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_16.js`

- Lines: 126
- Bytes: 19292
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_17.js`

- Lines: 142
- Bytes: 25611
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_18.js`

- Lines: 243
- Bytes: 47975
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_19.js`

- Lines: 211
- Bytes: 35391
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_2.js`

- Lines: 44
- Bytes: 5691
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_20.js`

- Lines: 131
- Bytes: 24831
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_21.js`

- Lines: 120
- Bytes: 25334
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_22.js`

- Lines: 198
- Bytes: 38054
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_23.js`

- Lines: 183
- Bytes: 37068
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_24.js`

- Lines: 121
- Bytes: 27872
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_25.js`

- Lines: 39
- Bytes: 7150
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_26.js`

- Lines: 27
- Bytes: 5088
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_27.js`

- Lines: 42
- Bytes: 8051
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_28.js`

- Lines: 40
- Bytes: 7149
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_29.js`

- Lines: 158
- Bytes: 27104
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_3.js`

- Lines: 44
- Bytes: 5354
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_30.js`

- Lines: 140
- Bytes: 24540
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_31.js`

- Lines: 128
- Bytes: 21230
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_32.js`

- Lines: 130
- Bytes: 21279
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_33.js`

- Lines: 127
- Bytes: 21829
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_34.js`

- Lines: 133
- Bytes: 28691
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_35.js`

- Lines: 140
- Bytes: 26354
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_36.js`

- Lines: 129
- Bytes: 24990
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_37.js`

- Lines: 147
- Bytes: 24648
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_38.js`

- Lines: 150
- Bytes: 26328
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_39.js`

- Lines: 130
- Bytes: 21931
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_4.js`

- Lines: 74
- Bytes: 9316
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_40.js`

- Lines: 118
- Bytes: 21081
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_41.js`

- Lines: 129
- Bytes: 28224
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_42.js`

- Lines: 138
- Bytes: 27039
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_43.js`

- Lines: 162
- Bytes: 30757
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_44.js`

- Lines: 135
- Bytes: 26193
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_45.js`

- Lines: 151
- Bytes: 26544
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_46.js`

- Lines: 136
- Bytes: 24198
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_47.js`

- Lines: 161
- Bytes: 26145
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_48.js`

- Lines: 137
- Bytes: 22951
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_5.js`

- Lines: 25
- Bytes: 2400
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_6.js`

- Lines: 38
- Bytes: 4262
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_7.js`

- Lines: 72
- Bytes: 11664
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_8.js`

- Lines: 173
- Bytes: 32687
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/general_9.js`

- Lines: 139
- Bytes: 27171
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_1.js`

- Lines: 319
- Bytes: 75761
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_10.js`

- Lines: 328
- Bytes: 81581
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_11.js`

- Lines: 423
- Bytes: 107195
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_12.js`

- Lines: 395
- Bytes: 101321
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_13.js`

- Lines: 405
- Bytes: 102880
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_14.js`

- Lines: 394
- Bytes: 101997
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_15.js`

- Lines: 368
- Bytes: 95829
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_16.js`

- Lines: 293
- Bytes: 66215
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_17.js`

- Lines: 271
- Bytes: 66177
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_18.js`

- Lines: 326
- Bytes: 69189
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_19.js`

- Lines: 292
- Bytes: 66289
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_2.js`

- Lines: 302
- Bytes: 69943
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_20.js`

- Lines: 307
- Bytes: 66484
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_21.js`

- Lines: 273
- Bytes: 65093
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_22.js`

- Lines: 288
- Bytes: 64777
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_23.js`

- Lines: 269
- Bytes: 61534
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_24.js`

- Lines: 352
- Bytes: 89309
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_25.js`

- Lines: 299
- Bytes: 73743
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_26.js`

- Lines: 337
- Bytes: 75025
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_27.js`

- Lines: 340
- Bytes: 74037
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_28.js`

- Lines: 343
- Bytes: 82247
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_29.js`

- Lines: 345
- Bytes: 80435
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_3.js`

- Lines: 382
- Bytes: 94304
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_30.js`

- Lines: 336
- Bytes: 82766
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_31.js`

- Lines: 379
- Bytes: 84516
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_32.js`

- Lines: 297
- Bytes: 72374
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_33.js`

- Lines: 296
- Bytes: 67654
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_34.js`

- Lines: 355
- Bytes: 79322
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_35.js`

- Lines: 335
- Bytes: 75064
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_36.js`

- Lines: 323
- Bytes: 64072
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_37.js`

- Lines: 340
- Bytes: 73536
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_38.js`

- Lines: 345
- Bytes: 73688
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_39.js`

- Lines: 302
- Bytes: 62112
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_4.js`

- Lines: 407
- Bytes: 101489
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_40.js`

- Lines: 272
- Bytes: 62680
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_41.js`

- Lines: 323
- Bytes: 72785
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_42.js`

- Lines: 370
- Bytes: 82790
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_43.js`

- Lines: 344
- Bytes: 82581
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_44.js`

- Lines: 341
- Bytes: 75468
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_45.js`

- Lines: 384
- Bytes: 89402
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_5.js`

- Lines: 342
- Bytes: 89275
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_6.js`

- Lines: 369
- Bytes: 94112
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_7.js`

- Lines: 380
- Bytes: 94556
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_8.js`

- Lines: 359
- Bytes: 80729
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/house_9.js`

- Lines: 370
- Bytes: 88275
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_floor1.js`

- Lines: 49
- Bytes: 17484
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_floor2.js`

- Lines: 47
- Bytes: 16796
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_floor3.js`

- Lines: 47
- Bytes: 16630
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_floor4.js`

- Lines: 49
- Bytes: 17504
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_1.js`

- Lines: 409
- Bytes: 108486
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_10.js`

- Lines: 399
- Bytes: 117906
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_11.js`

- Lines: 423
- Bytes: 109911
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_12.js`

- Lines: 452
- Bytes: 123426
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_13.js`

- Lines: 291
- Bytes: 83206
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_14.js`

- Lines: 403
- Bytes: 118676
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_15.js`

- Lines: 364
- Bytes: 94021
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_16.js`

- Lines: 509
- Bytes: 140720
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_17.js`

- Lines: 457
- Bytes: 143394
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_18.js`

- Lines: 439
- Bytes: 123319
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_19.js`

- Lines: 355
- Bytes: 112756
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_2.js`

- Lines: 374
- Bytes: 97329
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_20.js`

- Lines: 413
- Bytes: 111095
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_21.js`

- Lines: 412
- Bytes: 111007
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_22.js`

- Lines: 403
- Bytes: 103994
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_23.js`

- Lines: 386
- Bytes: 93985
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_24.js`

- Lines: 427
- Bytes: 107160
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_25.js`

- Lines: 518
- Bytes: 151296
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_26.js`

- Lines: 481
- Bytes: 148100
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_27.js`

- Lines: 437
- Bytes: 131662
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_3.js`

- Lines: 416
- Bytes: 104572
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_4.js`

- Lines: 442
- Bytes: 131770
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_5.js`

- Lines: 479
- Bytes: 126123
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_6.js`

- Lines: 452
- Bytes: 122843
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_7.js`

- Lines: 459
- Bytes: 134750
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_8.js`

- Lines: 454
- Bytes: 132445
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/mega_house_9.js`

- Lines: 489
- Bytes: 143297
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, house, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_decor_1.js`

- Lines: 45
- Bytes: 7008
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_decor_2.js`

- Lines: 16
- Bytes: 3137
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_decor_3.js`

- Lines: 61
- Bytes: 15896
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_decor_4.js`

- Lines: 19
- Bytes: 3865
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_decor_5.js`

- Lines: 24
- Bytes: 5017
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_decor_6.js`

- Lines: 62
- Bytes: 13509
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_floor.js`

- Lines: 38
- Bytes: 12758
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, block, preview

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_g_1.js`

- Lines: 10
- Bytes: 506
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_g_2.js`

- Lines: 169
- Bytes: 59789
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_g_3.js`

- Lines: 117
- Bytes: 40340
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_g_4.js`

- Lines: 139
- Bytes: 58568
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_g_5.js`

- Lines: 117
- Bytes: 48730
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_g_6.js`

- Lines: 171
- Bytes: 79953
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_10_1.js`

- Lines: 183
- Bytes: 44333
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_10_2.js`

- Lines: 178
- Bytes: 39128
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_10_3.js`

- Lines: 261
- Bytes: 61868
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_10_4.js`

- Lines: 230
- Bytes: 49699
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_10_5.js`

- Lines: 107
- Bytes: 25450
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_10_6.js`

- Lines: 228
- Bytes: 50195
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_11_1.js`

- Lines: 205
- Bytes: 47218
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_11_2.js`

- Lines: 184
- Bytes: 40873
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_11_3.js`

- Lines: 257
- Bytes: 56382
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_11_4.js`

- Lines: 233
- Bytes: 55390
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_11_5.js`

- Lines: 121
- Bytes: 24654
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_11_6.js`

- Lines: 212
- Bytes: 48052
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_12_1.js`

- Lines: 167
- Bytes: 39503
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_12_2.js`

- Lines: 249
- Bytes: 55977
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_12_3.js`

- Lines: 180
- Bytes: 42958
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_12_4.js`

- Lines: 228
- Bytes: 52499
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_12_5.js`

- Lines: 107
- Bytes: 24668
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_12_6.js`

- Lines: 237
- Bytes: 55899
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_13_1.js`

- Lines: 208
- Bytes: 48276
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_13_2.js`

- Lines: 259
- Bytes: 54832
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_13_3.js`

- Lines: 184
- Bytes: 40899
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_13_4.js`

- Lines: 226
- Bytes: 57724
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_13_5.js`

- Lines: 189
- Bytes: 34844
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_13_6.js`

- Lines: 170
- Bytes: 45933
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_14_1.js`

- Lines: 231
- Bytes: 48134
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_14_2.js`

- Lines: 302
- Bytes: 65688
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_14_3.js`

- Lines: 184
- Bytes: 43741
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_14_4.js`

- Lines: 197
- Bytes: 48987
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_14_5.js`

- Lines: 230
- Bytes: 63177
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_14_6.js`

- Lines: 192
- Bytes: 43062
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_15_1.js`

- Lines: 288
- Bytes: 60282
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_15_2.js`

- Lines: 186
- Bytes: 42037
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_15_3.js`

- Lines: 209
- Bytes: 46458
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_15_4.js`

- Lines: 288
- Bytes: 63206
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_15_5.js`

- Lines: 162
- Bytes: 45236
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_15_6.js`

- Lines: 305
- Bytes: 63601
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_16_1.js`

- Lines: 252
- Bytes: 55352
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_16_2.js`

- Lines: 190
- Bytes: 41994
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_16_3.js`

- Lines: 154
- Bytes: 35320
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_16_4.js`

- Lines: 249
- Bytes: 51819
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_16_5.js`

- Lines: 135
- Bytes: 37999
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_16_6.js`

- Lines: 234
- Bytes: 49151
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_17_1.js`

- Lines: 196
- Bytes: 40480
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_17_2.js`

- Lines: 262
- Bytes: 63437
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_17_3.js`

- Lines: 185
- Bytes: 40431
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_17_4.js`

- Lines: 183
- Bytes: 52255
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_17_5.js`

- Lines: 93
- Bytes: 23463
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_17_6.js`

- Lines: 248
- Bytes: 55700
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_18_1.js`

- Lines: 175
- Bytes: 39085
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_18_2.js`

- Lines: 261
- Bytes: 59236
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_18_3.js`

- Lines: 169
- Bytes: 39279
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_18_4.js`

- Lines: 178
- Bytes: 49779
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_18_5.js`

- Lines: 124
- Bytes: 33025
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_18_6.js`

- Lines: 247
- Bytes: 54195
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_19_1.js`

- Lines: 169
- Bytes: 41923
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_19_2.js`

- Lines: 213
- Bytes: 46754
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_19_3.js`

- Lines: 200
- Bytes: 43495
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_19_4.js`

- Lines: 220
- Bytes: 53366
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_19_5.js`

- Lines: 91
- Bytes: 27261
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_19_6.js`

- Lines: 260
- Bytes: 56558
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_1_1.js`

- Lines: 263
- Bytes: 59634
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_1_2.js`

- Lines: 168
- Bytes: 41992
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_1_3.js`

- Lines: 224
- Bytes: 50747
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_1_4.js`

- Lines: 187
- Bytes: 42895
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_1_5.js`

- Lines: 164
- Bytes: 38654
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_1_6.js`

- Lines: 214
- Bytes: 48405
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_20_1.js`

- Lines: 182
- Bytes: 37919
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_20_2.js`

- Lines: 277
- Bytes: 58722
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_20_3.js`

- Lines: 178
- Bytes: 42143
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_20_4.js`

- Lines: 167
- Bytes: 44847
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_20_5.js`

- Lines: 75
- Bytes: 18815
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_20_6.js`

- Lines: 241
- Bytes: 55886
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_21_1.js`

- Lines: 152
- Bytes: 35187
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_21_2.js`

- Lines: 277
- Bytes: 55827
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_21_3.js`

- Lines: 192
- Bytes: 39608
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_21_4.js`

- Lines: 217
- Bytes: 47368
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_21_5.js`

- Lines: 62
- Bytes: 19829
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_21_6.js`

- Lines: 181
- Bytes: 44363
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_22_1.js`

- Lines: 196
- Bytes: 36571
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_22_2.js`

- Lines: 186
- Bytes: 42306
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_22_3.js`

- Lines: 258
- Bytes: 48560
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_22_4.js`

- Lines: 225
- Bytes: 45302
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_22_5.js`

- Lines: 102
- Bytes: 27958
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_22_6.js`

- Lines: 145
- Bytes: 27367
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_23_1.js`

- Lines: 142
- Bytes: 33470
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_23_2.js`

- Lines: 202
- Bytes: 42394
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_23_3.js`

- Lines: 207
- Bytes: 42324
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_23_4.js`

- Lines: 229
- Bytes: 43495
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_23_5.js`

- Lines: 112
- Bytes: 29887
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_23_6.js`

- Lines: 192
- Bytes: 38255
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_24_1.js`

- Lines: 211
- Bytes: 40935
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_24_2.js`

- Lines: 214
- Bytes: 46664
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_24_3.js`

- Lines: 212
- Bytes: 45480
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_24_4.js`

- Lines: 179
- Bytes: 37413
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_24_5.js`

- Lines: 49
- Bytes: 19039
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_24_6.js`

- Lines: 204
- Bytes: 43450
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_25_1.js`

- Lines: 179
- Bytes: 36052
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_25_2.js`

- Lines: 299
- Bytes: 68053
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_25_3.js`

- Lines: 181
- Bytes: 40236
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_25_4.js`

- Lines: 262
- Bytes: 51899
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_25_5.js`

- Lines: 103
- Bytes: 26955
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_25_6.js`

- Lines: 204
- Bytes: 52376
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_26_1.js`

- Lines: 198
- Bytes: 46466
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_26_2.js`

- Lines: 276
- Bytes: 62797
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_26_3.js`

- Lines: 228
- Bytes: 51295
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_26_4.js`

- Lines: 265
- Bytes: 69640
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_26_5.js`

- Lines: 122
- Bytes: 33811
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_26_6.js`

- Lines: 315
- Bytes: 70531
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_27_1.js`

- Lines: 215
- Bytes: 43216
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_27_2.js`

- Lines: 283
- Bytes: 67040
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_27_3.js`

- Lines: 164
- Bytes: 37713
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_27_4.js`

- Lines: 206
- Bytes: 50571
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_27_5.js`

- Lines: 103
- Bytes: 27540
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_27_6.js`

- Lines: 261
- Bytes: 60640
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_2_1.js`

- Lines: 220
- Bytes: 48206
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_2_2.js`

- Lines: 214
- Bytes: 48404
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_2_3.js`

- Lines: 247
- Bytes: 60295
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_2_4.js`

- Lines: 144
- Bytes: 32369
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_2_5.js`

- Lines: 137
- Bytes: 32965
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_2_6.js`

- Lines: 259
- Bytes: 58033
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_3_1.js`

- Lines: 268
- Bytes: 55996
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_3_2.js`

- Lines: 214
- Bytes: 49393
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_3_3.js`

- Lines: 258
- Bytes: 55957
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_3_4.js`

- Lines: 203
- Bytes: 43430
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_3_5.js`

- Lines: 99
- Bytes: 27171
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_3_6.js`

- Lines: 273
- Bytes: 62196
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_4_1.js`

- Lines: 177
- Bytes: 41266
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_4_2.js`

- Lines: 170
- Bytes: 33596
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_4_3.js`

- Lines: 292
- Bytes: 71313
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_4_4.js`

- Lines: 240
- Bytes: 59752
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_4_5.js`

- Lines: 135
- Bytes: 27603
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_4_6.js`

- Lines: 211
- Bytes: 53333
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_5_1.js`

- Lines: 191
- Bytes: 41000
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_5_2.js`

- Lines: 211
- Bytes: 54894
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_5_3.js`

- Lines: 326
- Bytes: 72679
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_5_4.js`

- Lines: 248
- Bytes: 54360
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_5_5.js`

- Lines: 140
- Bytes: 29219
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_5_6.js`

- Lines: 185
- Bytes: 44651
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_6_1.js`

- Lines: 136
- Bytes: 32024
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_6_2.js`

- Lines: 271
- Bytes: 59672
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_6_3.js`

- Lines: 201
- Bytes: 45038
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_6_4.js`

- Lines: 169
- Bytes: 45412
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_6_5.js`

- Lines: 218
- Bytes: 46864
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_6_6.js`

- Lines: 253
- Bytes: 52845
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_7_1.js`

- Lines: 210
- Bytes: 44691
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_7_2.js`

- Lines: 149
- Bytes: 29389
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_7_3.js`

- Lines: 277
- Bytes: 67784
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_7_4.js`

- Lines: 299
- Bytes: 67166
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_7_5.js`

- Lines: 182
- Bytes: 45383
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_7_6.js`

- Lines: 247
- Bytes: 60692
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_8_1.js`

- Lines: 205
- Bytes: 41773
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_8_2.js`

- Lines: 255
- Bytes: 58361
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_8_3.js`

- Lines: 295
- Bytes: 73446
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_8_4.js`

- Lines: 295
- Bytes: 64109
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_8_5.js`

- Lines: 127
- Bytes: 28527
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_8_6.js`

- Lines: 203
- Bytes: 46741
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_9_1.js`

- Lines: 207
- Bytes: 40934
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_9_2.js`

- Lines: 219
- Bytes: 49132
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_9_3.js`

- Lines: 186
- Bytes: 44357
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_9_4.js`

- Lines: 239
- Bytes: 55605
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_9_5.js`

- Lines: 177
- Bytes: 41232
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, village, block

## `House Builder Add-On BP/scripts/ots/hotem/ots_str/plot_h_9_6.js`

- Lines: 312
- Bytes: 70259
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, village, block

## `House Builder Add-On BP/scripts/ots/hotem/vanilla_blocks.js`

- Lines: 548
- Bytes: 28535
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, block

## `House Builder Add-On BP/scripts/ots/hotem/village_tick_block.js`

- Lines: 147
- Bytes: 5912
- Priority score: 1
- Imports: `@minecraft/server`
- Events: `startup`
- API symbols: `BlockPermutation`, `system`, `world`
- Classes: None detected
- Functions: `fillContainerFromLoot`, `lootTriggerComponent`
- Feature keywords: place, village, house, block, rotation, dimension, inventory
