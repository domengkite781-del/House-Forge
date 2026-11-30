import { BlockVolume, BlockPermutation, system, world } from "@minecraft/server";

const CHEST_LOOT_TABLES = [
    "chests/village/village_armorer",
    "chests/village/village_butcher",
    "chests/village/village_cartographer",
    "chests/village/village_desert_house",
    "chests/village/village_fletcher",
    "chests/village/village_mason",
    "chests/village/village_plains_house",
    "chests/village/village_savanna_house",
    "chests/village/village_shepherd",
    "chests/village/village_snowy_house",
    "chests/village/village_taiga_house",
    "chests/village/village_tannery",
    "chests/village/village_temple",
    "chests/village/village_toolsmith",
    "chests/village/village_weaponsmith",
    "chests/village_two_room_house",
    "chests/village_blacksmith"
];

const BARREL_LOOT_TABLES = [
    "chests/village/village_armorer",
    "chests/village/village_butcher",
    "chests/village/village_cartographer",
    "chests/village/village_fletcher",
    "chests/village/village_mason",
    "chests/village/village_shepherd",
    "chests/village/village_tannery",
    "chests/village/village_temple",
    "chests/village/village_toolsmith",
    "chests/village/village_weaponsmith",
    "chests/village_two_room_house",
    "chests/village_blacksmith"
];

// Roll a random loot table from `tables` and scatter the generated stacks into random slots.
function fillContainerFromLoot(container, tables) {
    try {
        const lootName = tables[Math.floor(Math.random() * tables.length)];
        const manager = world.getLootTableManager();
        const lootTable = manager.getLootTable(lootName);
        if (!lootTable) return;
        const loot = manager.generateLootFromTable(lootTable) ?? [];

        const usedSlots = new Set();

        for (const stack of loot) {
            let slot, attempts = 0;
            do {
                slot = Math.floor(Math.random() * container.size);
                attempts++;
            } while (usedSlots.has(slot) && attempts < 100);

            if (!usedSlots.has(slot)) {
                usedSlots.add(slot);
                container.setItem(slot, stack);
            }
        }
    } catch { }
}

// Shared onTick: turn the trigger block into its container block, then fill it.
// `resolvePermutation(block)` returns the BlockPermutation to place; `tables` is the loot list.
function lootTriggerComponent({ resolvePermutation, tables }) {
    return {
        onTick: (event) => {
            const block = event?.block;
            const dimension = event?.dimension;
            if (!block || !dimension) return;

            try {
                const perm = resolvePermutation(block);
                if (!perm) return;
                block.setPermutation(perm);

                const inv = block.getComponent("inventory");
                if (!inv) return;
                fillContainerFromLoot(inv.container, tables);
            } catch {
                block.setType("minecraft:air");
            }
        }
    };
}

system.beforeEvents.startup.subscribe(init => {
    init.blockComponentRegistry.registerCustomComponent("ots_hotem:trigger_chest", lootTriggerComponent({
        tables: CHEST_LOOT_TABLES,
        resolvePermutation: (block) => {
            const dirMap = { north: "west", south: "east", west: "south", east: "north" };
            const newDir = dirMap[block.permutation.getState("minecraft:cardinal_direction")];
            return BlockPermutation.resolve("minecraft:chest", { "minecraft:cardinal_direction": newDir });
        },
    }));

    init.blockComponentRegistry.registerCustomComponent("ots_hotem:trigger_barrel", lootTriggerComponent({
        tables: BARREL_LOOT_TABLES,
        resolvePermutation: (block) => {
            const dirMap = { up: 0, down: 1, north: 2, south: 3, west: 4, east: 5 };
            const newDir = dirMap[block.permutation.getState("minecraft:facing_direction")];
            return BlockPermutation.resolve("minecraft:barrel", { "facing_direction": newDir });
        },
    }));

    init.blockComponentRegistry.registerCustomComponent("ots_hotem:trigger_copper_golem", {
        onTick: (event) => {
            const block = event?.block;
            const dimension = event?.dimension;
            if (!block || !dimension) return;

            const cardinalDirection = block.permutation.getState("minecraft:cardinal_direction");
            const dirMap = { north: 90, south: 270, west: 0, east: 180 };
            const newDir = dirMap[cardinalDirection];

            const aboveBlock = block.above(1);
            const belowBlock = block.below(1);
            const northBlock = block.north(1);
            const southBlock = block.south(1);
            const westBlock = block.west(1);
            const eastBlock = block.east(1);

            try {
                const hasNeighbor =
                    aboveBlock.typeId === "ots_hotem:trigger_copper_golem" ||
                    belowBlock.typeId === "ots_hotem:trigger_copper_golem" ||
                    northBlock.typeId === "ots_hotem:trigger_copper_golem" ||
                    southBlock.typeId === "ots_hotem:trigger_copper_golem" ||
                    westBlock.typeId === "ots_hotem:trigger_copper_golem" ||
                    eastBlock.typeId === "ots_hotem:trigger_copper_golem" ||
                    dimension.getEntities({ location: block.center(), maxDistance: 1 })?.some(entity => entity?.typeId === "ots_hotem:copper_golem");

                dimension.getBlock(block.location)?.setType("minecraft:air");

                if (!hasNeighbor) {
                    const spawnPos = block.center();
                    dimension.spawnEntity("ots_hotem:copper_golem", spawnPos, {
                        initialRotation: newDir
                    });
                }
            } catch {
                block.setType("minecraft:air");
            }
        }
    });
});