import { world } from '@minecraft/server';
import { rotatePoint } from './ots_core.js';
import { STRUCTS } from './main.js';

const PROTECTED_VOLUMES_KEY = 'ots_hotem:protected_volumes';
const PROTECTED_NEXT_ID_KEY = 'ots_hotem:protected_next_id';

// In-memory cache of the parsed volume list. This module is the only writer of
// PROTECTED_VOLUMES_KEY, so the cache never goes stale. Avoids JSON.parse on every
// findProtectedVolumeAt call (runs per player block-break).
let _volumesCache = null;

export function loadProtectedVolumes() {
  if (_volumesCache) return _volumesCache;
  const raw = world.getDynamicProperty(PROTECTED_VOLUMES_KEY);
  if (typeof raw !== 'string' || !raw) { _volumesCache = []; return _volumesCache; }
  try { _volumesCache = JSON.parse(raw); } catch { _volumesCache = []; }
  return _volumesCache;
}

function saveProtectedVolumes(list) {
  _volumesCache = list; // keep cache in sync with the stored property
  world.setDynamicProperty(PROTECTED_VOLUMES_KEY, JSON.stringify(list));
}

function nextProtectedId() {
  const cur = world.getDynamicProperty(PROTECTED_NEXT_ID_KEY) ?? 0;
  const nxt = cur + 1;
  world.setDynamicProperty(PROTECTED_NEXT_ID_KEY, nxt);
  return nxt;
}

function getStructureBoundingBox(name, origin, rot) {
  const meta = STRUCTS[name]?.meta;
  if (!meta || !meta.size) return null;
  const [sx, sy, sz] = meta.size;
  const m = meta.marker ?? [0, 0, 0];
  const rotated = rotatePoint(m[0], m[2], rot, sx, sz);
  const fromX = Math.floor(origin.x - rotated.x);
  const fromY = Math.floor(origin.y - m[1]);
  const fromZ = Math.floor(origin.z - rotated.z);
  const swap = (((rot % 360) + 360) % 360) % 180 !== 0;
  const wsx = swap ? sz : sx;
  const wsz = swap ? sx : sz;
  return {
    from: { x: fromX, y: fromY, z: fromZ },
    to: { x: fromX + wsx - 1, y: fromY + sy - 1, z: fromZ + wsz - 1 },
  };
}

export function recordProtectedBuild(name, origin, rot, dim, tableLocation, ownerTable = tableLocation) {
  const aabb = getStructureBoundingBox(name, origin, rot);
  if (!aabb) return null;
  const list = loadProtectedVolumes();
  const record = {
    id: nextProtectedId(),
    structure: name,
    dimension: dim.id,
    from: aabb.from,
    to: aabb.to,
    tableLocation: {
      x: Math.floor(tableLocation.x),
      y: Math.floor(tableLocation.y),
      z: Math.floor(tableLocation.z),
    },
    owner: {
      x: Math.floor(ownerTable.x),
      y: Math.floor(ownerTable.y),
      z: Math.floor(ownerTable.z),
    },
  };
  list.push(record);
  saveProtectedVolumes(list);
  //world.sendMessage(`§5Protected: id: ${record.id}, name: ${record.structure}§r`); // debug
  return record;
}

function isInsideVolume(loc, v) {
  return loc.x >= v.from.x && loc.x <= v.to.x
    && loc.y >= v.from.y && loc.y <= v.to.y
    && loc.z >= v.from.z && loc.z <= v.to.z;
}

export function findProtectedVolumeAt(loc, dimensionId) {
  const list = loadProtectedVolumes();
  for (const v of list) {
    if (v.dimension !== dimensionId) continue;
    if (isInsideVolume(loc, v)) return v;
  }
  return null;
}

export function removeProtectedVolumeAtTable(tableLocation, dimensionId) {
  const list = loadProtectedVolumes();
  const tx = Math.floor(tableLocation.x);
  const ty = Math.floor(tableLocation.y);
  const tz = Math.floor(tableLocation.z);
  const filtered = list.filter(v => !(
    v.dimension === dimensionId &&
    v.tableLocation.x === tx &&
    v.tableLocation.y === ty &&
    v.tableLocation.z === tz
  ));
  if (filtered.length !== list.length) {
    saveProtectedVolumes(filtered);
    //world.sendMessage(`§5Removed protected§r`); // debug
  }
}

// Remove every protected volume owned by a given owner-table (e.g. all decor lots of one mega house)
export function removeProtectedVolumesByOwner(ownerLocation, dimensionId) {
  const list = loadProtectedVolumes();
  const ox = Math.floor(ownerLocation.x);
  const oy = Math.floor(ownerLocation.y);
  const oz = Math.floor(ownerLocation.z);
  const filtered = list.filter(v => !(
    v.dimension === dimensionId &&
    v.owner && v.owner.x === ox && v.owner.y === oy && v.owner.z === oz
  ));
  if (filtered.length !== list.length) {
    saveProtectedVolumes(filtered);
  }
}

// For debug: removes all protected volumes containing the location, returns the count of removed volumes
export function removeProtectedVolumesContaining(loc, dimensionId) {
  const list = loadProtectedVolumes();
  const filtered = list.filter(v => !(v.dimension === dimensionId && isInsideVolume(loc, v)));
  const removed = list.length - filtered.length;
  if (removed > 0) saveProtectedVolumes(filtered);
  return removed;
}

export function clearProtectedVolumes() {
  saveProtectedVolumes([]);
  world.setDynamicProperty(PROTECTED_NEXT_ID_KEY, 0);
}
