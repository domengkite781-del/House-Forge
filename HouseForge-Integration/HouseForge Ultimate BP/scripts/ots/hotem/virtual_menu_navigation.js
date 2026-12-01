/**
 * Pure navigation math shared by the legacy joystick menu and the upcoming
 * virtual-session controller. No Bedrock objects or world mutations live here.
 */

function assertCount(value, label) {
  if (!Number.isInteger(value) || value < 1) {
    throw new TypeError(`${label} must be an integer >= 1.`);
  }
}

function normalizeAxis(value) {
  if (!Number.isFinite(value)) throw new TypeError("Movement axes must be finite numbers.");
  return value < 0 ? -1 : value > 0 ? 1 : 0;
}

/**
 * Resolve directional movement in a row-major grid using House Builder's
 * existing wrap rules, including short final rows and vertical column wrap.
 * x/y are normalized direction signs: x=-1 left, x=1 right, y=1 up, y=-1 down.
 */
export function resolveGridMovement({ index, itemCount, columns = 4, x = 0, y = 0 }) {
  assertCount(itemCount, "itemCount");
  assertCount(columns, "columns");
  if (!Number.isInteger(index) || index < 0 || index >= itemCount) {
    throw new RangeError("index must identify an existing zero-based grid item.");
  }

  const dx = normalizeAxis(x);
  const dy = normalizeAxis(y);
  if ((dx !== 0 && dy !== 0) || (dx === 0 && dy === 0)) return index;
  if (dx !== 0) return (index + dx + itemCount) % itemCount;

  const row = Math.floor(index / columns);
  const col = index % columns;
  const rowCount = Math.ceil(itemCount / columns);
  const nextRow = (row - dy + rowCount) % rowCount;
  let next = nextRow * columns + col;

  if (next >= itemCount) {
    next = dy > 0 ? itemCount - 1 : col;
  }
  return next;
}

/** Resolve directional movement in the row-major main category menu. */
export function resolveMenuMovement({ index, itemCount, columns = itemCount, x = 0, y = 0 }) {
  assertCount(itemCount, "itemCount");
  assertCount(columns, "columns");
  if (!Number.isInteger(index) || index < 0 || index >= itemCount) {
    throw new RangeError("index must identify an existing menu item.");
  }

  const dx = normalizeAxis(x);
  const dy = normalizeAxis(y);
  if ((dx !== 0 && dy !== 0) || (dx === 0 && dy === 0)) return index;
  if (dx !== 0) return (index + dx + itemCount) % itemCount;

  const rowCount = Math.ceil(itemCount / columns);
  const row = Math.floor(index / columns);
  const col = index % columns;
  const nextRow = (row - dy + rowCount) % rowCount;
  const candidate = nextRow * columns + col;
  return candidate < itemCount ? candidate : itemCount - 1;
}

/** Convert an old one-based structure slot to a zero-based session index. */
export function toSessionSelectionIndex(slot, itemCount) {
  assertCount(itemCount, "itemCount");
  if (!Number.isInteger(slot) || slot < 1 || slot > itemCount) {
    throw new RangeError("slot must be a valid one-based structure slot.");
  }
  return slot - 1;
}

/** Convert a zero-based session index back to the legacy one-based slot. */
export function toLegacyStructureSlot(index, itemCount) {
  assertCount(itemCount, "itemCount");
  if (!Number.isInteger(index) || index < 0 || index >= itemCount) {
    throw new RangeError("index must identify an existing structure.");
  }
  return index + 1;
}
