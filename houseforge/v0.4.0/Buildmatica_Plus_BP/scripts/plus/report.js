import { system, world } from "@minecraft/server";
import { key, tries } from "./config.js";
import { LEAD } from "./leader.js";
import { hasSupport, countItem, tryPlace } from "./placing.js";
import { sameBlock } from "./stands.js";
import { itemOf } from "./progress.js";
import { toWorld } from "./geometry.js";
import { blockLabel } from "./jobs.js";
import { menuError, openMenu, placesFree } from "./menu.js";
import { showToast } from "./ui/hud.js";

export const REPORT_TRIES = 3;
export const REPORT_ROWS = 5;
const reports = new Map();
const RECHECK_TICKS = 6;
const BEAM_EVERY = 15;
const BEAM_MAX = 48;
const RETRY_BATCH = 40;

export function getReport(player) {
  return reports.get(player.id) || null;
}

export function clearReport(player) {
  reports.delete(player.id);
}

export function reportMissing(rep) {
  return rep.items.reduce((n, it) => n + it.cells.length, 0);
}

export function reportPlaced(rep) {
  return Math.max(0, rep.total - reportMissing(rep));
}

function reasonFor(player, free, cell) {
  const dim = player.dimension;
  let blk;
  try {
    blk = dim.getBlock(cell.w);
  } catch (e) {}
  const range = dim.heightRange;
  if (cell.w.y < range.min) return "Below the world";
  if (cell.w.y >= range.max) return "Above the world";
  if (!blk) return "Chunk not loaded";
  try {
    if (!hasSupport(dim, cell.w, cell.b.p)) return "Nothing to attach to";
  } catch (e) {}
  const it = itemOf(cell.b);
  if (!free && it && countItem(player, it) < 1) return "Out of blocks";
  return "Could not be placed";
}

function refreshReasons(player, rep) {
  const free = placesFree(player);
  for (const item of rep.items) item.reason = reasonFor(player, free, item.cells[0]);
}

export function addReport(player, job, a, miss, chain, name) {
  let rep = reports.get(player.id);
  if (!rep || !chain || rep.chain !== chain) {
    const where = job.layer >= 0 ? "Layer " + (job.layer + 1) + ", " + name : name;
    rep = { chain, where, tries: 1, total: 0, items: [], showing: new Set(), lastPlaced: 0, dim: player.dimension.id, busy: false };
    reports.set(player.id, rep);
  }
  rep.total += job.all ? job.all.length : miss.length;
  for (const b of miss) {
    const id = b.p.type.id;
    let item = rep.items.find(x => x.id === id);
    if (!item) {
      item = { id, label: blockLabel(id), icon: itemOf(b) || id, cells: [], reason: "" };
      rep.items.push(item);
    }
    item.cells.push({ w: toWorld(a, b), b, a });
  }
  rep.items.sort((p, q) => q.cells.length - p.cells.length);
  refreshReasons(player, rep);
}

export function openReport(player) {
  openMenu(player, undefined, "report").catch(menuError);
}

export function toggleShow(player, index) {
  const rep = getReport(player);
  const item = rep && rep.items[index];
  if (!item) return;
  if (rep.showing.has(item.id)) rep.showing.delete(item.id);
  else rep.showing.add(item.id);
}

export function allShown(rep) {
  return rep.items.every(it => rep.showing.has(it.id));
}

export function setAllShown(player, on) {
  const rep = getReport(player);
  if (!rep) return;
  rep.showing.clear();
  if (on) for (const it of rep.items) rep.showing.add(it.id);
}

export function teleportTo(player, index) {
  const rep = getReport(player);
  const item = rep && rep.items[index];
  if (!item) return;
  const w = item.cells[0].w;
  player.teleport({ x: w.x + 0.5, y: w.y + 1, z: w.z + 0.5 }, { dimension: world.getDimension(rep.dim) });
}

function dropPlaced(rep, dim) {
  let placed = 0;
  for (const item of rep.items) {
    item.cells = item.cells.filter(c => {
      let blk;
      try {
        blk = dim.getBlock(c.w);
      } catch (e) {}
      if (blk && sameBlock(blk.typeId, c.b.p.type.id)) {
        placed++;
        return false;
      }
      return true;
    });
    if (!item.cells.length) rep.showing.delete(item.id);
  }
  rep.items = rep.items.filter(it => it.cells.length);
  return placed;
}

function* retryJob(player, rep) {
  const dim = player.dimension;
  const free = placesFree(player);
  const now = system.currentTick;
  let n = 0;
  for (const item of rep.items) {
    for (const c of item.cells) {
      try {
        tries.set(dim.id + ":" + key(c.w.x, c.w.y, c.w.z), { n: 1, t: now - 100 });
        tryPlace(player, free, c.a, c.b, true);
      } catch (e) {}
      if (++n % RETRY_BATCH === 0) yield;
    }
  }
  system.runTimeout(() => {
    rep.busy = false;
    if (!player.isValid || reports.get(player.id) !== rep) return;
    rep.lastPlaced = dropPlaced(rep, dim);
    if (!rep.items.length) {
      reports.delete(player.id);
      showToast(player, "ok", "All blocks placed", "Every block is in place");
      return;
    }
    refreshReasons(player, rep);
    openReport(player);
  }, RECHECK_TICKS);
}

export function tryAgain(player) {
  const rep = getReport(player);
  if (!rep || rep.busy || rep.tries >= REPORT_TRIES) return;
  rep.tries++;
  rep.busy = true;
  system.runJob(retryJob(player, rep));
}

system.runInterval(() => {
  if (!LEAD || !reports.size) return;
  for (const player of world.getPlayers()) {
    const rep = reports.get(player.id);
    if (!rep || rep.busy) continue;
    try {
      const dim = world.getDimension(rep.dim);
      dropPlaced(rep, dim);
      if (!rep.items.length) {
        reports.delete(player.id);
        continue;
      }
      let shown = 0;
      for (const item of rep.items) {
        if (!rep.showing.has(item.id)) continue;
        for (const c of item.cells) {
          if (shown >= BEAM_MAX) break;
          dim.spawnParticle("bpl:miss_beam", { x: c.w.x + 0.5, y: c.w.y + 6, z: c.w.z + 0.5 });
          shown++;
        }
      }
    } catch (e) {}
  }
}, BEAM_EVERY);
