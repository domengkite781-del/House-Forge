import { MolangVariableMap, system, world } from "@minecraft/server";
import { PARTS } from "./info.js";
import { LEAD } from "./leader.js";
import { buildCache } from "./standcache.js";
import { turn } from "./geometry.js";
import { gridOn, gridRange } from "./perf.js";

const LIFT = 0.03;
const LINE_OVERLAP = 0.05;

function groupBoxes() {
  const out = new Map();
  for (const [id, c] of buildCache) {
    const item = c.rec && c.rec.item;
    const tb = (c.rec && c.rec.tbox) || c.box;
    const at = (c.rec && c.rec.at) || c.at;
    if (!item || !tb || !at) continue;
    const me = PARTS[item];
    let key = id;
    if (me) {
      const [ox, oz] = turn(me.at[0], me.at[2], c.rec.rot || 0);
      key = c.dim + "|" + me.g + "|" + Math.round(at.x - ox) + "," + Math.round(at.y - me.at[1]) + "," + Math.round(at.z - oz);
    }
    let g = out.get(key);
    if (!g) out.set(key, g = { dim: c.dim, ids: new Set(), stands: [], min: { x: Infinity, y: Infinity, z: Infinity }, max: { x: -Infinity, y: -Infinity, z: -Infinity } });
    g.ids.add(id);
    if (c.stand) g.stands.push(c.stand);
    for (const k of ["x", "y", "z"]) {
      g.min[k] = Math.min(g.min[k], tb.min[k]);
      g.max[k] = Math.max(g.max[k], tb.max[k]);
    }
  }
  return out;
}

export function liveGroup(g) {
  return g.stands.some(s => {
    try {
      return s.isValid;
    } catch (e) {
      return false;
    }
  });
}

export function gridBoxFor(stand) {
  for (const g of groupBoxes().values()) if (g.ids.has(stand.id)) return g;
  return null;
}

const PLANES = { x: ["xz"], y: ["v"], z: ["xz"] };

function edgeLine(viewer, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const axis = dx ? "x" : dy ? "y" : "z";
  const len = Math.abs(dx || dy || dz);
  const n = Math.max(1, Math.ceil(len / 4));
  const vars = new MolangVariableMap();
  vars.setFloat("variable.len", len / n + LINE_OVERLAP);
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    const at = { x: a.x + dx * f, y: a.y + dy * f, z: a.z + dz * f };
    for (const pl of PLANES[axis]) {
      try {
        viewer.spawnParticle("bpl:edge_" + axis + "_" + pl, at, vars);
      } catch (e) {}
    }
  }
}

function drawBox(viewer, min, max) {
  const x0 = min.x, y0 = min.y + LIFT, z0 = min.z, x1 = max.x + 1, y1 = max.y + 1 + LIFT, z1 = max.z + 1;
  const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]].map(([x, y, z]) => ({ x, y, z }));
  for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) edgeLine(viewer, c[i], c[j]);
}

system.runInterval(() => {
  if (!LEAD) return;
  const players = world.getPlayers().filter(gridOn);
  if (!players.length) return;
  const groups = groupBoxes();
  if (!groups.size) return;
  for (const g of groups.values()) {
    if (!liveGroup(g)) continue;
    for (const p of players) {
      try {
        if (p.dimension.id !== g.dim) continue;
        const l = p.location, range = gridRange(p);
        const dx = Math.max(g.min.x - l.x, 0, l.x - g.max.x), dz = Math.max(g.min.z - l.z, 0, l.z - g.max.z);
        if (dx * dx + dz * dz <= range * range) drawBox(p, g.min, g.max);
      } catch (e) {}
    }
  }
}, 10);
