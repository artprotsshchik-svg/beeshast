//! Постоянный игровой HUD (верхняя панель ресурсов, баффы, боссы/ивенты, контекстные кнопки и хотбар 1–0).

use bevy::prelude::*;
use roymed_core::catalog::GameCatalog;
use roymed_core::logic::get_tab_badge_counts;
use roymed_core::types::{GameSaveState, HudSnapshot};

use crate::audio::SoundEngineState;
use crate::theme::parse_theme_color_or;

use super::common::{
    ascii_text, format_ascii_num, format_cooldown_ascii, hotbar_short_ascii, spawn_action_button,
    spawn_badge, spawn_label, spawn_progress_bar, BtnVariant, UiPalette,
};
use super::{UiAction, UiState, WorkshopTab};

pub fn spawn_hud_overlay(
    root: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
    snap: Option<&HudSnapshot>,
    ui: &UiState,
    sound_state: &SoundEngineState,
) {
    let badges = get_tab_badge_counts(catalog, save);
    let honey = snap.map(|s| s.honey).unwrap_or(save.honey);
    let pollen = snap.map(|s| s.pollen).unwrap_or(save.pollen);
    let capacity = snap.map(|s| s.capacity).unwrap_or(200.0).max(1.0);
    let tickets = snap.map(|s| s.tickets).unwrap_or(save.tickets);
    let bee_count = snap.map(|s| s.bee_count).unwrap_or(save.bees.len() as u32);
    let hive_slots = snap.map(|s| s.hive_slots).unwrap_or(save.hive_slots);
    let cogs = snap.and_then(|s| s.cogs).unwrap_or_else(|| save.cogs.unwrap_or(0));

    // Верхняя область (3 колонки: ресурсы+меню / босс+ивенты+баннер / зум+звук+пауза)
    root.spawn(Node {
        position_type: PositionType::Absolute,
        left: Val::Px(12.0),
        right: Val::Px(12.0),
        top: Val::Px(12.0),
        justify_content: JustifyContent::SpaceBetween,
        align_items: AlignItems::FlexStart,
        column_gap: Val::Px(12.0),
        ..default()
    })
    .with_children(|top_bar| {
        // Левая панель: ресурсы, рюкзак, HP, кнопки 5 вкладок, баффы
        top_bar
            .spawn(Node {
                flex_direction: FlexDirection::Column,
                row_gap: Val::Px(8.0),
                max_width: Val::Px(470.0),
                ..default()
            })
            .with_children(|left_col| {
                // Карточка ресурсов и рюкзака
                left_col
                    .spawn((
                        Node {
                            flex_direction: FlexDirection::Column,
                            padding: UiRect::all(Val::Px(10.0)),
                            row_gap: Val::Px(6.0),
                            border: UiRect::new(
                                Val::Px(2.0),
                                Val::Px(2.0),
                                Val::Px(2.0),
                                Val::Px(4.0),
                            ),
                            border_radius: BorderRadius::all(Val::Px(10.0)),
                            ..default()
                        },
                        BackgroundColor(UiPalette::HUD_GLASS),
                        BorderColor::all(UiPalette::BORDER_GOLD),
                    ))
                    .with_children(|card| {
                        // Строка: Мёд | Билеты | Пчёлы | Шестерёнки
                        card.spawn(Node {
                            flex_wrap: FlexWrap::Wrap,
                            column_gap: Val::Px(10.0),
                            row_gap: Val::Px(4.0),
                            align_items: AlignItems::Center,
                            ..default()
                        })
                        .with_children(|res_row| {
                            spawn_label(
                                res_row,
                                format!("Honey: {}", format_ascii_num(honey)),
                                15.0,
                                UiPalette::ACCENT_GOLD,
                            );
                            spawn_label(
                                res_row,
                                format!("Tickets: {}", format_ascii_num(tickets)),
                                14.0,
                                UiPalette::ACCENT_BLUE,
                            );
                            spawn_label(
                                res_row,
                                format!("Bees: {bee_count}/{hive_slots}"),
                                14.0,
                                UiPalette::ACCENT_GREEN,
                            );
                            if cogs > 0 {
                                spawn_label(
                                    res_row,
                                    format!("Cogs: {cogs}"),
                                    13.5,
                                    UiPalette::TEXT_MUTED,
                                );
                            }
                        });

                        // Прогресс рюкзака
                        let ratio = (pollen / capacity).clamp(0.0, 1.0) as f32;
                        let is_full = snap.is_some_and(|s| s.is_backpack_full);
                        let is_converting = snap.is_some_and(|s| s.converting);
                        let bar_color = if is_full {
                            UiPalette::ACCENT_RED
                        } else if is_converting {
                            UiPalette::ACCENT_GOLD
                        } else {
                            UiPalette::ACCENT_GREEN
                        };

                        card.spawn(Node {
                            width: Val::Percent(100.0),
                            justify_content: JustifyContent::SpaceBetween,
                            align_items: AlignItems::Center,
                            column_gap: Val::Px(8.0),
                            ..default()
                        })
                        .with_children(|p_hdr| {
                            let status = if is_converting {
                                let rate = snap.map(|s| s.convert_rate).unwrap_or(0.0);
                                format!(" [CONVERT +{} /s]", format_ascii_num(rate))
                            } else if is_full {
                                " [FULL]".to_string()
                            } else {
                                String::new()
                            };
                            spawn_label(
                                p_hdr,
                                format!(
                                    "Pollen: {} / {}{}",
                                    format_ascii_num(pollen),
                                    format_ascii_num(capacity),
                                    status
                                ),
                                13.0,
                                if is_full {
                                    UiPalette::ACCENT_RED
                                } else {
                                    UiPalette::TEXT
                                },
                            );
                            if let Some(s) = snap {
                                spawn_label(
                                    p_hdr,
                                    format!(
                                        "HP: {:.0}/{:.0}",
                                        s.player_hp.max(0.0),
                                        s.player_max_hp.max(1.0)
                                    ),
                                    12.5,
                                    if s.player_hp < s.player_max_hp * 0.35 {
                                        UiPalette::ACCENT_RED
                                    } else {
                                        UiPalette::ACCENT_GREEN
                                    },
                                );
                            }
                        });

                        spawn_progress_bar(card, ratio, 10.0, bar_color, UiPalette::PANEL_HEADER);

                        // Локация и цвет/множитель поля
                        if let Some(s) = snap {
                            card.spawn(Node {
                                flex_wrap: FlexWrap::Wrap,
                                column_gap: Val::Px(8.0),
                                row_gap: Val::Px(2.0),
                                align_items: AlignItems::Center,
                                ..default()
                            })
                            .with_children(|loc_row| {
                                spawn_label(
                                    loc_row,
                                    format!(
                                        "{} ({:.0}m, {:.0}m)",
                                        ascii_text(&s.location_name),
                                        s.world_meters.x,
                                        s.world_meters.y
                                    ),
                                    12.0,
                                    UiPalette::TEXT_MUTED,
                                );
                                if !s.field_mult_label.is_empty() {
                                    spawn_badge(
                                        loc_row,
                                        format!(
                                            "{} {}",
                                            ascii_text(&s.field_color_label),
                                            ascii_text(&s.field_mult_label)
                                        ),
                                        UiPalette::CARD_SUBTLE,
                                        UiPalette::BORDER_WOOD,
                                        UiPalette::ACCENT_GOLD,
                                        11.0,
                                    );
                                }
                                if let Some(ref wind) = s.current_field_wind {
                                    spawn_badge(
                                        loc_row,
                                        format!(
                                            "Wind x{} (+{:.0}%) {}",
                                            wind.stacks,
                                            wind.pollen_bonus_pct,
                                            format_cooldown_ascii(wind.remaining_sec)
                                        ),
                                        UiPalette::CARD_INFO,
                                        UiPalette::BORDER_BLUE,
                                        UiPalette::ACCENT_BLUE,
                                        10.5,
                                    );
                                }
                            });
                        }
                    });

                // Кнопки 5 вкладок меню (Swarm, Shop, Bag, Map, Ranks)
                left_col
                    .spawn(Node {
                        flex_wrap: FlexWrap::Wrap,
                        column_gap: Val::Px(6.0),
                        row_gap: Val::Px(6.0),
                        ..default()
                    })
                    .with_children(|nav| {
                        let items: &[(WorkshopTab, &str, u32)] = &[
                            (WorkshopTab::Swarm, "Hive [H]", badges.swarm),
                            (WorkshopTab::Shop, "Shop [B]", badges.shop),
                            (WorkshopTab::Inventory, "Bag [I]", badges.inventory),
                            (
                                WorkshopTab::Map,
                                "Map [G]",
                                badges.map + badges.new_locations,
                            ),
                            (WorkshopTab::Ranks, "Ranks [K]", badges.ranks),
                        ];
                        for &(tab, label, count) in items {
                            let text = if count > 0 {
                                format!("{label} ({count})")
                            } else {
                                label.to_string()
                            };
                            let variant = if ui.active_tab == Some(tab) {
                                BtnVariant::Buy
                            } else if count > 0 {
                                BtnVariant::Primary
                            } else {
                                BtnVariant::Ghost
                            };
                            spawn_action_button(
                                nav,
                                UiAction::ToggleTab(tab),
                                text,
                                variant,
                                12.0,
                                9.0,
                                6.0,
                            );
                        }
                    });

                // Активные баффы (если есть)
                if let Some(s) = snap {
                    if !s.buffs.is_empty() {
                        left_col
                            .spawn(Node {
                                flex_wrap: FlexWrap::Wrap,
                                column_gap: Val::Px(5.0),
                                row_gap: Val::Px(5.0),
                                ..default()
                            })
                            .with_children(|buffs_row| {
                                for buff in s.buffs.iter().take(12) {
                                    let col = parse_theme_color_or(&buff.color, UiPalette::ACCENT_GOLD);
                                    let stack_part = if buff.stacks > 1 {
                                        format!(" x{}", buff.stacks)
                                    } else {
                                        String::new()
                                    };
                                    spawn_badge(
                                        buffs_row,
                                        format!(
                                            "{}{} ({:.0}s)",
                                            ascii_text(&buff.label),
                                            stack_part,
                                            buff.sec.ceil()
                                        ),
                                        UiPalette::HUD_GLASS,
                                        col,
                                        col,
                                        11.0,
                                    );
                                }
                            });
                    }
                }
            });

        // Центральная колонка: Баннер + Босс + Мировые ивенты / челленджи
        top_bar
            .spawn(Node {
                flex_direction: FlexDirection::Column,
                align_items: AlignItems::Center,
                row_gap: Val::Px(8.0),
                min_width: Val::Px(280.0),
                max_width: Val::Px(420.0),
                ..default()
            })
            .with_children(|center| {
                if let Some(ref toast) = ui.banner_toast {
                    center
                        .spawn((
                            Node {
                                padding: UiRect::axes(Val::Px(14.0), Val::Px(8.0)),
                                flex_direction: FlexDirection::Column,
                                align_items: AlignItems::Center,
                                border: UiRect::all(Val::Px(2.0)),
                                border_radius: BorderRadius::all(Val::Px(10.0)),
                                ..default()
                            },
                            BackgroundColor(UiPalette::PANEL_HEADER),
                            BorderColor::all(toast.color),
                        ))
                        .with_children(|b| {
                            spawn_label(b, &toast.text, 14.0, toast.color);
                            if let Some(ref sub) = toast.subtext {
                                spawn_label(b, sub, 11.5, UiPalette::TEXT_MUTED);
                            }
                        });
                }

                if let Some(s) = snap {
                    if let Some(ref boss) = s.boss_bar {
                        let col = parse_theme_color_or(&boss.color, UiPalette::ACCENT_RED);
                        center
                            .spawn((
                                Node {
                                    width: Val::Percent(100.0),
                                    padding: UiRect::all(Val::Px(8.0)),
                                    flex_direction: FlexDirection::Column,
                                    row_gap: Val::Px(4.0),
                                    border: UiRect::all(Val::Px(2.0)),
                                    border_radius: BorderRadius::all(Val::Px(8.0)),
                                    ..default()
                                },
                                BackgroundColor(UiPalette::CARD_DANGER),
                                BorderColor::all(col),
                            ))
                            .with_children(|b| {
                                let rogue = if boss.is_rogue == Some(true) {
                                    " [ROGUE]"
                                } else {
                                    ""
                                };
                                spawn_label(
                                    b,
                                    format!(
                                        "{} Lv.{}{} (Ph.{}) - {}/{}",
                                        ascii_text(&boss.name),
                                        boss.level,
                                        rogue,
                                        boss.phase,
                                        format_ascii_num(boss.hp.max(0.0)),
                                        format_ascii_num(boss.max_hp.max(1.0)),
                                    ),
                                    12.5,
                                    UiPalette::TEXT,
                                );
                                spawn_progress_bar(
                                    b,
                                    (boss.hp / boss.max_hp.max(1.0)) as f32,
                                    8.0,
                                    col,
                                    UiPalette::PANEL_HEADER,
                                );
                            });
                    }

                    if let Some(ref sprout) = s.active_sprout {
                        let col = parse_theme_color_or(&sprout.color, UiPalette::ACCENT_GREEN);
                        center
                            .spawn((
                                Node {
                                    width: Val::Percent(100.0),
                                    padding: UiRect::all(Val::Px(7.0)),
                                    flex_direction: FlexDirection::Column,
                                    row_gap: Val::Px(3.0),
                                    border: UiRect::all(Val::Px(2.0)),
                                    border_radius: BorderRadius::all(Val::Px(8.0)),
                                    ..default()
                                },
                                BackgroundColor(UiPalette::CARD_SUCCESS),
                                BorderColor::all(col),
                            ))
                            .with_children(|b| {
                                spawn_label(
                                    b,
                                    format!(
                                        "{} @ {} | {}/{} ({})",
                                        ascii_text(&sprout.tier_name),
                                        ascii_text(&sprout.field_name),
                                        format_ascii_num(sprout.pollen_remaining),
                                        format_ascii_num(sprout.pollen_max),
                                        format_cooldown_ascii(sprout.remaining_sec),
                                    ),
                                    12.0,
                                    col,
                                );
                            });
                    }

                    if let Some(ref sb) = s.stick_bug_challenge {
                        if sb.active {
                            spawn_badge(
                                center,
                                format!(
                                    "Stick Bug @ {} | HP {}/{} | Dmg {} | Totems {} | {}",
                                    ascii_text(&sb.field_name),
                                    format_ascii_num(sb.hp),
                                    format_ascii_num(sb.max_hp),
                                    format_ascii_num(sb.total_damage),
                                    sb.totems_alive,
                                    format_cooldown_ascii(sb.remaining_sec)
                                ),
                                UiPalette::CARD_SUCCESS,
                                UiPalette::BORDER_GREEN,
                                UiPalette::ACCENT_GREEN,
                                11.5,
                            );
                        }
                    }

                    if let Some(ref robo) = s.robo_challenge {
                        if robo.active {
                            spawn_badge(
                                center,
                                format!(
                                    "Robo R{} @ {} | Pol {}/{} | Mobs {}/{} | Cogs {} | {}",
                                    robo.round,
                                    ascii_text(&robo.target_field_name),
                                    format_ascii_num(robo.pollen_collected),
                                    format_ascii_num(robo.target_pollen),
                                    robo.mobs_defeated,
                                    robo.target_mobs,
                                    robo.cogs_in_run,
                                    format_cooldown_ascii(robo.remaining_sec),
                                ),
                                UiPalette::CARD_INFO,
                                UiPalette::BORDER_BLUE,
                                UiPalette::ACCENT_BLUE,
                                11.5,
                            );
                        }
                    }

                    if let Some(ref ant) = s.ant_challenge {
                        if ant.active {
                            spawn_badge(
                                center,
                                format!(
                                    "Ant Wave {} | Score {} | Mobs {} | {}",
                                    ant.wave,
                                    format_ascii_num(ant.score),
                                    ant.mobs_alive,
                                    format_cooldown_ascii(ant.remaining_sec),
                                ),
                                UiPalette::CARD_DANGER,
                                UiPalette::BORDER_RED,
                                UiPalette::ACCENT_RED,
                                11.5,
                            );
                        }
                    }

                    if let Some(ref hint) = s.rogue_hint {
                        spawn_badge(
                            center,
                            ascii_text(&hint.label),
                            UiPalette::CARD_GOLD,
                            UiPalette::BORDER_GOLD,
                            UiPalette::ACCENT_GOLD,
                            11.5,
                        );
                    }
                }
            });

        // Правый верхний угол: Zoom -/+, Mute, Pause
        top_bar
            .spawn(Node {
                column_gap: Val::Px(6.0),
                align_items: AlignItems::Center,
                ..default()
            })
            .with_children(|right| {
                let zoom = snap.map(|s| s.zoom_scale).unwrap_or(1.0);
                spawn_action_button(
                    right,
                    UiAction::ZoomAdjust(-0.15),
                    "Z-",
                    BtnVariant::Ghost,
                    12.0,
                    8.0,
                    6.0,
                );
                spawn_badge(
                    right,
                    format!("{:.0}%", zoom * 100.0),
                    UiPalette::HUD_GLASS,
                    UiPalette::BORDER_WOOD,
                    UiPalette::TEXT_MUTED,
                    11.5,
                );
                spawn_action_button(
                    right,
                    UiAction::ZoomAdjust(0.15),
                    "Z+",
                    BtnVariant::Ghost,
                    12.0,
                    8.0,
                    6.0,
                );
                spawn_action_button(
                    right,
                    UiAction::ToggleMute,
                    if sound_state.is_muted() {
                        "Sound: OFF"
                    } else {
                        "Sound: ON"
                    },
                    if sound_state.is_muted() {
                        BtnVariant::Danger
                    } else {
                        BtnVariant::Ghost
                    },
                    12.0,
                    9.0,
                    6.0,
                );
                spawn_action_button(
                    right,
                    UiAction::OpenPause,
                    if ui.active_tab.is_none() {
                        "Pause [Esc]"
                    } else {
                        "Pause"
                    },
                    BtnVariant::Info,
                    12.0,
                    10.0,
                    6.0,
                );
            });
    });

    // Нижняя панель: контекстные действия + 10-слотовый хотбар (1..0)

    root.spawn(Node {
        position_type: PositionType::Absolute,
        left: Val::Px(12.0),
        right: Val::Px(12.0),
        bottom: Val::Px(12.0),
        flex_direction: FlexDirection::Column,
        align_items: AlignItems::Center,
        row_gap: Val::Px(8.0),
        ..default()
    })
    .with_children(|bottom| {
        // Контекстные кнопки рядом со станциями / плантаторами / ульем
        if let Some(s) = snap {
            let show_convert = s.in_hive_zone && s.pollen > 0.5 && !s.converting;
            let show_blender = s.near_blender == Some(true);
            let show_shrine = s.near_wind_shrine.is_some();
            let show_planter = s.near_ready_planter.is_some();

            if show_convert || show_blender || show_shrine || show_planter {
                bottom
                    .spawn(Node {
                        column_gap: Val::Px(8.0),
                        row_gap: Val::Px(6.0),
                        flex_wrap: FlexWrap::Wrap,
                        justify_content: JustifyContent::Center,
                        ..default()
                    })
                    .with_children(|ctx_row| {
                        if show_convert {
                            spawn_action_button(
                                ctx_row,
                                UiAction::ConvertPollen,
                                "[C] Convert Pollen to Honey",
                                BtnVariant::Buy,
                                13.0,
                                12.0,
                                7.0,
                            );
                        }
                        if show_blender {
                            spawn_action_button(
                                ctx_row,
                                UiAction::OpenBlenderModal,
                                "[E] Open Blender",
                                BtnVariant::Info,
                                13.0,
                                12.0,
                                7.0,
                            );
                        }
                        if let Some(ws) = s.near_wind_shrine {
                            let label = if !ws.unlocked {
                                format!(
                                    "Wind Shrine (Need {} bees)",
                                    catalog.wind_shrine.wind_shrine_required_bees
                                )
                            } else if ws.ready {
                                "[E] Open Wind Shrine (Ready!)".to_string()
                            } else {
                                format!(
                                    "[E] Wind Shrine ({})",
                                    format_cooldown_ascii(ws.remaining_sec)
                                )
                            };
                            spawn_action_button(
                                ctx_row,
                                UiAction::OpenWindShrineModal,
                                label,
                                if ws.unlocked {
                                    BtnVariant::Primary
                                } else {
                                    BtnVariant::Ghost
                                },
                                13.0,
                                12.0,
                                7.0,
                            );
                        }
                        if let Some(ref np) = s.near_ready_planter {
                            spawn_action_button(
                                ctx_row,
                                UiAction::HarvestPlanter(np.slot),
                                format!(
                                    "[E] Harvest {} ({})",
                                    ascii_text(&np.name),
                                    ascii_text(&np.nectar_name)
                                ),
                                BtnVariant::Primary,
                                13.0,
                                12.0,
                                7.0,
                            );
                        }
                    });
            }
        }

        // 10-слотовый хотбар
        if let Some(s) = snap {
            bottom
                .spawn((
                    Node {
                        padding: UiRect::all(Val::Px(7.0)),
                        column_gap: Val::Px(6.0),
                        row_gap: Val::Px(6.0),
                        flex_wrap: FlexWrap::Wrap,
                        justify_content: JustifyContent::Center,
                        border: UiRect::new(Val::Px(2.0), Val::Px(2.0), Val::Px(2.0), Val::Px(4.0)),
                        border_radius: BorderRadius::all(Val::Px(10.0)),
                        ..default()
                    },
                    BackgroundColor(UiPalette::HUD_GLASS),
                    BorderColor::all(UiPalette::BORDER_WOOD),
                ))
                .with_children(|bar| {
                    for (idx, &slot_item) in s.hotbar_slots.iter().enumerate().take(10) {
                        let key_num = if idx == 9 { 0 } else { idx + 1 };
                        let count = s.hotbar_counts.get(&slot_item).copied().unwrap_or(0);
                        let is_sprinkler =
                            slot_item == roymed_core::types::HotbarAssignableId::Sprinkler;
                        let label = if is_sprinkler {
                            format!(
                                "[{key_num}] Sprk {}/{}",
                                s.placed_sprinklers_count, s.max_sprinklers
                            )
                        } else {
                            format!("[{key_num}] {} x{count}", hotbar_short_ascii(slot_item))
                        };
                        let enabled = if is_sprinkler {
                            s.sprinkler_id.is_some()
                        } else {
                            count > 0
                        };
                        spawn_action_button(
                            bar,
                            UiAction::UseHotbarSlot(idx + 1),
                            label,
                            if enabled {
                                BtnVariant::Ghost
                            } else {
                                BtnVariant::Disabled
                            },
                            11.5,
                            8.0,
                            5.0,
                        );
                    }
                });
        }
    });
}
