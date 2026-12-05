//! Вкладка «Улей и Рой»: сетка сотов 5x10, инкубатор яиц, ивент-пчёлы, лакомства,
//! живая статистика + разбивка множителей пыльцы и полный инспектор выбранной пчелы.

use bevy::prelude::*;
use roymed_core::catalog::{GameCatalog, JellyKind};
use roymed_core::logic::{
    can_equip_beequip_on_bee, format_beequip_bonus_summary, get_active_synergies,
    get_bee_beequip_multipliers, get_bee_power_multiplier, get_bee_xp_for_next_level,
    get_egg_price, get_equipped_beequip_for_bee, get_gifted_bonuses, get_hive_slot_cost,
    get_hive_slot_map, get_item_count, get_player_stat_summary, get_treats_needed_for_next_level,
    parse_beequip_id,
};
use roymed_core::types::{
    AutoJellyPreset, BeeColor, GameSaveState, HudSnapshot, ItemId, PollenColor, RarityTier,
    WaxItemId,
};

use crate::theme::parse_theme_color_or;

use super::common::{
    ascii_text, format_ascii_num, now_epoch_ms, spawn_action_button, spawn_badge, spawn_label,
    spawn_progress_bar, BtnVariant, UiPalette,
};
use super::{UiAction, UiState};

fn rarity_short(r: RarityTier) -> &'static str {
    match r {
        RarityTier::Common => "Common",
        RarityTier::Rare => "Rare",
        RarityTier::Epic => "Epic",
        RarityTier::Legendary => "Leg",
        RarityTier::Mythic => "Mythic",
        RarityTier::Event => "Event",
    }
}

fn bee_color_short(c: BeeColor) -> &'static str {
    match c {
        BeeColor::White => "White",
        BeeColor::Blue => "Blue",
        BeeColor::Red => "Red",
        BeeColor::Neutral => "Neutral",
    }
}

fn pollen_color_label(c: PollenColor) -> (&'static str, Color) {
    match c {
        PollenColor::White => ("White Pollen", Color::srgb_u8(0xF8, 0xFA, 0xFC)),
        PollenColor::Blue => ("Blue Pollen", UiPalette::ACCENT_BLUE),
        PollenColor::Red => ("Red Pollen", UiPalette::ACCENT_RED),
    }
}

pub fn spawn_swarm_tab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
    snap: Option<&HudSnapshot>,
    ui: &UiState,
) {
    let gifted = get_gifted_bonuses(&save.bees);
    let active_synergies = get_active_synergies(catalog, &save.bees);
    let slot_cost = get_hive_slot_cost(catalog, save.hive_slots);
    let can_expand =
        save.hive_slots < catalog.constants.max_hive_slots && save.honey >= slot_cost;

    // 1. Сводка улья + расширение сотов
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
            card.spawn(Node {
                width: Val::Percent(100.0),
                justify_content: JustifyContent::SpaceBetween,
                align_items: AlignItems::Center,
                flex_wrap: FlexWrap::Wrap,
                row_gap: Val::Px(6.0),
                ..default()
            })
            .with_children(|row| {
                spawn_label(
                    row,
                    format!(
                        "Hive: {}/{} bees | Unique Gifted: {} (+{:.0}% gather)",
                        save.bees.len(),
                        save.hive_slots,
                        gifted.unique_gifted_species_count,
                        gifted.swarm_unique_gather_bonus * 100.0,
                    ),
                    13.5,
                    UiPalette::ACCENT_GOLD,
                );
                if save.hive_slots < catalog.constants.max_hive_slots {
                    spawn_action_button(
                        row,
                        UiAction::BuyHiveSlot,
                        format!("+1 Slot ({} Honey)", format_ascii_num(slot_cost)),
                        if can_expand {
                            BtnVariant::Buy
                        } else {
                            BtnVariant::Disabled
                        },
                        12.0,
                        10.0,
                        6.0,
                    );
                } else {
                    spawn_badge(
                        row,
                        "MAX SLOTS",
                        UiPalette::CARD_SUCCESS,
                        UiPalette::BORDER_GREEN,
                        UiPalette::ACCENT_GREEN,
                        11.5,
                    );
                }
            });

            // Режим замены выбранного слота + режим перестановки
            card.spawn(Node {
                flex_wrap: FlexWrap::Wrap,
                column_gap: Val::Px(8.0),
                row_gap: Val::Px(6.0),
                align_items: AlignItems::Center,
                ..default()
            })
            .with_children(|opts| {
                spawn_action_button(
                    opts,
                    UiAction::ToggleReplaceSelectedSlot,
                    if ui.replace_selected_slot {
                        "Hatch Mode: Replace Selected Bee"
                    } else {
                        "Hatch Mode: Empty Slot Only"
                    },
                    if ui.replace_selected_slot {
                        BtnVariant::Info
                    } else {
                        BtnVariant::Ghost
                    },
                    11.5,
                    9.0,
                    5.0,
                );
                if ui.swap_source_uid.is_some() {
                    spawn_action_button(
                        opts,
                        UiAction::CancelSwap,
                        "Cancel Swap (Click target slot below)",
                        BtnVariant::Danger,
                        11.5,
                        9.0,
                        5.0,
                    );
                }
            });
        });

    // 2. Инспектор выбранной пчелы (если выбрана)
    if let Some(sel_uid) = ui.selected_bee_uid.as_deref() {
        if let Some(bee) = save.bees.iter().find(|b| b.uid == sel_uid) {
            spawn_bee_inspector_card(parent, catalog, save, ui, bee);
        }
    }

    // 3. Сетка сотов улья
    let slot_map = get_hive_slot_map(catalog, &save.bees, save.hive_slots);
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
        .with_children(|grid_card| {
            spawn_label(
                grid_card,
                if ui.swap_source_uid.is_some() {
                    "Hive Cells (Click ANY slot to swap / move)"
                } else {
                    "Hive Cells (Click a bee to inspect or upgrade)"
                },
                13.0,
                UiPalette::TEXT,
            );
            grid_card
                .spawn(Node {
                    width: Val::Percent(100.0),
                    flex_wrap: FlexWrap::Wrap,
                    column_gap: Val::Px(6.0),
                    row_gap: Val::Px(6.0),
                    ..default()
                })
                .with_children(|grid| {
                    for slot_idx in 0..(save.hive_slots as usize) {
                        let bee_opt = slot_map.get(slot_idx).and_then(|o| o.as_ref());
                        if let Some(bee) = bee_opt {
                            let sp = catalog.bee_species.get(&bee.species_id);
                            let name = sp.map(|s| ascii_text(&s.name)).unwrap_or_else(|| "Bee".to_string());
                            let short = name.strip_suffix(" Bee").unwrap_or(&name).to_string();
                            let is_sel = ui.selected_bee_uid.as_deref() == Some(bee.uid.as_str());
                            let is_swap_src = ui.swap_source_uid.as_deref() == Some(bee.uid.as_str());
                            let star = if bee.gifted.unwrap_or(false) { "*" } else { "" };
                            let label = format!("#{} {short}{} L{}", slot_idx + 1, star, bee.level);
                            let action = if ui.swap_source_uid.is_some() {
                                UiAction::MoveBeeToSlot(slot_idx as u32)
                            } else {
                                UiAction::SelectBee(Some(bee.uid.clone()))
                            };
                            let variant = if is_swap_src {
                                BtnVariant::Danger
                            } else if is_sel {
                                BtnVariant::Buy
                            } else if bee.gifted.unwrap_or(false) {
                                BtnVariant::Primary
                            } else {
                                BtnVariant::Ghost
                            };
                            spawn_action_button(grid, action, label, variant, 11.0, 8.0, 6.0);
                        } else if ui.swap_source_uid.is_some() {
                            spawn_action_button(
                                grid,
                                UiAction::MoveBeeToSlot(slot_idx as u32),
                                format!("#{} [Move Here]", slot_idx + 1),
                                BtnVariant::Info,
                                11.0,
                                8.0,
                                6.0,
                            );
                        } else {
                            spawn_badge(
                                grid,
                                format!("#{} Empty", slot_idx + 1),
                                UiPalette::PANEL_SUBTLE,
                                UiPalette::BORDER_WOOD,
                                UiPalette::TEXT_MUTED,
                                11.0,
                            );
                        }
                    }
                });
        });

    // 4. Живая статистика роя + кликабельная разбивка множителя пыльцы
    let stats = snap.and_then(|s| s.live_stats).unwrap_or_else(|| {
        get_player_stat_summary(
            catalog,
            save,
            None,
            0.0,
            snap.and_then(|s| s.field_id),
            now_epoch_ms(),
        )
    });
    parent
        .spawn((
            Node {
                width: Val::Percent(100.0),
                padding: UiRect::all(Val::Px(10.0)),
                flex_direction: FlexDirection::Column,
                row_gap: Val::Px(6.0),
                border: UiRect::all(Val::Px(2.0)),
                border_radius: BorderRadius::all(Val::Px(10.0)),
                ..default()
            },
            BackgroundColor(UiPalette::CARD_BG),
            BorderColor::all(UiPalette::BORDER_WOOD),
        ))
        .with_children(|st_card| {
            spawn_label(st_card, "Live Swarm Stats", 13.5, UiPalette::ACCENT_GOLD);
            spawn_label(
                st_card,
                format!(
                    "Capacity: {} | Convert: {}/s | Gather: x{:.2} | Speed: {:.0}% | Attack: x{:.2}",
                    format_ascii_num(stats.capacity),
                    format_ascii_num(stats.convert_rate_per_sec),
                    stats.gather_coeff,
                    stats.speed_mult * 100.0,
                    stats.attack_mult
                ),
                12.0,
                UiPalette::TEXT,
            );
            spawn_label(
                st_card,
                format!(
                    "Max HP: {:.0} | Defense: {:.0}% | Crit: {:.1}% (x{:.2})",
                    stats.max_hp,
                    stats.defense_ratio * 100.0,
                    stats.crit_chance * 100.0,
                    stats.crit_multiplier
                ),
                12.0,
                UiPalette::TEXT_MUTED,
            );
            st_card
                .spawn(Node {
                    flex_wrap: FlexWrap::Wrap,
                    column_gap: Val::Px(6.0),
                    row_gap: Val::Px(6.0),
                    ..default()
                })
                .with_children(|mults| {
                    for (col, val, lbl) in [
                        (PollenColor::White, stats.white_mult, "White"),
                        (PollenColor::Blue, stats.blue_mult, "Blue"),
                        (PollenColor::Red, stats.red_mult, "Red"),
                    ] {
                        let expanded = ui.expanded_pollen_color == Some(col);
                        spawn_action_button(
                            mults,
                            UiAction::TogglePollenBreakdownColor(col),
                            format!("{lbl}: x{:.2} {}", val, if expanded { "[-]" } else { "[+]" }),
                            if expanded {
                                BtnVariant::Buy
                            } else {
                                BtnVariant::Ghost
                            },
                            11.5,
                            8.0,
                            5.0,
                        );
                    }
                });

            if let Some(exp_col) = ui.expanded_pollen_color {
                if let Some(bd) = snap
                    .and_then(|s| s.pollen_breakdowns.as_ref())
                    .and_then(|m| m.get(&exp_col))
                {
                    let (title, title_col) = pollen_color_label(exp_col);
                    st_card
                        .spawn((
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
                        .with_children(|box_node| {
                            spawn_label(
                                box_node,
                                format!(
                                    "{title} Breakdown -> x{:.2} (Raw x{:.2}{})",
                                    bd.total,
                                    bd.raw_total,
                                    if bd.diminishing_applied {
                                        ", Soft-Capped"
                                    } else {
                                        ""
                                    }
                                ),
                                12.0,
                                title_col,
                            );
                            for cat in &bd.categories {
                                spawn_label(
                                    box_node,
                                    format!(
                                        "  {} -> x{:.2} (cap x{:.1})",
                                        ascii_text(&cat.label),
                                        cat.mult,
                                        cat.cap
                                    ),
                                    11.5,
                                    UiPalette::ACCENT_GOLD,
                                );
                                for part in &cat.parts {
                                    spawn_label(
                                        box_node,
                                        format!(
                                            "    +{}% ({})",
                                            format_ascii_num(part.bonus * 100.0),
                                            ascii_text(&part.label)
                                        ),
                                        11.0,
                                        UiPalette::TEXT_MUTED,
                                    );
                                }
                            }
                        });
                }
            }
        });

    // 5. Яйца пчёл (магазин + инвентарь)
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
        .with_children(|eggs_card| {
            spawn_label(eggs_card, "Bee Eggs & Incubator", 13.5, UiPalette::ACCENT_GOLD);
            let can_place_egg = (save.bees.len() as u32) < save.hive_slots
                || (ui.replace_selected_slot && ui.selected_bee_uid.is_some());
            for egg in &catalog.bees.eggs {
                let price = get_egg_price(catalog, save, egg.id);
                let inv_count = get_item_count(catalog, save, ItemId::from(egg.id));
                eggs_card
                    .spawn((
                        Node {
                            width: Val::Percent(100.0),
                            padding: UiRect::all(Val::Px(8.0)),
                            justify_content: JustifyContent::SpaceBetween,
                            align_items: AlignItems::Center,
                            flex_wrap: FlexWrap::Wrap,
                            row_gap: Val::Px(6.0),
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
                            row_gap: Val::Px(2.0),
                            max_width: Val::Px(390.0),
                            ..default()
                        })
                        .with_children(|info| {
                            spawn_label(
                                info,
                                format!(
                                    "{} (Owned: {})",
                                    ascii_text(&egg.name),
                                    inv_count
                                ),
                                13.0,
                                parse_theme_color_or(&egg.accent_color, UiPalette::ACCENT_GOLD),
                            );
                            spawn_label(
                                info,
                                ascii_text(&egg.description),
                                11.0,
                                UiPalette::TEXT_MUTED,
                            );
                        });
                        row.spawn(Node {
                            column_gap: Val::Px(6.0),
                            ..default()
                        })
                        .with_children(|btns| {
                            if inv_count > 0 {
                                spawn_action_button(
                                    btns,
                                    UiAction::HatchInventoryEgg(egg.id),
                                    format!("Hatch Free ({inv_count})"),
                                    if can_place_egg {
                                        BtnVariant::Primary
                                    } else {
                                        BtnVariant::Disabled
                                    },
                                    11.5,
                                    9.0,
                                    5.0,
                                );
                            }
                            spawn_action_button(
                                btns,
                                UiAction::BuyAndHatchEgg(egg.id),
                                format!("Buy ({})", format_ascii_num(price)),
                                if can_place_egg && save.honey >= price {
                                    BtnVariant::Buy
                                } else {
                                    BtnVariant::Disabled
                                },
                                11.5,
                                9.0,
                                5.0,
                            );
                        });
                    });
            }
        });

    // 6. Ивентовые пчёлы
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
        .with_children(|ev_card| {
            spawn_label(ev_card, "Event Bees (Ticket Tent)", 13.5, UiPalette::ACCENT_MYTHIC);
            let purchased = save.purchased_event_bees.as_deref().unwrap_or(&[]);
            let can_place = (save.bees.len() as u32) < save.hive_slots
                || (ui.replace_selected_slot && ui.selected_bee_uid.is_some());
            for offer in &catalog.bees.event_bee_offers {
                let Some(sp) = catalog.bee_species.get(&offer.species_id) else {
                    continue;
                };
                let in_hive = save.bees.iter().any(|b| b.species_id == offer.species_id);
                let unlocked = purchased.contains(&offer.species_id);
                ev_card
                    .spawn((
                        Node {
                            width: Val::Percent(100.0),
                            padding: UiRect::all(Val::Px(8.0)),
                            justify_content: JustifyContent::SpaceBetween,
                            align_items: AlignItems::Center,
                            flex_wrap: FlexWrap::Wrap,
                            row_gap: Val::Px(6.0),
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
                            row_gap: Val::Px(2.0),
                            max_width: Val::Px(410.0),
                            ..default()
                        })
                        .with_children(|info| {
                            spawn_label(
                                info,
                                format!(
                                    "{} ({})",
                                    ascii_text(&sp.name),
                                    ascii_text(&sp.ability_name)
                                ),
                                12.5,
                                parse_theme_color_or(&sp.accent_color, UiPalette::ACCENT_MYTHIC),
                            );
                            spawn_label(
                                info,
                                format!(
                                    "{} | Hint: {}",
                                    ascii_text(&sp.gifted_bonus_desc),
                                    ascii_text(&offer.recommended_field_hint)
                                ),
                                11.0,
                                UiPalette::TEXT_MUTED,
                            );
                        });
                        if in_hive {
                            spawn_badge(
                                row,
                                "IN HIVE",
                                UiPalette::CARD_SUCCESS,
                                UiPalette::BORDER_GREEN,
                                UiPalette::ACCENT_GREEN,
                                11.0,
                            );
                        } else if unlocked {
                            spawn_action_button(
                                row,
                                UiAction::BuyEventBee(offer.species_id, false),
                                "Place Free",
                                if can_place {
                                    BtnVariant::Primary
                                } else {
                                    BtnVariant::Disabled
                                },
                                11.5,
                                9.0,
                                5.0,
                            );
                        } else {
                            row.spawn(Node {
                                column_gap: Val::Px(6.0),
                                ..default()
                            })
                            .with_children(|btns| {
                                spawn_action_button(
                                    btns,
                                    UiAction::BuyEventBee(offer.species_id, false),
                                    format!("{} Tickets", format_ascii_num(offer.ticket_cost)),
                                    if can_place && save.tickets >= offer.ticket_cost {
                                        BtnVariant::Buy
                                    } else {
                                        BtnVariant::Disabled
                                    },
                                    11.5,
                                    9.0,
                                    5.0,
                                );
                                if let Some(alt) = offer.alt_item_cost {
                                    let have = get_item_count(catalog, save, alt.item_id);
                                    spawn_action_button(
                                        btns,
                                        UiAction::BuyEventBee(offer.species_id, true),
                                        format!(
                                            "{} x{}",
                                            super::common::item_name_ascii(catalog, alt.item_id),
                                            alt.count
                                        ),
                                        if can_place && have >= alt.count as u64 {
                                            BtnVariant::Info
                                        } else {
                                            BtnVariant::Disabled
                                        },
                                        11.0,
                                        8.0,
                                        5.0,
                                    );
                                }
                            });
                        }
                    });
            }
        });

    // 7. Лакомства и Синергии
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
        .with_children(|treats_card| {
            let treats_cnt = get_item_count(catalog, save, ItemId::Treat);
            let star_cnt = get_item_count(catalog, save, ItemId::StarTreat);
            spawn_label(
                treats_card,
                format!("Treats Shop (Treats: {treats_cnt} | Star Treats: {star_cnt})"),
                13.5,
                UiPalette::ACCENT_GOLD,
            );
            treats_card
                .spawn(Node {
                    flex_wrap: FlexWrap::Wrap,
                    column_gap: Val::Px(6.0),
                    row_gap: Val::Px(6.0),
                    ..default()
                })
                .with_children(|row| {
                    for (idx, pack) in catalog.constants.treat_packs.iter().enumerate() {
                        spawn_action_button(
                            row,
                            UiAction::BuyTreatsPackIdx(idx),
                            format!(
                                "{} ({} Honey)",
                                ascii_text(&pack.label),
                                format_ascii_num(pack.cost)
                            ),
                            if save.honey >= pack.cost {
                                BtnVariant::Buy
                            } else {
                                BtnVariant::Disabled
                            },
                            11.5,
                            9.0,
                            5.0,
                        );
                    }
                    spawn_action_button(
                        row,
                        UiAction::BuyStarTreat,
                        format!(
                            "Star Treat ({} Honey)",
                            format_ascii_num(catalog.constants.star_treat_cost_honey)
                        ),
                        if save.honey >= catalog.constants.star_treat_cost_honey {
                            BtnVariant::Primary
                        } else {
                            BtnVariant::Disabled
                        },
                        11.5,
                        9.0,
                        5.0,
                    );
                });

            if !active_synergies.is_empty() {
                spawn_label(treats_card, "Active Swarm Synergies:", 12.5, UiPalette::ACCENT_GREEN);
                for syn in active_synergies {
                    spawn_label(
                        treats_card,
                        format!(
                            "  * {} - {}",
                            ascii_text(&syn.name),
                            ascii_text(&syn.description)
                        ),
                        11.5,
                        parse_theme_color_or(&syn.color, UiPalette::ACCENT_GREEN),
                    );
                }
            }
        });
}

fn spawn_bee_inspector_card(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
    ui: &UiState,
    bee: &roymed_core::types::OwnedBee,
) {
    let Some(sp) = catalog.bee_species.get(&bee.species_id) else {
        return;
    };
    let next_xp = get_bee_xp_for_next_level(catalog, bee.level);
    let cur_xp = bee.xp.unwrap_or(0.0);
    let need_treats = get_treats_needed_for_next_level(catalog, bee);
    let treats_owned = get_item_count(catalog, save, ItemId::Treat);
    let star_owned = get_item_count(catalog, save, ItemId::StarTreat);
    let rj_owned = get_item_count(catalog, save, ItemId::RoyalJelly);
    let sj_owned = get_item_count(catalog, save, ItemId::StarJelly);
    let neon_owned = get_item_count(catalog, save, ItemId::Neonberry);
    let bitter_owned = get_item_count(catalog, save, ItemId::Bitterberry);
    let power_mult = get_bee_power_multiplier(catalog, bee, Some(save));
    let bq_mult = get_bee_beequip_multipliers(catalog, Some(save), &bee.uid);
    let equipped_bq = get_equipped_beequip_for_bee(Some(save), &bee.uid);

    parent
        .spawn((
            Node {
                width: Val::Percent(100.0),
                padding: UiRect::all(Val::Px(12.0)),
                flex_direction: FlexDirection::Column,
                row_gap: Val::Px(8.0),
                border: UiRect::all(Val::Px(2.0)),
                border_radius: BorderRadius::all(Val::Px(10.0)),
                ..default()
            },
            BackgroundColor(UiPalette::CARD_GOLD),
            BorderColor::all(UiPalette::BORDER_GOLD),
        ))
        .with_children(|insp| {
            insp.spawn(Node {
                width: Val::Percent(100.0),
                justify_content: JustifyContent::SpaceBetween,
                align_items: AlignItems::Center,
                flex_wrap: FlexWrap::Wrap,
                row_gap: Val::Px(4.0),
                ..default()
            })
            .with_children(|hdr| {
                spawn_label(
                    hdr,
                    format!(
                        "{}{} Lv.{} | {} / {} | Power x{:.2}",
                        ascii_text(&sp.name),
                        if bee.gifted.unwrap_or(false) { " [GIFTED]" } else { "" },
                        bee.level,
                        rarity_short(sp.rarity),
                        bee_color_short(sp.color),
                        power_mult * bq_mult.gather_mult
                    ),
                    14.0,
                    parse_theme_color_or(&sp.accent_color, UiPalette::ACCENT_GOLD),
                );
                hdr.spawn(Node {
                    column_gap: Val::Px(6.0),
                    ..default()
                })
                .with_children(|btns| {
                    spawn_action_button(
                        btns,
                        UiAction::StartSwapBee(bee.uid.clone()),
                        "Swap Cell",
                        BtnVariant::Info,
                        11.0,
                        8.0,
                        4.0,
                    );
                    spawn_action_button(
                        btns,
                        UiAction::SelectBee(None),
                        "Close",
                        BtnVariant::Ghost,
                        11.0,
                        8.0,
                        4.0,
                    );
                });
            });

            spawn_label(
                insp,
                format!(
                    "Ability: {} - {}",
                    ascii_text(&sp.ability_name),
                    ascii_text(&sp.ability_desc)
                ),
                11.5,
                UiPalette::TEXT,
            );
            spawn_label(
                insp,
                format!("Gifted Bonus: {}", ascii_text(&sp.gifted_bonus_desc)),
                11.5,
                if bee.gifted.unwrap_or(false) {
                    UiPalette::ACCENT_GOLD
                } else {
                    UiPalette::TEXT_MUTED
                },
            );

            if let Some(mut_info) = bee.mutation {
                let mut_label = catalog
                    .events
                    .bee_mutation_meta
                    .get(&mut_info.kind)
                    .map(|m| ascii_text(&m.label))
                    .unwrap_or_else(|| format!("{:?}", mut_info.kind));
                spawn_badge(
                    insp,
                    format!("Mutation: +{:.0}% {mut_label}", mut_info.value_pct),
                    UiPalette::CARD_MYTHIC,
                    UiPalette::ACCENT_MYTHIC,
                    UiPalette::ACCENT_MYTHIC,
                    11.0,
                );
            } else if bee.radioactive.unwrap_or(false) {
                spawn_badge(
                    insp,
                    "RADIOACTIVE (Next Bitterberry high mutation chance!)",
                    UiPalette::CARD_SUCCESS,
                    UiPalette::BORDER_GREEN,
                    UiPalette::ACCENT_GREEN,
                    11.0,
                );
            }

            // XP и кормление
            if bee.level < catalog.constants.max_bee_level && next_xp.is_finite() {
                spawn_label(
                    insp,
                    format!(
                        "XP: {} / {} (Next Lv needs {} Treats)",
                        format_ascii_num(cur_xp),
                        format_ascii_num(next_xp),
                        need_treats
                    ),
                    11.5,
                    UiPalette::TEXT_MUTED,
                );
                spawn_progress_bar(
                    insp,
                    (cur_xp / next_xp.max(1.0)) as f32,
                    7.0,
                    UiPalette::ACCENT_GREEN,
                    UiPalette::PANEL_HEADER,
                );
            } else {
                spawn_label(insp, "MAX LEVEL REACHED", 12.0, UiPalette::ACCENT_GOLD);
            }

            insp.spawn(Node {
                flex_wrap: FlexWrap::Wrap,
                column_gap: Val::Px(6.0),
                row_gap: Val::Px(6.0),
                ..default()
            })
            .with_children(|feed_row| {
                let can_lvl = bee.level < catalog.constants.max_bee_level;
                spawn_action_button(
                    feed_row,
                    UiAction::FeedBeeTreats(bee.uid.clone(), 1),
                    "Feed 1 Treat",
                    if can_lvl && treats_owned >= 1 {
                        BtnVariant::Primary
                    } else {
                        BtnVariant::Disabled
                    },
                    11.5,
                    8.0,
                    5.0,
                );
                spawn_action_button(
                    feed_row,
                    UiAction::FeedBeeTreats(bee.uid.clone(), 10),
                    "Feed 10",
                    if can_lvl && treats_owned >= 1 {
                        BtnVariant::Primary
                    } else {
                        BtnVariant::Disabled
                    },
                    11.5,
                    8.0,
                    5.0,
                );
                spawn_action_button(
                    feed_row,
                    UiAction::FeedBeeToNextLevel(bee.uid.clone()),
                    format!("Next Lv ({need_treats})"),
                    if can_lvl && need_treats > 0 && treats_owned >= need_treats {
                        BtnVariant::Buy
                    } else {
                        BtnVariant::Disabled
                    },
                    11.5,
                    8.0,
                    5.0,
                );
                if !bee.gifted.unwrap_or(false) {
                    spawn_action_button(
                        feed_row,
                        UiAction::GiveBeeStarTreat(bee.uid.clone()),
                        format!("Star Treat ({star_owned})"),
                        if star_owned >= 1 {
                            BtnVariant::Buy
                        } else {
                            BtnVariant::Disabled
                        },
                        11.5,
                        8.0,
                        5.0,
                    );
                }
                spawn_action_button(
                    feed_row,
                    UiAction::FeedNeonberry(bee.uid.clone()),
                    format!("Neonberry ({neon_owned})"),
                    if neon_owned >= 1 && !bee.radioactive.unwrap_or(false) {
                        BtnVariant::Info
                    } else {
                        BtnVariant::Disabled
                    },
                    11.0,
                    8.0,
                    5.0,
                );
                spawn_action_button(
                    feed_row,
                    UiAction::FeedBitterberry(bee.uid.clone()),
                    format!("Bitterberry ({bitter_owned})"),
                    if bitter_owned >= 1 {
                        BtnVariant::Info
                    } else {
                        BtnVariant::Disabled
                    },
                    11.0,
                    8.0,
                    5.0,
                );
            });

            // Желе и Auto-Jelly (для не-ивентовых пчёл)
            if sp.rarity != RarityTier::Event {
                insp.spawn(Node {
                    flex_wrap: FlexWrap::Wrap,
                    column_gap: Val::Px(6.0),
                    row_gap: Val::Px(6.0),
                    align_items: AlignItems::Center,
                    ..default()
                })
                .with_children(|jelly_row| {
                    spawn_action_button(
                        jelly_row,
                        UiAction::TransformBeeJelly(bee.uid.clone(), JellyKind::RoyalJelly),
                        format!("Royal Jelly ({rj_owned})"),
                        if rj_owned >= 1 {
                            BtnVariant::Info
                        } else {
                            BtnVariant::Disabled
                        },
                        11.0,
                        8.0,
                        5.0,
                    );
                    spawn_action_button(
                        jelly_row,
                        UiAction::TransformBeeJelly(bee.uid.clone(), JellyKind::StarJelly),
                        format!("Star Jelly ({sj_owned})"),
                        if sj_owned >= 1 {
                            BtnVariant::Buy
                        } else {
                            BtnVariant::Disabled
                        },
                        11.0,
                        8.0,
                        5.0,
                    );
                    for (preset, label) in [
                        (AutoJellyPreset::Gifted, "Auto:Gifted"),
                        (AutoJellyPreset::LegendaryPlus, "Auto:Leg+"),
                        (AutoJellyPreset::Mythic, "Auto:Mythic"),
                        (AutoJellyPreset::GiftedOrMythic, "Auto:Gift/Myth"),
                    ] {
                        spawn_action_button(
                            jelly_row,
                            UiAction::SetAutoJellyPreset(preset),
                            label,
                            if ui.auto_jelly_preset == preset {
                                BtnVariant::Buy
                            } else {
                                BtnVariant::Ghost
                            },
                            10.5,
                            6.0,
                            4.0,
                        );
                    }
                    let auto_cnt = match ui.auto_jelly_kind {
                        JellyKind::RoyalJelly => rj_owned,
                        JellyKind::StarJelly => sj_owned,
                    };
                    spawn_action_button(
                        jelly_row,
                        UiAction::SetAutoJellyKind(match ui.auto_jelly_kind {
                            JellyKind::RoyalJelly => JellyKind::StarJelly,
                            JellyKind::StarJelly => JellyKind::RoyalJelly,
                        }),
                        if ui.auto_jelly_kind == JellyKind::RoyalJelly {
                            "Kind:RJ"
                        } else {
                            "Kind:SJ"
                        },
                        BtnVariant::Ghost,
                        10.5,
                        6.0,
                        4.0,
                    );
                    spawn_action_button(
                        jelly_row,
                        UiAction::RunAutoJelly(bee.uid.clone()),
                        format!("Run Auto-Jelly ({auto_cnt})"),
                        if auto_cnt >= 1 {
                            BtnVariant::Primary
                        } else {
                            BtnVariant::Disabled
                        },
                        11.0,
                        8.0,
                        5.0,
                    );
                });
            }

            // Биквип на выбранной пчеле
            if let Some(eq) = equipped_bq {
                let def_opt =
                    parse_beequip_id(&eq.beequip_id).and_then(|id| catalog.beequip_by_id.get(&id));
                let bq_name = def_opt
                    .map(|d| ascii_text(&d.name))
                    .unwrap_or_else(|| eq.beequip_id.clone());
                let summary = def_opt
                    .map(|d| {
                        ascii_text(&format_beequip_bonus_summary(
                            catalog,
                            d,
                            eq.level,
                            eq.rolls.as_deref(),
                        ))
                    })
                    .unwrap_or_default();
                insp.spawn(Node {
                    flex_wrap: FlexWrap::Wrap,
                    column_gap: Val::Px(6.0),
                    row_gap: Val::Px(4.0),
                    align_items: AlignItems::Center,
                    ..default()
                })
                .with_children(|bq_row| {
                    spawn_label(
                        bq_row,
                        format!("Equipped: {bq_name} Lv.{} ({summary})", eq.level),
                        11.5,
                        UiPalette::ACCENT_BLUE,
                    );
                    spawn_action_button(
                        bq_row,
                        UiAction::UnequipBeequip(eq.uid.clone()),
                        "Unequip",
                        BtnVariant::Ghost,
                        10.5,
                        7.0,
                        4.0,
                    );
                    for wax in [
                        WaxItemId::SoftWax,
                        WaxItemId::HardWax,
                        WaxItemId::SwirledWax,
                        WaxItemId::CausticWax,
                    ] {
                        let cnt = get_item_count(catalog, save, ItemId::from(wax));
                        if cnt > 0 {
                            spawn_action_button(
                                bq_row,
                                UiAction::ApplyWaxToBeequip(eq.uid.clone(), wax),
                                format!("{wax:?} ({cnt})"),
                                BtnVariant::Info,
                                10.5,
                                7.0,
                                4.0,
                            );
                        }
                    }
                });
            } else {
                let unequipped: Vec<_> = save
                    .beequips
                    .as_deref()
                    .unwrap_or(&[])
                    .iter()
                    .filter(|e| e.equipped_bee_uid.is_none())
                    .filter(|e| can_equip_beequip_on_bee(catalog, &e.beequip_id, bee).ok)
                    .take(4)
                    .collect();
                if !unequipped.is_empty() {
                    insp.spawn(Node {
                        flex_wrap: FlexWrap::Wrap,
                        column_gap: Val::Px(6.0),
                        row_gap: Val::Px(4.0),
                        align_items: AlignItems::Center,
                        ..default()
                    })
                    .with_children(|eq_row| {
                        spawn_label(eq_row, "Equip Beequip:", 11.5, UiPalette::TEXT_MUTED);
                        for cand in unequipped {
                            let name = parse_beequip_id(&cand.beequip_id)
                                .and_then(|id| catalog.beequip_by_id.get(&id))
                                .map(|d| ascii_text(&d.name))
                                .unwrap_or_else(|| cand.beequip_id.clone());
                            spawn_action_button(
                                eq_row,
                                UiAction::EquipBeequipOnSelected(cand.uid.clone()),
                                format!("{name} L{}", cand.level),
                                BtnVariant::Info,
                                10.5,
                                7.0,
                                4.0,
                            );
                        }
                    });
                }
            }

            if let Some(ref fb) = ui.inspector_feedback {
                spawn_label(insp, fb, 12.0, UiPalette::ACCENT_GREEN);
            }
        });
}
