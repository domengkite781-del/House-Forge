#!/usr/bin/env python3
"""Remove superseded player-facing House Builder entry points from final packs."""
from pathlib import Path
import json
import re
import sys

if len(sys.argv) != 3:
    raise SystemExit("Usage: stage4_remove_legacy_entrypoints.py <behavior-pack> <resource-pack>")

bp, rp = map(Path, sys.argv[1:])

main = bp / "scripts/ots/hotem/main.js"
if not main.is_file():
    raise RuntimeError("Original House Builder main.js is missing.")
main_text = main.read_text(encoding="utf-8-sig")
guide_import = "import './guidebook.js';"
if guide_import in main_text:
    main_text = main_text.replace(guide_import, "", 1)
elif "guidebook.js" in main_text:
    raise RuntimeError("Unexpected Guidebook import form; refusing a partial removal.")
main.write_text(main_text, encoding="utf-8")

placer = bp / "scripts/ots/hotem/ots_placer.js"
if not placer.is_file():
    raise RuntimeError("Original House Builder placer is missing.")
placer_text = placer.read_text(encoding="utf-8-sig")
pattern = re.compile(r"const custom_block\s*=\s*\[[\s\S]*?^\]\s*;?", re.M)
matches = list(pattern.finditer(placer_text))
if len(matches) != 1:
    raise RuntimeError(f"Expected exactly one legacy table custom-block registration, found {len(matches)}.")
registration = matches[0].group(0)
if "ots_hotem:builder_table" not in registration or "ots_hotem:plot_table" not in registration:
    raise RuntimeError("The legacy table registration does not match the expected source.")
placer_text = placer_text[:matches[0].start()] + "const custom_block = [];" + placer_text[matches[0].end():]
placer.write_text(placer_text, encoding="utf-8")

# Keep the internal legacy block identifiers and their definitions so the
# original placement validator can still recognize old-world blocks. Hide
# them from creative inventory and strip their now-unregistered components.
for block_id, filename in (
    ("ots_hotem:builder_table", "builder_table.json"),
    ("ots_hotem:plot_table", "plot_table.json"),
):
    path = bp / "blocks/ots/hotem" / filename
    if not path.is_file():
        raise RuntimeError("Legacy compatibility block definition missing: " + str(path))
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    block = data.get("minecraft:block", {})
    description = block.get("description", {})
    if description.get("identifier") != block_id:
        raise RuntimeError("Unexpected legacy block identifier in " + str(path))
    description.pop("menu_category", None)
    components = block.get("components", {})
    components.pop(block_id, None)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=4) + "\n", encoding="utf-8")

# Exact obsolete player-facing item/recipe/script files.
obsolete = [
    bp / "items/ots/hotem/guidebook.json",
    bp / "items/ots/hotem/chicken_plushie.json",
    bp / "recipes/ots/hotem/crafting/builder_table.json",
    bp / "recipes/ots/hotem/crafting/plot_table.json",
    bp / "recipes/ots/hotem/crafting/guidebook.json",
    bp / "recipes/ots/hotem/crafting/chicken_plushie.json",
    bp / "scripts/ots/hotem/guidebook.js",
    bp / "blocks/ots/hotem/chicken_plushie.json",
    rp / "attachables/ots/hotem/chicken_plushie_armor.json",
]
for path in obsolete:
    if path.exists():
        path.unlink()

# Remove the remaining plushie/guidebook-only artwork and model files.
for root in (bp, rp):
    for path in list(root.rglob("*")):
        if not path.is_file():
            continue
        lower = path.as_posix().lower()
        if "chicken_plushie" in lower or (
            "guidebook" in lower and (
                "/items/" in lower or "/textures/" in lower or "/attachables/" in lower
            )
        ):
            path.unlink()

# The Guidebook texture must no longer be advertised as an item icon.
item_texture = rp / "textures/item_texture.json"
if item_texture.is_file():
    data = json.loads(item_texture.read_text(encoding="utf-8-sig"))
    texture_data = data.get("texture_data", {})
    texture_data.pop("ots_hotem:guidebook", None)
    item_texture.write_text(json.dumps(data, ensure_ascii=False, indent=4) + "\n", encoding="utf-8")

if "guidebook.js" in main.read_text(encoding="utf-8") or "const custom_block = [];" not in placer.read_text(encoding="utf-8"):
    raise RuntimeError("Legacy Guidebook or physical-table event entry point remains.")
for path in (
    bp / "items/ots/hotem/guidebook.json",
    bp / "items/ots/hotem/chicken_plushie.json",
    bp / "recipes/ots/hotem/crafting/builder_table.json",
    bp / "recipes/ots/hotem/crafting/plot_table.json",
    bp / "recipes/ots/hotem/crafting/guidebook.json",
    bp / "recipes/ots/hotem/crafting/chicken_plushie.json",
    bp / "scripts/ots/hotem/guidebook.js",
    bp / "blocks/ots/hotem/chicken_plushie.json",
):
    if path.exists():
        raise RuntimeError("Obsolete player-facing file survived removal: " + str(path))

for filename in ("builder_table.json", "plot_table.json"):
    data = json.loads((bp / "blocks/ots/hotem" / filename).read_text(encoding="utf-8"))
    block = data["minecraft:block"]
    if "menu_category" in block["description"]:
        raise RuntimeError("Legacy table is still listed in creative inventory: " + filename)
    if "ots_hotem:" + filename.removesuffix(".json") in block.get("components", {}):
        raise RuntimeError("Legacy table still registers an interaction component: " + filename)


# Replace the old menu aggregator with the real HouseForge Compass launcher.
# The previous entrypoint loaded Buildmatica Plus and the obsolete vanilla
# compass selector, while never importing houseforge_launcher.js. That meant
# the registered custom Compass component was never registered at runtime.
entrypoint = bp / "scripts/houseforge/main.js"
launcher = bp / "scripts/houseforge_launcher.js"
if not entrypoint.is_file():
    raise RuntimeError("Manifest script entrypoint is missing: " + str(entrypoint))
if not launcher.is_file():
    raise RuntimeError("HouseForge Compass launcher is missing: " + str(launcher))
launcher_text = launcher.read_text(encoding="utf-8-sig")
for required in (
    "registerHouseForgeCompass",
    "startVirtualMenuInteraction",
    "world.afterEvents.playerSpawn",
):
    if required not in launcher_text:
        raise RuntimeError("HouseForge launcher is incomplete: missing " + required)
entrypoint.write_text('import "../houseforge_launcher.js";\\n', encoding="utf-8")

# Remove the obsolete selector that exposed Buildmatica Plus and told players
# the House Builder compass migration was still in development.
obsolete_compass_menu = bp / "scripts/houseforge/compass.js"
if obsolete_compass_menu.exists():
    obsolete_compass_menu.unlink()

entrypoint_text = entrypoint.read_text(encoding="utf-8")
if entrypoint_text.strip() != 'import "../houseforge_launcher.js";':
    raise RuntimeError("Manifest entrypoint does not activate the HouseForge launcher.")
if "compass.js" in entrypoint_text or "../main.js" in entrypoint_text:
    raise RuntimeError("Legacy Buildmatica/compass menu is still imported.")

print("Stage 4 legacy player-facing entry points removed; internal compatibility IDs retained.")
