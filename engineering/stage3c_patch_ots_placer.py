#!/usr/bin/env python3
"""Exact-match, fail-closed Stage 3C migration for the pinned House Builder source."""
from pathlib import Path
import sys

if len(sys.argv) != 2:
    raise SystemExit("Usage: stage3c_patch_ots_placer.py <ots_placer.js>")

path = Path(sys.argv[1])
source = path.read_text(encoding="utf-8")
original = source
BT = chr(96)

import_line = "import { setMegaHouse, getMegaHouse, clearMegaHouse, getMegaHouseLocations } from './ots_mega_house_tag.js';"
new_import = import_line + "\nimport { resolveGridMovement, resolveMenuMovement } from './virtual_menu_navigation.js';"
new_import += "\nimport { resolveVirtualSelectionGeometry } from './virtual_selection_geometry.js';"
new_import += "\nimport { validatePlacementArea } from './virtual_placement_validator.js';"
config_export = "export const TABLE_CONFIG = {"
if config_export not in source:
    replace_anchor = "const TABLE_CONFIG = {"
    if replace_anchor not in source:
        raise RuntimeError("Original TABLE_CONFIG declaration not found.")
    source = source.replace(replace_anchor, config_export, 1)
if new_import not in source:
    if import_line not in source:
        raise RuntimeError("Expected House Builder import anchor not found.")
    source = source.replace(import_line, new_import, 1)

def replace_once(before, after, label, count=1):
    global source
    if before not in source:
        if after in source:
            return
        raise RuntimeError("Stage 3C source anchor missing: " + label)
    source = source.replace(before, after, count)

def replace_region(start_anchor, end_anchor, replacement, label, scope_anchor):
    global source
    scope_start = source.index(scope_anchor)
    scope_end = source.find("\nfunction ", scope_start + len(scope_anchor))
    if scope_end < 0:
        scope_end = len(source)
    scoped = source[scope_start:scope_end]
    if scoped.count(start_anchor) != 1 or scoped.count(end_anchor) != 1:
        raise RuntimeError("Stage 3C source region anchors missing or ambiguous: " + label)
    start = scoped.index(start_anchor)
    end = scoped.index(end_anchor, start + len(start_anchor))
    if end < start:
        raise RuntimeError("Invalid Stage 3C source region: " + label)
    scoped = scoped[:start] + replacement + scoped[end:]
    source = source[:scope_start] + scoped + source[scope_end:]

category_before = """        const menuCols = config.menuCols || menuOrder.length;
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
"""
category_after = """        const menuCols = config.menuCols || menuOrder.length;
        const newIndex = resolveMenuMovement({
          index: currentMenuIndex,
          itemCount: menuOrder.length,
          columns: menuCols,
          x: MOVEX,
          y: MOVEY,
        });
"""
replace_once(category_before, category_after, "category movement")
replace_region(
    "  const centerX = block.location.x;",
    "  // ===== world bounds =====",
    """  const megaLotHalf = (STRUCTS[EXPAND_FLOOR_PARTS[0]]?.meta.size[0] ?? 51) - 1;
  const geometry = resolveVirtualSelectionGeometry({
    anchor: block.location,
    structureData,
    config,
    rotation: directionData.rotation,
    blockDirection: directionData.blockDirection,
    rotatePoint,
    megaLotHalf,
  });
  const fullFromLocation = geometry.fullFromLocation;
  const fullToLocation = geometry.fullToLocation;

""",
    "marker-aware placement geometry",
    "function handleSelect(",
)
replace_region(
    "  // ===== center house =====",
    "  const blockVolume = new BlockVolume(",
    """  const centerHouse = geometry.centerHouse;
  const goldOrigin = geometry.goldOrigin;
  const fromLocation = geometry.fromLocation;
  const toLocation = geometry.toLocation;

""",
    "placement buffer and mega-lot geometry",
    "function handleSelect(",
)
replace_region(
    "  const blockVolume = new BlockVolume(",
    "  // ===== Particle effect =====",
    """  const ownPositions = [
    { x: block.location.x, y: block.location.y, z: block.location.z },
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
      { x: block.location.x + ownDir.right.x, y: block.location.y, z: block.location.z + ownDir.right.z },
      { x: block.location.x + ownDir.left.x, y: block.location.y, z: block.location.z + ownDir.left.z },
    );
  }

  const validation = validatePlacementArea({
    dimension: player.dimension,
    geometry: { fromLocation, toLocation },
    structureData,
    displayEntity: getEntity,
    BlockVolumeType: BlockVolume,
    tableBlockIds: ALL_TABLE_BLOCK_IDS,
    highValueBlockTypes: hightValueBlockTypes,
    ignoreHighValueBlocks: world.getDynamicProperty("ots_hotem:setting_ignore_block") ?? false,
    ownPositions,
  });
  const canBuild = validation.ok;
  const failTranslation = {
    high_value_block: "ots_hotem:text.build_fail.hight_value",
    table_in_build_area: "ots_hotem:text.build_fail.table",
    blocked_location: "ots_hotem:text.build_fail.location",
    too_much_water: "ots_hotem:text.build_fail.water",
    too_many_custom_entities: "ots_hotem:text.build_fail.entity",
  }[validation.reason];
  if (!canBuild) {
    player.sendMessage({ rawtext: [{ translate: failTranslation, with: ["\\n"] }] });
    getEntity.setProperty(config.displayId + ".interact", false);
  }

""",
    "original placement validation",
    "function handleSelect(",
)

confirm_before = """        if (MOVEX === -1 && MOVEY === 0) {
          const prevIndex = (currentConfirmIndex - 1 + confirmOrder.length) % confirmOrder.length;
          getEntity.setProperty(BT${config.displayId}.menuBT, confirmOrder[prevIndex]);
          debug_confirm_message(prevIndex);
          playMenuSound(player, block, "move_button");
        } else if (MOVEX === 1 && MOVEY === 0) {
          const nextIndex = (currentConfirmIndex + 1) % confirmOrder.length;
          getEntity.setProperty(BT${config.displayId}.menuBT, confirmOrder[nextIndex]);
          debug_confirm_message(nextIndex);
          playMenuSound(player, block, "move_button");
        }
""".replace("BT", BT)
confirm_after = """        const nextConfirmIndex = resolveMenuMovement({
          index: currentConfirmIndex,
          itemCount: confirmOrder.length,
          x: MOVEX,
          y: 0,
        });
        if (nextConfirmIndex !== currentConfirmIndex) {
          getEntity.setProperty(BT${config.displayId}.menuBT, confirmOrder[nextConfirmIndex]);
          debug_confirm_message(nextConfirmIndex);
          playMenuSound(player, block, "move_button");
        }
""".replace("BT", BT)
replace_once(confirm_before, confirm_after, "confirm/cancel movement")

grid_before = """        // Grid settings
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
"""
grid_after = """        const gridCols = 4;
        const newValue = resolveGridMovement({
          index: currentValue - 1,
          itemCount: maxValue,
          columns: gridCols,
          x: MOVEX,
          y: MOVEY,
        }) + 1;

        // Update the legacy one-based entity property from the tested zero-based index.
        if (newValue !== currentValue) {
"""
replace_once(grid_before, grid_after, "structure grid movement")

menu_before = """        if (MOVEX === -1 && MOVEY === 0) {
          //Up
          const prevIndex = (currentMenuIndex - 1 + menuOrder.length) % menuOrder.length;
          const prevMenu = menuOrder[prevIndex];
          getEntity.setProperty(BT${config.displayId}.menuBT, prevMenu);
          debug_message(prevIndex);
          playMenuSound(player, block, "move_button");
        } else if (MOVEX === 1 && MOVEY === 0) {
          //Down
          const nextIndex = (currentMenuIndex + 1) % menuOrder.length;
          const nextMenu = menuOrder[nextIndex];
          getEntity.setProperty(BT${config.displayId}.menuBT, nextMenu);
          debug_message(nextIndex);
          playMenuSound(player, block, "move_button");
        }
""".replace("BT", BT)
menu_after = """        const nextIndex = resolveMenuMovement({
          index: currentMenuIndex,
          itemCount: menuOrder.length,
          x: MOVEX,
          y: 0,
        });
        if (nextIndex !== currentMenuIndex) {
          const nextMenu = menuOrder[nextIndex];
          getEntity.setProperty(BT${config.displayId}.menuBT, nextMenu);
          debug_message(nextIndex);
          playMenuSound(player, block, "move_button");
        }
""".replace("BT", BT)
replace_once(menu_before, menu_after, "selected/completed menu movement", count=2)

if source == original:
    raise RuntimeError("No Stage 3C changes were applied.")
if "validatePlacementArea" not in source:
    raise RuntimeError("Original placement validation was not migrated to shared validator.")
if "resolveVirtualSelectionGeometry" not in source:
    raise RuntimeError("Table-free selection geometry helper missing after patch.")
if "export const TABLE_CONFIG" not in source:
    raise RuntimeError("Original TABLE_CONFIG export missing after patch.")
if "resolveGridMovement, resolveMenuMovement" not in source:
    raise RuntimeError("Navigation import missing after patch.")
if "hasValidMovement = false" in source:
    raise RuntimeError("Legacy grid navigation block remains after patch.")


# Stage 3D: connect virtual menu actions to the original preview/build/done
# handlers. The anchor is always a real Dimension.getBlock result.
session_import = "import { getBuildSession, updateBuildSession, closeBuildSession } from './virtual_session_store.js';"
if session_import not in source:
    source = source.replace(new_import, new_import + "\n" + session_import, 1)

def scoped_replace(function_name, end_function, before, after, label):
    global source
    start = source.index("function " + function_name + "(")
    end = source.index("\nfunction " + end_function + "(", start)
    scope = source[start:end]
    if before not in scope:
        if after in scope:
            return
        raise RuntimeError("Stage 3D source anchor missing: " + label)
    scope = scope.replace(before, after)
    source = source[:start] + scope + source[end:]

scoped_replace(
    "handleSelect", "handleDone",
    "function handleSelect(player, block, getEntity, selectedStructure) {\n  const config = getConfigByBlock(block.typeId);\n  if (!config) return;\n  const directionData = structureDirection(block);",
    "function handleSelect(player, block, getEntity, selectedStructure, virtualContext = undefined) {\n  const config = virtualContext?.config ?? getConfigByBlock(block.typeId);\n  if (!config) return;\n  const directionData = virtualContext\n    ? { rotation: virtualContext.rotation, blockDirection: virtualContext.direction }\n    : structureDirection(block);",
    "virtual select signature",
)
scoped_replace(
    "handleSelect", "handleDone",
    "    block.setPermutation(BlockPermutation.resolve(block.typeId, resolveSelected));",
    "    if (!virtualContext) block.setPermutation(BlockPermutation.resolve(block.typeId, resolveSelected));",
    "skip virtual anchor selected permutation",
)
scoped_replace(
    "handleSelect", "handleDone",
    "    if (config.hasConnect) {\n      const sideDirectionMap = {",
    "    if (config.hasConnect && !virtualContext) {\n      const sideDirectionMap = {",
    "skip virtual connected table permutations",
)


scoped_replace(
    "handleSelect", "handleDone",
    "  if (config.hasConnect) {\n    const directionMap = {",
    "  if (config.hasConnect && !virtualContext) {\n    const directionMap = {",
    "exclude neighboring real blocks from virtual anchor exemption",
)

scoped_replace(
    "handleBuild", "playerInventoryCheck",
    "function handleBuild(player, block, getEntity, selectedStructure) {",
    "function handleBuild(player, block, getEntity, selectedStructure, virtualContext = undefined) {",
    "virtual build signature",
)
scoped_replace(
    "handleBuild", "playerInventoryCheck",
    "  const config = getConfigByBlock(block.typeId);\n  if (!config) return;",
'  const config = virtualContext?.config ?? getConfigByBlock(block.typeId);\n  if (!config) return;\n  const virtualDirectionData = virtualContext\n    ? { rotation: virtualContext.rotation, blockDirection: virtualContext.direction }\n    : undefined;\n  if (virtualContext) updateBuildSession(player, { phase: "building", selectedStructure }, system.currentTick);',
    "virtual build config and phase",
)
scoped_replace(
    "handleBuild", "playerInventoryCheck",
    "  const directionData = structureDirection(block);",
    "  const directionData = virtualDirectionData ?? structureDirection(block);",
    "virtual build direction",
)
scoped_replace(
    "handleBuild", "playerInventoryCheck",
'  function afterBuildFinish() {\n    if (getEntity && getEntity.isValid) getEntity.removeTag("ots_hotem:building");',
    '  function afterBuildFinish() {\n    if (virtualContext) updateBuildSession(player, { phase: "completed" }, system.currentTick);\n    if (getEntity && getEntity.isValid) getEntity.removeTag("ots_hotem:building");',
    "virtual build completion phase",
)
scoped_replace(
    "handleBuild", "playerInventoryCheck",
    "  block.setPermutation(BlockPermutation.resolve(block.typeId, resolveCompleted));",
    "  if (!virtualContext) block.setPermutation(BlockPermutation.resolve(block.typeId, resolveCompleted));",
    "skip virtual anchor completed permutation",
)
scoped_replace(
    "handleBuild", "playerInventoryCheck",
    "  if (config.hasConnect) {\n    const sideDirectionMap = {",
    "  if (config.hasConnect && !virtualContext) {\n    const sideDirectionMap = {",
    "skip virtual connected completed permutations",
)


scoped_replace(
    "handleCancel", "handleSelect",
    "function handleCancel(player, block, getEntity, selectedStructure) {\n  const config = getConfigByBlock(block.typeId);\n  if (!config) return;\n\n  removeProtectedVolumeAtTable(block.location, player.dimension.id);\n\n  const directionData = structureDirection(block);",
    "function handleCancel(player, block, getEntity, selectedStructure, virtualContext = undefined) {\n  const config = virtualContext?.config ?? getConfigByBlock(block.typeId);\n  if (!config) return;\n\n  removeProtectedVolumeAtTable(block.location, player.dimension.id);\n\n  const directionData = virtualContext\n    ? { rotation: virtualContext.rotation, blockDirection: virtualContext.direction }\n    : structureDirection(block);",
    "virtual cancel signature and context",
)
scoped_replace(
    "handleCancel", "handleSelect",
    '  if (config.blockId === "ots_hotem:builder_table") rememberTableMenu(block, config, getEntity);',
    '  if (!virtualContext && config.blockId === "ots_hotem:builder_table") rememberTableMenu(block, config, getEntity);',
    "skip virtual menu persistence to table",
)
scoped_replace(
    "handleCancel", "handleSelect",
    '  const getState = block.permutation.getState(config.stateKey);',
    '  const virtualSession = virtualContext ? getBuildSession(player) : undefined;\n  const getState = virtualContext\n    ? (virtualSession?.phase === "completed" ? "completed" : "selected")\n    : block.permutation.getState(config.stateKey);',
    "virtual cancel build state",
)
scoped_replace(
    "handleCancel", "handleSelect",
    '      const dir = block.permutation.getState("minecraft:cardinal_direction");',
    '      const dir = virtualContext ? virtualContext.direction : block.permutation.getState("minecraft:cardinal_direction");',
    "virtual refund direction",
)
scoped_replace(
    "handleCancel", "handleSelect",
    "restoreTable(block, config, directionData.blockDirection)",
    "if (!virtualContext) restoreTable(block, config, directionData.blockDirection)",
    "skip virtual builder table restoration",
)
scoped_replace(
    "handleCancel", "handleSelect",
    "restoreTable(block, config, savedDirection, true)",
    "if (!virtualContext) restoreTable(block, config, savedDirection, true)",
    "skip virtual plot table restoration",
)
scoped_replace(
    "handleCancel", "handleSelect",
    'block.setType("minecraft:air");',
    'if (!virtualContext) block.setType("minecraft:air");',
    "skip virtual anchor deletion during cancel",
)
scoped_replace(
    "handleCancel", "handleSelect",
    '          targetBlock.setPermutation(BlockPermutation.resolve("ots_hotem:plot_table", {',
    '          if (!virtualContext) targetBlock.setPermutation(BlockPermutation.resolve("ots_hotem:plot_table", {',
    "skip virtual plot table respawn",
)
scoped_replace(
    "handleCancel", "handleSelect",
    '            }));\n          }\n        });',
    '            }));\n          }\n        });',
    "plot table respawn guard close",
)
scoped_replace(
    "handleCancel", "handleSelect",
    '  } else {\n    restoreHouseAndCleanup();\n  }\n}',
    '  if (virtualContext) {\n    if (virtualContext.mascotEntity?.isValid) virtualContext.mascotEntity.remove();\n    closeBuildSession(player, "cancelled");\n  }',
    "close virtual session after cancel restore is scheduled",
)

scoped_replace(
    "handleDone", "structureDelete",
    "function handleDone(player, block, getEntity, selectedStructure) {",
    "function handleDone(player, block, getEntity, selectedStructure, virtualContext = undefined) {",
    "virtual done signature",
)
scoped_replace(
    "handleDone", "structureDelete",
    "    const directionData = structureDirection(block);",
    "    const directionData = virtualContext\n      ? { rotation: virtualContext.rotation, blockDirection: virtualContext.direction }\n      : structureDirection(block);",
    "virtual done direction",
)
scoped_replace(
    "handleDone", "structureDelete",
    '  block.setType("minecraft:air");',
    '  if (!virtualContext) block.setType("minecraft:air");\n  if (virtualContext) {\n    if (virtualContext.mascotEntity?.isValid) virtualContext.mascotEntity.remove();\n    closeBuildSession(player, "completed");\n  }',
    "skip virtual anchor removal",
)

dispatcher = r'''
/** Route virtual UI actions into the original House Builder world handlers. */
export function dispatchHouseForgeVirtualAction({ player, context, entity, config, action, selection }) {
  if (!player?.isValid || !context?.isVirtual || context.playerId !== player.id ||
      !entity?.isValid || entity.id !== context.displayEntityId ||
      entity.typeId !== config?.displayId || context.dimension?.id !== player.dimension?.id) {
    throw new Error("A live, player-owned HouseForge virtual context is required.");
  }
  const session = getBuildSession(player);
  if (!session || session.displayEntityId !== entity.id) {
    throw new Error("The virtual HouseForge session is no longer active.");
  }
  const block = context.dimension.getBlock(context.location);
  if (!block || block.dimension?.id !== context.dimension.id) {
    throw new Error("The virtual anchor is outside the loaded world.");
  }
  const virtualContext = { ...context, config };

  if (action === "confirm_structure" || action === "select_structure") {
    const selectedStructure = selection?.structureId ?? session.selectedStructure;
    if (!selectedStructure || !STRUCTS[selectedStructure]) throw new Error("The selected structure is unavailable.");
    handleSelect(player, block, entity, selectedStructure, virtualContext);
    if (entity.getProperty(config.displayId + ".menu") === "build") {
      updateBuildSession(player, { phase: "selected", selectedStructure }, system.currentTick);
      return Object.freeze({ action: "preview_started", selectedStructure });
    }
    updateBuildSession(player, { phase: "browsing", selectedStructure: undefined }, system.currentTick);
    return Object.freeze({ action: "preview_rejected", selectedStructure });
  }
  if (action === "build_structure") {
    const selectedStructure = session.selectedStructure;
    if (!selectedStructure || !STRUCTS[selectedStructure] || session.phase !== "selected") {
      throw new Error("A validated structure preview is required before building.");
    }
    if (isBuildFull()) return Object.freeze({ action: "build_rejected", reason: "build_limit" });
    const cost = STRUCTS[selectedStructure]?.cost ?? 1;
    if (player.matches({ gameMode: GameMode.Survival })) {
      const check = playerInventoryCheck(player, cost);
      if (!check.success) {
        player.onScreenDisplay.setActionBar({ rawtext: [{ translate: "ots_hotem:act.build_fail.emerald", with: ["\n", String(cost - check.totalEmeralds), String(check.totalEmeralds)] }] });
        playMenuSound(player, block, "refund", true);
        return Object.freeze({ action: "build_rejected", reason: "insufficient_emeralds" });
      }
      entity.addTag("ots_hotem:paid_emerald");
    }
    emeraldParticle(player, block, entity);
    handleBuild(player, block, entity, selectedStructure, virtualContext);
    return Object.freeze({ action: "build_started", selectedStructure });
  }
  if (action === "complete_structure") {
    if (session.phase !== "completed") throw new Error("The structure build has not completed.");
    handleDone(player, block, entity, session.selectedStructure, virtualContext);
    return Object.freeze({ action: "structure_completed" });
  }
  if (action === "cancel_structure" || action === "remove_structure") {
    if (session.phase !== "selected" && session.phase !== "completed") {
      throw new Error("A selected or completed structure is required before cleanup.");
    }
    handleCancel(player, block, entity, session.selectedStructure, virtualContext);
    return Object.freeze({ action: "structure_cancelled" });
  }
  return Object.freeze({ action: "ignored" });
}
'''
if "export function dispatchHouseForgeVirtualAction(" not in source:
    source += "\n" + dispatcher

path.write_text(source, encoding="utf-8")
print("Stage 3C navigation extraction applied to " + str(path))
