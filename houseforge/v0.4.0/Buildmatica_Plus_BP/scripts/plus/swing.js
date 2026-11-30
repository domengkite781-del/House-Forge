import { system } from "@minecraft/server";
import { handLocked, isOurs } from "./placing.js";
import { jobs } from "./camera.js";

export const SWING_GAP = 4;
export const lastSwing = new Map();
export const bumpUntil = new Map();

function handReady(player) {
  return system.currentTick - (lastSwing.get(player.id) ?? -100) >= SWING_GAP;
}

function itemAt(inv, slot) {
  try {
    return inv.getItem(slot)?.typeId || "";
  } catch (e) {
    return "";
  }
}

function hotbarBump(player) {
  if (handLocked(player)) return;
  const inv = player.getComponent("minecraft:inventory")?.container;
  if (!inv) return;
  const cur = player.selectedSlotIndex;
  const held = inv.getItem(cur);
  if (held && isOurs(held)) {
    bumpUntil.set(player.id, system.currentTick + 1);
    inv.setItem(cur, undefined);
    system.runTimeout(() => {
      try {
        if (player.isValid && !inv.getItem(cur)) inv.setItem(cur, held);
      } catch (e) {}
    }, 1);
    return;
  }
  let other = -1;
  for (let d = 1; d <= 8 && other < 0; d++) {
    for (const s of [(cur + d) % 9, (cur + 9 - d) % 9]) {
      if (!itemAt(inv, s)) {
        other = s;
        break;
      }
    }
  }
  if (other < 0 || !held) return;
  bumpUntil.set(player.id, system.currentTick + 1);
  player.selectedSlotIndex = other;
  system.runTimeout(() => {
    try {
      if (player.isValid && player.selectedSlotIndex === other) player.selectedSlotIndex = cur;
    } catch (e) {}
  }, 1);
}

export function swingHand(player) {
  if (jobs.get(player.id)?.kind === "instant") return;
  if (!handReady(player)) return;
  lastSwing.set(player.id, system.currentTick);
  try {
    player.playAnimation("animation.bpl.swing_tp", { blendOutTime: 0.1 });
  } catch (e) {}
  try {
    hotbarBump(player);
  } catch (e) {}
}
