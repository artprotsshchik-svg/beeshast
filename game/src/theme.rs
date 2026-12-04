//! Палитры, масштабы и константы камеры/сетки презентационного слоя (`src/game/theme.ts` L1–323).

use bevy::prelude::Color;
use roymed_core::types::PollenColor;

pub const CAMERA_ZOOM: f64 = 0.95;
pub const MOBILE_CAMERA_ZOOM: f64 = 0.78;
pub const CHUNK_SIZE: f64 = 360.0;
pub const FLOWERS_GRID: i32 = 10;
pub const TILE_GRID: i32 = 9;
pub const HIVE_ZONE_RADIUS: f64 = 98.0;

pub fn get_responsive_camera_zoom(viewport_width: f64) -> f64 {
    if viewport_width >= 768.0 {
        CAMERA_ZOOM
    } else {
        MOBILE_CAMERA_ZOOM
    }
}

#[derive(Debug, Clone, Copy)]
pub struct CameraTheme {
    pub zoom: f64,
    pub mobile_zoom: f64,
    pub shake_max_px: f64,
}

#[derive(Debug, Clone, Copy)]
pub struct GridTheme {
    pub chunk_size: f64,
    pub flowers_grid: i32,
    pub tile_grid: i32,
    pub hive_zone_radius: f64,
}

#[derive(Debug, Clone, Copy)]
pub struct UiTheme {
    pub gold: Color,
    pub amber: Color,
    pub amber_warm: Color,
    pub pale_yellow: Color,
    pub cream_text: Color,
    pub emerald: Color,
    pub emerald_light: Color,
    pub sky: Color,
    pub rose: Color,
    pub danger: Color,
    pub danger_soft: Color,
    pub dark_stroke: Color,
}

#[derive(Debug, Clone, Copy)]
pub struct ScalesTheme {
    pub player: f64,
    pub player_shadow_rx: f64,
    pub player_shadow_ry: f64,
    pub bee_base: f64,
    pub bee_bomber: f64,
    pub bee_royal_or_mythic: f64,
    pub bee_gifted_mult: f64,
    pub flower_stamp_width: f64,
    pub flower_stamp_height: f64,
    pub flower_draw_normal: f64,
    pub flower_draw_special: f64,
    pub flower_draw_golden: f64,
    pub flower_anchor_y_ratio: f64,
}

#[derive(Debug, Clone, Copy)]
pub struct WorldTheme {
    pub backdrop_bg: Color,
    pub road_shadow: Color,
    pub road_cobble: Color,
    pub road_highlight: Color,
    pub outer_wall: Color,
    pub outer_wall_top: Color,
    pub plaza_shadow: Color,
    pub plaza_skirt: Color,
    pub plaza_surface: Color,
    pub plaza_trim: Color,
    pub plaza_steps: Color,
    pub plaza_steps_light: Color,
    pub field_shadow: Color,
    pub curb_timber: Color,
    pub curb_timber_top: Color,
    pub curb_mountain: Color,
    pub curb_mountain_top: Color,
    pub rail_default: Color,
    pub rail_pine: Color,
    pub rail_mountain: Color,
    pub post_body: Color,
    pub post_top: Color,
    pub spider_web: Color,
    pub stump_shadow: Color,
    pub stump_bark: Color,
    pub stump_top: Color,
    pub stump_ring: Color,
    pub pine_shadow: Color,
    pub pine_trunk: Color,
    pub pine_foliage: Color,
    pub pine_foliage_light: Color,
    pub mountain_shadow: Color,
    pub mountain_rock: Color,
    pub mountain_rock_light: Color,
    pub mountain_snow: Color,
    pub cactus_body: Color,
    pub cactus_highlight: Color,
    pub cactus_bloom: Color,
    pub coconut_trunk: Color,
    pub coconut_frond: Color,
    pub coconut_frond_light: Color,
    pub coconut_fruit: Color,
    pub pepper_bush: Color,
    pub pepper_pod: Color,
    pub pepper_pod_hot: Color,
    pub sign_shadow: Color,
    pub sign_post: Color,
    pub sign_plaque_bg: Color,
    pub sign_plaque_border: Color,
    pub sign_text: Color,
    pub mixed_pollen_dot: Color,
    pub gate_pole_red: Color,
    pub gate_pole_white: Color,
    pub gate_plaque_bg: Color,
    pub gate_plaque_border: Color,
    pub gate_plaque_text: Color,
    pub hive_pad_active_fill: Color,
    pub hive_pad_idle_fill: Color,
    pub hive_pad_active_stroke: Color,
    pub hive_pad_idle_stroke: Color,
    pub hive_pad_text_stroke: Color,
    pub hive_pad_active_text: Color,
    pub hive_pad_idle_text: Color,
    pub hive_shadow: Color,
    pub hive_frame_outer: Color,
    pub hive_frame_bevel: Color,
    pub hive_roof: Color,
    pub hive_backplate: Color,
    pub hive_empty_cell: Color,
    pub hive_empty_highlight: Color,
    pub hive_filled_border: Color,
    pub hive_gifted_border: Color,
    pub hive_white_cell_text: Color,
    pub hive_cell_text: Color,
    pub dispenser_shadow: Color,
    pub dispenser_ready_fill: Color,
    pub dispenser_idle_fill: Color,
    pub dispenser_ready_stroke: Color,
    pub dispenser_near_stroke: Color,
    pub dispenser_idle_stroke: Color,
    pub dispenser_ready_label: Color,
    pub dispenser_idle_label: Color,
    pub planter_soil: Color,
    pub planter_sprout: Color,
    pub planter_sprout_leaf: Color,
    pub planter_ready_glow: Color,
    pub planter_bar_bg: Color,
    pub planter_bar_fill: Color,
    pub planter_bar_ready: Color,
    pub wind_shrine_shadow: Color,
    pub wind_shrine_marble: Color,
    pub wind_shrine_marble_shade: Color,
    pub wind_shrine_gold: Color,
    pub wind_shrine_crystal: Color,
    pub wind_shrine_crystal_light: Color,
    pub wind_shrine_cyan_glow: Color,
    pub wind_shrine_locked: Color,
}

#[derive(Debug, Clone, Copy)]
pub struct FlowerPalette {
    pub petal: Color,
    pub highlight: Color,
    pub shade: Color,
    pub core: Color,
    pub core_shine: Color,
}

#[derive(Debug, Clone, Copy)]
pub struct FlowerPalettes {
    pub white: FlowerPalette,
    pub blue: FlowerPalette,
    pub red: FlowerPalette,
    pub golden: FlowerPalette,
}

impl FlowerPalettes {
    pub const fn by_pollen_color(&self, color: PollenColor) -> FlowerPalette {
        match color {
            PollenColor::White => self.white,
            PollenColor::Blue => self.blue,
            PollenColor::Red => self.red,
        }
    }
}

#[derive(Debug, Clone, Copy)]
pub struct FlowerSpecialCores {
    pub rich: Color,
    pub buff: Color,
    pub sunflower: Color,
    pub pumpkin: Color,
    pub pineapple: Color,
    pub cactus: Color,
    pub coconut: Color,
    pub pepper: Color,
    pub mushroom_dot_on_white: Color,
    pub mushroom_dot_default: Color,
}

#[derive(Debug, Clone, Copy)]
pub struct FlowerSparkles {
    pub golden: Color,
    pub rich: Color,
    pub buff: Color,
}

#[derive(Debug, Clone, Copy)]
pub struct FlowersTheme {
    pub shadow: Color,
    pub palettes: FlowerPalettes,
    pub wilted_palette: FlowerPalette,
    pub special_cores: FlowerSpecialCores,
    pub sparkles: FlowerSparkles,
}

#[derive(Debug, Clone, Copy)]
pub struct CharactersTheme {
    pub shadow: Color,
    pub player_shadow: Color,
    pub player_tunic: Color,
    pub player_tunic_shade: Color,
    pub player_skin: Color,
    pub player_skin_shade: Color,
    pub player_default_belt: Color,
    pub player_hat: Color,
    pub player_hat_brim: Color,
    pub player_eye: Color,
    pub backpack_window_bg: Color,
    pub backpack_gloss: Color,
    pub magnet_tips: Color,
    pub vacuum_nozzle: Color,
    pub bear_pedestal_near: Color,
    pub bear_pedestal_idle: Color,
    pub bear_pedestal_near_glow: Color,
    pub bear_panda_patch: Color,
    pub bear_panda_eye: Color,
    pub bear_badge_complete: Color,
    pub bear_badge_active: Color,
    pub bear_badge_text: Color,
    pub bear_name_stroke: Color,
    pub bear_name_near: Color,
    pub bear_name_idle: Color,
    pub mob_hit_flash: Color,
    pub mob_ladybug_spot: Color,
    pub mob_rhino_horn: Color,
    pub mob_scorpion_stinger: Color,
    pub mob_ant_mandible: Color,
    pub mob_cave_crystal: Color,
    pub mob_crab_claw: Color,
    pub mob_eye_dark: Color,
    pub mob_eye_light: Color,
    pub mob_hp_bg: Color,
    pub mob_hp_fill: Color,
    pub boss_lair_bg: Color,
    pub boss_phase2_ring: Color,
    pub tunnel_arch: Color,
    pub tunnel_arch_inner: Color,
    pub boss_hit_flash: Color,
    pub king_beetle_gold: Color,
    pub king_beetle_stripe: Color,
    pub tunnel_bear_snout: Color,
    pub tunnel_bear_eyes: Color,
    pub snail_shell: Color,
    pub snail_shell_spiral: Color,
    pub chick_helmet: Color,
    pub chick_beak: Color,
    pub coconut_shell: Color,
    pub coconut_meat: Color,
    pub mondo_crown: Color,
    pub vicious_spike: Color,
    pub bee_gifted_aura_stroke: Color,
    pub bee_gifted_aura_fill: Color,
    pub bee_royal_aura: Color,
    pub bee_cool_sunglasses: Color,
    pub bee_cool_lens: Color,
    pub bee_spicy_eyes: Color,
    pub bee_bomber_helmet: Color,
    pub bee_rascal_helmet: Color,
    pub bee_shocked_horn: Color,
    pub bee_mythic_crown: Color,
    pub bee_royal_crown: Color,
    pub bee_bubble_tint: Color,
}

#[derive(Debug, Clone, Copy)]
pub struct EffectsTheme {
    pub token_shadow: Color,
    pub token_bg: Color,
    pub token_inner_bg: Color,
    pub token_label_stroke: Color,
    pub token_label: Color,
    pub pollen_mark_aura: Color,
    pub honey_mark_aura: Color,
    pub tool_zone_full_stroke: Color,
    pub tool_zone_full_fill: Color,
    pub tool_zone_ok_stroke: Color,
    pub tool_zone_ok_fill: Color,
    pub lightning_stroke: Color,
    pub electric_flash_rgb: (u8, u8, u8),
    pub butterfly_colors: [Color; 4],
    pub float_stroke: Color,
    pub crit_font_px: f32,
    pub routine_font_px: f32,
    pub telegraph_fill: Color,
    pub telegraph_ring: Color,
    pub telegraph_wind_fill: Color,
    pub telegraph_wind_ring: Color,
    pub stinger_core: Color,
    pub stinger_tip: Color,
    pub stinger_glow: Color,
    pub honeystorm_tint: Color,
    pub honeystorm_streak: Color,
    pub honey_drop_core: Color,
    pub honey_drop_shine: Color,
    pub radioactive_stroke: Color,
    pub radioactive_glow: Color,
    pub stick_bug_body: Color,
    pub stick_bug_highlight: Color,
    pub stick_bug_eye: Color,
    pub stick_totem_wood: Color,
    pub stick_totem_glow: Color,
    pub meteor_shadow: Color,
    pub meteor_core: Color,
    pub meteor_glow: Color,
    pub meteor_ring: Color,
    pub gumdrop_palette: [Color; 5],
}

#[derive(Debug, Clone, Copy)]
pub struct Theme {
    pub camera: CameraTheme,
    pub grid: GridTheme,
    pub ui: UiTheme,
    pub scales: ScalesTheme,
    pub world: WorldTheme,
    pub flowers: FlowersTheme,
    pub characters: CharactersTheme,
    pub effects: EffectsTheme,
}

pub const THEME: Theme = Theme {
    camera: CameraTheme {
        zoom: CAMERA_ZOOM,
        mobile_zoom: MOBILE_CAMERA_ZOOM,
        shake_max_px: 4.0,
    },
    grid: GridTheme {
        chunk_size: CHUNK_SIZE,
        flowers_grid: FLOWERS_GRID,
        tile_grid: TILE_GRID,
        hive_zone_radius: HIVE_ZONE_RADIUS,
    },
    ui: UiTheme {
        gold: Color::srgb_u8(0xFA, 0xCC, 0x15),
        amber: Color::srgb_u8(0xFB, 0xBF, 0x24),
        amber_warm: Color::srgb_u8(0xF5, 0x9E, 0x0B),
        pale_yellow: Color::srgb_u8(0xFE, 0xF0, 0x8A),
        cream_text: Color::srgb_u8(0xFF, 0xFB, 0xEB),
        emerald: Color::srgb_u8(0x22, 0xC5, 0x5E),
        emerald_light: Color::srgb_u8(0x86, 0xEF, 0xAC),
        sky: Color::srgb_u8(0x38, 0xBD, 0xF8),
        rose: Color::srgb_u8(0xFB, 0x71, 0x85),
        danger: Color::srgb_u8(0xEF, 0x44, 0x44),
        danger_soft: Color::srgb_u8(0xF8, 0x71, 0x71),
        dark_stroke: Color::srgb_u8(0x2D, 0x1A, 0x0B),
    },
    scales: ScalesTheme {
        player: 1.28,
        player_shadow_rx: 22.0,
        player_shadow_ry: 9.0,
        bee_base: 1.05,
        bee_bomber: 1.15,
        bee_royal_or_mythic: 1.30,
        bee_gifted_mult: 1.12,
        flower_stamp_width: 64.0,
        flower_stamp_height: 64.0,
        flower_draw_normal: 38.0,
        flower_draw_special: 41.0,
        flower_draw_golden: 43.0,
        flower_anchor_y_ratio: 0.56,
    },
    world: WorldTheme {
        backdrop_bg: Color::srgb_u8(0x5F, 0xB8, 0x55),
        road_shadow: Color::srgba(130.0 / 255.0, 114.0 / 255.0, 84.0 / 255.0, 0.25),
        road_cobble: Color::srgb_u8(0xED, 0xE2, 0xC6),
        road_highlight: Color::srgb_u8(0xF7, 0xF0, 0xDC),
        outer_wall: Color::srgb_u8(0x76, 0xA3, 0x58),
        outer_wall_top: Color::srgb_u8(0x8B, 0xC3, 0x6A),
        plaza_shadow: Color::srgba(20.0 / 255.0, 48.0 / 255.0, 18.0 / 255.0, 0.16),
        plaza_skirt: Color::srgb_u8(0xD4, 0xC3, 0x9D),
        plaza_surface: Color::srgb_u8(0xF5, 0xEA, 0xD0),
        plaza_trim: Color::srgb_u8(0xFF, 0xF6, 0xE3),
        plaza_steps: Color::srgb_u8(0xF5, 0x9E, 0x0B),
        plaza_steps_light: Color::srgb_u8(0xFB, 0xBF, 0x24),
        field_shadow: Color::srgba(22.0 / 255.0, 54.0 / 255.0, 18.0 / 255.0, 0.14),
        curb_timber: Color::srgb_u8(0xC7, 0x8A, 0x47),
        curb_timber_top: Color::srgb_u8(0xDF, 0x9F, 0x59),
        curb_mountain: Color::srgb_u8(0x94, 0xA3, 0xB8),
        curb_mountain_top: Color::srgb_u8(0xCB, 0xD5, 0xE1),
        rail_default: Color::srgb_u8(0xFB, 0xBF, 0x24),
        rail_pine: Color::srgb_u8(0x9E, 0x62, 0x34),
        rail_mountain: Color::srgb_u8(0xE2, 0xE8, 0xF0),
        post_body: Color::srgb_u8(0xD9, 0x82, 0x2B),
        post_top: Color::srgb_u8(0xF5, 0x9E, 0x0B),
        spider_web: Color::srgba(1.0, 1.0, 1.0, 0.65),
        stump_shadow: Color::srgba(20.0 / 255.0, 46.0 / 255.0, 16.0 / 255.0, 0.18),
        stump_bark: Color::srgb_u8(0x9E, 0x62, 0x34),
        stump_top: Color::srgb_u8(0xE5, 0xA6, 0x5A),
        stump_ring: Color::srgb_u8(0xB6, 0x74, 0x3D),
        pine_shadow: Color::srgba(18.0 / 255.0, 44.0 / 255.0, 24.0 / 255.0, 0.18),
        pine_trunk: Color::srgb_u8(0x9E, 0x62, 0x34),
        pine_foliage: Color::srgb_u8(0x2E, 0x8B, 0x57),
        pine_foliage_light: Color::srgb_u8(0x3E, 0xA8, 0x6B),
        mountain_shadow: Color::srgba(26.0 / 255.0, 40.0 / 255.0, 56.0 / 255.0, 0.2),
        mountain_rock: Color::srgb_u8(0x94, 0xA3, 0xB8),
        mountain_rock_light: Color::srgb_u8(0xB0, 0xC0, 0xD4),
        mountain_snow: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        cactus_body: Color::srgb_u8(0x16, 0xA3, 0x4A),
        cactus_highlight: Color::srgb_u8(0x4A, 0xDE, 0x80),
        cactus_bloom: Color::srgb_u8(0xF4, 0x72, 0xB6),
        coconut_trunk: Color::srgb_u8(0x92, 0x40, 0x0E),
        coconut_frond: Color::srgb_u8(0x22, 0xC5, 0x5E),
        coconut_frond_light: Color::srgb_u8(0x86, 0xEF, 0xAC),
        coconut_fruit: Color::srgb_u8(0x78, 0x35, 0x0F),
        pepper_bush: Color::srgb_u8(0x15, 0x80, 0x3D),
        pepper_pod: Color::srgb_u8(0xEF, 0x44, 0x44),
        pepper_pod_hot: Color::srgb_u8(0xF9, 0x73, 0x16),
        sign_shadow: Color::srgba(20.0 / 255.0, 46.0 / 255.0, 16.0 / 255.0, 0.18),
        sign_post: Color::srgb_u8(0xB5, 0x71, 0x35),
        sign_plaque_bg: Color::srgb_u8(0xFF, 0xFB, 0xEB),
        sign_plaque_border: Color::srgb_u8(0xE5, 0xA9, 0x3B),
        sign_text: Color::srgb_u8(0x3B, 0x23, 0x13),
        mixed_pollen_dot: Color::srgb_u8(0x22, 0xC5, 0x5E),
        gate_pole_red: Color::srgb_u8(0xEF, 0x44, 0x44),
        gate_pole_white: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        gate_plaque_bg: Color::srgb_u8(0xFF, 0xFB, 0xEB),
        gate_plaque_border: Color::srgb_u8(0xF5, 0x9E, 0x0B),
        gate_plaque_text: Color::srgb_u8(0xB4, 0x53, 0x09),
        hive_pad_active_fill: Color::srgba(253.0 / 255.0, 224.0 / 255.0, 71.0 / 255.0, 0.56),
        hive_pad_idle_fill: Color::srgba(253.0 / 255.0, 224.0 / 255.0, 71.0 / 255.0, 0.34),
        hive_pad_active_stroke: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        hive_pad_idle_stroke: Color::srgb_u8(0xFA, 0xCC, 0x15),
        hive_pad_text_stroke: Color::srgba(69.0 / 255.0, 26.0 / 255.0, 3.0 / 255.0, 0.85),
        hive_pad_active_text: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        hive_pad_idle_text: Color::srgb_u8(0xFF, 0xFB, 0xEB),
        hive_shadow: Color::srgba(30.0 / 255.0, 52.0 / 255.0, 22.0 / 255.0, 0.2),
        hive_frame_outer: Color::srgb_u8(0xF5, 0x9E, 0x0B),
        hive_frame_bevel: Color::srgb_u8(0xFB, 0xBF, 0x24),
        hive_roof: Color::srgb_u8(0xFA, 0xCC, 0x15),
        hive_backplate: Color::srgb_u8(0xA1, 0x62, 0x07),
        hive_empty_cell: Color::srgb_u8(0xCA, 0x8A, 0x04),
        hive_empty_highlight: Color::srgb_u8(0xEA, 0xB3, 0x08),
        hive_filled_border: Color::srgb_u8(0xFF, 0xFB, 0xEB),
        hive_gifted_border: Color::srgb_u8(0xFE, 0xF0, 0x8A),
        hive_white_cell_text: Color::srgb_u8(0x1E, 0x29, 0x3B),
        hive_cell_text: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        dispenser_shadow: Color::srgba(20.0 / 255.0, 48.0 / 255.0, 18.0 / 255.0, 0.18),
        dispenser_ready_fill: Color::srgba(52.0 / 255.0, 211.0 / 255.0, 153.0 / 255.0, 0.32),
        dispenser_idle_fill: Color::srgba(1.0, 251.0 / 255.0, 235.0 / 255.0, 0.28),
        dispenser_ready_stroke: Color::srgb_u8(0x22, 0xC5, 0x5E),
        dispenser_near_stroke: Color::srgb_u8(0xFA, 0xCC, 0x15),
        dispenser_idle_stroke: Color::srgb_u8(0xD9, 0x77, 0x06),
        dispenser_ready_label: Color::srgb_u8(0xDC, 0xFC, 0xE7),
        dispenser_idle_label: Color::srgb_u8(0xFF, 0xFB, 0xEB),
        planter_soil: Color::srgb_u8(0x78, 0x35, 0x0F),
        planter_sprout: Color::srgb_u8(0x4A, 0xDE, 0x80),
        planter_sprout_leaf: Color::srgb_u8(0x22, 0xC5, 0x5E),
        planter_ready_glow: Color::srgba(250.0 / 255.0, 204.0 / 255.0, 21.0 / 255.0, 0.36),
        planter_bar_bg: Color::srgba(28.0 / 255.0, 16.0 / 255.0, 8.0 / 255.0, 0.72),
        planter_bar_fill: Color::srgb_u8(0x4A, 0xDE, 0x80),
        planter_bar_ready: Color::srgb_u8(0xFA, 0xCC, 0x15),
        wind_shrine_shadow: Color::srgba(18.0 / 255.0, 42.0 / 255.0, 64.0 / 255.0, 0.22),
        wind_shrine_marble: Color::srgb_u8(0xF8, 0xFA, 0xFC),
        wind_shrine_marble_shade: Color::srgb_u8(0xCB, 0xD5, 0xE1),
        wind_shrine_gold: Color::srgb_u8(0xFA, 0xCC, 0x15),
        wind_shrine_crystal: Color::srgb_u8(0x38, 0xBD, 0xF8),
        wind_shrine_crystal_light: Color::srgb_u8(0xE0, 0xF2, 0xFE),
        wind_shrine_cyan_glow: Color::srgba(56.0 / 255.0, 189.0 / 255.0, 248.0 / 255.0, 0.28),
        wind_shrine_locked: Color::srgb_u8(0x94, 0xA3, 0xB8),
    },
    flowers: FlowersTheme {
        shadow: Color::srgba(20.0 / 255.0, 48.0 / 255.0, 16.0 / 255.0, 0.18),
        palettes: FlowerPalettes {
            white: FlowerPalette {
                petal: Color::srgb_u8(0xFF, 0xFF, 0xFF),
                highlight: Color::srgb_u8(0xFF, 0xFF, 0xFF),
                shade: Color::srgb_u8(0xDB, 0xEA, 0xFE),
                core: Color::srgb_u8(0xFA, 0xCC, 0x15),
                core_shine: Color::srgb_u8(0xFE, 0xF0, 0x8A),
            },
            blue: FlowerPalette {
                petal: Color::srgb_u8(0x38, 0xBD, 0xF8),
                highlight: Color::srgb_u8(0x93, 0xC5, 0xFD),
                shade: Color::srgb_u8(0x25, 0x63, 0xEB),
                core: Color::srgb_u8(0xFE, 0xF0, 0x8A),
                core_shine: Color::srgb_u8(0xFF, 0xFF, 0xFF),
            },
            red: FlowerPalette {
                petal: Color::srgb_u8(0xFB, 0x71, 0x85),
                highlight: Color::srgb_u8(0xFD, 0xA4, 0xAF),
                shade: Color::srgb_u8(0xE1, 0x1D, 0x48),
                core: Color::srgb_u8(0xFE, 0xF0, 0x8A),
                core_shine: Color::srgb_u8(0xFF, 0xFF, 0xFF),
            },
            golden: FlowerPalette {
                petal: Color::srgb_u8(0xFD, 0xE0, 0x47),
                highlight: Color::srgb_u8(0xFE, 0xF9, 0xC3),
                shade: Color::srgb_u8(0xF5, 0x9E, 0x0B),
                core: Color::srgb_u8(0xEA, 0x58, 0x0C),
                core_shine: Color::srgb_u8(0xFD, 0xBA, 0x74),
            },
        },
        wilted_palette: FlowerPalette {
            petal: Color::srgb_u8(0xCB, 0xD5, 0xE1),
            highlight: Color::srgb_u8(0xE2, 0xE8, 0xF0),
            shade: Color::srgb_u8(0x94, 0xA3, 0xB8),
            core: Color::srgb_u8(0xA8, 0xA2, 0x9E),
            core_shine: Color::srgb_u8(0xD6, 0xD3, 0xD1),
        },
        special_cores: FlowerSpecialCores {
            rich: Color::srgb_u8(0x22, 0xC5, 0x5E),
            buff: Color::srgb_u8(0xC0, 0x84, 0xFC),
            sunflower: Color::srgb_u8(0x78, 0x35, 0x0F),
            pumpkin: Color::srgb_u8(0xF9, 0x73, 0x16),
            pineapple: Color::srgb_u8(0xFA, 0xCC, 0x15),
            cactus: Color::srgb_u8(0xEC, 0x48, 0x99),
            coconut: Color::srgb_u8(0xFE, 0xF3, 0xC7),
            pepper: Color::srgb_u8(0xDC, 0x26, 0x26),
            mushroom_dot_on_white: Color::srgb_u8(0xFA, 0xCC, 0x15),
            mushroom_dot_default: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        },
        sparkles: FlowerSparkles {
            golden: Color::srgb_u8(0xFE, 0xF9, 0xC3),
            rich: Color::srgb_u8(0x6E, 0xE7, 0xB7),
            buff: Color::srgb_u8(0xE9, 0xD5, 0xFF),
        },
    },
    characters: CharactersTheme {
        shadow: Color::srgba(22.0 / 255.0, 48.0 / 255.0, 18.0 / 255.0, 0.22),
        player_shadow: Color::srgba(22.0 / 255.0, 48.0 / 255.0, 18.0 / 255.0, 0.28),
        player_tunic: Color::srgb_u8(0xFF, 0xFB, 0xEB),
        player_tunic_shade: Color::srgb_u8(0xFD, 0xE6, 0x8A),
        player_skin: Color::srgb_u8(0xFD, 0xBA, 0x74),
        player_skin_shade: Color::srgb_u8(0xFB, 0x92, 0x3C),
        player_default_belt: Color::srgb_u8(0x92, 0x40, 0x0E),
        player_hat: Color::srgb_u8(0xF5, 0x9E, 0x0B),
        player_hat_brim: Color::srgb_u8(0xFB, 0xBF, 0x24),
        player_eye: Color::srgb_u8(0x1E, 0x29, 0x3B),
        backpack_window_bg: Color::srgb_u8(0x45, 0x1A, 0x03),
        backpack_gloss: Color::srgba(1.0, 1.0, 1.0, 0.28),
        magnet_tips: Color::srgb_u8(0xF1, 0xF5, 0xF9),
        vacuum_nozzle: Color::srgb_u8(0xF3, 0xE8, 0xFF),
        bear_pedestal_near: Color::srgb_u8(0xFA, 0xCC, 0x15),
        bear_pedestal_idle: Color::srgb_u8(0xD6, 0xD3, 0xD1),
        bear_pedestal_near_glow: Color::srgba(253.0 / 255.0, 224.0 / 255.0, 71.0 / 255.0, 0.42),
        bear_panda_patch: Color::srgb_u8(0x1E, 0x29, 0x3B),
        bear_panda_eye: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        bear_badge_complete: Color::srgb_u8(0x22, 0xC5, 0x5E),
        bear_badge_active: Color::srgb_u8(0xFA, 0xCC, 0x15),
        bear_badge_text: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        bear_name_stroke: Color::srgba(45.0 / 255.0, 26.0 / 255.0, 11.0 / 255.0, 0.9),
        bear_name_near: Color::srgb_u8(0xFE, 0xF0, 0x8A),
        bear_name_idle: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        mob_hit_flash: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        mob_ladybug_spot: Color::srgb_u8(0x1E, 0x29, 0x3B),
        mob_rhino_horn: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        mob_scorpion_stinger: Color::srgb_u8(0xFD, 0xE0, 0x47),
        mob_ant_mandible: Color::srgb_u8(0xF9, 0x73, 0x16),
        mob_cave_crystal: Color::srgb_u8(0x38, 0xBD, 0xF8),
        mob_crab_claw: Color::srgb_u8(0xFB, 0x92, 0x3C),
        mob_eye_dark: Color::srgb_u8(0xF4, 0x3F, 0x5E),
        mob_eye_light: Color::srgb_u8(0xFE, 0xF0, 0x8A),
        mob_hp_bg: Color::srgba(28.0 / 255.0, 16.0 / 255.0, 8.0 / 255.0, 0.72),
        mob_hp_fill: Color::srgb_u8(0xFB, 0x71, 0x85),
        boss_lair_bg: Color::srgba(41.0 / 255.0, 37.0 / 255.0, 36.0 / 255.0, 0.25),
        boss_phase2_ring: Color::srgba(244.0 / 255.0, 63.0 / 255.0, 94.0 / 255.0, 0.72),
        tunnel_arch: Color::srgb_u8(0x57, 0x53, 0x4E),
        tunnel_arch_inner: Color::srgb_u8(0x29, 0x25, 0x24),
        boss_hit_flash: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        king_beetle_gold: Color::srgb_u8(0xFA, 0xCC, 0x15),
        king_beetle_stripe: Color::srgb_u8(0x93, 0xC5, 0xFD),
        tunnel_bear_snout: Color::srgb_u8(0xD6, 0xD3, 0xD1),
        tunnel_bear_eyes: Color::srgb_u8(0xFB, 0x92, 0x3C),
        snail_shell: Color::srgb_u8(0x22, 0xC5, 0x5E),
        snail_shell_spiral: Color::srgb_u8(0xA3, 0xE6, 0x35),
        chick_helmet: Color::srgb_u8(0x16, 0x65, 0x34),
        chick_beak: Color::srgb_u8(0xF9, 0x73, 0x16),
        coconut_shell: Color::srgb_u8(0x78, 0x35, 0x0F),
        coconut_meat: Color::srgb_u8(0xFF, 0xFB, 0xEB),
        mondo_crown: Color::srgb_u8(0xFD, 0xE0, 0x47),
        vicious_spike: Color::srgb_u8(0xF4, 0x3F, 0x5E),
        bee_gifted_aura_stroke: Color::srgba(253.0 / 255.0, 224.0 / 255.0, 71.0 / 255.0, 0.85),
        bee_gifted_aura_fill: Color::srgba(253.0 / 255.0, 224.0 / 255.0, 71.0 / 255.0, 0.2),
        bee_royal_aura: Color::srgba(34.0 / 255.0, 211.0 / 255.0, 238.0 / 255.0, 0.28),
        bee_cool_sunglasses: Color::srgb_u8(0x0F, 0x17, 0x2A),
        bee_cool_lens: Color::srgb_u8(0x38, 0xBD, 0xF8),
        bee_spicy_eyes: Color::srgb_u8(0xFE, 0xF0, 0x8A),
        bee_bomber_helmet: Color::srgb_u8(0xFB, 0x92, 0x3C),
        bee_rascal_helmet: Color::srgb_u8(0xFB, 0x71, 0x85),
        bee_shocked_horn: Color::srgb_u8(0x7D, 0xD3, 0xFC),
        bee_mythic_crown: Color::srgb_u8(0xE8, 0x79, 0xF9),
        bee_royal_crown: Color::srgb_u8(0xFA, 0xCC, 0x15),
        bee_bubble_tint: Color::srgba(125.0 / 255.0, 211.0 / 255.0, 252.0 / 255.0, 0.65),
    },
    effects: EffectsTheme {
        token_shadow: Color::srgba(22.0 / 255.0, 48.0 / 255.0, 18.0 / 255.0, 0.24),
        token_bg: Color::srgb_u8(0xFF, 0xFB, 0xEB),
        token_inner_bg: Color::srgb_u8(0x1E, 0x1B, 0x4B),
        token_label_stroke: Color::srgba(45.0 / 255.0, 26.0 / 255.0, 11.0 / 255.0, 0.9),
        token_label: Color::srgb_u8(0xFF, 0xFF, 0xFF),
        pollen_mark_aura: Color::srgb_u8(0xFD, 0xE0, 0x47),
        honey_mark_aura: Color::srgba(245.0 / 255.0, 158.0 / 255.0, 11.0 / 255.0, 0.85),
        tool_zone_full_stroke: Color::srgba(239.0 / 255.0, 68.0 / 255.0, 68.0 / 255.0, 0.55),
        tool_zone_full_fill: Color::srgba(239.0 / 255.0, 68.0 / 255.0, 68.0 / 255.0, 0.12),
        tool_zone_ok_stroke: Color::srgba(1.0, 1.0, 1.0, 0.55),
        tool_zone_ok_fill: Color::srgba(253.0 / 255.0, 224.0 / 255.0, 71.0 / 255.0, 0.16),
        lightning_stroke: Color::srgb_u8(0xBA, 0xE6, 0xFD),
        electric_flash_rgb: (186, 230, 253),
        butterfly_colors: [
            Color::srgb_u8(0xFD, 0xE0, 0x47),
            Color::srgb_u8(0xF9, 0xA8, 0xD4),
            Color::srgb_u8(0x93, 0xC5, 0xFD),
            Color::srgb_u8(0xFD, 0xBA, 0x74),
        ],
        float_stroke: Color::srgba(36.0 / 255.0, 20.0 / 255.0, 8.0 / 255.0, 0.92),
        crit_font_px: 20.0,
        routine_font_px: 15.0,
        telegraph_fill: Color::srgba(239.0 / 255.0, 68.0 / 255.0, 68.0 / 255.0, 0.22),
        telegraph_ring: Color::srgba(239.0 / 255.0, 68.0 / 255.0, 68.0 / 255.0, 0.85),
        telegraph_wind_fill: Color::srgba(56.0 / 255.0, 189.0 / 255.0, 248.0 / 255.0, 0.22),
        telegraph_wind_ring: Color::srgba(56.0 / 255.0, 189.0 / 255.0, 248.0 / 255.0, 0.85),
        stinger_core: Color::srgb_u8(0xE1, 0x1D, 0x48),
        stinger_tip: Color::srgb_u8(0xFD, 0xA4, 0xAF),
        stinger_glow: Color::srgba(244.0 / 255.0, 63.0 / 255.0, 94.0 / 255.0, 0.3),
        honeystorm_tint: Color::srgba(250.0 / 255.0, 204.0 / 255.0, 21.0 / 255.0, 0.09),
        honeystorm_streak: Color::srgba(253.0 / 255.0, 224.0 / 255.0, 71.0 / 255.0, 0.55),
        honey_drop_core: Color::srgb_u8(0xF5, 0x9E, 0x0B),
        honey_drop_shine: Color::srgb_u8(0xFE, 0xF0, 0x8A),
        radioactive_stroke: Color::srgb_u8(0x22, 0xD3, 0xEE),
        radioactive_glow: Color::srgba(34.0 / 255.0, 211.0 / 255.0, 238.0 / 255.0, 0.32),
        stick_bug_body: Color::srgb_u8(0x65, 0xA3, 0x0D),
        stick_bug_highlight: Color::srgb_u8(0xBE, 0xF2, 0x64),
        stick_bug_eye: Color::srgb_u8(0xFE, 0xF0, 0x8A),
        stick_totem_wood: Color::srgb_u8(0xA1, 0x62, 0x07),
        stick_totem_glow: Color::srgb_u8(0x84, 0xCC, 0x16),
        meteor_shadow: Color::srgba(139.0 / 255.0, 92.0 / 255.0, 246.0 / 255.0, 0.22),
        meteor_core: Color::srgb_u8(0xC0, 0x84, 0xFC),
        meteor_glow: Color::srgb_u8(0xF5, 0xD0, 0xFE),
        meteor_ring: Color::srgba(192.0 / 255.0, 132.0 / 255.0, 252.0 / 255.0, 0.85),
        gumdrop_palette: [
            Color::srgb_u8(0xF4, 0x72, 0xB6),
            Color::srgb_u8(0x4A, 0xDE, 0x80),
            Color::srgb_u8(0x38, 0xBD, 0xF8),
            Color::srgb_u8(0xFA, 0xCC, 0x15),
            Color::srgb_u8(0xC0, 0x84, 0xFC),
        ],
    },
};

/// Парсит CSS hex (`#RGB`, `#RRGGBB`, `#RRGGBBAA`) или `rgb(...)`/`rgba(...)` в Bevy `Color`.
pub fn parse_theme_color(raw: &str) -> Option<Color> {
    let s = raw.trim();
    if let Some(hex) = s.strip_prefix('#') {
        return match hex.len() {
            3 => {
                let r = u8::from_str_radix(&hex[0..1], 16).ok()? * 17;
                let g = u8::from_str_radix(&hex[1..2], 16).ok()? * 17;
                let b = u8::from_str_radix(&hex[2..3], 16).ok()? * 17;
                Some(Color::srgb_u8(r, g, b))
            }
            6 => {
                let r = u8::from_str_radix(&hex[0..2], 16).ok()?;
                let g = u8::from_str_radix(&hex[2..4], 16).ok()?;
                let b = u8::from_str_radix(&hex[4..6], 16).ok()?;
                Some(Color::srgb_u8(r, g, b))
            }
            8 => {
                let r = u8::from_str_radix(&hex[0..2], 16).ok()?;
                let g = u8::from_str_radix(&hex[2..4], 16).ok()?;
                let b = u8::from_str_radix(&hex[4..6], 16).ok()?;
                let a = u8::from_str_radix(&hex[6..8], 16).ok()?;
                Some(Color::srgba_u8(r, g, b, a))
            }
            _ => None,
        };
    }

    if let Some(inner) = s
        .strip_prefix("rgba(")
        .and_then(|v| v.strip_suffix(')'))
    {
        let mut parts = inner.split(',').map(str::trim);
        let r = parts.next()?.parse::<f32>().ok()?.clamp(0.0, 255.0) / 255.0;
        let g = parts.next()?.parse::<f32>().ok()?.clamp(0.0, 255.0) / 255.0;
        let b = parts.next()?.parse::<f32>().ok()?.clamp(0.0, 255.0) / 255.0;
        let a = parts.next()?.parse::<f32>().ok()?.clamp(0.0, 1.0);
        return Some(Color::srgba(r, g, b, a));
    }

    if let Some(inner) = s
        .strip_prefix("rgb(")
        .and_then(|v| v.strip_suffix(')'))
    {
        let mut parts = inner.split(',').map(str::trim);
        let r = parts.next()?.parse::<f32>().ok()?.clamp(0.0, 255.0) / 255.0;
        let g = parts.next()?.parse::<f32>().ok()?.clamp(0.0, 255.0) / 255.0;
        let b = parts.next()?.parse::<f32>().ok()?.clamp(0.0, 255.0) / 255.0;
        return Some(Color::srgb(r, g, b));
    }

    None
}

pub fn parse_theme_color_or(raw: &str, fallback: Color) -> Color {
    parse_theme_color(raw).unwrap_or(fallback)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn responsive_zoom_matches_ts() {
        assert_eq!(get_responsive_camera_zoom(1280.0), CAMERA_ZOOM);
        assert_eq!(get_responsive_camera_zoom(768.0), CAMERA_ZOOM);
        assert_eq!(get_responsive_camera_zoom(767.0), MOBILE_CAMERA_ZOOM);
    }

    #[test]
    fn parses_hex_and_rgba_colors() {
        assert_eq!(parse_theme_color("#FACC15"), Some(THEME.ui.gold));
        assert_eq!(
            parse_theme_color("#fff"),
            Some(Color::srgb_u8(255, 255, 255))
        );
        let parsed = parse_theme_color("rgba(239, 68, 68, 0.55)").expect("rgba");
        assert_eq!(parsed, THEME.effects.tool_zone_full_stroke);
    }
}
