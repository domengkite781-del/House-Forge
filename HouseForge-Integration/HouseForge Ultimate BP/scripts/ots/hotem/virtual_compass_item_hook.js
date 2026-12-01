/**
 * Registers the unified HouseForge Compass as a Bedrock item custom component.
 * The component's onUse callback is the supported item-use entry point for a
 * custom item; a plain compass-like item does not reliably produce itemUse.
 */
import { HOUSEFORGE_COMPASS_ID, openHouseForgeFromCompass } from "./virtual_compass_entry.js";

export const HOUSEFORGE_COMPASS_COMPONENT = "houseforge:compass_use";

export function registerHouseForgeCompass({
  system,
  configs,
  openRuntime,
  startInteraction,
}) {
  if (!system?.beforeEvents?.startup?.subscribe ||
      !Number.isFinite(system.currentTick) ||
      !configs || typeof openRuntime !== "function" ||
      typeof startInteraction !== "function") {
    throw new TypeError("HouseForge Compass requires the Bedrock startup event, system clock, configs and runtime callbacks.");
  }

  return system.beforeEvents.startup.subscribe(({ itemComponentRegistry }) => {
    if (typeof itemComponentRegistry?.registerCustomComponent !== "function") {
      throw new TypeError("Bedrock itemComponentRegistry is unavailable during startup.");
    }

    itemComponentRegistry.registerCustomComponent(HOUSEFORGE_COMPASS_COMPONENT, {
      onUse(event) {
        const player = event?.source;
        const itemStack = event?.itemStack;
        if (itemStack?.typeId !== HOUSEFORGE_COMPASS_ID) return;
        if (!player || typeof player.id !== "string" ||
            typeof player.getDynamicProperty !== "function" ||
            typeof player.setDynamicProperty !== "function") {
          player?.sendMessage?.("§cHouseForge: Compass use could not identify the player.");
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
          player.sendMessage?.("§8[§5HouseForge§8]§r Opening " + (mode === "plot" ? "Plot" : "Builder") + "...");
          const result = openHouseForgeFromCompass({
            player,
            itemStack,
            configs,
            mode,
            tick: system.currentTick,
            openRuntime,
          });
          if (result?.context) startInteraction(player, result.context);
          else player.sendMessage?.("§cHouseForge: The menu could not be started.");
        } catch (error) {
          player.sendMessage?.("§cHouseForge could not open: " + String(error?.message ?? error));
        }
      },
    });
  });
}
