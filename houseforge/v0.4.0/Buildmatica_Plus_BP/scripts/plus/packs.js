import { system, world } from "@minecraft/server";
import { livePacks } from "./camera.js";
import { LEAD } from "./leader.js";
import { showPackCard } from "./ui/hud.js";

const WARN_DELAY = 40;
const NAME_MAX = 26;
const pending = new Map();

export function packCount() {
  return livePacks();
}

export function topPackName() {
  try {
    const obj = world.scoreboard.getObjective("bmp_stack");
    if (!obj) return "";
    let best = null, low = Infinity;
    for (const p of obj.getParticipants()) {
      if (p.displayName === "tick" || p.displayName === "time") continue;
      const n = obj.getScore(p);
      if (n !== undefined && n < low) {
        low = n;
        best = p.displayName;
      }
    }
    if (!best) return "";
    const at = best.indexOf("|");
    return at < 0 ? "" : best.slice(at + 1);
  } catch (e) {
    return "";
  }
}

export function packWarning() {
  const n = packCount();
  if (n < 2) return "";
  const name = topPackName();
  if (!name) return "Only one builds pack is being used";
  return "Only " + (name.length > NAME_MAX ? name.slice(0, NAME_MAX - 2) + ".." : name) + " is being used";
}

world.afterEvents.playerSpawn.subscribe(ev => {
  if (ev.initialSpawn) pending.set(ev.player.id, system.currentTick + WARN_DELAY);
});

world.afterEvents.playerLeave.subscribe(ev => {
  pending.delete(ev.playerId);
});

system.runInterval(() => {
  if (!LEAD) return;
  const now = system.currentTick;
  for (const player of world.getPlayers()) {
    const at = pending.get(player.id);
    if (at === undefined || now < at) continue;
    pending.delete(player.id);
    try {
      const msg = packWarning();
      if (msg) showPackCard(player, msg);
    } catch (e) {}
  }
}, 5);
