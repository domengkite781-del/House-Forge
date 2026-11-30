import { canEdit, lockText } from "./access.js";
import { areaAdd, areaRemove } from "./areas.js";
import { dropsOff } from "./autobuild.js";
import { jobs, nearestStand } from "./camera.js";
import { buildCache, standHere } from "./standcache.js";
import { standBuild, toWorld, visible } from "./geometry.js";
import { partChain, snapDrop, standSnap, standSnapSet, status, stopJob } from "./jobs.js";
import { PARTS } from "./info.js";
import { siblingsOf } from "./parts.js";
import { LIQUID, lastBuild, undoSpot } from "./placing.js";
import * as mc from "@minecraft/server";
import { GameMode, system, world } from "@minecraft/server";
import { holdArea } from "./progress.js";
import { showToast } from "./ui/hud.js";
import { clearReport } from "./report.js";
import { sameBlock, saveStand, standState } from "./stands.js";
import { blocksOf, structureId } from "./structures.js";
import { BUDGET_MS, INSTANT_PER_TICK } from "./config.js";

export function undoStand(player) {
  const near = nearestStand(player);
  if (near) {
    const dx = near.location.x - player.location.x, dy = near.location.y - player.location.y, dz = near.location.z - player.location.z;
    if (dx * dx + dy * dy + dz * dz <= 64) return near;
  }
  return standHere(player) || near;
}

export function startUndo(player, only) {
  clearReport(player);
  const stand = only || undoStand(player);
  if (!stand) return "No build near you. Stand next to the armor stand of the build you want to remove.";
  if (!canEdit(player, stand)) return lockText(stand);
  const a = standBuild(stand);
  if (!a) return "The build is still loading. Try again in a moment.";
  const layered = a.layer >= 0;
  if (only && layered) return "This build has a layer selected.";
  if (!only && !layered) {
    partChain.delete(player.id);
    const item = a.build.item;
    const me = PARTS[item];
    if (me) {
      const ids = [...siblingsOf(stand.dimension, me.g, stand).values()].filter(x => x.id !== stand.id).map(x => x.id);
      if (ids.length) partChain.set(player.id, { kind: "undo", ids });
    }
  }
  let rec = lastBuild.get(player.id);
  if (rec && !rec.cells.size) rec = null;
  if (layered) partChain.delete(player.id);
  const spot = { item: a.build.item, bx: a.bx, by: a.by, bz: a.bz, rot: a.rot, dim: stand.dimension.id, layer: a.layer, lm: a.lm || 0 };
  const snap = layered ? null : standSnap(stand.id);
  const useSnap = !!(snap && snap.tiles && snap.tiles.length);
  stopJob(player, true);
  const job = { kind: "undo", preparing: true, standId: stand.id, dim: useSnap ? snap.dim : spot.dim, all: [], box: null, i: 0, wait: 0, refund: player.getGameMode() === GameMode.Creative ? null : new Map() };
  job.area = "bmp_" + player.id.replace(/[^0-9a-zA-Z]/g, "").slice(-8);
  job.layered = layered;
  if (layered) {
    const n = a.layer + 1, top = a.data.size.y;
    job.doneTitle = a.lm ? "Layers removed" : "Layer removed";
    job.doneSub = !a.lm ? "Layer " + n + " is gone" : a.lm === 1 ? "Layers 1 to " + n + " are gone" : "Layers " + n + " to " + top + " are gone";
  }
  jobs.set(player.id, job);
  dropsOff(useSnap ? snap.tiles.length * 4 + 400 : 600);
  if (useSnap) {
    job.snap = snap;
    job.cut = snap.box;
    job.box = [snap.box.min.x - 1, snap.box.min.y - 1, snap.box.min.z - 1, snap.box.max.x + 2, snap.box.max.y + 2, snap.box.max.z + 2];
    job.ti = 0;
    system.runJob(prepSnapUndo(player, job, rec));
  } else system.runJob(prepUndo(player, job, rec, spot));
  return null;
}

export function* prepSnapUndo(player, job, rec) {
  if (job.snap.box) holdArea(world.getDimension(job.snap.dim), "snapu" + player.id, job.snap.box);
  if (job.refund && rec && rec.dim === job.dim) {
    const dim = world.getDimension(job.dim);
    let n = 0;
    for (const c of rec.cells.values()) {
      if (c.paid) {
        try {
          const w = dim.getBlock(c);
          if (w && sameBlock(w.typeId, c.type)) job.refund.set(c.type, (job.refund.get(c.type) || 0) + 1);
        } catch (e) {}
      }
      if (++n % 2000 === 0) yield;
    }
  }
  if (jobs.get(player.id) !== job) return;
  job.all = [];
  job.preparing = false;
}

export function* prepUndo(player, job, rec, spot) {
  const list = [];
  let n = 0;
  if (!spot) {
    for (const c of rec.cells.values()) {
      list.push(c);
      if (++n % 2000 === 0) yield;
    }
  } else {
    const build = { id: structureId(spot.item), item: spot.item };
    const data = blocksOf(build);
    if (!data) {
      if (jobs.get(player.id) === job) stopJob(player);
      return;
    }
    const a = { data, bx: spot.bx, by: spot.by, bz: spot.bz, rot: spot.rot, layer: spot.layer ?? -1, lm: spot.lm || 0 };
    const paidAt = (w) => {
      const c = rec && rec.dim === spot.dim ? rec.cells.get(w.x + "," + w.y + "," + w.z) : null;
      return !!(c && c.paid);
    };
    for (const b of data.list) {
      if (b.second) continue;
      if (a.layer >= 0 && !visible(a, b)) continue;
      const w = toWorld(a, b);
      list.push({ x: w.x, y: w.y, z: w.z, type: b.p.type.id, paid: paidAt(w) });
      if (b.pair) {
        const w2 = toWorld(a, b.pair);
        list.push({ x: w2.x, y: w2.y, z: w2.z, type: b.pair.p.type.id, paid: paidAt(w2) });
      }
      if (++n % 2000 === 0) yield;
    }
  }
  const fragCache = new Map();
  const frag = new Map(), rest = new Map();
  let x1 = Infinity, y1 = Infinity, z1 = Infinity, x2 = -Infinity, y2 = -Infinity, z2 = -Infinity;
  n = 0;
  for (const c of list) {
    let f = fragCache.get(c.type);
    if (f === undefined) fragCache.set(c.type, f = FRAGILE.test(c.type));
    const m = f ? frag : rest;
    let arr = m.get(c.y);
    if (!arr) m.set(c.y, arr = []);
    arr.push(c);
    if (c.x < x1) x1 = c.x;
    if (c.x > x2) x2 = c.x;
    if (c.y < y1) y1 = c.y;
    if (c.y > y2) y2 = c.y;
    if (c.z < z1) z1 = c.z;
    if (c.z > z2) z2 = c.z;
    if (++n % 4000 === 0) yield;
  }
  const all = [];
  for (const m of [frag, rest]) {
    const ys = [...m.keys()].sort((p, q) => q - p);
    for (const y of ys) {
      for (const c of m.get(y)) all.push(c);
      yield;
    }
  }
  if (jobs.get(player.id) !== job) return;
  if (!all.length) {
    stopJob(player);
    return;
  }
  job.all = all;
  job.box = [x1 - 1, y1 - 1, z1 - 1, x2 + 2, y2 + 2, z2 + 2];
  job.cut = { min: { x: x1, y: y1, z: z1 }, max: { x: x2, y: y2, z: z2 } };
  const dim = world.getDimension(job.dim);
  areaRemove(dim, job.area);
  try {
    if (!areaAdd(dim, x1 + " 0 " + z1 + " " + x2 + " 0 " + z2, job.area)) throw new Error("area");
  } catch (e) {}
  job.preparing = false;
}

export const FRAGILE = /(torch|lantern|chain|candle|carpet|_sign|banner|_button|lever|pressure_plate|rail|_head|_skull|bell|ladder|vine|door|_bed$|^minecraft:bed$|flower_pot|flower|tulip|poppy|dandelion|orchid|allium|bluet|daisy|cornflower|lily|rose_bush|peony|lilac|sunflower|sapling|propagule|mushroom|fern|grass$|short_grass|tall_grass|bush|petals|leaf_litter|dead_bush|sea_pickle|seagrass|kelp|coral_fan|coral_wall_fan|amethyst_cluster|_bud$|cake|redstone_wire|repeater|comparator|tripwire|string|snow_layer|cocoa|glow_lichen|sculk_vein|hanging_roots|spore_blossom|pointed_dripstone|dripstone|scaffolding|sugar_cane|reeds|cactus|bamboo|end_rod|lightning_rod|wheat|carrots|potatoes|beetroot|nether_wart|sweet_berry|cave_vines|roots|sprouts|fungus|azalea$|moss_carpet|frogspawn|turtle_egg|pitcher|torchflower|wildflowers|firefly_bush|cactus_flower|daylight_detector|hopper|bubble_column|fire$|_banner$|decorated_pot|item_frame|weeping|twisting|tendril|cobweb|web$)/;

world.afterEvents.entitySpawn.subscribe((ev) => {
  const e = ev.entity;
  try {
    if (e.typeId !== "minecraft:item") return;
    const l = e.location, d = e.dimension.id;
    for (const job of jobs.values()) {
      const b = job.kind === "undo" ? job.box : job.dropBox;
      if (!b || job.dim !== d) continue;
      if (l.x >= b[0] && l.x <= b[3] && l.y >= b[1] && l.y <= b[4] && l.z >= b[2] && l.z <= b[5]) {
        e.remove();
        return;
      }
    }
  } catch (err) {}
});

export function* dryBox(dim, cut) {
  let n = 0;
  for (let x = cut.min.x - 1; x <= cut.max.x + 1; x++) {
    for (let z = cut.min.z - 1; z <= cut.max.z + 1; z++) {
      for (let y = cut.min.y + 1; y <= cut.max.y + 1; y++) {
        try {
          const b = dim.getBlock({ x, y, z });
          if (b && b.isLiquid && LIQUID.test(b.typeId)) b.setType("minecraft:air");
        } catch (e) {}
        if (++n % 3000 === 0) yield;
      }
    }
  }
}

export function runUndo(player, job) {
  if (job.preparing) return;
  if (job.snap) {
    const tiles = job.snap.tiles;
    if (job.ti < tiles.length) {
      const t = tiles[job.ti];
      try {
        world.structureManager.place(t.n, world.getDimension(job.snap.dim), { x: t.x, y: t.y, z: t.z }, { includeEntities: false });
        job.ti++;
        job.wait = 0;
      } catch (e) {
        if (++job.wait > 200) job.ti++;
      }
      return;
    }
    snapDrop(job.snap);
    standSnapSet(job.standId, null);
    job.snap = null;
  }
  const dim = world.getDimension(job.dim);
  const until = Date.now() + BUDGET_MS;
  let left = INSTANT_PER_TICK;
  while (job.i < job.all.length && left-- > 0 && Date.now() < until) {
    const c = job.all[job.i];
    let w;
    try {
      w = dim.getBlock(c);
    } catch (e) {}
    if (!w) {
      if (++job.wait > 200) job.i++;
      return;
    }
    job.wait = 0;
    job.i++;
    try {
      if (sameBlock(w.typeId, c.type)) {
        w.setType("minecraft:air");
        if (job.refund && c.paid) job.refund.set(c.type, (job.refund.get(c.type) || 0) + 1);
      }
    } catch (e) {}
  }
  if (job.i < job.all.length) return;
  job.box = null;
  if (job.cut && !job.layered) {
    const cut = job.cut;
    for (const delay of [5, 40, 100, 200]) system.runTimeout(() => system.runJob(dryBox(dim, cut)), delay);
  }
  if (job.refund) {
    const inv = player.getComponent("minecraft:inventory")?.container;
    for (const [type, count] of job.refund) {
      let left = count;
      while (left > 0) {
        let stack;
        try {
          stack = new mc.ItemStack(type, 1);
          const max = stack.maxAmount || 64;
          stack.amount = Math.min(max, left);
        } catch (e) {
          break;
        }
        left -= stack.amount;
        try {
          const rest = inv ? inv.addItem(stack) : stack;
          if (rest) player.dimension.spawnItem(rest, player.location);
        } catch (e) {}
      }
    }
  }
  const uspot = undoSpot(player);
  if (uspot) {
    for (const [, c] of buildCache) {
      const r = c.rec;
      if (!r || r.item !== uspot.item || r.bx !== uspot.bx || r.by !== uspot.by || r.bz !== uspot.bz || r.rot !== uspot.rot || c.dim !== uspot.dim) continue;
      try {
        if (c.stand && c.stand.isValid) {
          const sst = standState(c.stand);
          sst.hid = false;
          sst.noAuto = false;
          sst.nm = false;
          sst.arm = 0;
          saveStand(c.stand, sst);
          status.delete(c.stand.id);
        }
      } catch (e) {}
    }
  }
  if (job.standId) {
    try {
      const js = world.getEntity(job.standId);
      if (js && js.isValid) {
        const sst = standState(js);
        sst.hid = false;
        sst.noAuto = false;
        sst.nm = false;
          sst.arm = 0;
        saveStand(js, sst);
        status.delete(js.id);
      }
    } catch (e) {}
  }
  const lrec = lastBuild.get(player.id);
  const cut = job.cut;
  if (lrec && cut && lrec.dim === job.dim) {
    for (const [k, c] of lrec.cells) {
      if (c.x >= cut.min.x && c.x <= cut.max.x && c.y >= cut.min.y && c.y <= cut.max.y && c.z >= cut.min.z && c.z <= cut.max.z) lrec.cells.delete(k);
    }
  }
  stopJob(player);
  const chain = partChain.get(player.id);
  if (chain && chain.kind === "undo" && chain.ids.length) {
    system.runTimeout(() => {
      const c = partChain.get(player.id);
      if (c !== chain || jobs.has(player.id)) return;
      while (c.ids.length) {
        const next = world.getEntity(c.ids.shift());
        if (next && next.isValid && !startUndo(player, next)) return;
      }
      partChain.delete(player.id);
    }, 5);
    return;
  }
  partChain.delete(player.id);
  try {
    showToast(player, "gone", job.doneTitle || "Build removed", job.doneSub || "The build is gone");
  } catch (e) {}
}
