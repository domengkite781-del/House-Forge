import { world } from '@minecraft/server';

const KEY = 'ots_hotem:mega_house_map';

function load() {
  const r = world.getDynamicProperty(KEY);
  if (typeof r !== 'string' || !r) return {};
  try { return JSON.parse(r); } catch { return {}; }
}

function save(m) {
  world.setDynamicProperty(KEY, JSON.stringify(m));
}

function k(dimId, loc) {
  return `${dimId}|${Math.floor(loc.x)},${Math.floor(loc.y)},${Math.floor(loc.z)}`;
}

export function setMegaHouse(dimId, loc, houseName) {
  const m = load();
  m[k(dimId, loc)] = houseName;
  save(m);
}

export function getMegaHouse(dimId, loc) {
  return load()[k(dimId, loc)] ?? null;
}

export function clearMegaHouse(dimId, loc) {
  const m = load();
  delete m[k(dimId, loc)];
  save(m);
}

// reverse lookup: ชื่อบ้าน → ตำแหน่งโต๊ะ plot_table ทั้งหมดของบ้านนั้น
export function getMegaHouseLocations(dimId, houseName) {
  const m = load();
  const out = [];
  const prefix = dimId + "|";
  for (const key in m) {
    if (m[key] === houseName && key.startsWith(prefix)) {
      const [x, y, z] = key.slice(prefix.length).split(",").map(Number);
      out.push({ x, y, z });
    }
  }
  return out;
}
