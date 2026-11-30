import { centerOf, finishPass, finished, missing, placeSome, standFor, stopJob, worldPos } from "./jobs.js";
import { camOff, ease, linear, park, shot } from "./camera.js";
import { CINE_PLACE } from "./config.js";

export function allCenter(a, job) {
  return job.allC || (job.allC = centerOf(a, job.all));
}

export function planShot(a, job) {
  const c = allCenter(a, job);
  const big = Math.max(a.data.size.x, a.data.size.z);
  return { pos: { x: c.x, y: c.minY + Math.min(48, big * 1.15 + 8), z: c.z + 0.01 }, look: { x: c.x, y: c.minY, z: c.z } };
}

export function innerShot(a, part, job, progress) {
  if (!part.c) part.c = centerOf(a, part.blocks);
  const c = part.c;
  const e = worldPos(a, part.eye);
  const h = c.maxY - c.minY;
  const focusY = c.minY + h * Math.min(1, progress);
  return { pos: { x: e.x, y: e.y + 1.1, z: e.z }, look: { x: c.x, y: focusY, z: c.z } };
}

export function shotFor(a, part, job, progress) {
  return part.inner && part.eye ? innerShot(a, part, job, progress) : partShot(a, part, job, progress);
}

export function partShot(a, part, job, progress) {
  if (!part.c) {
    part.c = centerOf(a, part.blocks);
    part.w = Math.max(...part.blocks.map(b => {
      const w = worldPos(a, b);
      return Math.abs(w.x - part.c.x) + Math.abs(w.z - part.c.z);
    })) || 4;
  }
  const c = part.c;
  const all = allCenter(a, job);
  let dx = c.x - all.x, dz = c.z - all.z;
  const len = Math.hypot(dx, dz);
  let ang = len > 1 ? Math.atan2(dz, dx) : job.yaw;
  ang += -0.35 + progress * 0.7;
  const w = part.w;
  const h = c.maxY - c.minY;
  const dist = Math.min(22, Math.max(7, w * 0.8 + h * 0.4 + 4));
  const focusY = c.minY + h * Math.min(1, progress + 0.15);
  const look = { x: c.x, y: focusY, z: c.z };
  const pos = { x: c.x + Math.cos(ang) * dist, y: focusY + dist * 0.55, z: c.z + Math.sin(ang) * dist };
  return { pos, look };
}

export function orbitShot(a, job, ang, lift, far) {
  const c = allCenter(a, job);
  const big = Math.max(a.data.size.x, a.data.size.z);
  const h = c.maxY - c.minY;
  const dist = Math.min(42, big * 0.9 + h * 0.5 + 8) * far;
  const look = { x: c.x, y: c.minY + h * 0.4, z: c.z };
  return { pos: { x: c.x + Math.cos(ang) * dist, y: c.minY + h * 0.3 + dist * lift, z: c.z + Math.sin(ang) * dist }, look };
}

export function tourOf(a, job) {
  const a0 = job.yaw + 0.6;
  return [
    Object.assign(orbitShot(a, job, a0, 0.5, 1), { secs: 2 }),
    Object.assign(orbitShot(a, job, a0 + Math.PI * 0.75, 0.35, 0.95), { secs: 4 }),
    Object.assign(orbitShot(a, job, a0 + Math.PI * 1.1, 0.75, 1.1), { secs: 2.5 })
  ];
}

export function playTrack(player, job) {
  if (job.t < job.nextCam) return false;
  const s = job.track.shift();
  if (!s) return true;
  shot(player, s.pos, s.look, ease(s.secs));
  job.nextCam = job.t + Math.round(s.secs * 20) + 3;
  return false;
}

export function runCine(player, job) {
  const a = standFor(job);
  if (!a) return stopJob(player);
  if (player.isSneaking && job.cam) {
    job.cam = false;
    camOff(player, job);
    job.kind = "instant";
    job.i = 0;
    return;
  }
  job.t++;
  if (job.cam) park(player, job);
  if (job.phase === "plan") {
    const s = planShot(a, job);
    if (job.t === 1) shot(player, s.pos, s.look);
    if (job.t === 2) {
      const dur = Math.max(2, (Math.min(50, job.queue.length) + 35) / 20);
      const c = allCenter(a, job);
      const pos = { x: s.pos.x, y: c.minY + (s.pos.y - c.minY) * 0.82, z: s.pos.z };
      shot(player, pos, s.look, linear(dur));
    }
    if (job.t < 15) return;
    const per = Math.max(1, Math.ceil(job.queue.length / 50));
    job.qi = placeSome(player, a, job.queue, job.qi || 0, per, job);
    if (job.qi >= job.queue.length) {
      job.phase = "hold";
      job.wait = job.t + 20;
    }
    return;
  }
  if (job.phase === "hold") {
    if (job.t < job.wait) return;
    job.phase = "part";
    job.part = -1;
    job.qi = 0;
    job.queue = [];
  }
  if (job.phase === "part") {
    if (job.queue.length && job.qi >= job.queue.length && job.t < job.wait) return;
    if (job.qi >= job.queue.length) {
      const cur = job.parts[job.part];
      if (cur && (job.retry || 0) < 2) {
        const again = cur.blocks.filter(b => missing(player, a, b));
        job.retry = (job.retry || 0) + 1;
        if (again.length) {
          job.queue = again;
          job.qi = 0;
          job.per = Math.max(1, Math.ceil(again.length / 20));
          return;
        }
      }
      job.retry = 0;
      job.part++;
      if (job.part >= job.parts.length) {
        job.phase = "tour";
        job.i = 0;
        job.passes = 0;
        job.track = tourOf(a, job);
        job.nextCam = job.t;
        playTrack(player, job);
        return;
      }
      job.queue = job.parts[job.part].blocks.slice();
      job.qi = 0;
      job.partT = job.t;
      job.per = Math.max(1, Math.ceil(job.queue.length / CINE_PLACE));
      job.move = job.part === 0 ? 18 : 14;
      const prev = job.parts[job.part - 1];
      if (job.parts[job.part].inner) job.move = prev && prev.inner ? 10 : 18;
      const s = shotFor(a, job.parts[job.part], job, 0);
      shot(player, s.pos, s.look, ease(job.move / 20));
      return;
    }
    const since = job.t - job.partT;
    if (since === job.move + 3) {
      const left = Math.max(1, Math.ceil((job.queue.length - job.qi) / job.per)) + 8;
      const s = shotFor(a, job.parts[job.part], job, 1);
      shot(player, s.pos, s.look, ease(left / 20));
    }
    if (since < job.move + 3) return;
    job.qi = placeSome(player, a, job.queue, job.qi, job.per, job);
    if (job.qi >= job.queue.length) job.wait = job.t + Math.max(6, job.move + 4 - since);
    return;
  }
  if (job.phase === "tour") {
    const done = finishPass(player, a, job);
    if (playTrack(player, job) && done) finished(player, job, a);
  }
}
