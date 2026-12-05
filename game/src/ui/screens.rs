//! Полноэкранные и всплывающие системные экраны: Title Screen, Pause Modal и Entity Inspect Popover.

use bevy::prelude::*;
use roymed_core::catalog::GameCatalog;
use roymed_core::logic::{get_collection_progress, get_mastery_rank_summary};
use roymed_core::types::{EntityInspectKind, GameSaveState};

use crate::audio::SoundEngineState;
use crate::render::EntityInfoHotspot;
use crate::theme::parse_theme_color_or;

use super::common::{
    ascii_text, format_ascii_num, spawn_action_button, spawn_badge, spawn_label, BtnVariant,
    UiPalette,
};
use super::{UiAction, UiState};

pub fn spawn_title_screen(
    root: &mut ChildSpawnerCommands,
    has_saved_progress: bool,
    catalog: &GameCatalog,
    save: &GameSaveState,
) {
    root.spawn((
        Node {
            position_type: PositionType::Absolute,
            left: Val::Px(0.0),
            top: Val::Px(0.0),
            width: Val::Percent(100.0),
            height: Val::Percent(100.0),
            justify_content: JustifyContent::Center,
            align_items: AlignItems::Center,
            padding: UiRect::all(Val::Px(20.0)),
            ..default()
        },
        BackgroundColor(UiPalette::BACKDROP),
    ))
    .with_children(|backdrop| {
        backdrop
            .spawn((
                Node {
                    width: Val::Px(620.0),
                    max_width: Val::Percent(96.0),
                    flex_direction: FlexDirection::Column,
                    padding: UiRect::all(Val::Px(24.0)),
                    row_gap: Val::Px(14.0),
                    border: UiRect::new(Val::Px(3.0), Val::Px(3.0), Val::Px(3.0), Val::Px(6.0)),
                    border_radius: BorderRadius::all(Val::Px(16.0)),
                    ..default()
                },
                BackgroundColor(UiPalette::PANEL_BG),
                BorderColor::all(UiPalette::BORDER_GOLD),
            ))
            .with_children(|card| {
                spawn_badge(
                    card,
                    "2.5D SWARM & HONEY SIMULATOR (BEVY 3D)",
                    UiPalette::CARD_GOLD,
                    UiPalette::BORDER_GOLD,
                    UiPalette::ACCENT_GOLD,
                    11.5,
                );
                spawn_label(card, "ROY I MED", 34.0, UiPalette::ACCENT_GOLD);
                spawn_label(
                    card,
                    "Gather pollen across 17 fields, command 27 unique bees, craft gear & planters, and challenge world bosses.",
                    14.0,
                    UiPalette::TEXT_MUTED,
                );

                // 3-step loop card
                card.spawn((
                    Node {
                        width: Val::Percent(100.0),
                        padding: UiRect::all(Val::Px(12.0)),
                        flex_direction: FlexDirection::Column,
                        row_gap: Val::Px(6.0),
                        border: UiRect::all(Val::Px(2.0)),
                        border_radius: BorderRadius::all(Val::Px(10.0)),
                        ..default()
                    },
                    BackgroundColor(UiPalette::CARD_BG),
                    BorderColor::all(UiPalette::BORDER_WOOD),
                ))
                .with_children(|steps| {
                    spawn_label(steps, "1. Sweep fields with WASD + LMB/Space and collect bee tokens", 13.0, UiPalette::TEXT);
                    spawn_label(steps, "2. Convert pollen at your Hive [C] into Honey & hatch rare Bees", 13.0, UiPalette::TEXT);
                    spawn_label(steps, "3. Unlock mountain gates, Wind Shrine, Robo & Ant Challenges", 13.0, UiPalette::TEXT);
                });

                if has_saved_progress {
                    let progress = get_collection_progress(catalog, Some(save));
                    card.spawn((
                        Node {
                            width: Val::Percent(100.0),
                            padding: UiRect::all(Val::Px(10.0)),
                            column_gap: Val::Px(14.0),
                            flex_wrap: FlexWrap::Wrap,
                            border: UiRect::all(Val::Px(1.5)),
                            border_radius: BorderRadius::all(Val::Px(8.0)),
                            ..default()
                        },
                        BackgroundColor(UiPalette::CARD_SUCCESS),
                        BorderColor::all(UiPalette::BORDER_GREEN),
                    ))
                    .with_children(|saved| {
                        spawn_label(
                            saved,
                            format!(
                                "Saved Hive: {} bees | Honey: {} | Fields: {}/{} | Collection: {:.0}%",
                                save.bees.len(),
                                format_ascii_num(save.honey),
                                progress.unlocked_fields_count,
                                progress.total_fields_count,
                                progress.overall_percent,
                            ),
                            13.0,
                            UiPalette::ACCENT_GREEN,
                        );
                    });
                }

                card.spawn(Node {
                    width: Val::Percent(100.0),
                    justify_content: JustifyContent::SpaceBetween,
                    align_items: AlignItems::Center,
                    column_gap: Val::Px(10.0),
                    ..default()
                })
                .with_children(|actions| {
                    spawn_action_button(
                        actions,
                        UiAction::StartGame,
                        if has_saved_progress {
                            "Continue Beekeeping"
                        } else {
                            "Start Beekeeping"
                        },
                        BtnVariant::Buy,
                        16.0,
                        22.0,
                        12.0,
                    );
                    spawn_label(
                        actions,
                        "Controls: WASD | Space/LMB | E | C | R | H/B/I/G/K",
                        12.0,
                        UiPalette::TEXT_MUTED,
                    );
                });
            });
    });
}

pub fn spawn_pause_modal(
    root: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
    ui: &UiState,
    sound_state: &SoundEngineState,
) {
    let mastery = get_mastery_rank_summary(catalog, Some(save)).ok();
    let progress = get_collection_progress(catalog, Some(save));

    root.spawn((
        Node {
            position_type: PositionType::Absolute,
            left: Val::Px(0.0),
            top: Val::Px(0.0),
            width: Val::Percent(100.0),
            height: Val::Percent(100.0),
            justify_content: JustifyContent::Center,
            align_items: AlignItems::Center,
            padding: UiRect::all(Val::Px(20.0)),
            ..default()
        },
        BackgroundColor(UiPalette::BACKDROP),
    ))
    .with_children(|backdrop| {
        backdrop
            .spawn((
                Node {
                    width: Val::Px(640.0),
                    max_width: Val::Percent(96.0),
                    flex_direction: FlexDirection::Column,
                    padding: UiRect::all(Val::Px(20.0)),
                    row_gap: Val::Px(12.0),
                    border: UiRect::new(Val::Px(3.0), Val::Px(3.0), Val::Px(3.0), Val::Px(6.0)),
                    border_radius: BorderRadius::all(Val::Px(14.0)),
                    ..default()
                },
                BackgroundColor(UiPalette::PANEL_BG),
                BorderColor::all(UiPalette::BORDER_GOLD),
            ))
            .with_children(|modal| {
                modal
                    .spawn(Node {
                        width: Val::Percent(100.0),
                        justify_content: JustifyContent::SpaceBetween,
                        align_items: AlignItems::Center,
                        ..default()
                    })
                    .with_children(|hdr| {
                        spawn_label(hdr, "PAUSE & SETTINGS", 22.0, UiPalette::ACCENT_GOLD);
                        if let Some(ref m) = mastery {
                            let col = parse_theme_color_or(&m.rank.color, UiPalette::ACCENT_GOLD);
                            spawn_badge(
                                hdr,
                                format!("Rank {}: {}", m.rank.rank, ascii_text(&m.rank.title)),
                                UiPalette::CARD_GOLD,
                                col,
                                col,
                                12.0,
                            );
                        }
                    });

                // Статистика забега и коллекции
                modal
                    .spawn((
                        Node {
                            width: Val::Percent(100.0),
                            padding: UiRect::all(Val::Px(12.0)),
                            flex_direction: FlexDirection::Column,
                            row_gap: Val::Px(6.0),
                            border: UiRect::all(Val::Px(2.0)),
                            border_radius: BorderRadius::all(Val::Px(10.0)),
                            ..default()
                        },
                        BackgroundColor(UiPalette::CARD_BG),
                        BorderColor::all(UiPalette::BORDER_WOOD),
                    ))
                    .with_children(|stats| {
                        spawn_label(
                            stats,
                            format!(
                                "Total Honey: {} | Total Pollen: {} | Bees: {}/{}",
                                format_ascii_num(save.stats.total_honey),
                                format_ascii_num(save.stats.total_pollen),
                                save.bees.len(),
                                save.hive_slots
                            ),
                            13.0,
                            UiPalette::TEXT,
                        );
                        spawn_label(
                            stats,
                            format!(
                                "Swings: {} | Abilities: {} | Bosses: {} | Collection: {:.0}%",
                                save.stats.tool_swings,
                                save.stats.abilities_triggered,
                                save.stats.bosses_defeated.unwrap_or(0),
                                progress.overall_percent
                            ),
                            12.5,
                            UiPalette::TEXT_MUTED,
                        );
                    });

                // Настройки
                modal
                    .spawn(Node {
                        flex_wrap: FlexWrap::Wrap,
                        column_gap: Val::Px(8.0),
                        row_gap: Val::Px(8.0),
                        ..default()
                    })
                    .with_children(|toggles| {
                        let shake_on = save.screen_shake.unwrap_or(true);
                        let ctm_on = save.click_to_move.unwrap_or(false);
                        spawn_action_button(
                            toggles,
                            UiAction::ToggleMute,
                            if sound_state.is_muted() {
                                "Audio: MUTED"
                            } else {
                                "Audio: ON"
                            },
                            if sound_state.is_muted() {
                                BtnVariant::Danger
                            } else {
                                BtnVariant::Primary
                            },
                            12.5,
                            11.0,
                            7.0,
                        );
                        spawn_action_button(
                            toggles,
                            UiAction::ToggleScreenShake,
                            if shake_on {
                                "Screen Shake: ON"
                            } else {
                                "Screen Shake: OFF"
                            },
                            if shake_on {
                                BtnVariant::Primary
                            } else {
                                BtnVariant::Ghost
                            },
                            12.5,
                            11.0,
                            7.0,
                        );
                        spawn_action_button(
                            toggles,
                            UiAction::ToggleClickToMove,
                            if ctm_on {
                                "Click-to-Move: ON"
                            } else {
                                "Click-to-Move: OFF"
                            },
                            if ctm_on {
                                BtnVariant::Primary
                            } else {
                                BtnVariant::Ghost
                            },
                            12.5,
                            11.0,
                            7.0,
                        );
                        spawn_action_button(
                            toggles,
                            UiAction::ManualSave,
                            "Save Now",
                            BtnVariant::Info,
                            12.5,
                            12.0,
                            7.0,
                        );
                    });

                if let Some(ref notice) = ui.save_notice {
                    spawn_label(modal, notice, 12.0, UiPalette::ACCENT_GREEN);
                }

                // Управление
                modal
                    .spawn((
                        Node {
                            width: Val::Percent(100.0),
                            padding: UiRect::all(Val::Px(10.0)),
                            flex_direction: FlexDirection::Column,
                            row_gap: Val::Px(4.0),
                            border: UiRect::all(Val::Px(1.5)),
                            border_radius: BorderRadius::all(Val::Px(8.0)),
                            ..default()
                        },
                        BackgroundColor(UiPalette::PANEL_SUBTLE),
                        BorderColor::all(UiPalette::BORDER_WOOD),
                    ))
                    .with_children(|help| {
                        spawn_label(
                            help,
                            "Keys: WASD/Arrows Move | Space/LMB Swing | E Interact | R Sprinkler | C Convert",
                            11.5,
                            UiPalette::TEXT_MUTED,
                        );
                        spawn_label(
                            help,
                            "Menus: [H] Hive | [B] Shop | [I] Bag | [G] Map | [K] Ranks | [1-0] Hotbar | [Esc] Pause",
                            11.5,
                            UiPalette::TEXT_MUTED,
                        );
                    });

                // Сброс прогресса с подтверждением + Главные кнопки
                modal
                    .spawn(Node {
                        width: Val::Percent(100.0),
                        justify_content: JustifyContent::SpaceBetween,
                        align_items: AlignItems::Center,
                        flex_wrap: FlexWrap::Wrap,
                        row_gap: Val::Px(8.0),
                        ..default()
                    })
                    .with_children(|footer| {
                        footer
                            .spawn(Node {
                                column_gap: Val::Px(8.0),
                                ..default()
                            })
                            .with_children(|left| {
                                spawn_action_button(
                                    left,
                                    UiAction::ResumeGame,
                                    "Resume",
                                    BtnVariant::Buy,
                                    14.0,
                                    16.0,
                                    8.0,
                                );
                                spawn_action_button(
                                    left,
                                    UiAction::GoToTitle,
                                    "Title Screen",
                                    BtnVariant::Ghost,
                                    13.0,
                                    12.0,
                                    8.0,
                                );
                            });

                        if ui.confirm_reset {
                            footer
                                .spawn(Node {
                                    column_gap: Val::Px(6.0),
                                    ..default()
                                })
                                .with_children(|conf| {
                                    spawn_action_button(
                                        conf,
                                        UiAction::ConfirmResetProgress,
                                        "CONFIRM WIPE",
                                        BtnVariant::Danger,
                                        12.0,
                                        10.0,
                                        7.0,
                                    );
                                    spawn_action_button(
                                        conf,
                                        UiAction::AskResetConfirm(false),
                                        "Cancel",
                                        BtnVariant::Ghost,
                                        12.0,
                                        10.0,
                                        7.0,
                                    );
                                });
                        } else {
                            spawn_action_button(
                                footer,
                                UiAction::AskResetConfirm(true),
                                "Reset Progress",
                                BtnVariant::Danger,
                                12.0,
                                10.0,
                                7.0,
                            );
                        }
                    });
            });
    });
}

pub fn spawn_entity_inspect_popover(
    root: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    hotspot: &EntityInfoHotspot,
    kind: EntityInspectKind,
) {
    root.spawn((
        Node {
            position_type: PositionType::Absolute,
            right: Val::Px(18.0),
            top: Val::Px(96.0),
            width: Val::Px(330.0),
            padding: UiRect::all(Val::Px(14.0)),
            flex_direction: FlexDirection::Column,
            row_gap: Val::Px(8.0),
            border: UiRect::new(Val::Px(2.0), Val::Px(2.0), Val::Px(2.0), Val::Px(4.0)),
            border_radius: BorderRadius::all(Val::Px(12.0)),
            ..default()
        },
        BackgroundColor(UiPalette::PANEL_BG),
        BorderColor::all(UiPalette::BORDER_GOLD),
    ))
    .with_children(|card| {
        card.spawn(Node {
            width: Val::Percent(100.0),
            justify_content: JustifyContent::SpaceBetween,
            align_items: AlignItems::Center,
            ..default()
        })
        .with_children(|hdr| {
            let tag = if hotspot.is_boss { "BOSS" } else { "MOB" };
            spawn_label(
                hdr,
                format!("[{tag}] Lv.{}", hotspot.level),
                13.0,
                if hotspot.is_boss {
                    UiPalette::ACCENT_RED
                } else {
                    UiPalette::ACCENT_GOLD
                },
            );
            spawn_action_button(
                hdr,
                UiAction::CloseInspectEntity,
                "X",
                BtnVariant::Danger,
                11.0,
                7.0,
                3.0,
            );
        });

        match kind {
            EntityInspectKind::Mob(mob_kind) => {
                if let Some(def) = catalog.entities.mobs.get(&mob_kind) {
                    spawn_label(card, ascii_text(&def.name), 16.0, UiPalette::TEXT);
                    spawn_label(
                        card,
                        format!(
                            "Base HP: {} | Damage: {} | Respawn: {:.0}s",
                            format_ascii_num(def.max_hp),
                            format_ascii_num(def.damage),
                            def.respawn_sec
                        ),
                        12.0,
                        UiPalette::TEXT_MUTED,
                    );
                    spawn_label(
                        card,
                        format!(
                            "Rewards: {} Honey | {} Treats | {:.0}% Ticket",
                            format_ascii_num(def.reward_honey),
                            format_ascii_num(def.reward_treats),
                            def.ticket_chance * 100.0
                        ),
                        12.0,
                        UiPalette::ACCENT_GREEN,
                    );
                }
            }
            EntityInspectKind::Boss(boss_kind) => {
                if let Some(def) = catalog.boss_by_id.get(&boss_kind) {
                    spawn_label(
                        card,
                        format!("{} - {}", ascii_text(&def.name), ascii_text(&def.title)),
                        15.0,
                        UiPalette::TEXT,
                    );
                    spawn_label(
                        card,
                        format!(
                            "Base HP: {} | Damage: {} | Respawn: {:.0}s",
                            format_ascii_num(def.base_hp),
                            format_ascii_num(def.damage),
                            def.respawn_sec
                        ),
                        12.0,
                        UiPalette::TEXT_MUTED,
                    );
                    spawn_label(
                        card,
                        format!(
                            "Rewards: {} Honey | {} Treats | {} Tickets",
                            format_ascii_num(def.reward_honey),
                            format_ascii_num(def.reward_treats),
                            format_ascii_num(def.reward_tickets),
                        ),
                        12.0,
                        UiPalette::ACCENT_GOLD,
                    );
                }
            }
        }
    });
}
