import { world, system } from "@minecraft/server";

const OFFSET = {
    below: { x: 0, y: -1, z: 0 },
    above: { x: 0, y: 1, z: 0 },
    north: { x: 0, y: 0, z: -1 },
    south: { x: 0, y: 0, z: 1 },
    west: { x: -1, y: 0, z: 0 },
    east: { x: 1, y: 0, z: 0 },
};
const PERP_AXES = {
    below: [["east", "west"], ["north", "south"]],
    above: [["east", "west"], ["north", "south"]],
    north: [["east", "west"], ["above", "below"]],
    south: [["east", "west"], ["above", "below"]],
    east: [["north", "south"], ["above", "below"]],
    west: [["north", "south"], ["above", "below"]],
};
const MIDDLE_BLOCK = "ots_hotem:villager_job_block";
const RECIPES = [
    {
        shape: "line",
        topBlocks: [
            "minecraft:copper_block",
            "minecraft:exposed_copper",
            "minecraft:weathered_copper",
            "minecraft:oxidized_copper",
            "minecraft:waxed_copper",
            "minecraft:waxed_exposed_copper",
            "minecraft:waxed_weathered_copper",
            "minecraft:waxed_oxidized_copper",
        ],
        spawnEntity: "ots_hotem:copper_golem",
    },
    {
        shape: "tshape",
        feetBlock: "minecraft:iron_block",
        armBlock: "minecraft:iron_block",
        spawnEntity: "ots_hotem:iron_golem",
    },
];

world.afterEvents.playerPlaceBlock.subscribe((event) => {
    const block = event.block;
    if (block.typeId !== "minecraft:carved_pumpkin") return;

    for (const recipe of RECIPES) {
        for (const dir of Object.keys(OFFSET)) {
            if (recipe.shape === "line") {
                if (matchLine(block, dir, recipe)) {
                    handleLine(block, OFFSET[dir], recipe.spawnEntity);
                    return;
                }
            } else if (recipe.shape === "tshape") {
                for (const [armA, armB] of PERP_AXES[dir]) {
                    if (matchT(block, dir, armA, armB, recipe)) {
                        handleT(block, dir, armA, armB, recipe.spawnEntity);
                        return;
                    }
                }
            }
        }
    }
});

function matchLine(pumpkin, dir, recipe) {
    const step1 = pumpkin[dir](1);
    const step2 = pumpkin[dir](2);
    return step1?.typeId === MIDDLE_BLOCK
        && recipe.topBlocks.includes(step2?.typeId);
}

function matchT(pumpkin, dir, armA, armB, recipe) {
    const torso = pumpkin[dir](1);
    if (torso?.typeId !== MIDDLE_BLOCK) return false;
    const feet = pumpkin[dir](2);
    if (feet?.typeId !== recipe.feetBlock) return false;
    const a = torso[armA]?.(1);
    const b = torso[armB]?.(1);
    return a?.typeId === recipe.armBlock && b?.typeId === recipe.armBlock;
}

function handleLine(pumpkin, dirOffset, entityId) {
    const p = pumpkin.location;
    const positions = [
        p,
        addV(p, dirOffset),
        addV(p, scale(dirOffset, 2)),
    ];
    const spawnPos = addV(p, scale(dirOffset, 2));
    clearAndSpawn(pumpkin.dimension, positions, {
        x: spawnPos.x + 0.5,
        y: spawnPos.y,
        z: spawnPos.z + 0.5,
    }, entityId);
}

function handleT(pumpkin, dir, armA, armB, entityId) {
    const p = pumpkin.location;
    const dirOff = OFFSET[dir];
    const aOff = OFFSET[armA];
    const bOff = OFFSET[armB];
    const torso = addV(p, dirOff);
    const feet = addV(torso, dirOff);
    const armAp = addV(torso, aOff);
    const armBp = addV(torso, bOff);
    const positions = [p, torso, feet, armAp, armBp];
    clearAndSpawn(pumpkin.dimension, positions, {
        x: torso.x + 0.5,
        y: torso.y,
        z: torso.z + 0.5,
    }, entityId);
}

function clearAndSpawn(dim, positions, spawnPos, entityId) {
    const tileDrop = world.gameRules.doTileDrops;
    if (tileDrop) {
        world.gameRules.doTileDrops = false;
        system.runTimeout(() => { world.gameRules.doTileDrops = true; }, 10);
    }
    for (const pos of positions) {
        dim.runCommand(`setblock ${pos.x} ${pos.y} ${pos.z} minecraft:air destroy`);
    }
    dim.spawnEntity(entityId, spawnPos);
}

function addV(a, b) { return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }; }
function scale(v, k) { return { x: v.x * k, y: v.y * k, z: v.z * k }; }