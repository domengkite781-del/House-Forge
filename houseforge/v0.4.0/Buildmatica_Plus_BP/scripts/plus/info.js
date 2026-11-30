import { addCandidate } from "./structures.js";
import { system, world } from "@minecraft/server";

export const BUILD_NAMES = {};
export const BUILD_ORDER = {};
export const BLOCK_NAMES = {};
export const BLOCK_ICONS = {};
export const PARTS = {};
export const GROUPS = {};
export const STRUCT = {};
export const SIGNS = {};
export const BUILD_MODEL = {};
export let infoReady = false;


export function loadInfo() {
  infoReady = true;
  system.run(() => {
  });
  try {
    const obj = world.scoreboard.getObjective("bmp_info");
    if (!obj) return;
    for (const part of obj.getParticipants()) {
      try {
        const r = JSON.parse(part.displayName);
        if (!r || !r.id) continue;
        if (r.k === "b") {
          if (r.s && STRUCT[r.id] !== r.s) {
            STRUCT[r.id] = r.s;
            addCandidate(r.id);
          }
          if (r.n) BUILD_NAMES[r.id] = r.n;
          if (r.o) BUILD_ORDER[r.id] = r.o;
          if (r.hm) BUILD_MODEL[r.id] = true;
          else delete BUILD_MODEL[r.id];
        } else if (r.k === "i") {
          if (r.n) BLOCK_NAMES[r.id] = r.n;
          if (r.t) BLOCK_ICONS[r.id] = r.t;
        } else if (r.k === "s" && r.b && Array.isArray(r.l)) {
          const rows = SIGNS[r.b] || (SIGNS[r.b] = new Map());
          for (const e of r.l) rows.set(e[0] + "," + e[1] + "," + e[2], e.slice(3));
        } else if (r.k === "p" && r.g && Array.isArray(r.at)) {
          PARTS[r.id] = { g: r.g, no: r.no, at: r.at };
          let arr = GROUPS[r.g];
          if (!arr) GROUPS[r.g] = arr = [];
          const old = arr.find(x => x.item === r.id);
          if (old) old.at = r.at;
          else arr.push({ item: r.id, no: r.no, at: r.at });
        }
      } catch (e) {}
    }
  } catch (e) {}
}

system.runTimeout(loadInfo, 40);
system.runInterval(loadInfo, 200);
