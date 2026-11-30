# CART3R HOUSEFORGE — Technical Inspection

Automated inspection of the original Minecraft Bedrock add-ons.
This report contains metadata and code-analysis summaries,
not copied original JavaScript source.

## Global limits

- Archive entries processed: 4798
- Uncompressed bytes processed: 53778862

## Add-on overview

### Buildmatica_Plus.mcaddon

- Status: analyzed
- SHA-256: `e686ee52017267cd10a3e13b8993ca526649cb1fb49cf9d393fb19dac63a3b41`
- Script files: 40
- Total script lines: 8287
- Structure files: 0
- File types: `{".png": 1563, ".json": 1482, ".js": 40, ".material": 1, ".fsb": 2, ".ogg": 4}`
- Imports: `../areas.js`, `../camera.js`, `../config.js`, `../geometry.js`, `../leader.js`, `../menu.js`, `../modes.js`, `../placing.js`, `../progress.js`, `../sounds.js`, `../standcache.js`, `../stands.js`, `../structures.js`, `./access.js`, `./areas.js`, `./autobuild.js`, `./buildlist.js`, `./camera.js`, `./cinematic.js`, `./config.js`, `./dropclean.js`, `./geometry.js`, `./ghost/ghost.js`, `./ghost_list.js`, `./ghost_models.js`, `./iconmap.js`, `./icons.js`, `./info.js`, `./jobs.js`, `./leader.js`, `./menu.js`, `./modes.js`, `./packs.js`, `./partbox.js`, `./parts.js`, `./perf.js`, `./placer.js`, `./placing.js`, `./plus/access.js`, `./plus/autobuild.js`, `./plus/autostand.js`, `./plus/buildlist.js`, `./plus/camera.js`, `./plus/cinematic.js`, `./plus/config.js`, `./plus/dropclean.js`, `./plus/fixfarm.js`, `./plus/geometry.js`, `./plus/ghost/check.js`, `./plus/ghost/ghost.js`, `./plus/info.js`, `./plus/jobs.js`, `./plus/leader.js`, `./plus/menu.js`, `./plus/modes.js`, `./plus/packs.js`, `./plus/partbox.js`, `./plus/parts.js`, `./plus/placer.js`, `./plus/placing.js`, `./plus/progress.js`, `./plus/standcache.js`, `./plus/stands.js`, `./plus/structures.js`, `./plus/undo.js`, `./progress.js`, `./report.js`, `./rules.js`, `./signs.js`, `./standcache.js`, `./stands.js`, `./structures.js`, `./swing.js`, `./ui/hud.js`, `./ui/icons.js`, `./undo.js`, `@minecraft/server`, `@minecraft/server-ui`
- Minecraft API symbols: `ActionFormData`, `BlockPermutation`, `ItemStack`, `system`, `world`
- Event subscriptions: `entityDie`, `entityLoad`, `entityRemove`, `entitySpawn`, `itemUse`, `playerBreakBlock`, `playerInteractWithEntity`, `playerLeave`, `playerPlaceBlock`, `playerSpawn`, `scriptEventReceive`, `startup`

#### Manifests

- **work/extracted/Buildmatica_Plus/Buildmatica Plus RP/manifest.json**
- Header: `{"name": "Buildmatica Plus", "description": "Buildmatica with Auto Build, the stick menu and more. Add your builds with a builds pack from the website.", "uuid": "21fc82eb-aa77-4ab8-984e-8fc20148583d", "version": "1.0.1", "min_engine_version": "1.21.110"}`
- Modules: `[{"type": "resources", "uuid": "5855a9c5-f187-4553-b8b0-62873140e0fa", "version": "1.0.1"}]`
- Dependencies: `[{"uuid": "c1693ea4-6e34-4ef8-9c22-1b0fb1b751d9", "version": "1.0.1"}]`

- **work/extracted/Buildmatica_Plus/Buildmatica Plus BP/manifest.json**
- Header: `{"name": "Buildmatica Plus", "description": "Auto Build, the stick menu and more. Add your builds with a builds pack from the website.", "uuid": "c1693ea4-6e34-4ef8-9c22-1b0fb1b751d9", "version": [1, 0, 1], "min_engine_version": [1, 26, 50]}`
- Modules: `[{"type": "script", "language": "javascript", "uuid": "ad47008b-d77f-445f-87f0-70e6e94bb1fd", "entry": "scripts/main.js", "version": [1, 0, 1]}]`
- Dependencies: `[{"module_name": "@minecraft/server", "version": "2.5.0"}, {"module_name": "@minecraft/server-ui", "version": "2.1.0"}, {"uuid": "21fc82eb-aa77-4ab8-984e-8fc20148583d", "version": [1, 0, 1]}]`

#### Structure inventory


### House.Builder.Add-On.addon.mcaddon

- Status: analyzed
- SHA-256: `99b15b943d0c4a088ba1816f7cf179b5a6552264b777146096a9cc339f61a0ed`
- Script files: 335
- Total script lines: 76298
- Structure files: 85
- File types: `{".png": 510, ".json": 718, ".lang": 18, ".js": 335, ".mcstructure": 85, ".material": 1, ".ogg": 35, ".tga": 4}`
- Imports: `./dev.js`, `./golem.js`, `./guidebook.js`, `./main.js`, `./matching_preset.js`, `./ots_commands.js`, `./ots_core`, `./ots_core.js`, `./ots_features`, `./ots_features.js`, `./ots_mega_house_tag.js`, `./ots_placer.js`, `./ots_protect.js`, `./structures_registry.js`, `./vanilla_blocks`, `./vanilla_blocks.js`, `./village_tick_block.js`, `./villager_preset.js`, `@minecraft/server`, `@minecraft/server-ui`
- Minecraft API symbols: `ActionFormData`, `BlockPermutation`, `ItemStack`, `MessageFormData`, `ModalFormData`, `system`, `world`
- Event subscriptions: `entityDie`, `entityHitBlock`, `entityLoad`, `entitySpawn`, `explosion`, `itemUse`, `playerBreakBlock`, `playerButtonInput`, `playerInteractWithBlock`, `playerPlaceBlock`, `playerSpawn`, `scriptEventReceive`, `startup`

#### Manifests

- **work/extracted/House.Builder.Add-On.addon/House Builder Add-On RP/manifest.json**
- Header: `{"name": "pack.name", "description": "pack.description", "uuid": "a3fb18b9-66ff-45ea-96e6-c0a620f12da7", "pack_scope": "world", "version": "1.0.4", "min_engine_version": "1.26.50"}`
- Modules: `[{"type": "resources", "uuid": "3f9d4bd4-51b5-48c4-bc72-403384bfe981", "version": "1.0.4"}]`
- Dependencies: `[{"uuid": "c4155428-5127-4889-8dc9-5a176d48212a", "version": "1.0.4"}]`

- **work/extracted/House.Builder.Add-On.addon/House Builder Add-On BP/manifest.json**
- Header: `{"name": "pack.name", "description": "pack.description", "uuid": "c4155428-5127-4889-8dc9-5a176d48212a", "pack_scope": "world", "version": "1.0.4", "min_engine_version": "1.26.50"}`
- Modules: `[{"type": "data", "uuid": "92387989-3da2-4ea3-9469-1d5117ca175e", "version": "1.0.4"}, {"description": "Script resources", "language": "javascript", "type": "script", "uuid": "dd070861-f516-40ad-8133-3f204b983b18", "version": "1.0.1", "entry": "scripts/ots/hotem/main.js"}]`
- Dependencies: `[{"uuid": "a3fb18b9-66ff-45ea-96e6-c0a620f12da7", "version": "1.0.4"}, {"module_name": "@minecraft/server", "version": "2.10.0"}, {"module_name": "@minecraft/server-ui", "version": "2.1.0"}]`

#### Structure inventory

- `House Builder Add-On BP/structures/ots_hotem/village_building_s_3.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_m_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_nor_3.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_tree_azalea_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_l_3.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_m_fix_6.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_ran_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_4.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_wall_str_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_road_end_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_m_fix_4.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_m_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_fix_5.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_road_end_4.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_5.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_road_end_3.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_ran_3.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_wall_cor_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_road_str_s_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_tree_azalea_4.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_ran_5.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_road_end_5.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_m_fix_3.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_main.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_7.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_l_8.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_road_str_l_4.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_nor_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_wall_right_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_ran_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_14.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_ran_6.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_l_7.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_wall_side_str.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_copper_golem.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_6.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_fix_4.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_road_end_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_wall_left_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_fix_3.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_m_5.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_fix_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_l_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_tree_azalea_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_road_str_l_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_start_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_wall_str_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_m_fix_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_m_6.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_wall_left_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_wall_str_3.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_tree_6.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_m_fix_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_m_3.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_iron_golem_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_l_6.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_tree_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_13.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_road_str_l_3.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_fix_6.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_tree_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_9.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_m_fix_5.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_base_main_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_l_5.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_ran_4.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_wall_str_4.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_12.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_wall_cor_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_tree_azalea_3.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_10.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_nor_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_m_4.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_villager_fix_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_tree_3.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_wall_right_2.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_tree_4.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_8.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_l_1.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_s_11.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_building_l_4.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_tree_5.mcstructure`
- `House Builder Add-On BP/structures/ots_hotem/village_road_str_l_1.mcstructure`
