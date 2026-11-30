import { world, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const PREFIX = "§8[§5HouseForge§8]§r ";
const TABLES = [
    "ots_hotem:builder_table",
    "ots_hotem:plot_table"
];

function msg(player, text) {
    try { player.sendMessage(PREFIX + text); } catch {}
}

function show(player, form, callback) {
    form.show(player).then(r => {
        if (!r.canceled && r.selection !== undefined) {
            callback(r.selection);
        }
    }).catch(() => msg(player, "Could not open HouseForge."));
}

function giveTables(player) {
    try {
        const inventory =
            player.getComponent("minecraft:inventory")?.container;

        if (!inventory) {
            return msg(player, "Inventory unavailable.");
        }

        const missing = TABLES.filter(id => {
            for (let i = 0; i < inventory.size; i++) {
                if (inventory.getItem(i)?.typeId === id) {
                    return false;
                }
            }
            return true;
        });

        if (!missing.length) {
            return msg(player, "You already have both tables.");
        }

        let failed = false;

        for (const id of missing) {
            const leftover = inventory.addItem(new ItemStack(id, 1));
            if (leftover) failed = true;
        }

        msg(
            player,
            failed
                ? "Inventory full. Make room and try again."
                : "Builder and Plot tables added. Place and interact to use the original joystick interface."
        );
    } catch {
        msg(player, "Could not add tables. Check active packs.");
    }
}

function home(player) {
    show(
        player,
        new ActionFormData()
            .title("§l§5HOUSEFORGE §8/ §fBUILDER HUB")
            .body(
                "§7YOUR BUILDING WORKSPACE\n\n" +
                "§fOriginal House Builder content integrated.\n" +
                "§fBuildmatica Plus included in this addon.\n\n" +
                "§8Made by §dShirou3078"
            )
            .button("§bGet Builder Tables")
            .button("§dHow to Build")
            .button("§6Credits")
            .button("§7About"),
        choice => {
            if (choice === 0) giveTables(player);

            if (choice === 1) {
                show(
                    player,
                    new ActionFormData()
                        .title("§l§dHOW TO BUILD")
                        .body(
                            "§f1. Get a Builder or Plot Table.\n" +
                            "2. Place the table.\n" +
                            "3. Interact with it.\n" +
                            "4. Use your joystick/controller stick to navigate the original structure-selection interface.\n" +
                            "5. Follow the on-screen prompts."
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
                            "§fHOUSEFORGE v0.4.0\n\n" +
                            "§7House Builder BP/RP integrated with original structures, scripts and UI.\n\n" +
                            "§8Made by Shirou3078."
                        )
                        .button("Back"),
                    () => home(player)
                );
            }
        }
    );
}

world.afterEvents.itemUse.subscribe(event => {
    if (
        event.itemStack?.typeId === "minecraft:compass" &&
        event.source?.typeId === "minecraft:player"
    ) {
        home(event.source);
    }
});
