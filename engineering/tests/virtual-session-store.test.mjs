import {
  createBuildSession, getBuildSession, updateBuildSession,
  closeBuildSession, clearBuildSession, getBuildSessionCount
} from "./virtual_session_store.js";
import assert from "node:assert/strict";

const p1={id:"player-one"}, p2={id:"player-two"};
const dim={id:"minecraft:overworld"};
const s1=createBuildSession({player:p1,dimension:dim,location:{x:10.9,y:64,z:-3.2}});
assert.equal(s1.anchor.x,10);
assert.equal(s1.anchor.z,-4);
assert.equal(getBuildSessionCount(),1);
const s2=createBuildSession({player:p2,dimension:dim,location:{x:0,y:70,z:0},mode:"plot"});
assert.equal(getBuildSessionCount(),2);
updateBuildSession(p1,{phase:"browsing",category:"single",page:2,selectionIndex:4});
assert.equal(getBuildSession(p1).category,"single");
assert.equal(getBuildSession(p2).category,undefined);
assert.throws(()=>updateBuildSession(p1,{unknownField:true}));
assert.throws(()=>updateBuildSession(p1,{phase:"not-a-phase"}));
updateBuildSession(p1,{phase:"previewing",placementOrigin:{x:20,y:65,z:20}});
assert.deepEqual(getBuildSession(p1).placementOrigin,{x:20,y:65,z:20});
assert.equal(closeBuildSession(p1,"completed").phase,"completed");
assert.equal(getBuildSession(p1),undefined);
assert.equal(clearBuildSession(p2),true);
assert.equal(getBuildSessionCount(),0);
console.log("virtual session store: all tests passed");
