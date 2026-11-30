import { applySign } from "./signs.js";
import { FLOOR, MAX_TRIES, MODE_KEY, REPLACEABLE, RETRY_TICKS, ROTATIONS, TMP, TURN_DIR, key, tries } from "./config.js";
import { toWorld, visible } from "./geometry.js";
import { sameBlock, tagGet, tagSet } from "./stands.js";
import { FRAGILE } from "./undo.js";
import { setting } from "./modes.js";
import * as mc from "@minecraft/server";
import { GameMode, StructureSaveMode, system, world } from "@minecraft/server";
import { notePlaced, warnAt } from "./progress.js";
import { BLOCK_NAMES } from "./info.js";
import { LEAD } from "./leader.js";
import { jobs } from "./camera.js";
import { SOUNDS, SOUND_OF } from "../sounds.js";
import { bumpUntil, swingHand } from "./swing.js";
import { showToast } from "./ui/hud.js";
import { noteScriptCell } from "./dropclean.js";
import { buildCache, nearBox } from "./standcache.js";
import { canEdit } from "./access.js";

export const PLANT = /^minecraft:(short_grass|tall_grass|fern|large_fern|dead_bush|deadbush|poppy|dandelion|blue_orchid|allium|azure_bluet|oxeye_daisy|cornflower|lily_of_the_valley|wildflowers|pink_petals|leaf_litter|bush|firefly_bush|short_dry_grass|tall_dry_grass|sunflower|lilac|rose_bush|peony|brown_mushroom|red_mushroom|sweet_berry_bush|.*_tulip|.*_sapling)$/;
export const LIQUID = /^minecraft:(flowing_)?(water|lava)$/;

export const DECOR = /(torch|lantern|chain|candle|carpet|flower_pot|_sign|banner|_button|lever|pressure_plate|(^|_)rail|_head|_skull|bell|ladder|vine|_bed|^bed|chest|barrel|crafting_table|furnace|smoker|lectern|anvil|campfire|brewing_stand|cauldron|composter|grindstone|stonecutter|loom|jukebox|end_rod|lightning_rod|frame|_pane|flower|tulip|poppy|dandelion|orchid|allium|bluet|daisy|cornflower|lily|sapling|mushroom|fern|bush|petals|leaf_litter|sea_pickle|amethyst_cluster|bud$|cake|cobweb|decorated_pot|bookshelf|enchanting_table|beacon|conduit|spawner|shelf)/;

export function isLiquid(b) {
  return !!b.p && LIQUID.test(b.p.type.id);
}

export function isDecor(b) {
  return !!b.p && (LIQUID.test(b.p.type.id) || DECOR.test(b.p.type.id.replace("minecraft:", "")));
}

export function contained(dim, a, b) {
  for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) {
    const n = a.data.map.get(key(b.x + dx, b.y + dy, b.z + dz));
    if (!n || isLiquid(n)) continue;
    try {
      const w = dim.getBlock(toWorld(a, n));
      if (!w || w.isAir || w.isLiquid) return false;
    } catch (e) {
      return false;
    }
  }
  return true;
}

export const PROTECT = /^minecraft:(bedrock|barrier|light_block|structure_block|structure_void|jigsaw|command_block|chain_command_block|repeating_command_block|end_portal|end_portal_frame|portal|end_gateway|reinforced_deepslate|allow|deny|border_block|mob_spawner|trial_spawner|vault)$/;

export function canReplace(b) {
  if (PROTECT.test(b.typeId)) return false;
  try {
    if (b.getComponent("minecraft:inventory")) return false;
  } catch (e) {}
  return true;
}

export function refundOld(player, blk) {
  try {
    if (!blk || blk.isAir || blk.isLiquid || blk.typeId.startsWith("bmg:") || REPLACEABLE.has(blk.typeId) || PLANT.test(blk.typeId)) return;
    const item = blk.getItemStack(1);
    if (!item) return;
    const inv = player.getComponent("minecraft:inventory")?.container;
    const left = inv ? inv.addItem(item) : item;
    if (left) player.dimension.spawnItem(left, player.location);
  } catch (e) {}
}

export function airAt(dim, pos, p) {
  try {
    const b = dim.getBlock(pos);
    if (!b) return null;
    if (b.isAir || b.typeId.startsWith("bmg:")) return b;
    if (p && sameBlock(b.typeId, p.type.id)) return null;
    if (REPLACEABLE.has(b.typeId) || PLANT.test(b.typeId) || b.isLiquid) return b;
    return canReplace(b) ? b : null;
  } catch (e) {
    return null;
  }
}

export function supportUp(p) {
  const st = p.getAllStates();
  return st["hanging"] === true || st["hanging"] === 1 || st["facing_direction"] === 0 || (st["lever_direction"] || "").startsWith("down_");
}

const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];

function attachSpots(p) {
  const id = p.type.id.replace("minecraft:", "");
  if (id === "grindstone") {
    const att = p.getAllStates()["attachment"];
    if (att === "standing") return [[0, -1, 0]];
    if (att === "hanging") return [[0, 1, 0]];
    return SIDES;
  }
  if (/(^|_)wall_sign$|wall_banner$|^ladder$/.test(id)) return SIDES;
  if (/_button$/.test(id)) {
    const face = p.getAllStates()["facing_direction"];
    if (face === 0) return [[0, 1, 0]];
    if (face === 1) return [[0, -1, 0]];
    return SIDES;
  }
  return null;
}

export function buildGivesSupport(a, b) {
  const spots = attachSpots(b.p);
  if (spots) {
    return spots.some(([x, y, z]) => {
      const n = a.data.map.get(key(b.x + x, b.y + y, b.z + z));
      return !!n && !!n.p && !isLiquid(n) && !FRAGILE.test(n.p.type.id) && !attachSpots(n.p);
    });
  }
  const n = a.data.map.get(key(b.x, b.y + (supportUp(b.p) ? 1 : -1), b.z));
  return !!n && !isLiquid(n);
}

export function hasSupport(dim, pos, p) {
  const spots = attachSpots(p);
  if (spots) {
    return spots.some(([x, y, z]) => {
      try {
        const s = dim.getBlock({ x: pos.x + x, y: pos.y + y, z: pos.z + z });
        return !!s && !s.isAir && !s.isLiquid;
      } catch (e) {
        return false;
      }
    });
  }
  const id = p.type.id.replace("minecraft:", "");
  if (!FLOOR.test(id)) return true;
  const st = p.getAllStates();
  if (st["torch_facing_direction"] !== undefined && st["torch_facing_direction"] !== "top" && st["torch_facing_direction"] !== "unknown") return true;
  if (st["lever_direction"] !== undefined && !/^(up|down)_/.test(st["lever_direction"])) return true;
  if (st["facing_direction"] !== undefined && /_button$/.test(id) && st["facing_direction"] !== 1 && st["facing_direction"] !== 0) return true;
  if (/_head$|_skull$/.test(id) && st["facing_direction"] !== undefined && st["facing_direction"] !== 1) return true;
  let at = { x: pos.x, y: pos.y - 1, z: pos.z };
  if (st["hanging"] === true || st["hanging"] === 1 || st["facing_direction"] === 0 || (st["lever_direction"] || "").startsWith("down_")) at = { x: pos.x, y: pos.y + 1, z: pos.z };
  try {
    const s = dim.getBlock(at);
    if (!s || s.isAir) return false;
    if (s.isLiquid) return /^(waterlily|lily_pad|sea_pickle)$/.test(id);
    return true;
  } catch (e) {
    return false;
  }
}

export const CHEST_KEY = "bmp:chests";
export const SHULK_KEY = "bmp:shulk";
export const AUTO_LAYER_KEY = "bmp:autolayer";
export const SKIP_DECOR_KEY = "bpl:skipdecor";
export const LAYER_KEEP = /door|_bed$|^minecraft:bed$|hopper|daylight_detector|scaffolding|cactus|bamboo|mangrove_roots|muddy_mangrove_roots/;

export function layerSkip(id) {
  if (LIQUID.test(id) || id === "minecraft:bubble_column") return true;
  return FRAGILE.test(id) && !LAYER_KEEP.test(id);
}
export const nearCache = new Map();

export function isStore(id) {
  return (id.endsWith("chest") && id !== "minecraft:ender_chest") || id === "minecraft:barrel" || id.endsWith("shulker_box");
}

const BASE_STORES = ["minecraft:chest", "minecraft:trapped_chest", "minecraft:barrel", "minecraft:undyed_shulker_box",
  ...["white", "orange", "magenta", "light_blue", "yellow", "lime", "pink", "gray", "light_gray", "cyan", "purple", "blue", "brown", "green", "red", "black"].map(c => "minecraft:" + c + "_shulker_box")];
const COPPER_STORES = ["copper_chest", "exposed_copper_chest", "weathered_copper_chest", "oxidized_copper_chest", "waxed_copper_chest", "waxed_exposed_copper_chest", "waxed_weathered_copper_chest", "waxed_oxidized_copper_chest"].map(n => "minecraft:" + n);
const STORE_REACH = 10;
const STORE_NEAR_BUILD = 48;
const STORE_TTL = 100;
const buildStores = new Map();

function storeCells(dim, min, max) {
  const volume = new mc.BlockVolume(min, max);
  let found;
  try {
    found = dim.getBlocks(volume, { includeTypes: [...BASE_STORES, ...COPPER_STORES] }, true);
  } catch (e) {
    found = dim.getBlocks(volume, { includeTypes: BASE_STORES }, true);
  }
  return [...found.getBlockLocationIterator()];
}

function storesOfBuild(dim, id, box) {
  const now = system.currentTick;
  const sig = [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z].join(",");
  const old = buildStores.get(id);
  if (old && old.sig === sig && now - old.t < STORE_TTL) return old.list;
  let list = [];
  try {
    const range = dim.heightRange;
    list = storeCells(dim,
      { x: box.min.x - STORE_REACH, y: Math.max(range.min, box.min.y - STORE_REACH), z: box.min.z - STORE_REACH },
      { x: box.max.x + STORE_REACH, y: Math.min(range.max - 1, box.max.y + STORE_REACH), z: box.max.z + STORE_REACH });
  } catch (e) {}
  buildStores.set(id, { sig, t: now, list });
  return list;
}

function myBuildsNear(player) {
  const dim = player.dimension.id;
  const job = jobs.get(player.id);
  const out = [];
  for (const [id, c] of buildCache) {
    if (c.dim !== dim || !c.box || !c.stand) continue;
    if (id !== job?.standId && !nearBox(player.location, c.box, STORE_NEAR_BUILD)) continue;
    try {
      if (c.stand.isValid && canEdit(player, c.stand)) out.push([id, c.box]);
    } catch (e) {}
  }
  return out;
}

export function nearContainers(player) {
  if (setting(player, CHEST_KEY, false) !== true) return [];
  const now = system.currentTick;
  const c = nearCache.get(player.id);
  if (c && now - c.t < 60 && c.dim === player.dimension.id) return c.list;
  const dim = player.dimension;
  const seen = new Map();
  const add = l => seen.set(l.x + "," + l.y + "," + l.z, { x: l.x, y: l.y, z: l.z });
  const px = Math.floor(player.location.x), py = Math.floor(player.location.y), pz = Math.floor(player.location.z);
  for (let x = px - 6; x <= px + 6; x++) {
    for (let z = pz - 6; z <= pz + 6; z++) {
      for (let y = py - 3; y <= py + 4; y++) {
        try {
          const b = dim.getBlock({ x, y, z });
          if (b && isStore(b.typeId)) add({ x, y, z });
        } catch (e) {}
      }
    }
  }
  for (const [id, box] of myBuildsNear(player)) for (const l of storesOfBuild(dim, id, box)) add(l);
  const list = [...seen.values()];
  nearCache.set(player.id, { t: now, dim: dim.id, list });
  return list;
}

export function storeOf(dim, loc) {
  try {
    return dim.getBlock(loc)?.getComponent("minecraft:inventory")?.container ?? null;
  } catch (e) {
    return null;
  }
}

export function innerOf(stack) {
  try {
    return stack.getComponent("minecraft:inventory")?.container ?? null;
  } catch (e) {
    return null;
  }
}

export function countIn(con, typeId) {
  let n = 0;
  for (let i = 0; i < con.size; i++) {
    const it = con.getItem(i);
    if (it && it.typeId === typeId) n += it.amount;
  }
  return n;
}

export function takeIn(con, typeId) {
  for (let i = 0; i < con.size; i++) {
    const it = con.getItem(i);
    if (!it || it.typeId !== typeId) continue;
    if (it.amount > 1) {
      it.amount -= 1;
      con.setItem(i, it);
    } else con.setItem(i, undefined);
    return true;
  }
  return false;
}

export function countItem(player, typeId) {
  const inv = player.getComponent("minecraft:inventory")?.container;
  if (!inv) return 0;
  let n = countIn(inv, typeId);
  if (setting(player, SHULK_KEY, false) === true) {
    for (let i = 0; i < inv.size; i++) {
      const it = inv.getItem(i);
      const inner = it && it.typeId !== typeId ? innerOf(it) : null;
      if (inner) n += countIn(inner, typeId);
    }
  }
  for (const loc of nearContainers(player)) {
    const con = storeOf(player.dimension, loc);
    if (con) n += countIn(con, typeId);
  }
  return n;
}

export const outShown = new Map();

export function outOfStock(player, item, gone) {
  try {
    warnAt.set(player.id, system.currentTick);
    if (player.getGameMode() === GameMode.Creative) return;
    const now = system.currentTick;
    const last = outShown.get(player.id);
    if (last && last.id === item.typeId && now - last.t < 100) return;
    if (last && now - last.t < 30) return;
    outShown.set(player.id, { id: item.typeId, t: now });
    const name = BLOCK_NAMES[item.typeId] || item.typeId.replace(/^.*:/, "").split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    const end = gone ? " ran out" : " is out of stock";
    const where = setting(player, CHEST_KEY, false) === true ? "Add to inventory or chest" : setting(player, SHULK_KEY, false) === true ? "Add to inventory/shulker" : "Add more to inventory";
    showToast(player, "stock", (name + end).length <= 22 ? name + end : gone ? "Block ran out" : "Block out of stock", where, item.typeId);
  } catch (e) {}
}


export const HOLD_AS = {
  "minecraft:water": "minecraft:water_bucket",
  "minecraft:flowing_water": "minecraft:water_bucket",
  "minecraft:bubble_column": "minecraft:water_bucket",
  "minecraft:lava": "minecraft:lava_bucket",
  "minecraft:flowing_lava": "minecraft:lava_bucket",
  "minecraft:powder_snow": "minecraft:powder_snow_bucket",
  "minecraft:redstone_wire": "minecraft:redstone",
  "minecraft:tripwire": "minecraft:string",
  "minecraft:trip_wire": "minecraft:string",
  "minecraft:wheat": "minecraft:wheat_seeds",
  "minecraft:carrots": "minecraft:carrot",
  "minecraft:potatoes": "minecraft:potato",
  "minecraft:beetroot": "minecraft:beetroot_seeds",
  "minecraft:pumpkin_stem": "minecraft:pumpkin_seeds",
  "minecraft:melon_stem": "minecraft:melon_seeds",
  "minecraft:cocoa": "minecraft:cocoa_beans",
  "minecraft:sweet_berry_bush": "minecraft:sweet_berries",
  "minecraft:cave_vines": "minecraft:glow_berries",
  "minecraft:cave_vines_body_with_berries": "minecraft:glow_berries",
  "minecraft:cave_vines_head_with_berries": "minecraft:glow_berries",
  "minecraft:nether_wart": "minecraft:nether_wart",
  "minecraft:torchflower_crop": "minecraft:torchflower_seeds",
  "minecraft:pitcher_crop": "minecraft:pitcher_pod",
  "minecraft:fire": "minecraft:flint_and_steel",
  "minecraft:soul_fire": "minecraft:flint_and_steel",
  "minecraft:unlit_redstone_torch": "minecraft:redstone_torch",
  "minecraft:powered_repeater": "minecraft:repeater",
  "minecraft:unpowered_repeater": "minecraft:repeater",
  "minecraft:powered_comparator": "minecraft:comparator",
  "minecraft:unpowered_comparator": "minecraft:comparator",
  "minecraft:lit_redstone_lamp": "minecraft:redstone_lamp",
  "minecraft:lit_furnace": "minecraft:furnace",
  "minecraft:lit_smoker": "minecraft:smoker",
  "minecraft:lit_blast_furnace": "minecraft:blast_furnace",
  "minecraft:lit_redstone_ore": "minecraft:redstone_ore",
  "minecraft:lit_deepslate_redstone_ore": "minecraft:deepslate_redstone_ore",
  "minecraft:daylight_detector_inverted": "minecraft:daylight_detector",
  "minecraft:frosted_ice": "minecraft:ice",
  "minecraft:end_gateway": "minecraft:ender_eye",
  "minecraft:end_portal": "minecraft:ender_eye",
  "minecraft:portal": "minecraft:flint_and_steel"
};

export function holdStack(p) {
  const id = p.type.id;
  if (HOLD_AS[id]) {
    try {
      return new mc.ItemStack(HOLD_AS[id], 1);
    } catch (e) {}
  }
  try {
    const it = p.getItemStack(1);
    if (it) return it;
  } catch (e) {}
  try {
    return new mc.ItemStack(id, 1);
  } catch (e) {}
  return null;
}

export const NEED_SLOT_KEY = "bpl:needslot";
export const fullShown = new Map();

export function fullTip(player) {
  const now = system.currentTick;
  warnAt.set(player.id, now);
  if (now - (fullShown.get(player.id) ?? -100) < 20) return;
  fullShown.set(player.id, now);
  try {
    showToast(player, "full", "Inventory full", "Keep one slot empty");
  } catch (e) {}
}

export const PLUS_LORE = "\u00a7r\u00a76Buildmatica Plus";

export function isOurs(it) {
  try {
    return !!it && it.getLore().includes(PLUS_LORE);
  } catch (e) {
    return false;
  }
}

export const lastPut = new Map();

export function clearOurs(player) {
  try {
    const inv = player.getComponent("minecraft:inventory")?.container;
    if (!inv) return;
    for (let i = 0; i < inv.size; i++) if (isOurs(inv.getItem(i))) inv.setItem(i, undefined);
  } catch (e) {}
}

system.runInterval(() => {
  if (!LEAD) return;
  const now = system.currentTick;
  for (const player of world.getPlayers()) {
    const t = lastPut.get(player.id);
    if (t === undefined) continue;
    const mode = setting(player, MODE_KEY, "none");
    if (now - t < 60 && (mode === "look" || mode === "walk" || jobs.has(player.id))) continue;
    clearOurs(player);
    lastPut.delete(player.id);
  }
}, 20);

export function popSlot(inv, slot) {
  try {
    const it = inv.getItem(slot);
    if (!it || it.maxAmount < 2) return;
    const full = it.maxAmount;
    it.amount = full - 1;
    inv.setItem(slot, it);
    system.run(() => {
      try {
        const now = inv.getItem(slot);
        if (!now || !isOurs(now)) return;
        now.amount = full;
        inv.setItem(slot, now);
      } catch (e) {}
    });
  } catch (e) {}
}

export function handLocked(player) {
  try {
    if (player.isGliding) return true;
    const it = player.getComponent("minecraft:inventory")?.container?.getItem(player.selectedSlotIndex);
    return !!it && it.typeId === "minecraft:firework_rocket";
  } catch (e) {
    return false;
  }
}

export function canHold(player, p) {
  try {
    const item = holdStack(p);
    if (!item) return true;
    const inv = player.getComponent("minecraft:inventory")?.container;
    if (!inv) return true;
    for (let i = 0; i < inv.size; i++) {
      const it = inv.getItem(i);
      if (!it || it.typeId === item.typeId) return true;
      if (isOurs(it)) return true;
    }
    return false;
  } catch (e) {
    return true;
  }
}

export function holdCreative(player, p) {
  if (jobs.get(player.id)?.kind === "instant") return;
  if (system.currentTick <= (bumpUntil.get(player.id) ?? -1) || handLocked(player)) return;
  try {
    lastPut.set(player.id, system.currentTick);
    const item = holdStack(p);
    if (!item) return;
    const inv = player.getComponent("minecraft:inventory")?.container;
    if (!inv) return;
    for (let i = 9; i < inv.size; i++) if (isOurs(inv.getItem(i))) inv.setItem(i, undefined);
    const cur = player.selectedSlotIndex;
    const held = inv.getItem(cur);
    if (held && held.typeId === item.typeId) {
      if (isOurs(held)) popSlot(inv, cur);
      return;
    }
    for (let i = 0; i < 9; i++) {
      const it = inv.getItem(i);
      if (it && it.typeId === item.typeId) {
        player.selectedSlotIndex = i;
        return;
      }
    }
    for (let i = 9; i < inv.size; i++) {
      const it = inv.getItem(i);
      if (it && it.typeId === item.typeId) {
        holdItem(player, item.typeId, true);
        return;
      }
    }
    try {
      item.setLore([PLUS_LORE]);
      item.amount = item.maxAmount;
    } catch (e) {}
    const put = i => {
      inv.setItem(i, item);
      player.selectedSlotIndex = i;
    };
    if (isOurs(held)) return put(cur);
    for (let i = 0; i < 9; i++) if (isOurs(inv.getItem(i))) return put(i);
    for (let i = 0; i < 9; i++) if (!inv.getItem(i)) return put(i);
    for (let j = 9; j < inv.size; j++) {
      if (inv.getItem(j)) continue;
      inv.swapItems(cur, j, inv);
      if (inv.getItem(cur)) return;
      return put(cur);
    }
  } catch (e) {}
}

export function holdItem(player, typeId, creative) {
  if (jobs.get(player.id)?.kind === "instant") return;
  if (system.currentTick <= (bumpUntil.get(player.id) ?? -1) || handLocked(player)) return;
  try {
    if (!creative && player.getGameMode() === GameMode.Creative) return;
    const inv = player.getComponent("minecraft:inventory")?.container;
    if (!inv) return;
    const cur = player.selectedSlotIndex;
    const held = inv.getItem(cur);
    if (held && held.typeId === typeId) return;
    for (let i = 0; i < 9; i++) {
      const it = inv.getItem(i);
      if (it && it.typeId === typeId) {
        player.selectedSlotIndex = i;
        return;
      }
    }
    let from = -1;
    for (let i = 9; i < inv.size; i++) {
      const it = inv.getItem(i);
      if (it && it.typeId === typeId) {
        from = i;
        break;
      }
    }
    if (from < 0) return;
    let to = -1;
    if (!held) to = cur;
    for (let i = 0; i < 9 && to < 0; i++) if (!inv.getItem(i)) to = i;
    if (to < 0) to = cur;
    inv.swapItems(from, to, inv);
    player.selectedSlotIndex = to;
  } catch (e) {}
}

export function takeItem(player, typeId) {
  const inv = player.getComponent("minecraft:inventory")?.container;
  if (!inv) return false;
  if (takeIn(inv, typeId)) return true;
  if (setting(player, SHULK_KEY, false) === true) {
    for (let i = 0; i < inv.size; i++) {
      const it = inv.getItem(i);
      const inner = it && it.typeId !== typeId ? innerOf(it) : null;
      if (inner && takeIn(inner, typeId)) {
        inv.setItem(i, it);
        return true;
      }
    }
  }
  for (const loc of nearContainers(player)) {
    const con = storeOf(player.dimension, loc);
    if (con && takeIn(con, typeId)) return true;
  }
  return false;
}

export function placeGroup(dim, parts, rot, noUpdate) {
  if (parts.length === 1 && rot === 0 && !noUpdate) {
    dim.getBlock(parts[0].world)?.setPermutation(parts[0].p);
    return;
  }
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  const wmin = { x: Infinity, y: Infinity, z: Infinity };
  for (const part of parts) {
    for (const ax of ["x", "y", "z"]) {
      min[ax] = Math.min(min[ax], part.local[ax]);
      max[ax] = Math.max(max[ax], part.local[ax]);
      wmin[ax] = Math.min(wmin[ax], part.world[ax]);
    }
  }
  const sm = world.structureManager;
  try {
    sm.delete(TMP);
  } catch (e) {}
  const s = sm.createEmpty(TMP, { x: max.x - min.x + 1, y: max.y - min.y + 1, z: max.z - min.z + 1 }, StructureSaveMode.Memory);
  for (const part of parts) {
    s.setBlockPermutation({ x: part.local.x - min.x, y: part.local.y - min.y, z: part.local.z - min.z }, part.p);
  }
  const r = TURN_DIR > 0 ? rot : (4 - rot) % 4;
  sm.place(s, dim, wmin, { includeEntities: false, rotation: ROTATIONS[r] });
  sm.delete(s);
}

export function placeSound(dim, pos, p) {
  const type = SOUND_OF[p.type.id.replace("minecraft:", "")] ?? "stone";
  const snd = SOUNDS[type] ?? SOUNDS.stone;
  if (!snd) return;
  try {
    dim.playSound(snd[0], { x: pos.x + 0.5, y: pos.y + 0.5, z: pos.z + 0.5 }, { volume: snd[1], pitch: snd[2] });
  } catch (e) {}
}

export const lastBuild = new Map();
export const tpPending = new Map();
export const UNDO_KEY = "bmp:undo";

export function saveUndoSpot(player, a) {
  tagSet(player, UNDO_KEY, { item: a.build.item, bx: a.bx, by: a.by, bz: a.bz, rot: a.rot, dim: player.dimension.id });
}

export function undoSpot(player) {
  const v = tagGet(player, UNDO_KEY);
  if (v && typeof v === "object") return v;
  try {
    const raw = player.getDynamicProperty(UNDO_KEY);
    return typeof raw === "string" ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function remember(player, dim, parts, paid) {
  let rec = lastBuild.get(player.id);
  if (!rec || rec.dim !== dim.id) {
    rec = { dim: dim.id, cells: new Map() };
    lastBuild.set(player.id, rec);
  }
  for (const part of parts) {
    const w = part.world;
    rec.cells.set(w.x + "," + w.y + "," + w.z, { x: w.x, y: w.y, z: w.z, type: part.p.type.id, paid: !!paid });
  }
}

export const CROPS = /^minecraft:(wheat|carrots|potatoes|beetroot|melon_stem|pumpkin_stem|torchflower_crop|pitcher_crop)$/;
export const TILLABLE = /^minecraft:(dirt|grass_block|dirt_path|grass_path)$/;

export function cropSoil(dim, a, b, pos) {
  const id = b.p.type.id;
  const crop = CROPS.test(id);
  const wart = id === "minecraft:nether_wart";
  if (!crop && !wart) return true;
  let below;
  try {
    below = dim.getBlock({ x: pos.x, y: pos.y - 1, z: pos.z });
  } catch (e) {
    return false;
  }
  if (!below) return false;
  if (wart) return below.typeId === "minecraft:soul_sand";
  if (below.typeId === "minecraft:farmland") return true;
  if (!TILLABLE.test(below.typeId)) return false;
  const want = a.data.map.get(key(b.x, b.y - 1, b.z));
  if (want && want.p.type.id !== "minecraft:farmland") return false;
  try {
    below.setType("minecraft:farmland");
  } catch (e) {
    return false;
  }
  return below.typeId === "minecraft:farmland";
}

export function liquidDepth(p) {
  try {
    const v = p.getState("liquid_depth");
    return typeof v === "number" ? v : 0;
  } catch (e) {
    return 0;
  }
}

export function flowLiquid(b) {
  return !!b.p && isLiquid(b) && liquidDepth(b.p) !== 0;
}

export function flowingOf(p) {
  try {
    const id = p.type.id.replace("minecraft:flowing_", "minecraft:").replace("minecraft:", "minecraft:flowing_");
    return mc.BlockPermutation.resolve(id, { liquid_depth: 0 });
  } catch (e) {
    return p;
  }
}

export const ORIENT = /^(minecraft:)?(facing_direction|direction|cardinal_direction|block_face|vertical_half|upside_down_bit|top_slot_bit|pillar_axis|weirdo_direction|rail_direction|torch_facing_direction|lever_direction|ground_sign_direction|facing|orientation|attachment|hanging|head_piece_bit|upper_block_bit|door_hinge_bit|coral_direction|stripped_bit_axis)$/;
export const rotPerm = new Map();

export function permKey(p, rot) {
  const st = p.getAllStates();
  return p.type.id + JSON.stringify(Object.keys(st).sort().map(k => [k, st[k]])) + "@" + rot;
}

export function orientOf(p) {
  const st = p.getAllStates(), out = {};
  for (const k of Object.keys(st)) if (ORIENT.test(k)) out[k] = st[k];
  return out;
}

export function sameOrient(x, y) {
  const a = orientOf(x), b = orientOf(y);
  for (const k of Object.keys(a)) if (k in b && a[k] !== b[k]) return false;
  return true;
}

export function expectedPerm(player, p, rot) {
  if (!rot) return p;
  const k = permKey(p, rot);
  if (rotPerm.has(k)) return rotPerm.get(k);
  const dim = player.dimension;
  const pos = { x: Math.floor(player.location.x), y: dim.heightRange.max - 2, z: Math.floor(player.location.z) };
  let blk;
  try {
    blk = dim.getBlock(pos);
  } catch (e) {}
  if (!blk || !blk.isAir) return null;
  const sm = world.structureManager;
  try {
    sm.delete("bpl:rotprobe");
  } catch (e) {}
  try {
    const st = sm.createEmpty("bpl:rotprobe", { x: 1, y: 1, z: 1 }, StructureSaveMode.Memory);
    st.setBlockPermutation({ x: 0, y: 0, z: 0 }, p);
    const r = TURN_DIR > 0 ? rot : (4 - rot) % 4;
    sm.place(st, dim, pos, { includeEntities: false, rotation: ROTATIONS[r] });
    const got = dim.getBlock(pos)?.permutation;
    dim.getBlock(pos)?.setType("minecraft:air");
    sm.delete(st);
    if (got) rotPerm.set(k, got);
    return got || null;
  } catch (e) {
    try {
      sm.delete("bpl:rotprobe");
    } catch (err) {}
    return null;
  }
}

export function wrongFacing(player, dim, pos, a, b) {
  try {
    const blk = dim.getBlock(pos);
    if (!blk || blk.typeId !== b.p.type.id) return false;
    if (!Object.keys(orientOf(b.p)).length) return false;
    const want = expectedPerm(player, b.p, a.rot);
    if (!want) return false;
    return !sameOrient(blk.permutation, want);
  } catch (e) {
    return false;
  }
}

export function tryPlace(player, free, a, b, quiet) {
  const dim = player.dimension;
  if (b.second) b = b.owner;
  if (!visible(a, b)) return false;
  const pos = toWorld(a, b);
  const fixFace = !isLiquid(b) && wrongFacing(player, dim, pos, a, b);
  if (!fixFace && !airAt(dim, pos, b.p)) return false;
  if (isLiquid(b)) {
    if (flowLiquid(b)) return false;
    if (!contained(dim, a, b)) return false;
    try {
      const old = dim.getBlock(pos);
      if (!free) refundOld(player, old);
      old?.setPermutation(b.p);
    } catch (e) {
      return false;
    }
    remember(player, dim, [{ world: pos, p: b.p }], false);
    if (free) holdCreative(player, b.p);
    else {
      const bucket = holdStack(b.p);
      if (bucket) holdItem(player, bucket.typeId);
    }
    notePlaced(player, a, b, pos);
    swingHand(player);
    return true;
  }
  if (!hasSupport(dim, pos, b.p) && buildGivesSupport(a, b)) return false;
  if (!cropSoil(dim, a, b, pos)) return false;
  const tk = dim.id + ":" + key(pos.x, pos.y, pos.z);
  const now = system.currentTick;
  let tr = tries.get(tk);
  if (tr && now - tr.t < 40) return false;
  if (free && !quiet && setting(player, NEED_SLOT_KEY, true) === true && !handLocked(player) && !canHold(player, b.p)) {
    fullTip(player);
    return false;
  }
  if (tr && tr.n >= MAX_TRIES) {
    if (now - tr.t < RETRY_TICKS) return false;
    tr = null;
  }
  const parts = [{ world: pos, local: b, p: b.p }];
  if (b.pair) {
    const pp = toWorld(a, b.pair);
    if (!airAt(dim, pp, b.pair.p)) return false;
    parts.push({ world: pp, local: b.pair, p: b.pair.p });
  }
  if (!free) {
    const item = b.p.getItemStack(1);
    if (!item) return false;
    const need = b.pairCost ?? 1;
    if (countItem(player, item.typeId) < need) {
      outOfStock(player, item, false);
      return false;
    }
    for (let i = 0; i < need; i++) takeItem(player, item.typeId);
    holdItem(player, item.typeId);
    if (countItem(player, item.typeId) === 0) outOfStock(player, item, true);
  }
  tries.set(tk, { n: (tr ? tr.n : 0) + 1, t: now });
  if (free) holdCreative(player, b.p);
  if (!free) {
    for (const part of parts) {
      try {
        refundOld(player, dim.getBlock(part.world));
      } catch (e) {}
    }
  }
  noteScriptCell(player, pos, b.p, free);
  placeGroup(dim, parts, a.rot, !!tr && !!attachSpots(b.p));
  applySign(dim, a, b, pos);
  remember(player, dim, parts, !free);
  if (!quiet) placeSound(dim, pos, b.p);
  notePlaced(player, a, b, pos);
  swingHand(player);
  return true;
}
