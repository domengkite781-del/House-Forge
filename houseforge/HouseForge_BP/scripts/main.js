import { world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const lastBuilds = new Map();

function tell(player, message) {
    try {
        player.sendMessage(`§6[HouseForge]§r ${message}`);
    } catch {}
}

function openMenu(player) {
    new ActionFormData()
        .title("CART3R HOUSEFORGE")
        .body("Standalone Building System\n\nCore Prototype v0.1.0")
        .button("Build Demo Cabin")
        .button("Undo Last Build")
        .button("About HouseForge")
        .show(player)
        .then(response => {
            if (response.canceled) return;

            if (response.selection === 0) {
                buildCabin(player);
            } else if (response.selection === 1) {
                undoBuild(player);
            } else if (response.selection === 2) {
                tell(player, "Core prototype. Structure catalog integration is next.");
            }
        })
        .catch(() => tell(player, "Could not open the menu."));
}

function buildCabin(player) {
    const dimension = player.dimension;
    const view = player.getViewDirection();

    const length = Math.hypot(view.x, view.z) || 1;
    const fx = view.x / length;
    const fz = view.z / length;
    const rx = -fz;
    const rz = fx;

    const origin = {
        x: Math.floor(player.location.x + fx * 7),
        y: Math.floor(player.location.y) - 1,
        z: Math.floor(player.location.z + fz * 7)
    };

    const changes = new Map();

    function set(u, v, dy, typeId) {
        const x = Math.floor(origin.x + rx * u + fx * v);
        const y = origin.y + dy;
        const z = Math.floor(origin.z + rz * u + fz * v);
        const key = `${x},${y},${z}`;

        try {
            const block = dimension.getBlock({ x, y, z });
            if (!block) return;

            if (!changes.has(key)) {
                changes.set(key, {
                    x, y, z,
                    oldType: block.typeId
                });
            }

            block.setType(typeId);
        } catch {}
    }

    // Floor
    for (let u = -3; u <= 3; u++) {
        for (let v = -3; v <= 3; v++) {
            set(u, v, 0, "minecraft:oak_planks");
        }
    }

    // Walls
    for (let dy = 1; dy <= 3; dy++) {
        for (let n = -3; n <= 3; n++) {
            for (const u of [-3, 3]) {
                const windowBlock = dy === 2 && Math.abs(n) <= 1;
                set(u, n, dy, windowBlock
                    ? "minecraft:glass"
                    : "minecraft:oak_planks");
            }

            for (const v of [-3, 3]) {
                const doorway = v === 3 && n === 0 && dy <= 2;
                if (!doorway) {
                    set(n, v, dy, "minecraft:oak_planks");
                }
            }
        }
    }

    // Corner supports
    for (const u of [-3, 3]) {
        for (const v of [-3, 3]) {
            for (let dy = 1; dy <= 4; dy++) {
                set(u, v, dy, "minecraft:oak_log");
            }
        }
    }

    // Roof
    for (let u = -3; u <= 3; u++) {
        for (let v = -3; v <= 3; v++) {
            set(u, v, 4, "minecraft:spruce_planks");
        }
    }

    lastBuilds.set(player.id, {
        dimensionId: dimension.id,
        changes: [...changes.values()]
    });

    tell(player, `Demo cabin placed. ${changes.size} blocks recorded for undo.`);
}

function undoBuild(player) {
    const build = lastBuilds.get(player.id);

    if (!build) {
        tell(player, "No recent HouseForge build is available to undo.");
        return;
    }

    if (player.dimension.id !== build.dimensionId) {
        tell(player, "Return to the dimension where you built it.");
        return;
    }

    let restored = 0;

    for (const entry of [...build.changes].reverse()) {
        try {
            const block = player.dimension.getBlock({
                x: entry.x,
                y: entry.y,
                z: entry.z
            });

            if (block) {
                block.setType(entry.oldType);
                restored++;
            }
        } catch {}
    }

    lastBuilds.delete(player.id);
    tell(player, `Undo finished. Restored ${restored} blocks.`);
}

world.afterEvents.itemUse.subscribe(event => {
    const player = event.source;

    if (event.itemStack.typeId !== "minecraft:compass") return;
    if (player.typeId !== "minecraft:player") return;

    openMenu(player);
});

world.afterEvents.playerSpawn.subscribe(event => {
    if (event.initialSpawn) {
        tell(event.player, "Use a compass to open the HouseForge menu.");
    }
});
