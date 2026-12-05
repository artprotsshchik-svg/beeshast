//! Вкладка «Магазин»: 8 подвкладок (Gear, Equipment, Planters, Boosts, Beequips, Stickers, Amulets, Robo).

use bevy::prelude::*;
use roymed_core::catalog::{
    get_moon_amulet_honey_cost, get_sticker_def_ticket_price, GameCatalog,
};
use roymed_core::logic::{
    can_equip_beequip_on_bee, format_amulet_bonuses_summary, format_beequip_bonus_summary,
    get_active_equipment_sets, get_amulet_bonuses, get_ant_amulet_eligible_tier,
    get_beequip_hive_bonuses, get_beequip_power_score, get_cog_amulet_eligible_tier,
    get_digital_bee_label, get_digital_drive_bonuses, get_item_count,
    get_king_beetle_amulet_eligible_tier, get_nectar_hud_entries, get_planter_owned_count,
    get_robo_pass_free_cooldown_remaining_sec, get_robo_reroll_cost,
    get_star_amulet_eligible_tier, get_stick_bug_amulet_eligible_tier, get_sticker_count,
    get_sticker_stack_bonuses, is_planter_planted, is_planter_ready, is_sticker_stacked,
    parse_beequip_id, parse_planter_id, sort_beequips, BeequipSortBy,
};
use roymed_core::types::{
    AmuletKind, ConsumableItemId, DriveItemId, GameSaveState, HudSnapshot, ItemId, RoboRunPhase,
    WaxItemId,
};

use crate::theme::parse_theme_color_or;

use super::common::{
    amulet_kind_ascii, ascii_text, field_id_ascii, format_ascii_num, format_cooldown_ascii,
    item_name_ascii, now_epoch_ms, spawn_action_button, spawn_badge, spawn_label,
    spawn_progress_bar, BtnVariant, UiPalette,
};
use super::{ShopSubtab, UiAction, UiState};

pub fn spawn_shop_tab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
    snap: Option<&HudSnapshot>,
    ui: &UiState,
) {
    // 8 подвкладок магазина
    parent
        .spawn(Node {
            width: Val::Percent(100.0),
            flex_wrap: FlexWrap::Wrap,
            column_gap: Val::Px(6.0),
            row_gap: Val::Px(6.0),
            ..default()
        })
        .with_children(|tabs| {
            let defs: &[(ShopSubtab, &str)] = &[
                (ShopSubtab::Gear, "Tools & Packs"),
                (ShopSubtab::Equipment, "Armor & Sets"),
                (ShopSubtab::Planters, "Planters"),
                (ShopSubtab::Boosts, "Tickets & Boosts"),
                (ShopSubtab::Beequips, "Beequips & Wax"),
                (ShopSubtab::Stickers, "Stickers"),
                (ShopSubtab::Amulets, "Amulets"),
                (ShopSubtab::Robo, "Robo & Digital"),
            ];
            for &(sub, title) in defs {
                spawn_action_button(
                    tabs,
                    UiAction::SetShopSubtab(sub),
                    title,
                    if ui.shop_subtab == sub {
                        BtnVariant::Buy
                    } else {
                        BtnVariant::Ghost
                    },
                    11.5,
                    9.0,
                    5.0,
                );
            }
        });

    match ui.shop_subtab {
        ShopSubtab::Gear => spawn_gear_subtab(parent, catalog, save),
        ShopSubtab::Equipment => spawn_equipment_subtab(parent, catalog, save),
        ShopSubtab::Planters => spawn_planters_subtab(parent, catalog, save, snap),
        ShopSubtab::Boosts => spawn_boosts_subtab(parent, catalog, save),
        ShopSubtab::Beequips => spawn_beequips_subtab(parent, catalog, save, ui),
        ShopSubtab::Stickers => spawn_stickers_subtab(parent, catalog, save),
        ShopSubtab::Amulets => spawn_amulets_subtab(parent, catalog, save),
        ShopSubtab::Robo => spawn_robo_subtab(parent, catalog, save),
    }
}

fn shop_section(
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

fn shop_item_row(
    parent: &mut ChildSpawnerCommands,
    name: &str,
    desc: &str,
    name_color: Color,
    owned: bool,
    equipped: bool,
    cost_label: String,
    can_buy: bool,
    action: UiAction,
) {
    parent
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
            BackgroundColor(if equipped {
                UiPalette::CARD_SUCCESS
            } else {
                UiPalette::PANEL_SUBTLE
            }),
            BorderColor::all(if equipped {
                UiPalette::BORDER_GREEN
            } else {
                UiPalette::BORDER_WOOD
            }),
        ))
        .with_children(|row| {
            row.spawn(Node {
                flex_direction: FlexDirection::Column,
                row_gap: Val::Px(2.0),
                max_width: Val::Px(460.0),
                ..default()
            })
            .with_children(|info| {
                spawn_label(info, name, 13.0, name_color);
                spawn_label(info, desc, 11.0, UiPalette::TEXT_MUTED);
            });
            if equipped {
                spawn_badge(
                    row,
                    "EQUIPPED",
                    UiPalette::CARD_SUCCESS,
                    UiPalette::BORDER_GREEN,
                    UiPalette::ACCENT_GREEN,
                    11.5,
                );
            } else if owned {
                spawn_action_button(row, action, "Equip", BtnVariant::Info, 11.5, 10.0, 5.0);
            } else {
                spawn_action_button(
                    row,
                    action,
                    cost_label,
                    if can_buy {
                        BtnVariant::Buy
                    } else {
                        BtnVariant::Disabled
                    },
                    11.5,
                    10.0,
                    5.0,
                );
            }
        });
}

fn spawn_gear_subtab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
) {
    shop_section(parent, "Harvesting Tools", |sec| {
        for tool in &catalog.equipment.tools {
            let owned = save.unlocked_tools.contains(&tool.id);
            let equipped = save.tool_id == tool.id;
            let passive = tool
                .passive_desc
                .as_deref()
                .map(|p| format!(" | {}", ascii_text(p)))
                .unwrap_or_default();
            let desc = format!(
                "Power: {} | CD: {:.2}s | Range: {:.0}{}",
                format_ascii_num(tool.power),
                tool.cooldown,
                tool.range,
                passive
            );
            shop_item_row(
                sec,
                &ascii_text(&tool.name),
                &desc,
                parse_theme_color_or(&tool.color, UiPalette::ACCENT_GOLD),
                owned,
                equipped,
                format!("Buy {} H", format_ascii_num(tool.cost)),
                save.honey >= tool.cost,
                UiAction::BuyOrEquipTool(tool.id),
            );
        }
    });

    shop_section(parent, "Backpacks", |sec| {
        for pack in &catalog.equipment.backpacks {
            let owned = save.unlocked_backpacks.contains(&pack.id);
            let equipped = save.backpack_id == pack.id;
            let desc = format!(
                "Capacity: {} | {}",
                format_ascii_num(pack.capacity),
                ascii_text(&pack.description)
            );
            shop_item_row(
                sec,
                &ascii_text(&pack.name),
                &desc,
                parse_theme_color_or(&pack.accent_color, UiPalette::ACCENT_GOLD),
                owned,
                equipped,
                format!("Buy {} H", format_ascii_num(pack.cost)),
                save.honey >= pack.cost,
                UiAction::BuyOrEquipBackpack(pack.id),
            );
        }
    });

    shop_section(parent, "Sprinklers (Press [R] on a field)", |sec| {
        for sp in &catalog.equipment.sprinklers {
            let owned = save.unlocked_sprinklers.contains(&sp.id);
            let equipped = save.sprinkler_id == Some(sp.id);
            let desc = format!(
                "Max: {} | Power: {}/s | Radius: {:.0} | {}",
                sp.max_placed,
                format_ascii_num(sp.power_per_sec),
                sp.radius,
                ascii_text(&sp.description)
            );
            shop_item_row(
                sec,
                &ascii_text(&sp.name),
                &desc,
                parse_theme_color_or(&sp.accent_color, UiPalette::ACCENT_BLUE),
                owned,
                equipped,
                format!("Buy {} H", format_ascii_num(sp.cost)),
                save.honey >= sp.cost,
                UiAction::BuyOrEquipSprinkler(sp.id),
            );
        }
    });
}

fn spawn_equipment_subtab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
) {
    let active_sets = get_active_equipment_sets(catalog, Some(save));
    if !active_sets.is_empty() {
        shop_section(parent, "Active Equipment Set Bonuses", |sec| {
            for set in active_sets {
                spawn_label(
                    sec,
                    format!("* {} - {}", ascii_text(&set.name), ascii_text(&set.description)),
                    12.0,
                    parse_theme_color_or(&set.color, UiPalette::ACCENT_GREEN),
                );
            }
        });
    }

    shop_section(parent, "Masks", |sec| {
        for item in &catalog.equipment.masks {
            shop_item_row(
                sec,
                &ascii_text(&item.name),
                &ascii_text(&item.description),
                parse_theme_color_or(&item.accent_color, UiPalette::ACCENT_GOLD),
                save.unlocked_masks.contains(&item.id),
                save.mask_id == Some(item.id),
                format!("Buy {} H", format_ascii_num(item.cost)),
                save.honey >= item.cost,
                UiAction::BuyOrEquipMask(item.id),
            );
        }
    });

    shop_section(parent, "Boots", |sec| {
        for item in &catalog.equipment.boots {
            shop_item_row(
                sec,
                &ascii_text(&item.name),
                &ascii_text(&item.description),
                parse_theme_color_or(&item.accent_color, UiPalette::ACCENT_GOLD),
                save.unlocked_boots.contains(&item.id),
                save.boots_id == Some(item.id),
                format!("Buy {} H", format_ascii_num(item.cost)),
                save.honey >= item.cost,
                UiAction::BuyOrEquipBoots(item.id),
            );
        }
    });

    shop_section(parent, "Belts", |sec| {
        for item in &catalog.equipment.belts {
            shop_item_row(
                sec,
                &ascii_text(&item.name),
                &ascii_text(&item.description),
                parse_theme_color_or(&item.accent_color, UiPalette::ACCENT_GOLD),
                save.unlocked_belts.contains(&item.id),
                save.belt_id == Some(item.id),
                format!("Buy {} H", format_ascii_num(item.cost)),
                save.honey >= item.cost,
                UiAction::BuyOrEquipBelt(item.id),
            );
        }
    });

    shop_section(parent, "Guards", |sec| {
        let unlocked_guards = save.unlocked_guards.as_deref().unwrap_or(&[]);
        for item in &catalog.equipment.guards {
            shop_item_row(
                sec,
                &ascii_text(&item.name),
                &ascii_text(&item.description),
                parse_theme_color_or(&item.accent_color, UiPalette::ACCENT_GOLD),
                unlocked_guards.contains(&item.id),
                save.guard_id == Some(item.id),
                format!("Buy {} H", format_ascii_num(item.cost)),
                save.honey >= item.cost,
                UiAction::BuyOrEquipGuard(item.id),
            );
        }
    });
}

fn spawn_planters_subtab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
    snap: Option<&HudSnapshot>,
) {
    let nectars = get_nectar_hud_entries(catalog, save);
    shop_section(parent, "Active Nectar Buffs", |sec| {
        sec.spawn(Node {
            flex_wrap: FlexWrap::Wrap,
            column_gap: Val::Px(8.0),
            row_gap: Val::Px(6.0),
            ..default()
        })
        .with_children(|row| {
            for nec in nectars {
                let col = parse_theme_color_or(&nec.color, UiPalette::ACCENT_GOLD);
                spawn_badge(
                    row,
                    format!(
                        "{}: {:.0}% ({})",
                        ascii_text(&nec.short_name),
                        nec.ratio * 100.0,
                        format_cooldown_ascii(nec.seconds)
                    ),
                    UiPalette::PANEL_SUBTLE,
                    col,
                    col,
                    11.5,
                );
            }
        });
    });

    let active_planters = save.planters.as_deref().unwrap_or(&[]);
    shop_section(
        parent,
        &format!(
            "Planted Planters ({}/{})",
            active_planters.len(),
            catalog.planters.max_active_planters
        ),
        |sec| {
            if active_planters.is_empty() {
                spawn_label(
                    sec,
                    "No planters growing. Stand on a field and plant one below!",
                    12.0,
                    UiPalette::TEXT_MUTED,
                );
            } else {
                for entry in active_planters {
                    let ready = is_planter_ready(entry);
                    let ratio =
                        (entry.progress_sec / entry.duration_sec.max(1.0)).clamp(0.0, 1.0) as f32;
                    let name = parse_planter_id(&entry.planter_id)
                        .and_then(|id| catalog.planter_by_id.get(&id))
                        .map(|d| ascii_text(&d.name))
                        .unwrap_or_else(|| entry.planter_id.clone());
                    sec.spawn((
                        Node {
                            width: Val::Percent(100.0),
                            padding: UiRect::all(Val::Px(8.0)),
                            flex_direction: FlexDirection::Column,
                            row_gap: Val::Px(5.0),
                            border: UiRect::all(Val::Px(1.5)),
                            border_radius: BorderRadius::all(Val::Px(8.0)),
                            ..default()
                        },
                        BackgroundColor(UiPalette::PANEL_SUBTLE),
                        BorderColor::all(if ready {
                            UiPalette::BORDER_GREEN
                        } else {
                            UiPalette::BORDER_WOOD
                        }),
                    ))
                    .with_children(|card| {
                        card.spawn(Node {
                            width: Val::Percent(100.0),
                            justify_content: JustifyContent::SpaceBetween,
                            align_items: AlignItems::Center,
                            ..default()
                        })
                        .with_children(|top| {
                            spawn_label(
                                top,
                                format!(
                                    "{name} @ {} ({:.0}%)",
                                    field_id_ascii(entry.field_id),
                                    ratio * 100.0
                                ),
                                12.5,
                                if ready {
                                    UiPalette::ACCENT_GREEN
                                } else {
                                    UiPalette::TEXT
                                },
                            );
                            if ready {
                                spawn_action_button(
                                    top,
                                    UiAction::HarvestPlanter(entry.slot),
                                    "Harvest",
                                    BtnVariant::Primary,
                                    11.5,
                                    9.0,
                                    5.0,
                                );
                            } else {
                                spawn_action_button(
                                    top,
                                    UiAction::ReclaimPlanter(entry.slot),
                                    "Reclaim",
                                    BtnVariant::Ghost,
                                    11.5,
                                    9.0,
                                    5.0,
                                );
                            }
                        });
                        spawn_progress_bar(
                            card,
                            ratio,
                            7.0,
                            if ready {
                                UiPalette::ACCENT_GREEN
                            } else {
                                UiPalette::ACCENT_GOLD
                            },
                            UiPalette::PANEL_HEADER,
                        );
                    });
                }
            }
        },
    );

    let on_field = snap.and_then(|s| s.field_id).is_some();
    shop_section(parent, "Planter Shop", |sec| {
        for p in &catalog.planters.planters {
            let owned_cnt = get_planter_owned_count(catalog, save, p.id);
            let planted = is_planter_planted(save, p.id);
            let tickets_need = p.cost_tickets.unwrap_or(0.0);
            let can_afford_ing = p.ingredients.as_ref().is_none_or(|m| {
                m.iter()
                    .all(|(&id, &req)| get_item_count(catalog, save, id) >= req as u64)
            });
            let can_buy = save.honey >= p.cost_honey
                && save.tickets >= tickets_need
                && can_afford_ing
                && (p.consumable || (owned_cnt == 0 && !planted));
            let can_plant = on_field
                && owned_cnt > 0
                && !planted
                && active_planters.len() < catalog.planters.max_active_planters;
            sec.spawn((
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
                    max_width: Val::Px(400.0),
                    ..default()
                })
                .with_children(|info| {
                    spawn_label(
                        info,
                        format!(
                            "{} (Owned: {} | Nectar x{:.1})",
                            ascii_text(&p.name),
                            owned_cnt,
                            p.nectar_mult
                        ),
                        12.5,
                        parse_theme_color_or(&p.accent_color, UiPalette::ACCENT_GOLD),
                    );
                    spawn_label(info, ascii_text(&p.description), 11.0, UiPalette::TEXT_MUTED);
                });
                row.spawn(Node {
                    column_gap: Val::Px(6.0),
                    ..default()
                })
                .with_children(|btns| {
                    let cost_txt = if tickets_need > 0.0 {
                        format!("Buy {} T", format_ascii_num(tickets_need))
                    } else {
                        format!("Buy {} H", format_ascii_num(p.cost_honey))
                    };
                    spawn_action_button(
                        btns,
                        UiAction::BuyPlanter(p.id),
                        cost_txt,
                        if can_buy {
                            BtnVariant::Buy
                        } else {
                            BtnVariant::Disabled
                        },
                        11.5,
                        9.0,
                        5.0,
                    );
                    if owned_cnt > 0 {
                        spawn_action_button(
                            btns,
                            UiAction::PlantPlanter(p.id),
                            if planted { "Planted" } else { "Plant Here" },
                            if can_plant {
                                BtnVariant::Primary
                            } else {
                                BtnVariant::Disabled
                            },
                            11.5,
                            9.0,
                            5.0,
                        );
                    }
                });
            });
        }
    });
}

fn spawn_boosts_subtab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
) {
    shop_section(parent, "Ticket Consumables (Field Fruits & Stingers)", |sec| {
        for def in &catalog.equipment.hotbar_items {
            let Some(cost) = def.ticket_cost else {
                continue;
            };
            let cid = match def.id {
                roymed_core::types::HotbarItemId::Strawberry => Some(ConsumableItemId::Strawberry),
                roymed_core::types::HotbarItemId::Blueberry => Some(ConsumableItemId::Blueberry),
                roymed_core::types::HotbarItemId::Pineapple => Some(ConsumableItemId::Pineapple),
                roymed_core::types::HotbarItemId::SunflowerSeed => Some(ConsumableItemId::SunflowerSeed),
                roymed_core::types::HotbarItemId::Stinger => Some(ConsumableItemId::Stinger),
                _ => None,
            };
            let Some(cid) = cid else {
                continue;
            };
            let owned = get_item_count(catalog, save, ItemId::from(cid));
            sec.spawn((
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
                spawn_label(
                    row,
                    format!(
                        "{} (Owned: {owned}) - {}",
                        ascii_text(&def.name),
                        ascii_text(&def.description)
                    ),
                    12.0,
                    UiPalette::TEXT,
                );
                row.spawn(Node {
                    column_gap: Val::Px(6.0),
                    ..default()
                })
                .with_children(|btns| {
                    spawn_action_button(
                        btns,
                        UiAction::BuyTicketConsumable(cid, 1),
                        format!("x1 ({} T)", format_ascii_num(cost)),
                        if save.tickets >= cost {
                            BtnVariant::Buy
                        } else {
                            BtnVariant::Disabled
                        },
                        11.5,
                        8.0,
                        5.0,
                    );
                    spawn_action_button(
                        btns,
                        UiAction::BuyTicketConsumable(cid, 5),
                        format!("x5 ({} T)", format_ascii_num(cost * 5.0)),
                        if save.tickets >= cost * 5.0 {
                            BtnVariant::Info
                        } else {
                            BtnVariant::Disabled
                        },
                        11.5,
                        8.0,
                        5.0,
                    );
                });
            });
        }
    });

    shop_section(parent, "Special Shop (Jelly, Berries, Boosters)", |sec| {
        for item in &catalog.events.special_shop_items {
            let owned = get_item_count(catalog, save, item.id);
            let honey_cost = item.honey_cost.unwrap_or(0.0);
            let ticket_cost = item.ticket_cost.unwrap_or(0.0);
            let can_buy = save.honey >= honey_cost && save.tickets >= ticket_cost;
            let price_txt = if ticket_cost > 0.0 {
                format!("Buy {} T", format_ascii_num(ticket_cost))
            } else {
                format!("Buy {} H", format_ascii_num(honey_cost))
            };
            sec.spawn((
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
                    max_width: Val::Px(460.0),
                    ..default()
                })
                .with_children(|info| {
                    spawn_label(
                        info,
                        format!("{} (Owned: {owned})", ascii_text(&item.name)),
                        12.5,
                        parse_theme_color_or(&item.color, UiPalette::ACCENT_GOLD),
                    );
                    spawn_label(info, ascii_text(&item.description), 11.0, UiPalette::TEXT_MUTED);
                });
                spawn_action_button(
                    row,
                    UiAction::BuySpecialShopItem(item.id),
                    price_txt,
                    if can_buy {
                        BtnVariant::Buy
                    } else {
                        BtnVariant::Disabled
                    },
                    11.5,
                    9.0,
                    5.0,
                );
            });
        }
    });
}

fn spawn_beequips_subtab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
    ui: &UiState,
) {
    let hive_bonus = get_beequip_hive_bonuses(catalog, Some(save));
    let owned_list = save.beequips.as_deref().unwrap_or(&[]);
    shop_section(
        parent,
        &format!(
            "Beequips Storage ({}/{}) | Equipped: {}",
            owned_list.len(),
            catalog.beequips.max_beequip_storage,
            hive_bonus.equipped_count
        ),
        |sec| {
            sec.spawn(Node {
                flex_wrap: FlexWrap::Wrap,
                column_gap: Val::Px(6.0),
                row_gap: Val::Px(6.0),
                align_items: AlignItems::Center,
                ..default()
            })
            .with_children(|sort_row| {
                spawn_label(sort_row, "Sort:", 12.0, UiPalette::TEXT_MUTED);
                for (s_by, label) in [
                    (BeequipSortBy::Power, "Power"),
                    (BeequipSortBy::Level, "Level"),
                    (BeequipSortBy::Equipped, "Equipped"),
                    (BeequipSortBy::Cost, "Cost"),
                ] {
                    spawn_action_button(
                        sort_row,
                        UiAction::SetBeequipSort(s_by),
                        label,
                        if ui.beequip_sort == s_by {
                            BtnVariant::Buy
                        } else {
                            BtnVariant::Ghost
                        },
                        11.0,
                        8.0,
                        4.0,
                    );
                }
            });

            let sorted = sort_beequips(catalog, owned_list, ui.beequip_sort);
            let sel_bee = ui
                .selected_bee_uid
                .as_deref()
                .and_then(|uid| save.bees.iter().find(|b| b.uid == uid));

            for entry in sorted {
                let def =
                    parse_beequip_id(&entry.beequip_id).and_then(|id| catalog.beequip_by_id.get(&id));
                let name = def
                    .map(|d| ascii_text(&d.name))
                    .unwrap_or_else(|| entry.beequip_id.clone());
                let summary = def
                    .map(|d| {
                        ascii_text(&format_beequip_bonus_summary(
                            catalog,
                            d,
                            entry.level,
                            entry.rolls.as_deref(),
                        ))
                    })
                    .unwrap_or_default();
                let score = get_beequip_power_score(catalog, &entry);

                sec.spawn((
                    Node {
                        width: Val::Percent(100.0),
                        padding: UiRect::all(Val::Px(8.0)),
                        flex_direction: FlexDirection::Column,
                        row_gap: Val::Px(5.0),
                        border: UiRect::all(Val::Px(1.5)),
                        border_radius: BorderRadius::all(Val::Px(8.0)),
                        ..default()
                    },
                    BackgroundColor(UiPalette::PANEL_SUBTLE),
                    BorderColor::all(if entry.equipped_bee_uid.is_some() {
                        UiPalette::BORDER_GREEN
                    } else {
                        UiPalette::BORDER_WOOD
                    }),
                ))
                .with_children(|card| {
                    spawn_label(
                        card,
                        format!(
                            "{name} Lv.{}/{} | Score {:.2}{}",
                            entry.level,
                            catalog.beequips.max_beequip_level,
                            score,
                            if entry.equipped_bee_uid.is_some() {
                                " [EQUIPPED]"
                            } else {
                                ""
                            }
                        ),
                        12.0,
                        UiPalette::ACCENT_GOLD,
                    );
                    spawn_label(card, summary, 11.0, UiPalette::TEXT_MUTED);
                    card.spawn(Node {
                        flex_wrap: FlexWrap::Wrap,
                        column_gap: Val::Px(6.0),
                        row_gap: Val::Px(4.0),
                        ..default()
                    })
                    .with_children(|acts| {
                        if entry.equipped_bee_uid.is_some() {
                            spawn_action_button(
                                acts,
                                UiAction::UnequipBeequip(entry.uid.clone()),
                                "Unequip",
                                BtnVariant::Ghost,
                                11.0,
                                7.0,
                                4.0,
                            );
                        } else if let Some(bee) = sel_bee {
                            let compat =
                                can_equip_beequip_on_bee(catalog, &entry.beequip_id, bee);
                            spawn_action_button(
                                acts,
                                UiAction::EquipBeequipOnSelected(entry.uid.clone()),
                                "Equip on Selected Bee",
                                if compat.ok {
                                    BtnVariant::Primary
                                } else {
                                    BtnVariant::Disabled
                                },
                                11.0,
                                8.0,
                                4.0,
                            );
                        } else {
                            spawn_label(
                                acts,
                                "(Select a bee in Hive tab to equip)",
                                10.5,
                                UiPalette::TEXT_MUTED,
                            );
                        }
                        for wax in [
                            WaxItemId::SoftWax,
                            WaxItemId::HardWax,
                            WaxItemId::SwirledWax,
                            WaxItemId::CausticWax,
                            WaxItemId::Turpentine,
                        ] {
                            let cnt = get_item_count(catalog, save, ItemId::from(wax));
                            if cnt > 0 {
                                spawn_action_button(
                                    acts,
                                    UiAction::ApplyWaxToBeequip(entry.uid.clone(), wax),
                                    format!("{wax:?} ({cnt})"),
                                    BtnVariant::Info,
                                    10.5,
                                    6.0,
                                    4.0,
                                );
                            }
                        }
                    });
                });
            }
        },
    );

    shop_section(parent, "Buy Beequips", |sec| {
        let can_fit = owned_list.len() < catalog.beequips.max_beequip_storage;
        for bq in &catalog.beequips.beequips {
            let desc = format!(
                "Min Lv.{} | {}",
                bq.min_bee_level,
                ascii_text(&bq.description)
            );
            shop_item_row(
                sec,
                &ascii_text(&bq.name),
                &desc,
                parse_theme_color_or(&bq.accent_color, UiPalette::ACCENT_GOLD),
                false,
                false,
                format!("Buy {} H", format_ascii_num(bq.cost_honey)),
                can_fit && save.honey >= bq.cost_honey,
                UiAction::BuyBeequip(bq.id),
            );
        }
    });

    shop_section(parent, "Wax Shop", |sec| {
        for offer in &catalog.beequips.wax_shop_offers {
            let owned = get_item_count(catalog, save, ItemId::from(offer.item_id));
            let h_cost = offer.honey_cost.unwrap_or(0.0);
            let t_cost = offer.ticket_cost.unwrap_or(0.0);
            let can_buy = save.honey >= h_cost && save.tickets >= t_cost;
            let cost_txt = if t_cost > 0.0 {
                format!("Buy {} T", format_ascii_num(t_cost))
            } else {
                format!("Buy {} H", format_ascii_num(h_cost))
            };
            shop_item_row(
                sec,
                &format!(
                    "{} (Owned: {owned})",
                    item_name_ascii(catalog, ItemId::from(offer.item_id))
                ),
                &format!(
                    "{} | {}",
                    ascii_text(&offer.success_chance_label),
                    ascii_text(&offer.effect_label)
                ),
                UiPalette::ACCENT_BLUE,
                false,
                false,
                cost_txt,
                can_buy,
                UiAction::BuyWax(offer.item_id),
            );
        }
    });
}

fn spawn_stickers_subtab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
) {
    let stack = get_sticker_stack_bonuses(catalog, Some(save));
    shop_section(
        parent,
        &format!(
            "Sticker Stack ({}/{}) | Owned Loose: {}",
            stack.stacked_count,
            catalog.stickers.stickers.len(),
            stack.total_owned_count
        ),
        |sec| {
            spawn_label(
                sec,
                format!(
                    "Stack Bonuses: +{:.0}% Pollen | +{:.0}% Cap | +{:.0}% Convert | +{:.0}% Atk",
                    stack.pollen_bonus * 100.0,
                    stack.capacity_bonus * 100.0,
                    stack.convert_bonus * 100.0,
                    stack.attack_bonus * 100.0
                ),
                12.0,
                UiPalette::ACCENT_GREEN,
            );
            for st in &catalog.stickers.stickers {
                let owned = get_sticker_count(Some(save), st.id);
                let stacked = is_sticker_stacked(Some(save), st.id);
                let cost = get_sticker_def_ticket_price(catalog, st);
                sec.spawn((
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
                    BackgroundColor(if stacked {
                        UiPalette::CARD_SUCCESS
                    } else {
                        UiPalette::PANEL_SUBTLE
                    }),
                    BorderColor::all(UiPalette::BORDER_WOOD),
                ))
                .with_children(|row| {
                    row.spawn(Node {
                        flex_direction: FlexDirection::Column,
                        row_gap: Val::Px(2.0),
                        max_width: Val::Px(420.0),
                        ..default()
                    })
                    .with_children(|info| {
                        spawn_label(
                            info,
                            format!(
                                "{} [{}] (Owned: {owned})",
                                ascii_text(&st.name),
                                ascii_text(&st.rarity_label)
                            ),
                            12.5,
                            parse_theme_color_or(&st.accent_color, UiPalette::ACCENT_GOLD),
                        );
                        spawn_label(
                            info,
                            format!(
                                "Stack: {} | Source: {}",
                                ascii_text(&st.stack_bonus_label),
                                ascii_text(&st.source_hint)
                            ),
                            11.0,
                            UiPalette::TEXT_MUTED,
                        );
                    });
                    row.spawn(Node {
                        column_gap: Val::Px(6.0),
                        ..default()
                    })
                    .with_children(|btns| {
                        if stacked {
                            spawn_badge(
                                btns,
                                "STACKED",
                                UiPalette::CARD_SUCCESS,
                                UiPalette::BORDER_GREEN,
                                UiPalette::ACCENT_GREEN,
                                11.0,
                            );
                        } else if owned > 0 {
                            spawn_action_button(
                                btns,
                                UiAction::StackSticker(st.id),
                                "Add to Stack",
                                BtnVariant::Primary,
                                11.5,
                                8.0,
                                5.0,
                            );
                        }
                        spawn_action_button(
                            btns,
                            UiAction::BuySticker(st.id),
                            format!("Buy {} T", format_ascii_num(cost)),
                            if save.tickets >= cost {
                                BtnVariant::Buy
                            } else {
                                BtnVariant::Disabled
                            },
                            11.5,
                            8.0,
                            5.0,
                        );
                    });
                });
            }
        },
    );
}

fn spawn_amulets_subtab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
) {
    let total = get_amulet_bonuses(catalog, Some(save));
    shop_section(parent, "Equipped Amulets & Total Bonuses", |sec| {
        spawn_label(
            sec,
            format!(
                "Total: +{:.0}% Cap | +{:.0}% Pollen | +{:.0}% Conv | +{:.0}% Atk | +{:.1}% Crit | +{:.0}% Instant",
                total.capacity_bonus * 100.0,
                total.pollen_bonus * 100.0,
                total.convert_bonus * 100.0,
                total.attack_bonus * 100.0,
                total.crit_chance_bonus * 100.0,
                total.instant_convert_ratio * 100.0
            ),
            12.0,
            UiPalette::ACCENT_GOLD,
        );

        let equipped_map = save.amulets.as_ref();
        for &kind in &catalog.amulets.amulet_kinds {
            let meta = catalog.amulets.amulet_meta.get(&kind);
            let title = meta
                .map(|m| ascii_text(&m.name))
                .unwrap_or_else(|| amulet_kind_ascii(kind).to_string());
            let equipped = equipped_map.and_then(|m| m.get(&kind));
            let eq_txt = equipped
                .map(|e| {
                    format!(
                        "{} (Rolls: {}) -> {}",
                        ascii_text(&e.tier_name),
                        e.rolls,
                        ascii_text(&format_amulet_bonuses_summary(&e.bonuses))
                    )
                })
                .unwrap_or_else(|| "Not forged yet".to_string());

            let (can_forge, btn_label): (bool, String) = match kind {
                AmuletKind::Star => {
                    if let Some(t) = get_star_amulet_eligible_tier(catalog, save) {
                        (
                            save.honey >= t.honey_cost,
                            format!("Forge {} ({} H)", ascii_text(&t.name), format_ascii_num(t.honey_cost)),
                        )
                    } else {
                        (false, "Need Gifted Species".to_string())
                    }
                }
                AmuletKind::Moon => {
                    let prev_rolls = equipped.map(|e| e.rolls).unwrap_or(0) as f64;
                    let h_cost = get_moon_amulet_honey_cost(prev_rolls);
                    let charms = get_item_count(catalog, save, ItemId::MoonCharm);
                    let c_need = catalog.amulets.moon_amulet_charm_cost;
                    (
                        save.honey >= h_cost && charms >= c_need,
                        format!("Forge ({} H + {c_need} Charms)", format_ascii_num(h_cost)),
                    )
                }
                AmuletKind::KingBeetle => {
                    if let Some(t) = get_king_beetle_amulet_eligible_tier(catalog, save) {
                        (
                            save.honey >= t.honey_cost,
                            format!("Forge {} ({} H)", ascii_text(&t.name), format_ascii_num(t.honey_cost)),
                        )
                    } else {
                        (false, "Defeat King Beetle".to_string())
                    }
                }
                AmuletKind::StickBug => {
                    if let Some(t) = get_stick_bug_amulet_eligible_tier(catalog, save) {
                        (
                            save.honey >= t.honey_cost,
                            format!("Forge {} ({} H)", ascii_text(&t.name), format_ascii_num(t.honey_cost)),
                        )
                    } else {
                        (false, "Score Stick Bug Challenge".to_string())
                    }
                }
                AmuletKind::Cog => {
                    if let Some(t) = get_cog_amulet_eligible_tier(catalog, save) {
                        let cogs = save.cogs.unwrap_or(0);
                        (
                            save.honey >= t.honey_cost && cogs >= t.cog_cost,
                            format!(
                                "Forge {} ({} H + {} Cogs)",
                                ascii_text(&t.name),
                                format_ascii_num(t.honey_cost),
                                t.cog_cost
                            ),
                        )
                    } else {
                        (false, "Reach Higher Robo Round".to_string())
                    }
                }
                AmuletKind::Ant => {
                    if let Some(t) = get_ant_amulet_eligible_tier(catalog, save) {
                        (
                            save.honey >= t.honey_cost,
                            format!("Forge {} ({} H)", ascii_text(&t.name), format_ascii_num(t.honey_cost)),
                        )
                    } else {
                        (false, "Score Ant Challenge".to_string())
                    }
                }
                AmuletKind::Shell => (false, "Boss Drop Only".to_string()),
            };

            sec.spawn((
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
                    max_width: Val::Px(430.0),
                    ..default()
                })
                .with_children(|info| {
                    spawn_label(
                        info,
                        title,
                        13.0,
                        meta.map(|m| parse_theme_color_or(&m.accent_color, UiPalette::ACCENT_GOLD))
                            .unwrap_or(UiPalette::ACCENT_GOLD),
                    );
                    spawn_label(info, eq_txt, 11.0, UiPalette::TEXT_MUTED);
                });
                if kind == AmuletKind::Shell {
                    spawn_badge(
                        row,
                        "BOSS DROP",
                        UiPalette::CARD_GOLD,
                        UiPalette::BORDER_GOLD,
                        UiPalette::ACCENT_GOLD,
                        11.0,
                    );
                } else {
                    spawn_action_button(
                        row,
                        UiAction::ForgeAmulet(kind),
                        btn_label,
                        if can_forge {
                            BtnVariant::Buy
                        } else {
                            BtnVariant::Disabled
                        },
                        11.0,
                        9.0,
                        5.0,
                    );
                }
            });
        }
    });
}

fn spawn_robo_subtab(
    parent: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
) {
    let now_ms = now_epoch_ms();
    let robo_state = save.robo_challenge.as_ref();
    let best_round = robo_state.map(|r| r.best_round).unwrap_or(0);
    let cogs = save.cogs.unwrap_or(0);
    let passes = get_item_count(catalog, save, ItemId::RoboPass);
    let free_cd = get_robo_pass_free_cooldown_remaining_sec(catalog, save, now_ms);
    let enough_bees = (save.bees.len() as u32) >= catalog.robo.robo_required_bees;

    shop_section(
        parent,
        &format!(
            "Robo Challenge (Best Round: {best_round}/{} | Cogs: {cogs} | Passes: {passes})",
            catalog.robo.robo_max_rounds
        ),
        |sec| {
            sec.spawn(Node {
                flex_wrap: FlexWrap::Wrap,
                column_gap: Val::Px(6.0),
                row_gap: Val::Px(6.0),
                ..default()
            })
            .with_children(|pass_row| {
                spawn_action_button(
                    pass_row,
                    UiAction::ClaimFreeRoboPass,
                    if !enough_bees {
                        format!("Free Pass (Need {} Bees)", catalog.robo.robo_required_bees)
                    } else if free_cd > 0.0 {
                        format!("Free Pass ({})", format_cooldown_ascii(free_cd))
                    } else {
                        "Claim Free Robo Pass".to_string()
                    },
                    if enough_bees && free_cd <= 0.0 {
                        BtnVariant::Primary
                    } else {
                        BtnVariant::Disabled
                    },
                    11.5,
                    9.0,
                    5.0,
                );
                spawn_action_button(
                    pass_row,
                    UiAction::BuyRoboPass(false),
                    format!(
                        "Buy Pass ({} H)",
                        format_ascii_num(catalog.robo.robo_pass_honey_cost)
                    ),
                    if save.honey >= catalog.robo.robo_pass_honey_cost {
                        BtnVariant::Buy
                    } else {
                        BtnVariant::Disabled
                    },
                    11.5,
                    9.0,
                    5.0,
                );
                spawn_action_button(
                    pass_row,
                    UiAction::BuyRoboPass(true),
                    format!(
                        "Buy Pass ({} T)",
                        format_ascii_num(catalog.robo.robo_pass_ticket_cost)
                    ),
                    if save.tickets >= catalog.robo.robo_pass_ticket_cost {
                        BtnVariant::Info
                    } else {
                        BtnVariant::Disabled
                    },
                    11.5,
                    9.0,
                    5.0,
                );
            });

            if let Some(run) = robo_state.and_then(|r| r.active_run.as_ref()).filter(|r| r.active) {
                spawn_label(
                    sec,
                    format!(
                        "ACTIVE RUN: Round {} @ {} | Pollen {}/{} | Mobs {}/{} | Cogs +{}",
                        run.round,
                        field_id_ascii(run.target_field_id),
                        format_ascii_num(run.pollen_collected),
                        format_ascii_num(run.target_pollen),
                        run.mobs_defeated,
                        run.target_mobs,
                        run.cogs_in_run
                    ),
                    12.5,
                    UiPalette::ACCENT_BLUE,
                );
                if run.phase == RoboRunPhase::UpgradeChoice {
                    spawn_label(sec, "Choose Robo Upgrade:", 12.5, UiPalette::ACCENT_GOLD);
                    for &uid in &run.offered_upgrades {
                        if let Some(up) = catalog.robo_upgrade_by_id.get(&uid) {
                            spawn_action_button(
                                sec,
                                UiAction::BuyRoboUpgrade(uid),
                                format!(
                                    "{} ({} Cogs) - {}",
                                    ascii_text(&up.name),
                                    up.cog_cost,
                                    ascii_text(&up.description)
                                ),
                                if cogs >= up.cog_cost {
                                    BtnVariant::Buy
                                } else {
                                    BtnVariant::Disabled
                                },
                                11.5,
                                9.0,
                                5.0,
                            );
                        }
                    }
                    let reroll_cost = get_robo_reroll_cost(catalog, Some(run));
                    sec.spawn(Node {
                        column_gap: Val::Px(6.0),
                        ..default()
                    })
                    .with_children(|r_btns| {
                        spawn_action_button(
                            r_btns,
                            UiAction::RerollRoboUpgrades,
                            format!("Reroll ({reroll_cost} Cogs)"),
                            if cogs >= reroll_cost {
                                BtnVariant::Info
                            } else {
                                BtnVariant::Disabled
                            },
                            11.5,
                            9.0,
                            5.0,
                        );
                        spawn_action_button(
                            r_btns,
                            UiAction::SkipRoboUpgrade,
                            "Skip & Next Round",
                            BtnVariant::Ghost,
                            11.5,
                            9.0,
                            5.0,
                        );
                    });
                }
                spawn_action_button(
                    sec,
                    UiAction::AbandonRoboChallenge,
                    "Abandon Run & Keep Cogs",
                    BtnVariant::Danger,
                    11.5,
                    9.0,
                    5.0,
                );
            } else {
                spawn_action_button(
                    sec,
                    UiAction::StartRoboChallenge,
                    "Start Robo Challenge (1 Pass)",
                    if enough_bees && passes >= 1 {
                        BtnVariant::Primary
                    } else {
                        BtnVariant::Disabled
                    },
                    12.5,
                    12.0,
                    6.0,
                );
            }
        },
    );

    shop_section(parent, "Drives & Digital Bee", |sec| {
        for offer in &catalog.robo.robo_drive_offers {
            let owned = get_item_count(catalog, save, ItemId::from(offer.item_id));
            let unlocked = best_round >= offer.min_best_round;
            shop_item_row(
                sec,
                &format!(
                    "{} (Owned: {owned})",
                    item_name_ascii(catalog, ItemId::from(offer.item_id))
                ),
                &format!(
                    "Req Best Round {} | {}",
                    offer.min_best_round,
                    ascii_text(&offer.description)
                ),
                UiPalette::ACCENT_BLUE,
                false,
                false,
                format!("Buy {} Cogs", offer.cog_cost),
                unlocked && cogs >= offer.cog_cost,
                UiAction::BuyRoboDrive(offer.item_id),
            );
        }

        let digital_bonuses = get_digital_drive_bonuses(catalog, Some(save));
        let req = catalog.robo.digital_bee_unlock_requirement;
        let digital_label = ascii_text(get_digital_bee_label(catalog));
        if !digital_bonuses.has_digital_bee {
            let glitched = get_item_count(catalog, save, ItemId::GlitchedDrive);
            let can_unlock = best_round >= req.min_best_round
                && cogs >= req.cog_cost
                && glitched >= req.glitched_drive_cost;
            spawn_action_button(
                sec,
                UiAction::UnlockDigitalBee,
                format!(
                    "Unlock/Place {digital_label} (Round {}+, {} Cogs, {} Glitched Drive)",
                    req.min_best_round, req.cog_cost, req.glitched_drive_cost
                ),
                if can_unlock {
                    BtnVariant::Buy
                } else {
                    BtnVariant::Disabled
                },
                12.0,
                10.0,
                6.0,
            );
        } else {
            spawn_label(
                sec,
                format!(
                    "{digital_label} Active! (+{:.0}% All Pollen | +{:.0}% Atk | +{:.1}% Crit | +{:.1}% Instant)",
                    digital_bonuses.pollen_bonus * 100.0,
                    digital_bonuses.attack_bonus * 100.0,
                    digital_bonuses.crit_chance_bonus * 100.0,
                    digital_bonuses.instant_convert_ratio * 100.0
                ),
                12.0,
                UiPalette::ACCENT_MYTHIC,
            );
            sec.spawn(Node {
                flex_wrap: FlexWrap::Wrap,
                column_gap: Val::Px(6.0),
                row_gap: Val::Px(6.0),
                ..default()
            })
            .with_children(|d_row| {
                for drive_id in [
                    DriveItemId::RedDrive,
                    DriveItemId::BlueDrive,
                    DriveItemId::WhiteDrive,
                    DriveItemId::GlitchedDrive,
                ] {
                    let owned = get_item_count(catalog, save, ItemId::from(drive_id));
                    spawn_action_button(
                        d_row,
                        UiAction::EnhanceDigitalBee(drive_id),
                        format!(
                            "Feed {} ({owned})",
                            item_name_ascii(catalog, ItemId::from(drive_id))
                        ),
                        if owned >= 1 {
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
