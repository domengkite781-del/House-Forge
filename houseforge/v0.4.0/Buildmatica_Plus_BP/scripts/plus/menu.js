import { ActionFormData, FormCancelationReason } from "@minecraft/server-ui";
import * as mc from "@minecraft/server";
import { CommandPermissionLevel, CustomCommandStatus, EquipmentSlot, GameMode, system, world } from "@minecraft/server";
import { BUILD_NAMES, BUILD_ORDER, PARTS } from "./info.js";
import { OPACITY, STAND_DEF, buildCode, cornerOffset, farBuildText, farStand, makeAnchor, sameBlock, saveStand, standState, standsNear } from "./stands.js";
import { blocksOf, buildOf, candidates, equipped, handCache, handItem, startScan } from "./structures.js";
import { LEAD, asLeader } from "./leader.js";
import { areaClearAll } from "./areas.js";
import { COUNTER_KEY, LAYER_PROG_KEY, MARK_KEY, MARK_STYLES, SHOW_PROG_KEY, hasBuild, layerAreas, markStyle, progressText, startClear, tapped, tappedStand } from "./progress.js";
import { fromWorld, standBuild, toWorld } from "./geometry.js";
import { blockArt, blockLabel, needCache, openNeed, startJob, stopJob, tell } from "./jobs.js";
import { autoPartsOn } from "./parts.js";
import { AUTO_PARTS_KEY, AUTO_STAND_KEY, FREE_KEY, GRID_KEY, MODE_KEY, RUN_EVERY, SCAN } from "./config.js";
import { TIERS, applyTier, currentTier, gridOn } from "./perf.js";
import { giveStick, isPlacer } from "./placer.js";
import { WALK_RANGES, WALK_RANGE_KEY, canPrint, printFor, setSetting, setting, walkRange } from "./modes.js";
import { jobs, nearestStand } from "./camera.js";
import { runUndo, startUndo, undoStand } from "./undo.js";
import { REPORT_ROWS, REPORT_TRIES, allShown, getReport, reportMissing, reportPlaced, setAllShown, teleportTo, toggleShow, tryAgain } from "./report.js";
import { iconPath } from "./ui/icons.js";
import { standHere } from "./standcache.js";
import { buildExists } from "./buildlist.js";
import { AUTO_LAYER_KEY, CHEST_KEY, NEED_SLOT_KEY, SHULK_KEY, SKIP_DECOR_KEY, nearCache } from "./placing.js";
import { runCine } from "./cinematic.js";
import { runInstant, runLayers } from "./autobuild.js";
import { packCount } from "./packs.js";
import { canEdit, ownerName } from "./access.js";
import { RULES, isOperator, ruleLets, ruleOn, toggleRule } from "./rules.js";

export const freshOpen = new Set();

export function freshMenu(player, note, page) {
  freshOpen.add(player.id);
  try {
    player.playSound("random.chestopen", { volume: 0.6, pitch: 1 });
  } catch (e) {}
  openMenu(player, note, page).catch(menuError);
}

export function menuError(e) {}

export const formGen = new Map();
export const formOpen = new Set();

export const formAsked = new Map();

export async function showForm(player, form) {
  const gen = (formGen.get(player.id) || 0) + 1;
  formGen.set(player.id, gen);
  formAsked.delete(player.id);
  let busy = 0;
  for (let i = 0; i < 200; i++) {
    if (formGen.get(player.id) !== gen) return { canceled: true };
    formOpen.add(player.id);
    let res;
    const t0 = Date.now();
    try {
      res = await form.show(player);
    } finally {
      formOpen.delete(player.id);
    }
    if (res.cancelationReason !== FormCancelationReason.UserBusy) {
      if (!res.canceled) formAsked.set(player.id, Date.now());
      return res;
    }
    busy++;
    await new Promise(r => system.runTimeout(r, 1));
  }
  return { canceled: true };
}

export async function openRules(player, fromMenu) {
  const form = new ActionFormData();
  form.title("vxp:bop:").body("");
  for (const r of RULES) form.button(r.key[0].toUpperCase() + (ruleOn(r.key) ? "1" : "0"));
  const res = await showForm(player, form);
  if (res.canceled || res.selection === undefined) return fromMenu ? openMenu(player) : undefined;
  if (isOperator(player)) toggleRule(RULES[res.selection].key);
  return openRules(player, fromMenu);
}

export const TAB_KEY = "bmp:tab";
export const TABS = [
  { key: "mode", name: "Mode", head: "PLUS", icon: "textures/items/iron_pickaxe" },
  { key: "build", name: "Place", head: "PLACE", icon: "textures/items/armor_stand" },
  { key: "look", name: "Look", head: "LOOK", icon: "textures/items/spyglass" },
  { key: "settings", name: "", head: "SETTINGS", icon: "textures/ui/settings_glyph_color_2x", gear: true }
];
export const MODES = [
  { key: "look", name: "Look", sub: "Place the block\nyou look at", icon: "textures/items/spyglass" },
  { key: "walk", name: "Walk", sub: "Fill the build\naround you", icon: "textures/items/iron_boots" },
  { key: "instant", name: "Instant", sub: "Place the whole\nbuild at once", icon: "textures/items/nether_star" }
];
export const UI = "textures/holo/ui/";
export const PLACE_BUTTONS = [
  ["Down§q§6", "layer:-1"], ["Up§q§7", "layer:1"],
  ["All§q§8", "lmode:-1"], ["One§q§9", "lmode:0"], ["Below§q§f", "lmode:1"], ["Above§q§i", "lmode:2"],
  ["Left§q§j", "turn:3"], ["Right§q§m", "turn:1"],
  ["Down§q§n", "lift:-1"], ["Up§q§u", "lift:1"],
  ["Left§q§x", "rel:3"], ["Far§q§y", "rel:0"], ["Near§q§z", "rel:2"], ["Right§q§0", "rel:1"]
];
export const FACING = [[0, 1], [-1, 0], [0, -1], [1, 0]];
export const LAYER_MODES = ["Only layer", "Layer and below", "Layer and above"];

const resetFor = new Map();

function chunkClearNow(p, everything) {
  const n = areaClearAll(everything);
  layerAreas.clear();
  const msg = everything ? "§6Buildmatica Plus§7: §fEvery ticking area in the world was removed." : "§6Buildmatica Plus§7: §fRemoved " + n + (n === 1 ? " ticking area." : " ticking areas.");
  if (p) tell(p, msg);
}

function undoScope(stand) {
  const a = stand ? standBuild(stand) : null;
  if (!a || a.layer < 0) {
    return { button: "Undo Build", title: "Remove the build?", yes: "Remove the build", lines: ["The whole build will be removed.", "To remove one layer, use Place.", "Blocks you changed yourself stay."] };
  }
  const n = a.layer + 1, top = a.data.size.y;
  const tail = ["Change the layer in the Place tab.", "Blocks you changed yourself stay."];
  if (a.lm === 1) return { button: "Undo Layers 1-" + n, title: "Remove these layers?", yes: "Remove the layers", lines: ["Layers 1 to " + n + " will be removed.", ...tail] };
  if (a.lm === 2) return { button: "Undo Layers " + n + "+", title: "Remove these layers?", yes: "Remove the layers", lines: ["Layers " + n + " to " + top + " will be removed.", ...tail] };
  return { button: "Undo Layer " + n, title: "Remove this layer?", yes: "Remove the layer", lines: ["Only layer " + n + " will be removed.", ...tail] };
}

export function layerMode(st) {
  return st.ly < 0 ? -1 : st.lm || 0;
}

export function standInfo(st) {
  return "Turn: " + st.rot * 90 + "   Height: " + (st.y > 0 ? "+" : "") + st.y +
    "\nLayer: " + (st.ly < 0 ? "All layers" : LAYER_MODES[st.lm || 0] + " " + (st.ly + 1));
}

function lockInfo(stand) {
  const st = standState(stand);
  const item = handItem(stand) || st.b;
  return (item ? pickName(item) + "\n" : "") + "Owner: " + ownerName(st.own) + "\nLayer: " + (st.ly < 0 ? "All layers" : LAYER_MODES[st.lm || 0] + " " + (st.ly + 1));
}

export function itemIcon(id) {
  return "textures/bmp/" + id.replace(/^minecraft:/, "").replace(/:/g, "_");
}

export function buildName(id) {
  return BUILD_NAMES[id] || itemName(id);
}

export function itemName(id) {
  return id.replace(/^minecraft:/, "").split(/[_:.]/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

function groupHead(id) {
  const me = PARTS[id];
  if (!me) return id;
  let head = id, low = me.no ?? 0;
  for (const other of candidates ?? []) {
    const p = PARTS[other];
    if (p && p.g === me.g && (p.no ?? 0) < low) {
      low = p.no ?? 0;
      head = other;
    }
  }
  return head;
}

export function pickList() {
  const seen = new Set(), out = [];
  for (const id of candidates ?? []) {
    const head = groupHead(id);
    if (seen.has(head)) continue;
    seen.add(head);
    out.push(head);
  }
  return out;
}

export function pickName(id) {
  const name = buildName(id);
  return PARTS[id] ? name.replace(/\s*[-(]?\s*part\s*\d+\)?\s*$/i, "") || name : name;
}

export function setStandBuild(player, stand, item) {
  if (PARTS[item]) {
    const cur = handItem(stand) || standState(stand).b;
    if (cur && PARTS[cur] && PARTS[cur].g === PARTS[item].g) return "This build is already on the stand.";
  }
  const st = standState(stand);
  const hand = handItem(stand);
  if (hand === item || (!hand && st.b === item)) return "This build is already on the stand.";
  st.hid = false;
  if (hand) {
    try {
      stand.runCommand("replaceitem entity @s slot.weapon.mainhand 0 air");
    } catch (e) {}
    if (player.getGameMode() !== GameMode.Creative && st.gift !== hand) {
      try {
        player.runCommand("give @s " + hand);
      } catch (e) {}
    }
    st.gift = null;
    handCache.delete(stand.id);
  }
  if (item) {
    let gift = player.getGameMode() === GameMode.Creative;
    if (!gift) {
      let had = false;
      try {
        had = player.runCommand("clear @s " + item + " 0 1").successCount > 0;
      } catch (e) {}
      gift = !had;
    }
    try {
      stand.runCommand("replaceitem entity @s slot.weapon.mainhand 0 " + item);
      handCache.set(stand.id, { item, t: system.currentTick });
      st.gift = gift ? item : null;
    } catch (e) {}
  }
  if (item && (!st.own || (!hand && !st.b))) st.own = player.id;
  st.b = item;
  st.ly = -1;
  st.noAuto = false;
  saveStand(stand, st);
  return item ? "Build changed to " + buildName(item) + "." : "The build was removed from the stand.";
}

export function centerStand(stand) {
  const st = standState(stand);
  const build = buildOf(stand);
  const data = build ? blocksOf(build) : null;
  if (!data) return "The build is still loading. Try again in a moment.";
  if (st.c) return "The stand is already in the middle of the build.";
  const corner = cornerOffset(data, st.rot);
  const dx = Math.round(corner.x + data.cx), dz = Math.round(corner.z + data.cz);
  const l = stand.location;
  try {
    stand.teleport({ x: l.x + dx, y: l.y, z: l.z + dz });
  } catch (e) {
    return "Could not move the stand there.";
  }
  st.c = true;
  st.hid = false;
  saveStand(stand, st);
  return null;
}

export function standAction(player, stand, act) {
  const st = standState(stand);
  const build = buildOf(stand);
  const data = build ? blocksOf(build) : null;
  const top = data ? data.size.y - 1 : 1023;
  const [kind, a, b] = act.split(":");
  if (kind === "showhide") {
    st.hid = !st.hid;
    st.noAuto = !st.hid;
    saveStand(stand, st);
    return;
  }
  st.hid = false;
  if (kind === "turn") st.rot = (st.rot + Number(a)) % 4;
  else if (kind === "rel") {
    const face = ((Math.round(player.getRotation().y / 90) % 4) + 4) % 4;
    const [dx, dz] = FACING[(face + Number(a)) % 4];
    st.mx += dx;
    st.mz += dz;
  } else if (kind === "move") {
    st.mx += Number(a);
    st.mz += Number(b);
  } else if (kind === "lift") st.y += Number(a);
  else if (kind === "layer") st.ly = Math.max(0, Math.min(top, (st.ly < 0 ? 0 : st.ly) + Number(a)));
  else if (kind === "onelayer") st.ly = st.ly < 0 ? 0 : -1;
  else if (kind === "prevbuild" || kind === "nextbuild") {
    const list = pickList();
    if (!list.length) return;
    const cur = groupHead(handItem(stand) || st.b);
    const i = list.indexOf(cur);
    const step = kind === "nextbuild" ? 1 : -1;
    const next = list[((i < 0 ? (step > 0 ? -1 : 0) : i) + step + list.length) % list.length];
    setStandBuild(player, stand, next);
    return;
  }
  else if (kind === "lmode") {
    const m = Number(a);
    if (m < 0) st.ly = -1;
    else {
      const was = st.lm || 0;
      st.lm = m;
      if (st.ly < 0) st.ly = m === 2 ? top : 0;
      else if (m === 2 && was !== 2) st.ly = top;
      else if (m !== 2 && was === 2) st.ly = 0;
    }
  }
  else if (kind === "op") st.op = Math.max(0, Math.min(OPACITY.length - 1, (st.op ?? 8) + Number(a)));
  else if (kind === "grid") st.grid = st.grid === false;
  else if (kind === "autohide") st.ah = st.ah === false;
  else if (kind === "center") st.c = !st.c;
  else if (kind === "reset") Object.assign(st, STAND_DEF, { b: st.b, noAuto: false });
  saveStand(stand, st);
}

export const sneakTurnAt = new Map();

function denyEdit(player) {
  try {
    player.playSound("note.bass", { volume: 0.8, pitch: 0.8 });
  } catch (e) {}
}

world.beforeEvents.playerInteractWithEntity.subscribe(ev => {
  if (!LEAD) return;
  const stand = ev.target;
  const player = ev.player;
  if (!stand || stand.typeId !== "minecraft:armor_stand" || !player.isSneaking) return;
  if (!hasBuild.get(stand.id)) return;
  ev.cancel = true;
  if (!canEdit(player, stand)) {
    system.run(() => denyEdit(player));
    return;
  }
  const now = system.currentTick;
  if (now - (sneakTurnAt.get(player.id) ?? -99) < 6) return;
  sneakTurnAt.set(player.id, now);
  system.run(() => {
    if (stand.isValid) standAction(player, stand, "turn:1");
  });
});

world.afterEvents.itemUse.subscribe(ev => {
  if (!LEAD) return;
  if (ev.itemStack?.typeId !== "minecraft:stick" || isPlacer(ev.itemStack)) return;
  const player = ev.source;
  if (formOpen.has(player.id)) return;
  system.run(() => freshMenu(player));
});

world.afterEvents.playerBreakBlock.subscribe(ev => {
  if (!LEAD) return;
  const pos = ev.block.location;
  const dim = ev.block.dimension;
  system.run(() => {
    try {
      for (const stand of standsNear(dim, pos, 256)) {
        const sst = standState(stand);
        if (!sst.hid) continue;
        const a = standBuild(stand);
        if (!a) continue;
        let b = fromWorld(a, pos.x, pos.y, pos.z);
        if (!b || !b.p) continue;
        sst.hid = false;
        saveStand(stand, sst);
        return;
      }
    } catch (e) {}
  });
});

export let doneBusy = false, doneAt = 0;

export function* doneJob() {
  for (const player of world.getPlayers()) {
    for (const stand of standsNear(player.dimension, player.location, 256)) {
      const st = standState(stand);
      if (st.hid || st.noAuto) continue;
      const a = standBuild(stand);
      if (!a) continue;
      const dim = stand.dimension;
      let n = 0, missing = 0;
      for (const b of a.data.list) {
        if (b.second) continue;
        try {
          const blk = dim.getBlock(toWorld(a, b));
          if (!blk || !sameBlock(blk.typeId, b.p.type.id)) missing++;
        } catch (e) {
          missing++;
        }
        if (missing) break;
        if (++n % 300 === 0) yield;
      }
      if (missing || !stand.isValid) continue;
      st.hid = true;
      saveStand(stand, st);
      tell(player, "Build complete. The blueprint is hidden.");
    }
    yield;
  }
  doneBusy = false;
}

system.runInterval(() => {
  if (!LEAD) return;
  if (doneBusy && system.currentTick - doneAt < 600) return;
  doneBusy = true;
  doneAt = system.currentTick;
  system.runJob(doneJob());
}, 100);

export const OLD_PLACE = "bmp:gp";
export const OLD_PENDING = "bmp:gpp";
export const WIPE_MS = 30;

export function* wipeBox(dim, box) {
  const air = mc.BlockPermutation.resolve("minecraft:air");
  const y0 = Math.max(box.y0, dim.heightRange.min), y1 = Math.min(box.y1, dim.heightRange.max - 1);
  let t0 = Date.now(), n = 0;
  for (let x = box.x0; x <= box.x1; x++) {
    for (let z = box.z0; z <= box.z1; z++) {
      for (let y = y0; y <= y1; y++) {
        try {
          const blk = dim.getBlock({ x, y, z });
          if (blk && blk.typeId.startsWith("bmg:")) blk.setPermutation(air);
        } catch (e) {}
        if ((++n & 63) === 0 && Date.now() - t0 > WIPE_MS) {
          yield;
          t0 = Date.now();
        }
      }
    }
  }
}

export function oldPlaceBox(p, data) {
  const a = { data, rot: p.rot, bx: p.bx, by: p.by, bz: p.bz };
  const sx = data.size.x, sz = data.size.z;
  const pts = [[0, 0], [sx - 1, 0], [0, sz - 1], [sx - 1, sz - 1]].map(([x, z]) => toWorld(a, { x, y: 0, z }));
  return {
    x0: Math.min(...pts.map(q => q.x)) - 8, x1: Math.max(...pts.map(q => q.x)) + 8,
    y0: p.by - 16, y1: p.by + data.size.y + 16,
    z0: Math.min(...pts.map(q => q.z)) - 8, z1: Math.max(...pts.map(q => q.z)) + 8
  };
}

system.runInterval(() => {
  if (!LEAD) return;
  for (const player of world.getAllPlayers()) {
    let near = [];
    try {
      near = standsNear(player.dimension, player.location, 96);
    } catch (e) {}
    for (const stand of near) {
      try {
        const raw = stand.getDynamicProperty(OLD_PLACE);
        if (typeof raw !== "string") continue;
        if (raw !== "none") {
          const p = JSON.parse(raw);
          const data = blocksOf(p.build);
          if (!data) continue;
          system.runJob(wipeBox(stand.dimension, oldPlaceBox(p, data)));
        }
        stand.setDynamicProperty(OLD_PLACE, undefined);
        stand.setDynamicProperty(OLD_PENDING, undefined);
      } catch (e) {}
    }
  }
}, 100);

export function clearNear(player) {
  const dim = player.dimension;
  const loc = player.location;
  let locked = 0;
  for (const stand of standsNear(dim, loc, SCAN)) {
    if (buildOf(stand) && !canEdit(player, stand)) {
      locked++;
      continue;
    }
    const st = standState(stand);
    st.hid = true;
    saveStand(stand, st);
    standBuild(stand);
  }
  if (locked) {
    tell(player, "You can't access this build.");
    return;
  }
  const px = Math.floor(loc.x), py = Math.floor(loc.y), pz = Math.floor(loc.z);
  system.runJob(wipeBox(dim, { x0: px - 48, x1: px + 48, y0: py - 48, y1: py + 128, z0: pz - 48, z1: pz + 48 }));
  tell(player, "Hologram cleared.");
}

export const GUIDE = [
  "1. Put a builds pack on an armor stand so the hologram shows.",
  "2. Right-click the armor stand (or type /plus) and pick a mode.",
  "Look: look at a hologram block to place it.",
  "Walk: walk near the hologram and it fills in.",
  "Instant: the whole build is placed at once.",
  "Layers: the build builds itself one layer at a time.",
  "3. Place tab: turn, move, height and layer. Blocks are placed right where the hologram is.",
  "",
  "In survival the blocks come from your inventory. In creative they are free."
].join("\n");

export function placesFree(player) {
  return player.getGameMode() === GameMode.Creative || (setting(player, FREE_KEY, false) === true && ruleOn("free"));
}

export function jobStatus(player) {
  const job = jobs.get(player.id);
  if (!job) return null;
  const total = job.all.length || 1;
  if (job.kind === "cine") {
    const done = job.phase === "tour" ? 100 : job.phase === "part" ? Math.floor(((job.part + job.qi / Math.max(1, job.queue.length)) / Math.max(1, job.parts.length)) * 90) + 10 : 5;
    return { name: "Cinematic", pct: Math.min(100, done) };
  }
  if (job.kind === "undo") return { name: "Undo", pct: job.snap ? Math.floor((job.ti / Math.max(1, job.snap.tiles.length)) * 100) : job.preparing || !total ? 0 : Math.min(100, Math.floor((job.i / total) * 100)) };
  if (job.kind === "layers") return { name: "Layers", pct: Math.min(100, Math.floor((job.i / total) * 100)) };
  return { name: "Instant", pct: Math.min(100, Math.floor(((job.passes * total + job.i) / (2 * total)) * 100)) };
}

const useAsk = new Map();

export async function openMenu(player, note, page) {
  const tab = TABS.find(t => t.key === setting(player, TAB_KEY, "mode")) || TABS[0];
  const mode = setting(player, MODE_KEY, "none");
  const creative = player.getGameMode() === GameMode.Creative;
  const acts = [];
  const form = new ActionFormData();
  const add = (text, act, icon) => {
    if (icon) form.button(text, icon);
    else form.button(text);
    acts.push(act);
  };
  const card = (title, sub, mini, act, icon) => add(title + "\n§8" + sub + "§q§w" + mini, act, icon);
  for (const t of TABS) add(t.name + (t.gear ? "§u§g" : "§q§t") + (t.key === tab.key ? "§q§s" : ""), "tab:" + t.key, t.icon);
  let head = tab.head;
  let fixed = false;
  let picks = false;
  let inUse = "";
  let body = note;
  let cfBack = "back";
  let lock = "";
  const row = (title, desc, on, act, icon) => add("§l" + title + "§r\n§7" + desc + "§q§y" + (on ? "§q§a" : "§q§o"), act, icon);
  const confirmBox = (item, title, lines, yes, act, green, name, no) => {
    add("§y§p", "none", item && buildExists(item) ? itemIcon(item) : "textures/items/armor_stand");
    add(title + "§y§t", "none");
    add((name || (item ? buildName(item) : "")) + "§y§n", "none");
    add("§f" + lines.join("\n§r") + "§y§b", "none");
    add((no || "Cancel") + "§y§0", cfBack);
    add(yes + (green ? "§y§2" : "§y§1"), act);
    fixed = "cf:";
    head = title;
    body = "";
  };
  if (tab.key === "mode" && page === "need") {
    head = "BLOCKS YOU NEED";
    body = "";
    add("Back§q§c", "back");
    const res = needCache.get(player.id);
    if (!res) add("Counting blocks...§u§n", "none");
    else {
      const placedAll = res.cells - res.left;
      const pct = res.cells ? Math.floor((placedAll / res.cells) * 100) : 0;
      add("This shows how many blocks of the build are placed and how many are still left to place.§u§n", "none");
      add("Progress " + pct + "%%§q§p", "none", "textures/holo/ui/bar_" + Math.max(0, Math.min(20, Math.round(pct / 5))));
      add("§l" + buildName(res.item) + "§r\n§7Placed §a" + placedAll + "§7 / " + res.cells + "\n" + (res.left === 0 ? "§aThis build is done" : "§7Need §c" + res.left) + "§u§n", "none");
      res.rows.slice(0, 80).forEach(r => {
        const placed = r.total - r.todo;
        add(blockLabel(r.id) + (r.todo === 0 ? "\n§aCompleted" : "\n§7Placed §a" + placed + "§7 / " + r.total + "\n§7Need §c" + r.todo) + "§u§m", "none", blockArt(r.id));
      });
    }
  } else if (page === "report") {
    const rep = getReport(player);
    if (!rep) return openMenu(player);
    const missing = reportMissing(rep), placedN = reportPlaced(rep);
    const last = rep.tries >= REPORT_TRIES;
    const rows = rep.items.slice(0, REPORT_ROWS);
    const more = rep.items.length - rows.length;
    const title = last ? "Cannot be placed" : rep.tries === 1 ? missing + (missing === 1 ? " block" : " blocks") + " not placed" : missing + " still missing";
    const moreText = more > 0 ? " +" + more + " more" : "";
    const subMax = 36 - moreText.length;
    const subText = last ? "Please place them by hand." : rep.where;
    const sub = (subText.length > subMax ? subText.slice(0, subMax - 3).trimEnd() + "..." : subText) + moreText;
    add("§w§i", "none", "textures/bpl/ui/report/" + (last ? "rp_head_x" : rep.tries === 1 ? "rp_head_r" : "rp_head_y"));
    add(title + "§w§t", "none");
    add(sub + "§w§s", "none");
    add("§w§b", "none", "textures/bpl/ui/report/rp_bar_" + Math.floor((placedN / Math.max(1, placedN + missing)) * 20));
    add(placedN + "§w§1", "none");
    add(missing + "§w§2", "none");
    add(rep.tries + " / " + REPORT_TRIES + "§w§3", "none");
    rows.forEach((it, i) => {
      const c = "§z§" + "abcde"[i] + "§";
      const known = it.reason !== "Could not be placed";
      const w = it.cells[0].w;
      add(c + (known ? "i" : "j"), "none", iconPath(it.icon));
      add(it.label + " §6x" + it.cells.length + c + "n", "none");
      add(w.x + " " + w.y + " " + w.z + c + "c", "none");
      add(it.reason + c + (known ? "r" : "y"), "none");
      add(c + (rep.showing.has(it.id) ? "o" : "s"), "rp:show:" + i);
      if (creative) add(c + "t", "rp:tp:" + i);
    });
    if (last) add("§w§d", "rp:close");
    else {
      add("§w§c", "rp:close");
      add(allShown(rep) ? "§w§f" : "§w§e", allShown(rep) ? "rp:hideall" : "rp:showall");
      add("§w§g", "rp:again");
    }
    fixed = "rp:|n" + rows.length + "|";
    head = "REPORT";
    body = "";
  } else if (page === "chunks" || page === "chunkall") {
    cfBack = "close";
    if (page === "chunks") confirmBox(null, "Clear the chunks?", ["Removes the chunks Plus keeps loaded.", "Builds near you load them again."], "Clear the chunks", "chunk_yes", false, "Buildmatica Plus");
    else confirmBox(null, "Clear every chunk?", ["Removes every ticking area in the", "world, also from other addons.", "This cannot be undone."], "Clear every chunk", "chunk_all_yes", false, "Buildmatica Plus");
  } else if (tab.key === "look" && page === "reset") {
    let rs;
    try {
      rs = world.getEntity(resetFor.get(player.id));
    } catch (e) {}
    const ra = rs && rs.isValid ? standBuild(rs) : null;
    if (!ra) return openMenu(player);
    acts.standId = rs.id;
    confirmBox(ra.build.item, "Reset the stand?", ["Turn, height and layer go back to", "their first values.", "The placed blocks stay."], "Reset the stand", "stand:reset");
  } else if (page === "useask") {
    const ask = useAsk.get(player.id);
    if (!ask) return openMenu(player);
    acts.standId = ask.standId;
    cfBack = "here:" + ask.item;
    confirmBox(ask.item, "Use this build", ["Change the build on this stand,", "or get a stick to place it", "somewhere else."], "Change build", "pick:" + ask.item, true, buildName(ask.item), "Get stick");
  } else if (tab.key === "mode" && page === "clear") {
    const cs = nearestStand(player);
    const ca = cs ? standBuild(cs) : null;
    if (ca) {
      confirmBox(ca.build.item, "Clear the area?", ["Everything inside the grid box", "will be removed.", "Ghost blocks stay."], "Clear the area", "clear_yes");
    } else {
      head = "CLEAR AREA";
      add("Back§q§c", "back");
      add((body || "There is no build near you.") + "§u§n", "none");
      body = "";
    }
  } else if (tab.key === "mode" && page === "undo") {
    const ust = undoStand(player);
    const ua = ust ? standBuild(ust) : null;
    if (ua) {
      const scope = undoScope(ust);
      const lines = scope.lines.slice();
      if (!creative) lines.splice(1, 0, "The blocks come back to you.");
      confirmBox(ua.build.item, scope.title, lines, scope.yes, "undo_yes");
    } else {
      head = "UNDO BUILD";
      add("Back§q§c", "back");
      add((body || "There is no build to undo.\n§7Place a build with Instant or Layers first.") + "§u§n", "none");
      body = "";
    }
  } else if (tab.key === "mode") {
    const run = jobStatus(player);
    const off = mode !== "look" && mode !== "walk";
    if (!ruleLets(player, "instant")) lock += "|noi|";
    if (!ruleLets(player, "layers")) lock += "|nol|";
    const lockStand = nearestStand(player);
    if (lockStand && !canEdit(player, lockStand)) {
      lock += "|lock|";
      body = body || lockInfo(lockStand);
    }
    body = body || (run ? run.name + " is building the nearest build." : off ? "Off: no blocks are placed." :
      mode === "look" ? "Look: blocks are placed where you look." : "Walk: blocks are placed around you.") +
      (creative ? "" : placesFree(player) ? "\nFree blocks: you do not need the blocks." : "\nBlocks come from your inventory.");
    const pst = standHere(player) || nearestStand(player);
    const placed = !run && !!(pst && standBuild(pst));
    add("Off§m§0" + (off ? "§q§b" : ""), "mode:off", "textures/blocks/barrier");
    add("Look§m§1" + (mode === "look" ? "§q§b" : ""), "mode:look", "textures/items/spyglass");
    add("Walk§m§2" + (mode === "walk" ? "§q§b" : ""), "mode:walk", "textures/items/iron_boots");
    add("Instant§m§3", "mode:instant", "textures/items/nether_star");
    add("Layers§m§8", "mode:layers", "textures/items/brick");
    if (run) {
      add(run.name + " " + run.pct + "%§m§7", "none", "textures/holo/ui/bar_" + Math.max(0, Math.min(20, Math.round(run.pct / 5))));
      add("Stop§m§6", "stop");
    } else {
      const walking = mode === "walk";
      const showNeed = !creative && !placesFree(player) && !!nearestStand(player);
      const lower = creative
        ? [...(placed ? [[undoScope(undoStand(player) || pst).button, "undo_page"]] : []), ["Clear area", "clear_page"]]
        : [...(showNeed ? [["Blocks you need", "need_page"]] : []), ...(placed ? [[undoScope(undoStand(player) || pst).button, "undo_page"]] : [])];
      if (walking) {
        add("<§m§a", "set:walkless");
        add(walkRange(player) + " blocks§m§b", "none");
        add(">§m§c", "set:walkmore");
      }
      const codes = !walking
        ? lower.length === 2 ? ["§m§5", "§m§6"] : creative ? ["§m§6"] : showNeed ? ["§m§5"] : ["§m§6"]
        : lower.length === 2 ? ["§m§d", "§m§e"] : ["§m§6"];
      lower.forEach(([text, act], i) => add(text + codes[i], act));
      const missRep = getReport(player);
      if (missRep) {
        const n = reportMissing(missRep);
        add(n + (n === 1 ? " block missing" : " blocks missing") + "§m§r", "report_page");
        body = "";
      }
    }
    fixed = "md:";

  } else if (tab.key === "settings" && page === "perf") {
    head = "PERFORMANCE";
    const cur = currentTier(player);
    body = body || (cur ? "Pick what fits your device." : "Your own settings. Pick one to replace them.");
    add("Back§q§c", "back");
    for (const [key, t] of Object.entries(TIERS)) row(t.name, t.desc, cur === key, "perf:" + key, "textures/items/redstone_dust");
  } else if (tab.key === "settings") {
    const near = nearestStand(player);
    const nst = near ? standState(near) : null;
    const freeOn = setting(player, FREE_KEY, false) === true;
    body = body || "Tap a setting to turn it on or off.";
    const packN = packCount();
    if (packN > 1) add(packN + " builds packs in this world.\n§7Only the top one is used.§p§n", "none");
    if (isOperator(player)) add("§lWorld rules§r\n§7Turn cheat features on or off.§q§n", "rules_form", "textures/ui/icon_lock");
    add("YOU§q§l", "none");
    if (ruleOn("free")) row("Free blocks", "Build without having the blocks.", freeOn, "set:free", "textures/items/diamond");
    row("Use chests", "Take blocks from chests near your build.", setting(player, CHEST_KEY, false) === true, "set:chests", "textures/blocks/barrel_side");
    row("Use shulkers", "Take blocks from shulkers you carry.", setting(player, SHULK_KEY, false) === true, "set:shulk", "textures/blocks/shulker_top_purple");
    row("Auto layer", "Go to the next layer when done.", setting(player, AUTO_LAYER_KEY, true) === true, "set:autolayer", "textures/items/brick");
    row("Auto place parts", "Put up the other parts of a big build.", autoPartsOn(), "set:autoparts", "textures/items/armor_stand");
    row("Auto remove stand", "Break the stand when the build is done.", setting(player, AUTO_STAND_KEY, true) === true, "set:autostand", "textures/items/armor_stand");
    row("Keep a slot", "Place only when a hotbar slot is free.", setting(player, NEED_SLOT_KEY, true) === true, "set:needslot", "textures/items/bundle");
    const tier = currentTier(player);
    add("§lPerformance§r\n§7" + (tier ? TIERS[tier].name : "Custom") + "§q§n", "perf_page", "textures/items/redstone_dust");
    row("Grid box", "Box around your build.", gridOn(player), "set:gridbox", "textures/items/map_empty");
    row("Show progress", "Progress bar at the top.", setting(player, SHOW_PROG_KEY, true) === true, "set:progress", "textures/items/compass_item");
    row("Block counter", "Blocks still needed under the bar.", setting(player, COUNTER_KEY, true) === true, "set:counter", "textures/items/book_writable");
    const ms = markStyle(player);
    add("§lMissing blocks§r\n§7" + (ms === "grid" ? "Grid: box on each missing block" : ms === "line" ? "Line: red line on each missing block" : "Off") + "§q§y" + (ms !== "off" ? "§q§a" : "§q§o"), "set:markstyle", "textures/items/redstone_dust");
    row("Layer bar", "Bar shows only the picked layer.", setting(player, LAYER_PROG_KEY, true) === true, "set:layerprog", "textures/items/brick");
    row("Skip decor", "Next layer even if plants are missing.", setting(player, SKIP_DECOR_KEY, true) === true, "set:skipdecor", "textures/blocks/flower_rose");
    add("NEAREST BUILD§q§l", "none");
    if (nst && !canEdit(player, near)) add("You can't access this build§q§l", "none");
    else if (nst) {
      row("Center build", "Put the stand in the middle.", nst.c === true, "set:center", "textures/items/map_empty");
      add("§lCenter the stand§r\n§7" + (nst.c ? "The stand is already in the middle." : "Move the stand to the middle. The build stays.") + "§q§n", "set:centerstand", "textures/items/armor_stand");
    } else add("No build near you§q§l", "none");
  } else if (tab.key === "build" || tab.key === "look") {
    const picking = tab.key === "look" && page === "pick";
    let farNote = "";
    let stand = picking ? tappedStand(player) || nearestStand(player)
      : nearestStand(player) || (tab.key === "look" ? tappedStand(player) : null);
    if (!stand && tab.key === "look" && !picking) {
      const f = farStand(player);
      if (f) {
        stand = f.stand;
        farNote = "You are not near the armor stand. It is " + f.dist + " blocks " + f.dir + ".";
      }
    }
    if (!stand && tab.key === "look") {
      body = body || farBuildText(player) + " Tap All builds, pick one, then use the stick you get to place it.";
      add("No build near you§q§e", "none", "textures/items/armor_stand");
      inUse += "|ns|";
      add(picking ? "Close§q§h§q§b" : "All builds§q§h", picking ? "back" : "pick_page");
      fixed = "lk:";
      if (picking) {
        startScan();
        pickList().forEach(id => add(pickName(id) + (BUILD_ORDER && BUILD_ORDER[id] ? "|b" + BUILD_ORDER[id] + "|" : ""), "here:" + id, itemIcon(id) + "_here"));
        picks = true;
      }
    } else if (!stand) {
      body = body || "No build near you. Open the Look tab and pick a build to place one here.";
    } else {
      const st = standState(stand);
      const cur = handItem(stand) || st.b;
      if (cur && BUILD_ORDER && BUILD_ORDER[cur]) inUse = "|c" + BUILD_ORDER[cur] + "|";
      if (cur && !canEdit(player, stand)) {
        lock = "|lock|";
        body = body || lockInfo(stand);
      }
      body = body || farNote || standInfo(st) + progressText(player, stand);
      if (tab.key === "build") {
        const lm = layerMode(st);
        for (const [text, act] of PLACE_BUTTONS) {
          const sel = act.startsWith("lmode:") && Number(act.slice(6)) === lm;
          add(text + (sel ? "§q§b" : ""), "stand:" + act);
        }
        fixed = "pl:";
      } else {
        if (cur) add(pickName(cur) + "§q§e", "none", itemIcon(groupHead(cur)));
        else add("Pick a build§q§e", "none");
        add("Previous§q§a", "stand:prevbuild");
        add("Next§q§o", "stand:nextbuild");
        add(picking ? "Close§q§h§q§b" : "All builds§q§h", picking ? "back" : "pick_page");
        add("Center§q§q" + (st.c ? "§q§b" : ""), "stand:center");
        add("Show§q§2" + (st.hid ? "" : "§q§b"), "stand:showhide");
        add("Reset§q§d", "reset_page", UI + "x");
        fixed = "lk:";
        if (picking) {
          startScan();
          pickList().forEach(id => {
            add(pickName(id) + (BUILD_ORDER && BUILD_ORDER[id] ? "|b" + BUILD_ORDER[id] + "|" : ""), "useask:" + id, itemIcon(id));
            add(pickName(id), "here:" + id, itemIcon(id) + "_here");
          });
          picks = true;
        }
      }
      acts.standId = stand.id;
    }
  }
  const op = freshOpen.delete(player.id) ? "|op|" : "";
  form.title("vxp:bpl:" + (fixed || "") + (picks ? "pk:" : "") + head + inUse + lock + op).body(body);
  const res = await showForm(player, form);
  if (res.canceled && typeof fixed === "string" && fixed.startsWith("rp:")) return;
  if (res.canceled && res.cancelationReason === FormCancelationReason.UserClosed && fixed === "cf:") {
    if (cfBack === "close") return;
    return openMenu(player);
  }
  if (res.canceled && res.cancelationReason === FormCancelationReason.UserClosed) {
    try {
      player.playSound("random.chestclosed", { volume: 0.6, pitch: 1 });
    } catch (e) {}
  }
  if (res.canceled || res.selection === undefined) return;
  const act = acts[res.selection];
  let guard = null;
  try {
    if (act.startsWith("stand:") || act.startsWith("pick:") || act === "reset_page") guard = acts.standId ? world.getEntity(acts.standId) : null;
    else if (act === "set:center" || act === "set:centerstand" || act === "clear_page" || act === "clear_yes" || act === "mode:instant" || act === "mode:layers") guard = nearestStand(player);
    else if (act === "undo_page" || act === "undo_yes") guard = undoStand(player);
  } catch (e) {}
  if (guard && guard.isValid && buildOf(guard) && !canEdit(player, guard)) {
    denyEdit(player);
    return openMenu(player, undefined, page);
  }
  if ((act === "mode:instant" || act === "mode:layers") && !ruleLets(player, act.slice(5))) {
    denyEdit(player);
    return openMenu(player, (act === "mode:instant" ? "Instant" : "Layers") + " is turned off in this world.");
  }
  if ((act === "set:free" || act === "free_toggle") && !ruleOn("free")) {
    denyEdit(player);
    return openMenu(player, "Free blocks is turned off in this world.");
  }
  if (act === "rules_form") return isOperator(player) ? openRules(player, true) : openMenu(player);
  if (act.startsWith("tab:")) {
    setSetting(player, TAB_KEY, act.slice(4));
    return openMenu(player);
  }
  if (act === "set:walkless" || act === "set:walkmore") {
    const i = WALK_RANGES.indexOf(walkRange(player)) + (act === "set:walkmore" ? 1 : -1);
    setSetting(player, WALK_RANGE_KEY, WALK_RANGES[Math.max(0, Math.min(WALK_RANGES.length - 1, i))]);
    return openMenu(player);
  }
  if (act === "set:markstyle") {
    const i = MARK_STYLES.indexOf(markStyle(player));
    setSetting(player, MARK_KEY, MARK_STYLES[(i + 1) % MARK_STYLES.length]);
    return openMenu(player);
  }
  if (act === "set:free") {
    setSetting(player, FREE_KEY, setting(player, FREE_KEY, false) !== true);
    return openMenu(player);
  }
  if (act === "set:autoparts") {
    try {
      world.setDynamicProperty(AUTO_PARTS_KEY, !autoPartsOn());
    } catch (e) {}
    return openMenu(player);
  }
  if (act === "set:chests" || act === "set:shulk" || act === "set:autolayer" || act === "set:skipdecor" || act === "set:needslot" || act === "set:progress" || act === "set:counter" || act === "set:layerprog" || act === "set:autostand" || act === "set:gridbox") {
    const k = act === "set:chests" ? CHEST_KEY : act === "set:shulk" ? SHULK_KEY : act === "set:skipdecor" ? SKIP_DECOR_KEY : act === "set:needslot" ? NEED_SLOT_KEY : act === "set:progress" ? SHOW_PROG_KEY : act === "set:counter" ? COUNTER_KEY : act === "set:layerprog" ? LAYER_PROG_KEY : act === "set:autostand" ? AUTO_STAND_KEY : act === "set:gridbox" ? GRID_KEY : AUTO_LAYER_KEY;
    setSetting(player, k, setting(player, k, k === AUTO_LAYER_KEY || k === SKIP_DECOR_KEY || k === NEED_SLOT_KEY || k === SHOW_PROG_KEY || k === COUNTER_KEY || k === LAYER_PROG_KEY || k === AUTO_STAND_KEY || k === GRID_KEY) !== true);
    nearCache.delete(player.id);
    return openMenu(player);
  }
  if (act === "perf_page") return openMenu(player, undefined, "perf");
  if (act.startsWith("perf:")) {
    applyTier(player, act.slice(5));
    return openMenu(player, undefined, "perf");
  }
  if (act === "close" || act === "rp:close") return;
  if (act === "report_page") return openMenu(player, undefined, "report");
  if (act === "rp:again") return tryAgain(player);
  if (act === "rp:showall" || act === "rp:hideall") {
    setAllShown(player, act === "rp:showall");
    return openMenu(player, undefined, "report");
  }
  if (act.startsWith("rp:show:")) {
    toggleShow(player, Number(act.slice(8)));
    return openMenu(player, undefined, "report");
  }
  if (act.startsWith("rp:tp:")) return teleportTo(player, Number(act.slice(6)));
  if (act === "chunk_yes" || act === "chunk_all_yes") {
    if (jobs.size) return tell(player, "§6Buildmatica Plus§7: §fA build is being placed. Try again when it ends.");
    return chunkClearNow(player, act === "chunk_all_yes");
  }
  if (act === "reset_page") {
    resetFor.set(player.id, acts.standId);
    return openMenu(player, undefined, "reset");
  }
  if (act === "clear_page") return openMenu(player, undefined, "clear");
  if (act === "clear_yes") {
    const err = startClear(player);
    if (!err) return;
    return openMenu(player, err);
  }
  if (act === "set:centerstand") {
    const near = nearestStand(player);
    if (!near) return openMenu(player, "No build near you.");
    const err = centerStand(near);
    if (!err) {
      try {
        player.playSound("random.pop", { volume: 0.6, pitch: 1.2 });
      } catch (e) {}
    }
    return openMenu(player, err || undefined);
  }
  if (act === "set:center") {
    const near = nearestStand(player);
    if (!near) return openMenu(player, "No build near you.");
    standAction(player, near, "center");
    return openMenu(player);
  }
  if (act === "pick_page") return openMenu(player, undefined, "pick");
  if (act === "back") return openMenu(player);
  if (act === "none") return openMenu(player, undefined, page);
  if (act.startsWith("pick:") || act.startsWith("stand:")) {
    let stand;
    try {
      stand = acts.standId ? world.getEntity(acts.standId) : undefined;
    } catch (e) {}
    if ((!stand || !stand.isValid) && act.length > 5 && act.startsWith("pick:")) {
      try {
        stand = makeAnchor(player);
        tapped.set(player.id, stand.id);
      } catch (e) {}
    }
    if (!stand || !stand.isValid) return openMenu(player, "The armor stand is gone.");
    if (act.startsWith("pick:")) {
      useAsk.delete(player.id);
      return openMenu(player, setStandBuild(player, stand, act.slice(5)), page === "useask" ? undefined : page);
    }
    standAction(player, stand, act.slice(6));
    return openMenu(player, undefined, page);
  }
  if (act.startsWith("here:")) {
    useAsk.delete(player.id);
    giveStick(player, act.slice(5));
    return;
  }
  if (act.startsWith("useask:")) {
    useAsk.set(player.id, { item: act.slice(7), standId: acts.standId });
    return openMenu(player, undefined, "useask");
  }
  if (act === "undo_page") return openMenu(player, undefined, "undo");
  if (act === "need_page") return openNeed(player);
  if (act === "free_toggle") {
    setSetting(player, FREE_KEY, setting(player, FREE_KEY, false) !== true);
    return openMenu(player);
  }
  if (act === "undo_yes") {
    const err = startUndo(player);
    if (!err) return;
    return openMenu(player, err);
  }
  if (act === "stop") {
    stopJob(player);
  } else if (act.startsWith("mode:")) {
    const m = act.slice(5);
    if (m === "off") {
      setSetting(player, MODE_KEY, "none");
    } else if (m === "look" || m === "walk") {
      setSetting(player, MODE_KEY, m);
      if (m === "look" || m === "walk") {
        try {
          const here = standHere(player) || nearestStand(player);
          if (here) {
            const hst = standState(here);
            if (hst.nm) {
              hst.nm = false;
              saveStand(here, hst);
            }
          }
        } catch (e) {}
      }
    } else {
      const err = startJob(player, m);
      if (!err) return;
      return openMenu(player, err);
    }
  }
  return openMenu(player);
}

system.beforeEvents.startup.subscribe(ev => {
  try { ev.customCommandRegistry.registerCommand(
    { name: "voxen:bmop", description: "Open the Buildmatica Plus world rules", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false },
    origin => {
      const p = origin.sourceEntity ?? origin.initiator;
      if (!p || p.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure, message: "Only players can use this." };
      if (!isOperator(p)) return { status: CustomCommandStatus.Failure, message: "You're not allowed to open World Rules. Only world operators can use this." };
      system.run(() => openRules(p).catch(menuError));
      return { status: CustomCommandStatus.Success };
    }
  ); } catch (e) {}
  try { ev.customCommandRegistry.registerCommand(
    { name: "voxen:clearbm", description: "Remove the Buildmatica hologram near you", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false },
    origin => {
      const p = origin.sourceEntity ?? origin.initiator;
      if (!p || p.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure, message: "Only players can use this." };
      system.run(() => { if (asLeader("clearbm", p)) clearNear(p); });
      return { status: CustomCommandStatus.Success };
    }
  ); } catch (e) {}
  try { ev.customCommandRegistry.registerCommand(
    { name: "voxen:chunkclear", description: "Remove the ticking areas Buildmatica Plus made. Add all to remove every ticking area in the world", permissionLevel: CommandPermissionLevel.Admin, cheatsRequired: false, optionalParameters: [{ name: "all", type: mc.CustomCommandParamType.String }] },
    (origin, scope) => {
      const p = origin.sourceEntity ?? origin.initiator;
      const everything = String(scope ?? "").toLowerCase() === "all";
      if (scope !== undefined && !everything) return { status: CustomCommandStatus.Failure, message: "Use /chunkclear or /chunkclear all" };
      if (jobs.size) return { status: CustomCommandStatus.Failure, message: "A build is being placed. Try again when it ends." };
      system.run(() => {
        if (p && p.typeId === "minecraft:player") openMenu(p, undefined, everything ? "chunkall" : "chunks").catch(menuError);
        else chunkClearNow(null, everything);
      });
      return { status: CustomCommandStatus.Success };
    }
  ); } catch (e) {}
  try { ev.customCommandRegistry.registerCommand(
    { name: "voxen:plus", description: "Open the Buildmatica Plus menu", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false },
    origin => {
      const p = origin.sourceEntity ?? origin.initiator;
      if (!p || p.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure, message: "Only players can use this." };
      system.run(() => { if (asLeader("printer", p)) freshMenu(p); });
      return { status: CustomCommandStatus.Success };
    }
  ); } catch (e) {}
});

system.runInterval(() => {
  if (!LEAD) return;
  for (const player of world.getPlayers()) {
    try {
      const job = jobs.get(player.id);
      if (job) {
        if (!canPrint(player)) stopJob(player);
        else if (job.kind === "cine") runCine(player, job);
        else if (job.kind === "undo") runUndo(player, job);
        else if (job.kind === "layers") runLayers(player, job);
        else runInstant(player, job);
      } else {
        printFor(player);
      }
    } catch (e) {}
  }
}, RUN_EVERY);
