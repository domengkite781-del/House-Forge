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
  assert.equal(resolveGridMovement({ index: 4, itemCount: 10, y: -1 }), 8);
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


test("exhaustively preserves the original joystick rules across all House Builder catalog sizes", () => {
  const oldGrid = (value, max, x, y) => {
    const cols = 4;
    const row = Math.floor((value - 1) / cols);
    const col = (value - 1) % cols;
    let next = value;
    if (x === 1 && y === 0) next = value + 1 > max ? 1 : value + 1;
    else if (x === -1 && y === 0) next = value - 1 < 1 ? max : value - 1;
    else if (x === 0 && y === 1) {
      next = value - cols;
      if (next < 1) {
        const lastRowStart = Math.floor((max - 1) / cols) * cols;
        next = Math.min(lastRowStart + col + 1, max);
      }
    } else if (x === 0 && y === -1) {
      next = value + cols;
      if (next > max) next = col + 1;
    }
    return next - 1;
  };

  const oldMenu = (index, count, columns, x, y) => {
    const rows = Math.ceil(count / columns);
    const row = Math.floor(index / columns);
    const col = index % columns;
    let next = index;
    if (x === -1 && y === 0) next = (index - 1 + count) % count;
    else if (x === 1 && y === 0) next = (index + 1) % count;
    else if (x === 0 && y === 1) {
      const nextRow = (row - 1 + rows) % rows;
      next = nextRow * columns + col;
      if (next >= count) next = count - 1;
    } else if (x === 0 && y === -1) {
      const nextRow = (row + 1) % rows;
      next = nextRow * columns + col;
      if (next >= count) next = count - 1;
    }
    return next;
  };

  const directions = [[-1, 0], [1, 0], [0, 1], [0, -1]];
  for (let count = 1; count <= 308; count++) {
    for (let index = 0; index < count; index++) {
      for (const [x, y] of directions) {
        assert.equal(
          resolveGridMovement({ index, itemCount: count, columns: 4, x, y }),
          oldGrid(index + 1, count, x, y),
          `grid mismatch: count=${count}, index=${index}, x=${x}, y=${y}`
        );
      }
    }
    for (let columns = 1; columns <= Math.min(count, 8); columns++) {
      for (let index = 0; index < count; index++) {
        for (const [x, y] of directions) {
          assert.equal(
            resolveMenuMovement({ index, itemCount: count, columns, x, y }),
            oldMenu(index, count, columns, x, y),
            `menu mismatch: count=${count}, columns=${columns}, index=${index}, x=${x}, y=${y}`
          );
        }
      }
    }
  }
});
