import { system, world } from "@minecraft/server";
import { clearNear, freshMenu } from "./menu.js";

export const PRINTER_VER = 120;
export const PRINTER_COPY = PRINTER_VER + "_" + Math.floor(Math.random() * 2e9).toString(36);
export let LEAD = false;
const firstScore = new Map();

export function leadTick() {
  try {
    const sb = world.scoreboard;
    const obj = sb.getObjective("bmp_copies") ?? sb.addObjective("bmp_copies", "Buildmatica Plus");
    const now = system.currentTick % 1000000000;
    obj.setScore(PRINTER_COPY, now);
    let best = null;
    for (const part of obj.getParticipants()) {
      const name = part.displayName;
      const t = obj.getScore(part);
      if (t === undefined) continue;
      const age = now - t;
      if (age < 0 || age > 200) {
        if (LEAD) {
          try { obj.removeParticipant(part); } catch (e) {}
        }
        continue;
      }
      if (name !== PRINTER_COPY) {
        if (!firstScore.has(name)) firstScore.set(name, t);
        if (firstScore.get(name) === t) continue;
      }
      const v = parseInt(name, 10) || 0;
      if (!best || v > best.v || (v === best.v && name < best.name)) best = { v, name };
    }
    LEAD = !!best && best.name === PRINTER_COPY;
  } catch (e) {
    LEAD = true;
  }
}

system.runInterval(leadTick, 20);
system.runTimeout(leadTick, 5);

export function asLeader(cmd, player) {
  if (LEAD) return true;
  try { system.sendScriptEvent("bmp:cmd", cmd + "|" + player.id); } catch (e) {}
  return false;
}

system.afterEvents.scriptEventReceive.subscribe(ev => {
  if (ev.id !== "bmp:cmd" || !LEAD) return;
  const [cmd, pid] = String(ev.message).split("|");
  const player = world.getPlayers().find(x => x.id === pid);
  if (!player) return;
  if (cmd === "printer") freshMenu(player);
  else if (cmd === "clearbm") clearNear(player);
});
