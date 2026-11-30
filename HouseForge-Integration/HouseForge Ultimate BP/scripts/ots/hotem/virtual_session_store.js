/**
 * HouseForge per-player virtual build session state.
 * No Block facade and no world mutation; stores durable context during migration.
 */
const sessions = new Map();
const PHASES = new Set(["opening","browsing","previewing","selected","building","completed","cancelled","closing"]);
function copyLocation(location) {
  if (!location || ![location.x,location.y,location.z].every(Number.isFinite)) throw new TypeError("A finite anchor location is required.");
  return {x:Math.floor(location.x),y:Math.floor(location.y),z:Math.floor(location.z)};
}
function requirePlayerId(player) {
  if (!player || typeof player.id!=="string" || !player.id) throw new TypeError("A valid player with an id is required.");
  return player.id;
}
export function createBuildSession({player,dimension,location,mode="builder",displayEntityId=undefined,cardinalDirection="north",tick=undefined}) {
  const playerId=requirePlayerId(player);
  if (!dimension) throw new TypeError("A dimension is required.");
  if (mode!=="builder" && mode!=="plot") throw new TypeError("mode must be builder or plot.");
  const existing=sessions.get(playerId);
  if (existing && !["closing","cancelled","completed"].includes(existing.phase)) throw new Error("This player already has an active HouseForge build session.");
  const session={playerId,dimension,dimensionId:dimension.id,anchor:copyLocation(location),mode,cardinalDirection,displayEntityId,phase:"opening",category:undefined,page:0,selectionIndex:0,selectedStructure:undefined,placementOrigin:undefined,placementRotation:undefined,protectedVolumeId:undefined,createdAtTick:tick,updatedAtTick:tick,revision:0};
  sessions.set(playerId,session); return snapshotBuildSession(session);
}
export function getBuildSession(playerOrId) {
  const id=typeof playerOrId==="string"?playerOrId:requirePlayerId(playerOrId);
  const session=sessions.get(id); return session?snapshotBuildSession(session):undefined;
}
export function updateBuildSession(playerOrId,patch,tick=undefined) {
  const id=typeof playerOrId==="string"?playerOrId:requirePlayerId(playerOrId),session=sessions.get(id);
  if (!session) throw new Error("No active HouseForge build session exists for this player.");
  if (!patch || typeof patch!=="object" || Array.isArray(patch)) throw new TypeError("A session patch object is required.");
  const allowed=new Set(["phase","category","page","selectionIndex","selectedStructure","placementOrigin","placementRotation","displayEntityId","protectedVolumeId","cardinalDirection","dimension","dimensionId"]);
  for (const key of Object.keys(patch)) if (!allowed.has(key)) throw new Error(`Unsupported session field: ${key}`);
  if (patch.phase!==undefined && !PHASES.has(patch.phase)) throw new Error(`Invalid session phase: ${patch.phase}`);
  if (patch.page!==undefined && (!Number.isInteger(patch.page)||patch.page<0)) throw new TypeError("page must be a non-negative integer.");
  if (patch.selectionIndex!==undefined && (!Number.isInteger(patch.selectionIndex)||patch.selectionIndex<0)) throw new TypeError("selectionIndex must be a non-negative integer.");
  if (patch.placementOrigin!==undefined) patch={...patch,placementOrigin:copyLocation(patch.placementOrigin)};
  Object.assign(session,patch); session.updatedAtTick=tick; session.revision++; return snapshotBuildSession(session);
}
export function closeBuildSession(playerOrId,outcome="cancelled") {
  const id=typeof playerOrId==="string"?playerOrId:requirePlayerId(playerOrId),session=sessions.get(id);
  if (!session) return undefined;
  if (outcome!=="cancelled" && outcome!=="completed") throw new TypeError("outcome must be cancelled or completed.");
  session.phase=outcome; session.revision++; const result=snapshotBuildSession(session); sessions.delete(id); return result;
}
export function clearBuildSession(playerOrId) {
  const id=typeof playerOrId==="string"?playerOrId:requirePlayerId(playerOrId); return sessions.delete(id);
}
export function clearAllBuildSessions() { const count=sessions.size; sessions.clear(); return count; }
export function snapshotBuildSession(session) {
  return {...session,anchor:{...session.anchor},placementOrigin:session.placementOrigin?{...session.placementOrigin}:undefined};
}
export function getBuildSessionCount() { return sessions.size; }
