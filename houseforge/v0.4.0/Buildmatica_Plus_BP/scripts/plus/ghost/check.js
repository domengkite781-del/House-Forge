import { system, world } from "@minecraft/server";
import { LEAD } from "../leader.js";

const MARK = "bpl:mark";

system.runInterval(() => {
  if (!LEAD) return;
  for (const id of ["minecraft:overworld", "minecraft:nether", "minecraft:the_end"]) {
    try {
      for (const e of world.getDimension(id).getEntities({ type: MARK })) {
        try {
          e.remove();
        } catch (err) {}
      }
    } catch (err) {}
  }
}, 100);
