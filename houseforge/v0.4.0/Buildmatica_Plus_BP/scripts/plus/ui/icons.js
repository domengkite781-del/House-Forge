import { ICON } from "./iconmap.js";

const ICON_ALIAS = { grass_block: "grass", stone_bricks: "stonebrick", short_grass: "tallgrass", oak_log: "log", spruce_log: "log", birch_log: "log", jungle_log: "log", acacia_log: "log2", dark_oak_log: "dark_oak_log", redstone: "redstone_wire", repeater: "unpowered_repeater", comparator: "unpowered_comparator", oak_sign: "standing_sign", spruce_sign: "spruce_standing_sign", birch_sign: "birch_standing_sign", jungle_sign: "jungle_standing_sign", acacia_sign: "acacia_standing_sign", dark_oak_sign: "darkoak_standing_sign", crimson_sign: "crimson_standing_sign", warped_sign: "warped_standing_sign", mangrove_sign: "mangrove_standing_sign", bamboo_sign: "bamboo_standing_sign", cherry_sign: "cherry_standing_sign", pale_oak_sign: "pale_oak_standing_sign", wheat_seeds: "wheat", beetroot_seeds: "beetroot", melon_seeds: "melon_stem", pumpkin_seeds: "pumpkin_stem", carrot: "carrots", potato: "potatoes", sugar_cane: "reeds", string: "tripWire", water_bucket: "water", lava_bucket: "lava", powder_snow_bucket: "powder_snow", sweet_berries: "sweet_berry_bush", glow_berries: "cave_vines", cocoa_beans: "cocoa", torchflower_seeds: "torchflower_crop", pitcher_pod: "pitcher_crop", iron_chain: "chain", oak_door: "wooden_door" };

export function iconPath(id) {
  const n = id.replace(/^minecraft:/, "");
  const c = ICON[n] || ICON[ICON_ALIAS[n]] || ICON[n.replace(/_block$/, "")];
  return "textures/bpl/i/" + (c || "nil");
}
