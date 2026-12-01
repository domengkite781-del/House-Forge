import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveGridMovement,
  resolveMenuMovement,
  toSessionSelectionIndex,
  toLegacyStructureSlot,
} from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_menu_navigation.js";

test("grid navigation wraps horizontally and preserves row/column behavior", () => {
  assert.equal(resolveGridMovement({ index: 0, itemCount: 10, x: -1 }), 9);
  assert.equal(resolveGridMovement({ index: 9, itemCount: 10, x: 1 }), 0);
  assert.equal(resolveGridMovement({ index: 4, itemCount: 10, y: -1 }), 0);
  assert.equal(resolveGridMovement({ index: 0, itemCount: 10, y: 1 }), 8);
});

test("grid navigation handles short final rows without selecting missing slots", () => {
  assert.equal(resolveGridMovement({ index: 7, itemCount: 10, columns: 4, y: -1 }), 3);
  assert.equal(resolveGridMovement({ index: 9, itemCount: 10, columns: 4, y: 1 }), 5);
});

test("main menu navigation clamps a short final row like the original UI", () => {
  assert.equal(resolveMenuMovement({ index: 2, itemCount: 5, columns: 2, y: -1 }), 4);
  assert.equal(resolveMenuMovement({ index: 4, itemCount: 5, columns: 2, y: 1 }), 2);
});

test("diagonal and neutral input do not change the selection", () => {
  assert.equal(resolveGridMovement({ index: 3, itemCount: 12, x: 1, y: -1 }), 3);
  assert.equal(resolveGridMovement({ index: 3, itemCount: 12 }), 3);
});

test("legacy one-based slots round-trip to zero-based session indices", () => {
  assert.equal(toSessionSelectionIndex(1, 45), 0);
  assert.equal(toSessionSelectionIndex(45, 45), 44);
  assert.equal(toLegacyStructureSlot(44, 45), 45);
  assert.throws(() => toSessionSelectionIndex(0, 45), RangeError);
  assert.throws(() => toLegacyStructureSlot(45, 45), RangeError);
});

test("invalid grid coordinates and movement values are rejected", () => {
  assert.throws(() => resolveGridMovement({ index: 10, itemCount: 10 }), RangeError);
  assert.throws(() => resolveGridMovement({ index: 0, itemCount: 10, x: Infinity }), TypeError);
});
