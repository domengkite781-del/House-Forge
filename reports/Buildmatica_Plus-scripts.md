# Script Inventory — Buildmatica_Plus.mcaddon

Scripts are sorted by likely architectural importance.
Priority is based on filename keywords, not a judgment
that the code is correct or safe.

## `Buildmatica Plus BP/scripts/main.js`

- Lines: 28
- Bytes: 758
- Priority score: 2
- Imports: `./plus/access.js`, `./plus/autobuild.js`, `./plus/autostand.js`, `./plus/buildlist.js`, `./plus/camera.js`, `./plus/cinematic.js`, `./plus/config.js`, `./plus/dropclean.js`, `./plus/fixfarm.js`, `./plus/geometry.js`, `./plus/ghost/check.js`, `./plus/ghost/ghost.js`, `./plus/info.js`, `./plus/jobs.js`, `./plus/leader.js`, `./plus/menu.js`, `./plus/modes.js`, `./plus/packs.js`, `./plus/partbox.js`, `./plus/parts.js`, `./plus/placer.js`, `./plus/placing.js`, `./plus/progress.js`, `./plus/standcache.js`, `./plus/stands.js`, `./plus/structures.js`, `./plus/undo.js`
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, place, build, undo, autobuild, camera, menu, job, stand, geometry

## `Buildmatica Plus BP/scripts/plus/autobuild.js`

- Lines: 410
- Bytes: 12511
- Priority score: 2
- Imports: `./camera.js`, `./config.js`, `./geometry.js`, `./jobs.js`, `./menu.js`, `./placing.js`, `./signs.js`, `./standcache.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `animDone`, `animSeconds`, `dropsOff`, `fixGhosts`, `layerPerms`, `placeWhole`, `placeWholeAnim`, `runInstant`, `runLayers`, `topPerms`, `wholeBox`
- Feature keywords: structure, place, build, camera, menu, job, stand, geometry, block, rotation, dimension, animation, sound

## `Buildmatica Plus BP/scripts/plus/autostand.js`

- Lines: 190
- Bytes: 5386
- Priority score: 2
- Imports: `./camera.js`, `./config.js`, `./geometry.js`, `./ghost/ghost.js`, `./info.js`, `./jobs.js`, `./leader.js`, `./modes.js`, `./parts.js`, `./placing.js`, `./standcache.js`, `./stands.js`, `./structures.js`, `@minecraft/server`
- Events: None detected
- API symbols: `ItemStack`, `system`, `world`
- Classes: None detected
- Functions: `breakGroup`, `busy`, `give`, `groupOf`, `receiver`
- Feature keywords: structure, build, camera, job, stand, geometry, block, dimension, sound

## `Buildmatica Plus BP/scripts/plus/camera.js`

- Lines: 248
- Bytes: 7959
- Priority score: 2
- Imports: `./config.js`, `./jobs.js`, `./leader.js`, `./modes.js`, `./placing.js`, `./standcache.js`, `./stands.js`, `./structures.js`, `@minecraft/server`
- Events: `playerSpawn`
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `camOff`, `camOn`, `ease`, `fade`, `freeAt`, `goHome`, `hud`, `linear`, `livePacks`, `lockMove`, `nearestStand`, `park`, `safeSpot`, `shot`, `standByBox`, `standable`, `warnNoData`
- Feature keywords: structure, build, camera, job, stand, block, rotation, dimension, permission

## `Buildmatica Plus BP/scripts/plus/config.js`

- Lines: 54
- Bytes: 2708
- Priority score: 2
- Imports: `@minecraft/server`
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: `key`
- Feature keywords: structure, place, build, stand, rotation

## `Buildmatica Plus BP/scripts/plus/geometry.js`

- Lines: 73
- Bytes: 2219
- Priority score: 2
- Imports: `./config.js`, `./stands.js`, `./structures.js`
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: `fromWorld`, `hangsFromBuild`, `inLayer`, `standBuild`, `toWorld`, `turn`, `visible`
- Feature keywords: structure, build, stand, block

## `Buildmatica Plus BP/scripts/plus/menu.js`

- Lines: 1034
- Bytes: 46439
- Priority score: 2
- Imports: `./access.js`, `./areas.js`, `./autobuild.js`, `./buildlist.js`, `./camera.js`, `./cinematic.js`, `./config.js`, `./geometry.js`, `./info.js`, `./jobs.js`, `./leader.js`, `./modes.js`, `./packs.js`, `./parts.js`, `./perf.js`, `./placer.js`, `./placing.js`, `./progress.js`, `./report.js`, `./rules.js`, `./standcache.js`, `./stands.js`, `./structures.js`, `./ui/icons.js`, `./undo.js`, `@minecraft/server`, `@minecraft/server-ui`
- Events: `itemUse`, `playerBreakBlock`, `playerInteractWithEntity`, `startup`
- API symbols: `ActionFormData`, `BlockPermutation`, `system`, `world`
- Classes: None detected
- Functions: `buildName`, `centerStand`, `chunkClearNow`, `clearNear`, `denyEdit`, `freshMenu`, `groupHead`, `itemIcon`, `itemName`, `jobStatus`, `layerMode`, `lockInfo`, `menuError`, `oldPlaceBox`, `openMenu`, `openRules`, `pickList`, `pickName`, `placesFree`, `setStandBuild`, `showForm`, `standAction`, `standInfo`, `undoScope`
- Feature keywords: structure, place, build, undo, autobuild, camera, menu, job, area, stand, blueprint, geometry, block, rotation, dimension, inventory, selection, sound, permission

## `Buildmatica Plus BP/scripts/plus/placer.js`

- Lines: 252
- Bytes: 8411
- Priority score: 2
- Imports: `./leader.js`, `./menu.js`, `./perf.js`, `./stands.js`, `./structures.js`, `@minecraft/server`
- Events: `itemUse`
- API symbols: `ItemStack`, `system`, `world`
- Classes: None detected
- Functions: `dataOf`, `dropFrame`, `frameBox`, `giveStick`, `heldBuild`, `isPlacer`, `itemOfStack`, `lookCell`, `needsBase`, `placeBase`, `placeCell`, `puffSpots`, `showFrame`, `summonPuff`
- Feature keywords: structure, place, build, menu, job, stand, block, dimension, inventory, sound

## `Buildmatica Plus BP/scripts/plus/standcache.js`

- Lines: 297
- Bytes: 9541
- Priority score: 2
- Imports: `./geometry.js`, `./jobs.js`, `./leader.js`, `./menu.js`, `./modes.js`, `./parts.js`, `./placing.js`, `./progress.js`, `./stands.js`, `./structures.js`, `@minecraft/server`
- Events: `entityLoad`, `entityRemove`, `entitySpawn`, `playerInteractWithEntity`
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `activeBuilds`, `boxOf`, `cacheBuild`, `dropBuild`, `farBuild`, `farHere`, `farLayer`, `farLoad`, `farSave`, `nearBox`, `noteIdentity`, `noteStand`, `scanStands`, `standHere`, `tightBox`
- Feature keywords: structure, build, menu, job, area, stand, geometry, block, dimension

## `Buildmatica Plus BP/scripts/plus/stands.js`

- Lines: 253
- Bytes: 7766
- Priority score: 2
- Imports: `./config.js`, `./geometry.js`, `./info.js`, `./leader.js`, `./parts.js`, `./structures.js`, `@minecraft/server`
- Events: `entityDie`
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `buildCode`, `cornerOffset`, `farBuildText`, `farStand`, `hasHelmet`, `isModelBuild`, `makeAnchor`, `modelShown`, `sameBlock`, `saveStand`, `shownAt`, `standState`, `standsNear`, `syncStand`, `tagGet`, `tagSet`
- Feature keywords: structure, build, stand, geometry, block, dimension

## `Buildmatica Plus BP/scripts/plus/structures.js`

- Lines: 176
- Bytes: 5314
- Priority score: 2
- Imports: `./config.js`, `./info.js`, `./stands.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `addCandidate`, `blocksOf`, `buildOf`, `equipped`, `handItem`, `handLoading`, `startScan`, `structureId`
- Feature keywords: structure, place, build, job, stand, block

## `Buildmatica Plus BP/scripts/plus/undo.js`

- Lines: 328
- Bytes: 12304
- Priority score: 2
- Imports: `./access.js`, `./areas.js`, `./autobuild.js`, `./camera.js`, `./config.js`, `./geometry.js`, `./info.js`, `./jobs.js`, `./parts.js`, `./placing.js`, `./progress.js`, `./report.js`, `./standcache.js`, `./stands.js`, `./structures.js`, `./ui/hud.js`, `@minecraft/server`
- Events: `entitySpawn`
- API symbols: `ItemStack`, `system`, `world`
- Classes: None detected
- Functions: `runUndo`, `startUndo`, `undoStand`
- Feature keywords: structure, place, build, undo, autobuild, camera, job, area, stand, geometry, block, dimension, inventory

## `Buildmatica Plus BP/scripts/plus/access.js`

- Lines: 109
- Bytes: 2633
- Priority score: 1
- Imports: `./leader.js`, `./progress.js`, `./stands.js`, `./structures.js`, `@minecraft/server`
- Events: `playerInteractWithEntity`, `playerSpawn`
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `allSeen`, `canEdit`, `canEditBuild`, `canEditOwner`, `lockText`, `noteSeen`, `ownerName`, `readJson`, `writeJson`
- Feature keywords: structure, build, stand

## `Buildmatica Plus BP/scripts/plus/areas.js`

- Lines: 73
- Bytes: 1650
- Priority score: 1
- Imports: `@minecraft/server`
- Events: None detected
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `areaAdd`, `areaClearAll`, `areaRemove`, `store`, `stored`
- Feature keywords: area, dimension

## `Buildmatica Plus BP/scripts/plus/buildlist.js`

- Lines: 26
- Bytes: 630
- Priority score: 1
- Imports: `./structures.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `buildExists`
- Feature keywords: structure, build

## `Buildmatica Plus BP/scripts/plus/cinematic.js`

- Lines: 167
- Bytes: 5837
- Priority score: 1
- Imports: `./camera.js`, `./config.js`, `./jobs.js`
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: `allCenter`, `innerShot`, `orbitShot`, `partShot`, `planShot`, `playTrack`, `runCine`, `shotFor`, `tourOf`
- Feature keywords: place, camera, job, stand, block

## `Buildmatica Plus BP/scripts/plus/dropclean.js`

- Lines: 70
- Bytes: 2295
- Priority score: 1
- Imports: `./stands.js`, `@minecraft/server`
- Events: `entitySpawn`, `playerBreakBlock`
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `cellKey`, `isPlayerStack`, `noteScriptCell`
- Feature keywords: build, stand, block, dimension, inventory

## `Buildmatica Plus BP/scripts/plus/fixfarm.js`

- Lines: 63
- Bytes: 2023
- Priority score: 1
- Imports: `./config.js`, `./geometry.js`, `./leader.js`, `./modes.js`, `./standcache.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `farmlandOf`, `nearAnyPlayer`
- Feature keywords: build, stand, geometry, block, dimension

## `Buildmatica Plus BP/scripts/plus/ghost/check.js`

- Lines: 18
- Bytes: 439
- Priority score: 1
- Imports: `../leader.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`, `world`
- Classes: None detected
- Functions: None detected
- Feature keywords: dimension

## `Buildmatica Plus BP/scripts/plus/ghost/ghost.js`

- Lines: 672
- Bytes: 20467
- Priority score: 1
- Imports: `../areas.js`, `../config.js`, `../geometry.js`, `../leader.js`, `../placing.js`, `../standcache.js`, `../stands.js`, `../structures.js`, `./ghost_list.js`, `./ghost_models.js`, `@minecraft/server`
- Events: `playerBreakBlock`
- API symbols: `BlockPermutation`, `system`, `world`
- Classes: None detected
- Functions: `candidates`, `chestPair`, `chunkLoaded`, `doorDir`, `eraseList`, `eraseSave`, `finishedBatches`, `ghostEraseStand`, `ghostOn`, `ghostPlacements`, `ghostRefresh`, `ghostToggled`, `holoGone`, `liveBoxes`, `locations`, `merge`, `nameOf`, `permFor`, `placeKey`, `queueGhostErase`, `run`, `saveBox`, `savedBox`, `setEraseArea`, `shellOf`, `showsHologram`, `solid`, `strayGhosts`, `worldDir`
- Feature keywords: structure, place, build, job, area, stand, geometry, block, dimension

## `Buildmatica Plus BP/scripts/plus/ghost/ghost_list.js`

- Lines: 2
- Bytes: 38132
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: stand, block

## `Buildmatica Plus BP/scripts/plus/ghost/ghost_models.js`

- Lines: 2
- Bytes: 117908
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: stand, block

## `Buildmatica Plus BP/scripts/plus/info.js`

- Lines: 57
- Bytes: 1824
- Priority score: 1
- Imports: `./structures.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `loadInfo`
- Feature keywords: structure, build, block

## `Buildmatica Plus BP/scripts/plus/jobs.js`

- Lines: 757
- Bytes: 26773
- Priority score: 1
- Imports: `../sounds.js`, `./access.js`, `./areas.js`, `./autobuild.js`, `./camera.js`, `./config.js`, `./geometry.js`, `./info.js`, `./menu.js`, `./parts.js`, `./placer.js`, `./placing.js`, `./progress.js`, `./report.js`, `./standcache.js`, `./stands.js`, `./structures.js`, `./ui/hud.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `asmr`, `blockArt`, `blockBuildName`, `blockLabel`, `centerOf`, `finishPass`, `finished`, `giveBack`, `groupParts`, `instantToast`, `mergeSmall`, `missing`, `openNeed`, `placeSome`, `placedHere`, `puffBuild`, `shortList`, `shortText`, `snapDrop`, `snapMeta`, `snapSet`, `spotKey`, `standFor`, `standSnap`, `standSnapSet`, `startJob`, `statusOf`, `stopJob`, `tell`, `worldPos`
- Feature keywords: structure, place, build, undo, autobuild, camera, menu, job, area, stand, village, geometry, block, rotation, dimension, inventory, sound

## `Buildmatica Plus BP/scripts/plus/leader.js`

- Lines: 57
- Bytes: 1839
- Priority score: 1
- Imports: `./menu.js`, `@minecraft/server`
- Events: `scriptEventReceive`
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `asLeader`, `leadTick`
- Feature keywords: build, menu

## `Buildmatica Plus BP/scripts/plus/modes.js`

- Lines: 214
- Bytes: 7414
- Priority score: 1
- Imports: `./access.js`, `./config.js`, `./geometry.js`, `./menu.js`, `./placing.js`, `./standcache.js`, `./stands.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`
- Classes: None detected
- Functions: `barReach`, `bucketsOf`, `canPrint`, `doneMap`, `insidePlayer`, `localOf`, `lookMode`, `printFor`, `printerMode`, `setSetting`, `setting`, `walkRange`
- Feature keywords: place, build, menu, stand, geometry, block, dimension

## `Buildmatica Plus BP/scripts/plus/packs.js`

- Lines: 64
- Bytes: 1718
- Priority score: 1
- Imports: `./camera.js`, `./leader.js`, `./ui/hud.js`, `@minecraft/server`
- Events: `playerLeave`, `playerSpawn`
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `packCount`, `packWarning`, `topPackName`
- Feature keywords: build, camera

## `Buildmatica Plus BP/scripts/plus/partbox.js`

- Lines: 95
- Bytes: 3268
- Priority score: 1
- Imports: `./geometry.js`, `./info.js`, `./leader.js`, `./perf.js`, `./standcache.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `drawBox`, `edgeLine`, `gridBoxFor`, `groupBoxes`, `liveGroup`
- Feature keywords: build, stand, geometry, dimension

## `Buildmatica Plus BP/scripts/plus/parts.js`

- Lines: 264
- Bytes: 8098
- Priority score: 1
- Imports: `./areas.js`, `./config.js`, `./geometry.js`, `./info.js`, `./leader.js`, `./stands.js`, `./structures.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `autoCenter`, `autoPartsOn`, `groundUnder`, `partLayer`, `partSettings`, `partSpot`, `pendList`, `pendSave`, `placePending`, `siblingsOf`, `spawnParts`, `syncParts`
- Feature keywords: structure, place, build, area, stand, geometry, block, rotation, dimension

## `Buildmatica Plus BP/scripts/plus/perf.js`

- Lines: 45
- Bytes: 1758
- Priority score: 1
- Imports: `./config.js`, `./modes.js`, `./progress.js`
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: `applyTier`, `currentTier`, `gridOn`, `gridRange`
- Feature keywords: None detected

## `Buildmatica Plus BP/scripts/plus/placing.js`

- Lines: 833
- Bytes: 29741
- Priority score: 1
- Imports: `../sounds.js`, `./access.js`, `./camera.js`, `./config.js`, `./dropclean.js`, `./geometry.js`, `./info.js`, `./leader.js`, `./modes.js`, `./progress.js`, `./signs.js`, `./standcache.js`, `./stands.js`, `./swing.js`, `./ui/hud.js`, `./undo.js`, `@minecraft/server`
- Events: None detected
- API symbols: `BlockPermutation`, `ItemStack`, `system`, `world`
- Classes: None detected
- Functions: `airAt`, `attachSpots`, `buildGivesSupport`, `canHold`, `canReplace`, `clearOurs`, `contained`, `countIn`, `countItem`, `cropSoil`, `expectedPerm`, `flowLiquid`, `flowingOf`, `fullTip`, `handLocked`, `hasSupport`, `holdCreative`, `holdItem`, `holdStack`, `innerOf`, `isDecor`, `isLiquid`, `isOurs`, `isStore`, `layerSkip`, `liquidDepth`, `myBuildsNear`, `nearContainers`, `orientOf`, `outOfStock`, `permKey`, `placeGroup`, `placeSound`, `popSlot`, `refundOld`, `remember`, `sameOrient`, `saveUndoSpot`, `storeCells`, `storeOf`, `storesOfBuild`, `supportUp`, `takeIn`, `takeItem`, `tryPlace`, `undoSpot`, `wrongFacing`
- Feature keywords: structure, place, build, undo, camera, job, protect, stand, geometry, block, rotation, dimension, inventory, sound

## `Buildmatica Plus BP/scripts/plus/progress.js`

- Lines: 593
- Bytes: 19852
- Priority score: 1
- Imports: `./access.js`, `./areas.js`, `./autobuild.js`, `./camera.js`, `./config.js`, `./geometry.js`, `./ghost/ghost.js`, `./jobs.js`, `./leader.js`, `./menu.js`, `./modes.js`, `./partbox.js`, `./placing.js`, `./standcache.js`, `./stands.js`, `./structures.js`, `./ui/hud.js`, `@minecraft/server`
- Events: `playerInteractWithEntity`, `playerPlaceBlock`
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `buildGrid`, `dropArea`, `holdArea`, `itemOf`, `jobStand`, `layerCells`, `markCube`, `markStyle`, `noteHandPlaced`, `notePlaced`, `progressText`, `setMarks`, `startClear`, `tappedStand`
- Feature keywords: structure, place, build, autobuild, camera, menu, job, area, stand, geometry, block, dimension

## `Buildmatica Plus BP/scripts/plus/report.js`

- Lines: 191
- Bytes: 5674
- Priority score: 1
- Imports: `./config.js`, `./geometry.js`, `./jobs.js`, `./leader.js`, `./menu.js`, `./placing.js`, `./progress.js`, `./stands.js`, `./ui/hud.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `addReport`, `allShown`, `clearReport`, `dropPlaced`, `getReport`, `openReport`, `reasonFor`, `refreshReasons`, `reportMissing`, `reportPlaced`, `setAllShown`, `teleportTo`, `toggleShow`, `tryAgain`
- Feature keywords: place, menu, job, stand, geometry, block, dimension

## `Buildmatica Plus BP/scripts/plus/rules.js`

- Lines: 48
- Bytes: 1288
- Priority score: 1
- Imports: `@minecraft/server`
- Events: None detected
- API symbols: `world`
- Classes: None detected
- Functions: `allRules`, `isOperator`, `ruleLets`, `ruleOn`, `toggleRule`
- Feature keywords: place, build, block, permission

## `Buildmatica Plus BP/scripts/plus/signs.js`

- Lines: 42
- Bytes: 1247
- Priority score: 1
- Imports: `./info.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`
- Classes: None detected
- Functions: `applySign`, `signRow`, `writeSide`, `writeSign`
- Feature keywords: build, block

## `Buildmatica Plus BP/scripts/plus/swing.js`

- Lines: 67
- Bytes: 1783
- Priority score: 1
- Imports: `./camera.js`, `./placing.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`
- Classes: None detected
- Functions: `handReady`, `hotbarBump`, `itemAt`, `swingHand`
- Feature keywords: camera, job, inventory, animation

## `Buildmatica Plus BP/scripts/plus/ui/hud.js`

- Lines: 400
- Bytes: 15070
- Priority score: 1
- Imports: `../camera.js`, `../config.js`, `../geometry.js`, `../leader.js`, `../menu.js`, `../modes.js`, `../placing.js`, `../progress.js`, `../standcache.js`, `./icons.js`, `@minecraft/server`
- Events: None detected
- API symbols: `system`, `world`
- Classes: None detected
- Functions: `animLive`, `binOf`, `cardLead`, `compassBins`, `counterRows`, `hudText`, `jobHot`, `placeItems`, `showPackCard`, `showToast`, `slotText`, `startToast`, `toastFrame`, `wrapDeg`
- Feature keywords: place, build, camera, menu, job, stand, geometry, block, rotation, sound

## `Buildmatica Plus BP/scripts/plus/ui/iconmap.js`

- Lines: 2
- Bytes: 33893
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: structure, stand, block

## `Buildmatica Plus BP/scripts/plus/ui/icons.js`

- Lines: 10
- Bytes: 1463
- Priority score: 1
- Imports: `./iconmap.js`
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: `iconPath`
- Feature keywords: place, stand, block

## `Buildmatica Plus BP/scripts/sounds.js`

- Lines: 3
- Bytes: 30899
- Priority score: 1
- Imports: None detected
- Events: None detected
- API symbols: None detected
- Classes: None detected
- Functions: None detected
- Feature keywords: place, stand, block, sound
