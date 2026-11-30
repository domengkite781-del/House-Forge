import { system, world } from "@minecraft/server";
import { LEAD } from "./leader.js";
import { setting } from "./modes.js";
import { MODE_KEY } from "./config.js";
import { activeBuilds } from "./standcache.js";
import { toWorld, visible } from "./geometry.js";

export const FARM_RANGE = 24;
export const FARM_KEEP_OFF = 1.6;
export const FARM_PER_RUN = 32;
export const SOIL_FROM = ["minecraft:dirt"];
const farmCells = new WeakMap();

function farmlandOf(data) {
  let list = farmCells.get(data);
  if (!list) {
    list = data.list.filter(b => !b.second && b.p.type.id === "minecraft:farmland");
    farmCells.set(data, list);
  }
  return list;
}

function nearAnyPlayer(players, w) {
  for (const p of players) {
    const l = p.location;
    if (p.dimension.id !== w.dim) continue;
    if (Math.abs(w.x + 0.5 - l.x) < FARM_KEEP_OFF && Math.abs(w.z + 0.5 - l.z) < FARM_KEEP_OFF && Math.abs(w.y + 1 - l.y) < 1.5) return true;
  }
  return false;
}

system.runInterval(() => {
  if (!LEAD) return;
  const players = world.getPlayers();
  for (const player of players) {
    try {
      const mode = setting(player, MODE_KEY, "none");
      if (mode !== "look" && mode !== "walk") continue;
      const dim = player.dimension;
      const l = player.location;
      let fixed = 0;
      for (const a of activeBuilds(player)) {
        for (const b of farmlandOf(a.data)) {
          if (fixed >= FARM_PER_RUN) break;
          if (!visible(a, b)) continue;
          const w = toWorld(a, b);
          if (Math.abs(w.x - l.x) > FARM_RANGE || Math.abs(w.y - l.y) > FARM_RANGE || Math.abs(w.z - l.z) > FARM_RANGE) continue;
          let blk;
          try {
            blk = dim.getBlock(w);
          } catch (e) {}
          if (!blk || !SOIL_FROM.includes(blk.typeId)) continue;
          if (nearAnyPlayer(players, { x: w.x, y: w.y, z: w.z, dim: dim.id })) continue;
          try {
            blk.setPermutation(b.p);
            fixed++;
          } catch (e) {}
        }
      }
    } catch (e) {}
  }
}, 20);
