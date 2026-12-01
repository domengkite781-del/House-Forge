import test from "node:test";
import assert from "node:assert/strict";
import { createVirtualMenuContext } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_menu_context.js";

const config = {
  blockId: "ots_hotem:builder_table",
  hasConnect: true,
  displayId: "ots_hotem:builder_table_display",
  menuOrder: ["single", "mega", "environment", "build_misc"],
  propertyLimit: { single: 45, mega: 27, environment: 20, build_misc: 48 },
  strProps: {
    single: "str.1", mega: "str.2", environment: "str.3", build_misc: "str.4",
  },
  menuCols: 4,
};
function fixture(overrides = {}) {
  const dimension = { id: "minecraft:overworld" };
  const player = overrides.player ?? { id: "player-1" };
  const session = {
    playerId: player.id,
    dimension,
    dimensionId: dimension.id,
    anchor: { x: 10.9, y: 64, z: -4.2 },
    mode: "builder",
    phase: "browsing",
    cardinalDirection: "north",
    displayEntityId: "display-1",
  };
  const displayEntity = {
    id: "display-1",
    typeId: config.displayId,
    dimension,
  };
  return {
    player,
    session: { ...session, ...overrides.session },
    config: overrides.config ?? config,
    displayEntity: overrides.displayEntity ?? displayEntity,
  };
}

test("creates immutable context from real player/session/display references", () => {
  const context = createVirtualMenuContext(fixture());
  assert.equal(context.playerId, "player-1");
  assert.equal(context.mode, "builder");
  assert.equal(context.phase, "browsing");
  assert.equal(context.rotation, 180);
  assert.equal(context.isVirtual, true);
  assert.equal(context.blockId, config.blockId);
  assert.equal(context.hasConnect, true);
  assert.deepEqual(context.ownPositions, [{ x: 10, y: 64, z: -5 }]);
  assert.deepEqual(context.location, { x: 10, y: 64, z: -5 });
  assert.deepEqual(context.center, { x: 10.5, y: 64.5, z: -4.5 });
  assert.deepEqual(context.offset(2, 1, -3), { x: 12, y: 65, z: -8 });
  assert.deepEqual(context.bounds(3, 4, 5), {
    from: { x: 10, y: 64, z: -5 },
    to: { x: 13, y: 68, z: 0 },
  });
  assert.equal(Object.isFrozen(context), true);
  assert.equal(Object.isFrozen(context.menuOrder), true);
});

test("rejects cross-player, stale display, and cross-dimension sessions", () => {
  assert.throws(() => createVirtualMenuContext(fixture({
    player: { id: "player-2" },
    session: { playerId: "player-1" },
  })), /different player/);
  assert.throws(() => createVirtualMenuContext(fixture({
    session: { displayEntityId: "other-display" },
  })), /does not belong/);
  assert.throws(() => createVirtualMenuContext(fixture({
    displayEntity: {
      id: "display-1",
      typeId: config.displayId,
      dimension: { id: "minecraft:nether" },
    },
  })), /different dimension/);
});

test("rejects terminal phases and malformed category configuration", () => {
  assert.throws(() => createVirtualMenuContext(fixture({
    session: { phase: "cancelled" },
  })), /active session phase/);
  assert.throws(() => createVirtualMenuContext(fixture({
    config: { ...config, propertyLimit: { ...config.propertyLimit, single: 0 } },
  })), /structure count/);
});

test("does not expose or emulate physical Block mutation methods", () => {
  const context = createVirtualMenuContext(fixture());
  assert.equal("setType" in context, false);
  assert.equal("setPermutation" in context, false);
  assert.equal("block" in context, false);
});
