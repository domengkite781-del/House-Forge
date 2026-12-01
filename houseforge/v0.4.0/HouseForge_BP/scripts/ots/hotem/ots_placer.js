import { world, system, BlockTypes, BlockPermutation, ItemStack, BlockVolume, GameMode, EasingType, MolangVariableMap, EntityInitializationCause, HudElement, HudVisibility } from '@minecraft/server';
import { ActionFormData, MessageFormData, ModalFormData } from "@minecraft/server-ui";
import { placeStructure, rotatePoint, BUILD_TICK } from './ots_core';
import { placeStructurePreview, placeFloorStructure, EXPAND_FLOOR_PARTS } from './ots_features';
import { STRUCTS, getStructureFromSlot } from './main.js';
import { blockExcludeTypes, hightValueBlockTypes, INTERACTABLE_BLOCKS, INTERACTABLE_ITEMS } from './vanilla_blocks';
import { recordProtectedBuild, findProtectedVolumeAt, removeProtectedVolumeAtTable, removeProtectedVolumesByOwner } from './ots_protect.js';
import { MATCHING_PRESETS } from './matching_preset.js';
import { setMegaHouse, getMegaHouse, clearMegaHouse, getMegaHouseLocations } from './ots_mega_house_tag.js';

const cameraY = 64 //for avoid mob dithering

// decor structure สำหรับสุ่มวางในลาน mega house
const DECOR_STRUCTURES = ['plot_decor_1', 'plot_decor_2', 'plot_decor_3', 'plot_decor_4', 'plot_decor_5', 'plot_decor_6'];

// ==================== Table Configuration ====================
export const TABLE_CONFIG = {
  "ots_hotem:builder_table": {
    blockId: "ots_hotem:builder_table",
    displayId: "ots_hotem:builder_table_display",
    dummyId: "ots_hotem:builder_table_dummy",
    stateKey: "ots_hotem:builder_table.state",
    connectKey: "ots_hotem:builder_table.connect",
    //border
    sizeXKey: "ots_hotem:builder_table.size_x",
    sizeZKey: "ots_hotem:builder_table.size_z",
    borderKey: "ots_hotem:builder_table_display.border",
    borderCenterKey: "ots_hotem:builder_table_display.border.center",
    borderRotationKey: "ots_hotem:builder_table_display.border.rotation",
    //
    hasConnect: true,
    menuOrder: ["single", "mega", "environment", "build_misc"],
    propertyLimit: { single: 45, mega: 27, environment: 20, build_misc: 48 },
    strProps: {
      single: "ots_hotem:builder_table_display.str.1",
      mega: "ots_hotem:builder_table_display.str.2",
      environment: "ots_hotem:builder_table_display.str.3",
      build_misc: "ots_hotem:builder_table_display.str.4",
    },
    menuCols: 4,
    dropItemId: "ots_hotem:builder_table",
  },
  "ots_hotem:plot_table": {
    blockId: "ots_hotem:plot_table",
    displayId: "ots_hotem:plot_table_display",
    dummyId: "ots_hotem:plot_table_dummy",
    stateKey: "ots_hotem:plot_table.state",
    connectKey: null,
    //border
    sizeXKey: "ots_hotem:plot_table.size_x",
    sizeZKey: "ots_hotem:plot_table.size_z",
    borderKey: "ots_hotem:plot_table.border",
    borderCenterKey: "ots_hotem:plot_table.border.center",
    borderRotationKey: "ots_hotem:plot_table.border.rotation",
    hasConnect: false,
    menuOrder: ["secondhouse", "yard", "crop", "animal", "workshop", "plot_misc"],
    propertyLimit: { secondhouse: 30, yard: 27, crop: 53, animal: 25, workshop: 27, plot_misc: 6 },
    strProps: {
      secondhouse: "ots_hotem:plot_table_display.str.1",
      yard: "ots_hotem:plot_table_display.str.2",
      crop: "ots_hotem:plot_table_display.str.3",
      animal: "ots_hotem:plot_table_display.str.4",
      workshop: "ots_hotem:plot_table_display.str.5",
      plot_misc: "ots_hotem:plot_table_display.str.6",
    },
    menuCols: 3,
    dropItemId: "ots_hotem:plot_table",
  }
};

const MENU_SOUND_CONFIG = {
  open_menu: { sound: "ots_hotem:ui_open", volume: 0.6, pitch: 1 },
  close_menu: { sound: "ots_hotem:ui_close", volume: 0.6, pitch: 1 },
  right_click: { sound: "ots_hotem:ui_right_click", volume: 0.35, pitch: 1 },
  left_click: { sound: "ots_hotem:ui_left_click", volume: 0.35, pitch: 1 },
  selected: { sound: "ots_hotem:ui_select_str", volume: 1, pitch: 1 },
  building: { sound: "ots_hotem:ui_build_str", volume: 1, pitch: 1 },
  completed: { sound: "ots_hotem:ui_done_str", volume: 1, pitch: 1 },
  warning: { sound: "ots_hotem:ui_mega_warning", volume: 1, pitch: 1 },
  move_button: { sound: "ots_hotem:ui_move_button", volume: 0.9, pitch: 1 },

  chicken_open_menu: { sound: "ots_hotem:chicken_open", volume: 0.5, pitch: 1 },
  chicken_left_click: { sound: "ots_hotem:chicken_left_click", volume: 0.25, pitch: 1 },
  chicken_cancel: { sound: "ots_hotem:chicken_cancel", volume: 0.75, pitch: 1 },

  allay_open_menu: { sound: "mob.allay.item_given", volume: 0.5, pitch: 1 },
  allay_left_click: { sound: "mob.allay.item_taken", volume: 1, pitch: 1 },
  allay_cancel: { sound: "ots_hotem:allay_cancel", volume: 0.75, pitch: 1 },

  build: { sound: "ots_hotem:str_build", volume: 1, pitch: 1 },
  build15: { sound: "ots_hotem:str_build_15", volume: 1, pitch: 1 },
  build30: { sound: "ots_hotem:str_build_30", volume: 1, pitch: 1 },
  build50: { sound: "ots_hotem:str_build_50", volume: 1, pitch: 1 },
  remove: { sound: "ots_hotem:str_remove", volume: 1, pitch: 1 },
  select: { sound: "ots_hotem:str_select", volume: 1, pitch: 1 },
  cancel: { sound: "ots_hotem:str_cancel", volume: 1, pitch: 1 },
  refund: { sound: "ots_hotem:str_refund", volume: 1, pitch: 1 },
};

const ALL_TABLE_BLOCK_IDS = Object.values(TABLE_CONFIG).map(c => c.blockId);

function getConfigByBlock(blockId) {
  return TABLE_CONFIG[blockId] || null;
}

function getConfigByEntity(entityId) {
  for (const config of Object.values(TABLE_CONFIG)) {
    if (config.displayId === entityId) return config;
  }
  return null;
}
// ==================== End of Table Configuration ====================

const custom_block = [
  { id: "ots_hotem:builder_table", type: ["onPlayerInteract", "onPlace", "beforeOnPlayerPlace", "onBreak"] },
  { id: "ots_hotem:plot_table", type: ["onPlayerInteract", "onPlace", "beforeOnPlayerPlace", "onBreak"] }
]

const CUSTOMBLOCK_COMPONENT = system.beforeEvents.startup.subscribe(init => {
  custom_block.forEach(block => {
    const component = {};
    if (block.type.includes("onStepOn")) {
      component.onStepOn = Handle_onStepOn;
    }
    if (block.type.includes("onTick")) {
      component.onTick = Handle_onTick;
    }
    if (block.type.includes("onPlace")) {
      component.onPlace = Handle_onPlace;
    }
    if (block.type.includes("onBreak")) {
      component.onBreak = Handle_onBreak;
    }
    if (block.type.includes("onRandomTick")) {
      component.onRandomTick = Handle_onRandomTick;
    }
    if (block.type.includes("onPlayerInteract")) {
      component.onPlayerInteract = Handle_onPlayerInteract;
    }
    if (block.type.includes("beforeOnPlayerPlace")) {
      component.beforeOnPlayerPlace = Handle_beforeOnPlayerPlace;
    }
    if (block.type.includes("onPlayerBreak")) {
      component.onPlayerBreak = Handle_onPlayerBreak;
    }
    if (block.type.includes("onEntityFallOn")) {
      component.onEntityFallOn = Handle_onEntityFallOn;
    }
    init.blockComponentRegistry.registerCustomComponent(block.id, component);
  });
});

function Handle_onStepOn(event) { }
function Handle_onTick(event) { }
function Handle_onPlace(event) {
  switch (event.block.typeId) {
    case "ots_hotem:builder_table":
      onPlaceBuilderTable(event);
      break;
    case "ots_hotem:plot_table":
      onPlacePlotTable(event);
      break;
    default:
      break;
  }
}
function Handle_onBreak(event) {
  const block = event.brokenBlockPermutation.type.id;
  switch (block) {
    case "ots_hotem:builder_table":
      onBreakBuilderTable(event);
      break;
    case "ots_hotem:plot_table":
      onBreakPlotTable(event);
      break;
    default:
      break;
  }
}
function Handle_onRandomTick(event) { }
function Handle_onPlayerInteract(event) {
  switch (event.block.typeId) {
    case "ots_hotem:builder_table":
      onInteractBuilderTable(event);
      break;
    case "ots_hotem:plot_table":
      onInteractPlotTable(event);
      break;
    default:
      break;
  }
}
function Handle_beforeOnPlayerPlace(event) {
  const block = event.permutationToPlace.type.id;
  switch (block) {
    case "ots_hotem:builder_table":
      beforePlaceBuilderTable(event);
      break;
    case "ots_hotem:plot_table":
      beforePlacePlotTable(event);
      break;
    default:
      break;
  }
}
function Handle_onPlayerBreak(event) { }
function Handle_onEntityFallOn(event) { }

// ==================== Block Logic ====================

function onPlaceBuilderTable(event) {
  const { block } = event;
  const location = block.location;
  const blockDirection = block.permutation.getState("minecraft:cardinal_direction");
  const blockConnection = block.permutation.getState("ots_hotem:builder_table.connect");

  if (blockConnection === "center") {
    const directions = {
      north: 180,
      east: -90,
      south: 0,
      west: 90
    }
    const rotation = directions[blockDirection] || 0;

    const spawnDisplay = block.dimension.spawnEntity("ots_hotem:builder_table_display", {
      x: location.x + 0.5,
      y: location.y,
      z: location.z + 0.5
    });
    const spawnChicken = block.dimension.spawnEntity("ots_hotem:chicken", {
      x: location.x + 0.5,
      y: location.y + 0.85,
      z: location.z + 0.5,
    }, { initialRotation: rotation, spawnEvent: "ots_hotem:chicken_table" });

    spawnChicken.nameTag = "[ Select Structure ]";

    block.dimension.spawnParticle("ots_hotem:consite_table_smoke", {
      x: location.x + 0.5,
      y: location.y + 0.5,
      z: location.z + 0.5
    });

    // restore menu
    applyRememberedMenu(spawnDisplay, getConfigByBlock(block.typeId), block.dimension.id, location);
  } else return;
}

function onPlacePlotTable(event) {
  const { block } = event;
  const location = block.location;
  const blockDirection = block.permutation.getState("minecraft:cardinal_direction");

  const directions = {
    north: 180,
    east: -90,
    south: 0,
    west: 90
  }
  const rotation = directions[blockDirection] || 0;

  const spawnDisplay = block.dimension.spawnEntity("ots_hotem:plot_table_display", {
    x: location.x + 0.5,
    y: location.y,
    z: location.z + 0.5
  });
  const spawnAllay = block.dimension.spawnEntity("ots_hotem:allay", {
    x: location.x + 0.5,
    y: location.y + 0.999,
    z: location.z + 0.5,
  }, { initialRotation: rotation, spawnEvent: "ots_hotem:allay_table" });

  spawnAllay.nameTag = "[ Select Structure ]";

  // คืน house tag จาก store ทุกครั้งที่ table ถูก (re)place (เช่น หลัง handleCancel) → matching icon ไม่หาย
  const house = getMegaHouse(block.dimension.id, location);
  if (house) spawnDisplay.addTag("ots_hotem:" + house);

  // restore menu
  applyRememberedMenu(spawnDisplay, getConfigByBlock(block.typeId), block.dimension.id, location);
}

function beforePlaceBuilderTable(event) {
  const { block, permutationToPlace, player } = event;
  event.cancel = true;

  if (block.isLiquid || block.isWaterlogged) return; // ห้ามวางในน้ำ

  // กำหนดทิศทาง right/left สำหรับแต่ละทิศ
  const directionMap = {
    north: { check: ["east", "west"], right: "east", left: "west" },
    south: { check: ["east", "west"], right: "west", left: "east" },
    east: { check: ["north", "south"], right: "south", left: "north" },
    west: { check: ["north", "south"], right: "north", left: "south" },
  };

  // ตรวจบล็อกที่วางทับได้
  const excludeSet = new Set(blockExcludeTypes);

  function canReplace(adjacentBlock) {
    return adjacentBlock.isAir || excludeSet.has(adjacentBlock.typeId);
  }

  system.run(() => {
    const blockDirection = permutationToPlace.getState("minecraft:cardinal_direction");
    const dir = directionMap[blockDirection];
    const [checkA, checkB] = dir.check;

    if (!canReplace(block[checkA](1)) || !canReplace(block[checkB](1))) {
      player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'ots_hotem:act.place_fail', with: ['\n'] }] });
      player.spawnParticle('ots_hotem:protect_warning', block.center());
      player.playSound('block.false_permissions', {
        location: block.center(),
        volume: 0.2,
        pitch: 0.75 + Math.random() * 0.5
      });
      return;
    }

    const resolve = (connect) => BlockPermutation.resolve("ots_hotem:builder_table", {
      "minecraft:cardinal_direction": blockDirection,
      "ots_hotem:builder_table.connect": connect
    });

    block.setPermutation(resolve("center"));
    block[dir.right](1).setPermutation(resolve("right"));
    block[dir.left](1).setPermutation(resolve("left"));

    block.dimension.playSound("dig.wood", block.location, { volume: 1, pitch: 1 });

    if (player.dimension.id === "minecraft:nether") {
      player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.warning.table_nether', with: ['\n'] }] });
    } else if (player.dimension.id === "minecraft:the_end") {
      player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.warning.table_theend', with: ['\n'] }] });
    }

    // Remove one item from player's hand
    const inventory = player.getComponent("minecraft:inventory")
    const selectedItem = inventory?.container.getItem(player.selectedSlotIndex)

    if (player.matches({ gameMode: GameMode.Survival })) {
      const amount = selectedItem.amount
      const newAmount = Math.max(0, amount - 1);

      if (newAmount > 0) {
        const item = new ItemStack("ots_hotem:builder_table", newAmount);
        inventory.container.setItem(player.selectedSlotIndex, item);
      } else {
        inventory.container.setItem(player.selectedSlotIndex);
      }
    }
  });
}

function beforePlacePlotTable(event) {
  const { block, permutationToPlace, player } = event;

  if (block.isLiquid || block.isWaterlogged) {
    event.cancel = true;
    return;
  }; // ห้ามวางในน้ำ

  system.runTimeout(() => {
    const getEntity = block.dimension.getEntitiesAtBlockLocation(block.location).find(e => e.typeId === "ots_hotem:plot_table_display");
    if (getEntity) {
      const hasTag = getEntity.hasTag("ots_hotem:player_placed");
      if (!hasTag) {
        getEntity.addTag("ots_hotem:player_placed");

        if (player.dimension.id === "minecraft:nether") {
          player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.warning.table_nether', with: ['\n'] }] });
        } else if (player.dimension.id === "minecraft:the_end") {
          player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.warning.table_theend', with: ['\n'] }] });
        }
      }
    }
  }, 1);
}

function onBreakBuilderTable(event) {
  const { block, brokenBlockPermutation, blockDestructionSource, entitySource } = event;
  const blockDirection = brokenBlockPermutation.getState("minecraft:cardinal_direction");
  const blockConnection = brokenBlockPermutation.getState("ots_hotem:builder_table.connect");

  // กำหนดทิศทาง right/left สำหรับแต่ละทิศ
  const directionMap = {
    north: { right: "east", left: "west" },
    south: { right: "west", left: "east" },
    east: { right: "south", left: "north" },
    west: { right: "north", left: "south" },
  };

  const dir = directionMap[blockDirection];
  if (!dir) return;

  // คำนวณตำแหน่งของบล็อกที่ต้องลบตาม connection type
  const blocksToRemove = [];

  if (blockConnection === "center") {
    // center ถูกทำลาย → ลบ left และ right
    blocksToRemove.push(block[dir.right](1));
    blocksToRemove.push(block[dir.left](1));
  } else if (blockConnection === "left") {
    // left ถูกทำลาย → หา center แล้วลบ center และ right
    const centerBlock = block[dir.right](1);
    blocksToRemove.push(centerBlock);
    blocksToRemove.push(centerBlock[dir.right](1)); // right block
  } else if (blockConnection === "right") {
    // right ถูกทำลาย → หา center แล้วลบ center และ left
    const centerBlock = block[dir.left](1);
    blocksToRemove.push(centerBlock);
    blocksToRemove.push(centerBlock[dir.left](1)); // left block
  }

  // ลบบล็อกที่เชื่อมต่อ
  for (const b of blocksToRemove) {
    if (b && b.typeId === "ots_hotem:builder_table") {
      b.setType("minecraft:air");
    }
  }

  // spawnItem เมื่อผู้เล่นทำลายบล็อก
  if (entitySource && entitySource.typeId === "minecraft:player") {
    const player = entitySource;
    const isSurvival = player.matches({ gameMode: GameMode.Survival });

    if (!isSurvival) return;

    const inventory = player.getComponent("inventory");
    const selectedItem = inventory?.container.getItem(player.selectedSlotIndex);
    const getSilkTouch = selectedItem?.getComponent("minecraft:enchantable")?.hasEnchantment("minecraft:silk_touch");

    if (!getSilkTouch) {
      block.dimension.spawnItem(new ItemStack("ots_hotem:builder_table", 1), {
        x: block.center().x,
        y: block.center().y,
        z: block.center().z
      });
    }
  }
}

function onBreakPlotTable(event) {
  const { block, brokenBlockPermutation, blockDestructionSource, entitySource } = event;
  const blockDirection = brokenBlockPermutation.getState("minecraft:cardinal_direction");

  // spawnItem เมื่อผู้เล่นทำลายบล็อก
  if (entitySource && entitySource.typeId === "minecraft:player") {
    const player = entitySource;
    const isSurvival = player.matches({ gameMode: GameMode.Survival });

    if (!isSurvival) return;

    const inventory = player.getComponent("inventory");
    const selectedItem = inventory?.container.getItem(player.selectedSlotIndex);
    const getSilkTouch = selectedItem?.getComponent("minecraft:enchantable")?.hasEnchantment("minecraft:silk_touch");

    if (!getSilkTouch) {
      block.dimension.spawnItem(new ItemStack("ots_hotem:plot_table", 1), {
        x: block.center().x,
        y: block.center().y,
        z: block.center().z
      });
    }
  }
}

function onInteractBuilderTable(event) {
  const { block, dimension, face, player } = event;

  if (player.isSneaking) return;

  const getEntity = block.dimension.getEntitiesAtBlockLocation(block.location).find(e => e.typeId === "ots_hotem:builder_table_display");

  if (getEntity) {
    const entityInteract = getEntity.getProperty("ots_hotem:builder_table_display.interact");
    if (!entityInteract) {
      getEntity.setProperty("ots_hotem:builder_table_display.interact", true);
      StructureMenu(player, block, dimension, getEntity)
    } else {
      {
        player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'ots_hotem:act.interact_wait', with: ['\n'] }] });
      }
    }
  } else return;
}

function onInteractPlotTable(event) {
  const { block, dimension, face, player } = event;

  if (player.isSneaking) return;

  const getEntity = block.dimension.getEntitiesAtBlockLocation(block.location).find(e => e.typeId === "ots_hotem:plot_table_display");

  if (getEntity) {
    const entityInteract = getEntity.getProperty("ots_hotem:plot_table_display.interact");
    if (!entityInteract) {
      getEntity.setProperty("ots_hotem:plot_table_display.interact", true);
      StructureMenu(player, block, dimension, getEntity)
    } else {
      player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'ots_hotem:act.interact_wait', with: ['\n'] }] });
    }
  } else return;
}
// ==================== End of Block Logic ====================

// ==================== Menu Logic ====================
function StructureMenu(player, block, dimension, getEntity) {
  const config = getConfigByBlock(block.typeId);
  if (!config) return;

  const playerHeadLocation = player.getHeadLocation();
  const getUiScale = player.getDynamicProperty("ots_hotem:setting_ui_scale") ?? 95;
  const blockLocation = block.location
  const DUMMY = dimension.spawnEntity(config.dummyId, playerHeadLocation);

  let lastInputTime = 0;
  let lastMovementState = { x: 0, y: 0 };
  const INPUT_DELAY = 1;
  let matchLastExpr = ""; // matching_icon: จำ expr ล่าสุด เพื่อเล่นเฉพาะตอนค่าเปลี่ยน (controller ใหม่ทุกครั้ง)

  player.inputPermissions.setPermissionCategory(1, false)
  player.inputPermissions.setPermissionCategory(4, false)
  player.inputPermissions.setPermissionCategory(6, false)
  player.camera.fade({
    fadeTime: {
      fadeInTime: 0,
      holdTime: 0,
      fadeOutTime: 0.5,
    },
    fadeColor: {
      red: 0,
      green: 0,
      blue: 0,
    },
  })
  player.camera.setCamera("minecraft:free", {
    location: {
      x: blockLocation.x + 0.5,
      y: blockLocation.y + 0.5 + cameraY,
      z: blockLocation.z + 0.5
    },
    rotation: { x: 0, y: 180 },
  })
  player.camera.setFov({ fov: getUiScale })
  player.onScreenDisplay.setHudVisibility(HudVisibility.Hide, [HudElement.Hotbar, HudElement.Health, HudElement.Armor, HudElement.AirBubbles, HudElement.Hunger, HudElement.ProgressBar]);
  player.setDynamicProperty("ots_hotem:on_interact", true);
  //player.dimension.setBlockType({ x: block.location.x, y: block.location.y + cameraY, z: block.location.z }, "ots_hotem:preview_block");

  playMenuSound(player, block, "open_menu")
  if (config.blockId === "ots_hotem:builder_table") {
    system.runTimeout(() => playMenuSound(player, block, "chicken_open_menu"), 5);
  } else if (config.blockId === "ots_hotem:plot_table") {
    system.runTimeout(() => playMenuSound(player, block, "allay_open_menu"), 5);
  }

  function loop() {
    try {
      if (player.isSneaking || player.getDynamicProperty("ots_hotem:on_interact") === false || (player.isFlying && player.inputInfo.getButtonState("Sneak") === "Pressed") || !getConfigByBlock(block.typeId)) {

        playerExitInteraction(player, getEntity, block, true);

        //make sure to reset property and stop loop
        if (DUMMY && DUMMY.isValid) {
          DUMMY.remove();
        }
        getEntity.setProperty(`${config.displayId}.interact`, false);

        player.setDynamicProperty("ots_hotem:loop", undefined);
        system.clearRun(run);
        return;
      }

      const updateUiScale = player.getDynamicProperty("ots_hotem:setting_ui_scale") ?? 95;
      player.camera.setFov({ fov: updateUiScale })

      const playerHeadLocation = player.getHeadLocation();
      const currentTick = system.currentTick;

      const status = playerControlsWithDelay(player, currentTick, lastInputTime, lastMovementState, INPUT_DELAY, getEntity, block, config);

      if (status.shouldUpdate) {
        lastInputTime = currentTick;
        lastMovementState = status.movement;;
      }

      // อัปเดตราคาให้ตรง ถ้าผู้เล่นไม่ขยับเมนูเลย
      const curMenu = getEntity.getProperty(`${config.displayId}.menu`);
      if (typeof curMenu === "string") {
        let costMenu = null;

        if (curMenu.startsWith("in_") && curMenu !== "in_confirm" && curMenu !== "in_cancel") {
          costMenu = curMenu.replace("in_", "");
        } else if (config.menuOrder.includes(curMenu)) {
          costMenu = curMenu;
        }

        if (costMenu) {
          const slotValue = getEntity.getProperty(config.strProps[costMenu]) || 1;
          updateSlotCost(getEntity, config, costMenu, slotValue);
        }

        if (config.blockId === "ots_hotem:plot_table") {
          matchLastExpr = updateMatchingIcons(getEntity, curMenu, currentTick, matchLastExpr);
        }
      }

      if (DUMMY && DUMMY.isValid) {
        DUMMY.teleport({
          x: playerHeadLocation.x,
          y: playerHeadLocation.y,
          z: playerHeadLocation.z
        });
        player.teleport(player.location, {
          facingLocation: {
            x: blockLocation.x + 0.5,
            y: blockLocation.y - 1,
            z: blockLocation.z + 0.5
          }
        });
      }
    } catch (error) {
      //make sure to reset property and stop loop
      if (DUMMY && DUMMY.isValid) {
        DUMMY.remove();
      }
      getEntity.setProperty(`${config.displayId}.interact`, false);
      player.setDynamicProperty("ots_hotem:loop", undefined);
      system.clearRun(run);
    }
  }

  let run = system.runInterval(loop, 1);
  player.setDynamicProperty("ots_hotem:loop", run);
}

function updateSlotCost(getEntity, config, menuType, slotValue) {
  const structName = getStructureFromSlot(menuType, slotValue);
  const defaultCost = 8;
  const cost = (structName && STRUCTS[structName] && STRUCTS[structName].cost != null) ? STRUCTS[structName].cost : defaultCost;
  getEntity.setProperty(`${config.displayId}.cost`, cost);
}

const MATCHING_BADGE_COUNT = 56;

function updateMatchingIcons(getEntity, curMenu, currentTick, lastExpr) {
  const inSub = curMenu.startsWith("in_") && curMenu !== "in_confirm" && curMenu !== "in_cancel";
  let expr = "";
  if (inSub) {
    const menuType = curMenu.replace("in_", "");
    const houseTag = getEntity.getTags().find(t => t.startsWith("ots_hotem:mega_house"));
    const houseName = houseTag ? houseTag.replace("ots_hotem:", "") : null;
    const matchList = (houseName && MATCHING_PRESETS[houseName]) || [];
    for (let i = 1; i <= MATCHING_BADGE_COUNT; i++) {
      const id = getStructureFromSlot(menuType, i);
      expr += `v.matching_icon_${i}=${(id && matchList.includes(id)) ? 2 : 0};`;
    }
  } else {
    for (let i = 1; i <= MATCHING_BADGE_COUNT; i++) expr += `v.matching_icon_${i}=0;`;
  }
  expr += "return 1;"; // return 1 for stopExpression = true
  if (expr !== lastExpr) {
    // execute when expr change to avoid animation reset every tick
    const anim = inSub ? 'animation.ots_hotem.ui.matching_icon.script.set' : 'animation.ots_hotem.ui.matching_icon.script.clear';
    getEntity.playAnimation(anim, { controller: `ui_match_${currentTick}`, stopExpression: expr });
  }
  return expr;
}

function playerControlsWithDelay(player, currentTick, lastInputTime, lastMovementState, delay, getEntity, block, config) {
  const movement = player.inputInfo.getMovementVector();
  const threshold = 0.5;
  const MOVEX = Math.abs(movement.x) >= threshold ? (movement.x > 0 ? -1 : 1) : 0;
  const MOVEY = Math.abs(movement.y) >= threshold ? (movement.y > 0 ? 1 : -1) : 0;

  const movementChanged = (MOVEX !== lastMovementState.x || MOVEY !== lastMovementState.y);
  const canUpdate = (currentTick - lastInputTime) >= delay;
  let shouldUpdate = false;

  //block state for menu type
  const blockState = block.permutation.getState(config.stateKey);

  if (movementChanged && canUpdate) {
    shouldUpdate = true;

    const properties = {
      menu: getEntity.getProperty(`${config.displayId}.menu`),
    };
    for (const mt of config.menuOrder) {
      properties[mt] = getEntity.getProperty(config.strProps[mt]);
    }

    if (blockState === "default") {
      const menuOrder = config.menuOrder;
      const propertyLimit = config.propertyLimit;

      const currentMenuIndex = menuOrder.indexOf(properties.menu);

      // ================= Debug Message =================
      function debug_message(state) {
        const menuCols = config.menuCols || menuOrder.length;
        const rows = [];

        for (let r = 0; r < menuOrder.length; r += menuCols) {
          const rowItems = menuOrder.slice(r, r + menuCols);
          const rowDisplay = rowItems.map((menu, colIndex) => {
            const index = r + colIndex;
            if (index === state) { return `§a${menu}§r`; }
            return `§7${menu}§r`;
          }).join(' §8|§r ');
          rows.push(`[ ${rowDisplay} ]`);
        }
        if (player.hasTag('overtalesDev')) player.sendMessage(rows.join('\n'));
      }

      function displayGrid(currentValue, menuType, maxValue = 50) {
        const gridCols = 4;
        const gridRows = Math.ceil(maxValue / gridCols);
        const currentRow = Math.floor((currentValue - 1) / gridCols);
        const currentCol = (currentValue - 1) % gridCols;

        let gridDisplay = `§e=== ${menuType.toUpperCase()} MENU (${currentValue}/${maxValue}) ===§r\n`;

        for (let row = 0; row < gridRows; row++) {
          let rowText = "";
          for (let col = 0; col < gridCols; col++) {
            const value = (row * gridCols) + col + 1;
            if (value > maxValue) break;

            const hasStructure = getStructureFromSlot(menuType, value) !== null;

            if (row === currentRow && col === currentCol) {
              rowText += `§a[X]§r `;  // สีเขียว + ตัวหนา สำหรับที่เลือก
            } else if (hasStructure) {
              rowText += `§e[O]§r `;
            } else {
              rowText += `§8[ ]§r `;   // สีเทาเข้ม สำหรับช่องทั่วไป
            }
          }
          gridDisplay += rowText + "\n";
        }

        return gridDisplay;
      }

      // ================= Logic =================

      //Main menu
      if (menuOrder.includes(properties.menu)) {
        const menuCols = config.menuCols || menuOrder.length;
        const totalRows = Math.ceil(menuOrder.length / menuCols);
        const currentRow = Math.floor(currentMenuIndex / menuCols);
        const currentCol = currentMenuIndex % menuCols;

        let newIndex = currentMenuIndex;

        if (MOVEX === -1 && MOVEY === 0) {
          // Left
          newIndex = (currentMenuIndex - 1 + menuOrder.length) % menuOrder.length;
        } else if (MOVEX === 1 && MOVEY === 0) {
          // Right
          newIndex = (currentMenuIndex + 1) % menuOrder.length;
        } else if (MOVEX === 0 && MOVEY === 1) {
          // Up (previous row)
          const newRow = (currentRow - 1 + totalRows) % totalRows;
          newIndex = newRow * menuCols + currentCol;
          if (newIndex >= menuOrder.length) newIndex = menuOrder.length - 1;
        } else if (MOVEX === 0 && MOVEY === -1) {
          // Down (next row)
          const newRow = (currentRow + 1) % totalRows;
          newIndex = newRow * menuCols + currentCol;
          if (newIndex >= menuOrder.length) newIndex = menuOrder.length - 1;
        }

        if (newIndex !== currentMenuIndex) {
          const newMenu = menuOrder[newIndex];
          getEntity.setProperty(`${config.displayId}.menu`, newMenu);
          debug_message(newIndex);
          updateSlotCost(getEntity, config, newMenu, properties[newMenu] || 1);
          playMenuSound(player, block, "move_button");
        }
      }

      // Confirm/Cancel navigation (builder_table mega only)
      if (block.typeId === "ots_hotem:builder_table" && (properties.menu === "in_confirm" || properties.menu === "in_cancel")) {
        const confirmOrder = ["in_confirm", "in_cancel"];
        const currentConfirmIndex = confirmOrder.indexOf(properties.menu);

        // ================= Debug Message =================
        function debug_confirm_message(state) {
          const menuDisplay = confirmOrder.map((menu, index) => {
            if (index === state) { return `§a${menu.replace("in_", "")}§r`; }
            return `§7${menu.replace("in_", "")}§r`;
          }).join(' §8|§r ');
          if (player.hasTag('overtalesDev')) player.sendMessage(`[ ${menuDisplay} ]`);
        }

        if (MOVEX === -1 && MOVEY === 0) {
          const prevIndex = (currentConfirmIndex - 1 + confirmOrder.length) % confirmOrder.length;
          getEntity.setProperty(`${config.displayId}.menu`, confirmOrder[prevIndex]);
          debug_confirm_message(prevIndex);
          playMenuSound(player, block, "move_button");
        } else if (MOVEX === 1 && MOVEY === 0) {
          const nextIndex = (currentConfirmIndex + 1) % confirmOrder.length;
          getEntity.setProperty(`${config.displayId}.menu`, confirmOrder[nextIndex]);
          debug_confirm_message(nextIndex);
          playMenuSound(player, block, "move_button");
        }
      }

      // Sub-menu navigation (in_single, in_mega, etc.) - Grid navigation
      if (properties.menu.startsWith("in_") && properties.menu !== "in_confirm" && properties.menu !== "in_cancel") {
        const menuType = properties.menu.replace("in_", "");
        const propertyKey = config.strProps[menuType];

        let currentValue = properties[menuType] || 1;
        const maxValue = propertyLimit[menuType] || 50;

        // Grid settings
        const gridCols = 4;
        const gridRows = Math.ceil(maxValue / gridCols); // คำนวณจำนวนแถวจริง

        // คำนวณตำแหน่งปัจจุบัน
        const currentRow = Math.floor((currentValue - 1) / gridCols);
        const currentCol = (currentValue - 1) % gridCols;

        let newValue = currentValue;
        let hasValidMovement = false;

        if (MOVEX === 1 && MOVEY === 0) {
          // Right
          newValue = currentValue + 1;
          if (newValue > maxValue) newValue = 1; // วนกลับไปที่ 1
          hasValidMovement = true;

        } else if (MOVEX === -1 && MOVEY === 0) {
          // Left
          newValue = currentValue - 1;
          if (newValue < 1) newValue = maxValue; // วนกลับไปที่ maxValue
          hasValidMovement = true;

        } else if (MOVEX === 0 && MOVEY === 1) {
          // Up
          newValue = currentValue - gridCols;
          if (newValue < 1) {
            // หาตำแหน่งล่างสุดในคอลัมน์เดียวกัน
            const lastRowStart = Math.floor((maxValue - 1) / gridCols) * gridCols;
            newValue = Math.min(lastRowStart + currentCol + 1, maxValue);
          }
          hasValidMovement = true;

        } else if (MOVEX === 0 && MOVEY === -1) {
          // Down
          newValue = currentValue + gridCols;
          if (newValue > maxValue) {
            // วนกลับไปแถวบนสุดในคอลัมน์เดียวกัน
            newValue = currentCol + 1;
          }
          hasValidMovement = true;
        }

        // อัพเดท property
        if (hasValidMovement && newValue !== currentValue) {
          getEntity.setProperty(propertyKey, newValue);
          updateSlotCost(getEntity, config, menuType, newValue);

          const gridDisplay = displayGrid(newValue, menuType, maxValue);
          if (player.hasTag('overtalesDev')) player.sendMessage(gridDisplay);
          playMenuSound(player, block, "move_button");
        }
      }
    }
    else if (blockState === "selected") {
      const menuOrder = ["build", "cancel"];
      const currentMenuIndex = menuOrder.indexOf(properties.menu);

      // ================= Debug Message =================
      function debug_message(state) {
        const menuDisplay = menuOrder.map((menu, index) => {
          if (index === state) { return `§a${menu}§r`; }
          return `§7${menu}§r`;
        }).join(' §8|§r ');

        if (player.hasTag('overtalesDev')) player.sendMessage(`[ ${menuDisplay} ]`);
      }

      // ================= Logic =================
      //Main menu
      if (menuOrder.includes(properties.menu)) {
        if (MOVEX === -1 && MOVEY === 0) {
          //Up
          const prevIndex = (currentMenuIndex - 1 + menuOrder.length) % menuOrder.length;
          const prevMenu = menuOrder[prevIndex];
          getEntity.setProperty(`${config.displayId}.menu`, prevMenu);
          debug_message(prevIndex);
          playMenuSound(player, block, "move_button");
        } else if (MOVEX === 1 && MOVEY === 0) {
          //Down
          const nextIndex = (currentMenuIndex + 1) % menuOrder.length;
          const nextMenu = menuOrder[nextIndex];
          getEntity.setProperty(`${config.displayId}.menu`, nextMenu);
          debug_message(nextIndex);
          playMenuSound(player, block, "move_button");
        }
      }
    }
    else if (blockState === "completed") {
      const menuOrder = ["done", "remove"];
      const currentMenuIndex = menuOrder.indexOf(properties.menu);

      // ================= Debug Message =================
      function debug_message(state) {
        const menuDisplay = menuOrder.map((menu, index) => {
          if (index === state) { return `§a${menu}§r`; }
          return `§7${menu}§r`;
        }).join(' §8|§r ');

        if (player.hasTag('overtalesDev')) player.sendMessage(`[ ${menuDisplay} ]`);
      }

      // ================= Logic =================
      //Main menu
      if (menuOrder.includes(properties.menu)) {
        if (MOVEX === -1 && MOVEY === 0) {
          //Up
          const prevIndex = (currentMenuIndex - 1 + menuOrder.length) % menuOrder.length;
          const prevMenu = menuOrder[prevIndex];
          getEntity.setProperty(`${config.displayId}.menu`, prevMenu);
          debug_message(prevIndex);
          playMenuSound(player, block, "move_button");
        } else if (MOVEX === 1 && MOVEY === 0) {
          //Down
          const nextIndex = (currentMenuIndex + 1) % menuOrder.length;
          const nextMenu = menuOrder[nextIndex];
          getEntity.setProperty(`${config.displayId}.menu`, nextMenu);
          debug_message(nextIndex);
          playMenuSound(player, block, "move_button");
        }
      }
    }
  }

  return {
    shouldUpdate: shouldUpdate,
    movement: { x: MOVEX, y: MOVEY }
  };
}

function handleAccept(player) {
  const blockHit = player.getBlockFromViewDirection({
    includeLiquidBlocks: false,
    includePassableBlocks: false,
    maxDistance: 8,
    includeTypes: ALL_TABLE_BLOCK_IDS
  });

  if (blockHit && blockHit.block) {
    const block = blockHit.block;
    const location = block.location;
    const dimension = block.dimension;
    const config = getConfigByBlock(block.typeId);
    if (!config) return;
    const blockState = block.permutation.getState(config.stateKey);

    const getEntity = dimension.getEntitiesAtBlockLocation(location).find(e => e.typeId === config.displayId);

    if (getEntity && getEntity.typeId === config.displayId) {
      const currentMenu = getEntity.getProperty(`${config.displayId}.menu`);

      playMenuSound(player, block, "left_click");
      if (config.blockId === "ots_hotem:builder_table") {
        system.runTimeout(() => playMenuSound(player, block, "chicken_left_click"), 2);
      } else if (config.blockId === "ots_hotem:plot_table") {
        system.runTimeout(() => playMenuSound(player, block, "allay_left_click"), 2);
      }

      if (blockState === "default") {
        if (currentMenu && !currentMenu.startsWith("in_")) {

          //reset all sub-menu to 1 when accept in main menu
          const menuOrder = config.menuOrder;
          for (const mt of menuOrder) {
            getEntity.setProperty(config.strProps[mt], 0);
          }
          if (config.strProps[currentMenu]) {
            getEntity.setProperty(config.strProps[currentMenu], 1);
          }
          //=========================

          getEntity.setProperty(`${config.displayId}.menu`, `in_${currentMenu}`);
        }

        else if (currentMenu === "in_confirm") {
          const selectedStructure = getSelectedStructure(getEntity);
          if (player.hasTag('overtalesDev')) player.sendMessage(`§7Selected: ${selectedStructure}§r`);
          if (isBuildFull()) { rejectBuildFull(player, block, getEntity, selectedStructure); return; }

          playerExitInteraction(player, getEntity, block);
          handleSelect(player, block, getEntity, selectedStructure);
          //playMenuSound in handleSelect
        }

        else if (currentMenu === "in_cancel") {
          // Go back to previous in_* menu (in_mega)
          getEntity.setProperty(`${config.displayId}.menu`, "in_mega");
        }

        else if (currentMenu && currentMenu.startsWith("in_")) {

          // Only builder_table + mega category gets confirmation menu
          if (block.typeId === "ots_hotem:builder_table" && currentMenu === "in_mega") {
            getEntity.setProperty(`${config.displayId}.menu`, "in_confirm");
            playMenuSound(player, block, "warning");
          } else {
            // Skip confirmation — go directly to handleSelect
            const selectedStructure = getSelectedStructure(getEntity);
            if (player.hasTag('overtalesDev')) player.sendMessage(`§7Selected: ${selectedStructure}§r`);
            if (isBuildFull()) { rejectBuildFull(player, block, getEntity, selectedStructure); return; }

            playerExitInteraction(player, getEntity, block);
            handleSelect(player, block, getEntity, selectedStructure);
            //playMenuSound in handleSelect
          }
        }
      } else if (blockState === "selected") {
        const selectedStructure = getSelectedStructure(getEntity);
        if (!selectedStructure || !STRUCTS[selectedStructure]) return;

        if (currentMenu && currentMenu === "build") {
          // ====== Concurrent build limit — บล็อกก่อนหักมรกต (อยู่ใน UI ต่อ เหมือน emerald ไม่พอ) ======
          if (isBuildFull()) { rejectBuildFull(player, block, getEntity, selectedStructure); return; }

          // ====== Check cost and remove player inventory ======
          const COST = STRUCTS[selectedStructure]?.cost ?? 1;
          const isSurvival = player.matches({ gameMode: GameMode.Survival });

          if (isSurvival) {
            const emeraldCheck = playerInventoryCheck(player, COST);

            if (!emeraldCheck.success) {
              getEntity.playAnimation(`${STRUCTS[selectedStructure]?.plot ? "animation.ots_hotem.allay.cancel" : "animation.ots_hotem.chicken.cancel"}`);
              player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'ots_hotem:act.build_fail.emerald', with: ['\n', `${COST - emeraldCheck.totalEmeralds}`, `${emeraldCheck.totalEmeralds}`] }] });
              playMenuSound(player, block, "refund", true);
              playMenuSound(player, block, `${STRUCTS[selectedStructure]?.plot ? "allay_cancel" : "chicken_cancel"}`, true);
              return;
            }
          }

          // ==========================
          emeraldParticle(player, block, getEntity);
          // ==========================

          playerExitInteraction(player, getEntity, block);
          handleBuild(player, block, getEntity, selectedStructure);

        } else if (currentMenu && currentMenu === "cancel") {
          if (isBuildFull()) { rejectBuildFull(player, block, getEntity, selectedStructure); return; }

          playerExitInteraction(player, getEntity, block);
          handleCancel(player, block, getEntity, selectedStructure);
          if (player.hasTag('overtalesDev')) player.sendMessage("cancel")
          playMenuSound(player, block, "remove", false);
        }
      } else if (blockState === "completed") {
        const selectedStructure = getSelectedStructure(getEntity);
        if (!selectedStructure || !STRUCTS[selectedStructure]) return;

        if (currentMenu && currentMenu === "done") {
          playerExitInteraction(player, getEntity, block);
          handleDone(player, block, getEntity, selectedStructure);
          if (player.hasTag('overtalesDev')) player.sendMessage("done")
          playMenuSound(player, block, "completed", false);

        } else if (currentMenu && currentMenu === "remove") {
          if (isBuildFull()) { rejectBuildFull(player, block, getEntity, selectedStructure); return; }

          if ((getEntity && getEntity.hasTag("ots_hotem:building")) ||
            isHousePlotBuilding(block.dimension, selectedStructure)) {
            getEntity.playAnimation(`${STRUCTS[selectedStructure]?.plot ? "animation.ots_hotem.allay.cancel" : "animation.ots_hotem.chicken.cancel"}`);
            player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'ots_hotem:act.build_wait' }] });
            playMenuSound(player, block, "warning", true);
            playMenuSound(player, block, `${STRUCTS[selectedStructure]?.plot ? "allay_cancel" : "chicken_cancel"}`, true);
            return;
          }
          playerExitInteraction(player, getEntity, block);
          handleCancel(player, block, getEntity, selectedStructure); //use function handleCancel
          if (player.hasTag('overtalesDev')) player.sendMessage("remove")
          playMenuSound(player, block, "remove", false);
        }
      } else return;
    }
  }
}

function handleBack(player) {
  const blockHit = player.getBlockFromViewDirection({
    includeLiquidBlocks: false,
    includePassableBlocks: false,
    maxDistance: 8,
    includeTypes: ALL_TABLE_BLOCK_IDS
  });

  if (blockHit && blockHit.block) {
    const block = blockHit.block;
    const location = block.location;
    const dimension = block.dimension;
    const config = getConfigByBlock(block.typeId);
    if (!config) return;

    const blockState = block.permutation.getState(config.stateKey);
    if (blockState !== "default") return; // Only allow back action in non-default state

    const getEntity = dimension.getEntitiesAtBlockLocation(location).find(e => e.typeId === config.displayId);

    if (getEntity && getEntity.typeId === config.displayId) {
      const currentMenu = getEntity.getProperty(`${config.displayId}.menu`);

      if (!currentMenu || !currentMenu.startsWith("in_")) return;

      if (block.typeId === "ots_hotem:builder_table" && (currentMenu === "in_confirm" || currentMenu === "in_cancel")) {
        // Go back to in_mega
        getEntity.setProperty(`${config.displayId}.menu`, "in_mega");
        if (player.hasTag('overtalesDev')) player.sendMessage("back");
        playMenuSound(player, block, "right_click");
        return;
      }

      const prevMenu = currentMenu.replace("in_", "");
      getEntity.setProperty(`${config.displayId}.menu`, prevMenu);
      if (player.hasTag('overtalesDev')) player.sendMessage("back");
      playMenuSound(player, block, "right_click");
    }
  }
}

function removePreviewVillagers(dimension, blockLocation, rotation, structureData) {
  if (!structureData?.meta?.size) return;
  const [sizeX, sizeY, sizeZ] = structureData.meta.size;

  let offsetX = 0, offsetY = 0, offsetZ = 0;
  if (structureData.meta.marker) {
    const [mx, my, mz] = structureData.meta.marker;
    const rm = rotatePoint(mx, mz, rotation, sizeX, sizeZ);
    offsetX = -rm.x;
    offsetY = -my;
    offsetZ = -rm.z;
  }

  let rSX = sizeX, rSZ = sizeZ;
  if (rotation === 90 || rotation === 270) { rSX = sizeZ; rSZ = sizeX; }

  const fromLocation = {
    x: Math.floor(blockLocation.x + offsetX),
    y: Math.floor(blockLocation.y + offsetY),
    z: Math.floor(blockLocation.z + offsetZ)
  };
  const entityVolume = { x: rSX - 1, y: sizeY - 1, z: rSZ - 1 };

  const entities = dimension.getEntities({
    location: fromLocation,
    volume: entityVolume,
    families: ['ots_villager']
  });
  entities.forEach(e => {
    try {
      e.dimension.spawnParticle("ots_hotem:villager_remove", e.location);
      e.remove();
    } catch { }
  });
}

// ===== Concurrent build limit (multiplayer) =====
const MAX_CONCURRENT_BUILDS = 6;
const BUILD_LOCK_SAFETY = 2400; // ~120s safety net เผื่อ path ที่ลืมปลด slot
const activeBuildIds = new Set();     // tickingId ที่กำลัง active (size = จำนวนงาน)
const buildSafetyTimers = new Map();  // tickingId -> runTimeout handle

function acquireBuildSlot(tickingId) {
  activeBuildIds.add(tickingId);
  const prev = buildSafetyTimers.get(tickingId);
  if (prev !== undefined) system.clearRun(prev);
  buildSafetyTimers.set(tickingId, system.runTimeout(() => {
    activeBuildIds.delete(tickingId);
    buildSafetyTimers.delete(tickingId);
  }, BUILD_LOCK_SAFETY));
}

function releaseBuildSlot(tickingId) {
  activeBuildIds.delete(tickingId);
  const h = buildSafetyTimers.get(tickingId);
  if (h !== undefined) { system.clearRun(h); buildSafetyTimers.delete(tickingId); }
}

function isBuildFull() { return activeBuildIds.size >= MAX_CONCURRENT_BUILDS; }

function rejectBuildFull(player, block, getEntity, selectedStructure) {
  const isPlot = STRUCTS[selectedStructure]?.plot;
  getEntity.playAnimation(isPlot ? "animation.ots_hotem.allay.cancel" : "animation.ots_hotem.chicken.cancel");
  player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'ots_hotem:act.build_busy', with: ['\n'] }] });
  playMenuSound(player, block, "refund", true);
  playMenuSound(player, block, isPlot ? "allay_cancel" : "chicken_cancel", true);
}

function createTickingArea(player, entityId, goldOrigin, sizeX, sizeY, sizeZ, swap, isMega, phase) {
  const mgr = world.tickingAreaManager;
  const tickingId = `ots_hotem:ticking_${phase}_${entityId}`;
  acquireBuildSlot(tickingId);
  const padXZ = 16;
  const padY = 4;

  let halfX, halfZ;
  if (isMega) {
    const lotHalf = (STRUCTS[EXPAND_FLOOR_PARTS[0]]?.meta.size[0] ?? 51) - 1;
    halfX = lotHalf + padXZ;
    halfZ = lotHalf + padXZ;
  } else {
    halfX = (swap ? sizeZ : sizeX) / 2 + padXZ;
    halfZ = (swap ? sizeX : sizeZ) / 2 + padXZ;
  }
  mgr.createTickingArea(tickingId, {
    dimension: player.dimension,
    from: { x: goldOrigin.x - halfX, y: goldOrigin.y - padY, z: goldOrigin.z - halfZ },
    to: { x: goldOrigin.x + halfX, y: goldOrigin.y + sizeY + padY, z: goldOrigin.z + halfZ },
  });
  if (player.hasTag('overtalesDev')) player.sendMessage(`§u<Created ticking area: ${tickingId}>§r`);
  return tickingId;
}

function removeTickingArea(player, tickingId) {
  system.runTimeout(() => {
    try {
      world.tickingAreaManager.removeTickingArea(tickingId);
      if (player.hasTag('overtalesDev')) player.sendMessage(`§u<Removed ticking area: ${tickingId}>§r`);
    } catch (e) {
      if (player.hasTag('overtalesDev')) player.sendMessage(`§c<Remove ticking failed: ${tickingId}>§r`);
    } finally {
      releaseBuildSlot(tickingId); // ปลด slot หลังลบ area จริง → activeBuildIds.size ≈ จำนวน area จริง
    }
  }, 20);
}

// จำหมวด+slot ที่เลือกไว้ก่อน cancel/remove เพื่อ restore เมนูให้ display ตัวใหม่ที่ respawn
// key = "dimId|x,y,z" ของ table block; transient (ไม่ persist ข้าม reload)
const pendingRestoreMenu = new Map();
const restoreMenuKey = (dimId, loc) => `${dimId}|${loc.x},${loc.y},${loc.z}`;

function rememberTableMenu(block, config, getEntity) {
  for (const mt of config.menuOrder) {
    const slot = getEntity.getProperty(config.strProps[mt]);
    if (slot > 0) {
      pendingRestoreMenu.set(restoreMenuKey(block.dimension.id, block.location), { category: mt, slot });
      return;
    }
  }
}

function applyRememberedMenu(display, config, dimId, loc) {
  const key = restoreMenuKey(dimId, loc);
  const pending = pendingRestoreMenu.get(key);

  if (!pending) return;

  // Restore menu -> sub-menu -> update cost -> delete key
  display.setProperty(`${config.displayId}.menu`, `in_${pending.category}`);
  display.setProperty(config.strProps[pending.category], pending.slot);
  updateSlotCost(display, config, pending.category, pending.slot);
  pendingRestoreMenu.delete(key);
}

function handleBuild(player, block, getEntity, selectedStructure) {
  const structureData = STRUCTS[selectedStructure];
  const entityId = getEntity.id;

  if (!structureData || !structureData.meta || !structureData.meta.size) return;

  const [sizeX, sizeY, sizeZ] = structureData.meta.size;

  const config = getConfigByBlock(block.typeId);
  if (!config) return;

  getEntity.addTag("ots_hotem:building"); // กำลังสร้าง async อยู่ (กันลบบ้าน/โต๊ะระหว่างนี้)
  if (player.matches({ gameMode: GameMode.Survival })) getEntity.addTag("ots_hotem:paid_emerald"); // จ่าย emerald จริง (survival)

  const buildSpeed = world.getDynamicProperty('ots_hotem:setting_build_speed') ?? 1;
  const totalSec = sizeY * (0.2 / buildSpeed); // sizeY layers × (4/buildSpeed ticks × 0.05s)
  const buildSoundKey = totalSec < 2.42 ? "build15" : totalSec < 4.0 ? "build30" : "build50";

  playMenuSound(player, block, "building", false);
  player.dimension.spawnParticle('ots_hotem:villager_spark', block.center());

  const directionData = structureDirection(block);

  // ===== Mega Floor Build Logic =====
  const isMega = structureData.mega === true;

  const centerHouse = Math.floor(structureData.plot ? sizeZ / 2 : sizeX / 2);
  const directionOffsets = {
    north: { x: 0, z: centerHouse },
    south: { x: 0, z: -centerHouse },
    east: { x: -centerHouse, z: 0 },
    west: { x: centerHouse, z: 0 },
  };
  const dirOff = directionOffsets[directionData.blockDirection];
  const goldOrigin = {
    x: block.center().x + dirOff.x,
    y: block.location.y - 1,
    z: block.center().z + dirOff.z
  };

  // ===== Particle effect =====
  const getBuildParticle = world.getDynamicProperty('ots_hotem:setting_build_particle') ?? true;
  const particleSize = Math.floor(sizeZ / 2);
  const directionParticleOffsets = {
    north: { x: 0, z: particleSize },
    south: { x: 0, z: -particleSize },
    east: { x: -particleSize, z: 0 },
    west: { x: particleSize, z: 0 },
  };
  const dirOffParticle = directionParticleOffsets[directionData.blockDirection];
  const particlePos = {
    x: block.center().x + dirOffParticle.x,
    y: block.location.y,
    z: block.center().z + dirOffParticle.z
  };

  // swap X/Z when the structure is rotated
  const swap = directionData.rotation === 90 || directionData.rotation === 270;
  const particleSizeX = (swap ? sizeZ : sizeX) / 2;
  const particleSizeZ = (swap ? sizeX : sizeZ) / 2;

  const molang_size = new MolangVariableMap();
  molang_size.setFloat("variable.particlesizex", particleSizeX + 0.1);
  molang_size.setFloat("variable.particlesizez", particleSizeZ + 0.1);
  molang_size.setFloat("variable.particlesizey", 4);

  const getChicken = getEntity.dimension.getEntities({
    location: block.location,
    maxDistance: 1.5,
    type: structureData.plot ? "ots_hotem:allay" : "ots_hotem:chicken"
  })[0];

  if (getChicken) {
    getChicken.nameTag = "§r";
  }

  function afterBuildFinish() {
    if (getEntity && getEntity.isValid) getEntity.removeTag("ots_hotem:building"); // สร้างเสร็จ → ปลดล็อก remove

    if (getEntity && getEntity.hasTag("ots_hotem:paid_emerald")) {
      player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.build_complete', with: ['\n', `${structureData.cost ?? 1}`] }] });
    }
    //player.dimension.spawnParticle('ots_hotem:grad_select_y1', { x: particlePos.x, y: particlePos.y + 0.01, z: particlePos.z }, molang_size);
    player.dimension.spawnParticle('ots_hotem:grad_select_x1', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_size);
    player.dimension.spawnParticle('ots_hotem:grad_select_x2', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_size);
    player.dimension.spawnParticle('ots_hotem:grad_select_z1', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_size);
    player.dimension.spawnParticle('ots_hotem:grad_select_z2', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_size);

    if (getChicken) {
      getChicken.nameTag = "[ Confirm Structure ]";
    }

    // remove preview villagers after build finish
    player.dimension.playSound("beacon.power", block.location, { volume: 1, pitch: 1 + Math.random() * 0.2 });
    removePreviewVillagers(player.dimension, block.location, directionData.rotation, structureData);

    // ผูก plot_table เข้ากับบ้านหลัก: tag = ชื่อบ้าน (สำหรับ matching icon)
    if (isMega) {
      const TAG_HALF = 50; // 100x1x100 จาก goldOrigin
      const tableVol = new BlockVolume(
        { x: goldOrigin.x - TAG_HALF, y: block.location.y, z: goldOrigin.z - TAG_HALF },
        { x: goldOrigin.x + TAG_HALF, y: block.location.y, z: goldOrigin.z + TAG_HALF }
      );
      const found = player.dimension.getBlocks(tableVol, { includeTypes: ["ots_hotem:plot_table"] }, true);
      for (const loc of found.getBlockLocationIterator()) {
        setMegaHouse(player.dimension.id, loc, selectedStructure); // persist บ้านตามตำแหน่งโต๊ะ (ทนการ re-place)
        const tEntity = player.dimension.getEntitiesAtBlockLocation(loc).find(e => e.typeId === "ots_hotem:plot_table_display");
        if (tEntity) {
          for (const tg of tEntity.getTags()) if (tg.includes("mega_house")) tEntity.removeTag(tg); // กัน tag เก่าค้าง (รวมแบบไม่มี prefix เดิม)
          tEntity.addTag("ots_hotem:" + selectedStructure);
        }
      }
    }
  }

  if (isMega) {
    const floorMissing = EXPAND_FLOOR_PARTS.filter(n => !STRUCTS[n]);

    const decorAnchors = [];
    function spawnDecorModel() {
      if (!isMega) return;
      // trapped_chest anchors from the 4 floors collapse to 6 unique world positions
      // (shared-edge chests coincide); dedupe by coord to avoid double placement.
      const seen = new Set();
      const anchors = [];

      for (const a of decorAnchors) {
        const key = `${a.x},${a.y},${a.z}`;
        if (seen.has(key)) continue;
        seen.add(key);
        anchors.push(a);
      }

      const dirToRot = { north: 180, east: 90, south: 0, west: 270 };
      let di = 0;

      function placeNextDecor() {
        if (di >= anchors.length) return;
        const a = anchors[di++];
        const advance = () => system.runTimeout(() => placeNextDecor(), BUILD_TICK.delay);
        const decorName = DECOR_STRUCTURES[Math.floor(Math.random() * DECOR_STRUCTURES.length)];

        if (!decorName || !STRUCTS[decorName]) { advance(); return; }

        const decorRot = dirToRot[a.dir] ?? 0;
        // ไม่มี protect เพราะทำใน handleSelect ไปแล้ว
        placeStructurePreview(decorName, player.dimension, { x: a.x, y: a.y, z: a.z }, decorRot, advance, true);
      }

      placeNextDecor();
    }

    // ===== create tickingArea =====
    const tickingId = createTickingArea(player, entityId, goldOrigin, sizeX, sizeY, sizeZ, swap, isMega, 'build');

    if (floorMissing.length === 0) {

      //setCameraWhileLoad(player, block, directionData, false);

      let partIndex = 0;
      function placeNextFloorPart() {
        if (partIndex >= EXPAND_FLOOR_PARTS.length) {
          // All floor parts done — now place house (real)
          system.runTimeout(() => {
            playMenuSound(player, block, buildSoundKey, false);
            placeStructure(selectedStructure, player.dimension, block.location, directionData.rotation, 'layer', goldOrigin, () => {
              if (getEntity && getEntity.isValid) {
                getEntity.setProperty(`${config.displayId}.interact`, false);
                afterBuildFinish();
              }

              spawnDecorModel(); // decor โผล่หลังบ้านหลักสร้างเสร็จ
              removeTickingArea(player, tickingId);
            });
            //setCameraWhileLoad(player, block, directionData, true);
          }, BUILD_TICK.delay * 20); // delay to ensure all floor parts are placed and reduce spike

          if (player.hasTag('overtalesDev')) player.sendMessage('§aAll parts done!§r');
          return;
        }

        const fname = EXPAND_FLOOR_PARTS[partIndex];

        // Wait for chunks to load after teleport before placing
        system.runTimeout(() => {
          try {
            placeFloorStructure(fname, player.dimension, goldOrigin, directionData.rotation, false, () => {
              partIndex++;
              system.runTimeout(() => placeNextFloorPart(), BUILD_TICK.delay);
            }, decorAnchors);
          } catch (e) {
            partIndex++;
            system.runTimeout(() => placeNextFloorPart(), BUILD_TICK.delay);
          }
        }, 1);
      }
      placeNextFloorPart();
    } else {
      playMenuSound(player, block, buildSoundKey, false);
      placeStructure(selectedStructure, player.dimension, block.location, directionData.rotation, 'layer', goldOrigin, () => {
        if (getEntity && getEntity.isValid) {
          getEntity.setProperty(`${config.displayId}.interact`, false);
          afterBuildFinish();
        }

        removeTickingArea(player, tickingId);
      });
    }
  } else {
    // ===== create tickingArea =====
    const tickingId = createTickingArea(player, entityId, goldOrigin, sizeX, sizeY, sizeZ, swap, isMega, 'build');

    playMenuSound(player, block, buildSoundKey, false);
    placeStructure(selectedStructure, player.dimension, block.location, directionData.rotation, 'layer', goldOrigin, () => {
      if (getEntity && getEntity.isValid) {
        getEntity.setProperty(`${config.displayId}.interact`, false);
        afterBuildFinish();
      }

      removeTickingArea(player, tickingId);
    });
  }

  // กำหนด state เป็น completed สำหรับ center block
  const resolveCompleted = {
    [config.stateKey]: "completed",
    "minecraft:cardinal_direction": directionData.blockDirection,
  };
  if (config.hasConnect) resolveCompleted[config.connectKey] = "center";
  block.setPermutation(BlockPermutation.resolve(block.typeId, resolveCompleted));

  // กำหนด state เป็น completed สำหรับ left และ right block (only for tables with connect)
  if (config.hasConnect) {
    const sideDirectionMap = {
      north: { right: "east", left: "west" },
      south: { right: "west", left: "east" },
      east: { right: "south", left: "north" },
      west: { right: "north", left: "south" },
    };
    const sideDir = sideDirectionMap[directionData.blockDirection];

    const rightBlock = block[sideDir.right](1);
    const leftBlock = block[sideDir.left](1);

    if (rightBlock && rightBlock.typeId === config.blockId) {
      rightBlock.setPermutation(BlockPermutation.resolve(rightBlock.typeId, {
        [config.stateKey]: "completed",
        "minecraft:cardinal_direction": directionData.blockDirection,
        [config.connectKey]: "right"
      }));
    }

    if (leftBlock && leftBlock.typeId === config.blockId) {
      leftBlock.setPermutation(BlockPermutation.resolve(leftBlock.typeId, {
        [config.stateKey]: "completed",
        "minecraft:cardinal_direction": directionData.blockDirection,
        [config.connectKey]: "left"
      }));
    }
  }

  getEntity.setProperty(`${config.displayId}.menu`, "done"); //สำหรับแสดงเมนู done/remove ทันทีหลัง build
}

function playerInventoryCheck(player, COST) {
  const inventory = player.getComponent("inventory").container;
  let totalEmeralds = 0;

  // นับจำนวน emerald ทั้งหมด
  for (let i = 0; i < inventory.size; i++) {
    const item = inventory.getItem(i);
    if (item && item.typeId === "minecraft:emerald_block") {
      totalEmeralds += item.amount;
    }
  }

  // ตรวจสอบว่ามี emerald เพียงพอหรือไม่
  if (totalEmeralds >= COST) {
    let remainingCost = COST;

    // ลบ emerald ตามจำนวน COST
    for (let i = 0; i < inventory.size && remainingCost > 0; i++) {
      const item = inventory.getItem(i);
      if (item && item.typeId === "minecraft:emerald_block") {

        if (item.amount <= remainingCost) {
          // ลบทั้งสแต็ก
          remainingCost -= item.amount;
          inventory.setItem(i, undefined);
        } else {
          // ลบบางส่วนจากสแต็ก
          const newAmount = item.amount - remainingCost;
          const newItem = new ItemStack("minecraft:emerald_block", newAmount);
          inventory.setItem(i, newItem);
          remainingCost = 0;
        }
      }
    }

    // ส่งกลับผลลัพธ์ว่าสำเร็จ
    return {
      success: true,
      totalEmeralds: totalEmeralds
    };

  } else {
    // ส่งกลับผลลัพธ์ว่าไม่สำเร็จ
    return {
      success: false,
      totalEmeralds: totalEmeralds,
      needed: COST - totalEmeralds
    };
  }
}

// เช็คว่ามี plot_table ของบ้านนี้กำลัง build อยู่ไหม (จาก mega_house_map reverse lookup)
function isHousePlotBuilding(dimension, houseName) {
  for (const loc of getMegaHouseLocations(dimension.id, houseName)) {
    const disp = dimension.getEntitiesAtBlockLocation(loc).find(e => e.typeId === "ots_hotem:plot_table_display");
    if (disp && disp.hasTag("ots_hotem:building")) return true;
  }
  return false;
}

function handleCancel(player, block, getEntity, selectedStructure) {
  const config = getConfigByBlock(block.typeId);
  if (!config) return;

  removeProtectedVolumeAtTable(block.location, player.dimension.id);

  const directionData = structureDirection(block);

  const entityId = getEntity.id;
  const structureName = `ots_hotem:${entityId}`;

  const structureData = STRUCTS[selectedStructure];
  if (!structureData || !structureData.meta || !structureData.meta.size) return;

  if (config.blockId === "ots_hotem:builder_table") rememberTableMenu(block, config, getEntity);

  removePreviewVillagers(player.dimension, block.location, directionData.rotation, structureData);

  const [sizeX, sizeY, sizeZ] = structureData.meta.size;

  const centerX = block.location.x;
  const centerY = block.location.y;
  const centerZ = block.location.z;

  let offsetX = 0, offsetY = 0, offsetZ = 0;

  if (structureData.meta.marker) {
    const [markerX, markerY, markerZ] = structureData.meta.marker;
    const rotatedMarker = rotatePoint(markerX, markerZ, directionData.rotation, sizeX, sizeZ);
    offsetX = -rotatedMarker.x;
    offsetY = -markerY;
    offsetZ = -rotatedMarker.z;
  }

  let rotatedSizeX = sizeX;
  let rotatedSizeZ = sizeZ;

  if (directionData.rotation === 90 || directionData.rotation === 270) {
    rotatedSizeX = sizeZ;
    rotatedSizeZ = sizeX;
  }

  const rawFromX = centerX + offsetX;
  const rawFromY = centerY + offsetY;
  const rawFromZ = centerZ + offsetZ;

  const rawToX = rawFromX + rotatedSizeX;
  const rawToZ = rawFromZ + rotatedSizeZ;

  const buffer = structureData.single ? 1 : 0;
  const placeLocation = {
    x: Math.min(rawFromX, rawToX) + buffer,
    y: rawFromY,
    z: Math.min(rawFromZ, rawToZ) + buffer
  };

  // ===== Emerald return logic =====
  const getState = block.permutation.getState(config.stateKey);
  if (getState === "completed") {
    const COST = structureData.cost ?? 1;
    const isPlot = structureData.plot === true;
    // คืน emerald เฉพาะเมื่อจ่ายจริงตอน build (survival)
    if (getEntity && getEntity.hasTag("ots_hotem:paid_emerald")) {

      const FACING_VECTOR = {
        north: { x: 0, z: -1 },
        south: { x: 0, z: 1 },
        east: { x: 1, z: 0 },
        west: { x: -1, z: 0 },
      };

      const dir = block.permutation.getState("minecraft:cardinal_direction");
      const blockLocation = block.location;
      const v = FACING_VECTOR[dir] ?? { x: 0, z: 0 };
      const SPREAD = 0.1;
      const HORIZONTAL = 0.15;
      const VERTICAL = 0.15;

      for (let i = 0; i < COST; i++) {
        system.runTimeout(() => {
          const item = player.dimension.spawnItem(new ItemStack("minecraft:emerald_block", 1), {
            x: blockLocation.x + 0.5,
            y: blockLocation.y + 1,
            z: blockLocation.z + 0.5
          });

          system.runTimeout(() => {
            if (item && item.isValid)
              item.applyImpulse({
                x: v.x * HORIZONTAL + (Math.random() - 0.5) * SPREAD,
                y: VERTICAL / 2,
                z: v.z * HORIZONTAL + (Math.random() - 0.5) * SPREAD
              });
            player.dimension.playSound("random.pop2", blockLocation, { volume: 0.5, pitch: 2 + Math.random() * 0.25 });
          }, 1);
        }, i + Math.random() * 20); // random delay for each emerald block
      }

      system.runTimeout(() => {
        if (!isPlot) {
          player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.builder_table.refund', with: ['\n', `${COST}`] }] });
        } else {
          player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.plot_table.refund', with: ['\n', `${COST}`] }] });
        }
        playMenuSound(player, block, "refund", false);
      }, 10);
    }
  }
  // ================================

  // ===== Cleanup fireworks =====
  const getFirework = getEntity.dimension.getEntities({
    location: getEntity.location,
    maxDistance: 50,
    type: "ots_hotem:firework"
  })

  if (getFirework.length > 0) {
    getFirework.forEach(firework => {
      if (firework.hasTag(`ots_hotem:firework_${getEntity.id}`)) {
        firework.remove();
      }
    });
  }
  // ================================

  // ===== Particle effect =====
  const particleSize = Math.floor(sizeZ / 2);
  const directionParticleOffsets = {
    north: { x: 0, z: particleSize },
    south: { x: 0, z: -particleSize },
    east: { x: -particleSize, z: 0 },
    west: { x: particleSize, z: 0 },
  };
  const dirOff = directionParticleOffsets[directionData.blockDirection];
  const particlePos = {
    x: block.center().x + dirOff.x,
    y: block.location.y,
    z: block.center().z + dirOff.z
  };

  // swap X/Z when the structure is rotated
  const swap = directionData.rotation === 90 || directionData.rotation === 270;
  const particleSizeX = (swap ? sizeZ : sizeX) / 2;
  const particleSizeZ = (swap ? sizeX : sizeZ) / 2;

  const molang_size = new MolangVariableMap();
  molang_size.setFloat("variable.particlesizex", particleSizeX + 0.1);
  molang_size.setFloat("variable.particlesizez", particleSizeZ + 0.1);
  molang_size.setFloat("variable.particlesizey", sizeY / 4 + 0.1);

  player.dimension.spawnParticle('ots_hotem:block_destruct', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_size);
  player.dimension.spawnParticle('ots_hotem:villager_angry', block.center());
  // ================================

  function restoreHouseAndCleanup() {
    if (!structureData.plot) {
      const structure = world.structureManager.get(structureName);
      if (structure && structure.isValid) {
        world.structureManager.place(
          structure,
          player.dimension,
          placeLocation,
          {
            includeEntities: false, includeBlocks: true,
            animationMode: "Layers", animationSeconds: 0.09 // add animation mode 'Layers' and animation time for HUGE reduce script spike | 0.09 for avoid falling block
          }
        );
      }

      system.runTimeout(() => { structureDelete(getEntity, player); }, 20); //delay for structure place layers animation
      if (getEntity && getEntity.isValid) getEntity.remove();
      system.runTimeout(() => {
        //block.setType("minecraft:air");
        restoreTable(block, config, directionData.blockDirection)
      }, 1); //delay for remove builder table

    } else {
      const savedDirection = directionData.blockDirection;
      const blockLocation = block.location;

      //===== Clear waterLogged =====
      const floorMeta = STRUCTS["plot_floor"]?.meta;
      if (floorMeta) {
        const [fSX, fSY, fSZ] = floorMeta.size;
        const fMarker = floorMeta.marker;

        let offX = 0, offY = 0, offZ = 0;
        if (fMarker) {
          const rm = rotatePoint(fMarker[0], fMarker[2], directionData.rotation, fSX, fSZ);
          offX = Math.floor(-rm.x);
          offY = Math.floor(-fMarker[1]);
          offZ = Math.floor(-rm.z);
        }

        let rSX = fSX, rSZ = fSZ;
        if (directionData.rotation === 90 || directionData.rotation === 270) {
          rSX = fSZ; rSZ = fSX;
        }

        const volHight = 20
        const volFrom1 = { x: blockLocation.x + offX, y: blockLocation.y + offY + 1, z: blockLocation.z + offZ };
        const volFrom2 = { x: blockLocation.x + offX, y: blockLocation.y + offY + volHight, z: blockLocation.z + offZ };
        const volTo1 = { x: volFrom1.x + rSX - 1, y: volFrom1.y + volHight, z: volFrom1.z + rSZ - 1 };
        const volTo2 = { x: volFrom2.x + rSX - 1, y: volFrom2.y + volHight, z: volFrom2.z + rSZ - 1 };

        player.dimension.fillBlocks(new BlockVolume(volFrom1, volTo1), 'minecraft:air');
        player.dimension.fillBlocks(new BlockVolume(volFrom2, volTo2), 'minecraft:air');
      }
      //=============================

      const hasTag = getEntity.hasTag("ots_hotem:player_placed");
      rememberTableMenu(block, config, getEntity);

      if (!hasTag) {
        placeStructure("plot_floor", player.dimension, blockLocation, directionData.rotation, 'normal', undefined, () => {
          const decorName = DECOR_STRUCTURES[Math.floor(Math.random() * DECOR_STRUCTURES.length)];
          if (decorName && STRUCTS[decorName]) {
            recordProtectedBuild(decorName, blockLocation, directionData.rotation, player.dimension, blockLocation); // protect restored decor (key=โต๊ะ lot นี้)
            placeStructurePreview(decorName, player.dimension, blockLocation, directionData.rotation, null, true);
          }

          const targetBlock = player.dimension.getBlock(blockLocation);
          if (targetBlock) {
            targetBlock.setPermutation(BlockPermutation.resolve("ots_hotem:plot_table", {
              "minecraft:cardinal_direction": savedDirection,
              "ots_hotem:plot_table.state": "default"
            }));
          }
        });

        if (getEntity && getEntity.isValid) getEntity.remove();
        block.setType("minecraft:air");

      } else {
        const structure = world.structureManager.get(structureName);
        if (structure && structure.isValid) {
          world.structureManager.place(
            structure,
            player.dimension,
            placeLocation,
            {
              includeEntities: false, includeBlocks: true,
              animationMode: "Layers", animationSeconds: 0.09 // add animation mode 'Layers' and animation time for HUGE reduce script spike | 0.09 for avoid falling block
            }
          );
        }

        system.runTimeout(() => { structureDelete(getEntity, player); }, 20); //delay for structure place layers animation

        if (getEntity && getEntity.isValid) getEntity.remove();
        //system.runTimeout(() => { block.setType("minecraft:air"); }, 1); //delay for remove plot table
        system.runTimeout(() => {
          restoreTable(block, config, savedDirection, true)
        }, 1); //delay for remove plot table
      }
    }
  }

  // ===== Restore floor backups (mega) — sequential =====
  const isMega = structureData.mega === true;

  if (isMega) {
    // sweep decor lots owned by this house (covers preview-cancel where plot tables don't exist yet)
    removeProtectedVolumesByOwner(block.location, player.dimension.id);

    const centerHouse = Math.floor(structureData.plot ? sizeZ / 2 : sizeX / 2);
    const directionOffsets = {
      north: { x: 0, z: centerHouse },
      south: { x: 0, z: -centerHouse },
      east: { x: -centerHouse, z: 0 },
      west: { x: centerHouse, z: 0 },
    };
    const dirOff = directionOffsets[directionData.blockDirection];
    const goldOrigin = {
      x: block.center().x + dirOff.x,
      y: block.location.y - 1,
      z: block.center().z + dirOff.z
    };

    // ===== create tickingArea ให้ chunk ของ footprint mega โหลดครบก่อน cleanup =====
    const tickingId = createTickingArea(player, entityId, goldOrigin, sizeX, sizeY, sizeZ, false, true, 'cancel');

    // หน่วง 1 tick ให้ ticking area โหลด chunk ก่อน sweep/ลบ entity/วาง floor
    system.runTimeout(() => {
      // ===== Emerald return logic for plot table =====
      const buffer = 30
      const blockVolume = new BlockVolume(
        { x: goldOrigin.x - buffer, y: block.location.y, z: goldOrigin.z - buffer },
        { x: goldOrigin.x + buffer, y: block.location.y, z: goldOrigin.z + buffer }
      )

      const findPlotTable = block.dimension.getBlocks(blockVolume, {
        includeTypes: ["ots_hotem:plot_table"]
      }, true);

      for (const getblock of findPlotTable.getBlockLocationIterator()) {
        const expBlock = player.dimension.getBlock(getblock);

        if (expBlock) {
          const expConfig = TABLE_CONFIG["ots_hotem:plot_table"];
          const getState = expBlock.permutation.getState(expConfig.stateKey);

          removeProtectedVolumeAtTable(expBlock.location, player.dimension.id);
          clearMegaHouse(player.dimension.id, expBlock.location); // รื้อบ้าน → ล้าง house store ของโต๊ะนี้

          if (getState === "completed") {
            const expEntity = expBlock.dimension.getEntitiesAtBlockLocation(expBlock.location).find(e => e.typeId === expConfig.displayId);

            const expSelectedStructure = expEntity ? getSelectedStructure(expEntity) : null;
            const expStructureData = expSelectedStructure ? STRUCTS[expSelectedStructure] : null;
            const COST = expStructureData?.cost ?? 1;

            // คืน emerald เฉพาะ plot table ที่จ่ายจริงตอน build (survival)
            if (expEntity && expEntity.hasTag("ots_hotem:paid_emerald")) {
              const MAX_STACK = 64;
              let remaining = COST;
              while (remaining > 0) {
                const amount = Math.min(remaining, MAX_STACK);
                player.dimension.spawnItem(new ItemStack("minecraft:emerald_block", amount), {
                  x: block.location.x + 0.5,
                  y: block.location.y + 0.5,
                  z: block.location.z + 0.5
                });
                remaining -= amount;
              }
              player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.plot_table.refund', with: ['\n', `${COST}`] }] });
            }
          }
        }
      }
      // ================================

      // clear Villager preset entities in case player cancel before build plot table complete
      const findVillagers = block.dimension.getEntities({
        families: ['ots_villager'],
        location: goldOrigin,
        maxDistance: 100 //100 radius
      });
      if (findVillagers.length > 0) {
        for (const villager of findVillagers) {
          try { villager.remove(); } catch { }
        }
      }
      // ================================

      let partIndex = 0;
      function restoreNextFloorPart() {
        if (partIndex >= EXPAND_FLOOR_PARTS.length) {
          // All floor parts restored — now restore house backup and cleanup
          system.runTimeout(() => structureDelete(getEntity, player), 20); //delay for structure place layers animation
          if (getEntity && getEntity.isValid) getEntity.remove();
          //block.setType("minecraft:air");
          restoreTable(block, config, directionData.blockDirection)
          removeTickingArea(player, tickingId);
          return;
        }

        const floorPartName = `ots_hotem:${entityId}_f${partIndex + 1}`;
        const floorStructure = world.structureManager.get(floorPartName);

        if (floorStructure && floorStructure.isValid) {
          const fname = EXPAND_FLOOR_PARTS[partIndex];
          const fEntry = STRUCTS[fname];

          if (fEntry) {
            const [fSX, fSY, fSZ] = fEntry.meta.size;
            const fMarker = fEntry.meta.marker;

            let fOffX = 0, fOffY = 0, fOffZ = 0;
            if (fMarker) {
              const rm = rotatePoint(fMarker[0], fMarker[2], directionData.rotation, fSX, fSZ);
              fOffX = Math.floor(-rm.x);
              fOffY = Math.floor(-fMarker[1]);
              fOffZ = Math.floor(-rm.z);
            }

            let rSX = fSX, rSZ = fSZ;
            if (directionData.rotation === 90 || directionData.rotation === 270) {
              rSX = fSZ; rSZ = fSX;
            }

            const fx0 = goldOrigin.x + fOffX;
            const fy0 = goldOrigin.y + fOffY;
            const fz0 = goldOrigin.z + fOffZ;
            const fx1 = fx0 + rSX - 1;
            const fz1 = fz0 + rSZ - 1;

            const fPlaceLocation = {
              x: Math.min(fx0, fx1),
              y: fy0,
              z: Math.min(fz0, fz1)
            };

            try {
              world.structureManager.place(
                floorStructure,
                player.dimension,
                fPlaceLocation,
                {
                  includeEntities: false, includeBlocks: true,
                  animationMode: "Layers", animationSeconds: 0.09 // add animation mode 'Layers' and animation time for HUGE reduce script spike | 0.09 for avoid falling block
                }
              );
              if (getEntity && getEntity.isValid) getEntity.remove();
              block.setType("minecraft:air");
            } catch { }
          }
        }

        partIndex++;
        system.runTimeout(() => restoreNextFloorPart(), BUILD_TICK.delay);
      }
      restoreNextFloorPart();
    }, 1); // ปิด system.runTimeout ที่หน่วงให้ ticking area โหลด chunk ก่อน cleanup
  } else {
    restoreHouseAndCleanup();
  }
}

function handleSelect(player, block, getEntity, selectedStructure) {
  const config = getConfigByBlock(block.typeId);
  if (!config) return;
  const directionData = structureDirection(block);

  const entityId = getEntity.id;
  const structureName = `ots_hotem:${entityId}`;

  // ดึงข้อมูลขนาดจาก structure ที่เลือก
  const structureData = STRUCTS[selectedStructure];
  if (!structureData || !structureData.meta || !structureData.meta.size) return;

  const [sizeX, sizeY, sizeZ] = structureData.meta.size;
  const isMega = structureData.mega === true;

  // คำนวณตำแหน่งสำหรับบันทึก structure
  const centerX = block.location.x;
  const centerY = block.location.y;
  const centerZ = block.location.z;

  // คำนวณตำแหน่งเริ่มต้นและสิ้นสุด (ใช้ marker หากมี)
  let offsetX = 0, offsetY = 0, offsetZ = 0;

  if (structureData.meta.marker) {
    const [markerX, markerY, markerZ] = structureData.meta.marker;
    const rotatedMarker = rotatePoint(markerX, markerZ, directionData.rotation, sizeX, sizeZ);
    offsetX = -rotatedMarker.x;
    offsetY = -markerY;
    offsetZ = -rotatedMarker.z;
  }

  // คำนวณขนาดของ structure หลังหมุน
  let rotatedSizeX = sizeX;
  let rotatedSizeZ = sizeZ;

  // สำหรับการหมุน 90° และ 270° ขนาด X และ Z จะสลับกัน
  if (directionData.rotation === 90 || directionData.rotation === 270) {
    rotatedSizeX = sizeZ;
    rotatedSizeZ = sizeX;
  }

  // คำนวณ raw from/to (พื้นที่เต็มของ structure)
  const rawFromX = centerX + offsetX;
  const rawFromY = centerY + offsetY;
  const rawFromZ = centerZ + offsetZ;

  const rawToX = rawFromX + rotatedSizeX;
  const rawToY = rawFromY + sizeY;
  const rawToZ = rawFromZ + rotatedSizeZ;

  // ใช้ min/max เพื่อให้แน่ใจว่า from < to เสมอ (พื้นที่เต็ม - สำหรับ place/preview)
  const fullFromLocation = {
    x: Math.min(rawFromX, rawToX),
    y: Math.min(rawFromY, rawToY),
    z: Math.min(rawFromZ, rawToZ)
  };

  const fullToLocation = {
    x: Math.max(rawFromX, rawToX),
    y: Math.max(rawFromY, rawToY),
    z: Math.max(rawFromZ, rawToZ)
  };

  // ===== world bounds =====
  const heightRange = block.dimension.heightRange;
  const WORLD_MAX_Y = heightRange.max;

  if (fullFromLocation.y >= WORLD_MAX_Y || fullToLocation.y >= WORLD_MAX_Y) {
    player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.out_of_bound' }] });
    player.dimension.spawnParticle('ots_hotem:villager_angry', block.center());
    playMenuSound(player, block, "cancel", false);
    playMenuSound(player, block, "warning", false);
    playMenuSound(player, block, `${structureData.plot ? "allay_cancel" : "chicken_cancel"}`, false);
    getEntity.setProperty(`${config.displayId}.interact`, false);
    return;
  }

  // ===== center house =====
  const centerHouse = Math.floor(structureData.plot ? sizeZ / 2 : structureData.single ? sizeX / 2 : sizeZ / 2);
  const directionOffsets = {
    north: { x: 0, z: centerHouse },
    south: { x: 0, z: -centerHouse },
    east: { x: -centerHouse, z: 0 },
    west: { x: centerHouse, z: 0 },
  };
  const lotDirOff = directionOffsets[directionData.blockDirection];
  const goldOrigin = {
    x: block.center().x + lotDirOff.x,
    y: block.location.y - 1,
    z: block.center().z + lotDirOff.z
  };
  const megaLotHalf = (STRUCTS[EXPAND_FLOOR_PARTS[0]]?.meta.size[0] ?? 51) - 1; //for mega house particle size

  // Buffer: shrink เข้ามา 1 บล็อกในแนว X/Z เพื่อไม่ให้ save table block
  // fromLocation & toLocation ปรับเป็น let เพราะ mega house จะ override
  const buffer = structureData.single ? 1 : 0;
  let fromLocation = {
    x: fullFromLocation.x + buffer,
    y: fullFromLocation.y,
    z: fullFromLocation.z + buffer
  };

  let toLocation = {
    x: fullToLocation.x - 1 - buffer,
    y: fullToLocation.y,
    z: fullToLocation.z - 1 - buffer
  };

  // mega house ตรวจ 100xsizrYx100
  if (isMega) {
    fromLocation = { x: goldOrigin.x - megaLotHalf, y: goldOrigin.y, z: goldOrigin.z - megaLotHalf };
    toLocation = { x: goldOrigin.x + megaLotHalf, y: goldOrigin.y + sizeY, z: goldOrigin.z + megaLotHalf };
  }

  const blockVolume = new BlockVolume(
    { x: fromLocation.x, y: fromLocation.y, z: fromLocation.z },
    { x: toLocation.x, y: toLocation.y, z: toLocation.z }
  )

  //Find builder table & plot table in the area to check if can build
  const getBlocks = player.dimension.getBlocks(blockVolume, { includeTypes: [...ALL_TABLE_BLOCK_IDS, ...hightValueBlockTypes, "ots_hotem:preview_block", "minecraft:bedrock"] }, true);
  const getBlocksWater = player.dimension.getBlocks(blockVolume, { includeTypes: ["minecraft:water", "minecraft:flowing_water"] }, true);

  // หาตำแหน่ง own blocks (center + left/right if hasConnect)
  const ownPositions = [
    { x: block.location.x, y: block.location.y, z: block.location.z }, // center
  ];

  if (config.hasConnect) {
    const directionMap = {
      north: { right: { x: 1, z: 0 }, left: { x: -1, z: 0 } },
      south: { right: { x: -1, z: 0 }, left: { x: 1, z: 0 } },
      east: { right: { x: 0, z: 1 }, left: { x: 0, z: -1 } },
      west: { right: { x: 0, z: -1 }, left: { x: 0, z: 1 } },
    };
    const ownDir = directionMap[directionData.blockDirection];
    ownPositions.push(
      { x: block.location.x + ownDir.right.x, y: block.location.y, z: block.location.z + ownDir.right.z }, // right
      { x: block.location.x + ownDir.left.x, y: block.location.y, z: block.location.z + ownDir.left.z },   // left
    );
  }

  let canBuild = true;
  let waterCount = 0;
  let rawtextBuildFail = null
  const getIgnoreBlocks = world.getDynamicProperty("ots_hotem:setting_ignore_block") ?? false;

  const allBlockCount = (blockVolume.to.x - blockVolume.from.x + 1)
    * (blockVolume.to.y - blockVolume.from.y + 1)
    * (blockVolume.to.z - blockVolume.from.z + 1);

  if (player.hasTag('overtalesDev')) player.sendMessage(`§uAll Block: ${allBlockCount}§r`);

  for (const waterBlock of getBlocksWater.getBlockLocationIterator()) {
    waterCount++;
  }

  const hasTag = getEntity.hasTag("ots_hotem:player_placed");
  if (!structureData.plot || (structureData.plot && hasTag)) {
    for (const getblock of getBlocks.getBlockLocationIterator()) {
      const foundBlock = player.dimension.getBlock(getblock);

      if (!foundBlock) continue;

      // Skip own builder table blocks
      const isOwnBlock = ownPositions.some(pos =>
        pos.x === foundBlock.location.x &&
        pos.y === foundBlock.location.y &&
        pos.z === foundBlock.location.z
      );
      if (isOwnBlock) continue;

      // Check high-value blocks
      if (hightValueBlockTypes.includes(foundBlock.typeId)) {
        if (getIgnoreBlocks) continue;
        canBuild = false;
        rawtextBuildFail = 'ots_hotem:text.build_fail.hight_value';
        break;
      }

      // Check builder table & plot table
      if (ALL_TABLE_BLOCK_IDS.includes(foundBlock.typeId)) {
        canBuild = false;
        rawtextBuildFail = 'ots_hotem:text.build_fail.table';
        break;
      }

      // Check preview block
      if (foundBlock.typeId === "ots_hotem:preview_block" || foundBlock.typeId === "minecraft:bedrock") {
        canBuild = false;
        rawtextBuildFail = 'ots_hotem:text.build_fail.location';
        break;
      }
    }

    if (canBuild && waterCount > allBlockCount / 10) {
      canBuild = false;
      rawtextBuildFail = 'ots_hotem:text.build_fail.water';
    }
  }

  if (!canBuild) {
    player.sendMessage({ rawtext: [{ translate: rawtextBuildFail, with: ['\n'] }] });
    getEntity.setProperty(`${config.displayId}.interact`, false);
  }

  // ตรวจสอบจำนวน entity ในบริเวณ blockVolume ที่ไม่ใช่ vanilla mob สำหรับ addon อื่น
  if (canBuild) {
    const entityVolume = {
      x: toLocation.x - fromLocation.x,
      y: toLocation.y - fromLocation.y,
      z: toLocation.z - fromLocation.z
    }

    const entitiesInArea = player.dimension.getEntities({
      excludeFamilies: ["mob", "monster", "ots_villager", "ots_hotem"],
      excludeTypes: ["minecraft:player", "minecraft:item", "minecraft:xp_orb"],
      location: fromLocation,
      volume: entityVolume
    });

    if (player.hasTag('overtalesDev')) player.sendMessage(`§uCustom Entities in the area: ${entitiesInArea.length} | ${JSON.stringify(fromLocation)} ${JSON.stringify({ x: fromLocation.x + entityVolume.x, y: fromLocation.y + entityVolume.y, z: fromLocation.z + entityVolume.z })}§r`);

    if (entitiesInArea.length > 10) {
      canBuild = false;
      player.sendMessage({ rawtext: [{ translate: 'ots_hotem:text.build_fail.entity', with: ['\n'] }] });
      getEntity.setProperty(`${config.displayId}.interact`, false);
    }
  }

  // ===== Particle effect =====
  const getBuildParticle = world.getDynamicProperty('ots_hotem:setting_build_particle') ?? true;
  const particleSize = Math.floor(sizeZ / 2);
  const directionParticleOffsets = {
    north: { x: 0, z: particleSize },
    south: { x: 0, z: -particleSize },
    east: { x: -particleSize, z: 0 },
    west: { x: particleSize, z: 0 },
  };
  const dirOff = directionParticleOffsets[directionData.blockDirection];
  const particlePos = {
    x: block.center().x + dirOff.x,
    y: block.location.y,
    z: block.center().z + dirOff.z
  };

  // swap X/Z when the structure is rotated
  const swap = directionData.rotation === 90 || directionData.rotation === 270;
  const particleSizeX = (swap ? sizeZ : sizeX) / 2;
  const particleSizeZ = (swap ? sizeX : sizeZ) / 2;

  const molang_area = new MolangVariableMap();
  const molang_floor = new MolangVariableMap();

  // ปรับ v.count ตามสเกล structure
  const areaY = sizeY / 4;
  const areaSurface = particleSizeX * areaY + particleSizeX * particleSizeZ + areaY * particleSizeZ;
  const floorFootprint = particleSizeX * particleSizeZ;

  molang_area.setVector3("variable.area", { x: particleSizeX, y: areaY, z: particleSizeZ });
  molang_area.setFloat("variable.count", Math.round(512 * areaSurface / 570));
  molang_floor.setVector3("variable.area", { x: particleSizeX, y: 1, z: particleSizeZ });
  molang_floor.setFloat("variable.count", Math.round(128 * floorFootprint / 340));

  const molang_size = new MolangVariableMap();
  molang_size.setFloat("variable.particlesizex", particleSizeX + 0.1);
  molang_size.setFloat("variable.particlesizez", particleSizeZ + 0.1);
  molang_size.setFloat("variable.particlesizey", 8);

  if (!canBuild) {
    const getChicken = getEntity.dimension.getEntities({
      location: block.location,
      maxDistance: 1.5,
      type: structureData.plot ? "ots_hotem:allay" : "ots_hotem:chicken"
    })[0];

    if (getChicken) {
      system.runTimeout(() => {
        if (getChicken && getChicken.isValid) {
          getChicken.playAnimation(`${structureData.plot ? "animation.ots_hotem.allay.cancel" : "animation.ots_hotem.chicken.cancel"}`);
        }
      }, 5);
    }

    // ===== Particle effect for build fail =====
    const failPos = isMega ? goldOrigin : particlePos;
    let failMolang = molang_size;

    if (isMega) {
      failMolang = new MolangVariableMap();
      failMolang.setFloat("variable.particlesizex", megaLotHalf + 0.1);
      failMolang.setFloat("variable.particlesizez", megaLotHalf + 0.1);
      failMolang.setFloat("variable.particlesizey", 16);
    }

    player.dimension.spawnParticle('ots_hotem:grad_fail_y1', { x: failPos.x, y: failPos.y + 0.01, z: failPos.z }, failMolang);
    player.dimension.spawnParticle('ots_hotem:grad_fail_x1', { x: failPos.x, y: failPos.y, z: failPos.z }, failMolang);
    player.dimension.spawnParticle('ots_hotem:grad_fail_x2', { x: failPos.x, y: failPos.y, z: failPos.z }, failMolang);
    player.dimension.spawnParticle('ots_hotem:grad_fail_z1', { x: failPos.x, y: failPos.y, z: failPos.z }, failMolang);
    player.dimension.spawnParticle('ots_hotem:grad_fail_z2', { x: failPos.x, y: failPos.y, z: failPos.z }, failMolang);
    player.dimension.spawnParticle('ots_hotem:villager_angry', block.center());
    playMenuSound(player, block, "cancel", false);
    playMenuSound(player, block, "warning", false);
    playMenuSound(player, block, `${structureData.plot ? "allay_cancel" : "chicken_cancel"}`, false);
  }
  // =============================

  // structure create
  if (canBuild) {
    // ************************************************
    recordProtectedBuild(selectedStructure, block.location, directionData.rotation, player.dimension, block.location);
    // ************************************************

    const getChicken = getEntity.dimension.getEntities({
      location: block.location,
      maxDistance: 1.5,
      type: structureData.plot ? "ots_hotem:allay" : "ots_hotem:chicken"
    })[0];

    if (getChicken) {
      getChicken.nameTag = "[ Build Structure ]";
    }

    playMenuSound(player, block, "selected", false);
    playMenuSound(player, block, "select", false);
    player.dimension.spawnParticle('ots_hotem:villager_spark', block.center());

    getEntity.setProperty(`${config.displayId}.border.rotation`, directionData.rotation); // Set border rotation property for animation
    getEntity.setProperty(`${config.displayId}.border.center`, centerHouse); // Set border center property for animation
    getEntity.setProperty(`${config.displayId}.size_x`, (sizeX / 2) + 1); // Set border size x property for animation
    getEntity.setProperty(`${config.displayId}.size_z`, (sizeZ / 2) + 1); // Set border size z property for animation
    getEntity.setProperty(`${config.displayId}.border`, true); // Enable border render

    //remove preview villagers before selecting new structure to avoid duplicate villagers
    removePreviewVillagers(player.dimension, block.location, directionData.rotation, structureData);

    // ===== Mega Floor Logic =====
    if (isMega) {
      const floorMissing = EXPAND_FLOOR_PARTS.filter(n => !STRUCTS[n]);

      const decorAnchors = [];
      function protectDecorLots() {
        if (!isMega) return;
        const refDecor = DECOR_STRUCTURES.find(n => STRUCTS[n]);
        if (!refDecor) return;
        const seen = new Set();
        const dirToRot = { north: 180, east: 90, south: 0, west: 270 };
        for (const a of decorAnchors) {
          const key = `${a.x},${a.y},${a.z}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const decorRot = dirToRot[a.dir] ?? 0;
          // protect ตอน preview
          recordProtectedBuild(refDecor, { x: a.x, y: a.y, z: a.z }, decorRot, player.dimension, { x: a.x, y: a.y, z: a.z }, block.location);
        }
      }

      // ===== create tickingArea =====
      const tickingId = createTickingArea(player, entityId, goldOrigin, sizeX, sizeY, sizeZ, swap, isMega, 'select');

      if (floorMissing.length === 0) {
        // Phase 1: Backup all 4 floor parts first (synchronous)
        for (let i = 0; i < EXPAND_FLOOR_PARTS.length; i++) {
          const fname = EXPAND_FLOOR_PARTS[i];
          const fEntry = STRUCTS[fname];
          if (!fEntry) continue;

          const [fSX, fSY, fSZ] = fEntry.meta.size;
          const fMarker = fEntry.meta.marker;

          let fOffX = 0, fOffY = 0, fOffZ = 0;
          if (fMarker) {
            const rm = rotatePoint(fMarker[0], fMarker[2], directionData.rotation, fSX, fSZ);
            fOffX = Math.floor(-rm.x);
            fOffY = Math.floor(-fMarker[1]);
            fOffZ = Math.floor(-rm.z);
          }

          let rSX = fSX, rSZ = fSZ;
          if (directionData.rotation === 90 || directionData.rotation === 270) {
            rSX = fSZ; rSZ = fSX;
          }

          const fx0 = goldOrigin.x + fOffX;
          const fy0 = goldOrigin.y + fOffY;
          const fz0 = goldOrigin.z + fOffZ;
          const fx1 = fx0 + rSX - 1;
          const fy1 = fy0 + fSY - 1;
          const fz1 = fz0 + rSZ - 1;

          const fFrom = { x: Math.min(fx0, fx1), y: Math.min(fy0, fy1), z: Math.min(fz0, fz1) };
          const fTo = { x: Math.max(fx0, fx1), y: Math.max(fy0, fy1), z: Math.max(fz0, fz1) };

          const floorPartName = `ots_hotem:${entityId}_f${i + 1}`;
          try {
            world.structureManager.createFromWorld(
              floorPartName,
              player.dimension,
              fFrom, fTo,
              { includeEntities: false, includeBlocks: true, saveMode: "World" }
            );
            if (player.hasTag('overtalesDev')) player.sendMessage(`§aFloor backup: ${floorPartName}§r`);
          } catch { }
        }

        // Phase 2: Place all floor parts sequentially
        // Save player position before teleporting

        //setCameraWhileLoad(player, block, directionData, false);

        const prevTileDrops = world.gameRules.doTileDrops;
        if (prevTileDrops) world.gameRules.doTileDrops = false;   // กันไอเทมหล่นจากบล็อกข้างเคียงที่เสีย support

        let partIndex = 0;
        function placeNextFloorPart() {
          if (partIndex >= EXPAND_FLOOR_PARTS.length) {
            // Phase 3: All floor parts done — place house preview
            system.runTimeout(() => {
              if (prevTileDrops) world.gameRules.doTileDrops = true; // restore tile drops

              placeStructurePreview(selectedStructure, player.dimension, block.location, directionData.rotation, () => {
                placeStructure('consite_mega', player.dimension, block.location, directionData.rotation);
                if (getEntity && getEntity.isValid) getEntity.setProperty(`${config.displayId}.interact`, false);

                protectDecorLots();
                removeTickingArea(player, tickingId);
              });

              //setCameraWhileLoad(player, block, directionData, true);
              if (getBuildParticle) {
                player.dimension.spawnParticle('ots_hotem:consite_smoke_area', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_area);
                player.dimension.spawnParticle('ots_hotem:consite_smoke_area_floor', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_floor);
              }

              if (player.hasTag('overtalesDev')) player.sendMessage(`§aStructure backup: ${structureName}§r`);
            }, BUILD_TICK.delay * 20); // delay to ensure all floor parts are placed and reduce spike
            return;
          }

          const fname = EXPAND_FLOOR_PARTS[partIndex];

          // Wait for chunks to load after teleport before placing
          system.runTimeout(() => {
            try {
              placeFloorStructure(fname, player.dimension, goldOrigin, directionData.rotation, true, () => {
                partIndex++;
                system.runTimeout(() => placeNextFloorPart(), BUILD_TICK.delay);
              }, decorAnchors);
            } catch (e) {
              partIndex++;
              system.runTimeout(() => placeNextFloorPart(), BUILD_TICK.delay);
            }
          }, 1);
        }
        placeNextFloorPart();
      } else {
        if (player.hasTag('overtalesDev')) player.sendMessage(`§6[!]§r §cMissing floor structures:§r ${floorMissing.join(', ')}`);
        placeStructurePreview(selectedStructure, player.dimension, block.location, directionData.rotation, () => {
          if (getEntity && getEntity.isValid) getEntity.setProperty(`${config.displayId}.interact`, false);

          removeTickingArea(player, tickingId);
        });
      }
    } else {
      // ===== create tickingArea =====
      const tickingId = createTickingArea(player, entityId, goldOrigin, sizeX, sizeY, sizeZ, swap, isMega, 'select');

      if (!structureData.plot) {
        const structure = world.structureManager.createFromWorld(
          structureName,
          player.dimension,
          fromLocation,
          toLocation,
          {
            includeEntities: false,
            includeBlocks: true,
            saveMode: "World"
          }
        );

        if (player.hasTag('overtalesDev')) player.sendMessage(`§aStructure backup: ${structureName}§r`);
      } else {
        // For plot table, only create backup if player placed
        const hasTag = getEntity.hasTag("ots_hotem:player_placed");
        if (hasTag) {
          const structure = world.structureManager.createFromWorld(
            structureName,
            player.dimension,
            fromLocation,
            toLocation,
            {
              includeEntities: false,
              includeBlocks: true,
              saveMode: "World"
            }
          );
          if (player.hasTag('overtalesDev')) player.sendMessage(`§aStructure backup: ${structureName}§r`);
        }
      }

      placeStructurePreview(selectedStructure, player.dimension, block.location, directionData.rotation, () => {
        if (structureData.single) {
          placeStructure('consite_single', player.dimension, block.location, directionData.rotation);
        } else if (structureData.plot) {
          placeStructure('consite_plot', player.dimension, block.location, directionData.rotation);
        }

        removeTickingArea(player, tickingId);

        if (getEntity && getEntity.isValid) getEntity.setProperty(`${config.displayId}.interact`, false);
      });

      if (getBuildParticle) {
        player.dimension.spawnParticle('ots_hotem:consite_smoke_area', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_area);
        if (structureData.single || structureData.plot) player.dimension.spawnParticle('ots_hotem:consite_smoke_area_floor', { x: particlePos.x, y: particlePos.y, z: particlePos.z }, molang_floor);
      }
    }
    // ================= End of Mega Floor Logic =================

    // กำหนด state เป็น selected สำหรับ center block
    const resolveSelected = {
      [config.stateKey]: "selected",
      "minecraft:cardinal_direction": directionData.blockDirection,
    };
    if (config.hasConnect) resolveSelected[config.connectKey] = "center";
    block.setPermutation(BlockPermutation.resolve(block.typeId, resolveSelected));

    // กำหนด state เป็น selected สำหรับ left และ right block (only for tables with connect)
    if (config.hasConnect) {
      const sideDirectionMap = {
        north: { right: "east", left: "west" },
        south: { right: "west", left: "east" },
        east: { right: "south", left: "north" },
        west: { right: "north", left: "south" },
      };
      const sideDir = sideDirectionMap[directionData.blockDirection];

      const rightBlock = block[sideDir.right](1);
      const leftBlock = block[sideDir.left](1);

      if (rightBlock && rightBlock.typeId === config.blockId) {
        rightBlock.setPermutation(BlockPermutation.resolve(rightBlock.typeId, {
          [config.stateKey]: "selected",
          "minecraft:cardinal_direction": directionData.blockDirection,
          [config.connectKey]: "right"
        }));
      }

      if (leftBlock && leftBlock.typeId === config.blockId) {
        leftBlock.setPermutation(BlockPermutation.resolve(leftBlock.typeId, {
          [config.stateKey]: "selected",
          "minecraft:cardinal_direction": directionData.blockDirection,
          [config.connectKey]: "left"
        }));
      }
    }

    getEntity.setProperty(`${config.displayId}.menu`, "build"); //สำหรับแสดงเมนู build/cancel ทันทีหลัง select

    if (player.hasTag('overtalesDev')) player.sendMessage(`§7Structure: ${selectedStructure} (${sizeX}x${sizeY}x${sizeZ})§r`);
    if (player.hasTag('overtalesDev')) player.sendMessage(`§7Area: ${fromLocation.x},${fromLocation.y},${fromLocation.z} to ${toLocation.x},${toLocation.y},${toLocation.z}§r`);
  }
}

function handleDone(player, block, getEntity, selectedStructure) {
  removeProtectedVolumeAtTable(block.location, player.dimension.id); // ลบเฉพาะ protect บ้านหลักเอง; decor lot ที่ยังไม่ได้สร้างคงไว้ (เก็บกวาดรายแปลงผ่าน plot table)
  structureDelete(getEntity, player);

  player.dimension.spawnParticle('ots_hotem:villager_spark', block.center());

  // Drop XP orbs
  const xpAmount = Math.random() < 0.5 ? 15 : 20; // Randomly drop 15 or 20 XP orbs
  const { x, y, z } = block.center();
  const dimension = block.dimension;
  const angleStep = (2 * Math.PI) / xpAmount;
  const radius = 0.25;

  const positions = []
  for (let i = 0; i < xpAmount; i++) {
    const angle = i * angleStep;
    positions.push({
      x: x + Math.cos(angle) * radius,
      y: y,
      z: z + Math.sin(angle) * radius
    });
  }

  for (const pos of positions) {
    dimension.spawnEntity("minecraft:xp_orb", pos);
  }
  // ================================

  // Spawn firework with size based on structure size
  const structureData = STRUCTS[selectedStructure];
  if (structureData?.meta?.size) {
    const [sizeX, sizeY, sizeZ] = structureData.meta.size;
    const directionData = structureDirection(block);
    const centerHouse = Math.floor(structureData.plot ? sizeZ / 2 : sizeX / 2);
    const directionOffsets = {
      north: { x: 0, z: centerHouse }, south: { x: 0, z: -centerHouse },
      east: { x: -centerHouse, z: 0 }, west: { x: centerHouse, z: 0 },
    };
    const dirOff = directionOffsets[directionData.blockDirection];
    const goldOrigin = {
      x: block.center().x + dirOff.x,
      y: block.location.y - 1,
      z: block.center().z + dirOff.z
    };

    const firework = player.dimension.spawnEntity("ots_hotem:firework", {
      x: goldOrigin.x, y: goldOrigin.y + 1, z: goldOrigin.z
    }, { spawnEvent: "ots_hotem:start_firework" });
    firework.setDynamicProperty("ots_hotem:firework_size", sizeZ);
    firework.addTag(`ots_hotem:firework_${getEntity.id}`); // Add tag to identify firework for cleanup
  }
  // ================================

  if (getEntity && getEntity.isValid) getEntity.remove();
  block.setType("minecraft:air");
}

function structureDelete(entity, player) {
  const entityId = entity.id;
  const structureName = `ots_hotem:${entityId}`;

  const structure = world.structureManager.get(structureName);
  /*if (structure && structure.id.startsWith("ots_hotem:")) {
    if (player.hasTag('overtalesDev'))  player.sendMessage(`Found structure: §a${structure.id}`);
  }*/

  if (structure && structure.isValid) {
    world.structureManager.delete(structureName);
    if (player.hasTag('overtalesDev')) player.sendMessage(`§cDeleted structure: ${structureName}`);
  }

  // Delete floor backups _f1 to _f4
  for (let i = 1; i <= 4; i++) {
    const floorName = `ots_hotem:${entityId}_f${i}`;
    const floorStructure = world.structureManager.get(floorName);
    if (floorStructure && floorStructure.isValid) {
      world.structureManager.delete(floorName);
      if (player.hasTag('overtalesDev')) player.sendMessage(`§cDeleted floor backup: ${floorName}`);
    }
  }
}

function structureDirection(block) {
  const blockDirection = block.permutation.getState("minecraft:cardinal_direction");
  const directionToRotation = {
    north: 180,
    east: 90,
    south: 0,
    west: 270
  };
  const rotation = directionToRotation[blockDirection] || 0;

  return {
    rotation: rotation,
    blockDirection: blockDirection
  };
}

// function setCameraWhileLoad(player, block, directionData, onComplete = null) {
//   const getBuildSpeed = world.getDynamicProperty('ots_hotem:setting_build_speed') || 1;
//   // (BUILD_TICK.delay * tick * second) / speed
//   const BUILD_DURATION = (BUILD_TICK.delay * 20 * 5) / getBuildSpeed; // adjust duration based on build speed setting
//   if (onComplete) {
//     system.runTimeout(() => {
//       player.camera.clear();
//       player.inputPermissions.setPermissionCategory(1, true)
//       player.inputPermissions.setPermissionCategory(4, true)
//       player.inputPermissions.setPermissionCategory(6, true)
//     }, BUILD_DURATION); //delay for wait until HOUSE fully placed
//     /*player.playAnimation("animation.ots_hotem.player.is_load", {
//       blendOutTime: 0,
//       controller: "ots_hotem:is_load",
//       stopExpression: "q.is_alive"
//     });*/
//   } else {
//     player.camera.clear();
//     player.inputPermissions.setPermissionCategory(1, false)
//     player.inputPermissions.setPermissionCategory(4, false)
//     player.inputPermissions.setPermissionCategory(6, false)
//     /*player.playAnimation("animation.ots_hotem.player.is_load", {
//       blendOutTime: 100000,
//       controller: "ots_hotem:is_load",
//       stopExpression: "q.is_alive"
//     });*/

//     const cameraBack = 30;
//     const cameraBackOffset = {
//       north: { x: 0, z: -cameraBack },
//       south: { x: 0, z: cameraBack },
//       east: { x: cameraBack, z: 0 },
//       west: { x: -cameraBack, z: 0 },
//     };
//     const cameraYawMap = {
//       north: 0,
//       south: 180,
//       east: 90,
//       west: 270,
//     };
//     const camOffset = cameraBackOffset[directionData.blockDirection] || { x: 0, z: 0 };
//     const camYaw = cameraYawMap[directionData.blockDirection] ?? 0;

//     player.camera.setFov({ fov: 50 })
//     player.camera.setCamera("minecraft:free", {
//       easeOptions: { easeType: EasingType.Linear, easeTime: 0 },
//       location: {
//         x: block.location.x + 0.5 + camOffset.x,
//         y: block.location.y + 6,
//         z: block.location.z + 0.5 + camOffset.z
//       },
//       rotation: { x: -5, y: camYaw },
//     })

//     player.camera.setCamera("minecraft:free", {
//       easeOptions: { easeType: EasingType.Linear, easeTime: BUILD_DURATION },
//       location: {
//         x: block.location.x + 0.5 + camOffset.x / 2,
//         y: block.location.y + 6,
//         z: block.location.z + 0.5 + camOffset.z / 2
//       },
//       rotation: { x: -5, y: camYaw },
//     })
//   }
// }

function playerExitInteraction(player, getEntity, block, playSound = false) {
  //Mega menu reset to avoid visual bug when player leave menu
  if (getEntity && getEntity.isValid) {
    const entityConfig = getConfigByEntity(getEntity.typeId);
    if (entityConfig) {
      const currentMenu = getEntity.getProperty(`${entityConfig.displayId}.menu`);
      if (currentMenu === "in_confirm" || currentMenu === "in_cancel") {
        getEntity.setProperty(`${entityConfig.displayId}.menu`, "in_mega");
      }
    }
  }

  //Find dummy and remove for world.afterEvents
  const playerHeadLocation = player.getHeadLocation();
  const allDummyIds = [...new Set(Object.values(TABLE_CONFIG).map(c => c.dummyId))];
  for (const dummyId of allDummyIds) {
    const dummies = player.dimension.getEntities({
      location: playerHeadLocation,
      maxDistance: 2,
      type: dummyId
    });
    dummies.forEach(entity => {
      if (entity && entity.isValid) {
        entity.remove();
      }
    });
  }

  //Reset display entity interaction
  /*if (getEntity && getEntity.isValid) {
    const entityConfig = getConfigByEntity(getEntity.typeId);
    if (entityConfig) {
        getEntity.setProperty(`${entityConfig.displayId}.interact`, false);
    }
  }*/

  //stop loop after accept structure
  const loop = player.getDynamicProperty("ots_hotem:loop");
  if (loop !== undefined) {
    player.setDynamicProperty("ots_hotem:loop", undefined);
    system.clearRun(loop);
  }

  //Reset player
  player.inputPermissions.setPermissionCategory(1, true)
  player.inputPermissions.setPermissionCategory(4, true)
  player.inputPermissions.setPermissionCategory(6, true)
  player.camera.fade({
    fadeTime: {
      fadeInTime: 0,
      holdTime: 0,
      fadeOutTime: 0.5,
    },
    fadeColor: {
      red: 0,
      green: 0,
      blue: 0,
    },
  })
  player.camera.clear()
  player.onScreenDisplay.resetHudElementsVisibility()

  try {
    if (playSound) playMenuSound(player, block, "close_menu", false);
  } catch { }

  player.setDynamicProperty("ots_hotem:on_interact", false);

  //Delay clear camera to avoid FOV bug
  system.runTimeout(() => {
    try {
      player.camera.clear()
    } catch { }
  }, 1);
}

function getSelectedStructure(getEntity) {
  const entityConfig = getConfigByEntity(getEntity.typeId);
  if (!entityConfig) return null;

  const menuOrder = entityConfig.menuOrder;

  // หา menu type จาก current menu หรือจาก str properties
  const currentMenu = getEntity.getProperty(`${entityConfig.displayId}.menu`);
  let menuType = null;

  if (currentMenu && currentMenu.startsWith("in_") && currentMenu !== "in_confirm" && currentMenu !== "in_cancel") {
    // กำลังอยู่ใน sub-menu เช่น "in_single"
    menuType = currentMenu.replace("in_", "");
  } else {
    // อยู่ใน state อื่น (build, cancel, done, remove)
    // หา menu type จาก str properties — ดูว่า str ตัวไหนมีค่า > 0
    for (const mt of menuOrder) {
      const value = getEntity.getProperty(entityConfig.strProps[mt]);
      if (value > 0) {
        menuType = mt;
        break;
      }
    }
  }

  if (!menuType) {
    getEntity.setProperty(`${entityConfig.displayId}.interact`, false);
    return null;
  }

  const slotNumber = getEntity.getProperty(entityConfig.strProps[menuType]);
  if (!slotNumber || slotNumber < 0) {
    getEntity.setProperty(`${entityConfig.displayId}.interact`, false);
    return null;
  }

  const result = getStructureFromSlot(menuType, slotNumber);
  if (!result) {
    getEntity.setProperty(`${entityConfig.displayId}.interact`, false);
    return null;
  }
  return result;
}

function restoreTable(block, config, forcedDirection, playerPlace = false) {
  const directionMap = {
    north: { check: ["east", "west"], right: "east", left: "west" },
    south: { check: ["east", "west"], right: "west", left: "east" },
    east: { check: ["north", "south"], right: "south", left: "north" },
    west: { check: ["north", "south"], right: "north", left: "south" },
  };

  const blockDirection = forcedDirection ?? block.permutation.getState("minecraft:cardinal_direction");
  const dir = directionMap[blockDirection];
  const [checkA, checkB] = dir.check;

  block.setType("minecraft:air");

  if (config.blockId === "ots_hotem:builder_table") {
    system.runTimeout(() => {
      const resolve = (connect) => BlockPermutation.resolve("ots_hotem:builder_table", {
        "minecraft:cardinal_direction": blockDirection,
        "ots_hotem:builder_table.connect": connect
      });

      block.setPermutation(resolve("center"));
      block[dir.right](1).setPermutation(resolve("right"));
      block[dir.left](1).setPermutation(resolve("left"));

      block.dimension.playSound("dig.wood", block.location, { volume: 1, pitch: 1 });
    }, 1);
  } else if (config.blockId === "ots_hotem:plot_table") {
    system.runTimeout(() => {
      const resolve = () => BlockPermutation.resolve("ots_hotem:plot_table", {
        "minecraft:cardinal_direction": blockDirection
      });

      block.setPermutation(resolve());
      block.dimension.playSound("dig.wood", block.location, { volume: 1, pitch: 1 });

      // player placed plot table, add tag to display entity for let player can dig block
      if (playerPlace) {
        system.runTimeout(() => {
          const getEntity = block.dimension.getEntitiesAtBlockLocation(block.location).find(e => e.typeId === "ots_hotem:plot_table_display");
          if (getEntity && !getEntity.hasTag("ots_hotem:player_placed")) getEntity.addTag("ots_hotem:player_placed");
        }, 1); // delay for wait until display entity spawn
      }
    }, 1);
  }
}

function playMenuSound(player, block, key, ui = true) {
  const cfg = MENU_SOUND_CONFIG[key];
  if (!cfg) return;

  const blockPosition = {
    x: block.location.x + 0.5,
    y: ui ? block.location.y + 0.5 + cameraY : block.location.y + 0.5,
    z: block.location.z + 0.5
  };

  system.runTimeout(() => {
    player.dimension.playSound(cfg.sound,
      blockPosition, {
      volume: cfg.volume,
      pitch: cfg.pitch
    }
    );
    //if (player.hasTag('overtalesDev'))  player.sendMessage(`§uPlayed sound: ${cfg.sound} at ${JSON.stringify(blockPosition)}§r`);
  }, 1); // delay for wait until player teleport
}

function fireworkTeleport(entity) {
  const spawnX = entity.location.x;
  const spawnY = entity.location.y;
  const spawnZ = entity.location.z;

  if (entity.getDynamicProperty("ots_hotem:firework_x") === undefined || entity.getDynamicProperty("ots_hotem:firework_y") === undefined || entity.getDynamicProperty("ots_hotem:firework_z") === undefined) {
    entity.setDynamicProperty("ots_hotem:firework_x", spawnX);
    entity.setDynamicProperty("ots_hotem:firework_y", spawnY);
    entity.setDynamicProperty("ots_hotem:firework_z", spawnZ);
  }
  if (entity.getDynamicProperty("ots_hotem:firework_size") === undefined) {
    entity.setDynamicProperty("ots_hotem:firework_size", 30);
  }

  const ox = entity.getDynamicProperty("ots_hotem:firework_x");
  const oy = entity.getDynamicProperty("ots_hotem:firework_y");
  const oz = entity.getDynamicProperty("ots_hotem:firework_z");

  const minRange = (entity.getDynamicProperty("ots_hotem:firework_size") - 5) / 2
  const maxRange = entity.getDynamicProperty("ots_hotem:firework_size") / 2

  //if (player.hasTag('overtalesDev'))  player.sendMessage(`Firework spawned at: ${spawnX.toFixed(0)}, ${spawnY.toFixed(0)}, ${spawnZ.toFixed(0)} | Teleport range: ${(minRange - 5) * 2} - ${maxRange * 2}`);

  function loop() {
    try {
      if (entity && entity.isValid) {
        const r = minRange + Math.random() * (maxRange - minRange);
        const side = Math.floor(Math.random() * 4); // 0=north 1=south 2=east 3=west
        const along = (Math.random() * 2 - 1) * r; // -r ถึง +r

        let rxOffset, rzOffset;
        if (side === 0) { rxOffset = along; rzOffset = r; }  // north
        else if (side === 1) { rxOffset = along; rzOffset = -r; }  // south
        else if (side === 2) { rxOffset = r; rzOffset = along; } // east
        else { rxOffset = -r; rzOffset = along; } // west

        const rx = ox + rxOffset;
        const ry = oy + Math.random() * maxRange;
        const rz = oz + rzOffset;

        entity.teleport({ x: rx, y: ry, z: rz });
        //if (player.hasTag('overtalesDev'))  player.sendMessage(`Firework teleported to: ${rx.toFixed(2)}, ${ry.toFixed(2)}, ${rz.toFixed(2)}`);
      } else {
        system.clearRun(run);
      }
    } catch {
      system.clearRun(run);
    }
  }

  let run = system.runInterval(loop, 10);
}

const warningMessageProtect_tick = new Map(); // fix spam sound and message

function warningMessageProtect(player, block) {
  try {
    const curentTick = system.currentTick;

    if (curentTick - (warningMessageProtect_tick.get(player.id) ?? -999) >= 5) {
      warningMessageProtect_tick.set(player.id, curentTick);

      player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'ots_hotem:act.protected.warning', with: ['\n'] }] })
      player.spawnParticle('ots_hotem:protect_warning', { x: block.location.x + 0.5, y: block.location.y + 1, z: block.location.z + 0.5 });
      player.playSound('block.false_permissions', {
        location: { x: block.location.x + 0.5, y: block.location.y + 0.5, z: block.location.z + 0.5 },
        volume: 0.2,
        pitch: 0.75 + Math.random() * 0.5
      });
    }
  } catch { }
}

function emeraldParticle(player, block, getEntity) {
  const target = block.center();

  function randomInSphere(radius) {
    const r = radius * Math.pow(Math.random(), 1 / 3);
    const theta = Math.random() * Math.PI * 2;
    const cosPhi = 2 * Math.random() - 1;
    const sinPhi = Math.sqrt(1 - cosPhi * cosPhi);
    return { x: r * sinPhi * Math.cos(theta), y: r * cosPhi, z: r * sinPhi * Math.sin(theta) };
  }

  const origin = player.location; // กลุ่มกระจายรอบหัวผู้เล่น

  for (let i = 0; i < 10; i++) {
    const off = randomInSphere(1.25);
    const spawnPos = { x: origin.x + off.x, y: origin.y + 1 + off.y, z: origin.z + off.z };
    const dx = target.x - spawnPos.x, dy = target.y - spawnPos.y + 0.325, dz = target.z - spawnPos.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz); // ระยะจากตำแหน่งเกิด → เป้าหมาย
    if (dist < 0.05) continue;
    const dir = { x: dx, y: dy, z: dz }; // ชี้ไปเป้าหมาย (setSpeedAndDirection normalize ให้)
    const speed = 7 * dist; // speed ∝ ระยะ → วิ่งถึงพอดี + รวมพร้อมกัน

    const molang = new MolangVariableMap();
    molang.setSpeedAndDirection("direction", speed, dir);

    system.runTimeout(() => {
      try { player.spawnParticle("ots_hotem:emerald_run", spawnPos, molang); } catch { }
    }, 10);

  }

  system.runTimeout(() => {
    try {
      player.spawnParticle("ots_hotem:villager_happy", target);
      player.dimension.playSound("random.levelup", target, { volume: 0.5, pitch: 1.25 + Math.random() * 0.25 });
    } catch { }
  }, 20 + 10);
}

system.afterEvents.scriptEventReceive.subscribe(event => {
  const { id, message, sourceEntity } = event;
  if (!sourceEntity || !sourceEntity.isValid) return;

  const scriptEvent = {
    construction_accept: "ots_hotem:builder_table.accept",
    construction_back: "ots_hotem:builder_table.back",
    plot_accept: "ots_hotem:plot_table.accept",
    plot_back: "ots_hotem:plot_table.back",
  }

  switch (true) {
    case id === scriptEvent.construction_accept && message === scriptEvent.construction_accept:
      handleAccept(sourceEntity);
      break;
    case id === scriptEvent.construction_back && message === scriptEvent.construction_back:
      handleBack(sourceEntity);
      break;
    case id === scriptEvent.plot_accept && message === scriptEvent.plot_accept:
      handleAccept(sourceEntity);
      break;
    case id === scriptEvent.plot_back && message === scriptEvent.plot_back:
      handleBack(sourceEntity);
      break;
    default:
      break;
  }
});

world.afterEvents.entityLoad.subscribe(event => {
  const { entity } = event;
  const entityConfig = getConfigByEntity(entity.typeId);
  if (entity && entityConfig) {
    entity.setProperty(`${entityConfig.displayId}.interact`, false);
  }
  if (entity && entity.typeId === "ots_hotem:firework") {
    fireworkTeleport(entity);
  }
})

world.afterEvents.entitySpawn.subscribe((event) => {
  const entity = event.entity;
  const cause = event.cause;

  if (entity && !entity.isValid) return;

  if (entity && entity.typeId === "ots_hotem:firework" && cause === EntityInitializationCause.Event) {
    fireworkTeleport(entity);
  }

  if (entity && entity.getComponent("minecraft:type_family")?.hasTypeFamily('monster') && cause === EntityInitializationCause.Spawned) {
    const getBlock = entity.dimension.getBlock(entity.location);
    if (getBlock) {
      if (findProtectedVolumeAt(getBlock.location, getBlock.dimension.id)) {
        //if (player.hasTag('overtalesDev'))  player.sendMessage(`§cA zombie spawned near protected area and was removed.§r`);
        entity.remove();
      }
    }
  }
});

world.afterEvents.playerButtonInput.subscribe(event => {
  const { player, button, newButtonState } = event;
  if (player && button === "Sneak" && newButtonState === "Pressed") {
    const getProperty = player.getDynamicProperty("ots_hotem:on_interact");
    if (getProperty) {
      playerExitInteraction(player);
    }
  }
})

world.afterEvents.entityDie.subscribe(event => {
  const { damageSource, deadEntity } = event;
  if (deadEntity.typeId === "minecraft:player") {
    const player = deadEntity;
    const getProperty = player.getDynamicProperty("ots_hotem:on_interact");

    if (getProperty) {
      if (player.hasTag('overtalesDev')) player.sendMessage(`§c${player.name} died, exiting interaction.§r`);
      player.setDynamicProperty("ots_hotem:on_interact", false);
    }
  }
})

world.afterEvents.playerSpawn.subscribe(event => {
  const { player, initialSpawn } = event;
  if (!initialSpawn) return;
  playerExitInteraction(player);
});

world.beforeEvents.playerBreakBlock.subscribe(event => {
  const { block, player } = event;
  const isSurvival = player.matches({ gameMode: GameMode.Survival })
  const blockConfig = getConfigByBlock(block.typeId);

  if (blockConfig) {
    if (blockConfig.blockId === "ots_hotem:plot_table") {
      const getEntity = block.dimension.getEntitiesAtBlockLocation(block.location).find(e => e.typeId === "ots_hotem:plot_table_display");

      if (getEntity) {
        const hasTag = getEntity.hasTag("ots_hotem:player_placed");
        if (!hasTag) {
          event.cancel = true;
          return;
        }
      }
    }

    const blockState = block.permutation.getState(blockConfig.stateKey);
    if (blockState && (blockState === "selected" || blockState === "completed")) {
      event.cancel = true;
      return;
    }
  }

  if (!isSurvival) return;
  if (findProtectedVolumeAt(block.location, block.dimension.id)) {
    event.cancel = true;
    system.run(() => warningMessageProtect(player, block));
  }
});

world.beforeEvents.playerInteractWithBlock.subscribe(event => {
  const { block, player, itemStack } = event;
  const isSurvival = player.matches({ gameMode: GameMode.Survival })
  const blockConfig = getConfigByBlock(block.typeId);

  if (!isSurvival) return;
  if (findProtectedVolumeAt(block.location, block.dimension.id)) {

    if (itemStack && itemStack.typeId === "ots_hotem:hammer") return; // allow interact with hammer for breaking preview blocks
    if (itemStack && !player.isSneaking && blockConfig) return; // allow interact with table blocks for menu interaction

    if (block && INTERACTABLE_BLOCKS.includes(block.typeId)) {
      event.cancel = true;
      system.run(() => warningMessageProtect(player, block));
    } else if (itemStack && INTERACTABLE_ITEMS.includes(itemStack.typeId)) {
      event.cancel = true;
      system.run(() => warningMessageProtect(player, block));
    } else if (itemStack) {
      event.cancel = true;
      system.run(() => warningMessageProtect(player, block));
    }
  }
});

const CONSTRUCTION_BLOCKS = [
  "ots_hotem:preview_block", "ots_hotem:preview_dirt", "ots_hotem:preview_glass_pane", "ots_hotem:preview_glass",
  "ots_hotem:preview_hard_block", "ots_hotem:preview_lantern", "ots_hotem:preview_leaves", "ots_hotem:preview_slab",
  "ots_hotem:preview_stair", "ots_hotem:preview_wall", "ots_hotem:construction_block", "ots_hotem:construction_fence",
  "ots_hotem:construction_ladder", "ots_hotem:construction_plank"
]

function hammerDestroyArea(player, hitBlock) {
  const offset = 6
  const fromLocation = {
    x: hitBlock.location.x + offset,
    y: hitBlock.location.y + offset,
    z: hitBlock.location.z + offset
  };

  const toLocation = {
    x: hitBlock.location.x - offset,
    y: hitBlock.location.y - offset,
    z: hitBlock.location.z - offset
  };

  const blockVolume = new BlockVolume(
    { x: fromLocation.x, y: fromLocation.y, z: fromLocation.z },
    { x: toLocation.x, y: toLocation.y, z: toLocation.z }
  )

  const getBlocks = player.dimension.getBlocks(blockVolume, { includeTypes: [...CONSTRUCTION_BLOCKS] }, true);

  for (const blocks of getBlocks.getBlockLocationIterator()) {
    const block = player.dimension.getBlock(blocks);
    if (block && block.isValid && CONSTRUCTION_BLOCKS.includes(block.typeId)) {
      block.dimension.runCommand(`setblock ${block.location.x} ${block.location.y} ${block.location.z} minecraft:air destroy`);
    }
  }
}

world.afterEvents.entityHitBlock.subscribe(event => {
  const player = event.damagingEntity;
  const hitBlock = event.hitBlock;

  if (!player || player.typeId !== "minecraft:player" || !hitBlock) return;
  if (!CONSTRUCTION_BLOCKS.includes(hitBlock.typeId)) return;

  const held = player.getComponent("minecraft:inventory")?.container.getItem(player.selectedSlotIndex);
  if (held?.typeId !== "ots_hotem:hammer") return;

  hammerDestroyArea(player, hitBlock);
});

world.afterEvents.itemUse.subscribe(event => {
  const player = event.source;
  const held = event.itemStack;

  if (held?.typeId !== "ots_hotem:hammer") return;
  const findBlock = player.getBlockFromViewDirection({ maxDistance: 8, includeTypes: [...CONSTRUCTION_BLOCKS] });

  if (!findBlock) return;

  hammerDestroyArea(player, findBlock.block);
});

world.beforeEvents.explosion.subscribe(event => {
  const blocks = event.getImpactedBlocks();

  const filteredBlocks = blocks.filter(block => {
    return !findProtectedVolumeAt(block.location, block.dimension.id);
  });

  if (filteredBlocks.length !== blocks.length) {
    event.setImpactedBlocks(filteredBlocks);
  }
});

// —————————— Tick Loop Functions ——————————
function findChickenVillager() {
  const molang = new MolangVariableMap();

  for (const player of world.getPlayers()) {
    const playerLoc = player.location;
    const playerHeadLoc = player.getHeadLocation();

    const getEntity = player.dimension.getEntities({
      location: playerLoc,
      maxDistance: 64,
      type: "ots_hotem:chicken",
      propertyOptions: [{ propertyId: "ots_hotem:chicken.type", value: "trader" }],
      excludeTags: ["ots_hotem:found_chick"]
    });

    for (const entity of getEntity) {
      if (!entity.hasTag("ots_hotem:seen_chick")) {
        entity.addTag("ots_hotem:seen_chick");
        entity.nameTag = "Chief Chick";
        world.sendMessage({ rawtext: [{ translate: "ots_hotem:text.found_chick", with: ['\n', player.name] }] });
        player.dimension.playSound('random.orb', playerLoc, { volume: 0.5, pitch: 1.5 + Math.random() * 0.2 });

        entity.triggerEvent("ots_hotem:chicken_trader.update"); //update entity for trade table
      }

      const dx = entity.location.x - playerHeadLoc.x;
      const dy = entity.location.y - playerHeadLoc.y;
      const dz = entity.location.z - playerHeadLoc.z;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

      if (len <= 16) { // If the player is within 16 blocks of the chicken, mark it as found
        entity.addTag("ots_hotem:found_chick");
        continue;
      }

      molang.setSpeedAndDirection("chick", 6, { x: dx / len, y: dy / len, z: dz / len });
      player.spawnParticle('ots_hotem:chick_trail', { x: playerHeadLoc.x, y: playerHeadLoc.y - 0.75, z: playerHeadLoc.z }, molang);
    }
  }
}

const tick10 = [
  findChickenVillager
]

tick10.forEach(func => {
  system.runInterval(func, 10);
});
// —————————— End of Tick Loop Functions ——————————

export { CUSTOMBLOCK_COMPONENT };
