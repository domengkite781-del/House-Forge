/**
 * Owns the real player camera/input loop for a virtual HouseForge menu.
 * It never creates a fake Block or mutates the world as a table surrogate.
 */
import {
  applyVirtualJoystickMovement,
  applyVirtualAccept,
  applyVirtualBack,
} from "./virtual_menu_display_bridge.js";

function requireMethod(target, name, label) {
  if (typeof target?.[name] !== "function") {
    throw new TypeError(label + "." + name + " must be a function.");
  }
}

export function startVirtualMenuInteraction({
  world, system, player, context, config, structureSlots,
  onAction = () => {},
  onStop = () => {},
  hudElements,
  hudVisibilityHide = "hide",
  inputDelay = 1,
}) {
  if (!world?.afterEvents?.playerButtonInput?.subscribe ||
      !system?.afterEvents?.scriptEventReceive?.subscribe ||
      typeof system.runInterval !== "function" ||
      typeof system.clearRun !== "function" ||
      !Array.isArray(hudElements) || !hudElements.length ||
      !Number.isInteger(inputDelay) || inputDelay < 0) {
    throw new TypeError("Bedrock world/system event and interval APIs are required.");
  }
  if (!player || player.id !== context?.playerId ||
      !context?.isVirtual || !context.displayEntity ||
      context.displayEntityId !== context.displayEntity.id ||
      context.displayEntity.typeId !== config?.displayId) {
    throw new Error("A matching live virtual menu context is required.");
  }
  requireMethod(player.inputPermissions, "setPermissionCategory", "player.inputPermissions");
  requireMethod(player.camera, "setCamera", "player.camera");
  requireMethod(player.camera, "setFov", "player.camera");
  requireMethod(player.onScreenDisplay, "setHudVisibility", "player.onScreenDisplay");
  requireMethod(player, "teleport", "player");

  const entity = context.displayEntity;
  if (!entity.isValid) throw new Error("The virtual display entity is no longer valid.");

  const head = player.getHeadLocation();
  const dummy = config.dummyId
    ? context.dimension.spawnEntity(config.dummyId, head)
    : undefined;
  let lastInputTime = 0;
  let lastMovementState = { x: 0, y: 0 };
  let stopped = false;
  let intervalId;

  const eventIds = config.blockId === "ots_hotem:plot_table"
    ? { accept: "ots_hotem:plot_table.accept", back: "ots_hotem:plot_table.back" }
    : { accept: "ots_hotem:builder_table.accept", back: "ots_hotem:builder_table.back" };

  const scriptEventToken = system.afterEvents.scriptEventReceive.subscribe(event => {
    if (stopped || event.sourceEntity?.id !== player.id || !event.sourceEntity.isValid) return;
    if (event.id !== eventIds.accept && event.id !== eventIds.back) return;
    if (event.message !== event.id) return;

    try {
      const result = event.id === eventIds.accept
        ? applyVirtualAccept({ player, entity, config, structureSlots, tick: system.currentTick })
        : applyVirtualBack({ player, entity, config, tick: system.currentTick });
      onAction(result, Object.freeze({ stop }));
    } catch (error) {
      player.sendMessage?.("§cHouseForge menu input failed: " + String(error?.message ?? error));
    }
  });

  const buttonToken = world.afterEvents.playerButtonInput.subscribe(event => {
    if (stopped || event.player?.id !== player.id ||
        event.button !== "Sneak" || event.newButtonState !== "Pressed") return;
    stop("user_exit");
  });

  function stop(reason) {
    if (stopped) return false;
    stopped = true;
    if (intervalId !== undefined) system.clearRun(intervalId);
    try { system.afterEvents.scriptEventReceive.unsubscribe(scriptEventToken); } catch {}
    try { world.afterEvents.playerButtonInput.unsubscribe(buttonToken); } catch {}
    try {
      player.inputPermissions.setPermissionCategory(1, true);
      player.inputPermissions.setPermissionCategory(4, true);
      player.inputPermissions.setPermissionCategory(6, true);
      player.camera.clear();
      player.camera.setFov({ fov: 70 });
      player.onScreenDisplay.resetHudElementsVisibility();
      player.setDynamicProperty?.("ots_hotem:on_interact", false);
      player.setDynamicProperty?.("ots_hotem:loop", undefined);
      if (entity.isValid) entity.setProperty(config.displayId + ".interact", false);
      if (dummy?.isValid) dummy.remove();
    } catch {}
    onStop(reason);
    return true;
  }

  entity.setProperty(config.displayId + ".interact", true);
  player.inputPermissions.setPermissionCategory(1, false);
  player.inputPermissions.setPermissionCategory(4, false);
  player.inputPermissions.setPermissionCategory(6, false);
  player.camera.setCamera("minecraft:free", {
    location: { x: context.center.x, y: context.location.y + 64.5, z: context.center.z },
    rotation: { x: 0, y: 180 },
  });
  player.camera.setFov({ fov: player.getDynamicProperty?.("ots_hotem:setting_ui_scale") ?? 95 });
  player.onScreenDisplay.setHudVisibility(hudVisibilityHide, hudElements);
  player.setDynamicProperty?.("ots_hotem:on_interact", true);

  intervalId = system.runInterval(() => {
    try {
      if (stopped || !player.isValid || player.isSneaking ||
          !entity.isValid || player.getDynamicProperty?.("ots_hotem:on_interact") === false) {
        stop("invalid_or_exit");
        return;
      }
      const movement = player.inputInfo.getMovementVector();
      const status = applyVirtualJoystickMovement({
        player, entity, config, movement, lastMovementState,
        currentTick: system.currentTick, lastInputTime,
        delay: inputDelay, tick: system.currentTick,
      });
      if (status.shouldUpdate) {
        lastInputTime = system.currentTick;
        lastMovementState = status.movement;
      }
      player.teleport(player.location, {
        facingLocation: {
          x: context.center.x,
          y: context.location.y - 1,
          z: context.center.z,
        },
      });
      if (dummy?.isValid) dummy.teleport(player.getHeadLocation());
    } catch (error) {
      stop("runtime_error");
      player.sendMessage?.("§cHouseForge menu closed: " + String(error?.message ?? error));
    }
  }, 1);
  player.setDynamicProperty?.("ots_hotem:loop", intervalId);

  return Object.freeze({ stop, intervalId, scriptEventToken, buttonToken });
}
