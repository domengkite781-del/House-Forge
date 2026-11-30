import { EquipmentSlot, ItemStack, system, world } from "@minecraft/server";
import { LEAD } from "./leader.js";
import { buildName, setStandBuild } from "./menu.js";
import { saveStand, standState } from "./stands.js";
import { blocksOf, structureId } from "./structures.js";
import { currentTier } from "./perf.js";

const FRAME = "bpl:frame";
const MARK = "§0bpl:";
const REACH = 128;
const AHEAD = 6;
const GAP = 0;
const PUFF_STEP = 6;
const PUFF_MIN = 24;
const PUFF_MAX = 700;
const PUFF_TICKS = 16;
const PUFF_EDGE = 3;
const MAX_SIZE = 512;
const SOFT_GROUND = /:(short_grass|tall_grass|fern|large_fern|deadbush|dandelion|poppy|blue_orchid|allium|azure_bluet|oxeye_daisy|cornflower|lily_of_the_valley|sunflower|lilac|rose_bush|peony|.*_tulip|.*_sapling|snow_layer)$/;
const frames = new Map();

function itemOfStack(stack) {
  if (!stack || stack.typeId !== "minecraft:stick") return null;
  try {
    const line = stack.getLore().find(l => l.startsWith(MARK));
    return line ? line.slice(MARK.length) : null;
  } catch (e) {
    return null;
  }
}

export function isPlacer(stack) {
  return itemOfStack(stack) !== null;
}

function heldBuild(player) {
  try {
    return itemOfStack(player.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand));
  } catch (e) {
    return null;
  }
}

function dataOf(item) {
  return blocksOf({ id: structureId(item), item });
}

export function giveStick(player, item) {
  const inv = player.getComponent("minecraft:inventory")?.container;
  if (!inv) return;
  for (let i = 0; i < inv.size; i++) {
    if (isPlacer(inv.getItem(i))) inv.setItem(i, undefined);
  }
  const stack = new ItemStack("minecraft:stick", 1);
  stack.nameTag = "§r§6" + buildName(item);
  stack.setLore(["§r§7Look at a spot and right click to place.", MARK + item]);
  dataOf(item);
  let slot = player.selectedSlotIndex;
  if (inv.getItem(slot)) {
    slot = -1;
    for (let i = 0; i < 9 && slot < 0; i++) if (!inv.getItem(i)) slot = i;
  }
  if (slot >= 0) {
    inv.setItem(slot, stack);
    player.selectedSlotIndex = slot;
    return;
  }
  const left = inv.addItem(stack);
  if (left) player.dimension.spawnItem(left, player.location);
}

export function needsBase(block) {
  return !!block && (block.isAir || block.isLiquid || SOFT_GROUND.test(block.typeId));
}

export function placeBase(dim, cell) {
  try {
    const block = dim.getBlock({ x: cell.x, y: cell.y - 1, z: cell.z });
    if (needsBase(block)) block.setType("minecraft:grass_block");
  } catch (e) {}
}

export function frameBox(cell, data) {
  const min = { x: cell.x - data.cx + 1, z: cell.z - data.cz + 1 };
  return {
    center: { x: min.x + data.size.x / 2, y: cell.y, z: min.z + data.size.z / 2 },
    size: { x: data.size.x, y: data.size.y, z: data.size.z }
  };
}

function lookCell(player) {
  try {
    const hit = player.getBlockFromViewDirection({ maxDistance: REACH });
    if (hit && hit.block) {
      const l = hit.block.location;
      return { x: l.x, y: l.y + 1, z: l.z };
    }
  } catch (e) {}
  const v = player.getViewDirection(), l = player.location;
  return { x: Math.floor(l.x + v.x * AHEAD), y: Math.floor(l.y), z: Math.floor(l.z + v.z * AHEAD) };
}

export function placeCell(player, data) {
  const cell = lookCell(player);
  const look = { x: cell.x, z: cell.z };
  cell.y = Math.floor(player.location.y);
  const v = player.getViewDirection();
  const alongX = Math.abs(v.x) >= Math.abs(v.z);
  const edgesOf = () => {
    const box = frameBox(cell, data);
    const x0 = box.center.x - box.size.x / 2, z0 = box.center.z - box.size.z / 2;
    return { x0, x1: x0 + box.size.x - 1, z0, z1: z0 + box.size.z - 1 };
  };
  let e = edgesOf();
  if (alongX) cell.x += v.x >= 0 ? look.x - e.x0 : look.x - e.x1;
  else cell.z += v.z >= 0 ? look.z - e.z0 : look.z - e.z1;
  e = edgesOf();
  const px = Math.floor(player.location.x), pz = Math.floor(player.location.z);
  const inside = px >= e.x0 - GAP && px <= e.x1 + GAP && pz >= e.z0 - GAP && pz <= e.z1 + GAP;
  if (!inside) return cell;
  if (alongX) cell.x += v.x >= 0 ? px + GAP + 1 - e.x0 : px - GAP - 1 - e.x1;
  else cell.z += v.z >= 0 ? pz + GAP + 1 - e.z0 : pz - GAP - 1 - e.z1;
  return cell;
}

export function puffSpots(min, size, low, rnd = Math.random) {
  const radius = Math.hypot(size.x, size.z) / 2 + PUFF_EDGE;
  const cx = min.x + size.x / 2, cz = min.z + size.z / 2;
  const volume = radius * radius * Math.PI * size.y * 0.67;
  let count = Math.min(PUFF_MAX, Math.max(PUFF_MIN, Math.ceil(volume / (PUFF_STEP * PUFF_STEP * PUFF_STEP))));
  if (low) count = Math.ceil(count * 0.35);
  const spots = [];
  for (let i = 0; i < count; i++) {
    const dist = radius * Math.sqrt(rnd());
    const angle = rnd() * Math.PI * 2;
    const top = size.y * Math.sqrt(Math.max(0, 1 - (dist * dist) / (radius * radius)));
    spots.push({ x: cx + Math.cos(angle) * dist, y: min.y + rnd() * top, z: cz + Math.sin(angle) * dist });
  }
  return spots;
}

export function summonPuff(player, dim, min, size) {
  const spots = puffSpots(min, size, currentTier(player) === "low");
  const perTick = Math.max(1, Math.ceil(spots.length / PUFF_TICKS));
  const job = system.runInterval(() => {
    for (let i = 0; i < perTick && spots.length; i++) {
      try {
        dim.spawnParticle("bpl:summon_smoke", spots.pop());
      } catch (e) {}
    }
    if (!spots.length) system.clearRun(job);
  }, 1);
}

function dropFrame(id) {
  const f = frames.get(id);
  frames.delete(id);
  try {
    if (f && f.e && f.e.isValid) f.e.remove();
  } catch (e) {}
}

function showFrame(player, cell, data) {
  const box = frameBox(cell, data);
  const key = [box.center.x, box.center.y, box.center.z, player.dimension.id].join("|");
  const sizeKey = [box.size.x, box.size.y, box.size.z].join("|");
  let f = frames.get(player.id);
  let valid = false;
  try {
    valid = !!f && !!f.e && f.e.isValid;
  } catch (e) {}
  if (!valid) {
    const e = player.dimension.spawnEntity(FRAME, box.center);
    f = { e, key, sizeKey: "" };
    frames.set(player.id, f);
  } else if (f.key !== key) {
    f.e.teleport(box.center, { dimension: player.dimension });
    f.key = key;
  }
  if (f.sizeKey !== sizeKey) {
    f.e.setProperty("bpl:sx", Math.min(MAX_SIZE, box.size.x));
    f.e.setProperty("bpl:sy", Math.min(MAX_SIZE, box.size.y));
    f.e.setProperty("bpl:sz", Math.min(MAX_SIZE, box.size.z));
    f.sizeKey = sizeKey;
  }
}

system.runInterval(() => {
  if (!LEAD) return;
  const online = new Set();
  for (const player of world.getPlayers()) {
    online.add(player.id);
    try {
      const item = heldBuild(player);
      const data = item ? dataOf(item) : null;
      const cell = data ? placeCell(player, data) : null;
      if (cell) showFrame(player, cell, data);
      else dropFrame(player.id);
    } catch (e) {}
  }
  for (const id of [...frames.keys()]) if (!online.has(id)) dropFrame(id);
}, 2);

system.runInterval(() => {
  if (!LEAD) return;
  const live = new Set([...frames.values()].map(f => {
    try {
      return f.e.id;
    } catch (e) {
      return "";
    }
  }));
  for (const id of ["minecraft:overworld", "minecraft:nether", "minecraft:the_end"]) {
    try {
      for (const e of world.getDimension(id).getEntities({ type: FRAME })) {
        if (!live.has(e.id)) e.remove();
      }
    } catch (e) {}
  }
}, 100);

world.afterEvents.itemUse.subscribe(ev => {
  if (!LEAD) return;
  const item = itemOfStack(ev.itemStack);
  if (!item) return;
  const player = ev.source;
  system.run(() => {
    try {
      const data = dataOf(item);
      const cell = data ? placeCell(player, data) : null;
      if (!cell) {
        player.playSound("note.bass", { volume: 0.6, pitch: 0.7 });
        return;
      }
      const inv = player.getComponent("minecraft:inventory")?.container;
      const slot = player.selectedSlotIndex;
      if (!inv || !isPlacer(inv.getItem(slot))) return;
      inv.setItem(slot, undefined);
      dropFrame(player.id);
      placeBase(player.dimension, cell);
      const stand = player.dimension.spawnEntity("minecraft:armor_stand", { x: cell.x + 0.5, y: cell.y, z: cell.z + 0.5 });
      const st = standState(stand);
      st.c = true;
      st.freeStand = true;
      st.ci = item;
      setStandBuild(player, stand, item);
      saveStand(stand, standState(stand));
      player.playSound("random.pop", { volume: 0.7, pitch: 1 });
    } catch (e) {}
  });
});
