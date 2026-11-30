import { system, world } from "@minecraft/server";
import { structureId } from "./structures.js";

system.runTimeout(() => {
  try {
    world.scoreboard.removeObjective("bmp_list");
  } catch (e) {}
  try {
    world.setDynamicProperty("bmp:list", undefined);
  } catch (e) {}
}, 40);

const existCache = new Map();

export function buildExists(item) {
  const now = system.currentTick;
  const c = existCache.get(item);
  if (c && (c.ok || now - c.t < 1200)) return c.ok;
  let ok = false;
  try {
    ok = !!world.structureManager.get(structureId(item));
  } catch (e) {}
  existCache.set(item, { ok, t: now });
  return ok;
}
