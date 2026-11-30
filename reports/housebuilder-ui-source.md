# House Builder UI Source Inspection

Focused source excerpts from the original release.
Used to understand the UI, controller input, previews and placement.

## Source files

## `scripts/ots/hotem/ots_placer.js`

### Lines 1-97

```javascript
1: import { world, system, BlockTypes, BlockPermutation, ItemStack, BlockVolume, GameMode, EasingType, MolangVariableMap, EntityInitializationCause, HudElement, HudVisibility } from '@minecraft/server';
2: import { ActionFormData, MessageFormData, ModalFormData } from "@minecraft/server-ui";
3: import { placeStructure, rotatePoint, BUILD_TICK } from './ots_core';
4: import { placeStructurePreview, placeFloorStructure, EXPAND_FLOOR_PARTS } from './ots_features';
5: import { STRUCTS, getStructureFromSlot } from './main.js';
6: import { blockExcludeTypes, hightValueBlockTypes, INTERACTABLE_BLOCKS, INTERACTABLE_ITEMS } from './vanilla_blocks';
7: import { recordProtectedBuild, findProtectedVolumeAt, removeProtectedVolumeAtTable, removeProtectedVolumesByOwner } from './ots_protect.js';
8: import { MATCHING_PRESETS } from './matching_preset.js';
9: import { setMegaHouse, getMegaHouse, clearMegaHouse, getMegaHouseLocations } from './ots_mega_house_tag.js';
10: 
11: const cameraY = 64 //for avoid mob dithering
12: 
13: // decor structure สำหรับสุ่มวางในลาน mega house
14: const DECOR_STRUCTURES = ['plot_decor_1', 'plot_decor_2', 'plot_decor_3', 'plot_decor_4', 'plot_decor_5', 'plot_decor_6'];
15: 
16: // ==================== Table Configuration ====================
17: const TABLE_CONFIG = {
18:   "ots_hotem:builder_table": {
19:     blockId: "ots_hotem:builder_table",
20:     displayId: "ots_hotem:builder_table_display",
21:     dummyId: "ots_hotem:builder_table_dummy",
22:     stateKey: "ots_hotem:builder_table.state",
23:     connectKey: "ots_hotem:builder_table.connect",
24:     //border
25:     sizeXKey: "ots_hotem:builder_table.size_x",
26:     sizeZKey: "ots_hotem:builder_table.size_z",
27:     borderKey: "ots_hotem:builder_table_display.border",
28:     borderCenterKey: "ots_hotem:builder_table_display.border.center",
29:     borderRotationKey: "ots_hotem:builder_table_display.border.rotation",
30:     //
31:     hasConnect: true,
32:     menuOrder: ["single", "mega", "environment", "build_misc"],
33:     propertyLimit: { single: 45, mega: 27, environment: 20, build_misc: 48 },
34:     strProps: {
35:       single: "ots_hotem:builder_table_display.str.1",
36:       mega: "ots_hotem:builder_table_display.str.2",
37:       environment: "ots_hotem:builder_table_display.str.3",
38:       build_misc: "ots_hotem:builder_table_display.str.4",
39:     },
40:     menuCols: 4,
41:     dropItemId: "ots_hotem:builder_table",
42:   },
43:   "ots_hotem:plot_table": {
44:     blockId: "ots_hotem:plot_table",
45:     displayId: "ots_hotem:plot_table_display",
46:     dummyId: "ots_hotem:plot_table_dummy",
47:     stateKey: "ots_hotem:plot_table.state",
48:     connectKey: null,
49:     //border
50:     sizeXKey: "ots_hotem:plot_table.size_x",
51:     sizeZKey: "ots_hotem:plot_table.size_z",
52:     borderKey: "ots_hotem:plot_table.border",
53:     borderCenterKey: "ots_hotem:plot_table.border.center",
54:     borderRotationKey: "ots_hotem:plot_table.border.rotation",
55:     hasConnect: false,
56:     menuOrder: ["secondhouse", "yard", "crop", "animal", "workshop", "plot_misc"],
57:     propertyLimit: { secondhouse: 30, yard: 27, crop: 53, animal: 25, workshop: 27, plot_misc: 6 },
58:     strProps: {
59:       secondhouse: "ots_hotem:plot_table_display.str.1",
60:       yard: "ots_hotem:plot_table_display.str.2",
61:       crop: "ots_hotem:plot_table_display.str.3",
62:       animal: "ots_hotem:plot_table_display.str.4",
63:       workshop: "ots_hotem:plot_table_display.str.5",
64:       plot_misc: "ots_hotem:plot_table_display.str.6",
65:     },
66:     menuCols: 3,
67:     dropItemId: "ots_hotem:plot_table",
68:   }
69: };
70: 
71: const MENU_SOUND_CONFIG = {
72:   open_menu: { sound: "ots_hotem:ui_open", volume: 0.6, pitch: 1 },
73:   close_menu: { sound: "ots_hotem:ui_close", volume: 0.6, pitch: 1 },
74:   right_click: { sound: "ots_hotem:ui_right_click", volume: 0.35, pitch: 1 },
75:   left_click: { sound: "ots_hotem:ui_left_click", volume: 0.35, pitch: 1 },
76:   selected: { sound: "ots_hotem:ui_select_str", volume: 1, pitch: 1 },
77:   building: { sound: "ots_hotem:ui_build_str", volume: 1, pitch: 1 },
78:   completed: { sound: "ots_hotem:ui_done_str", volume: 1, pitch: 1 },
79:   warning: { sound: "ots_hotem:ui_mega_warning", volume: 1, pitch: 1 },
80:   move_button: { sound: "ots_hotem:ui_move_button", volume: 0.9, pitch: 1 },
81: 
82:   chicken_open_menu: { sound: "ots_hotem:chicken_open", volume: 0.5, pitch: 1 },
83:   chicken_left_click: { sound: "ots_hotem:chicken_left_click", volume: 0.25, pitch: 1 },
84:   chicken_cancel: { sound: "ots_hotem:chicken_cancel", volume: 0.75, pitch: 1 },
85: 
86:   allay_open_menu: { sound: "mob.allay.item_given", volume: 0.5, pitch: 1 },
87:   allay_left_click: { sound: "mob.allay.item_taken", volume: 1, pitch: 1 },
88:   allay_cancel: { sound: "ots_hotem:allay_cancel", volume: 0.75, pitch: 1 },
89: 
90:   build: { sound: "ots_hotem:str_build", volume: 1, pitch: 1 },
91:   build15: { sound: "ots_hotem:str_build_15", volume: 1, pitch: 1 },
92:   build30: { sound: "ots_hotem:str_build_30", volume: 1, pitch: 1 },
93:   build50: { sound: "ots_hotem:str_build_50", volume: 1, pitch: 1 },
94:   remove: { sound: "ots_hotem:str_remove", volume: 1, pitch: 1 },
95:   select: { sound: "ots_hotem:str_select", volume: 1, pitch: 1 },
96:   cancel: { sound: "ots_hotem:str_cancel", volume: 1, pitch: 1 },
97:   refund: { sound: "ots_hotem:str_refund", volume: 1, pitch: 1 },
```

### Lines 230-257

```javascript
230:     });
231:     const spawnChicken = block.dimension.spawnEntity("ots_hotem:chicken", {
232:       x: location.x + 0.5,
233:       y: location.y + 0.85,
234:       z: location.z + 0.5,
235:     }, { initialRotation: rotation, spawnEvent: "ots_hotem:chicken_table" });
236: 
237:     spawnChicken.nameTag = "[ Select Structure ]";
238: 
239:     block.dimension.spawnParticle("ots_hotem:consite_table_smoke", {
240:       x: location.x + 0.5,
241:       y: location.y + 0.5,
242:       z: location.z + 0.5
243:     });
244: 
245:     // restore menu
246:     applyRememberedMenu(spawnDisplay, getConfigByBlock(block.typeId), block.dimension.id, location);
247:   } else return;
248: }
249: 
250: function onPlacePlotTable(event) {
251:   const { block } = event;
252:   const location = block.location;
253:   const blockDirection = block.permutation.getState("minecraft:cardinal_direction");
254: 
255:   const directions = {
256:     north: 180,
257:     east: -90,
```

### Lines 267-292

```javascript
267:   });
268:   const spawnAllay = block.dimension.spawnEntity("ots_hotem:allay", {
269:     x: location.x + 0.5,
270:     y: location.y + 0.999,
271:     z: location.z + 0.5,
272:   }, { initialRotation: rotation, spawnEvent: "ots_hotem:allay_table" });
273: 
274:   spawnAllay.nameTag = "[ Select Structure ]";
275: 
276:   // คืน house tag จาก store ทุกครั้งที่ table ถูก (re)place (เช่น หลัง handleCancel) → matching icon ไม่หาย
277:   const house = getMegaHouse(block.dimension.id, location);
278:   if (house) spawnDisplay.addTag("ots_hotem:" + house);
279: 
280:   // restore menu
281:   applyRememberedMenu(spawnDisplay, getConfigByBlock(block.typeId), block.dimension.id, location);
282: }
283: 
284: function beforePlaceBuilderTable(event) {
285:   const { block, permutationToPlace, player } = event;
286:   event.cancel = true;
287: 
288:   if (block.isLiquid || block.isWaterlogged) return; // ห้ามวางในน้ำ
289: 
290:   // กำหนดทิศทาง right/left สำหรับแต่ละทิศ
291:   const directionMap = {
292:     north: { check: ["east", "west"], right: "east", left: "west" },
```

### Lines 473-532

```javascript
473: 
474:   const getEntity = block.dimension.getEntitiesAtBlockLocation(block.location).find(e => e.typeId === "ots_hotem:builder_table_display");
475: 
476:   if (getEntity) {
477:     const entityInteract = getEntity.getProperty("ots_hotem:builder_table_display.interact");
478:     if (!entityInteract) {
479:       getEntity.setProperty("ots_hotem:builder_table_display.interact", true);
480:       StructureMenu(player, block, dimension, getEntity)
481:     } else {
482:       {
483:         player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'ots_hotem:act.interact_wait', with: ['\n'] }] });
484:       }
485:     }
486:   } else return;
487: }
488: 
489: function onInteractPlotTable(event) {
490:   const { block, dimension, face, player } = event;
491: 
492:   if (player.isSneaking) return;
493: 
494:   const getEntity = block.dimension.getEntitiesAtBlockLocation(block.location).find(e => e.typeId === "ots_hotem:plot_table_display");
495: 
496:   if (getEntity) {
497:     const entityInteract = getEntity.getProperty("ots_hotem:plot_table_display.interact");
498:     if (!entityInteract) {
499:       getEntity.setProperty("ots_hotem:plot_table_display.interact", true);
500:       StructureMenu(player, block, dimension, getEntity)
501:     } else {
502:       player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'ots_hotem:act.interact_wait', with: ['\n'] }] });
503:     }
504:   } else return;
505: }
506: // ==================== End of Block Logic ====================
507: 
508: // ==================== Menu Logic ====================
509: function StructureMenu(player, block, dimension, getEntity) {
510:   const config = getConfigByBlock(block.typeId);
511:   if (!config) return;
512: 
513:   const playerHeadLocation = player.getHeadLocation();
514:   const getUiScale = player.getDynamicProperty("ots_hotem:setting_ui_scale") ?? 95;
515:   const blockLocation = block.location
516:   const DUMMY = dimension.spawnEntity(config.dummyId, playerHeadLocation);
517: 
518:   let lastInputTime = 0;
519:   let lastMovementState = { x: 0, y: 0 };
520:   const INPUT_DELAY = 1;
521:   let matchLastExpr = ""; // matching_icon: จำ expr ล่าสุด เพื่อเล่นเฉพาะตอนค่าเปลี่ยน (controller ใหม่ทุกครั้ง)
522: 
523:   player.inputPermissions.setPermissionCategory(1, false)
524:   player.inputPermissions.setPermissionCategory(4, false)
525:   player.inputPermissions.setPermissionCategory(6, false)
526:   player.camera.fade({
527:     fadeTime: {
528:       fadeInTime: 0,
529:       holdTime: 0,
530:       fadeOutTime: 0.5,
531:     },
532:     fadeColor: {
```

### Lines 542-571

```javascript
542:       z: blockLocation.z + 0.5
543:     },
544:     rotation: { x: 0, y: 180 },
545:   })
546:   player.camera.setFov({ fov: getUiScale })
547:   player.onScreenDisplay.setHudVisibility(HudVisibility.Hide, [HudElement.Hotbar, HudElement.Health, HudElement.Armor, HudElement.AirBubbles, HudElement.Hunger, HudElement.ProgressBar]);
548:   player.setDynamicProperty("ots_hotem:on_interact", true);
549:   //player.dimension.setBlockType({ x: block.location.x, y: block.location.y + cameraY, z: block.location.z }, "ots_hotem:preview_block");
550: 
551:   playMenuSound(player, block, "open_menu")
552:   if (config.blockId === "ots_hotem:builder_table") {
553:     system.runTimeout(() => playMenuSound(player, block, "chicken_open_menu"), 5);
554:   } else if (config.blockId === "ots_hotem:plot_table") {
555:     system.runTimeout(() => playMenuSound(player, block, "allay_open_menu"), 5);
556:   }
557: 
558:   function loop() {
559:     try {
560:       if (player.isSneaking || player.getDynamicProperty("ots_hotem:on_interact") === false || (player.isFlying && player.inputInfo.getButtonState("Sneak") === "Pressed") || !getConfigByBlock(block.typeId)) {
561: 
562:         playerExitInteraction(player, getEntity, block, true);
563: 
564:         //make sure to reset property and stop loop
565:         if (DUMMY && DUMMY.isValid) {
566:           DUMMY.remove();
567:         }
568:         getEntity.setProperty(`${config.displayId}.interact`, false);
569: 
570:         player.setDynamicProperty("ots_hotem:loop", undefined);
571:         system.clearRun(run);
```

### Lines 582-616

```javascript
582: 
583:       if (status.shouldUpdate) {
584:         lastInputTime = currentTick;
585:         lastMovementState = status.movement;;
586:       }
587: 
588:       // อัปเดตราคาให้ตรง ถ้าผู้เล่นไม่ขยับเมนูเลย
589:       const curMenu = getEntity.getProperty(`${config.displayId}.menu`);
590:       if (typeof curMenu === "string") {
591:         let costMenu = null;
592: 
593:         if (curMenu.startsWith("in_") && curMenu !== "in_confirm" && curMenu !== "in_cancel") {
594:           costMenu = curMenu.replace("in_", "");
595:         } else if (config.menuOrder.includes(curMenu)) {
596:           costMenu = curMenu;
597:         }
598: 
599:         if (costMenu) {
600:           const slotValue = getEntity.getProperty(config.strProps[costMenu]) || 1;
601:           updateSlotCost(getEntity, config, costMenu, slotValue);
602:         }
603: 
604:         if (config.blockId === "ots_hotem:plot_table") {
605:           matchLastExpr = updateMatchingIcons(getEntity, curMenu, currentTick, matchLastExpr);
606:         }
607:       }
608: 
609:       if (DUMMY && DUMMY.isValid) {
610:         DUMMY.teleport({
611:           x: playerHeadLocation.x,
612:           y: playerHeadLocation.y,
613:           z: playerHeadLocation.z
614:         });
615:         player.teleport(player.location, {
616:           facingLocation: {
```

### Lines 631-829

```javascript
631:     }
632:   }
633: 
634:   let run = system.runInterval(loop, 1);
635:   player.setDynamicProperty("ots_hotem:loop", run);
636: }
637: 
638: function updateSlotCost(getEntity, config, menuType, slotValue) {
639:   const structName = getStructureFromSlot(menuType, slotValue);
640:   const defaultCost = 8;
641:   const cost = (structName && STRUCTS[structName] && STRUCTS[structName].cost != null) ? STRUCTS[structName].cost : defaultCost;
642:   getEntity.setProperty(`${config.displayId}.cost`, cost);
643: }
644: 
645: const MATCHING_BADGE_COUNT = 56;
646: 
647: function updateMatchingIcons(getEntity, curMenu, currentTick, lastExpr) {
648:   const inSub = curMenu.startsWith("in_") && curMenu !== "in_confirm" && curMenu !== "in_cancel";
649:   let expr = "";
650:   if (inSub) {
651:     const menuType = curMenu.replace("in_", "");
652:     const houseTag = getEntity.getTags().find(t => t.startsWith("ots_hotem:mega_house"));
653:     const houseName = houseTag ? houseTag.replace("ots_hotem:", "") : null;
654:     const matchList = (houseName && MATCHING_PRESETS[houseName]) || [];
655:     for (let i = 1; i <= MATCHING_BADGE_COUNT; i++) {
656:       const id = getStructureFromSlot(menuType, i);
657:       expr += `v.matching_icon_${i}=${(id && matchList.includes(id)) ? 2 : 0};`;
658:     }
659:   } else {
660:     for (let i = 1; i <= MATCHING_BADGE_COUNT; i++) expr += `v.matching_icon_${i}=0;`;
661:   }
662:   expr += "return 1;"; // return 1 for stopExpression = true
663:   if (expr !== lastExpr) {
664:     // execute when expr change to avoid animation reset every tick
665:     const anim = inSub ? 'animation.ots_hotem.ui.matching_icon.script.set' : 'animation.ots_hotem.ui.matching_icon.script.clear';
666:     getEntity.playAnimation(anim, { controller: `ui_match_${currentTick}`, stopExpression: expr });
667:   }
668:   return expr;
669: }
670: 
671: function playerControlsWithDelay(player, currentTick, lastInputTime, lastMovementState, delay, getEntity, block, config) {
672:   const movement = player.inputInfo.getMovementVector();
673:   const threshold = 0.5;
674:   const MOVEX = Math.abs(movement.x) >= threshold ? (movement.x > 0 ? -1 : 1) : 0;
675:   const MOVEY = Math.abs(movement.y) >= threshold ? (movement.y > 0 ? 1 : -1) : 0;
676: 
677:   const movementChanged = (MOVEX !== lastMovementState.x || MOVEY !== lastMovementState.y);
678:   const canUpdate = (currentTick - lastInputTime) >= delay;
679:   let shouldUpdate = false;
680: 
681:   //block state for menu type
682:   const blockState = block.permutation.getState(config.stateKey);
683: 
684:   if (movementChanged && canUpdate) {
685:     shouldUpdate = true;
686: 
687:     const properties = {
688:       menu: getEntity.getProperty(`${config.displayId}.menu`),
689:     };
690:     for (const mt of config.menuOrder) {
691:       properties[mt] = getEntity.getProperty(config.strProps[mt]);
692:     }
693: 
694:     if (blockState === "default") {
695:       const menuOrder = config.menuOrder;
696:       const propertyLimit = config.propertyLimit;
697: 
698:       const currentMenuIndex = menuOrder.indexOf(properties.menu);
699: 
700:       // ================= Debug Message =================
701:       function debug_message(state) {
702:         const menuCols = config.menuCols || menuOrder.length;
703:         const rows = [];
704: 
705:         for (let r = 0; r < menuOrder.length; r += menuCols) {
706:           const rowItems = menuOrder.slice(r, r + menuCols);
707:           const rowDisplay = rowItems.map((menu, colIndex) => {
708:             const index = r + colIndex;
709:             if (index === state) { return `§a${menu}§r`; }
710:             return `§7${menu}§r`;
711:           }).join(' §8|§r ');
712:           rows.push(`[ ${rowDisplay} ]`);
713:         }
714:         if (player.hasTag('overtalesDev')) player.sendMessage(rows.join('\n'));
715:       }
716: 
717:       function displayGrid(currentValue, menuType, maxValue = 50) {
718:         const gridCols = 4;
719:         const gridRows = Math.ceil(maxValue / gridCols);
720:         const currentRow = Math.floor((currentValue - 1) / gridCols);
721:         const currentCol = (currentValue - 1) % gridCols;
722: 
723:         let gridDisplay = `§e=== ${menuType.toUpperCase()} MENU (${currentValue}/${maxValue}) ===§r\n`;
724: 
725:         for (let row = 0; row < gridRows; row++) {
726:           let rowText = "";
727:           for (let col = 0; col < gridCols; col++) {
728:             const value = (row * gridCols) + col + 1;
729:             if (value > maxValue) break;
730: 
731:             const hasStructure = getStructureFromSlot(menuType, value) !== null;
732: 
733:             if (row === currentRow && col === currentCol) {
734:               rowText += `§a[X]§r `;  // สีเขียว + ตัวหนา สำหรับที่เลือก
735:             } else if (hasStructure) {
736:               rowText += `§e[O]§r `;
737:             } else {
738:               rowText += `§8[ ]§r `;   // สีเทาเข้ม สำหรับช่องทั่วไป
739:             }
740:           }
741:           gridDisplay += rowText + "\n";
742:         }
743: 
744:         return gridDisplay;
745:       }
746: 
747:       // ================= Logic =================
748: 
749:       //Main menu
750:       if (menuOrder.includes(properties.menu)) {
751:         const menuCols = config.menuCols || menuOrder.length;
752:         const totalRows = Math.ceil(menuOrder.length / menuCols);
753:         const currentRow = Math.floor(currentMenuIndex / menuCols);
754:         const currentCol = currentMenuIndex % menuCols;
755: 
756:         let newIndex = currentMenuIndex;
757: 
758:         if (MOVEX === -1 && MOVEY === 0) {
759:           // Left
760:           newIndex = (currentMenuIndex - 1 + menuOrder.length) % menuOrder.length;
761:         } else if (MOVEX === 1 && MOVEY === 0) {
762:           // Right
763:           newIndex = (currentMenuIndex + 1) % menuOrder.length;
764:         } else if (MOVEX === 0 && MOVEY === 1) {
765:           // Up (previous row)
766:           const newRow = (currentRow - 1 + totalRows) % totalRows;
767:           newIndex = newRow * menuCols + currentCol;
768:           if (newIndex >= menuOrder.length) newIndex = menuOrder.length - 1;
769:         } else if (MOVEX === 0 && MOVEY === -1) {
770:           // Down (next row)
771:           const newRow = (currentRow + 1) % totalRows;
772:           newIndex = newRow * menuCols + currentCol;
773:           if (newIndex >= menuOrder.length) newIndex = menuOrder.length - 1;
774:         }
775: 
776:         if (newIndex !== currentMenuIndex) {
777:           const newMenu = menuOrder[newIndex];
778:           getEntity.setProperty(`${config.displayId}.menu`, newMenu);
779:           debug_message(newIndex);
780:           updateSlotCost(getEntity, config, newMenu, properties[newMenu] || 1);
781:           playMenuSound(player, block, "move_button");
782:         }
783:       }
784: 
785:       // Confirm/Cancel navigation (builder_table mega only)
786:       if (block.typeId === "ots_hotem:builder_table" && (properties.menu === "in_confirm" || properties.menu === "in_cancel")) {
787:         const confirmOrder = ["in_confirm", "in_cancel"];
788:         const currentConfirmIndex = confirmOrder.indexOf(properties.menu);
789: 
790:         // ================= Debug Message =================
791:         function debug_confirm_message(state) {
792:           const menuDisplay = confirmOrder.map((menu, index) => {
793:             if (index === state) { return `§a${menu.replace("in_", "")}§r`; }
794:             return `§7${menu.replace("in_", "")}§r`;
795:           }).join(' §8|§r ');
796:           if (player.hasTag('overtalesDev')) player.sendMessage(`[ ${menuDisplay} ]`);
797:         }
798: 
799:         if (MOVEX === -1 && MOVEY === 0) {
800:           const prevIndex = (currentConfirmIndex - 1 + confirmOrder.length) % confirmOrder.length;
801:           getEntity.setProperty(`${config.displayId}.menu`, confirmOrder[prevIndex]);
802:           debug_confirm_message(prevIndex);
803:           playMenuSound(player, block, "move_button");
804:         } else if (MOVEX === 1 && MOVEY === 0) {
805:           const nextIndex = (currentConfirmIndex + 1) % confirmOrder.length;
806:           getEntity.setProperty(`${config.displayId}.menu`, confirmOrder[nextIndex]);
807:           debug_confirm_message(nextIndex);
808:           playMenuSound(player, block, "move_button");
809:         }
810:       }
811: 
812:       // Sub-menu navigation (in_single, in_mega, etc.) - Grid navigation
813:       if (properties.menu.startsWith("in_") && properties.menu !== "in_confirm" && properties.menu !== "in_cancel") {
814:         const menuType = properties.menu.replace("in_", "");
815:         const propertyKey = config.strProps[menuType];
816: 
817:         let currentValue = properties[menuType] || 1;
818:         const maxValue = propertyLimit[menuType] || 50;
819: 
820:         // Grid settings
821:         const gridCols = 4;
822:         const gridRows = Math.ceil(maxValue / gridCols); // คำนวณจำนวนแถวจริง
823: 
824:         // คำนวณตำแหน่งปัจจุบัน
825:         const currentRow = Math.floor((currentValue - 1) / gridCols);
826:         const currentCol = (currentValue - 1) % gridCols;
827: 
828:         let newValue = currentValue;
829:         let hasValidMovement = false;
```

### Lines 859-949

```javascript
859:           }
860:           hasValidMovement = true;
861:         }
862: 
863:         // อัพเดท property
864:         if (hasValidMovement && newValue !== currentValue) {
865:           getEntity.setProperty(propertyKey, newValue);
866:           updateSlotCost(getEntity, config, menuType, newValue);
867: 
868:           const gridDisplay = displayGrid(newValue, menuType, maxValue);
869:           if (player.hasTag('overtalesDev')) player.sendMessage(gridDisplay);
870:           playMenuSound(player, block, "move_button");
871:         }
872:       }
873:     }
874:     else if (blockState === "selected") {
875:       const menuOrder = ["build", "cancel"];
876:       const currentMenuIndex = menuOrder.indexOf(properties.menu);
877: 
878:       // ================= Debug Message =================
879:       function debug_message(state) {
880:         const menuDisplay = menuOrder.map((menu, index) => {
881:           if (index === state) { return `§a${menu}§r`; }
882:           return `§7${menu}§r`;
883:         }).join(' §8|§r ');
884: 
885:         if (player.hasTag('overtalesDev')) player.sendMessage(`[ ${menuDisplay} ]`);
886:       }
887: 
888:       // ================= Logic =================
889:       //Main menu
890:       if (menuOrder.includes(properties.menu)) {
891:         if (MOVEX === -1 && MOVEY === 0) {
892:           //Up
893:           const prevIndex = (currentMenuIndex - 1 + menuOrder.length) % menuOrder.length;
894:           const prevMenu = menuOrder[prevIndex];
895:           getEntity.setProperty(`${config.displayId}.menu`, prevMenu);
896:           debug_message(prevIndex);
897:           playMenuSound(player, block, "move_button");
898:         } else if (MOVEX === 1 && MOVEY === 0) {
899:           //Down
900:           const nextIndex = (currentMenuIndex + 1) % menuOrder.length;
901:           const nextMenu = menuOrder[nextIndex];
902:           getEntity.setProperty(`${config.displayId}.menu`, nextMenu);
903:           debug_message(nextIndex);
904:           playMenuSound(player, block, "move_button");
905:         }
906:       }
907:     }
908:     else if (blockState === "completed") {
909:       const menuOrder = ["done", "remove"];
910:       const currentMenuIndex = menuOrder.indexOf(properties.menu);
911: 
912:       // ================= Debug Message =================
913:       function debug_message(state) {
914:         const menuDisplay = menuOrder.map((menu, index) => {
915:           if (index === state) { return `§a${menu}§r`; }
916:           return `§7${menu}§r`;
917:         }).join(' §8|§r ');
918: 
919:         if (player.hasTag('overtalesDev')) player.sendMessage(`[ ${menuDisplay} ]`);
920:       }
921: 
922:       // ================= Logic =================
923:       //Main menu
924:       if (menuOrder.includes(properties.menu)) {
925:         if (MOVEX === -1 && MOVEY === 0) {
926:           //Up
927:           const prevIndex = (currentMenuIndex - 1 + menuOrder.length) % menuOrder.length;
928:           const prevMenu = menuOrder[prevIndex];
929:           getEntity.setProperty(`${config.displayId}.menu`, prevMenu);
930:           debug_message(prevIndex);
931:           playMenuSound(player, block, "move_button");
932:         } else if (MOVEX === 1 && MOVEY === 0) {
933:           //Down
934:           const nextIndex = (currentMenuIndex + 1) % menuOrder.length;
935:           const nextMenu = menuOrder[nextIndex];
936:           getEntity.setProperty(`${config.displayId}.menu`, nextMenu);
937:           debug_message(nextIndex);
938:           playMenuSound(player, block, "move_button");
939:         }
940:       }
941:     }
942:   }
943: 
944:   return {
945:     shouldUpdate: shouldUpdate,
946:     movement: { x: MOVEX, y: MOVEY }
947:   };
948: }
949: 
```

### Lines 962-1100

```javascript
962:     const config = getConfigByBlock(block.typeId);
963:     if (!config) return;
964:     const blockState = block.permutation.getState(config.stateKey);
965: 
966:     const getEntity = dimension.getEntitiesAtBlockLocation(location).find(e => e.typeId === config.displayId);
967: 
968:     if (getEntity && getEntity.typeId === config.displayId) {
969:       const currentMenu = getEntity.getProperty(`${config.displayId}.menu`);
970: 
971:       playMenuSound(player, block, "left_click");
972:       if (config.blockId === "ots_hotem:builder_table") {
973:         system.runTimeout(() => playMenuSound(player, block, "chicken_left_click"), 2);
974:       } else if (config.blockId === "ots_hotem:plot_table") {
975:         system.runTimeout(() => playMenuSound(player, block, "allay_left_click"), 2);
976:       }
977: 
978:       if (blockState === "default") {
979:         if (currentMenu && !currentMenu.startsWith("in_")) {
980: 
981:           //reset all sub-menu to 1 when accept in main menu
982:           const menuOrder = config.menuOrder;
983:           for (const mt of menuOrder) {
984:             getEntity.setProperty(config.strProps[mt], 0);
985:           }
986:           if (config.strProps[currentMenu]) {
987:             getEntity.setProperty(config.strProps[currentMenu], 1);
988:           }
989:           //=========================
990: 
991:           getEntity.setProperty(`${config.displayId}.menu`, `in_${currentMenu}`);
992:         }
993: 
994:         else if (currentMenu === "in_confirm") {
995:           const selectedStructure = getSelectedStructure(getEntity);
996:           if (player.hasTag('overtalesDev')) player.sendMessage(`§7Selected: ${selectedStructure}§r`);
997:           if (isBuildFull()) { rejectBuildFull(player, block, getEntity, selectedStructure); return; }
998: 
999:           playerExitInteraction(player, getEntity, block);
1000:           handleSelect(player, block, getEntity, selectedStructure);
1001:           //playMenuSound in handleSelect
1002:         }
1003: 
1004:         else if (currentMenu === "in_cancel") {
1005:           // Go back to previous in_* menu (in_mega)
1006:           getEntity.setProperty(`${config.displayId}.menu`, "in_mega");
1007:         }
1008: 
1009:         else if (currentMenu && currentMenu.startsWith("in_")) {
1010: 
1011:           // Only builder_table + mega category gets confirmation menu
1012:           if (block.typeId === "ots_hotem:builder_table" && currentMenu === "in_mega") {
1013:             getEntity.setProperty(`${config.displayId}.menu`, "in_confirm");
1014:             playMenuSound(player, block, "warning");
1015:           } else {
1016:             // Skip confirmation — go directly to handleSelect
1017:             const selectedStructure = getSelectedStructure(getEntity);
1018:             if (player.hasTag('overtalesDev')) player.sendMessage(`§7Selected: ${selectedStructure}§r`);
1019:             if (isBuildFull()) { rejectBuildFull(player, block, getEntity, selectedStructure); return; }
1020: 
1021:             playerExitInteraction(player, getEntity, block);
1022:             handleSelect(player, block, getEntity, selectedStructure);
1023:             //playMenuSound in handleSelect
1024:           }
1025:         }
1026:       } else if (blockState === "selected") {
1027:         const selectedStructure = getSelectedStructure(getEntity);
1028:         if (!selectedStructure || !STRUCTS[selectedStructure]) return;
1029: 
1030:         if (currentMenu && currentMenu === "build") {
1031:           // ====== Concurrent build limit — บล็อกก่อนหักมรกต (อยู่ใน UI ต่อ เหมือน emerald ไม่พอ) ======
1032:           if (isBuildFull()) { rejectBuildFull(player, block, getEntity, selectedStructure); return; }
1033: 
1034:           // ====== Check cost and remove player inventory ======
1035:           const COST = STRUCTS[selectedStructure]?.cost ?? 1;
1036:           const isSurvival = player.matches({ gameMode: GameMode.Survival });
1037: 
1038:           if (isSurvival) {
1039:             const emeraldCheck = playerInventoryCheck(player, COST);
1040: 
1041:             if (!emeraldCheck.success) {
1042:               getEntity.playAnimation(`${STRUCTS[selectedStructure]?.plot ? "animation.ots_hotem.allay.cancel" : "animation.ots_hotem.chicken.cancel"}`);
1043:               player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'ots_hotem:act.build_fail.emerald', with: ['\n', `${COST - emeraldCheck.totalEmeralds}`, `${emeraldCheck.totalEmeralds}`] }] });
1044:               playMenuSound(player, block, "refund", true);
1045:               playMenuSound(player, block, `${STRUCTS[selectedStructure]?.plot ? "allay_cancel" : "chicken_cancel"}`, true);
1046:               return;
1047:             }
1048:           }
1049: 
1050:           // ==========================
1051:           emeraldParticle(player, block, getEntity);
1052:           // ==========================
1053: 
1054:           playerExitInteraction(player, getEntity, block);
1055:           handleBuild(player, block, getEntity, selectedStructure);
1056: 
1057:         } else if (currentMenu && currentMenu === "cancel") {
1058:           if (isBuildFull()) { rejectBuildFull(player, block, getEntity, selectedStructure); return; }
1059: 
1060:           playerExitInteraction(player, getEntity, block);
1061:           handleCancel(player, block, getEntity, selectedStructure);
1062:           if (player.hasTag('overtalesDev')) player.sendMessage("cancel")
1063:           playMenuSound(player, block, "remove", false);
1064:         }
1065:       } else if (blockState === "completed") {
1066:         const selectedStructure = getSelectedStructure(getEntity);
1067:         if (!selectedStructure || !STRUCTS[selectedStructure]) return;
1068: 
1069:         if (currentMenu && currentMenu === "done") {
1070:           playerExitInteraction(player, getEntity, block);
1071:           handleDone(player, block, getEntity, selectedStructure);
1072:           if (player.hasTag('overtalesDev')) player.sendMessage("done")
1073:           playMenuSound(player, block, "completed", false);
1074: 
1075:         } else if (currentMenu && currentMenu === "remove") {
1076:           if (isBuildFull()) { rejectBuildFull(player, block, getEntity, selectedStructure); return; }
1077: 
1078:           if ((getEntity && getEntity.hasTag("ots_hotem:building")) ||
1079:             isHousePlotBuilding(block.dimension, selectedStructure)) {
1080:             getEntity.playAnimation(`${STRUCTS[selectedStructure]?.plot ? "animation.ots_hotem.allay.cancel" : "animation.ots_hotem.chicken.cancel"}`);
1081:             player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'ots_hotem:act.build_wait' }] });
1082:             playMenuSound(player, block, "warning", true);
1083:             playMenuSound(player, block, `${STRUCTS[selectedStructure]?.plot ? "allay_cancel" : "chicken_cancel"}`, true);
1084:             return;
1085:           }
1086:           playerExitInteraction(player, getEntity, block);
1087:           handleCancel(player, block, getEntity, selectedStructure); //use function handleCancel
1088:           if (player.hasTag('overtalesDev')) player.sendMessage("remove")
1089:           playMenuSound(player, block, "remove", false);
1090:         }
1091:       } else return;
1092:     }
1093:   }
1094: }
1095: 
1096: function handleBack(player) {
1097:   const blockHit = player.getBlockFromViewDirection({
1098:     includeLiquidBlocks: false,
1099:     includePassableBlocks: false,
1100:     maxDistance: 8,
```

### Lines 1110-1154

```javascript
1110: 
1111:     const blockState = block.permutation.getState(config.stateKey);
1112:     if (blockState !== "default") return; // Only allow back action in non-default state
1113: 
1114:     const getEntity = dimension.getEntitiesAtBlockLocation(location).find(e => e.typeId === config.displayId);
1115: 
1116:     if (getEntity && getEntity.typeId === config.displayId) {
1117:       const currentMenu = getEntity.getProperty(`${config.displayId}.menu`);
1118: 
1119:       if (!currentMenu || !currentMenu.startsWith("in_")) return;
1120: 
1121:       if (block.typeId === "ots_hotem:builder_table" && (currentMenu === "in_confirm" || currentMenu === "in_cancel")) {
1122:         // Go back to in_mega
1123:         getEntity.setProperty(`${config.displayId}.menu`, "in_mega");
1124:         if (player.hasTag('overtalesDev')) player.sendMessage("back");
1125:         playMenuSound(player, block, "right_click");
1126:         return;
1127:       }
1128: 
1129:       const prevMenu = currentMenu.replace("in_", "");
1130:       getEntity.setProperty(`${config.displayId}.menu`, prevMenu);
1131:       if (player.hasTag('overtalesDev')) player.sendMessage("back");
1132:       playMenuSound(player, block, "right_click");
1133:     }
1134:   }
1135: }
1136: 
1137: function removePreviewVillagers(dimension, blockLocation, rotation, structureData) {
1138:   if (!structureData?.meta?.size) return;
1139:   const [sizeX, sizeY, sizeZ] = structureData.meta.size;
1140: 
1141:   let offsetX = 0, offsetY = 0, offsetZ = 0;
1142:   if (structureData.meta.marker) {
1143:     const [mx, my, mz] = structureData.meta.marker;
1144:     const rm = rotatePoint(mx, mz, rotation, sizeX, sizeZ);
1145:     offsetX = -rm.x;
1146:     offsetY = -my;
1147:     offsetZ = -rm.z;
1148:   }
1149: 
1150:   let rSX = sizeX, rSZ = sizeZ;
1151:   if (rotation === 90 || rotation === 270) { rSX = sizeZ; rSZ = sizeX; }
1152: 
1153:   const fromLocation = {
1154:     x: Math.floor(blockLocation.x + offsetX),
```

### Lines 1190-1213

```javascript
1190:   activeBuildIds.delete(tickingId);
1191:   const h = buildSafetyTimers.get(tickingId);
1192:   if (h !== undefined) { system.clearRun(h); buildSafetyTimers.delete(tickingId); }
1193: }
1194: 
1195: function isBuildFull() { return activeBuildIds.size >= MAX_CONCURRENT_BUILDS; }
1196: 
1197: function rejectBuildFull(player, block, getEntity, selectedStructure) {
1198:   const isPlot = STRUCTS[selectedStructure]?.plot;
1199:   getEntity.playAnimation(isPlot ? "animation.ots_hotem.allay.cancel" : "animation.ots_hotem.chicken.cancel");
1200:   player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'ots_hotem:act.build_busy', with: ['\n'] }] });
1201:   playMenuSound(player, block, "refund", true);
1202:   playMenuSound(player, block, isPlot ? "allay_cancel" : "chicken_cancel", true);
1203: }
1204: 
1205: function createTickingArea(player, entityId, goldOrigin, sizeX, sizeY, sizeZ, swap, isMega, phase) {
1206:   const mgr = world.tickingAreaManager;
1207:   const tickingId = `ots_hotem:ticking_${phase}_${entityId}`;
1208:   acquireBuildSlot(tickingId);
1209:   const padXZ = 16;
1210:   const padY = 4;
1211: 
1212:   let halfX, halfZ;
1213:   if (isMega) {
```

### Lines 1238-1308

```javascript
1238:       releaseBuildSlot(tickingId); // ปลด slot หลังลบ area จริง → activeBuildIds.size ≈ จำนวน area จริง
1239:     }
1240:   }, 20);
1241: }
1242: 
1243: // จำหมวด+slot ที่เลือกไว้ก่อน cancel/remove เพื่อ restore เมนูให้ display ตัวใหม่ที่ respawn
1244: // key = "dimId|x,y,z" ของ table block; transient (ไม่ persist ข้าม reload)
1245: const pendingRestoreMenu = new Map();
1246: const restoreMenuKey = (dimId, loc) => `${dimId}|${loc.x},${loc.y},${loc.z}`;
1247: 
1248: function rememberTableMenu(block, config, getEntity) {
1249:   for (const mt of config.menuOrder) {
1250:     const slot = getEntity.getProperty(config.strProps[mt]);
1251:     if (slot > 0) {
1252:       pendingRestoreMenu.set(restoreMenuKey(block.dimension.id, block.location), { category: mt, slot });
1253:       return;
1254:     }
1255:   }
1256: }
1257: 
1258: function applyRememberedMenu(display, config, dimId, loc) {
1259:   const key = restoreMenuKey(dimId, loc);
1260:   const pending = pendingRestoreMenu.get(key);
1261: 
1262:   if (!pending) return;
1263: 
1264:   // Restore menu -> sub-menu -> update cost -> delete key
1265:   display.setProperty(`${config.displayId}.menu`, `in_${pending.category}`);
1266:   display.setProperty(config.strProps[pending.category], pending.slot);
1267:   updateSlotCost(display, config, pending.category, pending.slot);
1268:   pendingRestoreMenu.delete(key);
1269: }
1270: 
1271: function handleBuild(player, block, getEntity, selectedStructure) {
1272:   const structureData = STRUCTS[selectedStructure];
1273:   const entityId = getEntity.id;
1274: 
1275:   if (!structureData || !structureData.meta || !structureData.meta.size) return;
1276: 
1277:   const [sizeX, sizeY, sizeZ] = structureData.meta.size;
1278: 
1279:   const config = getConfigByBlock(block.typeId);
1280:   if (!config) return;
1281: 
1282:   getEntity.addTag("ots_hotem:building"); // กำลังสร้าง async อยู่ (กันลบบ้าน/โต๊ะระหว่างนี้)
1283:   if (player.matches({ gameMode: GameMode.Survival })) getEntity.addTag("ots_hotem:paid_emerald"); // จ่าย emerald จริง (survival)
1284: 
1285:   const buildSpeed = world.getDynamicProperty('ots_hotem:setting_build_speed') ?? 1;
1286:   const totalSec = sizeY * (0.2 / buildSpeed); // sizeY layers × (4/buildSpeed ticks × 0.05s)
1287:   const buildSoundKey = totalSec < 2.42 ? "build15" : totalSec < 4.0 ? "build30" : "build50";
1288: 
1289:   playMenuSound(player, block, "building", false);
1290:   player.dimension.spawnParticle('ots_hotem:villager_spark', block.center());
1291: 
1292:   const directionData = structureDirection(block);
1293: 
1294:   // ===== Mega Floor Build Logic =====
1295:   const isMega = structureData.mega === true;
1296: 
1297:   const centerHouse = Math.floor(structureData.plot ? sizeZ / 2 : sizeX / 2);
1298:   const directionOffsets = {
1299:     north: { x: 0, z: centerHouse },
1300:     south: { x: 0, z: -centerHouse },
1301:     east: { x: -centerHouse, z: 0 },
1302:     west: { x: centerHouse, z: 0 },
1303:   };
1304:   const dirOff = directionOffsets[directionData.blockDirection];
1305:   const goldOrigin = {
1306:     x: block.center().x + dirOff.x,
1307:     y: block.location.y - 1,
1308:     z: block.center().z + dirOff.z
```

### Lines 1320-1391

```javascript
1320:   const dirOffParticle = directionParticleOffsets[directionData.blockDirection];
1321:   const particlePos = {
1322:     x: block.center().x + dirOffParticle.x,
1323:     y: block.location.y,
1324:     z: block.center().z + dirOffParticle.z
1325:   };
1326: 
1327:   // swap X/Z when the structure is rotated
1328:   const swap = directionData.rotation === 90 || directionData.rotation === 270;
1329:   const particleSizeX = (swap ? sizeZ : sizeX) / 2;
1330:   const particleSizeZ = (swap ? sizeX : sizeZ) / 2;
1331: 
1332:   const molang_size = new MolangVariableMap();
1333:   molang_size.setFloat("variable.particlesizex", particleSizeX + 0.1);
1334:   molang_size.setFloat("variable.particlesizez", particleSizeZ + 0.1);
1335:   molang_size.setFloat("variable.particlesizey", 4);
1336: 
1337:   const getChicken = getEntity.dimension.getEntities({
1338:     location: block.location,
1339:     maxDistance: 1.5,
1340:     type: structureData.plot ? "ots_hotem:allay" : "ots_hotem:chicken"
1341:   })[0];
1342: 
1343:   if (getChicken) {
1344:     getChicken.nameTag = "§r";
1345:   }
1346: 
1347:   function afterBuildFinish() {
1348:     if (getEntity && getEntity.isValid) getEntity.removeTag("ots_hotem:building"); // สร้างเสร็จ → ปลดล็อก remove
1349: 
1350:     if (getEntity && getEntity.hasTag("ots_hotem:paid_emerald")) {
1351:       player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.build_complete', with: ['\n', `${structureData.cost ?? 1}`] }] });
1352:     }
1353:     //player.dimension.spawnParticle('ots_hotem:grad_select_y1', { x: particlePos.x, y: particlePos.y + 0.01, z: particlePos.z }, molang_size);
1354:     player.dimension.spawnParticle('ots_hotem:grad_select_x1', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_size);
1355:     player.dimension.spawnParticle('ots_hotem:grad_select_x2', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_size);
1356:     player.dimension.spawnParticle('ots_hotem:grad_select_z1', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_size);
1357:     player.dimension.spawnParticle('ots_hotem:grad_select_z2', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_size);
1358: 
1359:     if (getChicken) {
1360:       getChicken.nameTag = "[ Confirm Structure ]";
1361:     }
1362: 
1363:     // remove preview villagers after build finish
1364:     player.dimension.playSound("beacon.power", block.location, { volume: 1, pitch: 1 + Math.random() * 0.2 });
1365:     removePreviewVillagers(player.dimension, block.location, directionData.rotation, structureData);
1366: 
1367:     // ผูก plot_table เข้ากับบ้านหลัก: tag = ชื่อบ้าน (สำหรับ matching icon)
1368:     if (isMega) {
1369:       const TAG_HALF = 50; // 100x1x100 จาก goldOrigin
1370:       const tableVol = new BlockVolume(
1371:         { x: goldOrigin.x - TAG_HALF, y: block.location.y, z: goldOrigin.z - TAG_HALF },
1372:         { x: goldOrigin.x + TAG_HALF, y: block.location.y, z: goldOrigin.z + TAG_HALF }
1373:       );
1374:       const found = player.dimension.getBlocks(tableVol, { includeTypes: ["ots_hotem:plot_table"] }, true);
1375:       for (const loc of found.getBlockLocationIterator()) {
1376:         setMegaHouse(player.dimension.id, loc, selectedStructure); // persist บ้านตามตำแหน่งโต๊ะ (ทนการ re-place)
1377:         const tEntity = player.dimension.getEntitiesAtBlockLocation(loc).find(e => e.typeId === "ots_hotem:plot_table_display");
1378:         if (tEntity) {
1379:           for (const tg of tEntity.getTags()) if (tg.includes("mega_house")) tEntity.removeTag(tg); // กัน tag เก่าค้าง (รวมแบบไม่มี prefix เดิม)
1380:           tEntity.addTag("ots_hotem:" + selectedStructure);
1381:         }
1382:       }
1383:     }
1384:   }
1385: 
1386:   if (isMega) {
1387:     const floorMissing = EXPAND_FLOOR_PARTS.filter(n => !STRUCTS[n]);
1388: 
1389:     const decorAnchors = [];
1390:     function spawnDecorModel() {
1391:       if (!isMega) return;
```

### Lines 1404-1495

```javascript
1404:       const dirToRot = { north: 180, east: 90, south: 0, west: 270 };
1405:       let di = 0;
1406: 
1407:       function placeNextDecor() {
1408:         if (di >= anchors.length) return;
1409:         const a = anchors[di++];
1410:         const advance = () => system.runTimeout(() => placeNextDecor(), BUILD_TICK.delay);
1411:         const decorName = DECOR_STRUCTURES[Math.floor(Math.random() * DECOR_STRUCTURES.length)];
1412: 
1413:         if (!decorName || !STRUCTS[decorName]) { advance(); return; }
1414: 
1415:         const decorRot = dirToRot[a.dir] ?? 0;
1416:         // ไม่มี protect เพราะทำใน handleSelect ไปแล้ว
1417:         placeStructurePreview(decorName, player.dimension, { x: a.x, y: a.y, z: a.z }, decorRot, advance, true);
1418:       }
1419: 
1420:       placeNextDecor();
1421:     }
1422: 
1423:     // ===== create tickingArea =====
1424:     const tickingId = createTickingArea(player, entityId, goldOrigin, sizeX, sizeY, sizeZ, swap, isMega, 'build');
1425: 
1426:     if (floorMissing.length === 0) {
1427: 
1428:       //setCameraWhileLoad(player, block, directionData, false);
1429: 
1430:       let partIndex = 0;
1431:       function placeNextFloorPart() {
1432:         if (partIndex >= EXPAND_FLOOR_PARTS.length) {
1433:           // All floor parts done — now place house (real)
1434:           system.runTimeout(() => {
1435:             playMenuSound(player, block, buildSoundKey, false);
1436:             placeStructure(selectedStructure, player.dimension, block.location, directionData.rotation, 'layer', goldOrigin, () => {
1437:               if (getEntity && getEntity.isValid) {
1438:                 getEntity.setProperty(`${config.displayId}.interact`, false);
1439:                 afterBuildFinish();
1440:               }
1441: 
1442:               spawnDecorModel(); // decor โผล่หลังบ้านหลักสร้างเสร็จ
1443:               removeTickingArea(player, tickingId);
1444:             });
1445:             //setCameraWhileLoad(player, block, directionData, true);
1446:           }, BUILD_TICK.delay * 20); // delay to ensure all floor parts are placed and reduce spike
1447: 
1448:           if (player.hasTag('overtalesDev')) player.sendMessage('§aAll parts done!§r');
1449:           return;
1450:         }
1451: 
1452:         const fname = EXPAND_FLOOR_PARTS[partIndex];
1453: 
1454:         // Wait for chunks to load after teleport before placing
1455:         system.runTimeout(() => {
1456:           try {
1457:             placeFloorStructure(fname, player.dimension, goldOrigin, directionData.rotation, false, () => {
1458:               partIndex++;
1459:               system.runTimeout(() => placeNextFloorPart(), BUILD_TICK.delay);
1460:             }, decorAnchors);
1461:           } catch (e) {
1462:             partIndex++;
1463:             system.runTimeout(() => placeNextFloorPart(), BUILD_TICK.delay);
1464:           }
1465:         }, 1);
1466:       }
1467:       placeNextFloorPart();
1468:     } else {
1469:       playMenuSound(player, block, buildSoundKey, false);
1470:       placeStructure(selectedStructure, player.dimension, block.location, directionData.rotation, 'layer', goldOrigin, () => {
1471:         if (getEntity && getEntity.isValid) {
1472:           getEntity.setProperty(`${config.displayId}.interact`, false);
1473:           afterBuildFinish();
1474:         }
1475: 
1476:         removeTickingArea(player, tickingId);
1477:       });
1478:     }
1479:   } else {
1480:     // ===== create tickingArea =====
1481:     const tickingId = createTickingArea(player, entityId, goldOrigin, sizeX, sizeY, sizeZ, swap, isMega, 'build');
1482: 
1483:     playMenuSound(player, block, buildSoundKey, false);
1484:     placeStructure(selectedStructure, player.dimension, block.location, directionData.rotation, 'layer', goldOrigin, () => {
1485:       if (getEntity && getEntity.isValid) {
1486:         getEntity.setProperty(`${config.displayId}.interact`, false);
1487:         afterBuildFinish();
1488:       }
1489: 
1490:       removeTickingArea(player, tickingId);
1491:     });
1492:   }
1493: 
1494:   // กำหนด state เป็น completed สำหรับ center block
1495:   const resolveCompleted = {
```

### Lines 1525-1543

```javascript
1525:         [config.stateKey]: "completed",
1526:         "minecraft:cardinal_direction": directionData.blockDirection,
1527:         [config.connectKey]: "left"
1528:       }));
1529:     }
1530:   }
1531: 
1532:   getEntity.setProperty(`${config.displayId}.menu`, "done"); //สำหรับแสดงเมนู done/remove ทันทีหลัง build
1533: }
1534: 
1535: function playerInventoryCheck(player, COST) {
1536:   const inventory = player.getComponent("inventory").container;
1537:   let totalEmeralds = 0;
1538: 
1539:   // นับจำนวน emerald ทั้งหมด
1540:   for (let i = 0; i < inventory.size; i++) {
1541:     const item = inventory.getItem(i);
1542:     if (item && item.typeId === "minecraft:emerald_block") {
1543:       totalEmeralds += item.amount;
```

### Lines 1588-1666

```javascript
1588:   for (const loc of getMegaHouseLocations(dimension.id, houseName)) {
1589:     const disp = dimension.getEntitiesAtBlockLocation(loc).find(e => e.typeId === "ots_hotem:plot_table_display");
1590:     if (disp && disp.hasTag("ots_hotem:building")) return true;
1591:   }
1592:   return false;
1593: }
1594: 
1595: function handleCancel(player, block, getEntity, selectedStructure) {
1596:   const config = getConfigByBlock(block.typeId);
1597:   if (!config) return;
1598: 
1599:   removeProtectedVolumeAtTable(block.location, player.dimension.id);
1600: 
1601:   const directionData = structureDirection(block);
1602: 
1603:   const entityId = getEntity.id;
1604:   const structureName = `ots_hotem:${entityId}`;
1605: 
1606:   const structureData = STRUCTS[selectedStructure];
1607:   if (!structureData || !structureData.meta || !structureData.meta.size) return;
1608: 
1609:   if (config.blockId === "ots_hotem:builder_table") rememberTableMenu(block, config, getEntity);
1610: 
1611:   removePreviewVillagers(player.dimension, block.location, directionData.rotation, structureData);
1612: 
1613:   const [sizeX, sizeY, sizeZ] = structureData.meta.size;
1614: 
1615:   const centerX = block.location.x;
1616:   const centerY = block.location.y;
1617:   const centerZ = block.location.z;
1618: 
1619:   let offsetX = 0, offsetY = 0, offsetZ = 0;
1620: 
1621:   if (structureData.meta.marker) {
1622:     const [markerX, markerY, markerZ] = structureData.meta.marker;
1623:     const rotatedMarker = rotatePoint(markerX, markerZ, directionData.rotation, sizeX, sizeZ);
1624:     offsetX = -rotatedMarker.x;
1625:     offsetY = -markerY;
1626:     offsetZ = -rotatedMarker.z;
1627:   }
1628: 
1629:   let rotatedSizeX = sizeX;
1630:   let rotatedSizeZ = sizeZ;
1631: 
1632:   if (directionData.rotation === 90 || directionData.rotation === 270) {
1633:     rotatedSizeX = sizeZ;
1634:     rotatedSizeZ = sizeX;
1635:   }
1636: 
1637:   const rawFromX = centerX + offsetX;
1638:   const rawFromY = centerY + offsetY;
1639:   const rawFromZ = centerZ + offsetZ;
1640: 
1641:   const rawToX = rawFromX + rotatedSizeX;
1642:   const rawToZ = rawFromZ + rotatedSizeZ;
1643: 
1644:   const buffer = structureData.single ? 1 : 0;
1645:   const placeLocation = {
1646:     x: Math.min(rawFromX, rawToX) + buffer,
1647:     y: rawFromY,
1648:     z: Math.min(rawFromZ, rawToZ) + buffer
1649:   };
1650: 
1651:   // ===== Emerald return logic =====
1652:   const getState = block.permutation.getState(config.stateKey);
1653:   if (getState === "completed") {
1654:     const COST = structureData.cost ?? 1;
1655:     const isPlot = structureData.plot === true;
1656:     // คืน emerald เฉพาะเมื่อจ่ายจริงตอน build (survival)
1657:     if (getEntity && getEntity.hasTag("ots_hotem:paid_emerald")) {
1658: 
1659:       const FACING_VECTOR = {
1660:         north: { x: 0, z: -1 },
1661:         south: { x: 0, z: 1 },
1662:         east: { x: 1, z: 0 },
1663:         west: { x: -1, z: 0 },
1664:       };
1665: 
1666:       const dir = block.permutation.getState("minecraft:cardinal_direction");
```

### Lines 1692-1710

```javascript
1692: 
1693:       system.runTimeout(() => {
1694:         if (!isPlot) {
1695:           player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.builder_table.refund', with: ['\n', `${COST}`] }] });
1696:         } else {
1697:           player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.plot_table.refund', with: ['\n', `${COST}`] }] });
1698:         }
1699:         playMenuSound(player, block, "refund", false);
1700:       }, 10);
1701:     }
1702:   }
1703:   // ================================
1704: 
1705:   // ===== Cleanup fireworks =====
1706:   const getFirework = getEntity.dimension.getEntities({
1707:     location: getEntity.location,
1708:     maxDistance: 50,
1709:     type: "ots_hotem:firework"
1710:   })
```

### Lines 1729-1776

```javascript
1729:   const dirOff = directionParticleOffsets[directionData.blockDirection];
1730:   const particlePos = {
1731:     x: block.center().x + dirOff.x,
1732:     y: block.location.y,
1733:     z: block.center().z + dirOff.z
1734:   };
1735: 
1736:   // swap X/Z when the structure is rotated
1737:   const swap = directionData.rotation === 90 || directionData.rotation === 270;
1738:   const particleSizeX = (swap ? sizeZ : sizeX) / 2;
1739:   const particleSizeZ = (swap ? sizeX : sizeZ) / 2;
1740: 
1741:   const molang_size = new MolangVariableMap();
1742:   molang_size.setFloat("variable.particlesizex", particleSizeX + 0.1);
1743:   molang_size.setFloat("variable.particlesizez", particleSizeZ + 0.1);
1744:   molang_size.setFloat("variable.particlesizey", sizeY / 4 + 0.1);
1745: 
1746:   player.dimension.spawnParticle('ots_hotem:block_destruct', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_size);
1747:   player.dimension.spawnParticle('ots_hotem:villager_angry', block.center());
1748:   // ================================
1749: 
1750:   function restoreHouseAndCleanup() {
1751:     if (!structureData.plot) {
1752:       const structure = world.structureManager.get(structureName);
1753:       if (structure && structure.isValid) {
1754:         world.structureManager.place(
1755:           structure,
1756:           player.dimension,
1757:           placeLocation,
1758:           {
1759:             includeEntities: false, includeBlocks: true,
1760:             animationMode: "Layers", animationSeconds: 0.09 // add animation mode 'Layers' and animation time for HUGE reduce script spike | 0.09 for avoid falling block
1761:           }
1762:         );
1763:       }
1764: 
1765:       system.runTimeout(() => { structureDelete(getEntity, player); }, 20); //delay for structure place layers animation
1766:       if (getEntity && getEntity.isValid) getEntity.remove();
1767:       system.runTimeout(() => {
1768:         //block.setType("minecraft:air");
1769:         restoreTable(block, config, directionData.blockDirection)
1770:       }, 1); //delay for remove builder table
1771: 
1772:     } else {
1773:       const savedDirection = directionData.blockDirection;
1774:       const blockLocation = block.location;
1775: 
1776:       //===== Clear waterLogged =====
```

### Lines 1800-1872

```javascript
1800: 
1801:         player.dimension.fillBlocks(new BlockVolume(volFrom1, volTo1), 'minecraft:air');
1802:         player.dimension.fillBlocks(new BlockVolume(volFrom2, volTo2), 'minecraft:air');
1803:       }
1804:       //=============================
1805: 
1806:       const hasTag = getEntity.hasTag("ots_hotem:player_placed");
1807:       rememberTableMenu(block, config, getEntity);
1808: 
1809:       if (!hasTag) {
1810:         placeStructure("plot_floor", player.dimension, blockLocation, directionData.rotation, 'normal', undefined, () => {
1811:           const decorName = DECOR_STRUCTURES[Math.floor(Math.random() * DECOR_STRUCTURES.length)];
1812:           if (decorName && STRUCTS[decorName]) {
1813:             recordProtectedBuild(decorName, blockLocation, directionData.rotation, player.dimension, blockLocation); // protect restored decor (key=โต๊ะ lot นี้)
1814:             placeStructurePreview(decorName, player.dimension, blockLocation, directionData.rotation, null, true);
1815:           }
1816: 
1817:           const targetBlock = player.dimension.getBlock(blockLocation);
1818:           if (targetBlock) {
1819:             targetBlock.setPermutation(BlockPermutation.resolve("ots_hotem:plot_table", {
1820:               "minecraft:cardinal_direction": savedDirection,
1821:               "ots_hotem:plot_table.state": "default"
1822:             }));
1823:           }
1824:         });
1825: 
1826:         if (getEntity && getEntity.isValid) getEntity.remove();
1827:         block.setType("minecraft:air");
1828: 
1829:       } else {
1830:         const structure = world.structureManager.get(structureName);
1831:         if (structure && structure.isValid) {
1832:           world.structureManager.place(
1833:             structure,
1834:             player.dimension,
1835:             placeLocation,
1836:             {
1837:               includeEntities: false, includeBlocks: true,
1838:               animationMode: "Layers", animationSeconds: 0.09 // add animation mode 'Layers' and animation time for HUGE reduce script spike | 0.09 for avoid falling block
1839:             }
1840:           );
1841:         }
1842: 
1843:         system.runTimeout(() => { structureDelete(getEntity, player); }, 20); //delay for structure place layers animation
1844: 
1845:         if (getEntity && getEntity.isValid) getEntity.remove();
1846:         //system.runTimeout(() => { block.setType("minecraft:air"); }, 1); //delay for remove plot table
1847:         system.runTimeout(() => {
1848:           restoreTable(block, config, savedDirection, true)
1849:         }, 1); //delay for remove plot table
1850:       }
1851:     }
1852:   }
1853: 
1854:   // ===== Restore floor backups (mega) — sequential =====
1855:   const isMega = structureData.mega === true;
1856: 
1857:   if (isMega) {
1858:     // sweep decor lots owned by this house (covers preview-cancel where plot tables don't exist yet)
1859:     removeProtectedVolumesByOwner(block.location, player.dimension.id);
1860: 
1861:     const centerHouse = Math.floor(structureData.plot ? sizeZ / 2 : sizeX / 2);
1862:     const directionOffsets = {
1863:       north: { x: 0, z: centerHouse },
1864:       south: { x: 0, z: -centerHouse },
1865:       east: { x: -centerHouse, z: 0 },
1866:       west: { x: centerHouse, z: 0 },
1867:     };
1868:     const dirOff = directionOffsets[directionData.blockDirection];
1869:     const goldOrigin = {
1870:       x: block.center().x + dirOff.x,
1871:       y: block.location.y - 1,
1872:       z: block.center().z + dirOff.z
```

### Lines 1897-1917

```javascript
1897: 
1898:           removeProtectedVolumeAtTable(expBlock.location, player.dimension.id);
1899:           clearMegaHouse(player.dimension.id, expBlock.location); // รื้อบ้าน → ล้าง house store ของโต๊ะนี้
1900: 
1901:           if (getState === "completed") {
1902:             const expEntity = expBlock.dimension.getEntitiesAtBlockLocation(expBlock.location).find(e => e.typeId === expConfig.displayId);
1903: 
1904:             const expSelectedStructure = expEntity ? getSelectedStructure(expEntity) : null;
1905:             const expStructureData = expSelectedStructure ? STRUCTS[expSelectedStructure] : null;
1906:             const COST = expStructureData?.cost ?? 1;
1907: 
1908:             // คืน emerald เฉพาะ plot table ที่จ่ายจริงตอน build (survival)
1909:             if (expEntity && expEntity.hasTag("ots_hotem:paid_emerald")) {
1910:               const MAX_STACK = 64;
1911:               let remaining = COST;
1912:               while (remaining > 0) {
1913:                 const amount = Math.min(remaining, MAX_STACK);
1914:                 player.dimension.spawnItem(new ItemStack("minecraft:emerald_block", amount), {
1915:                   x: block.location.x + 0.5,
1916:                   y: block.location.y + 0.5,
1917:                   z: block.location.z + 0.5
```

### Lines 1938-1967

```javascript
1938:       }
1939:       // ================================
1940: 
1941:       let partIndex = 0;
1942:       function restoreNextFloorPart() {
1943:         if (partIndex >= EXPAND_FLOOR_PARTS.length) {
1944:           // All floor parts restored — now restore house backup and cleanup
1945:           system.runTimeout(() => structureDelete(getEntity, player), 20); //delay for structure place layers animation
1946:           if (getEntity && getEntity.isValid) getEntity.remove();
1947:           //block.setType("minecraft:air");
1948:           restoreTable(block, config, directionData.blockDirection)
1949:           removeTickingArea(player, tickingId);
1950:           return;
1951:         }
1952: 
1953:         const floorPartName = `ots_hotem:${entityId}_f${partIndex + 1}`;
1954:         const floorStructure = world.structureManager.get(floorPartName);
1955: 
1956:         if (floorStructure && floorStructure.isValid) {
1957:           const fname = EXPAND_FLOOR_PARTS[partIndex];
1958:           const fEntry = STRUCTS[fname];
1959: 
1960:           if (fEntry) {
1961:             const [fSX, fSY, fSZ] = fEntry.meta.size;
1962:             const fMarker = fEntry.meta.marker;
1963: 
1964:             let fOffX = 0, fOffY = 0, fOffZ = 0;
1965:             if (fMarker) {
1966:               const rm = rotatePoint(fMarker[0], fMarker[2], directionData.rotation, fSX, fSZ);
1967:               fOffX = Math.floor(-rm.x);
```

### Lines 1983-2002

```javascript
1983:             const fPlaceLocation = {
1984:               x: Math.min(fx0, fx1),
1985:               y: fy0,
1986:               z: Math.min(fz0, fz1)
1987:             };
1988: 
1989:             try {
1990:               world.structureManager.place(
1991:                 floorStructure,
1992:                 player.dimension,
1993:                 fPlaceLocation,
1994:                 {
1995:                   includeEntities: false, includeBlocks: true,
1996:                   animationMode: "Layers", animationSeconds: 0.09 // add animation mode 'Layers' and animation time for HUGE reduce script spike | 0.09 for avoid falling block
1997:                 }
1998:               );
1999:               if (getEntity && getEntity.isValid) getEntity.remove();
2000:               block.setType("minecraft:air");
2001:             } catch { }
2002:           }
```

### Lines 2008-2089

```javascript
2008:       restoreNextFloorPart();
2009:     }, 1); // ปิด system.runTimeout ที่หน่วงให้ ticking area โหลด chunk ก่อน cleanup
2010:   } else {
2011:     restoreHouseAndCleanup();
2012:   }
2013: }
2014: 
2015: function handleSelect(player, block, getEntity, selectedStructure) {
2016:   const config = getConfigByBlock(block.typeId);
2017:   if (!config) return;
2018:   const directionData = structureDirection(block);
2019: 
2020:   const entityId = getEntity.id;
2021:   const structureName = `ots_hotem:${entityId}`;
2022: 
2023:   // ดึงข้อมูลขนาดจาก structure ที่เลือก
2024:   const structureData = STRUCTS[selectedStructure];
2025:   if (!structureData || !structureData.meta || !structureData.meta.size) return;
2026: 
2027:   const [sizeX, sizeY, sizeZ] = structureData.meta.size;
2028:   const isMega = structureData.mega === true;
2029: 
2030:   // คำนวณตำแหน่งสำหรับบันทึก structure
2031:   const centerX = block.location.x;
2032:   const centerY = block.location.y;
2033:   const centerZ = block.location.z;
2034: 
2035:   // คำนวณตำแหน่งเริ่มต้นและสิ้นสุด (ใช้ marker หากมี)
2036:   let offsetX = 0, offsetY = 0, offsetZ = 0;
2037: 
2038:   if (structureData.meta.marker) {
2039:     const [markerX, markerY, markerZ] = structureData.meta.marker;
2040:     const rotatedMarker = rotatePoint(markerX, markerZ, directionData.rotation, sizeX, sizeZ);
2041:     offsetX = -rotatedMarker.x;
2042:     offsetY = -markerY;
2043:     offsetZ = -rotatedMarker.z;
2044:   }
2045: 
2046:   // คำนวณขนาดของ structure หลังหมุน
2047:   let rotatedSizeX = sizeX;
2048:   let rotatedSizeZ = sizeZ;
2049: 
2050:   // สำหรับการหมุน 90° และ 270° ขนาด X และ Z จะสลับกัน
2051:   if (directionData.rotation === 90 || directionData.rotation === 270) {
2052:     rotatedSizeX = sizeZ;
2053:     rotatedSizeZ = sizeX;
2054:   }
2055: 
2056:   // คำนวณ raw from/to (พื้นที่เต็มของ structure)
2057:   const rawFromX = centerX + offsetX;
2058:   const rawFromY = centerY + offsetY;
2059:   const rawFromZ = centerZ + offsetZ;
2060: 
2061:   const rawToX = rawFromX + rotatedSizeX;
2062:   const rawToY = rawFromY + sizeY;
2063:   const rawToZ = rawFromZ + rotatedSizeZ;
2064: 
2065:   // ใช้ min/max เพื่อให้แน่ใจว่า from < to เสมอ (พื้นที่เต็ม - สำหรับ place/preview)
2066:   const fullFromLocation = {
2067:     x: Math.min(rawFromX, rawToX),
2068:     y: Math.min(rawFromY, rawToY),
2069:     z: Math.min(rawFromZ, rawToZ)
2070:   };
2071: 
2072:   const fullToLocation = {
2073:     x: Math.max(rawFromX, rawToX),
2074:     y: Math.max(rawFromY, rawToY),
2075:     z: Math.max(rawFromZ, rawToZ)
2076:   };
2077: 
2078:   // ===== world bounds =====
2079:   const heightRange = block.dimension.heightRange;
2080:   const WORLD_MAX_Y = heightRange.max;
2081: 
2082:   if (fullFromLocation.y >= WORLD_MAX_Y || fullToLocation.y >= WORLD_MAX_Y) {
2083:     player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.out_of_bound' }] });
2084:     player.dimension.spawnParticle('ots_hotem:villager_angry', block.center());
2085:     playMenuSound(player, block, "cancel", false);
2086:     playMenuSound(player, block, "warning", false);
2087:     playMenuSound(player, block, `${structureData.plot ? "allay_cancel" : "chicken_cancel"}`, false);
2088:     getEntity.setProperty(`${config.displayId}.interact`, false);
2089:     return;
```

[Excerpt limit reached.]

_Total lines: 3313; matching lines: 400._

## `scripts/ots/hotem/ots_core.js`

### Lines 1-13

```javascript
1: import { world, system, BlockTypes, BlockPermutation, BlockVolume } from '@minecraft/server';
2: import { STRUCTS, loadStructurePayload } from './main.js';
3: import { blockFloatTypes } from './vanilla_blocks.js';
4: 
5: // ==================== CONFIGURATION SETTINGS ====================
6: const BUILD_TICK = {
7:   delay: 1, // default: 3
8: };
9: 
10: // Minecraft Script API Direction enum mapping
11: const DIRECTION_STRINGS = {
12:   NORTH: 'north', SOUTH: 'south', EAST: 'east', WEST: 'west', UP: 'up', DOWN: 'down'
13: };
```

### Lines 60-78

```javascript
60:     return NUMERIC_ROTATION_ORDER[newIndex];
61:   }
62: 
63:   return direction;
64: }
65: 
66: function rotatePoint(x, z, rotationDegrees, sizeX, sizeZ) {
67:   // Based on StructureRotation enumeration: None, Rotate90, Rotate180, Rotate270
68:   // Rotation is clockwise around Y-axis
69:   switch (rotationDegrees) {
70:     case 90:  // Rotate90
71:       return { x: z, y: 0, z: sizeX - 1 - x };
72:     case 180: // Rotate180
73:       return { x: sizeX - 1 - x, y: 0, z: sizeZ - 1 - z };
74:     case 270: // Rotate270
75:       return { x: sizeZ - 1 - z, y: 0, z: x };
76:     default:  // None
77:       return { x, y: 0, z };
78:   }
```

### Lines 358-376

```javascript
358:       }
359:     }
360:     // val 0, 5, 10-15: center/stem/all-cap — no rotation needed
361:   }
362: 
363:   // ==================== AUTO-CONNECTING BLOCK CLEANUP ====================
364: 
365:   // Rotate rail_direction so rails keep their shape under structure rotation.
366:   // Single 90° step map in N->W->S->E order (matches rotateCardinalDirection).
367:   // Used by: rail (0-9), powered_rail/detector_rail/activator_rail (0-5).
368:   if (blockType.includes('rail') && typeof states['rail_direction'] === 'number') {
369:     const RAIL_STEP = [1, 0, 4, 5, 3, 2, 9, 6, 7, 8];
370:     const steps = ((rotationSteps % 4) + 4) % 4;
371:     let rd = states['rail_direction'];
372:     for (let s = 0; s < steps; s++) rd = RAIL_STEP[rd] ?? rd;
373:     states['rail_direction'] = rd;
374:   }
375: 
376:   // Remove wall connection states so they recalculate based on neighbors
```

### Lines 437-456

```javascript
437:     let wp = t.createDefaultBlockPermutation();
438:     for (const [k, v] of Object.entries(waterStates)) { try { wp = wp.withState(k, v); } catch { } }
439:     return wp;
440:   }
441:   return null;
442: }
443: 
444: // Divide structure placement into 4 quadrants for performance optimization
445: function divideStructureIntoQuadrants(runs, sizeX, sizeZ) {
446:   const quadrants = [[], [], [], []]; // [Q1-Red, Q2-Yellow, Q3-Green, Q4-Blue]
447:   const halfX = Math.floor(sizeX / 2);
448:   const halfZ = Math.floor(sizeZ / 2);
449: 
450:   for (const [pid, arr] of runs) {
451:     const q1_runs = [], q2_runs = [], q3_runs = [], q4_runs = [];
452: 
453:     for (let i = 0; i < arr.length; i += 6) {
454:       const x0 = arr[i], z0 = arr[i + 2];
455:       const x1 = arr[i + 3], z1 = arr[i + 5];
456: 
```

### Lines 636-654

```javascript
636:     try {
637:       dim.getBlock({ x, y, z })?.setPermutation(info.perm);
638:       if (topInfo) dim.getBlock({ x, y: y + 1, z })?.setPermutation(topInfo.perm);
639:     } catch { }
640:     yield;
641:   }
642: 
643:   // Pass B: orphan upper halves (no matching bottom in this structure)
644:   for (const [key, info] of doorAt) {
645:     if (!info.isUpper) continue;
646:     const [xs, ys, zs] = key.split(',');
647:     const x = +xs, y = +ys, z = +zs;
648:     if (doorAt.has(`${x},${y - 1},${z}`)) continue;
649:     try { dim.getBlock({ x, y, z })?.setPermutation(info.perm); } catch { }
650:     yield;
651:   }
652: 
653:   // Banner pass: place after all non-banner blocks so the adjacent support is stable.
654:   for (const [key, perm] of bannerAt) {
```

### Lines 727-815

```javascript
727:     if (layerRuns.length > 0) {
728:       result.push([pid, new Int32Array(layerRuns)]);
729:     }
730:   }
731:   return result;
732: }
733: 
734: function placeStructure(name, dim, origin, rot = 0, mode = 'normal', goldOrigin = null, onComplete = null) {
735:   // Load payload lazily — only the structure actually being placed is parsed
736:   loadStructurePayload(name).then((entry) => {
737:     _placeStructureLoaded(entry, name, dim, origin, rot, mode, goldOrigin, onComplete);
738:   }).catch((e) => {
739:     //world.sendMessage(`§c[!] Failed to load structure:§r ${name}`);
740:   });
741: }
742: 
743: function _placeStructureLoaded(entry, name, dim, origin, rot, mode, goldOrigin, onComplete) {
744:   const { meta, palette, runs, overlay } = entry;
745:   const sizeX = meta.size[0], sizeY = meta.size[1], sizeZ = meta.size[2];
746:   const marker = meta.marker;
747: 
748:   // Calculate offset based on marker position
749:   let offsetX = 0, offsetY = 0, offsetZ = 0;
750:   if (marker) {
751:     // Rotate marker position if structure is rotated
752:     const rotatedMarker = rotatePoint(marker[0], marker[2], rot, sizeX, sizeZ);
753:     offsetX = Math.floor(-rotatedMarker.x);
754:     offsetY = Math.floor(-marker[1]);
755:     offsetZ = Math.floor(-rotatedMarker.z);
756:   }
757: 
758:   if (mode === 'layer') {
759:     // Layer mode: one layer per phase; inter-layer delay preserved for animation UX
760:     let y = 0;
761:     function nextLayer() {
762:       const buildSpeed = world.getDynamicProperty('ots_hotem:setting_build_speed') ?? 1;
763:       if (y >= sizeY) {
764:         //world.sendMessage("§6Build Complete");
765:         //world.sendMessage("§6> Fixing blocks");
766:         // Fix pass runs as normal mode (single runJob over all quadrants)
767:         system.runTimeout(() => placeStructure(name, dim, origin, rot, 'fix', goldOrigin, onComplete), 20); // 1s delay for fix floating block
768:         return;
769:       }
770: 
771:       const baseLayer = filterRunsByLayer(runs, y);
772:       const overlayLayer = filterRunsByLayer(overlay, y);
773:       y++;
774: 
775:       system.runJob((function* () {
776:         if (baseLayer.length > 0) {
777:           yield* placeQuadrantGen(baseLayer, dim, origin, rot, offsetX, offsetY, offsetZ, sizeX, sizeZ, palette, mode);
778:         }
779:         if (overlayLayer.length > 0) {
780:           yield* placeQuadrantOverlayGen(overlayLayer, dim, origin, rot, offsetX, offsetY, offsetZ, sizeX, sizeZ, palette, mode);
781:         }
782:         system.runTimeout(nextLayer, (BUILD_TICK.delay * 4) / buildSpeed);
783:       })());
784:     }
785:     nextLayer();
786:   } else {
787:     // Normal mode: divide into 4 quadrants, run all under a single runJob so Bedrock scales work per tick
788:     const baseQuadrants = divideStructureIntoQuadrants(runs, sizeX, sizeZ);
789:     const overlayQuadrants = divideStructureIntoQuadrants(overlay, sizeX, sizeZ);
790: 
791:     system.runJob((function* () {
792:       for (let q = 0; q < 4; q++) {
793:         if (baseQuadrants[q].length > 0) {
794:           yield* placeQuadrantGen(baseQuadrants[q], dim, origin, rot, offsetX, offsetY, offsetZ, sizeX, sizeZ, palette, mode);
795:         }
796:         if (overlayQuadrants[q].length > 0) {
797:           yield* placeQuadrantOverlayGen(overlayQuadrants[q], dim, origin, rot, offsetX, offsetY, offsetZ, sizeX, sizeZ, palette, mode);
798:         }
799:       }
800:       //world.sendMessage("§6Build Complete");
801:       if (onComplete) onComplete();
802:     })());
803:   }
804: }
805: 
806: // Export core functions for use by features
807: export {
808:   STRUCTS,
809:   BUILD_TICK,
810:   getPermFor,
811:   placeStructure,
812:   rotatePoint,
813:   rotateStates,
814:   divideStructureIntoQuadrants
815: };
```

_Total lines: 815; matching lines: 18._

## `scripts/ots/hotem/ots_features.js`

### Lines 1-26

```javascript
1: import { world, system, BlockTypes, BlockPermutation, BlockVolume } from '@minecraft/server';
2: import {
3:   STRUCTS,
4:   BUILD_TICK,
5:   getPermFor,
6:   placeStructure,
7:   rotatePoint,
8:   rotateStates,
9:   divideStructureIntoQuadrants
10: } from './ots_core.js';
11: import { loadStructurePayload } from './main.js';
12: import { VANILLA_BLOCKS } from './vanilla_blocks.js';
13: import { VILLAGER_PRESETS } from './villager_preset.js';
14: 
15: // ==================== PREVIEW MODE FEATURE ====================
16: 
17: // Pre-compute block classification sets once at module load
18: const FULL_BLOCK_SET = new Set(VANILLA_BLOCKS.full_block);
19: const STAIR_SET = new Set(VANILLA_BLOCKS.stair);
20: const SLAB_SET = new Set(VANILLA_BLOCKS.slab);
21: const GLASS_SET = new Set(VANILLA_BLOCKS.glass);
22: const GLASS_PANE_SET = new Set(VANILLA_BLOCKS.glass_pane);
23: const WALL_SET = new Set(VANILLA_BLOCKS.wall);
24: const LEAVES_SET = new Set(VANILLA_BLOCKS.leaves);
25: 
26: function getBlockType(blockName) {
```

### Lines 50-188

```javascript
50:     return 'leaves';
51:   }
52: 
53:   // Default to non_full_block for everything else
54:   return 'non_full_block';
55: }
56: 
57: function createPreviewPalette(originalPalette) {
58:   const previewPalette = [];
59: 
60:   for (const block of originalPalette) {
61:     // Keep barrier as a real block in preview (intentional collision, e.g. decor)
62:     if (block.n === 'minecraft:barrier') {
63:       previewPalette.push({ "n": "minecraft:barrier", "s": {} });
64:       continue;
65:     }
66: 
67:     const blockType = getBlockType(block.n);
68: 
69:     switch (blockType) {
70:       case 'full_block':
71:         // Convert full blocks to custom preview block (no states needed)
72:         previewPalette.push({ "n": "ots_hotem:preview_block", "s": {} });
73:         break;
74:       case 'stair':
75:         // Convert stairs to custom preview stair with mapped states
76:         const stairStates = block.s || {};
77:         const previewStairStates = {};
78: 
79:         // Map weirdo_direction (legacy) to minecraft:cardinal_direction
80:         if (stairStates["weirdo_direction"] !== undefined) {
81:           const weirdoToCardinal = {
82:             0: "east",
83:             1: "west",
84:             2: "south",
85:             3: "north"
86:           };
87:           previewStairStates["minecraft:cardinal_direction"] = weirdoToCardinal[stairStates["weirdo_direction"]] || "north";
88:         }
89: 
90:         // Map upside_down_bit (legacy) to minecraft:vertical_half
91:         if (stairStates["upside_down_bit"] !== undefined) {
92:           previewStairStates["minecraft:vertical_half"] = stairStates["upside_down_bit"] ? "top" : "bottom";
93:         }
94: 
95:         previewPalette.push({ "n": "ots_hotem:preview_stair", "s": previewStairStates });
96:         break;
97:       case 'slab':
98:         // Convert slabs to custom preview slab with mapped states
99:         const slabStates = block.s || {};
100:         const previewSlabStates = {};
101: 
102:         // Map minecraft:vertical_half (both legacy and new format use same values)
103:         if (slabStates["minecraft:vertical_half"]) {
104:           previewSlabStates["minecraft:vertical_half"] = slabStates["minecraft:vertical_half"];
105:         }
106:         // Skip double slabs (minecraft:double_slab_type) as preview slab doesn't support it
107:         previewPalette.push({ "n": "ots_hotem:preview_slab", "s": previewSlabStates });
108:         break;
109:       case 'glass':
110:         // Convert glass to custom preview block (no states needed)
111:         previewPalette.push({ "n": "ots_hotem:preview_block", "s": {} });
112:         break;
113:       case 'glass_pane':
114:         // Convert glass panes to custom preview block (no states needed)
115:         previewPalette.push({ "n": "ots_hotem:preview_glass_pane", "s": {} });
116:         break;
117:       case 'wall':
118:         // Convert walls to custom preview block (no states needed)
119:         previewPalette.push({ "n": "ots_hotem:preview_wall", "s": {} });
120:         break;
121:       case 'leaves':
122:         // Convert leaves to custom preview block (no states needed)
123:         previewPalette.push({ "n": "ots_hotem:preview_leaves", "s": {} });
124:         break;
125:       default:
126:         // Convert non-full blocks to air
127:         previewPalette.push({ "n": "minecraft:air", "s": {} });
128:         break;
129:     }
130:   }
131: 
132:   return previewPalette;
133: }
134: 
135: function placeStructurePreview(name, dim, origin, rot = 0, onComplete = null, realBlocks = false) {
136:   loadStructurePayload(name).then((entry) => {
137:     _placeStructurePreviewLoaded(entry, name, dim, origin, rot, onComplete, realBlocks);
138:   }).catch((e) => {
139:     //world.sendMessage(`§c[!] Failed to load structure:§r ${name}`);
140:   });
141: }
142: 
143: function _placeStructurePreviewLoaded(entry, name, dim, origin, rot, onComplete, realBlocks = false) {
144:   const { meta, palette, runs } = entry;
145: 
146:   // realBlocks: place the original (real) blocks instead of preview placeholders (e.g. decor)
147:   const blockPalette = realBlocks ? palette : createPreviewPalette(palette);
148: 
149:   const [sizeX, sizeY, sizeZ] = meta.size;
150:   const marker = meta.marker;
151: 
152:   // Calculate offset based on marker position
153:   let offsetX = 0, offsetY = 0, offsetZ = 0;
154:   if (marker) {
155:     // Rotate marker position if structure is rotated
156:     const rotatedMarker = rotatePoint(marker[0], marker[2], rot, sizeX, sizeZ);
157:     offsetX = Math.floor(-rotatedMarker.x);
158:     offsetY = Math.floor(-marker[1]);
159:     offsetZ = Math.floor(-rotatedMarker.z);
160:   }
161: 
162:   // Divide structure into quadrants for performance optimization
163:   const baseQuadrants = divideStructureIntoQuadrants(runs, sizeX, sizeZ);
164: 
165:   // Generator: place preview blocks for a quadrant, yielding per work unit
166:   function* placePreviewQuadrantGen(quadrantRuns) {
167:     for (const [pid, arr] of quadrantRuns) {
168:       // Skip emerald block markers entirely
169:       if (palette[pid] && palette[pid].n === 'minecraft:emerald_block') {
170:         continue;
171:       }
172: 
173:       const originalBlock = palette[pid];
174:       const isWater = originalBlock && (originalBlock.n === 'minecraft:water' || originalBlock.n === 'minecraft:flowing_water');
175:       const isVillagerBlockMarker = originalBlock && originalBlock.n === 'ots_hotem:villager_block';
176: 
177:       if (isWater && realBlocks) continue; // preview: ปล่อยตกไป → previewPalette แมป water→air → วาง air เคลียร์ decor ที่โซนน้ำ; realBlocks (decor) คงข้ามไว้ ไม่วางน้ำจริง
178:       if (!isVillagerBlockMarker && pid >= blockPalette.length) continue; // Skip villager block markers
179: 
180:       // villager block for spawning entities, handle separately after loop
181:       let villagerEntityId = null;
182:       let villagerInitialRotation = 0;
183: 
184:       if (isVillagerBlockMarker) {
185:         const preset = VILLAGER_PRESETS[name];
186:         if (!preset) continue;
187: 
188:         const typeSlot = originalBlock.s?.['ots_hotem:villager_block.type'];
```

### Lines 243-282

```javascript
243: 
244:   // Run all quadrants under a single job so Bedrock scales block placement per tick automatically
245:   system.runJob((function* () {
246:     const prevTileDrops = world.gameRules.doTileDrops;
247:     if (prevTileDrops) world.gameRules.doTileDrops = false;   // กันไอเทมหล่นจากบล็อกข้างเคียงที่เสีย support
248:     for (let q = 0; q < 4; q++) {
249:       if (baseQuadrants[q].length > 0) {
250:         yield* placePreviewQuadrantGen(baseQuadrants[q]);
251:       }
252:     }
253:     // คืนค่าหลังวางเสร็จ + buffer 10t ให้ block-update tick ที่มาช้ายังถูกกันไว้
254:     if (prevTileDrops) system.runTimeout(() => { world.gameRules.doTileDrops = true; }, 10);
255:     if (onComplete) onComplete();
256:   })());
257: }
258: 
259: // ==================== EXPAND FLOOR ====================
260: // The /scriptevent ots:build and ots:preview entry points moved to
261: // scripts/ots_commands.js as native custom commands (/ots_hotem:build,
262: // /ots_hotem:preview, /ots_hotem:list). placeFloorStructure stays here
263: // because ots_placer.js still drives it from the plot table UI.
264: 
265: const EXPAND_FLOOR_PARTS = ['mega_floor1', 'mega_floor2', 'mega_floor3', 'mega_floor4'];
266: 
267: function placeFloorStructure(name, dim, origin, rot = 0, isPreview = false, onComplete = null, chestSink = null) {
268:   loadStructurePayload(name).then((entry) => {
269:     _placeFloorStructureLoaded(entry, name, dim, origin, rot, isPreview, onComplete, chestSink);
270:   }).catch((e) => {
271:     //world.sendMessage(`§c[!] Failed to load structure:§r ${name}`);
272:   });
273: }
274: 
275: // Bedrock 26.40: dimension.fillBlocks ที่มี blockFilter fill ผิดบางส่วน (บล็อกหายเป็น chunk) → ทำ exclude เอง
276: // ไม่มีชนิดที่ต้องกันใน run → fillBlocks ทั้งก้อน (เร็ว); มี → ไล่ทีละ cell "ข้าม" cell ที่กัน
277: // (ไม่ overwrite cell ที่กัน → ไม่ re-trigger onPlace ของโต๊ะซ้ำ). target: string(เช่น 'minecraft:air') หรือ BlockPermutation
278: function* fillBlocksExceptGen(dim, from, to, target, excludeTypes) {
279:   const vol = new BlockVolume(from, to);
280:   let hasProtected = false;
281:   try { // getBlocks blockFilter ยังปกติใน 26.40 (เฉพาะ fillBlocks ที่เสีย)
282:     const found = dim.getBlocks(vol, { includeTypes: excludeTypes }, true);
```

### Lines 296-377

```javascript
296:       for (let x = from.x; x <= to.x; x++) {
297:         const b = dim.getBlock({ x, y, z });
298:         if (b && !ex.has(b.typeId)) { try { isStr ? b.setType(target) : b.setPermutation(target); } catch (e) { } }
299:         yield;
300:       }
301: }
302: 
303: function _placeFloorStructureLoaded(entry, name, dim, origin, rot, isPreview, onComplete, chestSink) {
304:   const { meta, palette, runs } = entry;
305:   const sizeX = meta.size[0], sizeY = meta.size[1], sizeZ = meta.size[2];
306:   const marker = meta.marker;
307: 
308:   const usePalette = isPreview ? createPreviewPalette(palette) : palette;
309: 
310:   let offsetX = 0, offsetY = 0, offsetZ = 0;
311:   if (marker) {
312:     const rotatedMarker = rotatePoint(marker[0], marker[2], rot, sizeX, sizeZ);
313:     offsetX = Math.floor(-rotatedMarker.x);
314:     offsetY = Math.floor(-marker[1]);
315:     offsetZ = Math.floor(-rotatedMarker.z);
316:   }
317: 
318:   const getBuildParticle = world.getDynamicProperty('ots_hotem:setting_build_particle') ?? true;
319:   const baseQuadrants = divideStructureIntoQuadrants(runs, sizeX, sizeZ);
320: 
321:   // Generator: place a single floor-structure quadrant, yielding per work unit
322:   function* placeFloorQuadrantGen(quadrantRuns) {
323:     for (const [pid, arr] of quadrantRuns) {
324:       if (pid >= usePalette.length) continue;
325:       if (palette[pid] && palette[pid].n === 'minecraft:emerald_block') continue;
326:       if (palette[pid] && palette[pid].n === 'ots_hotem:villager_block') continue;
327: 
328:       const isConstruction = palette[pid] && (palette[pid].n === 'ots_hotem:construction_fence' || palette[pid].n === 'ots_hotem:preview_dirt' || palette[pid].n === 'ots_hotem:preview_hard_block' || palette[pid].n === 'ots_hotem:preview_lantern');
329:       const isTrappedChest = palette[pid] && palette[pid].n === 'minecraft:trapped_chest';
330:       const isAir = !isConstruction && usePalette[pid] && usePalette[pid].n === 'minecraft:air';
331:       const perm = isAir ? null : getPermFor(pid, (isPreview && isConstruction) ? palette : usePalette, rot, false);
332: 
333:       for (let i = 0; i < arr.length; i += 6) {
334:         const p0 = rotatePoint(arr[i], arr[i + 2], rot, sizeX, sizeZ);
335:         const p1 = rotatePoint(arr[i + 3], arr[i + 5], rot, sizeX, sizeZ);
336:         const x0 = Math.floor(origin.x + Math.min(p0.x, p1.x) + offsetX);
337:         const z0 = Math.floor(origin.z + Math.min(p0.z, p1.z) + offsetZ);
338:         const x1 = Math.floor(origin.x + Math.max(p0.x, p1.x) + offsetX);
339:         const z1 = Math.floor(origin.z + Math.max(p0.z, p1.z) + offsetZ);
340:         const y0 = Math.floor(origin.y + arr[i + 1] + offsetY);
341:         const y1 = Math.floor(origin.y + arr[i + 4] + offsetY);
342: 
343:         if (isTrappedChest) {
344:           if (chestSink) {
345:             const rotatedStates = rotateStates(palette[pid], rot);
346:             chestSink.push({ x: x0, y: y0, z: z0, dir: rotatedStates["minecraft:cardinal_direction"] ?? "north" });
347:           }
348:           const b = dim.getBlock({ x: x0, y: y0, z: z0 });
349:           if (b) {
350:             if (isPreview) {
351:               try { b.setType('minecraft:air'); } catch (e) { }
352:             } else {
353:               const chestDir = palette[pid].s?.["minecraft:cardinal_direction"] ?? "north";
354:               const tempPalette = [{ "n": "ots_hotem:plot_table", "s": { "minecraft:cardinal_direction": chestDir } }];
355:               const plotPerm = getPermFor(0, tempPalette, rot, false);
356:               b.setPermutation(plotPerm);
357:             }
358:           }
359:           yield;
360:         } else if (isAir) {
361:           if (isPreview) {
362:             // 26.40: เลี่ยง fillBlocks blockFilter → เคลียร์เป็น air ยกเว้นโต๊ะ/preview block (clear above the floor)
363:             yield* fillBlocksExceptGen(dim, { x: x0, y: y0, z: z0 }, { x: x1, y: y1, z: z1 }, 'minecraft:air', [
364:               'ots_hotem:builder_table', 'ots_hotem:plot_table',
365:               'ots_hotem:construction_block', 'ots_hotem:construction_fence',
366:               'ots_hotem:preview_dirt', 'ots_hotem:preview_hard_block', 'ots_hotem:preview_lantern'
367:             ]);
368:           }
369:         } else {
370:           // 26.40: เลี่ยง fillBlocks blockFilter → วาง solid ยกเว้น cell ที่เป็นโต๊ะ (กัน floor ทับ/ลบ builder_table & plot_table)
371:           yield* fillBlocksExceptGen(dim, { x: x0, y: y0, z: z0 }, { x: x1, y: y1, z: z1 }, perm, ['ots_hotem:builder_table', 'ots_hotem:plot_table']);
372: 
373:           for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
374:             if (Math.random() < 0.015) {
375:               try {
376:                 if (getBuildParticle) dim.spawnParticle('ots_hotem:consite_smoke', { x: x, y: y0 + 0.5, z: z });
377:               } catch (e) { }
```

### Lines 386-393

```javascript
386:     for (let q = 0; q < 4; q++) {
387:       yield* placeFloorQuadrantGen(baseQuadrants[q]);
388:     }
389:     if (onComplete) onComplete();
390:   })());
391: }
392: 
393: export { placeStructurePreview, placeFloorStructure, EXPAND_FLOOR_PARTS };
```

_Total lines: 393; matching lines: 61._

## `scripts/ots/hotem/main.js`

### Lines 1-19

```javascript
1: //dev tool
2: //import './dev.js';
3: //import './ots_commands.js';
4: 
5: import './guidebook.js';
6: import './ots_features.js';
7: import { CUSTOMBLOCK_COMPONENT } from './ots_placer.js';
8: import { STRUCT_META } from './structures_registry.js';
9: import './golem.js';
10: import './village_tick_block.js';
11: 
12: export const STRUCTS = {};
13: 
14: for (const [name, entry] of Object.entries(STRUCT_META)) {
15:   const view = {
16:     meta: { size: entry.size, marker: entry.marker },
17:   };
18:   if (entry.cost != null) view.cost = entry.cost;
19:   if (entry.plot) view.plot = true;
```

### Lines 349-382

```javascript
349:     3: 'plot_g_3',
350:     4: 'plot_g_4',
351:     5: 'plot_g_5',
352:     6: 'plot_g_6',
353:   },
354: };
355: 
356: export function getStructureFromSlot(menuType, slotNumber) {
357:   const menuSlots = STRUCT_SLOTS[menuType];
358:   if (!menuSlots) return null;
359:   return menuSlots[slotNumber] ?? null;
360: }
361: 
362: const _payloadCache = new Map();
363: 
364: // Dynamically import a structure's payload (palette/runs/overlay) and merge it
365: // into the cached STRUCTS[name] entry. Idempotent — returns the cached entry on
366: // subsequent calls. Throws if the name is unknown or dynamic import fails.
367: export async function loadStructurePayload(name) {
368:   if (_payloadCache.has(name)) return _payloadCache.get(name);
369: 
370:   const metaEntry = STRUCT_META[name];
371:   if (!metaEntry) throw new Error('Unknown structure: ' + name);
372: 
373:   const mod = await metaEntry.loader();
374:   const payload = {
375:     meta: mod[`${name}_meta`],
376:     palette: mod[`${name}_palette`],
377:     runs: mod[`${name}_runs`],
378:     overlay: mod[`${name}_overlay`],
379:   };
380:   if (metaEntry.cost != null) payload.cost = metaEntry.cost;
381:   if (metaEntry.plot) payload.plot = true;
382:   if (metaEntry.mega) payload.mega = true;
```

_Total lines: 391; matching lines: 8._

## `scripts/ots/hotem/structures_registry.js`

No matching patterns found.

## Project-wide UI/API index

### `scripts/ots/hotem/guidebook.js`
- Line 2: `import { ActionFormData, MessageFormData, ModalFormData } from "@minecraft/server-ui";`
- Line 562: `const form = new ActionFormData();`
- Line 672: `const form = new ActionFormData();`
- Line 965: `const form = new ModalFormData();`
- Line 978: `// นับ index ของทุก element (label/divider ก็กิน index ใน ModalFormData) เพื่ออ่าน formValues ให้ตรง`

### `scripts/ots/hotem/ots_core.js`
- Line 734: `function placeStructure(name, dim, origin, rot = 0, mode = 'normal', goldOrigin = null, onComplete = null) {`
- Line 737: `_placeStructureLoaded(entry, name, dim, origin, rot, mode, goldOrigin, onComplete);`
- Line 743: `function _placeStructureLoaded(entry, name, dim, origin, rot, mode, goldOrigin, onComplete) {`
- Line 767: `system.runTimeout(() => placeStructure(name, dim, origin, rot, 'fix', goldOrigin, onComplete), 20); // 1s delay for fix floating block`
- Line 811: `placeStructure,`

### `scripts/ots/hotem/ots_features.js`
- Line 6: `placeStructure,`
- Line 135: `function placeStructurePreview(name, dim, origin, rot = 0, onComplete = null, realBlocks = false) {`
- Line 137: `_placeStructurePreviewLoaded(entry, name, dim, origin, rot, onComplete, realBlocks);`
- Line 143: `function _placeStructurePreviewLoaded(entry, name, dim, origin, rot, onComplete, realBlocks = false) {`
- Line 393: `export { placeStructurePreview, placeFloorStructure, EXPAND_FLOOR_PARTS };`

### `scripts/ots/hotem/ots_placer.js`
- Line 2: `import { ActionFormData, MessageFormData, ModalFormData } from "@minecraft/server-ui";`
- Line 3: `import { placeStructure, rotatePoint, BUILD_TICK } from './ots_core';`
- Line 4: `import { placeStructurePreview, placeFloorStructure, EXPAND_FLOOR_PARTS } from './ots_features';`
- Line 560: `if (player.isSneaking || player.getDynamicProperty("ots_hotem:on_interact") === false || (player.isFlying && player.inputInfo.getButtonState("Sneak") === "Pressed") || !getConfigByBlock(block.typeId)) {`
- Line 1417: `placeStructurePreview(decorName, player.dimension, { x: a.x, y: a.y, z: a.z }, decorRot, advance, true);`
- Line 1436: `placeStructure(selectedStructure, player.dimension, block.location, directionData.rotation, 'layer', goldOrigin, () => {`
- Line 1470: `placeStructure(selectedStructure, player.dimension, block.location, directionData.rotation, 'layer', goldOrigin, () => {`
- Line 1484: `placeStructure(selectedStructure, player.dimension, block.location, directionData.rotation, 'layer', goldOrigin, () => {`
- Line 1752: `const structure = world.structureManager.get(structureName);`
- Line 1754: `world.structureManager.place(`
- Line 1810: `placeStructure("plot_floor", player.dimension, blockLocation, directionData.rotation, 'normal', undefined, () => {`
- Line 1814: `placeStructurePreview(decorName, player.dimension, blockLocation, directionData.rotation, null, true);`
- Line 1830: `const structure = world.structureManager.get(structureName);`
- Line 1832: `world.structureManager.place(`
- Line 1954: `const floorStructure = world.structureManager.get(floorPartName);`
- Line 1990: `world.structureManager.place(`
- Line 2410: `world.structureManager.createFromWorld(`
- Line 2435: `placeStructurePreview(selectedStructure, player.dimension, block.location, directionData.rotation, () => {`
- Line 2436: `placeStructure('consite_mega', player.dimension, block.location, directionData.rotation);`
- Line 2472: `placeStructurePreview(selectedStructure, player.dimension, block.location, directionData.rotation, () => {`
- Line 2483: `const structure = world.structureManager.createFromWorld(`
- Line 2500: `const structure = world.structureManager.createFromWorld(`
- Line 2515: `placeStructurePreview(selectedStructure, player.dimension, block.location, directionData.rotation, () => {`
- Line 2517: `placeStructure('consite_single', player.dimension, block.location, directionData.rotation);`
- Line 2519: `placeStructure('consite_plot', player.dimension, block.location, directionData.rotation);`
- Line 2640: `const structure = world.structureManager.get(structureName);`
- Line 2646: `world.structureManager.delete(structureName);`
- Line 2653: `const floorStructure = world.structureManager.get(floorName);`
- Line 2655: `world.structureManager.delete(floorName);`
- Line 3104: `world.afterEvents.playerButtonInput.subscribe(event => {`

