import { system, world } from "@minecraft/server";
import { LEAD } from "./leader.js";
import { hasBuild } from "./progress.js";
import { saveStand, standState } from "./stands.js";
import { buildOf } from "./structures.js";

const SEEN_KEY = "bpl:seen";
const SEEN_MAX = 200;

let seenData = null;


function readJson(key) {
  try {
    const raw = world.getDynamicProperty(key);
    const val = typeof raw === "string" ? JSON.parse(raw) : null;
    return val && typeof val === "object" ? val : {};
  } catch (e) {
    return {};
  }
}

function writeJson(key, val) {
  try {
    world.setDynamicProperty(key, JSON.stringify(val));
  } catch (e) {}
}

function allSeen() {
  if (!seenData) seenData = readJson(SEEN_KEY);
  return seenData;
}

export function canEditOwner(player, own) {
  return !own || own === player.id;
}

export function canEdit(player, stand) {
  try {
    return canEditOwner(player, standState(stand).own);
  } catch (e) {
    return true;
  }
}

export function canEditBuild(player, a) {
  if (a.stand) return canEdit(player, a.stand);
  return canEditOwner(player, a.own);
}

export function ownerName(own) {
  return allSeen()[own] || "another player";
}

export function lockText(stand) {
  return "You can't access this build.\nOwner: " + ownerName(standState(stand).own);
}

export function noteSeen(player) {
  const seen = allSeen();
  if (seen[player.id] === player.name) return;
  const keys = Object.keys(seen);
  if (!(player.id in seen) && keys.length >= SEEN_MAX) delete seen[keys[0]];
  seen[player.id] = player.name;
  writeJson(SEEN_KEY, seen);
}

const claims = new Map();

world.beforeEvents.playerInteractWithEntity.subscribe(ev => {
  if (!LEAD) return;
  const stand = ev.target;
  if (!stand || stand.typeId !== "minecraft:armor_stand") return;
  if (hasBuild.get(stand.id)) claims.delete(stand.id);
  else claims.set(stand.id, ev.player.id);
});

world.afterEvents.playerInteractWithEntity.subscribe(ev => {
  if (!LEAD) return;
  const stand = ev.target;
  if (!stand || claims.get(stand.id) !== ev.player.id) return;
  claims.delete(stand.id);
  const id = ev.player.id;
  system.runTimeout(() => {
    try {
      if (!stand.isValid || !buildOf(stand)) return;
      const st = standState(stand);
      st.own = id;
      saveStand(stand, st);
    } catch (e) {}
  }, 3);
});

world.afterEvents.playerSpawn.subscribe(ev => {
  if (!LEAD || !ev.initialSpawn) return;
  try {
    noteSeen(ev.player);
  } catch (e) {}
});

system.runInterval(() => {
  if (!LEAD) return;
  for (const player of world.getPlayers()) {
    try {
      noteSeen(player);
    } catch (e) {}
  }
}, 200);
