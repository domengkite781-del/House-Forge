#!/usr/bin/env python3
"""Keep original House Builder displays and mascot entities alive in virtual sessions."""
from pathlib import Path
import re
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
for filename, (block_id, keep_tag) in specs.items():
    path = bp / "entities" / "ots" / "hotem" / filename
    if not path.is_file():
        raise RuntimeError("Original House Builder entity definition missing: " + str(path))
    source = path.read_text(encoding="utf-8-sig")
    if f'"value": "{keep_tag}"' in source:
        continue

    pattern = re.compile(
        r'("all_of"\s*:\s*\[\s*\{\s*"test"\s*:\s*"in_block"\s*,[\s\S]*?"value"\s*:\s*"'
        + re.escape(block_id)
        + r'"\s*\}\s*)(\])'
    )
    matches = list(pattern.finditer(source))
    if len(matches) != 1:
        raise RuntimeError(
            f"Expected one table-presence filter in {filename}, found {len(matches)}."
        )
    tag_filter = (
        ',\n'
        '                                {\n'
        '                                    "test": "has_tag",\n'
        '                                    "subject": "self",\n'
        '                                    "operator": "!=",\n'
        f'                                    "value": "{keep_tag}"\n'
        '                                }\n'
    )
    source = pattern.sub(lambda match: match.group(1) + tag_filter + match.group(2), source, count=1)
    path.write_text(source, encoding="utf-8")
    print("Virtual-session despawn exception added: " + filename)
