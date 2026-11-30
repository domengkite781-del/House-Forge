import { GRID_KEY, GRID_RANGE_KEY } from "./config.js";
import { WALK_RANGE_KEY, setSetting, setting } from "./modes.js";
import { COUNTER_KEY, MARK_KEY, SHOW_PROG_KEY, markStyle } from "./progress.js";

export const GRID_FAR = 160;
export const GRID_NEAR = 64;

export const TIERS = {
  low: { name: "Low", desc: "For slow devices. No bar and no grid.", progress: false, counter: false, marks: "off", grid: false, gridRange: GRID_NEAR, walk: 10 },
  mid: { name: "Medium", desc: "Bar on, grid only when close.", progress: true, counter: false, marks: "line", grid: true, gridRange: GRID_NEAR, walk: 15 },
  high: { name: "High", desc: "Everything on.", progress: true, counter: true, marks: "grid", grid: true, gridRange: GRID_FAR, walk: 20 }
};

export function gridOn(player) {
  return setting(player, GRID_KEY, true) === true;
}

export function gridRange(player) {
  const r = setting(player, GRID_RANGE_KEY, GRID_FAR);
  return r === GRID_NEAR ? GRID_NEAR : GRID_FAR;
}

export function applyTier(player, key) {
  const t = TIERS[key];
  if (!t) return;
  setSetting(player, SHOW_PROG_KEY, t.progress);
  setSetting(player, COUNTER_KEY, t.counter);
  setSetting(player, MARK_KEY, t.marks);
  setSetting(player, GRID_KEY, t.grid);
  setSetting(player, GRID_RANGE_KEY, t.gridRange);
  setSetting(player, WALK_RANGE_KEY, t.walk);
}

export function currentTier(player) {
  for (const [key, t] of Object.entries(TIERS)) {
    if (setting(player, SHOW_PROG_KEY, true) !== t.progress) continue;
    if (setting(player, COUNTER_KEY, true) !== t.counter) continue;
    if (markStyle(player) !== t.marks) continue;
    if (gridOn(player) !== t.grid) continue;
    if (t.grid && gridRange(player) !== t.gridRange) continue;
    return key;
  }
  return null;
}
