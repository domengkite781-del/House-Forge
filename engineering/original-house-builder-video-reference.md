# Original House Builder - In-game Video Reference

Reference supplied by the project owner on 2026-12-01. Recording duration: approximately 95.4 seconds, 2030x900 video. This is the final available video attachment; no additional footage is required to proceed with implementation.

## Observed sequence

1. **Physical entry points and placement warning**
   - The recording shows both Builder Table and Plot Table in the world.
   - Attempting to place/use a table while another table is nearby produces the warning: "Can't build here. Please remove other tables nearby first."
   - The Compass migration must avoid requiring either physical table as the UI anchor. Preserve any genuine overlap/concurrency protection, but do not carry over a needless physical-table proximity requirement.

2. **Category menu**
   - Full-screen dark framed menu with orange/gold trim and a gold BUILDER TABLE header.
   - Four large illustrated category cards are visible: Single House, Mega House, Nature, General.
   - The current category/card is highlighted and enlarged; a SELECT prompt is shown.
   - A Back control appears below the cards.
   - Directional/joystick prompts and Move, Select, Back, Exit hints remain visible around the frame.
   - A small animated cyan mascot appears near the lower menu edge.

3. **Structure browser**
   - Category-specific count is shown at the upper left (the demonstrated category shows Total: 30).
   - Left panel: four-column grid of selectable structure thumbnails.
   - Center: large preview image of the highlighted structure.
   - Right panel: structure title, descriptive text, and dimensions/details.
   - A resource/cost indicator is shown near the bottom.
   - Back navigation, page indicators, and the mascot remain visible.
   - The recording demonstrates more than one structure selection; the displayed preview and metadata update with the selection.

4. **World preview and confirmation**
   - The menu transitions back to the Minecraft world and displays the selected structure preview at the proposed placement location.
   - A world-space prompt identifies the confirmation action ("Confirm Structure").
   - A confirmation interaction is shown at the table/preview point before the build begins.
   - The preview includes the actual structure footprint and orientation in the world, not just a static menu image.

5. **Build and completion**
   - The build process operates in the world and displays a progress/wait message.
   - The recording shows the completed structure in-world after the process finishes.
   - Completion returns control to ordinary gameplay; the finished structure remains in the world.

## Required Compass migration acceptance criteria

- Compass opens the same category-selection and structure-browser experience without placing or raycasting a Builder/Plot Table.
- Preserve the category cards, selected-card emphasis, four-column grid, structure preview, metadata, cost, mascot, page/navigation hints, and original orange/gold visual language.
- Preserve the transition from menu to world-space preview, confirmation, build progress, and completion.
- Preserve the original structure-selection and placement behavior; do not replace it with a simplified form or a new menu.
- Keep player sessions isolated, and keep display/preview entities tied to the correct player and dimension.
- Exiting the menu must not silently discard a confirmed structure selection or an in-progress build.
- Remove old table items/blocks/recipes and other legacy entry points only after the complete Compass flow is integrated and tested.

## Scope and evidence limits

- This recording demonstrates a complete successful selection-to-build flow, including category browsing, structure browsing, world preview, confirmation, progress, and finished result.
- It does not prove every category, every one of the 308 selectable entries, Plot Table-specific workflows, cancellation/refund behavior, undo behavior, or all failure states. Those must be preserved from source-code inspection and automated tests, not inferred from this one recording.
- The video is a visual/behavioral reference. It does not replace source-level migration or in-game validation on the target Bedrock version.
