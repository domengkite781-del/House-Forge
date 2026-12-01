import test from "node:test";
import assert from "node:assert/strict";
import { clearAllBuildSessions } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_session_store.js";
import { openVirtualMenuRuntime } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_menu_runtime.js";
import { startVirtualMenuInteraction } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_menu_interaction_controller.js";

const config = {
  blockId: "ots_hotem:builder_table",
  displayId: "ots_hotem:builder_table_display",
  dummyId: "ots_hotem:builder_table_dummy",
  menuOrder: ["single", "mega", "environment", "build_misc"],
  propertyLimit: { single: 45, mega: 27, environment: 20, build_misc: 48 },
  strProps: {
    single: "str.1", mega: "str.2", environment: "str.3", build_misc: "str.4",
  },
  menuCols: 4,
};

function fixture() {
  clearAllBuildSessions();
  const props = new Map();
  const display = {
    id: "display-1", typeId: config.displayId, isValid: true,
    setProperty(key, value) { props.set(key, value); },
    getProperty(key) { return props.get(key); },
    addTag() {}, remove() { this.isValid = false; },
  };
  const mascot = {
    id: "mascot-1", typeId: "ots_hotem:chicken", isValid: true,
    tags: new Set(), addTag(tag) { this.tags.add(tag); }, hasTag(tag) { return this.tags.has(tag); },
    remove() { this.isValid = false; },
  };
  const dummy = { id: "dummy-1", isValid: true, remove() { this.isValid = false; }, teleport() {} };
  const displayProps = new Map();
  display.setDynamicProperty = (key, value) => displayProps.set(key, value);
  display.getDynamicProperty = key => displayProps.get(key);
  const dimension = {
    id: "minecraft:overworld",
    spawnEntity(typeId) {
      if (typeId === config.displayId) return display;
      if (typeId === "ots_hotem:chicken" || typeId === "ots_hotem:allay") {
        mascot.typeId = typeId;
        return mascot;
      }
      return dummy;
    },
  };
  const calls = [];
  const player = {
    id: "player-1", isValid: true, isSneaking: false, location: { x: 0, y: 64, z: 0 },
    inputPermissions: { setPermissionCategory(...args) { calls.push(["permission", ...args]); } },
    camera: {
      setCamera(...args) { calls.push(["camera", ...args]); },
      setFov(...args) { calls.push(["fov", ...args]); },
      clear() { calls.push(["camera-clear"]); },
    },
    onScreenDisplay: {
      setHudVisibility(...args) { calls.push(["hud-hide", ...args]); },
      resetHudElementsVisibility() { calls.push(["hud-reset"]); },
    },
    inputInfo: { getMovementVector() { return { x: -1, y: 0 }; } },
    getHeadLocation() { return { x: 0, y: 65, z: 0 }; },
    getDynamicProperty(key) { return props.get(key); },
    setDynamicProperty(key, value) { props.set(key, value); },
    teleport(location, options) { calls.push(["teleport", location, options]); },
    sendMessage(message) { calls.push(["message", message]); },
  };
  let buttonListener, scriptListener, loop;
  const world = { afterEvents: { playerButtonInput: {
    subscribe(fn) { buttonListener = fn; return "button-token"; },
    unsubscribe(token) { calls.push(["button-unsubscribe", token]); },
  } } };
  const system = {
    currentTick: 10,
    afterEvents: { scriptEventReceive: {
      subscribe(fn) { scriptListener = fn; return "script-token"; },
      unsubscribe(token) { calls.push(["script-unsubscribe", token]); },
    } },
    runInterval(fn) { loop = fn; return 77; },
    clearRun(id) { calls.push(["clear-run", id]); },
  };
  const opened = openVirtualMenuRuntime({
    player, dimension, anchor: { x: 4, y: 64, z: 8 }, config, tick: 1,
  });
  return {
    player, dimension, display, dummy, calls, world, system, opened,
    getButton: () => buttonListener, getScript: () => scriptListener, getLoop: () => loop,
  };
}

test("starts the original-style camera/HUD loop and routes joystick movement", () => {
  const f = fixture();
  const actions = [];
  const controller = startVirtualMenuInteraction({
    world: f.world, system: f.system, player: f.player, context: f.opened.context,
    config, structureSlots: {}, hudElements: ["hotbar", "health"],
    hudVisibilityHide: "hide-enum", onAction: action => actions.push(action),
  });
  assert.equal(controller.intervalId, 77);
  assert.equal(f.player.getDynamicProperty("ots_hotem:loop"), 77);
  assert.ok(f.calls.some(call => call[0] === "camera"));
  assert.ok(f.calls.some(call => call[0] === "hud-hide" && call[1] === "hide-enum"));
  f.getLoop()();
  assert.equal(f.display.getProperty(config.displayId + ".menu"), "mega");
  assert.ok(f.calls.some(call => call[0] === "teleport"));
});

test("routes original display script events to virtual accept and back", () => {
  const f = fixture();
  const actions = [];
  startVirtualMenuInteraction({
    world: f.world, system: f.system, player: f.player, context: f.opened.context,
    config, structureSlots: {}, hudElements: ["hotbar"],
    onAction: action => actions.push(action),
  });
  f.getScript()({
    sourceEntity: f.player,
    id: "ots_hotem:builder_table.accept",
    message: "ots_hotem:builder_table.accept",
  });
  assert.equal(actions[0].action, "enter_category");
  assert.equal(f.display.getProperty(config.displayId + ".menu"), "in_single");
  f.getScript()({
    sourceEntity: f.player,
    id: "ots_hotem:builder_table.back",
    message: "ots_hotem:builder_table.back",
  });
  assert.equal(actions[1].changed, true);
  assert.equal(f.display.getProperty(config.displayId + ".menu"), "single");
});

test("sneak button stops the loop and restores player state without deleting session", () => {
  const f = fixture();
  const stopped = [];
  const controller = startVirtualMenuInteraction({
    world: f.world, system: f.system, player: f.player, context: f.opened.context,
    config, structureSlots: {}, hudElements: ["hotbar"],
    onStop: reason => stopped.push(reason),
  });
  f.getButton()({ player: f.player, button: "Sneak", newButtonState: "Pressed" });
  assert.equal(stopped[0], "user_exit");
  assert.ok(f.calls.some(call => call[0] === "clear-run" && call[1] === 77));
  assert.ok(f.calls.some(call => call[0] === "hud-reset"));
  assert.equal(f.opened.session.phase, "browsing");
  assert.equal(f.display.isValid, true);
  assert.equal(controller.stop("again"), false);
});
