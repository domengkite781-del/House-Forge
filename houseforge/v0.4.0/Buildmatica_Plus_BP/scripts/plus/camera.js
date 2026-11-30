import { standsNear } from "./stands.js";
import { LIVE_KEY, MODE_KEY, SCAN } from "./config.js";
import { buildOf, candidates, scanning, startScan } from "./structures.js";
import * as mc from "@minecraft/server";
import { system, world } from "@minecraft/server";
import { PLANT, clearOurs } from "./placing.js";
import { setSetting } from "./modes.js";
import { tell } from "./jobs.js";
import { LEAD } from "./leader.js";
import { buildCache } from "./standcache.js";

export const jobs = new Map();

export function nearestStand(player) {
  const byBuild = standByBox(player);
  if (byBuild) return byBuild;
  let best = null, bestD = Infinity;
  const list = standsNear(player.dimension, player.location, SCAN);
  for (const stand of list) {
    if (buildCache.has(stand.id) || !buildOf(stand)) continue;
    const dx = stand.location.x - player.location.x, dz = stand.location.z - player.location.z;
    const d = dx * dx + dz * dz;
    if (d < bestD) {
      bestD = d;
      best = stand;
    }
  }
  return best;
}

function standByBox(player) {
  const l = player.location, dimId = player.dimension.id;
  let best = null, bestD = SCAN * SCAN, bestS = Infinity;
  for (const [, c] of buildCache) {
    if (c.dim !== dimId || !c.stand) continue;
    let ok = false;
    try {
      ok = c.stand.isValid;
    } catch (e) {}
    if (!ok) continue;
    const b = (c.rec && c.rec.tbox) || c.box;
    if (!b) continue;
    const dx = Math.max(b.min.x - l.x, 0, l.x - b.max.x - 1), dy = Math.max(b.min.y - l.y, 0, l.y - b.max.y - 1), dz = Math.max(b.min.z - l.z, 0, l.z - b.max.z - 1);
    const d = dx * dx + dy * dy + dz * dz;
    if (d > bestD) continue;
    const sl = c.stand.location;
    const sd = (sl.x - l.x) ** 2 + (sl.z - l.z) ** 2;
    if (d < bestD || sd < bestS) {
      bestD = d;
      bestS = sd;
      best = c.stand;
    }
  }
  return best;
}

export function hud(player, show) {
  try {
    if (mc.HudVisibility) player.onScreenDisplay.setHudVisibility(show ? mc.HudVisibility.Reset : mc.HudVisibility.Hide);
  } catch (e) {}
}

export function lockMove(player, lock) {
  try {
    const C = mc.InputPermissionCategory;
    if (!C) return;
    for (const k of ["Camera", "LateralMovement", "Jump", "Mount", "Dismount", "MoveForward", "MoveBackward", "MoveLeft", "MoveRight"]) {
      if (C[k] !== undefined) player.inputPermissions.setPermissionCategory(C[k], !lock);
    }
  } catch (e) {}
}

export function fade(player, t) {
  try {
    player.camera.fade({ fadeTime: { fadeInTime: t, holdTime: t / 2, fadeOutTime: t * 1.5 }, fadeColor: { red: 0, green: 0, blue: 0 } });
  } catch (e) {}
}

export function ease(t) {
  return { easeTime: t, easeType: mc.EasingType ? mc.EasingType.InOutSine : "InOutSine" };
}

export function linear(t) {
  return { easeTime: t, easeType: mc.EasingType ? mc.EasingType.Linear : "Linear" };
}

export function shot(player, pos, look, easing) {
  const opts = { location: pos, facingLocation: look };
  if (easing) opts.easeOptions = easing;
  player.camera.setCamera("minecraft:free", opts);
  const job = jobs.get(player.id);
  if (job && job.cam) {
    job.camPos = pos;
    job.camLook = look;
  }
}

export function freeAt(dim, p) {
  try {
    const b1 = dim.getBlock(p), b2 = dim.getBlock({ x: p.x, y: p.y + 1, z: p.z });
    return (!b1 || b1.isAir) && (!b2 || b2.isAir);
  } catch (e) {
    return false;
  }
}

export function park(player, job) {
  if (!job.camPos) return;
  if (job.parkedFor !== job.camPos) {
    job.parkedFor = job.camPos;
    const pos = job.camPos, look = job.camLook || pos;
    let dx = pos.x - look.x, dz = pos.z - look.z;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const dim = player.dimension;
    const tries = [
      { x: pos.x + dx * 3, y: pos.y + 2, z: pos.z + dz * 3 },
      { x: pos.x + dx * 2, y: pos.y + 4, z: pos.z + dz * 2 },
      { x: pos.x, y: pos.y + 4, z: pos.z }
    ];
    job.spot = tries.find(t => freeAt(dim, t)) || tries[0];
  }
  try {
    player.teleport(job.spot, { keepVelocity: false });
  } catch (e) {}
}

export function standable(dim, x, y, z) {
  try {
    const feet = dim.getBlock({ x, y, z }), head = dim.getBlock({ x, y: y + 1, z }), floor = dim.getBlock({ x, y: y - 1, z });
    if (!feet || !head || !floor) return false;
    return (feet.isAir || PLANT.test(feet.typeId)) && head.isAir && !floor.isAir && !floor.isLiquid;
  } catch (e) {
    return false;
  }
}

export function safeSpot(dim, home) {
  const bx = Math.floor(home.x), by = Math.floor(home.y), bz = Math.floor(home.z);
  if (standable(dim, bx, by, bz)) return { x: home.x, y: home.y, z: home.z };
  for (let r = 1; r <= 48; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (const dz of [-r, r]) {
        for (const dy of [0, 1, -1, 2]) if (standable(dim, bx + dx, by + dy, bz + dz)) return { x: bx + dx + 0.5, y: by + dy, z: bz + dz + 0.5 };
      }
    }
    for (let dz = -r + 1; dz <= r - 1; dz++) {
      for (const dx of [-r, r]) {
        for (const dy of [0, 1, -1, 2]) if (standable(dim, bx + dx, by + dy, bz + dz)) return { x: bx + dx + 0.5, y: by + dy, z: bz + dz + 0.5 };
      }
    }
  }
  for (let y = by; y < by + 80; y++) if (standable(dim, bx, y, bz)) return { x: bx + 0.5, y, z: bz + 0.5 };
  return { x: home.x, y: home.y, z: home.z };
}

export function goHome(player, home) {
  if (!home) return;
  try {
    const dim = world.getDimension(home.d);
    player.teleport(safeSpot(dim, home), { dimension: dim, rotation: { x: home.rx, y: home.ry }, keepVelocity: false });
  } catch (e) {}
}

export function camOn(player, job) {
  const l = player.location, r = player.getRotation();
  job.home = { x: l.x, y: l.y, z: l.z, rx: r.x, ry: r.y, d: player.dimension.id };
  setSetting(player, LIVE_KEY, JSON.stringify(job.home));
  hud(player, false);
  lockMove(player, true);
}

export function camOff(player, job) {
  setSetting(player, LIVE_KEY, undefined);
  const home = job && job.home;
  fade(player, 0.4);
  system.runTimeout(() => goHome(player, home), 6);
  system.runTimeout(() => {
    try {
      if (!player.isValid || jobs.get(player.id)?.cam) return;
      player.camera.clear();
      hud(player, true);
      lockMove(player, false);
    } catch (e) {}
  }, 8);
}

export const LIVE_START = Math.floor(Date.now() / 1000);

export function livePacks() {
  try {
    const obj = world.scoreboard.getObjective("bmp_live");
    if (!obj) return 0;
    let n = 0;
    for (const part of obj.getParticipants()) {
      try {
        if (obj.getScore(part) >= LIVE_START - 10) n++;
      } catch (e) {}
    }
    return n;
  } catch (e) {
    return 0;
  }
}

export function warnNoData(player) {
  let tries = 0;
  const id = system.runInterval(() => {
    if (++tries > 240) return system.clearRun(id);
    try {
      if (!player.isValid) return system.clearRun(id);
    } catch (e) {
      return system.clearRun(id);
    }
    if (candidates === null) {
      if (!scanning) startScan();
      return;
    }
    system.clearRun(id);
    if (candidates.length) return;
    tell(player, "§6Buildmatica Plus§7: §cNo builds found.");
    tell(player, "§7Make a builds pack on the Buildmatica Plus website, then turn on its §fPlus Data§7 pack in your world's Behavior Packs.");
  }, 5);
}

world.afterEvents.playerSpawn.subscribe(ev => {
  if (!LEAD) return;
  if (!ev.initialSpawn) return;
  system.runTimeout(() => warnNoData(ev.player), 1);
  system.runTimeout(() => clearOurs(ev.player), 5);
  setSetting(ev.player, MODE_KEY, "none");
  try {
    const raw = ev.player.getDynamicProperty(LIVE_KEY);
    if (raw) {
      ev.player.camera.clear();
      hud(ev.player, true);
      lockMove(ev.player, false);
      ev.player.setDynamicProperty(LIVE_KEY, undefined);
      let home = null;
      try {
        home = JSON.parse(raw);
      } catch (e) {}
      if (home && typeof home.x === "number") system.runTimeout(() => goHome(ev.player, home), 10);
    }
  } catch (e) {}
});
