import { system, world } from "@minecraft/server";
import { sameBlock } from "./stands.js";

const KEEP_TICKS = 600;
const MAX_CELLS = 5000;
const AROUND = [0, -1, 1];
const cells = new Map();
let nextNumber = 1;

function cellKey(dimId, x, y, z) {
  return dimId + ":" + x + "," + y + "," + z;
}

export function noteScriptCell(player, pos, p, free) {
  const item = p.getItemStack(1)?.typeId;
  if (!item) return;
  const dimId = player.dimension.id;
  const k = cellKey(dimId, pos.x, pos.y, pos.z);
  cells.delete(k);
  cells.set(k, { number: nextNumber++, t: system.currentTick, item, block: p.type.id, pid: player.id, free });
  if (cells.size > MAX_CELLS) cells.delete(cells.keys().next().value);
}

function isPlayerStack(stack) {
  if (stack.nameTag) return true;
  return stack.getLore().some(line => !line.includes("Buildmatica Plus"));
}

world.beforeEvents.playerBreakBlock.subscribe((ev) => {
  const l = ev.block.location;
  cells.delete(cellKey(ev.block.dimension.id, l.x, l.y, l.z));
});

world.afterEvents.entitySpawn.subscribe((ev) => {
  if (!cells.size) return;
  try {
    const e = ev.entity;
    if (e.typeId !== "minecraft:item") return;
    const stack = e.getComponent("minecraft:item")?.itemStack;
    if (!stack || isPlayerStack(stack)) return;
    const now = system.currentTick;
    const dim = e.dimension;
    const lx = Math.floor(e.location.x), ly = Math.floor(e.location.y), lz = Math.floor(e.location.z);
    for (const dx of AROUND) {
      for (const dy of AROUND) {
        for (const dz of AROUND) {
          const x = lx + dx, y = ly + dy, z = lz + dz;
          const k = cellKey(dim.id, x, y, z);
          const c = cells.get(k);
          if (!c) continue;
          if (now - c.t > KEEP_TICKS) {
            cells.delete(k);
            continue;
          }
          if (c.item !== stack.typeId) continue;
          const here = dim.getBlock({ x, y, z });
          if (!here || sameBlock(here.typeId, c.block)) continue;
          if (!c.free) {
            const inv = world.getAllPlayers().find(p => p.id === c.pid)?.getComponent("minecraft:inventory")?.container;
            if (!inv || inv.addItem(stack)) return;
          }
          cells.delete(k);
          e.remove();
          return;
        }
      }
    }
  } catch (err) {}
});
