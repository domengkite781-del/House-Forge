import {
    world,
    system,
    ItemStack,
    HudElement,
    HudVisibility,
} from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { TABLE_CONFIG } from "./ots/hotem/ots_placer.js";
import { STRUCT_SLOTS } from "./ots/hotem/main.js";
import { registerHouseForgeCompass } from "./ots/hotem/virtual_compass_item_hook.js";
import { startVirtualMenuInteraction } from "./ots/hotem/virtual_menu_interaction_controller.js";

const PREFIX = "§8[§5HouseForge§8]§r ";
const COMPASS_ID = "houseforge:houseforge_compass";
const HUD_ELEMENTS = [
    HudElement.Hotbar,
    HudElement.Health,
    HudElement.Armor,
    HudElement.AirBubbles,
    HudElement.Hunger,
    HudElement.ProgressBar,
];

function msg(player, text) {
    try { player.sendMessage(PREFIX + text); } catch {}
}

function show(player, form, callback) {
    form.show(player).then(result => {
        if (!result.canceled && result.selection !== undefined) callback(result.selection);
    }).catch(() => msg(player, "Could not open HouseForge."));
}

function giveCompass(player) {
    try {
        const inventory = player.getComponent("minecraft:inventory")?.container;
        if (!inventory) return msg(player, "Inventory unavailable.");
        for (let i = 0; i < inventory.size; i++) {
            if (inventory.getItem(i)?.typeId === COMPASS_ID) {
                return msg(player, "You already have the HouseForge Compass.");
            }
        }
        const leftover = inventory.addItem(new ItemStack(COMPASS_ID, 1));
        msg(player, leftover
            ? "Inventory full. Make room and try again."
            : "HouseForge Compass added. Hold it and use it to open the builder.");
    } catch {
        msg(player, "Could not add the Compass. Check that both HouseForge packs are active.");
    }
}

function home(player) {
    show(
        player,
        new ActionFormData()
            .title("§l§5HOUSEFORGE §8/ §fBUILDER HUB")
            .body(
                "§7YOUR BUILDING WORKSPACE\n\n" +
                "§fOne Compass opens House Builder or Plot mode.\n" +
                "§7Sneak-use the Compass to switch modes.\n\n" +
                "§8Made by §dShirou3078"
            )
            .button("§dGet HouseForge Compass")
            .button("§bHow to Use")
            .button("§6Credits")
            .button("§7About"),
        choice => {
            if (choice === 0) giveCompass(player);
            if (choice === 1) {
                show(
                    player,
                    new ActionFormData()
                        .title("§l§dHOW TO USE")
                        .body(
                            "§f1. Get the HouseForge Compass.\n" +
                            "2. Hold it and use it to open the menu.\n" +
                            "3. Sneak-use it to switch Builder / Plot mode.\n" +
                            "4. Move your joystick to navigate.\n" +
                            "5. Sneak again to close the menu."
                        )
                        .button("Back"),
                    () => home(player)
                );
            }
            if (choice === 2) {
                show(
                    player,
                    new ActionFormData()
                        .title("§l§6CREDITS")
                        .body(
                            "§dIntegration: §fShirou3078\n\n" +
                            "§dHouse Builder: §fOvertales Studio\n" +
                            "§dBuildmatica Plus: §fVoxenMC2"
                        )
                        .button("Back"),
                    () => home(player)
                );
            }
            if (choice === 3) {
                show(
                    player,
                    new ActionFormData()
                        .title("§l§5ABOUT HOUSEFORGE")
                        .body(
                            "§fHOUSEFORGE ULTIMATE\n\n" +
                            "§7Unified Compass entry and virtual House Builder menu.\n\n" +
                            "§8Made by Shirou3078."
                        )
                        .button("Back"),
                    () => home(player)
                );
            }
        }
    );
}

registerHouseForgeCompass({
    world,
    system,
    configs: TABLE_CONFIG,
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
            onAction(result) {
                if (result.action === "invalid_selection") {
                    msg(player, "That structure slot is unavailable.");
                }
            },
        });
    },
});

world.afterEvents.itemUse.subscribe(event => {
    if (event.itemStack?.typeId === "minecraft:book" &&
        event.source?.typeId === "minecraft:player") {
        home(event.source);
    }
});
