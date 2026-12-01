/**
 * Pure virtual menu/session controller for HouseForge.
 *
 * This module owns per-player menu state and lifecycle transitions only.
 * It deliberately performs no Bedrock world mutations and never emulates
 * a physical Block. The original placement engine remains responsible for
 * preview/build operations once its handlers are migrated to this contract.
 */
import {
  getBuildSession,
  updateBuildSession,
  closeBuildSession,
} from "./virtual_session_store.js";
import { resolveGridMovement } from "./virtual_menu_navigation.js";

function requireSession(player) {
  const session = getBuildSession(player);
  if (!session) throw new Error("No active HouseForge virtual session.");
  return session;
}

function requireBrowsingSession(player) {
  const session = requireSession(player);
  if (session.phase !== "browsing") {
    throw new Error("Virtual menu navigation is only allowed while browsing.");
  }
  return session;
}

function requirePositiveCount(itemCount) {
  if (!Number.isInteger(itemCount) || itemCount < 1) {
    throw new TypeError("itemCount must be a positive integer.");
  }
}

/** Select a category and reset its zero-based item cursor. */
export function setVirtualMenuCategory(player, category, itemCount, tick) {
  if (typeof category !== "string" || !category.trim()) {
    throw new TypeError("A non-empty category is required.");
  }
  requirePositiveCount(itemCount);
  const session = requireSession(player);
  if (session.phase !== "opening" && session.phase !== "browsing") {
    throw new Error("A category can only be selected while opening or browsing.");
  }
  return updateBuildSession(player, {
    phase: "browsing",
    category,
    page: 0,
    selectionIndex: 0,
    selectedStructure: undefined,
    placementOrigin: undefined,
    placementRotation: undefined,
  }, tick);
}

/** Move the zero-based cursor using the same tested rules as the joystick UI. */
export function moveVirtualMenuSelection(player, {
  itemCount,
  columns = 4,
  x = 0,
  y = 0,
  tick,
}) {
  requirePositiveCount(itemCount);
  const session = requireBrowsingSession(player);
  if (!session.category) throw new Error("Choose a category before navigating structures.");
  if (session.selectionIndex >= itemCount) {
    throw new RangeError("The stored selection is outside the current category.");
  }
  const selectionIndex = resolveGridMovement({
    index: session.selectionIndex,
    itemCount,
    columns,
    x,
    y,
  });
  if (selectionIndex === session.selectionIndex) return session;
  return updateBuildSession(player, { selectionIndex }, tick);
}

/** Set the cursor directly after validating it against the category size. */
export function setVirtualMenuSelection(player, selectionIndex, itemCount, tick) {
  requirePositiveCount(itemCount);
  const session = requireBrowsingSession(player);
  if (!session.category) throw new Error("Choose a category before selecting a structure.");
  if (!Number.isInteger(selectionIndex) || selectionIndex < 0 || selectionIndex >= itemCount) {
    throw new RangeError("selectionIndex must identify an existing category item.");
  }
  return updateBuildSession(player, { selectionIndex }, tick);
}

/** Record the chosen structure and preview origin without touching the world. */
export function beginVirtualPreview(player, {
  structureId,
  placementOrigin,
  placementRotation,
  tick,
}) {
  if (typeof structureId !== "string" || !structureId.trim()) {
    throw new TypeError("A valid structure id is required.");
  }
  const session = requireSession(player);
  if (session.phase !== "browsing" && session.phase !== "previewing") {
    throw new Error("Preview can only begin from browsing or an existing preview.");
  }
  return updateBuildSession(player, {
    phase: "previewing",
    selectedStructure: structureId,
    placementOrigin,
    placementRotation,
  }, tick);
}

/** Confirm a preview before the legacy placement engine starts building. */
export function confirmVirtualSelection(player, tick) {
  const session = requireSession(player);
  if (session.phase !== "previewing" || !session.selectedStructure) {
    throw new Error("A valid preview is required before confirming a structure.");
  }
  return updateBuildSession(player, { phase: "selected" }, tick);
}

/** Mark the hand-off to the existing placement engine. */
export function startVirtualBuild(player, tick) {
  const session = requireSession(player);
  if (session.phase !== "selected" || !session.selectedStructure) {
    throw new Error("A confirmed structure is required before building.");
  }
  return updateBuildSession(player, { phase: "building" }, tick);
}

/** End the session after the placement engine reports successful completion. */
export function completeVirtualBuild(player) {
  const session = requireSession(player);
  if (session.phase !== "building") {
    throw new Error("Only an active build can be completed.");
  }
  return closeBuildSession(player, "completed");
}

/** Cancel from any non-terminal session phase. */
export function cancelVirtualBuild(player) {
  const session = requireSession(player);
  if (["completed", "cancelled", "closing"].includes(session.phase)) {
    throw new Error("The virtual session is already terminal.");
  }
  return closeBuildSession(player, "cancelled");
}
