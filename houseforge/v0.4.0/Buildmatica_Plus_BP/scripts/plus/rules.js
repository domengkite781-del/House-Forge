import { GameMode, PlayerPermissionLevel, world } from "@minecraft/server";

const RULES_KEY = "bpl:rules";

export const RULES = [
  { key: "instant", name: "Instant", desc: "Place a whole build at once.", icon: "textures/items/nether_star" },
  { key: "layers", name: "Layers", desc: "A build places itself by layers.", icon: "textures/items/brick" },
  { key: "free", name: "Free blocks", desc: "Build without having the blocks.", icon: "textures/items/diamond" }
];

let data = null;

function allRules() {
  if (data) return data;
  try {
    const raw = world.getDynamicProperty(RULES_KEY);
    const val = typeof raw === "string" ? JSON.parse(raw) : null;
    data = val && typeof val === "object" ? val : {};
  } catch (e) {
    data = {};
  }
  return data;
}

export function ruleOn(key) {
  return allRules()[key] !== false;
}

export function ruleLets(player, key) {
  return ruleOn(key) || player.getGameMode() === GameMode.Creative;
}

export function isOperator(player) {
  try {
    return player.playerPermissionLevel === PlayerPermissionLevel.Operator;
  } catch (e) {
    return false;
  }
}

export function toggleRule(key) {
  const all = allRules();
  all[key] = !ruleOn(key);
  try {
    world.setDynamicProperty(RULES_KEY, JSON.stringify(all));
  } catch (e) {}
}
