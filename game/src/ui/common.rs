//! Общие примитивы Chunky Game UI, палитра, транслитерация для встроенного шрифта Bevy
//! и локальное сохранение прогресса для `roymed_game`.

use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};

use bevy::picking::hover::Hovered;
use bevy::prelude::*;
use bevy::ui_widgets::Button as UiButton;
use roymed_core::catalog::GameCatalog;
use roymed_core::logic::{
    apply_offline_progress, compute_offline_summary, create_initial_save_state,
    deserialize_save_state, format_num, serialize_save_state, SAVE_STORAGE_KEY,
};
use roymed_core::types::{
    AmuletKind, FieldId, GameSaveState, HotbarAssignableId, ItemId, OfflineSummary,
};

use crate::theme::THEME;

/// Палитра Chunky Game UI (1:1 с `--ui-*` из `src/index.css`).
pub struct UiPalette;

impl UiPalette {
    pub const PANEL_BG: Color = Color::srgb_u8(0x2B, 0x1A, 0x10);
    pub const PANEL_HEADER: Color = Color::srgb_u8(0x23, 0x15, 0x0C);
    pub const PANEL_SUBTLE: Color = Color::srgb_u8(0x33, 0x20, 0x12);
    pub const CARD_BG: Color = Color::srgb_u8(0x3B, 0x26, 0x16);
    pub const CARD_SUBTLE: Color = Color::srgb_u8(0x4A, 0x31, 0x1D);
    pub const CARD_GOLD: Color = Color::srgb_u8(0x46, 0x31, 0x12);
    pub const CARD_SUCCESS: Color = Color::srgb_u8(0x1D, 0x3B, 0x26);
    pub const CARD_DANGER: Color = Color::srgb_u8(0x44, 0x1C, 0x1E);
    pub const CARD_INFO: Color = Color::srgb_u8(0x1C, 0x33, 0x46);
    pub const CARD_MYTHIC: Color = Color::srgb_u8(0x35, 0x1E, 0x46);

    pub const BORDER_GOLD: Color = Color::srgb_u8(0xF5, 0xB7, 0x31);
    pub const BORDER_WOOD: Color = Color::srgb_u8(0x6E, 0x4B, 0x2E);
    pub const BORDER_GREEN: Color = Color::srgb_u8(0x3D, 0xDC, 0x6B);
    pub const BORDER_RED: Color = Color::srgb_u8(0xFF, 0x5A, 0x5F);
    pub const BORDER_BLUE: Color = Color::srgb_u8(0x4D, 0xB8, 0xFF);

    pub const TEXT: Color = Color::srgb_u8(0xFF, 0xF4, 0xD6);
    pub const TEXT_MUTED: Color = Color::srgb_u8(0xCD, 0xB6, 0x8A);
    pub const ACCENT_GOLD: Color = Color::srgb_u8(0xFF, 0xC8, 0x3D);
    pub const ACCENT_GREEN: Color = Color::srgb_u8(0x3D, 0xDC, 0x6B);
    pub const ACCENT_RED: Color = Color::srgb_u8(0xFF, 0x5A, 0x5F);
    pub const ACCENT_BLUE: Color = Color::srgb_u8(0x4D, 0xB8, 0xFF);
    pub const ACCENT_MYTHIC: Color = Color::srgb_u8(0xD5, 0x8C, 0xFF);

    pub const BTN_BUY_BG: Color = Color::srgb_u8(0xFF, 0xC8, 0x3D);
    pub const BTN_BUY_BORDER: Color = Color::srgb_u8(0x9E, 0x5E, 0x00);
    pub const BTN_BUY_TEXT: Color = Color::srgb_u8(0x1E, 0x11, 0x08);

    pub const BTN_PRIMARY_BG: Color = Color::srgb_u8(0x2E, 0xA4, 0x4F);
    pub const BTN_PRIMARY_BORDER: Color = Color::srgb_u8(0x16, 0x65, 0x34);

    pub const BTN_INFO_BG: Color = Color::srgb_u8(0x25, 0x63, 0xEB);
    pub const BTN_INFO_BORDER: Color = Color::srgb_u8(0x1E, 0x40, 0xAF);

    pub const BTN_DANGER_BG: Color = Color::srgb_u8(0xDC, 0x26, 0x26);
    pub const BTN_DANGER_BORDER: Color = Color::srgb_u8(0x99, 0x1B, 0x1B);

    pub const BTN_GHOST_BG: Color = Color::srgb_u8(0x4A, 0x31, 0x1D);
    pub const BTN_GHOST_BORDER: Color = Color::srgb_u8(0x6E, 0x4B, 0x2E);

    pub const BTN_DISABLED_BG: Color = Color::srgb_u8(0x38, 0x28, 0x1D);
    pub const BTN_DISABLED_BORDER: Color = Color::srgb_u8(0x26, 0x1A, 0x12);
    pub const BTN_DISABLED_TEXT: Color = Color::srgb_u8(0x8D, 0x7A, 0x5E);

    pub const BACKDROP: Color = Color::srgba(0.07, 0.04, 0.02, 0.78);
    pub const HUD_GLASS: Color = Color::srgba(0.16, 0.10, 0.06, 0.90);
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BtnVariant {
    Primary,
    Buy,
    Info,
    Danger,
    Ghost,
    Disabled,
}

impl BtnVariant {
    pub fn colors(self) -> (Color, Color, Color) {
        match self {
            BtnVariant::Primary => (
                UiPalette::BTN_PRIMARY_BG,
                UiPalette::BTN_PRIMARY_BORDER,
                UiPalette::TEXT,
            ),
            BtnVariant::Buy => (
                UiPalette::BTN_BUY_BG,
                UiPalette::BTN_BUY_BORDER,
                UiPalette::BTN_BUY_TEXT,
            ),
            BtnVariant::Info => (
                UiPalette::BTN_INFO_BG,
                UiPalette::BTN_INFO_BORDER,
                UiPalette::TEXT,
            ),
            BtnVariant::Danger => (
                UiPalette::BTN_DANGER_BG,
                UiPalette::BTN_DANGER_BORDER,
                UiPalette::TEXT,
            ),
            BtnVariant::Ghost => (
                UiPalette::BTN_GHOST_BG,
                UiPalette::BTN_GHOST_BORDER,
                UiPalette::TEXT,
            ),
            BtnVariant::Disabled => (
                UiPalette::BTN_DISABLED_BG,
                UiPalette::BTN_DISABLED_BORDER,
                UiPalette::BTN_DISABLED_TEXT,
            ),
        }
    }
}

/// Текущая epoch-метка в миллисекундах.
pub fn now_epoch_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(1_700_000_000_000, |d| d.as_millis() as u64)
}

/// Форматирует число в ASCII для встроенного шрифта Bevy.
pub fn format_ascii_num(n: f64) -> String {
    if n.is_nan() {
        return "NaN".to_string();
    }
    if n.is_infinite() {
        return if n.is_sign_negative() { "-Inf" } else { "Inf" }.to_string();
    }
    format_num(n).replace('\u{00a0}', " ")
}

/// Короткий формат кулдауна (с/м/ч).
pub fn format_cooldown_ascii(sec: f64) -> String {
    let s = sec.max(0.0).ceil() as u64;
    if s < 60 {
        format!("{s}s")
    } else if s < 3600 {
        format!("{}m {}s", s / 60, s % 60)
    } else {
        format!("{}h {}m", s / 3600, (s % 3600) / 60)
    }
}

/// Транслитерирует кириллические строки каталогов в читаемый ASCII для встроенного шрифта Bevy.
pub fn ascii_text(raw: &str) -> String {
    if raw.is_ascii() {
        return raw.to_string();
    }
    let mut out = String::with_capacity(raw.len());
    for ch in raw.chars() {
        let rep = match ch {
            'А' => "A",
            'а' => "a",
            'Б' => "B",
            'б' => "b",
            'В' => "V",
            'в' => "v",
            'Г' => "G",
            'г' => "g",
            'Д' => "D",
            'д' => "d",
            'Е' | 'Ё' => "E",
            'е' | 'ё' => "e",
            'Ж' => "Zh",
            'ж' => "zh",
            'З' => "Z",
            'з' => "z",
            'И' | 'Й' => "I",
            'и' | 'й' => "i",
            'К' => "K",
            'к' => "k",
            'Л' => "L",
            'л' => "l",
            'М' => "M",
            'м' => "m",
            'Н' => "N",
            'н' => "n",
            'О' => "O",
            'о' => "o",
            'П' => "P",
            'п' => "p",
            'Р' => "R",
            'р' => "r",
            'С' => "S",
            'с' => "s",
            'Т' => "T",
            'т' => "t",
            'У' => "U",
            'у' => "u",
            'Ф' => "F",
            'ф' => "f",
            'Х' => "H",
            'х' => "h",
            'Ц' => "Ts",
            'ц' => "ts",
            'Ч' => "Ch",
            'ч' => "ch",
            'Ш' => "Sh",
            'ш' => "sh",
            'Щ' => "Sch",
            'щ' => "sch",
            'Ы' => "Y",
            'ы' => "y",
            'Э' => "E",
            'э' => "e",
            'Ю' => "Yu",
            'ю' => "yu",
            'Я' => "Ya",
            'я' => "ya",
            'Ъ' | 'ъ' | 'Ь' | 'ь' => "",
            '·' => " | ",
            '×' => "x",
            '—' | '–' => "-",
            '«' | '»' => "\"",
            '★' => "*",
            '%' | '+' | '-' | '.' | ',' | ':' | ';' | '!' | '?' | '(' | ')' | '/' => {
                out.push(ch);
                continue;
            }
            '\u{00a0}' => " ",
            c if c.is_ascii() => {
                out.push(c);
                continue;
            }
            _ => " ",
        };
        out.push_str(rep);
    }
    out
}

pub fn field_id_ascii(id: FieldId) -> &'static str {
    match id {
        FieldId::Dandelion => "Dandelion",
        FieldId::Sunflower => "Sunflower",
        FieldId::Mushroom => "Mushroom",
        FieldId::BlueFlower => "Blue Flower",
        FieldId::Clover => "Clover",
        FieldId::Spider => "Spider",
        FieldId::Strawberry => "Strawberry",
        FieldId::Bamboo => "Bamboo",
        FieldId::Pineapple => "Pineapple",
        FieldId::Stump => "Stump",
        FieldId::Pumpkin => "Pumpkin",
        FieldId::PineTree => "Pine Tree",
        FieldId::Cactus => "Cactus",
        FieldId::Rose => "Rose",
        FieldId::Coconut => "Coconut",
        FieldId::MountainTop => "Mountain Top",
        FieldId::Pepper => "Pepper",
    }
}

pub fn hotbar_short_ascii(id: HotbarAssignableId) -> &'static str {
    match id {
        HotbarAssignableId::Sprinkler => "Sprk",
        HotbarAssignableId::Treat => "Treat",
        HotbarAssignableId::Strawberry => "Straw",
        HotbarAssignableId::Blueberry => "Blue",
        HotbarAssignableId::Pineapple => "Pine",
        HotbarAssignableId::SunflowerSeed => "Seed",
        HotbarAssignableId::Stinger => "Sting",
        HotbarAssignableId::MicroConverter => "Micro",
        HotbarAssignableId::Gumdrops => "Gums",
        HotbarAssignableId::FieldDice => "Dice",
        HotbarAssignableId::SmoothDice => "SDice",
        HotbarAssignableId::LoadedDice => "LDice",
        HotbarAssignableId::MagicBean => "Bean",
        HotbarAssignableId::CloudVial => "Cloud",
        HotbarAssignableId::TropicalDrink => "Trop",
        HotbarAssignableId::Oil => "Oil",
        HotbarAssignableId::Enzymes => "Enzy",
        HotbarAssignableId::RedExtract => "RedEx",
        HotbarAssignableId::BlueExtract => "BluEx",
        HotbarAssignableId::Glue => "Glue",
        HotbarAssignableId::Glitter => "Glit",
        HotbarAssignableId::SuperSmoothie => "Smth",
        HotbarAssignableId::RedDrive => "RDrv",
        HotbarAssignableId::BlueDrive => "BDrv",
        HotbarAssignableId::WhiteDrive => "WDrv",
        HotbarAssignableId::GlitchedDrive => "GDrv",
    }
}

pub fn item_name_ascii(catalog: &GameCatalog, item_id: ItemId) -> String {
    catalog
        .equipment
        .unified_item_defs
        .get(&item_id)
        .map(|d| ascii_text(&d.name))
        .unwrap_or_else(|| format!("{item_id:?}"))
}

pub fn amulet_kind_ascii(kind: AmuletKind) -> &'static str {
    match kind {
        AmuletKind::Star => "Star Amulet",
        AmuletKind::Moon => "Moon Amulet",
        AmuletKind::KingBeetle => "King Beetle Amulet",
        AmuletKind::StickBug => "Stick Bug Amulet",
        AmuletKind::Cog => "Cog Amulet",
        AmuletKind::Ant => "Ant Amulet",
        AmuletKind::Shell => "Shell Amulet",
    }
}

/// Путь локального файла сохранения.
pub fn local_save_file_path() -> PathBuf {
    PathBuf::from(format!("{SAVE_STORAGE_KEY}.json"))
}

/// Загружает сохранение с диска (если есть), применяет оффлайн-прогресс.
pub fn load_save_from_disk(
    catalog: &GameCatalog,
    now_ms: u64,
) -> (GameSaveState, bool, Option<OfflineSummary>) {
    let path = local_save_file_path();
    let Ok(raw) = std::fs::read_to_string(path) else {
        return (create_initial_save_state(catalog, now_ms), false, None);
    };
    let parsed = deserialize_save_state(catalog, Some(&raw));
    let progressed = apply_offline_progress(catalog, &parsed, now_ms);
    let summary = compute_offline_summary(catalog, &parsed, &progressed, now_ms);
    let has_saved = progressed.stats.total_pollen > 0.0 || progressed.honey > 0.0;
    (progressed, has_saved, summary)
}

/// Сохраняет текущее состояние в локальный JSON-файл.
pub fn save_state_to_disk(
    catalog: &GameCatalog,
    state: &GameSaveState,
    now_ms: u64,
) -> Result<String, String> {
    let json =
        serialize_save_state(catalog, state, now_ms).map_err(|e| format!("Serialize error: {e}"))?;
    let path = local_save_file_path();
    std::fs::write(&path, &json).map_err(|e| format!("Write error: {e}"))?;
    Ok(path.display().to_string())
}

#[derive(Component, Clone, Copy)]
pub struct ButtonBaseBg(pub Color);

/// Вычисляет цвет текста для UI-подсказок на базе THEME.
pub fn text_style(size: f32, color: Color) -> (TextFont, TextColor) {
    (
        TextFont {
            font_size: FontSize::Px(size),
            ..default()
        },
        TextColor(color),
    )
}

/// Вспомогательный конструктор текстового узла.
pub fn spawn_label(parent: &mut ChildSpawnerCommands, text: impl Into<String>, size: f32, color: Color) {
    parent.spawn((
        Text::new(text.into()),
        TextFont {
            font_size: FontSize::Px(size),
            ..default()
        },
        TextColor(color),
    ));
}

/// Строит кнопку Chunky Game UI с привязанным `UiAction`.
pub fn spawn_action_button<A: Component>(
    parent: &mut ChildSpawnerCommands,
    action: A,
    label: impl Into<String>,
    variant: BtnVariant,
    font_size: f32,
    pad_x: f32,
    pad_y: f32,
) {
    let (bg, border, fg) = variant.colors();
    parent
        .spawn((
            UiButton,
            Hovered::default(),
            ButtonBaseBg(bg),
            action,
            Node {
                padding: UiRect::axes(Val::Px(pad_x), Val::Px(pad_y)),
                border: UiRect::new(Val::Px(2.0), Val::Px(2.0), Val::Px(2.0), Val::Px(4.0)),
                border_radius: BorderRadius::all(Val::Px(8.0)),
                align_items: AlignItems::Center,
                justify_content: JustifyContent::Center,
                ..default()
            },
            BackgroundColor(bg),
            BorderColor::all(border),
        ))
        .with_children(|btn| {
            btn.spawn((
                Text::new(label.into()),
                TextFont {
                    font_size: FontSize::Px(font_size),
                    ..default()
                },
                TextColor(fg),
            ));
        });
}

/// Строит бейдж.
pub fn spawn_badge(
    parent: &mut ChildSpawnerCommands,
    label: impl Into<String>,
    bg: Color,
    border: Color,
    fg: Color,
    font_size: f32,
) {
    parent
        .spawn((
            Node {
                padding: UiRect::axes(Val::Px(7.0), Val::Px(3.0)),
                border: UiRect::all(Val::Px(1.5)),
                border_radius: BorderRadius::all(Val::Px(6.0)),
                align_items: AlignItems::Center,
                justify_content: JustifyContent::Center,
                ..default()
            },
            BackgroundColor(bg),
            BorderColor::all(border),
        ))
        .with_children(|b| {
            spawn_label(b, label, font_size, fg);
        });
}

/// Строит горизонтальную полосу прогресса.
pub fn spawn_progress_bar(
    parent: &mut ChildSpawnerCommands,
    ratio: f32,
    height_px: f32,
    fill_color: Color,
    bg_color: Color,
) {
    let pct = (ratio.clamp(0.0, 1.0)) * 100.0;
    parent
        .spawn((
            Node {
                width: Val::Percent(100.0),
                height: Val::Px(height_px),
                border: UiRect::all(Val::Px(1.5)),
                border_radius: BorderRadius::all(Val::Px(height_px * 0.5)),
                overflow: Overflow::clip(),
                ..default()
            },
            BackgroundColor(bg_color),
            BorderColor::all(UiPalette::BORDER_WOOD),
        ))
        .with_children(|track| {
            track.spawn((
                Node {
                    width: Val::Percent(pct),
                    height: Val::Percent(100.0),
                    border_radius: BorderRadius::all(Val::Px(height_px * 0.5)),
                    ..default()
                },
                BackgroundColor(fill_color),
            ));
        });
}

pub fn safe_theme_bg() -> Color {
    THEME.ui.cream_text
}
