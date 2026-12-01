import {
    world,
    system,
    ItemStack,
    HudElement,
    HudVisibility,
} from "@minecraft/server";
import { TABLE_CONFIG, dispatchHouseForgeVirtualAction } from "./ots/hotem/ots_placer.js";
import { STRUCT_SLOTS } from "./ots/hotem/main.js";
import { registerHouseForgeCompass } from "./ots/hotem/virtual_compass_item_hook.js";
import { getBuildSession } from "./ots/hotem/virtual_session_store.js";
import { openVirtualMenuRuntime, resumeVirtualMenuRuntime } from "./ots/hotem/virtual_menu_runtime.js";
import { startVirtualMenuInteraction } from "./ots/hotem/virtual_menu_interaction_controller.js";

const COMPASS_ID = "houseforge:houseforge_compass";
const HUD_ELEMENTS = [
    HudElement.Hotbar,
    HudElement.Health,
    HudElement.Armor,
    HudElement.AirBubbles,
    HudElement.Hunger,
    HudElement.ProgressBar,
];

function ensureCompass(player) {
    try {
        const inventory = player.getComponent("minecraft:inventory")?.container;
        if (!inventory) return;
        for (let slot = 0; slot < inventory.size; slot++) {
            if (inventory.getItem(slot)?.typeId === COMPASS_ID) return;
        }
        const leftover = inventory.addItem(new ItemStack(COMPASS_ID, 1));
        if (leftover) player.sendMessage("§8[§5HouseForge§8]§r Make room in your inventory for the HouseForge Compass.");
        else player.sendMessage("§8[§5HouseForge§8]§r HouseForge Compass added. Use it to open Builder; sneak-use to switch to Plot.");
    } catch {
        try { player.sendMessage("§8[§5HouseForge§8]§r Could not add the Compass. Check that both HouseForge packs are active."); } catch {}
    }
}

registerHouseForgeCompass({
    world,
    system,
    configs: TABLE_CONFIG,
    openRuntime(args) {
        return getBuildSession(args.player)
            ? resumeVirtualMenuRuntime({ player: args.player, config: args.config })
            : openVirtualMenuRuntime(args);
    },
    startInteraction(player, context) {
        const config = Object.values(TABLE_CONFIG).find(entry => entry.displayId === context.displayId);
        if (!config) throw new Error("Original House Builder configuration is missing.");
        startVirtualMenuInteraction({
            world,
            system,
            player,
            context,
            config,
            structureSlots: STRUCT_SLOTS,
            hudElements: HUD_ELEMENTS,
            hudVisibilityHide: HudVisibility.Hide,
            onAction(result, controls) {
                const action = result.action;
                if (action === "invalid_selection") {
                    player.sendMessage("§8[§5HouseForge§8]§r That structure slot is unavailable.");
                    return;
                }
                if (action === "build_in_progress") {
                    player.sendMessage("§8[§5HouseForge§8]§r Your structure is still being built.");
                    return;
                }
                if (["confirm_structure", "select_structure", "build_structure", "complete_structure", "cancel_structure", "remove_structure"].includes(action)) {
                    controls.stop("virtual_action");
                    try {
                        const dispatched = dispatchHouseForgeVirtualAction({
                            player,
                            context,
                            entity: context.displayEntity,
                            config,
                            action,
                            selection: result.selection,
                        });
                        if (dispatched.action === "build_rejected") {
                            player.sendMessage("§8[§5HouseForge§8]§r The build could not start. Check the build limit and required emerald blocks.");
                        }
                    } catch (error) {
                        player.sendMessage("§cHouseForge: " + String(error?.message ?? error));
                    }
                }
            },
        });
    },
});

world.afterEvents.playerSpawn.subscribe(event => {
    if (event.player) ensureCompass(event.player);
});
