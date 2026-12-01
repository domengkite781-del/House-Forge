import test from "node:test";
import assert from "node:assert/strict";
import { registerHouseForgeCompass } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_compass_item_hook.js";

const configs = {
  "ots_hotem:builder_table": { displayId: "builder-display", menuOrder: ["single"], propertyLimit: { single: 45 }, strProps: { single: "slot" } },
  "ots_hotem:plot_table": { displayId: "plot-display", menuOrder: ["yard"], propertyLimit: { yard: 27 }, strProps: { yard: "plot-slot" } },
};

function fixture() {
  let listener;
  const world = { afterEvents: { itemUse: { subscribe(callback) { listener = callback; return "subscription"; } } } };
  const system = { currentTick: 120 };
  const properties = new Map();
  const messages = [];
  const player = {
    id: "compass-player",
    location: { x: 0, y: 64, z: 0 },
    dimension: { id: "minecraft:overworld" },
    isSneaking: false,
    getRotation() { return { y: 0 }; },
    getDynamicProperty(key) { return properties.get(key); },
    setDynamicProperty(key, value) { properties.set(key, value); },
    sendMessage(message) { messages.push(message); },
  };
  return { world, system, player, properties, messages, getListener: () => listener };
}

test("registers one item-use listener and opens Builder mode by default", () => {
  const f = fixture();
  const opened = [];
  const started = [];
  assert.equal(registerHouseForgeCompass({
    world: f.world, system: f.system, configs,
    openRuntime(args) { opened.push(args); return { context: { id: "virtual-context" } }; },
    startInteraction(player, context) { started.push([player.id, context.id]); },
  }), "subscription");
  f.getListener()({ source: f.player, itemStack: { typeId: "houseforge:houseforge_compass" } });
  assert.equal(opened[0].mode, "builder");
  assert.deepEqual(started, [["compass-player", "virtual-context"]]);
});

test("sneak-use toggles the saved mode and next use opens Plot", () => {
  const f = fixture();
  const opened = [];
  registerHouseForgeCompass({
    world: f.world, system: f.system, configs,
    openRuntime(args) { opened.push(args); return { context: {} }; },
    startInteraction() {},
  });
  f.player.isSneaking = true;
  f.getListener()({ source: f.player, itemStack: { typeId: "houseforge:houseforge_compass" } });
  assert.equal(f.properties.get("houseforge:compass_mode"), "plot");
  assert.match(f.messages[0], /Plot/);
  f.player.isSneaking = false;
  f.getListener()({ source: f.player, itemStack: { typeId: "houseforge:houseforge_compass" } });
  assert.equal(opened[0].mode, "plot");
});

test("ignores unrelated items", () => {
  const f = fixture();
  let opened = false;
  registerHouseForgeCompass({
    world: f.world, system: f.system, configs,
    openRuntime() { opened = true; return { context: {} }; },
    startInteraction() {},
  });
  f.getListener()({ source: f.player, itemStack: { typeId: "minecraft:stick" } });
  assert.equal(opened, false);
});
