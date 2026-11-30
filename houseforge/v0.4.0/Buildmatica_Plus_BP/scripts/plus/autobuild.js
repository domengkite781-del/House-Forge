import * as mc from "@minecraft/server";
import { BlockVolume, StructureSaveMode, system, world } from "@minecraft/server";
import { BUDGET_MS, INSTANT_PER_TICK, REPLACEABLE, ROTATIONS, TURN_DIR } from "./config.js";
import { fromWorld, toWorld } from "./geometry.js";
import { tightBox } from "./standcache.js";
import { applySign } from "./signs.js";
import { airAt, holdCreative, isLiquid, placeSound, remember, tryPlace, wrongFacing } from "./placing.js";
import { asmr, finishPass, finished, instantToast, puffBuild, standFor, stopJob } from "./jobs.js";
import { placesFree } from "./menu.js";
import { jobs } from "./camera.js";

export const LAYER_GAP = 2;
export const DROPS_KEY = "bpl:dropsoff";
export let dropsUntil = 0;

export function dropsOff(ticks) {
  dropsUntil = Math.max(dropsUntil, system.currentTick + ticks);
  try {
    if (world.getDynamicProperty(DROPS_KEY) === true) return;
    if (world.gameRules.doTileDrops !== true) return;
    world.setDynamicProperty(DROPS_KEY, true);
    world.gameRules.doTileDrops = false;
  } catch (e) {}
}

system.runInterval(() => {
  if (system.currentTick < dropsUntil) return;
  try {
    if (world.getDynamicProperty(DROPS_KEY) !== true) return;
    world.gameRules.doTileDrops = true;
    world.setDynamicProperty(DROPS_KEY, undefined);
  } catch (e) {}
}, 20);

export function topPerms(list, limit) {
  const seen = new Map();
  for (const b of list) {
    if (!b.p) continue;
    const id = b.p.type.id;
    const e = seen.get(id);
    if (e) e.n++;
    else seen.set(id, { n: 1, p: b.p });
  }
  return [...seen.values()].sort((x, y) => y.n - x.n).slice(0, limit).map(e => e.p);
}

export function layerPerms(list) {
  const rows = new Map();
  for (const b of list) {
    let row = rows.get(b.y);
    if (!row) rows.set(b.y, row = []);
    row.push(b);
  }
  const out = new Map();
  for (const [y, row] of rows) out.set(y, topPerms(row, 6));
  return out;
}

export function animSeconds(a) {
  return Math.max(3, Math.min(30, Math.round(a.data.size.y * 0.5)));
}

export function placeWholeAnim(player, job, a) {
  const box = wholeBox(a);
  const r = TURN_DIR > 0 ? a.rot : (4 - a.rot) % 4;
  const secs = animSeconds(a);
  dropsOff(secs * 20 + 200);
  try {
    const opts = { includeEntities: true, rotation: ROTATIONS[r] };
    if (mc.StructureAnimationMode) {
      opts.animationMode = mc.StructureAnimationMode.Layers;
      opts.animationSeconds = secs;
    }
    world.structureManager.place(a.build.id, player.dimension, { x: box.x0, y: box.y0, z: box.z0 }, opts);
  } catch (e) {
    return false;
  }
  job.animStart = system.currentTick;
  job.animEnd = system.currentTick + secs * 20;
  job.rows = layerPerms(job.all);
  job.rowTurn = 0;
  job.dim = player.dimension.id;
  job.dropBox = [box.x0 - 1, box.y0 - 1, box.z0 - 1, box.x1 + 2, box.y1 + 2, box.z1 + 2];
  return true;
}

export function animDone(player, job, a) {
  const parts = [];
  for (const b of job.all) {
    parts.push({ world: toWorld(a, b), p: b.p });
    if (b.pair) parts.push({ world: toWorld(a, b.pair), p: b.pair.p });
  }
  remember(player, player.dimension, parts);
  const dim = player.dimension;
  job.anim = false;
  job.kind = "instant";
  job.whole = false;
  job.verify = true;
  job.i = 0;
  dropsOff(200);
}

export function runLayers(player, job) {
  const a = standFor(job);
  if (!a) return stopJob(player);
  if (job.checking) return;
  if (job.anim === undefined) {
    if (job.layer < 0 && placesFree(player)) {
      job.anim = null;
      job.whole = true;
    } else job.anim = false;
  }
  if (job.anim === null) {
    if (job.whole === true && placeWholeAnim(player, job, a)) job.anim = true;
    else job.anim = false;
    job.whole = undefined;
    if (job.anim) return;
  }
  if (job.anim === true) {
    if (system.currentTick < job.animEnd + 10) {
      if (system.currentTick !== job.sound && job.all.length && system.currentTick % 4 === 0) {
        job.sound = system.currentTick;
        try {
          asmr(player, job.all[Math.floor(Math.random() * job.all.length)].p);
        } catch (e) {}
        const frac = Math.min(1, (system.currentTick - job.animStart) / Math.max(1, job.animEnd - job.animStart));
        const row = job.rows && job.rows.get(Math.min(a.data.size.y - 1, Math.floor(frac * a.data.size.y)));
        if (row && row.length) holdCreative(player, row[job.rowTurn++ % row.length]);
      }
      return;
    }
    animDone(player, job, a);
    return;
  }
  if (job.wait > 0) {
    job.wait--;
    return;
  }
  const free = placesFree(player);
  const until = Date.now() + BUDGET_MS;
  let left = INSTANT_PER_TICK;
  while (job.i < job.all.length && left-- > 0 && Date.now() < until) {
    const b = job.all[job.i];
    if (job.y !== undefined && b.y !== job.y) {
      job.y = b.y;
      job.wait = LAYER_GAP;
      return;
    }
    job.y = b.y;
    job.i++;
    if (tryPlace(player, free, a, b, true) && system.currentTick !== job.sound) {
      job.sound = system.currentTick;
      asmr(player, b.p);
    }
  }
  if (job.i < job.all.length) return;
  job.kind = "instant";
  job.whole = false;
  job.verify = true;
  job.i = 0;
}

export function wholeBox(a) {
  const sx = a.data.size.x, sz = a.data.size.z;
  const pts = [[0, 0], [sx - 1, 0], [0, sz - 1], [sx - 1, sz - 1]].map(([x, z]) => toWorld(a, { x, y: 0, z }));
  return {
    x0: Math.min(...pts.map(p => p.x)), x1: Math.max(...pts.map(p => p.x)),
    y0: a.by, y1: a.by + a.data.size.y - 1,
    z0: Math.min(...pts.map(p => p.z)), z1: Math.max(...pts.map(p => p.z))
  };
}

export function* wholeCheck(player, job, a) {
  const box = wholeBox(a);
  const dim = player.dimension;
  let t0 = Date.now(), n = 0;
  const waited = Date.now();
  for (let x = box.x0; x <= box.x1; x++) {
    for (let z = box.z0; z <= box.z1; z++) {
      for (let y = box.y0; y <= box.y1; y++) {
        let blk;
        try {
          blk = dim.getBlock({ x, y, z });
        } catch (e) {}
        while (!blk && Date.now() - waited < 10000) {
          yield;
          try {
            blk = dim.getBlock({ x, y, z });
          } catch (e) {}
        }
        if (!blk || !(blk.isAir || blk.typeId.startsWith("bmg:") || REPLACEABLE.has(blk.typeId))) {
          job.whole = false;
          job.checking = false;
          return;
        }
        if ((++n & 255) === 0 && Date.now() - t0 > BUDGET_MS) {
          yield;
          t0 = Date.now();
        }
      }
    }
  }
  job.whole = true;
  job.checking = false;
}

export function placeWhole(player, job, a) {
  const box = wholeBox(a);
  const r = TURN_DIR > 0 ? a.rot : (4 - a.rot) % 4;
  dropsOff(100);
  try {
    world.structureManager.place(a.build.id, player.dimension, { x: box.x0, y: box.y0, z: box.z0 }, { includeEntities: true, rotation: ROTATIONS[r] });
  } catch (e) {
    return false;
  }
  const parts = [];
  for (const b of job.all) {
    parts.push({ world: toWorld(a, b), p: b.p });
    if (b.pair) parts.push({ world: toWorld(a, b.pair), p: b.pair.p });
  }
  remember(player, player.dimension, parts);
  const dim = player.dimension;
  const perms = topPerms(job.all, 10);
  for (let i = 0; i < 10; i++) {
    system.runTimeout(() => {
      try {
        if (player.isValid && job.all.length) asmr(player, job.all[Math.floor(Math.random() * job.all.length)].p);
      } catch (e) {}
    }, i * 2 + 1);
  }
  return true;
}

export function* bulkPlace(player, job, a) {
  const dim = player.dimension;
  dropsOff(400);
  const tiles = new Map();
  let n = 0;
  for (const b of job.all) {
    const pos = toWorld(a, b);
    let ok = false;
    try {
      ok = !!airAt(dim, pos, b.p) || wrongFacing(player, dim, pos, a, b);
    } catch (e) {}
    if (++n % 1500 === 0) {
      job.bulkFrac = (n / Math.max(1, job.all.length)) * 0.5;
      yield;
    }
    if (!ok) continue;
    const k = (b.x >> 6) + "," + (b.z >> 6);
    let t = tiles.get(k);
    if (!t) tiles.set(k, t = []);
    t.push(b);
    if (b.pair) t.push(b.pair);
  }
  const sm = world.structureManager;
  const r = TURN_DIR > 0 ? a.rot : (4 - a.rot) % 4;
  const placed = [];
  const srcs = [];
  let tileNo = 0;
  for (const cells of tiles.values()) {
    if (jobs.get(player.id) !== job) return;
    job.bulkFrac = 0.5 + (tileNo++ / Math.max(1, tiles.size)) * 0.5;
    const min = { x: Infinity, y: Infinity, z: Infinity }, max = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (const c of cells) {
      for (const ax of ["x", "y", "z"]) {
        if (c[ax] < min[ax]) min[ax] = c[ax];
        if (c[ax] > max[ax]) max[ax] = c[ax];
      }
    }
    const name = "bpl:bulk";
    try {
      sm.delete(name);
    } catch (e) {}
    let st;
    try {
      st = sm.createEmpty(name, { x: max.x - min.x + 1, y: max.y - min.y + 1, z: max.z - min.z + 1 }, StructureSaveMode.Memory);
    } catch (e) {
      continue;
    }
    let filled = false;
    try {
      filled = st.getBlockPermutation({ x: 0, y: 0, z: 0 }) !== undefined;
    } catch (e) {}
    if (filled) {
      const sx = max.x - min.x + 1, sy = max.y - min.y + 1, sz = max.z - min.z + 1;
      let v = 0;
      for (let x = 0; x < sx; x++) {
        for (let y = 0; y < sy; y++) {
          for (let z = 0; z < sz; z++) {
            try {
              st.setBlockPermutation({ x, y, z }, undefined);
            } catch (e) {}
            if (++v % 4000 === 0) yield;
          }
        }
      }
    }
    let k = 0;
    for (const c of cells) {
      try {
        st.setBlockPermutation({ x: c.x - min.x, y: c.y - min.y, z: c.z - min.z }, c.p);
      } catch (e) {}
      placed.push({ world: toWorld(a, c), p: c.p });
      if (isLiquid(c)) srcs.push(c);
      if (++k % 2000 === 0) yield;
    }
    const wmin = { x: Infinity, y: Infinity, z: Infinity };
    for (const cx of [min.x, max.x]) {
      for (const cz of [min.z, max.z]) {
        const w = toWorld(a, { x: cx, y: min.y, z: cz });
        if (w.x < wmin.x) wmin.x = w.x;
        if (w.y < wmin.y) wmin.y = w.y;
        if (w.z < wmin.z) wmin.z = w.z;
      }
    }
    try {
      sm.place(st, dim, wmin, { includeEntities: false, rotation: ROTATIONS[r] });
    } catch (e) {
    }
    try {
      sm.delete(st);
    } catch (e) {}
    yield;
  }
  if (jobs.get(player.id) !== job) return;
  if (placed.length) remember(player, dim, placed, false);
  const perms = topPerms(job.all, 6);
  for (let i = 0; i < 6; i++) {
    system.runTimeout(() => {
      try {
        if (player.isValid && job.all.length) asmr(player, job.all[Math.floor(Math.random() * job.all.length)].p);
      } catch (e) {}
    }, i * 2 + 1);
  }
  job.bulkDone = true;
  job.whole = false;
  job.checking = false;
}

const FIX_PASSES = 2;
const FIX_GAP = 2;

export function fixGhosts(dim, a) {
  const t = tightBox(a);
  let fixed = 0;
  try {
    const list = dim.getBlocks(new BlockVolume(t.min, t.max), { includeTags: ["bpl_ghost"] }, true);
    for (const l of [...list.getBlockLocationIterator()]) {
      const b = fromWorld(a, l.x, l.y, l.z);
      if (!b || !b.p) continue;
      try {
        dim.getBlock(l)?.setPermutation(b.p);
        applySign(dim, a, b, l);
        fixed++;
      } catch (e) {}
    }
  } catch (e) {}
  return fixed;
}

export function runInstant(player, job) {
  const a = standFor(job);
  if (!a) return stopJob(player);
  if (job.checking) return;
  if (job.fixLeft > 0) {
    if (system.currentTick < job.fixAt) return;
    fixGhosts(player.dimension, a);
    job.fixLeft--;
    job.fixAt = system.currentTick + FIX_GAP;
    if (job.fixLeft === 0) {
      job.puffed = true;
      puffBuild(player, a);
      instantToast(player, job);
    }
    return;
  }
  if (job.whole === undefined) {
    if (job.layer < 0 && placesFree(player)) job.whole = true;
  }
  if (job.whole === undefined) {
    if (job.layer >= 0 && placesFree(player) && !job.bulkDone) {
      job.checking = true;
      system.runJob(bulkPlace(player, job, a));
      return;
    }
    job.whole = false;
  }
  if (job.whole === true) {
    job.whole = false;
    if (placeWhole(player, job, a)) {
      if (job.kind === "instant" && job.layer < 0) {
        job.fixLeft = FIX_PASSES;
        job.fixAt = system.currentTick + FIX_GAP;
      }
      job.i = 0;
      job.passMiss = [];
      return;
    }
  }
  if (finishPass(player, a, job)) {
    if (job.all.length && job.kind !== "instant") {
      try {
        placeSound(player.dimension, toWorld(a, job.all[job.all.length - 1]), job.all[job.all.length - 1].p);
      } catch (e) {}
    }
    finished(player, job, a);
  }
}
