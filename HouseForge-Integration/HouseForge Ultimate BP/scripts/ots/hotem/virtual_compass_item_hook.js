/**
 * Bedrock afterEvents.itemUse subscription for the unified HouseForge Compass.
 * Runtime ownership is injected so the adapter is deterministic in tests.
 */
import { HOUSEFORGE_COMPASS_ID, openHouseForgeFromCompass } from "./virtual_compass_entry.js";

export function registerHouseForgeCompass({
  world,
  system,
  configs,
  openRuntime,
  startInteraction,
}) {
  if (!world?.afterEvents?.itemUse?.subscribe ||
      !system || !Number.isFinite(system.currentTick) ||
      !configs || typeof openRuntime !== "function" ||
      typeof startInteraction !== "function") {
    throw new TypeError("A valid Bedrock itemUse event, system clock, configs and runtime callbacks are required.");
  }

  return world.afterEvents.itemUse.subscribe(event => {
    const player = event?.source;
    const itemStack = event?.itemStack;
    if (itemStack?.typeId !== HOUSEFORGE_COMPASS_ID) return;
    if (!player || typeof player.id !== "string" ||
        typeof player.getDynamicProperty !== "function" ||
        typeof player.setDynamicProperty !== "function") {
      return;
    }

    if (player.isSneaking) {
      const current = player.getDynamicProperty("houseforge:compass_mode");
      const next = current === "plot" ? "builder" : "plot";
      player.setDynamicProperty("houseforge:compass_mode", next);
      player.sendMessage?.("§dHouseForge Compass mode: §f" + (next === "plot" ? "Plot" : "Builder"));
      return;
    }

    const storedMode = player.getDynamicProperty("houseforge:compass_mode");
    const mode = storedMode === "plot" ? "plot" : "builder";
    try {
      const result = openHouseForgeFromCompass({
        player,
        itemStack,
        configs,
        mode,
        tick: system.currentTick,
        openRuntime,
      });
      if (result?.context) startInteraction(player, result.context);
    } catch (error) {
      player.sendMessage?.("§cHouseForge could not open: " + String(error?.message ?? error));
    }
  });
}
