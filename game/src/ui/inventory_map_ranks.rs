//! Вкладки «Сумка и Хотбар», «Карта и Ивенты» и «Ранги и Значки».

use bevy::prelude::*;
use roymed_core::catalog::GameCatalog;
use roymed_core::logic::{
    can_play_memory_match, can_start_ant_challenge, can_teleport_to_field,
    get_active_field_winds_list, get_ant_pass_free_cooldown_remaining_sec, get_badge_bonuses,
    get_badge_views, get_collection_progress, get_hotbar_slots, get_item_count,
    get_mastery_rank_summary, get_meta_milestone_views, get_mountain_zone_summary,
    get_scheduled_events_status, hotbar_assignable_to_item_id, ActiveWorldEventFlags,
    USABLE_BOOST_ITEMS,
};
use roymed_core::types::{GameSaveState, HudSnapshot, ItemId};

use crate::theme::parse_theme_color_or;

use super::common::{
    ascii_text, format_ascii_num, format_cooldown_ascii, hotbar_short_ascii, item_name_ascii,
    now_epoch_ms, spawn_action_button, spawn_badge, spawn_label, spawn_progress_bar, BtnVariant,
    UiPalette,
};
use super::{UiAction, UiState};

fn section_box(
    parent: &mut ChildSpawnerCommands,
    title: &str,
    build: impl FnOnce(&mut ChildSpawnerCommands),
) {
    parent
        .spawn((
            Node {
                width: Val::Percent(100.0),
                padding: UiRect::all(Val::Px(10.0)),
                flex_direction: FlexDirection::Column,
                row_gap: Val::Px(8.0),
                border: UiRect::all(Val::Px(2.0)),
                border_radius: BorderRadius::all(Val::Px(10.0)),
                ..default()
            },
            BackgroundColor(UiPalette::CARD_BG),
            BorderColor::all(UiPalette::BORDER_WOOD),
        ))
        .with_children(|card| {
            spawn_label(card, title, 14.0, UiPalette::ACCENT_GOLD);
            build(card);
        });
}

// ---------------------------------------------------------------------------
// 1. Вкладка «Сумка и Хотбар»
// ---------------------------------------------------------------------------

pub fn spawn_inventory_tab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
    ui: &UiState,
) {
    // Настройка слотов хотбара
    let slots = get_hotbar_slots(catalog, save);
    section_box(parent, "Hotbar Customizer (Keys 1 - 0)", |sec| {
        spawn_label(
            sec,
            if let Some(pick) = ui.hotbar_assign_item {
                format!(
                    "Picked [{}]: click any slot [1-0] below to assign it!",
                    hotbar_short_ascii(pick)
                )
            } else {
                "Pick an assignable item below, then click a slot [1-0] (or click slot to swap left).".to_string()
            },
            11.5,
            UiPalette::TEXT_MUTED,
        );
        sec.spawn(Node {
            flex_wrap: FlexWrap::Wrap,
            column_gap: Val::Px(6.0),
            row_gap: Val::Px(6.0),
            ..default()
        })
        .with_children(|row| {
            for (idx, &slot_id) in slots.iter().enumerate().take(10) {
                let key = if idx == 9 { 0 } else { idx + 1 };
                let cnt = hotbar_assignable_to_item_id(slot_id)
                    .map(|iid| get_item_count(catalog, save, iid))
                    .unwrap_or(0);
                spawn_action_button(
                    row,
                    UiAction::AssignOrSwapHotbarSlot(idx),
                    format!("[{key}] {} ({cnt})", hotbar_short_ascii(slot_id)),
                    if ui.hotbar_assign_item.is_some() {
                        BtnVariant::Info
                    } else {
                        BtnVariant::Ghost
                    },
                    11.5,
                    8.0,
                    5.0,
                );
            }
        });

        sec.spawn(Node {
            flex_wrap: FlexWrap::Wrap,
            column_gap: Val::Px(5.0),
            row_gap: Val::Px(5.0),
            ..default()
        })
        .with_children(|choices| {
            for &cand in &catalog.equipment.hotbar_assignable_items {
                let active = ui.hotbar_assign_item == Some(cand);
                spawn_action_button(
                    choices,
                    UiAction::PickHotbarAssignItem(if active { None } else { Some(cand) }),
                    hotbar_short_ascii(cand),
                    if active {
                        BtnVariant::Buy
                    } else {
                        BtnVariant::Ghost
                    },
                    10.5,
                    6.0,
                    4.0,
                );
            }
        });
    });

    // Используемые бусты
    section_box(parent, "Usable Boost Items", |sec| {
        for &item_id in &USABLE_BOOST_ITEMS {
            let count = get_item_count(catalog, save, item_id);
            let def = catalog.equipment.unified_item_defs.get(&item_id);
            let name = def
                .map(|d| ascii_text(&d.name))
                .unwrap_or_else(|| item_name_ascii(catalog, item_id));
            let desc = def.map(|d| ascii_text(&d.description)).unwrap_or_default();
            sec.spawn((
                Node {
                    width: Val::Percent(100.0),
                    padding: UiRect::all(Val::Px(7.0)),
                    justify_content: JustifyContent::SpaceBetween,
                    align_items: AlignItems::Center,
                    flex_wrap: FlexWrap::Wrap,
                    row_gap: Val::Px(4.0),
                    border: UiRect::all(Val::Px(1.5)),
                    border_radius: BorderRadius::all(Val::Px(8.0)),
                    ..default()
                },
                BackgroundColor(UiPalette::PANEL_SUBTLE),
                BorderColor::all(UiPalette::BORDER_WOOD),
            ))
            .with_children(|row| {
                row.spawn(Node {
                    flex_direction: FlexDirection::Column,
                    max_width: Val::Px(470.0),
                    ..default()
                })
                .with_children(|info| {
                    spawn_label(
                        info,
                        format!("{name} x{count}"),
                        12.0,
                        if count > 0 {
                            UiPalette::ACCENT_GOLD
                        } else {
                            UiPalette::TEXT_MUTED
                        },
                    );
                    spawn_label(info, desc, 10.5, UiPalette::TEXT_MUTED);
                });
                spawn_action_button(
                    row,
                    UiAction::UseBoostItem(item_id),
                    "Use",
                    if count > 0 {
                        BtnVariant::Primary
                    } else {
                        BtnVariant::Disabled
                    },
                    11.5,
                    10.0,
                    5.0,
                );
            });
        }
    });

    // Полный инвентарь
    section_box(parent, "Full Inventory", |sec| {
        sec.spawn(Node {
            flex_wrap: FlexWrap::Wrap,
            column_gap: Val::Px(6.0),
            row_gap: Val::Px(6.0),
            ..default()
        })
        .with_children(|bag| {
            for (&item_id, def) in &catalog.equipment.unified_item_defs {
                let count = get_item_count(catalog, save, item_id);
                if count > 0 {
                    let col = parse_theme_color_or(&def.color, UiPalette::ACCENT_GOLD);
                    spawn_badge(
                        bag,
                        format!("{}: {count}", ascii_text(&def.short_name)),
                        UiPalette::PANEL_SUBTLE,
                        col,
                        UiPalette::TEXT,
                        11.5,
                    );
                }
            }
        });
    });
}

// ---------------------------------------------------------------------------
// 2. Вкладка «Карта, Поля и События»
// ---------------------------------------------------------------------------

pub fn spawn_map_tab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
    snap: Option<&HudSnapshot>,
) {
    let now_ms = now_epoch_ms();
    let cur_field = snap.and_then(|s| s.field_id);

    // Быстрый телепорт к улью + Статистика пыльцы по цветам
    section_box(parent, "Quick Navigation & Pollen Stats", |sec| {
        sec.spawn(Node {
            width: Val::Percent(100.0),
            justify_content: JustifyContent::SpaceBetween,
            align_items: AlignItems::Center,
            flex_wrap: FlexWrap::Wrap,
            row_gap: Val::Px(6.0),
            ..default()
        })
        .with_children(|row| {
            spawn_action_button(
                row,
                UiAction::TeleportToHive,
                "Teleport to Hive Plaza",
                BtnVariant::Buy,
                12.5,
                12.0,
                6.0,
            );
            spawn_label(
                row,
                format!(
                    "White: {} | Blue: {} | Red: {}",
                    format_ascii_num(save.stats.pollen_by_color.white),
                    format_ascii_num(save.stats.pollen_by_color.blue),
                    format_ascii_num(save.stats.pollen_by_color.red),
                ),
                12.0,
                UiPalette::TEXT_MUTED,
            );
        });
    });

    // Ярусы горной карты и все 17 полей
    let zones = get_mountain_zone_summary(catalog, save);
    section_box(
        parent,
        &format!(
            "Mountain Fields ({}/{} discovered)",
            save.discovered_fields.len(),
            catalog.world.fields.len()
        ),
        |sec| {
            for zone in zones {
                let zcol = parse_theme_color_or(&zone.tier.accent_color, UiPalette::ACCENT_GOLD);
                spawn_label(
                    sec,
                    format!(
                        "{} ({} Bees Gate) - {}",
                        ascii_text(&zone.tier.label),
                        zone.tier.tier_bees,
                        if zone.unlocked { "OPEN" } else { "LOCKED" }
                    ),
                    12.5,
                    zcol,
                );
                sec.spawn(Node {
                    flex_wrap: FlexWrap::Wrap,
                    column_gap: Val::Px(6.0),
                    row_gap: Val::Px(6.0),
                    ..default()
                })
                .with_children(|row| {
                    for entry in zone.fields {
                        let f = entry.field;
                        let can_tp = can_teleport_to_field(catalog, save, f.id).ok;
                        let is_here = cur_field == Some(f.id);
                        let label = format!(
                            "{} ({}, x{:.1})",
                            ascii_text(&f.short_name),
                            ascii_text(&f.color_label),
                            f.pollen_mult
                        );
                        spawn_action_button(
                            row,
                            UiAction::TeleportToField(f.id),
                            if entry.unlocked {
                                label
                            } else {
                                format!("[{} Bees] {label}", f.required_bees)
                            },
                            if is_here {
                                BtnVariant::Primary
                            } else if can_tp {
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
        },
    );

    // Мировые события
    let active_flags = ActiveWorldEventFlags {
        sprout_active: snap.and_then(|s| s.active_sprout.as_ref()).is_some(),
        sprout_remaining_sec: snap
            .and_then(|s| s.active_sprout.as_ref())
            .map(|sp| sp.remaining_sec)
            .unwrap_or(0.0),
        honeystorm_remaining_sec: snap.and_then(|s| s.honeystorm_remaining_sec).unwrap_or(0.0),
        meteor_shower_remaining_sec: snap.and_then(|s| s.meteor_shower_remaining_sec).unwrap_or(0.0),
        gumdrop_rain_remaining_sec: snap.and_then(|s| s.gumdrop_rain_remaining_sec).unwrap_or(0.0),
        stick_bug_remaining_sec: snap
            .and_then(|s| s.stick_bug_challenge.as_ref())
            .map(|sb| sb.remaining_sec)
            .unwrap_or(0.0),
        mondo_chick_active: false,
    };
    let events = get_scheduled_events_status(catalog, save, &active_flags, now_ms);
    let magic_beans = get_item_count(catalog, save, ItemId::MagicBean);

    section_box(parent, "World Events & Summons", |sec| {
        for ev in events {
            let status_txt = if ev.active {
                format!("ACTIVE ({})", format_cooldown_ascii(ev.active_remaining_sec))
            } else if !ev.unlocked {
                format!("LOCKED ({})", ascii_text(&ev.unlock_hint))
            } else if ev.ready {
                "READY".to_string()
            } else {
                format!("CD {}", format_cooldown_ascii(ev.remaining_cooldown_sec))
            };
            sec.spawn((
                Node {
                    width: Val::Percent(100.0),
                    padding: UiRect::all(Val::Px(7.0)),
                    justify_content: JustifyContent::SpaceBetween,
                    align_items: AlignItems::Center,
                    flex_wrap: FlexWrap::Wrap,
                    row_gap: Val::Px(4.0),
                    border: UiRect::all(Val::Px(1.5)),
                    border_radius: BorderRadius::all(Val::Px(8.0)),
                    ..default()
                },
                BackgroundColor(UiPalette::PANEL_SUBTLE),
                BorderColor::all(UiPalette::BORDER_WOOD),
            ))
            .with_children(|row| {
                spawn_label(
                    row,
                    format!("{} - {status_txt}", ascii_text(&ev.name)),
                    12.0,
                    parse_theme_color_or(&ev.color, UiPalette::TEXT),
                );
                match ev.id {
                    roymed_core::types::ScheduledWorldEventId::Sprout => {
                        spawn_action_button(
                            row,
                            UiAction::PlantMagicBean,
                            format!("Magic Bean ({magic_beans})"),
                            if magic_beans > 0 && cur_field.is_some() {
                                BtnVariant::Primary
                            } else {
                                BtnVariant::Disabled
                            },
                            11.0,
                            8.0,
                            4.0,
                        );
                    }
                    roymed_core::types::ScheduledWorldEventId::Honeystorm => {
                        spawn_action_button(
                            row,
                            UiAction::StartHoneystorm,
                            "Summon Honeystorm",
                            if ev.ready {
                                BtnVariant::Buy
                            } else {
                                BtnVariant::Disabled
                            },
                            11.0,
                            8.0,
                            4.0,
                        );
                    }
                    roymed_core::types::ScheduledWorldEventId::StickBug => {
                        spawn_action_button(
                            row,
                            UiAction::StartStickBug,
                            "Start Stick Bug",
                            if ev.ready {
                                BtnVariant::Primary
                            } else {
                                BtnVariant::Disabled
                            },
                            11.0,
                            8.0,
                            4.0,
                        );
                    }
                    roymed_core::types::ScheduledWorldEventId::MeteorShower => {
                        spawn_action_button(
                            row,
                            UiAction::StartMeteorShower,
                            "Call Meteor Shower",
                            if ev.ready {
                                BtnVariant::Info
                            } else {
                                BtnVariant::Disabled
                            },
                            11.0,
                            8.0,
                            4.0,
                        );
                    }
                    roymed_core::types::ScheduledWorldEventId::GumdropRain => {
                        spawn_action_button(
                            row,
                            UiAction::StartGumdropRain,
                            "Call Gumdrop Rain",
                            if ev.ready {
                                BtnVariant::Info
                            } else {
                                BtnVariant::Disabled
                            },
                            11.0,
                            8.0,
                            4.0,
                        );
                    }
                    roymed_core::types::ScheduledWorldEventId::MondoChick => {
                        spawn_badge(
                            row,
                            "Mountain Top Boss",
                            UiPalette::CARD_GOLD,
                            UiPalette::BORDER_GOLD,
                            UiPalette::ACCENT_GOLD,
                            10.5,
                        );
                    }
                }
            });
        }
    });

    // Ant Challenge и Memory Match
    let ant_passes = get_item_count(catalog, save, ItemId::AntPass);
    let free_ant_cd = get_ant_pass_free_cooldown_remaining_sec(catalog, save, now_ms);
    let can_ant = can_start_ant_challenge(catalog, save).ok;

    section_box(parent, "Mini-Games: Memory Match & Ant Challenge", |sec| {
        sec.spawn(Node {
            flex_wrap: FlexWrap::Wrap,
            column_gap: Val::Px(6.0),
            row_gap: Val::Px(6.0),
            ..default()
        })
        .with_children(|mm_row| {
            for tier in &catalog.events.memory_match_tiers {
                let Ok(check) = can_play_memory_match(catalog, save, tier.id, now_ms) else {
                    continue;
                };
                let lbl = if check.ok {
                    format!(
                        "{} ({} H)",
                        ascii_text(&tier.name),
                        format_ascii_num(tier.honey_cost)
                    )
                } else if check.remaining_sec > 0.0 {
                    format!(
                        "{} ({})",
                        ascii_text(&tier.name),
                        format_cooldown_ascii(check.remaining_sec)
                    )
                } else {
                    format!("{} ({} Bees)", ascii_text(&tier.name), tier.required_bees)
                };
                spawn_action_button(
                    mm_row,
                    UiAction::StartMemoryMatch(tier.id),
                    lbl,
                    if check.ok {
                        BtnVariant::Buy
                    } else {
                        BtnVariant::Disabled
                    },
                    11.5,
                    9.0,
                    5.0,
                );
            }
        });

        sec.spawn(Node {
            flex_wrap: FlexWrap::Wrap,
            column_gap: Val::Px(6.0),
            row_gap: Val::Px(6.0),
            align_items: AlignItems::Center,
            ..default()
        })
        .with_children(|ant_row| {
            spawn_label(
                ant_row,
                format!("Ant Challenge (Passes: {ant_passes})"),
                12.0,
                UiPalette::ACCENT_RED,
            );
            spawn_action_button(
                ant_row,
                UiAction::ClaimFreeAntPass,
                if free_ant_cd > 0.0 {
                    format!("Free Pass ({})", format_cooldown_ascii(free_ant_cd))
                } else {
                    "Claim Free Ant Pass".to_string()
                },
                if free_ant_cd <= 0.0 {
                    BtnVariant::Primary
                } else {
                    BtnVariant::Disabled
                },
                11.0,
                8.0,
                5.0,
            );
            spawn_action_button(
                ant_row,
                UiAction::BuyAntPass(false),
                format!(
                    "Buy Pass ({} H)",
                    format_ascii_num(catalog.events.ant_pass_honey_cost)
                ),
                if save.honey >= catalog.events.ant_pass_honey_cost {
                    BtnVariant::Buy
                } else {
                    BtnVariant::Disabled
                },
                11.0,
                8.0,
                5.0,
            );
            spawn_action_button(
                ant_row,
                UiAction::StartAntChallenge,
                "Start Ant Challenge",
                if can_ant {
                    BtnVariant::Danger
                } else {
                    BtnVariant::Disabled
                },
                11.5,
                9.0,
                5.0,
            );
        });
    });

    // Активные ветры полей
    let winds = get_active_field_winds_list(catalog, Some(save), now_ms);
    if !winds.is_empty() {
        section_box(parent, "Active Wind Shrine Blessings", |sec| {
            for w in winds {
                spawn_label(
                    sec,
                    format!(
                        "{}: x{} (+{:.0}% pollen, +{:.0}% instant) - {}",
                        ascii_text(&w.field_name),
                        w.stacks,
                        w.pollen_bonus_pct,
                        w.instant_convert_pct,
                        format_cooldown_ascii(w.remaining_sec)
                    ),
                    11.5,
                    UiPalette::ACCENT_BLUE,
                );
            }
        });
    }
}

// ---------------------------------------------------------------------------
// 3. Вкладка «Ранги, Вехи и Значки»
// ---------------------------------------------------------------------------

pub fn spawn_ranks_tab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
) {
    if let Ok(mastery) = get_mastery_rank_summary(catalog, Some(save)) {
        let progress = get_collection_progress(catalog, Some(save));
        section_box(parent, "Mastery Rank & Collection Index", |sec| {
            let col = parse_theme_color_or(&mastery.rank.color, UiPalette::ACCENT_GOLD);
            spawn_label(
                sec,
                format!(
                    "Rank {}: {} ({} pts{})",
                    mastery.rank.rank,
                    ascii_text(&mastery.rank.title),
                    format_ascii_num(mastery.points),
                    mastery
                        .next_rank
                        .as_ref()
                        .map(|n| format!(" / Next: {}", format_ascii_num(n.required_points)))
                        .unwrap_or_default()
                ),
                13.5,
                col,
            );
            spawn_progress_bar(
                sec,
                mastery.progress_ratio as f32,
                9.0,
                col,
                UiPalette::PANEL_HEADER,
            );
            spawn_label(
                sec,
                format!(
                    "Mastery Bonuses: +{:.0}% Pollen | +{:.0}% Cap | +{:.0}% Conv | +{:.0}% Atk",
                    mastery.bonuses.pollen_bonus * 100.0,
                    mastery.bonuses.capacity_bonus * 100.0,
                    mastery.bonuses.convert_bonus * 100.0,
                    mastery.bonuses.attack_bonus * 100.0
                ),
                11.5,
                UiPalette::ACCENT_GREEN,
            );
            spawn_label(
                sec,
                format!(
                    "Collection ({:.0}%): Bees {}/{} (Gifted {}) | Fields {}/{} | Gear {}/{} | Amulets {}/{} | Badges {}/{} | Stickers {}/{}",
                    progress.overall_percent,
                    progress.unique_bees_owned,
                    progress.total_bees_species,
                    progress.unique_gifted_owned,
                    progress.unlocked_fields_count,
                    progress.total_fields_count,
                    progress.unlocked_gear_count,
                    progress.total_gear_count,
                    progress.amulets_owned,
                    progress.total_amulets,
                    progress.claimed_badge_tiers,
                    progress.total_badge_tiers,
                    progress.stacked_stickers,
                    progress.total_stickers
                ),
                11.0,
                UiPalette::TEXT_MUTED,
            );
        });
    }

    if let Ok(milestones) = get_meta_milestone_views(catalog, Some(save)) {
        section_box(parent, "Meta Progression Milestones (15)", |sec| {
            for v in milestones {
                sec.spawn((
                    Node {
                        width: Val::Percent(100.0),
                        padding: UiRect::all(Val::Px(8.0)),
                        flex_direction: FlexDirection::Column,
                        row_gap: Val::Px(4.0),
                        border: UiRect::all(Val::Px(1.5)),
                        border_radius: BorderRadius::all(Val::Px(8.0)),
                        ..default()
                    },
                    BackgroundColor(if v.claimed {
                        UiPalette::CARD_SUCCESS
                    } else {
                        UiPalette::PANEL_SUBTLE
                    }),
                    BorderColor::all(UiPalette::BORDER_WOOD),
                ))
                .with_children(|card| {
                    card.spawn(Node {
                        width: Val::Percent(100.0),
                        justify_content: JustifyContent::SpaceBetween,
                        align_items: AlignItems::Center,
                        flex_wrap: FlexWrap::Wrap,
                        row_gap: Val::Px(4.0),
                        ..default()
                    })
                    .with_children(|top| {
                        spawn_label(
                            top,
                            format!(
                                "{} ({}/{}) +{} pts, +{} T",
                                ascii_text(&v.def.title),
                                format_ascii_num(v.value),
                                format_ascii_num(v.def.target),
                                format_ascii_num(v.def.mastery_points),
                                format_ascii_num(v.def.reward_tickets)
                            ),
                            12.0,
                            parse_theme_color_or(&v.def.color, UiPalette::ACCENT_GOLD),
                        );
                        if v.claimed {
                            spawn_badge(
                                top,
                                "CLAIMED",
                                UiPalette::CARD_SUCCESS,
                                UiPalette::BORDER_GREEN,
                                UiPalette::ACCENT_GREEN,
                                10.5,
                            );
                        } else if v.reached {
                            spawn_action_button(
                                top,
                                UiAction::ClaimMetaMilestone(v.def.id),
                                "Claim",
                                BtnVariant::Buy,
                                11.0,
                                9.0,
                                4.0,
                            );
                        }
                    });
                    spawn_label(
                        card,
                        ascii_text(&v.def.description),
                        11.0,
                        UiPalette::TEXT_MUTED,
                    );
                    spawn_progress_bar(
                        card,
                        v.ratio as f32,
                        6.0,
                        UiPalette::ACCENT_GOLD,
                        UiPalette::PANEL_HEADER,
                    );
                });
            }
        });
    }

    let badge_bonuses = get_badge_bonuses(catalog, Some(save));
    let badge_views = get_badge_views(catalog, Some(save));
    section_box(
        parent,
        &format!(
            "Badges ({} claimed tiers | +{:.0}% Pollen | +{:.0}% Cap)",
            badge_bonuses.claimed_tiers_count,
            badge_bonuses.pollen_bonus * 100.0,
            badge_bonuses.capacity_bonus * 100.0
        ),
        |sec| {
            for bv in badge_views {
                let bcol = parse_theme_color_or(&bv.badge.color, UiPalette::ACCENT_GOLD);
                let target_val = bv
                    .next_claimable_tier
                    .or(bv.next_target_tier)
                    .map(|t| t.target)
                    .unwrap_or(1.0);
                let ratio = (bv.value / target_val.max(1.0)).clamp(0.0, 1.0) as f32;
                sec.spawn((
                    Node {
                        width: Val::Percent(100.0),
                        padding: UiRect::all(Val::Px(8.0)),
                        flex_direction: FlexDirection::Column,
                        row_gap: Val::Px(4.0),
                        border: UiRect::all(Val::Px(1.5)),
                        border_radius: BorderRadius::all(Val::Px(8.0)),
                        ..default()
                    },
                    BackgroundColor(UiPalette::PANEL_SUBTLE),
                    BorderColor::all(UiPalette::BORDER_WOOD),
                ))
                .with_children(|card| {
                    card.spawn(Node {
                        width: Val::Percent(100.0),
                        justify_content: JustifyContent::SpaceBetween,
                        align_items: AlignItems::Center,
                        flex_wrap: FlexWrap::Wrap,
                        row_gap: Val::Px(4.0),
                        ..default()
                    })
                    .with_children(|top| {
                        spawn_label(
                            top,
                            format!(
                                "{} (Tier {}/5 | {} / {})",
                                ascii_text(&bv.badge.name),
                                bv.claimed_tier,
                                format_ascii_num(bv.value),
                                format_ascii_num(target_val),
                            ),
                            12.0,
                            bcol,
                        );
                        if let Some(next_cl) = bv.next_claimable_tier {
                            spawn_action_button(
                                top,
                                UiAction::ClaimBadge(bv.badge.id),
                                format!(
                                    "Claim Tier {} (+{} T)",
                                    next_cl.tier,
                                    format_ascii_num(next_cl.reward_tickets)
                                ),
                                BtnVariant::Buy,
                                11.0,
                                9.0,
                                4.0,
                            );
                        } else if let Some(act) = bv.active_tier_def {
                            spawn_badge(
                                top,
                                ascii_text(&act.bonus_label),
                                UiPalette::CARD_SUCCESS,
                                UiPalette::BORDER_GREEN,
                                UiPalette::ACCENT_GREEN,
                                10.5,
                            );
                        }
                    });
                    spawn_progress_bar(card, ratio, 6.0, bcol, UiPalette::PANEL_HEADER);
                });
            }
        },
    );
}
