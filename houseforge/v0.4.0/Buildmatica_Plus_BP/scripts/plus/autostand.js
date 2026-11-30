import { EquipmentSlot, ItemStack, system, world } from "@minecraft/server";
import { LEAD } from "./leader.js";
import { AUTO_STAND_KEY } from "./config.js";
import { PARTS } from "./info.js";
import { jobs } from "./camera.js";
import { standBuild, toWorld } from "./geometry.js";
import { airAt, flowLiquid } from "./placing.js";
import { setting } from "./modes.js";
import { autoPartsOn, siblingsOf } from "./parts.js";
import { standState } from "./stands.js";
import { snapDrop, standSnap, standSnapSet } from "./jobs.js";
import { equipped, handItem } from "./structures.js";
import { buildCache } from "./standcache.js";
import { ghostEraseStand } from "./ghost/ghost.js";

const CHECK_TICKS = 100;
const MISS_MIN = 2;
const MISS_SHARE = 0.005;
const OTHER_SLOTS = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Offhand];

export const ARM_TRUST = 1;
export const ARM_VERIFY = 2;

let running = false;

function* wholeDone(a, out) {
  const dim = a.stand.dimension;
  let n = 0, total = 0, miss = 0;
  for (const b of a.data.list) {
    if (b.second || flowLiquid(b)) continue;
    total++;
    try {
      const pos = toWorld(a, b);
      if (!dim.getBlock(pos)) {
        out.done = false;
        return;
      }
      if (airAt(dim, pos, b.p)) miss++;
    } catch (e) {
      out.done = false;
      return;
    }
    if (++n % 400 === 0) yield;
  }
  out.done = miss <= Math.max(MISS_MIN, total * MISS_SHARE);
}

function receiver(stand, own) {
  const players = world.getPlayers();
  if (own) return players.find(p => p.id === own) || null;
  let best = null, bestD = Infinity;
  const l = stand.location;
  for (const p of players) {
    if (p.dimension.id !== stand.dimension.id) continue;
    const d = (p.location.x - l.x) ** 2 + (p.location.y - l.y) ** 2 + (p.location.z - l.z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function give(player, id, list) {
  try {
    list.push(new ItemStack(id, 1));
  } catch (e) {}
}

function groupOf(stand) {
  const item = handItem(stand) || standState(stand).b;
  const me = item && PARTS[item];
  if (!me) return { stands: [stand], whole: true, main: stand };
  const found = [...siblingsOf(stand.dimension, me.g, stand).values()];
  if (!found.some(s => s.id === stand.id)) found.push(stand);
  const size = Object.values(PARTS).filter(p => p.g === me.g).length;
  let main = found[0], low = Infinity;
  for (const s of found) {
    const it = handItem(s) || standState(s).b;
    const no = it && PARTS[it] ? PARTS[it].no : Infinity;
    if (no < low) {
      low = no;
      main = s;
    }
  }
  return { stands: found, whole: found.length >= size || !autoPartsOn(), main };
}

function breakGroup(group, player) {
  const drops = [];
  const main = group.main;
  const mst = standState(main);
  if (main.typeId === "minecraft:armor_stand" && !mst.gift && !mst.freeStand) give(player, "minecraft:armor_stand", drops);
  const hand = handItem(main);
  if (hand && hand !== mst.gift) give(player, hand, drops);
  for (const stand of group.stands) {
    for (const slot of OTHER_SLOTS) {
      const id = equipped(stand, slot);
      if (id) give(player, id, drops);
    }
  }
  for (const stand of group.stands) {
    const id = stand.id;
    try {
      const snap = standSnap(id);
      if (snap) {
        snapDrop(snap);
        standSnapSet(id, null);
      }
    } catch (e) {}
    ghostEraseStand(stand);
    try {
      stand.remove();
    } catch (e) {}
  }
  for (const stack of drops) {
    try {
      player.dimension.spawnItem(stack, player.location);
    } catch (e) {}
  }
  try {
    player.playSound("random.pop", { volume: 0.6, pitch: 1 });
  } catch (e) {}
}

function busy(stands) {
  const ids = new Set(stands.map(s => s.id));
  for (const job of jobs.values()) if (ids.has(job.standId)) return true;
  return false;
}

function* run() {
  const seen = new Set();
  for (const [id, c] of [...buildCache]) {
    if (seen.has(id)) continue;
    const stand = c.stand;
    let ok = false;
    try {
      ok = !!stand && stand.isValid;
    } catch (e) {}
    if (!ok) continue;
    const st = standState(stand);
    if (!st.arm) continue;
    const player = receiver(stand, st.own);
    if (!player || setting(player, AUTO_STAND_KEY, true) !== true) continue;
    const group = groupOf(stand);
    for (const s of group.stands) seen.add(s.id);
    if (!group.whole || busy(group.stands)) continue;
    let ready = true;
    for (const s of group.stands) {
      const sst = standState(s);
      if (!sst.arm) {
        ready = false;
        break;
      }
      if (sst.arm === ARM_TRUST) continue;
      const a = standBuild(s);
      if (!a) {
        ready = false;
        break;
      }
      const out = { done: false };
      yield* wholeDone(Object.assign({}, a, { layer: -1 }), out);
      if (!out.done) {
        ready = false;
        break;
      }
    }
    yield;
    let alive = true;
    try {
      alive = group.stands.every(s => s.isValid) && player.isValid;
    } catch (e) {
      alive = false;
    }
    if (ready && alive && !busy(group.stands)) breakGroup(group, player);
  }
}

system.runInterval(() => {
  if (!LEAD || running) return;
  running = true;
  system.runJob((function* () {
    try {
      yield* run();
    } catch (e) {}
    running = false;
  })());
}, CHECK_TICKS);
