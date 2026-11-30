import { TURN_DIR, key } from "./config.js";
import { blocksOf, buildOf } from "./structures.js";
import { OPACITY, shownAt, standState, syncStand } from "./stands.js";

export function turn(du, dv, k) {
  for (let i = 0; i < k; i++) [du, dv] = TURN_DIR > 0 ? [-dv, du] : [dv, -du];
  return [du, dv];
}

export function toWorld(a, b) {
  const [du, dv] = turn(b.x + 1 - a.data.pu, b.z + 1 - a.data.pv, a.rot);
  return {
    x: a.bx + Math.round(a.data.pu + du),
    y: a.by + b.y,
    z: a.bz + Math.round(a.data.pv + dv)
  };
}

export function fromWorld(a, x, y, z) {
  const [du, dv] = turn(x - a.bx - a.data.pu, z - a.bz - a.data.pv, (4 - a.rot) % 4);
  return a.data.map.get(key(Math.round(a.data.pu + du) - 1, y - a.by, Math.round(a.data.pv + dv) - 1));
}

export function inLayer(a, y) {
  if (a.lm === 1) return y <= a.layer;
  if (a.lm === 2) return y >= a.layer;
  return y === a.layer;
}

export function hangsFromBuild(a, b) {
  if (b.hangUp === undefined) {
    b.hangUp = false;
    if (/grindstone|lantern|hanging_sign|propagule|_button$/.test(b.p.type.id)) {
      const st = b.p.getAllStates();
      const hang = st["attachment"] === "hanging" || st["hanging"] === true || st["hanging"] === 1 || (/_button$/.test(b.p.type.id) && st["facing_direction"] === 0);
      b.hangUp = hang && !!a.data.map.get(key(b.x, b.y + 1, b.z));
    }
  }
  return b.hangUp;
}

export function visible(a, b) {
  if (a.layer < 0) return true;
  if (a.lm !== 2 && hangsFromBuild(a, b)) return a.layer > b.y;
  if (inLayer(a, b.y)) return true;
  const other = b.pair || b.owner;
  return !!other && inLayer(a, other.y);
}

export function standBuild(stand) {
  const build = buildOf(stand);
  if (!build) return null;
  const data = blocksOf(build);
  if (!data) return null;
  const st = standState(stand);
  syncStand(stand, st, data);
  const at = shownAt(st, data);
  return {
    stand,
    build,
    data,
    bx: Math.floor(stand.location.x) + at.x,
    by: Math.floor(stand.location.y + 0.001) + at.y,
    bz: Math.floor(stand.location.z) + at.z,
    rot: at.rot,
    layer: at.ly,
    lm: at.lm,
    op: Math.min(st.op ?? 8, OPACITY.length - 1),
    grid: st.grid !== false,
    bbox: st.grid !== false
  };
}
