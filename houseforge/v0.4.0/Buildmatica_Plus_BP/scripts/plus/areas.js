import { system, world } from "@minecraft/server";

const AREAS_KEY = "bpl:areas";

function stored() {
  try {
    const raw = world.getDynamicProperty(AREAS_KEY);
    return typeof raw === "string" ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function store(all) {
  try {
    world.setDynamicProperty(AREAS_KEY, Object.keys(all).length ? JSON.stringify(all) : undefined);
  } catch (e) {}
}

export function areaAdd(dim, args, name) {
  try {
    const ok = dim.runCommand("tickingarea add " + args + " " + name).successCount > 0;
    if (ok) {
      const all = stored();
      all[name] = dim.id;
      store(all);
    }
    return ok;
  } catch (e) {
    return false;
  }
}

export function areaRemove(dim, name) {
  try {
    dim.runCommand("tickingarea remove " + name);
  } catch (e) {}
  const all = stored();
  if (name in all) {
    delete all[name];
    store(all);
  }
}

export function areaClearAll(everything) {
  const all = stored();
  let n = 0;
  for (const [name, dimId] of Object.entries(all)) {
    try {
      if (world.getDimension(dimId).runCommand("tickingarea remove " + name).successCount > 0) n++;
    } catch (e) {}
  }
  store({});
  if (everything) {
    for (const id of ["minecraft:overworld", "minecraft:nether", "minecraft:the_end"]) {
      try {
        world.getDimension(id).runCommand("tickingarea remove_all");
      } catch (e) {}
    }
  }
  return n;
}

system.runTimeout(() => {
  const all = stored();
  for (const [name, dimId] of Object.entries(all)) {
    try {
      world.getDimension(dimId).runCommand("tickingarea remove " + name);
    } catch (e) {}
  }
  store({});
}, 20);
