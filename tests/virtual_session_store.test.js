import test from "node:test";
import assert from "node:assert/strict";
import {
  createBuildSession, getBuildSession, updateBuildSession,
  closeBuildSession, clearBuildSession, clearAllBuildSessions,
  getBuildSessionCount,
} from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_session_store.js";

const dimension = { id: "minecraft:overworld" };
const player = id => ({ id });

test("isolates concurrent players and returns detached snapshots", () => {
  clearAllBuildSessions();
  const a = createBuildSession({ player: player("a"), dimension, location: {x:1.8,y:64,z:-2} });
  const b = createBuildSession({ player: player("b"), dimension, location: {x:9,y:70,z:4}, mode:"plot" });
  assert.deepEqual(a.anchor, {x:1,y:64,z:-2});
  assert.equal(b.mode, "plot");
  a.anchor.x = 999;
  assert.equal(getBuildSession("a").anchor.x, 1);
  assert.equal(getBuildSessionCount(), 2);
});

test("enforces lifecycle transitions and allows normal preview/build completion", () => {
  clearAllBuildSessions();
  createBuildSession({ player: player("p"), dimension, location: {x:0,y:64,z:0} });
  assert.throws(() => updateBuildSession("p", {phase:"completed"}), /Invalid session transition/);
  updateBuildSession("p", {phase:"browsing", category:"single", page:2});
  updateBuildSession("p", {phase:"previewing", selectedStructure:"cottage"});
  updateBuildSession("p", {phase:"selected", selectionIndex:3});
  updateBuildSession("p", {phase:"building", placementOrigin:{x:5,y:64,z:5}});
  const final = closeBuildSession("p", "completed");
  assert.equal(final.phase, "completed");
  assert.equal(getBuildSession("p"), undefined);
});

test("rejects invalid fields, indexes, locations and duplicate active sessions", () => {
  clearAllBuildSessions();
  createBuildSession({ player: player("p"), dimension, location: {x:0,y:64,z:0} });
  assert.throws(() => createBuildSession({ player:player("p"), dimension, location:{x:1,y:2,z:3} }), /already has an active/);
  assert.throws(() => updateBuildSession("p", {page:-1}), /page must/);
  assert.throws(() => updateBuildSession("p", {selectionIndex:1.5}), /selectionIndex must/);
  assert.throws(() => updateBuildSession("p", {playerId:"other"}), /immutable/);
  assert.throws(() => updateBuildSession("p", {placementOrigin:{x:NaN,y:1,z:2}}), /finite/);
  clearBuildSession("p");
});

test("cancel closes and removes only the requested player's session", () => {
  clearAllBuildSessions();
  createBuildSession({ player:player("a"), dimension, location:{x:0,y:0,z:0} });
  createBuildSession({ player:player("b"), dimension, location:{x:1,y:1,z:1} });
  updateBuildSession("a", {phase:"browsing"});
  const result = closeBuildSession("a", "cancelled");
  assert.equal(result.phase, "cancelled");
  assert.ok(getBuildSession("b"));
  assert.equal(getBuildSessionCount(), 1);
  assert.equal(clearAllBuildSessions(), 1);
});
