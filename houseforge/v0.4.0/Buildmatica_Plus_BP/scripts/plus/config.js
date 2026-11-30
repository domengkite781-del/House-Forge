import { StructureRotation } from "@minecraft/server";

export const REACH = 20;
export const SCAN = 64;
export const RUN_EVERY = 1;
export const PER_RUN = 2;
export const WALK_PER_RUN = 3;
export const INSTANT_PER_TICK = 1000;
export const CINE_PLACE = 35;
export const BUDGET_MS = 20;
export const SCAN_STEP = 200;
export const MODE_KEY = "bmp:mode2";
export const FREE_KEY = "bmp:free";
export const LIVE_KEY = "bmp:cine_live";
export const LOOK_REACH = 8;
export const TURN_DIR = 1;
export const BUILD_NS = "bmb:";
export const SKIP = new Set(["minecraft:air", "minecraft:structure_void"]);
export const MAX_TRIES = 3;
export const RETRY_TICKS = 200;
export const REPLACEABLE = new Set([
  "minecraft:short_grass", "minecraft:tall_grass", "minecraft:fern", "minecraft:large_fern", "minecraft:deadbush",
  "minecraft:dead_bush", "minecraft:snow_layer", "minecraft:vine", "minecraft:seagrass", "minecraft:fire", "minecraft:soul_fire"
]);
export const FLOOR = /(^|_)carpet$|pressure_plate$|(^|_)rail$|sapling$|^(poppy|dandelion|blue_orchid|allium|azure_bluet|oxeye_daisy|cornflower|lily_of_the_valley|wither_rose|torchflower|pink_petals|wildflowers|leaf_litter|closed_eyeblossom|open_eyeblossom|cactus_flower)$|_tulip$|^(short_grass|tall_grass|fern|large_fern|dead_bush|deadbush|sunflower|lilac|rose_bush|peony)$|(brown|red)_mushroom$|_fungus$|(crimson|warped)_roots$|torch$|^redstone_wire$|repeater$|comparator$|^snow_layer$|candle$|standing_sign$|standing_banner$|(?<!sea_|jack_o_)lantern$|^cake$|candle_cake$|^sea_pickle$|^bamboo$|^reeds$|^sugar_cane$|^cactus$|^(wheat|carrots|potatoes|beetroot|nether_wart|sweet_berry_bush|melon_stem|pumpkin_stem|torchflower_crop|pitcher_crop)$|^(waterlily|lily_pad)$|^flower_pot$|_head$|_skull$|^lever$|_button$/;
export const CHESTS = new Set(["minecraft:chest", "minecraft:trapped_chest"]);
export const TMP = "bmp:printer_tmp";
export const STAND_KEY = "bmp:stand";
export const GHOST_KEY = "bpl:ghost";
export const AUTO_PARTS_KEY = "bpl:autoparts";
export const AUTO_STAND_KEY = "bpl:autostand";
export const GRID_KEY = "bpl:gridbox";
export const GRID_RANGE_KEY = "bpl:gridrange";
export const HELMETS = new Set([
  "minecraft:leather_helmet",
  "minecraft:chainmail_helmet",
  "minecraft:iron_helmet",
  "minecraft:golden_helmet",
  "minecraft:diamond_helmet",
  "minecraft:netherite_helmet",
  "minecraft:turtle_helmet"
]);
export const ROTATIONS = [StructureRotation.None, StructureRotation.Rotate90, StructureRotation.Rotate180, StructureRotation.Rotate270];

export const cache = new Map();
export const loading = new Set();
export const tries = new Map();
export const stands = new Map();

export function key(x, y, z) {
  return x + "," + y + "," + z;
}

