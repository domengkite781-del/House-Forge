# HouseForge Integrated v0.4.0

- House Builder BP/RP integrated into HouseForge.
- Original House Builder structures retained: 85.
- Original House Builder script entry retained: scripts/ots/hotem/main.js.
- Compass launcher added as a separate script module.
- Builder table IDs retained:
  - ots_hotem:builder_table
  - ots_hotem:plot_table
- Buildmatica Plus BP/RP included in the same .mcaddon.
- House Builder manifest UUIDs regenerated.
- Buildmatica Plus original content and UUIDs retained.

## Testing notes

This is one .mcaddon import containing four packs. Bedrock may display
and activate those packs separately. Buildmatica Plus remains companion
packs rather than source-level merged scripts. Import and runtime
compatibility must be tested in a backup world.
