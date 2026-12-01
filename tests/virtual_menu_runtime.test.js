import test from "node:test";
import assert from "node:assert/strict";
import {
  clearAllBuildSessions,
  getBuildSession,
} from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_session_store.js";
import {
  openVirtualMenuRuntime,
  endVirtualMenuInteraction,
  finalizeVirtualMenuRuntime,
  resumeVirtualMenuRuntime,
} from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_menu_runtime.js";

const config = {
  blockId: "ots_hotem:builder_table",
  displayId: "ots_hotem:builder_table_display",
  menuOrder: ["single", "mega", "environment", "build_misc"],
  propertyLimit: { single: 45, mega: 27, environment: 20, build_misc: 48 },
  strProps: {
    single: "ots_hotem:builder_table_display.str.1",
    mega: "ots_hotem:builder_table_display.str.2",
    environment: "ots_hotem:builder_table_display.str.3",
    build_misc: "ots_hotem:builder_table_display.str.4",
  },
  menuCols: 4,
};

function fixture(playerId = "player-1", menuConfig = config) {
  clearAllBuildSessions();
  const player = { id: playerId };
  const properties = new Map();
  let removed = false;
  const displayEntity = {
    id: "display-1",
    typeId: menuConfig.displayId,
    isValid: true,
    tags: new Set(),
    addTag(tag) { this.tags.add(tag); },
    hasTag(tag) { return this.tags.has(tag); },
    setProperty(key, value) { properties.set(key, value); },
    getProperty(key) { return properties.get(key); },
    remove() { removed = true; this.isValid = false; },
    get removed() { return removed; },
  };
  const mascotEntity = {
    id: "mascot-1", typeId: menuConfig.blockId === "ots_hotem:plot_table" ? "ots_hotem:allay" : "ots_hotem:chicken",
    isValid: true, tags: new Set(), addTag(tag) { this.tags.add(tag); },
    hasTag(tag) { return this.tags.has(tag); }, remove() { this.isValid = false; },
  };
  const entityProperties = new Map();
  displayEntity.setDynamicProperty = (key, value) => entityProperties.set(key, value);
  displayEntity.getDynamicProperty = key => entityProperties.get(key);
  const dimension = {
    id: "minecraft:overworld",
    getEntities() { return [displayEntity, mascotEntity]; },
    spawnEntity(typeId, location) {
      if (typeId === menuConfig.displayId) {
        this.spawnLocation = location;
        return displayEntity;
      }
      assert.equal(typeId, mascotEntity.typeId);
      return mascotEntity;
    },
  };
  player.dimension = dimension;
  return { player, dimension, displayEntity, mascotEntity, properties };
}

test("opens the original display UI at a virtual anchor with isolated session", () => {
  const f = fixture();
  const opened = openVirtualMenuRuntime({
    player: f.player,
    dimension: f.dimension,
    anchor: { x: 10.8, y: 64.9, z: -4.2 },
    config,
    mode: "builder",
    cardinalDirection: "east",
    tick: 20,
  });
  assert.deepEqual(f.dimension.spawnLocation, { x: 10.5, y: 64, z: -4.5 });
  assert.equal(opened.session.phase, "browsing");
  assert.equal(opened.session.category, "single");
  assert.equal(opened.session.displayEntityId, "display-1");
  assert.equal(opened.context.playerId, f.player.id);
  assert.equal(opened.context.direction, "east");
  assert.equal(f.properties.get(config.displayId + ".interact"), true);
  assert.equal(f.displayEntity.hasTag("houseforge:virtual"), true);
  assert.equal(f.properties.get(config.displayId + ".menu"), "single");
  assert.equal(getBuildSession(f.player).displayEntityId, "display-1");
});

test("prevents a second active session for the same player", () => {
  const f = fixture();
  const args = {
    player: f.player, dimension: f.dimension,
    anchor: { x: 0, y: 64, z: 0 }, config, tick: 1,
  };
  openVirtualMenuRuntime(args);
  assert.throws(() => openVirtualMenuRuntime(args), /active HouseForge session/);
});

test("rolls back spawned display if initialization fails", () => {
  const f = fixture();
  assert.throws(() => openVirtualMenuRuntime({
    player: f.player,
    dimension: f.dimension,
    anchor: { x: 0, y: 64, z: 0 },
    config,
    onDisplaySpawned() { throw new Error("initializer failure"); },
  }), /initializer failure/);
  assert.equal(f.displayEntity.removed, true);
  assert.equal(getBuildSession(f.player), undefined);
});

test("ending UI interaction preserves display and session for later build lifecycle", () => {
  const f = fixture();
  openVirtualMenuRuntime({
    player: f.player, dimension: f.dimension,
    anchor: { x: 0, y: 64, z: 0 }, config, tick: 7,
  });
  assert.equal(endVirtualMenuInteraction(f.player, f.displayEntity), true);
  assert.equal(f.displayEntity.removed, false);
  assert.equal(f.properties.get(config.displayId + ".interact"), false);
  assert.equal(getBuildSession(f.player).phase, "browsing");
  assert.equal(getBuildSession(f.player).displayEntityId, "display-1");
  const closed = finalizeVirtualMenuRuntime(f.player, f.displayEntity, "cancelled");
  assert.equal(closed.phase, "cancelled");
  assert.equal(f.displayEntity.removed, true);
});

test("does not affect a player without this active session", () => {
  const f = fixture();
  openVirtualMenuRuntime({
    player: f.player, dimension: f.dimension,
    anchor: { x: 0, y: 64, z: 0 }, config, tick: 7,
  });
  assert.equal(endVirtualMenuInteraction(
    { id: "different-player" }, f.displayEntity
  ), false);
});

test("virtual Plot sessions retain the original player-placed plot marker", () => {
  const plotConfig = {
    ...config,
    blockId: "ots_hotem:plot_table",
    displayId: "ots_hotem:plot_table_display",
    menuOrder: ["secondhouse", "yard", "crop", "animal", "workshop", "plot_misc"],
    propertyLimit: { secondhouse: 30, yard: 27, crop: 53, animal: 25, workshop: 27, plot_misc: 6 },
    strProps: {
      secondhouse: "plot.str.1", yard: "plot.str.2", crop: "plot.str.3",
      animal: "plot.str.4", workshop: "plot.str.5", plot_misc: "plot.str.6",
    },
    menuCols: 3,
  };
  const f = fixture("plot-player", plotConfig);
  openVirtualMenuRuntime({
    player: f.player, dimension: f.dimension,
    anchor: { x: 0, y: 64, z: 0 }, config: plotConfig, mode: "plot",
  });
  assert.equal(f.displayEntity.hasTag("houseforge:virtual"), true);
  assert.equal(f.displayEntity.hasTag("ots_hotem:player_placed"), true);
});

test("resumes the same active virtual display without spawning a duplicate", () => {
  const f = fixture();
  const first = openVirtualMenuRuntime({
    player: f.player, dimension: f.dimension,
    anchor: { x: 10, y: 64, z: -4 }, config, mode: "builder", tick: 1,
  });
  let spawnCount = 0;
  const originalSpawn = f.dimension.spawnEntity;
  f.dimension.spawnEntity = (...args) => { spawnCount++; return originalSpawn.apply(f.dimension, args); };
  const resumed = resumeVirtualMenuRuntime({ player: f.player, config });
  assert.equal(resumed.resumed, true);
  assert.equal(resumed.displayEntity, first.displayEntity);
  assert.equal(resumed.session.displayEntityId, first.displayEntity.id);
  assert.equal(spawnCount, 0);
});
