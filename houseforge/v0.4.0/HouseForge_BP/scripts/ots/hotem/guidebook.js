import { world, system, ItemStack, BlockVolume, BlockPermutation, PlayerPermissionLevel } from '@minecraft/server';
import { ActionFormData, MessageFormData, ModalFormData } from "@minecraft/server-ui";
import { removeProtectedVolumesContaining, removeProtectedVolumeAtTable, removeProtectedVolumesByOwner } from './ots_protect.js';

// =====================================================================
//  ITEMS REGISTRY — ลงทะเบียนปุ่ม/ไอเทมทั้งหมดที่ใช้ใน form
// =====================================================================
const ITEMS_REGISTRY = {
    // Main Menu
    introduction: { text: 'ots_hotem:form_introduction.title', icon: "textures/ots/hotem/items/icon/icon_introduction" },
    builder_table: { text: 'ots_hotem:form_builder_table.title', icon: "textures/ots/hotem/items/icon/icon_builder_table" },
    plot_table: { text: 'ots_hotem:form_plot_table.title', icon: "textures/ots/hotem/items/icon/icon_plot_table" },
    builder_villager: { text: 'ots_hotem:form_builder_villager.title', icon: "textures/ots/hotem/items/icon/icon_builder_villager" },

    FAQ: { text: 'ots_hotem:form_FAQ.title', icon: "textures/ots/hotem/items/icon/icon_faq" },
    addon_setting: { text: 'ots_hotem:form_addon_setting.title', icon: "textures/ots/hotem/items/icon/icon_setting" },
    debug: { text: 'ots_hotem:form_debug.title', icon: "textures/ots/hotem/items/icon/icon_debug" },

    changelog: { text: 'ots_hotem:form_changelog.title', icon: "textures/ots/hotem/items/icon/icon_changelog" },
    meet_team: { text: 'ots_hotem:form_meet_team.title', icon: "textures/ots/hotem/items/icon/icon_meet_the_team" },

    // builder_table sub-sections
    single_house: { text: 'ots_hotem:form_builder_table.single_house.title', icon: "textures/ots/hotem/items/icon/icon_single_house" },
    mega_house: { text: 'ots_hotem:form_builder_table.mega_house.title', icon: "textures/ots/hotem/items/icon/icon_mega_house" },
    nature: { text: 'ots_hotem:form_builder_table.nature.title', icon: "textures/ots/hotem/items/icon/icon_nature" },
    build_misc: { text: 'ots_hotem:form_builder_table.build_misc.title', icon: "textures/ots/hotem/items/icon/icon_build_misc" },

    // single_house / mega_house theme buttons
    single_house_theme_1: { text: 'ots_hotem:form_builder_table.single_house.theme_1.title', icon: "textures/ots/hotem/items/icon/icon_theme_1" },
    single_house_theme_2: { text: 'ots_hotem:form_builder_table.single_house.theme_2.title', icon: "textures/ots/hotem/items/icon/icon_theme_2" },
    single_house_theme_3: { text: 'ots_hotem:form_builder_table.single_house.theme_3.title', icon: "textures/ots/hotem/items/icon/icon_theme_3" },
    single_house_theme_4: { text: 'ots_hotem:form_builder_table.single_house.theme_4.title', icon: "textures/ots/hotem/items/icon/icon_theme_4" },
    single_house_theme_5: { text: 'ots_hotem:form_builder_table.single_house.theme_5.title', icon: "textures/ots/hotem/items/icon/icon_theme_5" },
    single_house_theme_6: { text: 'ots_hotem:form_builder_table.single_house.theme_6.title', icon: "textures/ots/hotem/items/icon/icon_theme_6" },
    single_house_theme_7: { text: 'ots_hotem:form_builder_table.single_house.theme_7.title', icon: "textures/ots/hotem/items/icon/icon_theme_7" },
    single_house_theme_8: { text: 'ots_hotem:form_builder_table.single_house.theme_8.title', icon: "textures/ots/hotem/items/icon/icon_theme_8" },
    single_house_theme_9: { text: 'ots_hotem:form_builder_table.single_house.theme_9.title', icon: "textures/ots/hotem/items/icon/icon_theme_9" },
    mega_house_theme_1: { text: 'ots_hotem:form_builder_table.mega_house.theme_1.title', icon: "textures/ots/hotem/items/icon/icon_theme_1" },
    mega_house_theme_2: { text: 'ots_hotem:form_builder_table.mega_house.theme_2.title', icon: "textures/ots/hotem/items/icon/icon_theme_2" },
    mega_house_theme_3: { text: 'ots_hotem:form_builder_table.mega_house.theme_3.title', icon: "textures/ots/hotem/items/icon/icon_theme_3" },
    mega_house_theme_4: { text: 'ots_hotem:form_builder_table.mega_house.theme_4.title', icon: "textures/ots/hotem/items/icon/icon_theme_4" },
    mega_house_theme_5: { text: 'ots_hotem:form_builder_table.mega_house.theme_5.title', icon: "textures/ots/hotem/items/icon/icon_theme_5" },
    mega_house_theme_6: { text: 'ots_hotem:form_builder_table.mega_house.theme_6.title', icon: "textures/ots/hotem/items/icon/icon_theme_6" },
    mega_house_theme_7: { text: 'ots_hotem:form_builder_table.mega_house.theme_7.title', icon: "textures/ots/hotem/items/icon/icon_theme_7" },
    mega_house_theme_8: { text: 'ots_hotem:form_builder_table.mega_house.theme_8.title', icon: "textures/ots/hotem/items/icon/icon_theme_8" },
    mega_house_theme_9: { text: 'ots_hotem:form_builder_table.mega_house.theme_9.title', icon: "textures/ots/hotem/items/icon/icon_theme_9" },

    // plot_table sub-sections
    secondhouse: { text: 'ots_hotem:form_plot_table.secondhouse.title', icon: "textures/ots/hotem/items/icon/icon_secondhouse" },
    yard: { text: 'ots_hotem:form_plot_table.yard.title', icon: "textures/ots/hotem/items/icon/icon_yard" },
    crop: { text: 'ots_hotem:form_plot_table.crop.title', icon: "textures/ots/hotem/items/icon/icon_crop" },
    animal: { text: 'ots_hotem:form_plot_table.animal.title', icon: "textures/ots/hotem/items/icon/icon_animal" },
    workshop: { text: 'ots_hotem:form_plot_table.workshop.title', icon: "textures/ots/hotem/items/icon/icon_workshop" },
    plot_misc: { text: 'ots_hotem:form_plot_table.plot_misc.title', icon: "textures/ots/hotem/items/icon/icon_plot_misc" },

    // builder_villager sub-sections
    chief_chick: { text: 'ots_hotem:form_builder_villager.chief_chick.title', icon: "textures/ots/hotem/items/icon/icon_chief_chick" },
    general_villager: { text: 'ots_hotem:form_builder_villager.general_villager.title', icon: "textures/ots/hotem/items/icon/icon_general_villager" },
    collector_villager: { text: 'ots_hotem:form_builder_villager.collector_villager.title', icon: "textures/ots/hotem/items/icon/icon_collector_villager" },
    decorator_villager: { text: 'ots_hotem:form_builder_villager.decorator_villager.title', icon: "textures/ots/hotem/items/icon/icon_decorator_villager" },
    landscaper_villager: { text: 'ots_hotem:form_builder_villager.landscaper_villager.title', icon: "textures/ots/hotem/items/icon/icon_landscaper_villager" },
    lumberjack_villager: { text: 'ots_hotem:form_builder_villager.lumberjack_villager.title', icon: "textures/ots/hotem/items/icon/icon_lumberjack_villager" },
    prospector_villager: { text: 'ots_hotem:form_builder_villager.prospector_villager.title', icon: "textures/ots/hotem/items/icon/icon_prospector_villager" },
    golem_gardener: { text: 'ots_hotem:form_builder_villager.golem_gardener.title', icon: "textures/ots/hotem/items/icon/icon_golem_gardener" },

    // Debug
    reset_interaction: { text: 'ots_hotem:form_debug.reset_interaction', icon: "textures/ots/hotem/items/icon/icon_debug", hint: 'ots_hotem:form_debug.reset_interaction.hint' },
    restore_table: { text: 'ots_hotem:form_debug.restore_table', icon: "textures/ots/hotem/items/icon/icon_debug", hint: 'ots_hotem:form_debug.restore_table.hint' },
    remove_protection: { text: 'ots_hotem:form_debug.remove_protection', icon: "textures/ots/hotem/items/icon/icon_debug", hint: 'ots_hotem:form_debug.remove_protection.hint' },
    remove_preview_blocks: { text: 'ots_hotem:form_debug.remove_preview_blocks', icon: "textures/ots/hotem/items/icon/icon_debug", hint: 'ots_hotem:form_debug.remove_preview_blocks.hint' },

    // Changelog
    changelog100: { text: 'ots_hotem:form_changelog100.title' },

    // Navigation
    back: { text: 'ots_hotem:form.back', icon: "textures/ots/hotem/items/icon/icon_back" },
    guidebook: { text: 'ots_hotem:form_main.title', icon: "textures/ots/hotem/items/guidebook" },
    exit: { text: 'ots_hotem:form.exit', icon: "textures/ots/hotem/items/icon/icon_back" },

    //chicken plushie
    chicken_plushie: { text: 'ots_hotem:form_chicken_plushie.title' },
};

// =====================================================================
//  CATEGORY MAP — จัดกลุ่ม item keys ตามหมวดหมู่
// =====================================================================
const CATEGORY_MAP = {
    blocks: [
        // 'example_block',
    ],
    items: [
        // 'example_item',
    ],
    structures: [
        // 'example_structure',
    ],
};

// =====================================================================
//  HELPER
// =====================================================================
function createItem(key) {
    const item = ITEMS_REGISTRY[key];
    if (!item) {
        console.warn(`Item not found in registry: ${key}`);
        return { key, text: key, icon: null };
    }
    return {
        key,
        text: item.text,
        icon: item.icon,
        body: item.body,
        label: item.label || null, // detail-page body ใช้ใน createDetailForm
        hint: item.hint || null     // detail button ใช้ใน createActionForm
    };
}

// =====================================================================
//  FORM CONFIG — กำหนดโครงสร้างของแต่ละ form
// =====================================================================
const FORM_CONFIG = {
    main: {
        title: 'ots_hotem:form_main.title',
        buttons: [
            createItem('introduction'),
            createItem('builder_table'),
            createItem('plot_table'),
            createItem('builder_villager'),
            'divider',
            createItem('FAQ'),
            createItem('addon_setting'),
            createItem('debug'),
            'divider',
            createItem('changelog'),
            createItem('meet_team')
        ]
    },

    introduction: {
        title: 'ots_hotem:form_introduction.title',
        body: 'ots_hotem:form_introduction.body1',
        label: [
            'ots_hotem:form_introduction.body2',
            'ots_hotem:form_introduction.body3',
            'ots_hotem:form_introduction.body4'
        ]
    },

    //region builder table
    builder_table: {
        title: 'ots_hotem:form_builder_table.title',
        body: 'ots_hotem:form_builder_table.body',
        buttons: [
            createItem('single_house'),
            createItem('mega_house'),
            createItem('nature'),
            createItem('build_misc'), //general
        ]
    },

    single_house: {
        title: 'ots_hotem:form_builder_table.single_house.detail.title',
        body: 'ots_hotem:form_builder_table.single_house.detail.body',
        buttons: [
            createItem('single_house_theme_1'),
            createItem('single_house_theme_2'),
            createItem('single_house_theme_3'),
            createItem('single_house_theme_4'),
            createItem('single_house_theme_5'),
            createItem('single_house_theme_6'),
            createItem('single_house_theme_7'),
            createItem('single_house_theme_8'),
            createItem('single_house_theme_9'),
        ]
    },

    mega_house: {
        title: 'ots_hotem:form_builder_table.mega_house.detail.title',
        body: 'ots_hotem:form_builder_table.mega_house.detail.body',
        buttons: [
            createItem('mega_house_theme_1'),
            createItem('mega_house_theme_2'),
            createItem('mega_house_theme_3'),
            createItem('mega_house_theme_4'),
            createItem('mega_house_theme_5'),
            createItem('mega_house_theme_6'),
            createItem('mega_house_theme_7'),
            createItem('mega_house_theme_8'),
            createItem('mega_house_theme_9')
        ]
    },

    nature: {
        title: 'ots_hotem:form_builder_table.nature.detail.title',
        body: 'ots_hotem:form_builder_table.nature.detail.body',
        label: [
            'ots_hotem:form_builder_table.nature.list'
        ]
    },

    build_misc: {
        title: 'ots_hotem:form_builder_table.build_misc.detail.title',
        body: 'ots_hotem:form_builder_table.build_misc.detail.body',
        label: [
            'ots_hotem:form_builder_table.build_misc.list'
        ]
    },

    //region plot table
    plot_table: {
        title: 'ots_hotem:form_plot_table.title',
        body: 'ots_hotem:form_plot_table.body',
        buttons: [
            createItem('secondhouse'),
            createItem('yard'),
            createItem('crop'),
            createItem('animal'),
            createItem('workshop'),
            createItem('plot_misc'), //general
        ]
    },

    //region builder villager
    builder_villager: {
        title: 'ots_hotem:form_builder_villager.title',
        body: 'ots_hotem:form_builder_villager.body',
        buttons: [
            createItem('chief_chick'),
            createItem('general_villager'),
            createItem('collector_villager'),
            createItem('decorator_villager'),
            createItem('landscaper_villager'),
            createItem('lumberjack_villager'),
            createItem('prospector_villager'),
            createItem('golem_gardener'),
        ]
    },

    //region single house
    single_house_theme_1: {
        title: 'ots_hotem:form_builder_table.single_house.theme_1.detail.title',
        body: 'ots_hotem:form_builder_table.single_house.theme_1.detail.body',
        label: [
            'ots_hotem:form_builder_table.single_house.theme_1.detail.list'
        ]
    },
    single_house_theme_2: {
        title: 'ots_hotem:form_builder_table.single_house.theme_2.detail.title',
        body: 'ots_hotem:form_builder_table.single_house.theme_2.detail.body',
        label: [
            'ots_hotem:form_builder_table.single_house.theme_2.detail.list'
        ]
    },
    single_house_theme_3: {
        title: 'ots_hotem:form_builder_table.single_house.theme_3.detail.title',
        body: 'ots_hotem:form_builder_table.single_house.theme_3.detail.body',
        label: [
            'ots_hotem:form_builder_table.single_house.theme_3.detail.list'
        ]
    },
    single_house_theme_4: {
        title: 'ots_hotem:form_builder_table.single_house.theme_4.detail.title',
        body: 'ots_hotem:form_builder_table.single_house.theme_4.detail.body',
        label: [
            'ots_hotem:form_builder_table.single_house.theme_4.detail.list'
        ]
    },
    single_house_theme_5: {
        title: 'ots_hotem:form_builder_table.single_house.theme_5.detail.title',
        body: 'ots_hotem:form_builder_table.single_house.theme_5.detail.body',
        label: [
            'ots_hotem:form_builder_table.single_house.theme_5.detail.list'
        ]
    },
    single_house_theme_6: {
        title: 'ots_hotem:form_builder_table.single_house.theme_6.detail.title',
        body: 'ots_hotem:form_builder_table.single_house.theme_6.detail.body',
        label: [
            'ots_hotem:form_builder_table.single_house.theme_6.detail.list'
        ]
    },
    single_house_theme_7: {
        title: 'ots_hotem:form_builder_table.single_house.theme_7.detail.title',
        body: 'ots_hotem:form_builder_table.single_house.theme_7.detail.body',
        label: [
            'ots_hotem:form_builder_table.single_house.theme_7.detail.list'
        ]
    },
    single_house_theme_8: {
        title: 'ots_hotem:form_builder_table.single_house.theme_8.detail.title',
        body: 'ots_hotem:form_builder_table.single_house.theme_8.detail.body',
        label: [
            'ots_hotem:form_builder_table.single_house.theme_8.detail.list'
        ]
    },
    single_house_theme_9: {
        title: 'ots_hotem:form_builder_table.single_house.theme_9.detail.title',
        body: 'ots_hotem:form_builder_table.single_house.theme_9.detail.body',
        label: [
            'ots_hotem:form_builder_table.single_house.theme_9.detail.list'
        ]
    },

    //region mega house
    mega_house_theme_1: {
        title: 'ots_hotem:form_builder_table.mega_house.theme_1.detail.title',
        body: 'ots_hotem:form_builder_table.mega_house.theme_1.detail.body',
        label: [
            'ots_hotem:form_builder_table.mega_house.theme_1.detail.list'
        ]
    },
    mega_house_theme_2: {
        title: 'ots_hotem:form_builder_table.mega_house.theme_2.detail.title',
        body: 'ots_hotem:form_builder_table.mega_house.theme_2.detail.body',
        label: [
            'ots_hotem:form_builder_table.mega_house.theme_2.detail.list'
        ]
    },
    mega_house_theme_3: {
        title: 'ots_hotem:form_builder_table.mega_house.theme_3.detail.title',
        body: 'ots_hotem:form_builder_table.mega_house.theme_3.detail.body',
        label: [
            'ots_hotem:form_builder_table.mega_house.theme_3.detail.list'
        ]
    },
    mega_house_theme_4: {
        title: 'ots_hotem:form_builder_table.mega_house.theme_4.detail.title',
        body: 'ots_hotem:form_builder_table.mega_house.theme_4.detail.body',
        label: [
            'ots_hotem:form_builder_table.mega_house.theme_4.detail.list'
        ]
    },
    mega_house_theme_5: {
        title: 'ots_hotem:form_builder_table.mega_house.theme_5.detail.title',
        body: 'ots_hotem:form_builder_table.mega_house.theme_5.detail.body',
        label: [
            'ots_hotem:form_builder_table.mega_house.theme_5.detail.list'
        ]
    },
    mega_house_theme_6: {
        title: 'ots_hotem:form_builder_table.mega_house.theme_6.detail.title',
        body: 'ots_hotem:form_builder_table.mega_house.theme_6.detail.body',
        label: [
            'ots_hotem:form_builder_table.mega_house.theme_6.detail.list'
        ]
    },
    mega_house_theme_7: {
        title: 'ots_hotem:form_builder_table.mega_house.theme_7.detail.title',
        body: 'ots_hotem:form_builder_table.mega_house.theme_7.detail.body',
        label: [
            'ots_hotem:form_builder_table.mega_house.theme_7.detail.list'
        ]
    },
    mega_house_theme_8: {
        title: 'ots_hotem:form_builder_table.mega_house.theme_8.detail.title',
        body: 'ots_hotem:form_builder_table.mega_house.theme_8.detail.body',
        label: [
            'ots_hotem:form_builder_table.mega_house.theme_8.detail.list'
        ]
    },
    mega_house_theme_9: {
        title: 'ots_hotem:form_builder_table.mega_house.theme_9.detail.title',
        body: 'ots_hotem:form_builder_table.mega_house.theme_9.detail.body',
        label: [
            'ots_hotem:form_builder_table.mega_house.theme_9.detail.list'
        ]
    },

    //region plot table sub
    secondhouse: {
        title: 'ots_hotem:form_plot_table.secondhouse.detail.title',
        body: 'ots_hotem:form_plot_table.secondhouse.detail.body',
        label: [
            'ots_hotem:form_plot_table.secondhouse.detail.list'
        ]
    },
    yard: {
        title: 'ots_hotem:form_plot_table.yard.detail.title',
        body: 'ots_hotem:form_plot_table.yard.detail.body',
        label: [
            'ots_hotem:form_plot_table.yard.detail.list'
        ]
    },
    crop: {
        title: 'ots_hotem:form_plot_table.crop.detail.title',
        body: 'ots_hotem:form_plot_table.crop.detail.body',
        label: [
            'ots_hotem:form_plot_table.crop.detail.list'
        ]
    },
    animal: {
        title: 'ots_hotem:form_plot_table.animal.detail.title',
        body: 'ots_hotem:form_plot_table.animal.detail.body',
        label: [
            'ots_hotem:form_plot_table.animal.detail.list'
        ]
    },
    workshop: {
        title: 'ots_hotem:form_plot_table.workshop.detail.title',
        body: 'ots_hotem:form_plot_table.workshop.detail.body',
        label: [
            'ots_hotem:form_plot_table.workshop.detail.list'
        ]
    },
    plot_misc: {
        title: 'ots_hotem:form_plot_table.plot_misc.detail.title',
        body: 'ots_hotem:form_plot_table.plot_misc.detail.body',
        label: [
            'ots_hotem:form_plot_table.plot_misc.detail.list'
        ]
    },

    //region builder villager sub
    chief_chick: {
        title: 'ots_hotem:form_builder_villager.chief_chick.detail.title',
        body: 'ots_hotem:form_builder_villager.chief_chick.detail.body',
        label: [
            'ots_hotem:form_builder_villager.chief_chick.detail.trades'
        ]
    },
    general_villager: {
        title: 'ots_hotem:form_builder_villager.general_villager.detail.title',
        body: 'ots_hotem:form_builder_villager.general_villager.detail.body',
        label: [
            'ots_hotem:form_builder_villager.general_villager.detail.trades'
        ]
    },
    collector_villager: {
        title: 'ots_hotem:form_builder_villager.collector_villager.detail.title',
        body: 'ots_hotem:form_builder_villager.collector_villager.detail.body',
        label: [
            'ots_hotem:form_builder_villager.collector_villager.detail.trades'
        ]
    },
    decorator_villager: {
        title: 'ots_hotem:form_builder_villager.decorator_villager.detail.title',
        body: 'ots_hotem:form_builder_villager.decorator_villager.detail.body',
        label: [
            'ots_hotem:form_builder_villager.decorator_villager.detail.trades'
        ]
    },
    landscaper_villager: {
        title: 'ots_hotem:form_builder_villager.landscaper_villager.detail.title',
        body: 'ots_hotem:form_builder_villager.landscaper_villager.detail.body',
        label: [
            'ots_hotem:form_builder_villager.landscaper_villager.detail.trades'
        ]
    },
    lumberjack_villager: {
        title: 'ots_hotem:form_builder_villager.lumberjack_villager.detail.title',
        body: 'ots_hotem:form_builder_villager.lumberjack_villager.detail.body',
        label: [
            'ots_hotem:form_builder_villager.lumberjack_villager.detail.trades'
        ]
    },
    prospector_villager: {
        title: 'ots_hotem:form_builder_villager.prospector_villager.detail.title',
        body: 'ots_hotem:form_builder_villager.prospector_villager.detail.body',
        label: [
            'ots_hotem:form_builder_villager.prospector_villager.detail.trades'
        ]
    },
    golem_gardener: {
        title: 'ots_hotem:form_builder_villager.golem_gardener.detail.title',
        body: 'ots_hotem:form_builder_villager.golem_gardener.detail.body',
        label: [
            'ots_hotem:form_builder_villager.golem_gardener.detail.trades'
        ]
    },

    //region FAQ
    FAQ: {
        title: 'ots_hotem:form_FAQ.title',
        body: 'ots_hotem:form_FAQ.body1',
        label: [
            'ots_hotem:form_FAQ.body2',
            'ots_hotem:form_FAQ.body3',
            'ots_hotem:form_FAQ.body4',
            'ots_hotem:form_FAQ.body5',
            'ots_hotem:form_FAQ.body6',
            'ots_hotem:form_FAQ.body7',
            'ots_hotem:form_FAQ.body8',
            'ots_hotem:form_FAQ.body9',
            'ots_hotem:form_FAQ.body10',
            'ots_hotem:form_FAQ.body11',
            'ots_hotem:form_FAQ.body12',
            'ots_hotem:form_FAQ.body13',
            'ots_hotem:form_FAQ.body14',
            'ots_hotem:form_FAQ.body15'
        ],
        buttons: [
            createItem('meet_team')
        ]
    },

    debug: {
        title: 'ots_hotem:form_debug.title',
        body: 'ots_hotem:form_debug.body',
        buttons: [
            createItem('reset_interaction'),
            'divider',
            createItem('restore_table'),
            'divider',
            createItem('remove_protection'),
            'divider',
            createItem('remove_preview_blocks')
        ]
    },

    changelog: {
        title: 'ots_hotem:form_changelog.title',
        body: 'ots_hotem:form_changelog.body',
        buttons: [
            createItem('changelog100')
        ]
    },

    changelog100: {
        title: 'ots_hotem:form_changelog100.title',
        body: 'ots_hotem:form_changelog100.body1',
        label: [
            'ots_hotem:form_changelog100.body2'
        ]
    },

    meet_team: {
        title: 'ots_hotem:form_meet_team.title',
        body: 'ots_hotem:form_meet_team.body1',
        label: [
            'ots_hotem:form_meet_team.body2',
            'ots_hotem:form_meet_team.body3'
        ]
    },

    chicken_plushie: {
        title: 'ots_hotem:form_chicken_plushie.title',
        body: 'ots_hotem:form_chicken_plushie.body1',
        label: [
            'ots_hotem:form_chicken_plushie.body2',
            'ots_hotem:form_chicken_plushie.body3'
        ],
        buttons: [
            createItem('guidebook')
        ]
    }
};

// =====================================================================
//  FORM BUILDER — สร้าง form จาก config
// =====================================================================
class FormBuilder {
    constructor(player) {
        this.player = player;
    }

    createActionForm(formKey, callbacks = {}, mirror_back = false, hiddenKeys = []) {
        const config = FORM_CONFIG[formKey];
        if (!config) return null;

        const hasLabel = Array.isArray(config.label) && config.label.length > 0;

        const form = new ActionFormData();
        form.title({ translate: config.title, with: ['\n'] });
        if (config.body) {
            form.body({ translate: config.body, with: ['\n'] });
            if (!hasLabel) form.divider(); // divider ใต้ body (ฟอร์ม hub/list ที่ไม่มี label list)
        }

        const hasBack = !!callbacks.back;
        const backItem = ITEMS_REGISTRY.back;

        // ปุ่ม Back ด้านบน (เฉพาะกรณี mirror_back) — วางก่อน label เพื่อให้ list ของ detail page
        // อยู่ระหว่าง Back บน/ล่าง (ไม่ให้ back สองปุ่มมาชิดกันตอนไม่มีปุ่มปกติ)
        if (hasBack && mirror_back) {
            form.button({ translate: backItem.text, with: ['\n'] }, backItem.icon);
            if (!hasLabel) form.divider(); // divider ใต้ Back ด้านบน (ฟอร์ม hub/list)
        }

        // แสดง label array (ถ้ามี)
        const labels = config.label || [];
        if (Array.isArray(labels)) {
            labels.forEach(lbl => {
                form.divider();
                form.label({ translate: lbl, with: ['\n'] });
            });
        }

        const buttons = [...(config.buttons || [])].filter(b => b === 'divider' || !hiddenKeys.includes(b.key));
        const items = [...(config.items || [])];
        // 'divider' sentinels in `buttons` render a visual divider via form.divider();
        // they don't take a selection index, so click handling uses realButtons only.
        const realButtons = buttons.filter(b => b !== 'divider');

        buttons.forEach(btn => {
            if (btn === 'divider') { form.divider(); return; }
            form.button({ translate: btn.text, with: ['\n'] }, btn.icon);
            if (btn.hint) form.label({ translate: btn.hint, with: ['\n'] }); // คำอธิบายวิธีใช้ใต้ปุ่ม (element แยก ไม่กระทบ index)
        });
        items.forEach(it => form.button({ translate: it.text, with: ['\n'] }, it.icon));

        // ปุ่ม Back ด้านล่าง
        if (hasBack) {
            form.divider();
            form.button({ translate: backItem.text, with: ['\n'] }, backItem.icon);
        }

        return {
            show: () => form.show(this.player).then(result => {
                if (result.canceled) return;

                const sel = result.selection;
                const buttonsLen = realButtons.length;
                const itemsLen = items.length;

                if (!hasBack) {
                    if (sel < buttonsLen) {
                        const b = realButtons[sel];
                        if (b && callbacks[b.key]) callbacks[b.key]();
                        return;
                    }
                    const itemIndex = sel - buttonsLen;
                    if (itemIndex >= 0 && itemIndex < itemsLen) {
                        const it = items[itemIndex];
                        if (it && callbacks[it.key]) callbacks[it.key](it);
                    }
                    return;
                }

                if (mirror_back) {
                    const topBackIndex = 0;
                    const bottomBackIndex = buttonsLen + itemsLen + 1;
                    if (sel === topBackIndex || sel === bottomBackIndex) {
                        callbacks.back();
                        return;
                    }
                    const contentIndex = sel - 1;
                    if (contentIndex < buttonsLen) {
                        const b = realButtons[contentIndex];
                        if (b && callbacks[b.key]) callbacks[b.key]();
                        return;
                    }
                    const itemIndex = contentIndex - buttonsLen;
                    if (itemIndex >= 0 && itemIndex < itemsLen) {
                        const it = items[itemIndex];
                        if (it && callbacks[it.key]) callbacks[it.key](it);
                    }
                } else {
                    const bottomBackIndex = buttonsLen + itemsLen;
                    if (sel === bottomBackIndex) {
                        callbacks.back();
                        return;
                    }
                    if (sel < buttonsLen) {
                        const b = realButtons[sel];
                        if (b && callbacks[b.key]) callbacks[b.key]();
                        return;
                    }
                    const itemIndex = sel - buttonsLen;
                    if (itemIndex >= 0 && itemIndex < itemsLen) {
                        const it = items[itemIndex];
                        if (it && callbacks[it.key]) callbacks[it.key](it);
                    }
                }
            })
        };
    }

    createDetailForm(item, backCallback) {
        const backItem = ITEMS_REGISTRY.back;
        const exitItem = ITEMS_REGISTRY.exit;

        const form = new ActionFormData();
        form.title({ translate: item.text });
        if (item.label) {
            form.body({ translate: item.label, with: ['\n'] });
        } else if (item.body) {
            form.body({ translate: item.body, with: ['\n'] });
        } else {
            form.body({ translate: item.text, with: ['\n'] });
        }
        form.divider();
        if (backCallback == null)
            form.button({ translate: exitItem.text, with: ['\n'] }, exitItem.icon);
        else
            form.button({ translate: backItem.text, with: ['\n'] }, backItem.icon);

        return {
            show: () => form.show(this.player).then(result => {
                if (backCallback == null) return;
                if (result.selection === 0 || result.canceled) {
                    backCallback();
                }
            })
        };
    }
}

// =====================================================================
//  FORM NAVIGATION — จัดการการเปลี่ยนหน้า
// =====================================================================
export class FormNavigation {
    constructor(player) {
        this.builder = new FormBuilder(player);
        this.player = player;
    }

    showMainForm() {
        populateItemLists();
        const callbacks = {
            introduction: () => this.showIntroductionForm(),
            builder_table: () => this.showBuilderTableForm(),
            plot_table: () => this.showPlotTableForm(),
            builder_villager: () => this.showBuilderVillagerForm(),
            FAQ: () => this.showFAQForm(),
            addon_setting: () => this.showAddonSettingForm(),
            debug: () => this.showDebugForm(),
            changelog: () => this.showChangelogForm(),
            meet_team: () => this.showMeetTeamForm()
        };
        // hiddenKeys เอาไว้ซ่อนปุ่มเฉพาะตอนผู้เล่นเปิด UI table
        const hiddenKeys = this.player.getDynamicProperty("ots_hotem:loop") !== undefined ? ['debug'] : [];
        this.builder.createActionForm('main', callbacks, false, hiddenKeys).show();
    }

    showIntroductionForm() {
        const callbacks = {
            back: () => this.showMainForm()
        };
        this.builder.createActionForm('introduction', callbacks, false).show();
    }

    // generic detail page (mirrorBack=true → มีปุ่ม Back ทั้งบนและล่าง)
    showDetail(formKey, back, mirrorBack = false) {
        this.builder.createActionForm(formKey, { back }, mirrorBack).show();
    }

    showBuilderTableForm() {
        const callbacks = {
            single_house: () => this.showSingleHouseForm(),
            mega_house: () => this.showMegaHouseForm(),
            nature: () => this.showDetail('nature', () => this.showBuilderTableForm()),
            build_misc: () => this.showDetail('build_misc', () => this.showBuilderTableForm()),
            back: () => this.showMainForm()
        };
        this.builder.createActionForm('builder_table', callbacks, true).show();
    }

    showSingleHouseForm() {
        const callbacks = { back: () => this.showBuilderTableForm() };
        for (let i = 1; i <= 9; i++) {
            const key = `single_house_theme_${i}`;
            callbacks[key] = () => this.showDetail(key, () => this.showSingleHouseForm());
        }
        this.builder.createActionForm('single_house', callbacks, true).show();
    }

    showMegaHouseForm() {
        const callbacks = { back: () => this.showBuilderTableForm() };
        for (let i = 1; i <= 9; i++) {
            const key = `mega_house_theme_${i}`;
            callbacks[key] = () => this.showDetail(key, () => this.showMegaHouseForm());
        }
        this.builder.createActionForm('mega_house', callbacks, true).show();
    }

    showPlotTableForm() {
        const subs = ['secondhouse', 'yard', 'crop', 'animal', 'workshop', 'plot_misc'];
        const callbacks = { back: () => this.showMainForm() };
        for (const k of subs) callbacks[k] = () => this.showDetail(k, () => this.showPlotTableForm());
        this.builder.createActionForm('plot_table', callbacks, true).show();
    }

    showBuilderVillagerForm() {
        const subs = ['chief_chick', 'general_villager', 'collector_villager', 'decorator_villager', 'landscaper_villager', 'lumberjack_villager', 'prospector_villager', 'golem_gardener'];
        const callbacks = { back: () => this.showMainForm() };
        for (const k of subs) callbacks[k] = () => this.showDetail(k, () => this.showBuilderVillagerForm()); // villager detail = back เดี่ยว
        this.builder.createActionForm('builder_villager', callbacks, true).show();
    }

    showFAQForm() {
        const callbacks = {
            meet_team: () => this.showMeetTeamForm(),
            back: () => this.showMainForm()
        };
        this.builder.createActionForm('FAQ', callbacks, false).show();
    }

    //region Debug Form
    showDebugForm() {
        const callbacks = {
            reset_interaction: () => {
                const dimension = this.player.dimension;
                const location = this.player.location;
                // ผู้เล่นที่กำลัง interact อยู่ให้ข้ามโต๊ะนั้น
                const activePlayers = world.getAllPlayers().filter(p =>
                    p.getDynamicProperty("ots_hotem:loop") !== undefined && p.dimension.id === dimension.id);
                const inUseByOther = (entity) => activePlayers.some(p => {
                    const dx = p.location.x - entity.location.x;
                    const dy = p.location.y - entity.location.y;
                    const dz = p.location.z - entity.location.z;
                    return dx * dx + dy * dy + dz * dz <= 8 * 8; // ระยะ 8 บล็อก
                });
                const propertyType = {
                    'ots_hotem:builder_table_display': 'ots_hotem:builder_table_display.interact',
                    'ots_hotem:plot_table_display': 'ots_hotem:plot_table_display.interact',
                };
                let reset = 0;
                for (const type of Object.keys(propertyType)) {
                    const found = dimension.getEntities({ location: location, maxDistance: 8, type: type });
                    for (const entity of found) {
                        const propertyInteract = propertyType[entity.typeId];
                        if (entity.getProperty(propertyInteract) === true) {
                            if (inUseByOther(entity)) continue; // ข้ามโต๊ะ
                            entity.setProperty(propertyInteract, false);
                            reset++;
                        }
                    }
                }
                const rawtextList = {
                    done: { translate: 'ots_hotem:text.reset_interaction.done', with: ['\n'] },
                    fail: { translate: 'ots_hotem:text.reset_interaction.fail', with: ['\n'] }
                }
                const rawtext = reset > 0 ? rawtextList.done : rawtextList.fail;
                this.player.sendMessage(rawtext);
            },
            restore_table: () => {
                const dimension = this.player.dimension;
                const origin = this.player.location;
                const R = 4;
                const TABLES = {
                    "ots_hotem:builder_table": { display: "ots_hotem:builder_table_display", connectKey: "ots_hotem:builder_table.connect" },
                    "ots_hotem:plot_table": { display: "ots_hotem:plot_table_display", connectKey: null },
                };

                const vol = new BlockVolume(
                    { x: Math.floor(origin.x) - R, y: Math.floor(origin.y) - R, z: Math.floor(origin.z) - R },
                    { x: Math.floor(origin.x) + R, y: Math.floor(origin.y) + R, z: Math.floor(origin.z) + R }
                );

                let restored = 0;
                const found = dimension.getBlocks(vol, { includeTypes: Object.keys(TABLES) }, true);
                for (const loc of found.getBlockLocationIterator()) {
                    const block = dimension.getBlock(loc);
                    if (!block) continue;
                    const def = TABLES[block.typeId];

                    if (!def) continue;
                    if (def.connectKey && block.permutation.getState(def.connectKey) !== "center") continue;

                    const hasDisplay = dimension.getEntitiesAtBlockLocation(block.location).some(e => e.typeId === def.display);
                    if (hasDisplay) continue;

                    const directionMap = {
                        north: { check: ["east", "west"], right: "east", left: "west" },
                        south: { check: ["east", "west"], right: "west", left: "east" },
                        east: { check: ["north", "south"], right: "south", left: "north" },
                        west: { check: ["north", "south"], right: "north", left: "south" },
                    };

                    const blockDirection = block.permutation.getState("minecraft:cardinal_direction");
                    const dir = directionMap[blockDirection];

                    if (block.typeId === "ots_hotem:builder_table") {
                        system.runTimeout(() => {
                            const resolve = (connect) => BlockPermutation.resolve("ots_hotem:builder_table", {
                                "minecraft:cardinal_direction": blockDirection,
                                "ots_hotem:builder_table.connect": connect
                            });

                            block.setPermutation(resolve("center"));
                            block[dir.right](1).setPermutation(resolve("right"));
                            block[dir.left](1).setPermutation(resolve("left"));
                        }, 1);
                    } else if (block.typeId === "ots_hotem:plot_table") {
                        system.runTimeout(() => {
                            const resolve = () => BlockPermutation.resolve("ots_hotem:plot_table", {
                                "minecraft:cardinal_direction": blockDirection
                            });

                            block.setPermutation(resolve());
                        }, 1);
                    }
                    restored++;
                    removeProtectedVolumeAtTable(block.location, dimension.id);   // ลบ protect ของโครงสร้างโต๊ะนี้
                    removeProtectedVolumesByOwner(block.location, dimension.id);  // ลบ protect ของ decor lots (ถ้า mega)
                    block.setType("minecraft:air");
                }

                const rawtextList = {
                    done: { translate: 'ots_hotem:text.restore_table.done', with: ['\n', String(restored)] },
                    fail: { translate: 'ots_hotem:text.restore_table.fail', with: ['\n'] }
                };
                this.player.sendMessage(restored > 0 ? rawtextList.done : rawtextList.fail);
            },
            remove_protection: () => {
                const removed = removeProtectedVolumesContaining(this.player.location, this.player.dimension.id);
                const rawtextList = {
                    done: { translate: 'ots_hotem:text.remove_protection.done', with: ['\n'] },
                    fail: { translate: 'ots_hotem:text.remove_protection.fail', with: ['\n'] }
                }
                const rawtext = removed > 0 ? rawtextList.done : rawtextList.fail;
                this.player.sendMessage(rawtext);
            },
            remove_preview_blocks: () => {
                const player = this.player;
                const dimension = this.player.dimension;
                const location = this.player.location;

                const rawtext = { translate: 'ots_hotem:text.debug.hammer', with: ['\n'] };
                const inventory = player.getComponent("minecraft:inventory").container;

                let playerHaveItem = false;

                for (let i = 0; i < inventory.size; i++) {
                    const item = inventory.getItem(i);

                    if (item && item.typeId === "ots_hotem:hammer") {
                        inventory.swapItems(i, player.selectedSlotIndex, inventory)
                        player.sendMessage(rawtext)
                        playerHaveItem = true;
                        break;
                    }
                }

                if (!playerHaveItem) {
                    const item = new ItemStack("ots_hotem:hammer", 1);
                    player.sendMessage(rawtext)
                    player.dimension.spawnItem(item, player.location)
                }

            },
            back: () => this.showMainForm()
        };
        this.builder.createActionForm('debug', callbacks, false).show();
    }

    showChangelogForm() {
        const callbacks = {
            changelog100: () => this.showChangelog100Form(),
            back: () => this.showMainForm()
        };
        this.builder.createActionForm('changelog', callbacks, false).show();
    }

    showChangelog100Form() {
        const callbacks = {
            back: () => this.showChangelogForm()
        };
        this.builder.createActionForm('changelog100', callbacks).show();
    }

    showMeetTeamForm() {
        const callbacks = {
            back: () => this.showMainForm()
        };
        this.builder.createActionForm('meet_team', callbacks, false).show();
    }

    //region Addon Setting Form
    showAddonSettingForm() {
        // world settings แก้ได้เฉพาะ operator; ผู้เล่นอื่นเห็นแค่ personal (ui_scale)
        const isOp = this.player.playerPermissionLevel === PlayerPermissionLevel.Operator;

        try {
            const form = new ModalFormData();
            form.title({ translate: 'ots_hotem:form_addon_setting.title' });

            //world dynamic properties for settings
            const buildSpeed = world.getDynamicProperty('ots_hotem:setting_build_speed') ?? 1;
            const buildParticle = world.getDynamicProperty('ots_hotem:setting_build_particle') ?? true;
            const ignoreBlock = world.getDynamicProperty('ots_hotem:setting_ignore_block') ?? false;

            //player dynamic properties for settings
            const uiScaleDefault = 95;
            const uiScale = this.player.getDynamicProperty('ots_hotem:setting_ui_scale') ?? uiScaleDefault;

            //==================================================
            // นับ index ของทุก element (label/divider ก็กิน index ใน ModalFormData) เพื่ออ่าน formValues ให้ตรง
            let idx = 0;
            let iBuildSpeed = -1, iBuildParticle = -1, iIgnoreBlock = -1, iUiScale = -1, iUnlockRecipe = -1;

            if (isOp) {
                //World Settings (operator เท่านั้น)
                form.label({ translate: 'ots_hotem:form_addon_setting.world_setting', with: ['\n'] }); idx++;
                form.divider(); idx++;
                form.slider(
                    { translate: 'ots_hotem:form_addon_setting.build_speed.title' },
                    1, 5,
                    {
                        valueStep: 1,
                        defaultValue: buildSpeed,
                        tooltip: { translate: 'ots_hotem:form_addon_setting.build_speed.tooltip' }
                    }
                ); iBuildSpeed = idx++;
                form.toggle(
                    { translate: 'ots_hotem:form_addon_setting.build_particle.title' },
                    {
                        defaultValue: buildParticle,
                        tooltip: { translate: 'ots_hotem:form_addon_setting.build_particle.tooltip' }
                    }
                ); iBuildParticle = idx++;
                form.toggle(
                    { translate: 'ots_hotem:form_addon_setting.ignore_block.title' },
                    {
                        defaultValue: ignoreBlock,
                        tooltip: { translate: 'ots_hotem:form_addon_setting.ignore_block.tooltip' }
                    }
                ); iIgnoreBlock = idx++;

                form.label({ rawtext: [{ text: ' ' }] }); idx++;
            }

            //player settings (ทุกคน)
            form.label({ translate: 'ots_hotem:form_addon_setting.player_setting', with: ['\n'] }); idx++;
            form.divider(); idx++;
            form.slider(
                { translate: 'ots_hotem:form_addon_setting.ui_scale.title' },
                -10, 10,
                {
                    valueStep: 1,
                    defaultValue: uiScaleDefault - uiScale,
                    tooltip: { translate: 'ots_hotem:form_addon_setting.ui_scale.tooltip' }
                }
            ); iUiScale = idx++;
            form.toggle(
                { translate: 'ots_hotem:form_addon_setting.unlock_recipe.title' },
                {
                    defaultValue: false,
                    tooltip: { translate: 'ots_hotem:form_addon_setting.unlock_recipe.tooltip' }
                }
            ); iUnlockRecipe = idx++;

            form.show(this.player).then(result => {
                if (!result.canceled) {
                    const uiScaleValue = uiScaleDefault - result.formValues[iUiScale]; //slider→FOV กลับทิศ: บวก=FOV ต่ำ=ซูมเข้า/ใหญ่ขึ้น
                    const uiScaleDisplay = result.formValues[iUiScale]; //แสดงเป็นค่า slider ดิบ (-10..10); เก็บจริงเป็น FOV 85..105
                    this.player.setDynamicProperty('ots_hotem:setting_ui_scale', uiScaleValue); //personal — ทุกคน

                    //unlock recipe
                    if (result.formValues[iUnlockRecipe]) {
                        this.player.runCommand("recipe give @s ots_hotem:builder_table");
                        this.player.runCommand("recipe give @s ots_hotem:plot_table");
                        this.player.runCommand("recipe give @s ots_hotem:guidebook");
                        this.player.runCommand("recipe give @s ots_hotem:chicken_plushie");
                    }

                    if (isOp) {
                        const buildSpeedValue = result.formValues[iBuildSpeed];
                        const buildParticleValue = result.formValues[iBuildParticle];
                        const ignoreBlockValue = result.formValues[iIgnoreBlock];

                        world.setDynamicProperty('ots_hotem:setting_build_speed', buildSpeedValue);
                        world.setDynamicProperty('ots_hotem:setting_build_particle', buildParticleValue);
                        world.setDynamicProperty('ots_hotem:setting_ignore_block', ignoreBlockValue);

                        this.player.sendMessage({
                            rawtext: [{ translate: 'ots_hotem:form_addon_setting.msg', with: ['\n'] }, { text: '\n' },
                            { text: '- ' }, { translate: 'ots_hotem:form_addon_setting.build_speed.title', with: ['\n'] }, { text: `: §a${buildSpeedValue.toString()}§r` }, { text: '\n' },
                            { text: '- ' }, { translate: 'ots_hotem:form_addon_setting.build_particle.title', with: ['\n'] }, { text: `: §a${buildParticleValue.toString()}§r` }, { text: '\n' },
                            { text: '- ' }, { translate: 'ots_hotem:form_addon_setting.ignore_block.title', with: ['\n'] }, { text: `: §a${ignoreBlockValue.toString()}§r` }, { text: '\n' },
                            { text: '- ' }, { translate: 'ots_hotem:form_addon_setting.ui_scale.title', with: ['\n'] }, { text: `: §a${uiScaleDisplay.toString()}§r` }
                            ]
                        });
                    } else {
                        //non-op: อัปเดตเฉพาะ ui_scale
                        this.player.sendMessage({
                            rawtext: [{ translate: 'ots_hotem:form_addon_setting.msg', with: ['\n'] }, { text: '\n' },
                            { text: '- ' }, { translate: 'ots_hotem:form_addon_setting.ui_scale.title', with: ['\n'] }, { text: `: §a${uiScaleDisplay.toString()}§r` }
                            ]
                        });
                    }
                }
                this.showMainForm();
            });
        } catch (e) {
            console.error(e);
            //world dynamic properties for settings — เฉพาะ operator เท่านั้นที่แตะ world defaults
            if (isOp) {
                world.setDynamicProperty('ots_hotem:setting_build_speed', 1);
                world.setDynamicProperty('ots_hotem:setting_build_particle', true);
                world.setDynamicProperty('ots_hotem:setting_ignore_block', false);
            }

            //player dynamic properties for settings
            this.player.setDynamicProperty('ots_hotem:setting_ui_scale', 95);
        }
    }

    showDetailForm(item, backCallback) {
        this.builder.createDetailForm(item, backCallback).show();
    }

    showChickenPlushieForm() {
        const callbacks = {
            guidebook: () => this.showMainForm()
        };
        this.builder.createActionForm('chicken_plushie', callbacks, false).show();
    }
}

// =====================================================================
//  POPULATE ITEM LISTS — เติม items จาก CATEGORY_MAP เข้า FORM_CONFIG
// =====================================================================
function populateItemLists() {
    ['blocks_list', 'items_list', 'structures_list'].forEach(k => {
        if (FORM_CONFIG[k]) FORM_CONFIG[k].items.length = 0;
    });

    const pushItem = (listName, key) => {
        if (!FORM_CONFIG[listName]) return;
        const itm = createItem(key);
        FORM_CONFIG[listName].items.push(itm);
    };

    CATEGORY_MAP.blocks.forEach(k => pushItem('blocks_list', k));
    CATEGORY_MAP.items.forEach(k => pushItem('items_list', k));
    CATEGORY_MAP.structures.forEach(k => pushItem('structures_list', k));
}

// =====================================================================
//  EVENT LISTENER
// =====================================================================
world.afterEvents.itemUse.subscribe((eventData) => {
    const item = eventData.itemStack;
    const player = eventData.source;

    if (item.typeId === "ots_hotem:guidebook") {
        player.playSound("item.book.page_turn", { location: player.location, volume: 0.75, pitch: 1.25 });
        const nav = new FormNavigation(player);
        nav.showMainForm();
    } else if (item.typeId === "ots_hotem:chicken_plushie") {
        player.playSound("ots_hotem:chicken_pet", { location: player.location, volume: 0.75, pitch: 1.25 });
        const nav = new FormNavigation(player);
        nav.showChickenPlushieForm();
    }
});

let currentVersion = "1.0.0"; //current version of the addon

world.afterEvents.playerSpawn.subscribe((event) => {
    const { player, initialSpawn } = event;

    if (!initialSpawn) return;

    const guidebook = player.getDynamicProperty("ots_hotem:guidebook") // player dynamic property
    const getVersion = world.getDynamicProperty("ots_hotem:version") //world dynamic property

    //world.sendMessage(`guidebook: ${guidebook} | version: ${getVersion}`)

    //give item
    if (guidebook === undefined) {
        system.runTimeout(() => {
            player.dimension.spawnItem(new ItemStack("ots_hotem:guidebook"), player.location)
            player.dimension.spawnItem(new ItemStack("ots_hotem:chicken_plushie"), player.location)
        }, 100) //delay to avoid create world long time and chunk not load yet
        player.setDynamicProperty("ots_hotem:guidebook", true)
    }
    if (getVersion === undefined || getVersion !== currentVersion) {
        world.setDynamicProperty("ots_hotem:version", currentVersion) //world dynamic property
    }

    //give recipe always
    system.runTimeout(() => {
        player.runCommand("recipe give @s ots_hotem:guidebook");
    }, 100) //delay to avoid create world long time and chunk not load yet;
})