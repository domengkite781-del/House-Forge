import { world, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const PREFIX = "§8[§5HouseForge§8]§r ";
const TABLES = [
    "ots_hotem:builder_table",
    "ots_hotem:plot_table"
];

function message(player, text) {
    try {
        player.sendMessage(PREFIX + text);
    } catch {}
}

function show(player, form, callback) {
    form.show(player).then(result => {
        if (result.canceled || result.selection === undefined) return;
        callback(result.selection);
    }).catch(() => message(player, "Unable to open menu."));
}

function home(player) {
    const form = new ActionFormData()
        .title("§l§5HOUSEFORGE §8/ §fBUILDER HUB")
        .body(
            "§7YOUR CREATIVE BUILD WORKSPACE\n\n" +
            "§dHouse Builder §8+ §bBuildmatica Plus\n\n" +
            "§fChoose a section.\n" +
            "§8Made by §dShirou3078"
        )
        .button("§bBuilder Tables")
        .button("§dBuilding Systems")
        .button("§eControls & Joystick Guide")
        .button("§6Credits")
        .button("§7About HouseForge");

    show(player, form, choice => {
        if (choice === 0) giveTables(player);
        if (choice === 1) systems(player);
        if (choice === 2) guide(player);
        if (choice === 3) credits(player);
        if (choice === 4) about(player);
    });
}

function giveTables(player) {
    try {
        const inventory = player.getComponent("minecraft:inventory")?.container;
        if (!inventory) return message(player, "Inventory unavailable.");

        const missing = TABLES.filter(id => {
            for (let i = 0; i < inventory.size; i++) {
                if (inventory.getItem(i)?.typeId === id) return false;
            }
            return true;
        });

        if (missing.length === 0) {
            return message(player, "You already have both builder tables.");
        }

        let failed = false;

        for (const id of missing) {
            if (inventory.addItem(new ItemStack(id, 1))) {
                failed = true;
            }
        }

        if (failed) {
            message(player, "Inventory full. Make space and try again.");
        } else {
            message(player, "Builder tables added. Place one and interact.");
        }
    } catch {
        message(player, "Could not give tables. Check that all original packs are active.");
    }
}

function systems(player) {
    const form = new ActionFormData()
        .title("§l§dBUILDING SYSTEMS")
        .body(
            "§bHOUSE BUILDER\n" +
            "§fStructure catalog, placement interface and plot tools.\n\n" +
            "§dBUILDMATICA PLUS\n" +
            "§fBuild stands, autobuild tools, previews and placement modes.\n\n" +
            "§8Original systems retain their own functionality."
        )
        .button("Get Builder Tables")
        .button("Controls Guide")
        .button("Back");

    show(player, form, choice => {
        if (choice === 0) giveTables(player);
        if (choice === 1) guide(player);
        if (choice === 2) home(player);
    });
}

function guide(player) {
    const form = new ActionFormData()
        .title("§l§bCONTROLS & GUIDE")
        .body(
            "§dHOUSE BUILDER TABLE\n" +
            "§f1. Place the Builder Table.\n" +
            "2. Interact with it.\n" +
            "3. Use the joystick or controller stick to navigate the structure selection scene.\n" +
            "4. Follow the on-screen prompts to select and build.\n\n" +
            "§dBUILDMATICA PLUS\n" +
            "§fIts tools retain their original controls."
        )
        .button("Back to HouseForge");

    show(player, form, () => home(player));
}

function credits(player) {
    const form = new ActionFormData()
        .title("§l§6HOUSEFORGE CREDITS")
        .body(
            "§dPROJECT CREATOR\n" +
            "§fShirou3078\n\n" +
            "§dORIGINAL PROJECTS\n" +
            "§fHouse Builder — Overtales Studio\n" +
            "Buildmatica Plus — VoxenMC2\n\n" +
            "§dINTEGRATION\n" +
            "§fHouseForge launcher and integration\n\n" +
            "§8Original projects retain their own credits."
        )
        .button("Back to HouseForge");

    show(player, form, () => home(player));
}

function about(player) {
    const form = new ActionFormData()
        .title("§l§5ABOUT HOUSEFORGE")
        .body(
            "§l§fHOUSEFORGE §dV0.3.0\n\n" +
            "§7A unified entry point for your building workspace.\n\n" +
            "§dMade by Shirou3078.\n\n" +
            "§8Designed for Minecraft Bedrock 1.26.60.\n\n" +
            "This version updates the launcher identity, menu and credits. Original building systems remain dependencies."
        )
        .button("Back to HouseForge");

    show(player, form, () => home(player));
}

world.afterEvents.itemUse.subscribe(event => {
    if (
        event.itemStack.typeId === "minecraft:compass" &&
        event.source?.typeId === "minecraft:player"
    ) {
        home(event.source);
    }
});

world.afterEvents.playerSpawn.subscribe(event => {
    if (event.initialSpawn) {
        message(event.player, "Loaded. Use a compass to open Builder Hub.");
    }
});
