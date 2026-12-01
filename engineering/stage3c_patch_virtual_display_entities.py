#!/usr/bin/env python3
"""Keep original House Builder display entities alive during virtual sessions."""
from pathlib import Path
import sys

if len(sys.argv) != 2:
    raise SystemExit("Usage: stage3c_patch_virtual_display_entities.py <behavior-pack-root>")

bp = Path(sys.argv[1])
specs = {
    "builder_table_display.json": ("ots_hotem:builder_table", "houseforge:virtual"),
    "plot_table_display.json": ("ots_hotem:plot_table", "houseforge:virtual"),
    "chicken.json": ("ots_hotem:builder_table", "houseforge:virtual_mascot"),
    "allay.json": ("ots_hotem:plot_table", "houseforge:virtual_mascot"),
}
old_template = """                                {
                                    "test": "in_block",
                                    "subject": "self",
                                    "operator": "!=",
                                    "value": "BLOCK_ID"
                                }
"""
new_template = old_template + """,
                                {
                                    "test": "has_tag",
                                    "subject": "self",
                                    "operator": "!=",
                                    "value": "houseforge:virtual"
                                }
"""
for filename, (block_id, keep_tag) in specs.items():
    path = bp / "entities" / "ots" / "hotem" / filename
    if not path.is_file():
        raise RuntimeError("Original display entity definition missing: " + str(path))
    source = path.read_text(encoding="utf-8-sig")
    old = old_template.replace("BLOCK_ID", block_id)
    if keep_tag in source:
        if source.count('"test": "has_tag"') < 1:
            raise RuntimeError("Expected virtual tag filter missing in " + filename)
        continue
    if source.count(old) != 1:
        raise RuntimeError("Expected exact table-only despawn filter missing in " + filename)
    replacement = new_template.replace("BLOCK_ID", block_id).replace("houseforge:virtual", keep_tag)
    path.write_text(source.replace(old, replacement, 1), encoding="utf-8")
    print("Virtual entity despawn exception added: " + filename)
