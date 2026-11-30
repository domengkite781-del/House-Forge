import { system, world } from "@minecraft/server";
import { LEAD } from "../leader.js";
import { barReach, setting } from "../modes.js";
import { MODE_KEY } from "../config.js";
import { jobs } from "../camera.js";
import { standHere } from "../standcache.js";
import { standBuild } from "../geometry.js";
import { buildName, placesFree } from "../menu.js";
import { countItem } from "../placing.js";
import { COUNTER_KEY, SHOW_PROG_KEY, itemOf, jobEnd, jobEndKind, jobLastFrac, jobStand, wholeProg, wholeScan } from "../progress.js";
import { iconPath } from "./icons.js";

export const HUD_TAG = "bplh:";
export const HUD_SEG = 80;
export const HUD_SLOTS = 9;
export const hudShown = new Set();
const hudClear = new Map();
const HUD_CLEAR_TICKS = 5;
export const hudLast = new Map();
export const toasts = new Map();
const TOAST_TICKS = 62;
const TOAST_OUT_AT = 8;
const toastNext = new Map();
export const cards = new Map();
const CARD_END = 275;
export function cardLead(age) {
  if (age < 22) return "I";
  if (age < 72) return "J";
  if (age < 206) return "H";
  if (age < 208) return "P";
  return "O";
}
export function showPackCard(player, line) {
  cards.set(player.id, { line, t0: -1, inFired: false, outFired: false });
}
const TOAST_ART = {
  ok: ["textures/bpl/i/tg0", "textures/bpl/i/gt0"],
  layer: ["textures/bpl/i/tg0", "textures/bpl/i/gl0"],
  left: ["textures/bpl/i/ty0", "textures/bpl/i/gw0"],
  gone: ["textures/bpl/i/tr0", "textures/bpl/i/gx0"],
  stock: ["textures/bpl/i/to0", "textures/bpl/i/gw0"],
  full: ["textures/bpl/i/tr0", "textures/bpl/i/gw0"]
};

export function showToast(player, kind, title, sub, blockId) {
  const art = TOAST_ART[kind];
  const icon = blockId ? iconPath(blockId) : art[1];
  const field = "textures/bpl/i/tc0" + art[0] + icon + title.slice(0, 30).padEnd(30, "~") + sub.slice(0, 40);
  const now = system.currentTick;
  if (cards.has(player.id)) {
    toastNext.set(player.id, field);
    return;
  }
  const old = toasts.get(player.id);
  if (old && now < old.until) {
    if (old.field !== field) toastNext.set(player.id, field);
    return;
  }
  startToast(player, field, now);
}

function startToast(player, field, now) {
  toasts.set(player.id, { start: now, until: now + TOAST_TICKS + 2, field, outPlayed: false, sent: false, fired: false });
  player.playSound("random.toast", { volume: 1 });
}

function toastFrame(player, toast, now) {
  if (toast.until - now <= TOAST_OUT_AT && !toast.outPlayed) {
    toast.outPlayed = true;
    player.playSound("bpl.toast.out", { volume: 1 });
  }
  return "B";
}
export const lastPlaced = new Map();
export const SLOT_BG = "textures/bpl/i/sa0";
export const SLOT_HOT = "textures/bpl/i/sb0";
export const SLOT_DONE = "textures/bpl/i/sd0";
export const SLOT_OVER = "textures/bpl/i/ov0";
export const SLOT_NIL = "textures/bpl/i/nil";
export const HOT_TICKS = 8;
export const IDLE_BACK = 40;
export const slideAt = new Map();
export const sliding = new Set();

export const LOOK_RANGE = 48;
export const LOOK_COS = 0.8;

export const COMPASS_STEP = 20;

function wrapDeg(a) {
  a = (a + 540) % 360;
  return a - 180;
}

export const STICK = 0.7;
export const lastBin = new Map();

function binOf(eye, yaw, half, x, y, z) {
  const dx = x + 0.5 - eye.x, dz = z + 0.5 - eye.z;
  return Math.round(wrapDeg(Math.atan2(-dx, dz) * 180 / Math.PI - yaw) / COMPASS_STEP) + half;
}

function placeItems(perItem, prev, taken, out, done) {
  const picks = [];
  for (const [id, counts] of perItem) {
    let best = -1, n = 0, tot = 0;
    for (let k = 0; k < counts.length; k++) {
      tot += counts[k];
      if (counts[k] > n) {
        best = k;
        n = counts[k];
      }
    }
    if (best < 0) continue;
    const p = prev.get(id);
    if (p !== undefined && counts[p] > 0 && counts[p] >= n * STICK) best = p;
    picks.push({ id, k: best, n: counts[best], tot });
  }
  picks.sort((p, q) => q.n - p.n || (p.id < q.id ? -1 : 1));
  for (const pk of picks) {
    let k = pk.k;
    for (let d = 1; taken[k] && d < HUD_SLOTS; d++) {
      if (pk.k - d >= 0 && !taken[pk.k - d]) k = pk.k - d;
      else if (pk.k + d < HUD_SLOTS && !taken[pk.k + d]) k = pk.k + d;
    }
    if (taken[k]) continue;
    taken[k] = true;
    out[k] = { id: pk.id, left: done ? 0 : pk.tot };
  }
}

function compassBins(player, e) {
  if (!e.miss) return null;
  const eye = player.getHeadLocation();
  const yaw = player.getRotation().y;
  const half = Math.floor(HUD_SLOTS / 2);
  const r2 = LOOK_RANGE * LOOK_RANGE;
  const recent = e.recent;
  const miss = new Map();
  for (const m of e.miss) {
    if (!m.it) continue;
    const dx = m.x + 0.5 - eye.x, dz = m.z + 0.5 - eye.z, dy = m.y + 0.5 - eye.y;
    if (dx * dx + dz * dz + dy * dy > r2) continue;
    if (recent && recent.has(m.x + "," + m.y + "," + m.z)) continue;
    const k = binOf(eye, yaw, half, m.x, m.y, m.z);
    if (k < 0 || k >= HUD_SLOTS) continue;
    let c = miss.get(m.it);
    if (!c) miss.set(m.it, c = new Array(HUD_SLOTS).fill(0));
    c[k] += m.c;
  }
  const doneMap = new Map();
  if (e.pts && e.all) {
    for (const id of e.all) {
      if (e.left.get(id) > 0) continue;
      for (const p of e.pts.get(id) || []) {
        const dx = p.x + 0.5 - eye.x, dz = p.z + 0.5 - eye.z, dy = p.y + 0.5 - eye.y;
        if (dx * dx + dz * dz + dy * dy > r2) continue;
        const k = binOf(eye, yaw, half, p.x, p.y, p.z);
        if (k < 0 || k >= HUD_SLOTS) continue;
        let c = doneMap.get(id);
        if (!c) doneMap.set(id, c = new Array(HUD_SLOTS).fill(0));
        c[k] += 1;
      }
    }
  }
  if (!miss.size && !doneMap.size) return null;
  let prev = lastBin.get(player.id);
  if (!prev) lastBin.set(player.id, prev = new Map());
  const out = new Array(HUD_SLOTS).fill(null);
  const taken = new Array(HUD_SLOTS).fill(false);
  placeItems(miss, prev, taken, out, false);
  placeItems(doneMap, prev, taken, out, true);
  prev.clear();
  out.forEach((r, k) => {
    if (r) prev.set(r.id, k);
  });
  return out;
}

function slotText(player, r, hotId, free) {
  if (!r) return SLOT_BG + " ".repeat(9) + SLOT_NIL + SLOT_NIL;
  const isDone = r.left <= 0;
  const bg = isDone ? SLOT_DONE : r.id === hotId ? SLOT_HOT : SLOT_BG;
  let cnt = String(r.left);
  if (!free && !isDone) {
    const both = countItem(player, r.id) + "/" + r.left;
    if (both.length <= 6) cnt = both;
  }
  cnt = cnt.slice(-6);
  const field = isDone ? " ".repeat(9) : " ".repeat(6 - cnt.length) + "§f" + cnt;
  return bg + field + iconPath(r.id) + (isDone ? SLOT_OVER : SLOT_NIL);
}

const jobScan = new Map();

function jobHot(player, e) {
  let js = jobScan.get(player.id);
  if (!js || js.e !== e) jobScan.set(player.id, js = { e, t: e.t, left: new Map(e.left), hot: null });
  if (js.t === e.t) return js.hot;
  let best = null, drop = 0;
  for (const [id, was] of js.left) {
    const d = was - (e.left.get(id) || 0);
    if (d > drop) {
      drop = d;
      best = id;
    }
  }
  js.t = e.t;
  js.left = new Map(e.left);
  js.hot = best;
  return best;
}

function animLive(job, now) {
  if (!job.live) {
    const rows = new Map(), left = new Map();
    let lo = Infinity, hi = -Infinity;
    for (const b of job.all) {
      const it = itemOf(b);
      if (!it) continue;
      const n = b.pairCost ?? 1;
      let row = rows.get(b.y);
      if (!row) rows.set(b.y, row = new Map());
      row.set(it, (row.get(it) || 0) + n);
      left.set(it, (left.get(it) || 0) + n);
      if (b.y < lo) lo = b.y;
      if (b.y > hi) hi = b.y;
    }
    job.live = { rows, left, need: new Map(left), lo, hi, next: lo, hot: null };
  }
  const live = job.live;
  const frac = Math.min(1, (now - job.animStart) / Math.max(1, job.animEnd - job.animStart));
  const upTo = live.lo + Math.floor(frac * (live.hi - live.lo + 1));
  for (; live.next < upTo; live.next++) {
    const row = live.rows.get(live.next);
    if (!row) continue;
    let most = 0;
    for (const [it, n] of row) {
      live.left.set(it, Math.max(0, live.left.get(it) - n));
      if (n > most) {
        most = n;
        live.hot = it;
      }
    }
  }
  return live;
}

function counterRows(player, stand) {
  const jobNow = jobs.get(player.id);
  const live = jobNow && jobNow.anim === true && jobNow.standId === stand.id ? animLive(jobNow, system.currentTick) : null;
  const scanned = wholeScan.get(stand.id);
  const e = live ? { left: live.left, all: live.left.keys(), need: live.need } : scanned;
  if (!e || !e.left || !e.all) return "";
  const lp = lastPlaced.get(player.id);
  const job = !!jobNow;
  const hotId = live ? live.hot : lp && system.currentTick - lp.t <= HOT_TICKS ? lp.it : job ? jobHot(player, e) : null;
  const free = placesFree(player);
  if (!job) jobScan.delete(player.id);
  const bins = job ? null : compassBins(player, e);
  if (bins) {
    sliding.delete(player.id);
    return bins.map(r => slotText(player, r, hotId, free)).join("");
  }
  const need = e.need || new Map();
  const byNeed = (p, q) => (need.get(q) || 0) - (need.get(p) || 0) || (p < q ? -1 : 1);
  const ids = [...e.all];
  const todo = ids.filter(id => e.left.get(id) > 0).sort(byNeed);
  const done = ids.filter(id => !(e.left.get(id) > 0)).sort(byNeed);
  const list = todo.map(id => ({ id, left: e.left.get(id) })).concat(done.map(id => ({ id, left: 0 })));
  if (!list.length) return "";
  const maxStart = Math.max(0, list.length - HUD_SLOTS);
  const hi = hotId ? list.findIndex(r => r.id === hotId) : -1;
  let cur = slideAt.get(player.id) ?? 0;
  let target = cur;
  if (hi >= 0 && (hi < cur || hi >= cur + HUD_SLOTS)) target = Math.max(0, Math.min(maxStart, hi - Math.floor(HUD_SLOTS / 2)));
  if (!job && (!lp || system.currentTick - lp.t > IDLE_BACK)) target = 0;
  target = Math.min(target, maxStart);
  if (cur !== target) {
    const d = target - cur;
    cur += Math.sign(d) * Math.max(1, Math.floor(Math.abs(d) / 4));
    sliding.add(player.id);
  } else sliding.delete(player.id);
  slideAt.set(player.id, cur);
  const shown = list.slice(cur, cur + HUD_SLOTS);
  let out = "";
  for (let i = 0; i < HUD_SLOTS; i++) out += slotText(player, shown[i], hotId, free);
  return out;
}

const HUD_EVERY = 5;

function hudText(player, now) {
  if (setting(player, SHOW_PROG_KEY, true) !== true) return null;
  const mode = setting(player, MODE_KEY, "none");
  if (jobs.get(player.id)?.kind === "instant") return null;
  if (mode !== "look" && mode !== "walk" && !jobs.has(player.id) && jobEndKind.get(player.id) === "instant") return null;
  if (mode !== "look" && mode !== "walk" && !jobs.has(player.id) && now - (jobEnd.get(player.id) ?? -1000) > 100) return null;
  const stand = jobStand(player) || standHere(player, barReach(player));
  if (!stand) return null;
  let wp = wholeProg.get(player.id);
  if (wp && (wp.stand !== stand.id || now - wp.t > 200)) wp = null;
  const job = jobs.get(player.id);
  const lastEnd = jobEnd.get(player.id) ?? -1000;
  if (!job && wp && now - lastEnd <= 100 && wp.t < lastEnd) {
    const lf = jobLastFrac.get(player.id);
    if (lf !== undefined) wp = Object.assign({}, wp, { pct: lf });
  }
  let frac = wp ? wp.pct : null;
  if (job && job.standId === stand.id && (job.kind === "instant" || job.kind === "layers")) {
    const tot = job.all.length || 1;
    frac = job.anim === true ? Math.min(1, (now - job.animStart) / Math.max(1, job.animEnd - job.animStart)) : job.bulkDone || job.passes > 0 || job.verify ? 1 : job.bulkFrac !== undefined ? job.bulkFrac : Math.min(1, job.i / tot);
    jobLastFrac.set(player.id, frac);
    if (!wp) {
      const ja = standBuild(stand);
      if (!ja) return null;
      wp = { name: buildName(ja.build.item), lbl: "" };
    }
  }
  if (!wp || frac === null) return null;
  const pct = Math.floor(frac * 100);
  const on = Math.max(0, Math.min(HUD_SEG, Math.floor(frac * HUD_SEG)));
  let name = wp.name + "  \u00a76" + pct + "%";
  if (wp.lbl) name += "  \u00a7e" + wp.lbl;
  const sub = setting(player, COUNTER_KEY, true) === true ? counterRows(player, stand) : "";
  return { title: (pct + "%").padStart(4, " ") + "x".repeat(on) + ".".repeat(HUD_SEG - on) + name, sub };
}

system.runInterval(() => {
  if (!LEAD) return;
  const now = system.currentTick;
  for (const player of world.getPlayers()) {
    try {
      let toast = toasts.get(player.id);
      if (toast && now >= toast.until) {
        toasts.delete(player.id);
        toast = null;
        const queued = toastNext.get(player.id);
        if (queued) {
          toastNext.delete(player.id);
          startToast(player, queued, now);
          toast = toasts.get(player.id);
        }
      }
      if (toast && toast.sent && !toast.fired) {
        toast.fired = true;
        player.onScreenDisplay.setActionBar("bplt");
      }
      let card = cards.get(player.id);
      if (card && card.t0 >= 0 && now - card.t0 >= CARD_END) {
        cards.delete(player.id);
        card = null;
        const queued = toastNext.get(player.id);
        if (queued) {
          toastNext.delete(player.id);
          startToast(player, queued, now);
          toast = toasts.get(player.id);
        }
      }
      if (card && card.t0 < 0 && !toast) {
        card.t0 = now;
        player.playSound("random.toast", { volume: 1 });
      }
      const live = card && card.t0 >= 0 ? card : null;
      const age = live ? now - live.t0 : 0;
      if (live && age >= 1 && !live.inFired) {
        live.inFired = true;
        player.onScreenDisplay.setActionBar("bplt");
      }
      if (live && age >= 207 && !live.outFired) {
        live.outFired = true;
        player.onScreenDisplay.setActionBar("bplt");
        player.playSound("bpl.toast.out", { volume: 1 });
      }
      if (!toast && !live && !jobs.has(player.id) && now % HUD_EVERY !== 0 && !(hudClear.get(player.id) > 0)) continue;
      const text = hudText(player, now);
      if (text || toast || live) {
        const rows = text && text.sub ? text.sub : toast || live ? (SLOT_NIL + " ".repeat(9) + SLOT_NIL + SLOT_NIL).repeat(HUD_SLOTS) : "";
        const lead = live ? cardLead(age) : toast ? (toastFrame(player, toast, now) && text ? "B" : "C") : "z";
        const sub = live ? lead + rows + live.line : toast ? lead + rows + toast.field : lead + rows;
        const title = text ? HUD_TAG + text.title : HUD_TAG;
        const key = title + "|" + sub;
        const last = hudLast.get(player.id);
        if (last && last.key === key && now - last.t < 20 && hudShown.has(player.id)) continue;
        hudLast.set(player.id, { key, t: now });
        player.onScreenDisplay.setTitle(title, { subtitle: sub, fadeInDuration: 0, stayDuration: 60, fadeOutDuration: 0 });
        if (toast) toast.sent = true;
        hudShown.add(player.id);
      } else {
        if (hudShown.delete(player.id)) hudClear.set(player.id, HUD_CLEAR_TICKS);
        const clear = hudClear.get(player.id) ?? 0;
        if (clear > 0) {
          hudClear.set(player.id, clear - 1);
          player.onScreenDisplay.setTitle(HUD_TAG, { subtitle: "h", fadeInDuration: 0, stayDuration: 1, fadeOutDuration: 0 });
        }
      }
    } catch (e) {}
  }
}, 1);
