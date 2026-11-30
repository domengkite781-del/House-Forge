import { system } from "@minecraft/server";
import { SIGNS } from "./info.js";

const DYES = {
  "-986896": "White", "-425955": "Orange", "-3715395": "Magenta", "-12930086": "LightBlue", "-75715": "Yellow", "-8337633": "Lime",
  "-816214": "Pink", "-12103854": "Gray", "-6447721": "Silver", "-15295332": "Cyan", "-7785800": "Purple", "-12827478": "Blue",
  "-8170446": "Brown", "-10585066": "Green", "-5231066": "Red"
};

function writeSide(sign, side, text, color) {
  if (text) sign.setText(text, side);
  const dye = DYES[String(color)];
  if (dye) sign.setTextDyeColor(dye, side);
}

export function signRow(item, x, y, z) {
  const rows = SIGNS[item];
  return rows ? rows.get(x + "," + y + "," + z) || null : null;
}

export function writeSign(block, row) {
  const sign = block && block.getComponent("minecraft:sign");
  if (!sign) return false;
  writeSide(sign, "Front", row[0], row[2]);
  writeSide(sign, "Back", row[1], row[3]);
  if (row[4]) sign.setWaxed(true);
  return true;
}

export function applySign(dim, a, b, pos) {
  let row = null;
  try {
    row = signRow(a.build.item, b.x, b.y, b.z);
  } catch (e) {}
  if (!row) return;
  system.run(() => {
    try {
      writeSign(dim.getBlock(pos), row);
    } catch (e) {}
  });
}
