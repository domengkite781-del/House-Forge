import { world, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const tableIds = [
    "ots_hotem:builder_table",
    "ots_hotem:plot_table"
];

function message(player, text) {
    try {
        player.sendMessage("§6[HouseForge]§r " + text);
    } catch {}
}

function grantTables(player) {
    try {
        const inv = player.getComponent(
            "minecraft:inventory"
        )?.container;

        if (!inv) {
            return message(player, "Inventory unavailable.");
        }

        const missing = tableIds.filter(id => {
            for (let i = 0; i < inv.size; i++) {
                if (inv.getItem(i)?.typeId === id) {
                    return false;
                }
            }
            return true;
        });

        if (!missing.length) {
            return message(
                player,
                "You already have both builder tables."
            );
        }

        let failed = false;

        for (const id of missing) {
            try {
                const leftover = inv.addItem(
                    new ItemStack(id, 1)
                );

                if (leftover) {
                    failed = true;
                }
            } catch {
                failed = true;
            }
        }

        if (failed) {
            message(
                player,
                "Make inventory space and use the compass again."
            );
        } else {
            message(
                player,
                "Builder tables added. Place the House Builder Table and interact to open its original joystick-controlled UI."
            );
        }
    } catch {
        message(
            player,
            "Could not add tables. Ensure the original House Builder BP and RP are active."
        );
    }
}

function openMenu(player) {
    new ActionFormData()
        .title("CART3R HOUSEFORGE")
        .body(
            "FUSION v0.2.0\n\n" +
            "The original House Builder interface is preserved.\n\n" +
            "Choose an action."
        )
        .button("Get Builder Tables")
        .button("Controller / Joystick Help")
        .button("About Fusion")
        .show(player)
        .then(r => {
            if (r.canceled) return;

            if (r.selection === 0) {
                grantTables(player);
            }

            if (r.selection === 1) {
                message(
                    player,
                    "Place the House Builder Table and interact. Move the joystick or controller stick to navigate the structure grid. Interact to select; sneak to exit."
                );
            }

            if (r.selection === 2) {
                message(
                    player,
                    "Fusion v0.2.0 bundles the original packs unchanged with a HouseForge launcher."
                );
            }
        })
        .catch(() => {
            message(player, "Could not open HouseForge.");
        });
}

world.afterEvents.itemUse.subscribe(e => {
    if (
        e.itemStack.typeId === "minecraft:compass" &&
        e.source?.typeId === "minecraft:player"
    ) {
        openMenu(e.source);
    }
});

world.afterEvents.playerSpawn.subscribe(e => {
    if (e.initialSpawn) {
        message(
            e.player,
            "HouseForge Fusion loaded. Use a compass to open the launcher."
        );
    }
});
