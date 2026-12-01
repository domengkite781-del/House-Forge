import test from "node:test";
import assert from "node:assert/strict";
import { createVirtualAnchorContext } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_anchor_context.js";

const dimension = { id:"minecraft:overworld" };
const displayEntity = { id:"entity-1", typeId:"ots_hotem:builder_table_display" };
const config = { blockId:"ots_hotem:builder_table", displayId:"ots_hotem:builder_table_display" };
const session = { playerId:"player-1", mode:"builder", dimension, anchor:{x:10.9,y:64,z:-3.2}, cardinalDirection:"east" };

test("creates immutable data-only anchor context with exact coordinate helpers", () => {
  const ctx=createVirtualAnchorContext({session,displayEntity,config});
  assert.deepEqual(ctx.location,{x:10,y:64,z:-4});
  assert.deepEqual(ctx.center,{x:10.5,y:64.5,z:-3.5});
  assert.deepEqual(ctx.offset(2,1,-2),{x:12,y:65,z:-6});
  assert.deepEqual(ctx.bounds(3,5,7),{from:{x:10,y:64,z:-4},to:{x:13,y:69,z:3}});
  assert.equal(ctx.direction,"east");
  assert.equal(ctx.displayEntityId,"entity-1");
  assert.equal(ctx.setType,undefined);
  assert.equal(ctx.setPermutation,undefined);
});

test("rejects mismatched display entities and invalid dimensions", () => {
  assert.throws(()=>createVirtualAnchorContext({
    session, displayEntity:{id:"e",typeId:"ots_hotem:plot_table_display"}, config
  }),/does not match/);
  assert.throws(()=>createVirtualAnchorContext({
    session:{...session,anchor:{x:NaN,y:0,z:0}},displayEntity,config
  }),/finite/);
  assert.throws(()=>createVirtualAnchorContext({
    session:{...session,mode:"other"},displayEntity,config
  }),/mode/);
});

test("bounds and offsets reject unsafe inputs", () => {
  const ctx=createVirtualAnchorContext({session,displayEntity,config});
  assert.throws(()=>ctx.bounds(0,2,3),/positive integers/);
  assert.throws(()=>ctx.offset(Infinity,0,0),/finite numbers/);
});
