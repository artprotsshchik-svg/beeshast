//! Модальные окна Bevy UI: вылупление яйца, блендер, Ветреное святилище, дроп амулета босса и Memory Match.

use bevy::picking::hover::Hovered;
use bevy::prelude::*;
use bevy::ui_widgets::Button as UiButton;
use roymed_core::catalog::GameCatalog;
use roymed_core::logic::{
    can_craft_recipe, format_amulet_bonuses_summary, get_active_field_winds_list,
    get_blender_speed_multiplier, get_blender_speedup_ticket_cost, get_item_count,
    get_wind_shrine_cooldown_remaining_sec, get_wind_shrine_favor_title, get_windy_taming_chance,
    has_windy_bee_unlocked_or_owned, is_blender_ready, is_wind_shrine_unlocked,
};
use roymed_core::types::{
    BossAmuletDropOffer, EggHatchResult, GameSaveState, HudSnapshot, ItemId, MemoryMatchCurrency,
    MemoryMatchRewardItemId, RarityTier,
};

use crate::theme::parse_theme_color_or;

use super::common::{
    amulet_kind_ascii, ascii_text, field_id_ascii, format_ascii_num, format_cooldown_ascii,
    item_name_ascii, now_epoch_ms, spawn_action_button, spawn_badge, spawn_label,
    spawn_progress_bar, BtnVariant, ButtonBaseBg, UiPalette,
};
use super::{MemoryMatchSession, UiAction, UiScrollContainer};

fn spawn_modal_shell<F>(
    root: &mut ChildSpawnerCommands,
    max_width: f32,
    max_height_pct: f32,
    border_color: Color,
    build: F,
) where
    F: FnOnce(&mut ChildSpawnerCommands),
{
    root.spawn((
        Node {
            position_type: PositionType::Absolute,
            left: Val::Px(0.0),
            top: Val::Px(0.0),
            width: Val::Percent(100.0),
            height: Val::Percent(100.0),
            align_items: AlignItems::Center,
            justify_content: JustifyContent::Center,
            padding: UiRect::all(Val::Px(18.0)),
            ..default()
        },
        BackgroundColor(UiPalette::BACKDROP),
        ZIndex(80),
    ))
    .with_children(|overlay| {
        overlay
            .spawn((
                Node {
                    width: Val::Px(max_width),
                    max_width: Val::Percent(96.0),
                    max_height: Val::Percent(max_height_pct),
                    flex_direction: FlexDirection::Column,
                    padding: UiRect::all(Val::Px(18.0)),
                    row_gap: Val::Px(12.0),
                    border: UiRect::new(Val::Px(2.0), Val::Px(2.0), Val::Px(2.0), Val::Px(4.0)),
                    border_radius: BorderRadius::all(Val::Px(14.0)),
                    overflow: Overflow::clip(),
                    ..default()
                },
                BackgroundColor(UiPalette::PANEL_BG),
                BorderColor::all(border_color),
            ))
            .with_children(build);
    });
}

fn rarity_accent(rarity: RarityTier) -> Color {
    match rarity {
        RarityTier::Common => Color::srgb_u8(0x94, 0xA3, 0xB8),
        RarityTier::Rare => UiPalette::ACCENT_BLUE,
        RarityTier::Epic => Color::srgb_u8(0xC0, 0x84, 0xFC),
        RarityTier::Legendary => UiPalette::ACCENT_GOLD,
        RarityTier::Mythic => UiPalette::ACCENT_MYTHIC,
        RarityTier::Event => UiPalette::ACCENT_GREEN,
    }
}

/// Модальное окно вылупления яйца пчелы (`EggHatchModal`).
pub fn spawn_egg_hatch_modal(
    root: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    hatch: &EggHatchResult,
) {
    let accent = rarity_accent(hatch.species.rarity);
    let egg_name = catalog
        .egg_by_id
        .get(&hatch.egg_id)
        .map(|e| ascii_text(&e.name))
        .unwrap_or_else(|| format!("{:?}", hatch.egg_id));
    let gifted = hatch.bee.gifted == Some(true);

    spawn_modal_shell(root, 460.0, 90.0, accent, |card| {
        card.spawn(Node {
            width: Val::Percent(100.0),
            justify_content: JustifyContent::SpaceBetween,
            align_items: AlignItems::Center,
            ..default()
        })
        .with_children(|hdr| {
            spawn_label(
                hdr,
                format!("Egg Hatched: {egg_name}"),
                13.0,
                UiPalette::TEXT_MUTED,
            );
            spawn_action_button(
                hdr,
                UiAction::CloseEggHatchModal,
                "X",
                BtnVariant::Ghost,
                12.0,
                8.0,
                4.0,
            );
        });

        card.spawn((
            Node {
                flex_direction: FlexDirection::Column,
                padding: UiRect::all(Val::Px(14.0)),
                row_gap: Val::Px(8.0),
                border: UiRect::all(Val::Px(2.0)),
                border_radius: BorderRadius::all(Val::Px(10.0)),
                ..default()
            },
            BackgroundColor(UiPalette::CARD_BG),
            BorderColor::all(accent),
        ))
        .with_children(|hero| {
            hero.spawn(Node {
                flex_wrap: FlexWrap::Wrap,
                column_gap: Val::Px(8.0),
                row_gap: Val::Px(6.0),
                align_items: AlignItems::Center,
                ..default()
            })
            .with_children(|row| {
                spawn_label(row, ascii_text(&hatch.species.name), 22.0, accent);
                spawn_badge(
                    row,
                    ascii_text(&hatch.species.rarity_label),
                    UiPalette::CARD_SUBTLE,
                    accent,
                    accent,
                    11.0,
                );
                spawn_badge(
                    row,
                    ascii_text(&hatch.species.color_label),
                    UiPalette::CARD_SUBTLE,
                    UiPalette::BORDER_WOOD,
                    UiPalette::TEXT,
                    11.0,
                );
                if gifted {
                    spawn_badge(
                        row,
                        "GIFTED",
                        UiPalette::CARD_GOLD,
                        UiPalette::BORDER_GOLD,
                        UiPalette::ACCENT_GOLD,
                        11.0,
                    );
                }
            });

            spawn_label(
                hero,
                ascii_text(&hatch.species.description),
                12.0,
                UiPalette::TEXT_MUTED,
            );

            spawn_label(
                hero,
                format!(
                    "Gather: {:.0} | Speed: {:.0} | Cooldown: {:.1}s | Slot: #{}",
                    hatch.species.gather_amount,
                    hatch.species.gather_speed,
                    hatch.species.ability_cooldown,
                    hatch.bee.hive_slot.map(|s| s + 1).unwrap_or(1)
                ),
                12.0,
                UiPalette::TEXT,
            );
        });

        card.spawn((
            Node {
                flex_direction: FlexDirection::Column,
                padding: UiRect::all(Val::Px(10.0)),
                row_gap: Val::Px(4.0),
                border: UiRect::all(Val::Px(1.5)),
                border_radius: BorderRadius::all(Val::Px(8.0)),
                ..default()
            },
            BackgroundColor(UiPalette::CARD_SUBTLE),
            BorderColor::all(UiPalette::BORDER_WOOD),
        ))
        .with_children(|box_node| {
            spawn_label(
                box_node,
                format!("Ability: {}", ascii_text(&hatch.species.ability_name)),
                13.0,
                UiPalette::ACCENT_GOLD,
            );
            spawn_label(
                box_node,
                ascii_text(&hatch.species.ability_desc),
                11.5,
                UiPalette::TEXT_MUTED,
            );
            spawn_label(
                box_node,
                format!(
                    "Gifted Bonus{}: {}",
                    if gifted { " (ACTIVE)" } else { "" },
                    ascii_text(&hatch.species.gifted_bonus_desc)
                ),
                11.5,
                if gifted {
                    UiPalette::ACCENT_GREEN
                } else {
                    UiPalette::TEXT_MUTED
                },
            );
            if let Some(ref rep) = hatch.replaced_uid {
                spawn_label(
                    box_node,
                    format!("Replaced previous bee in slot ({rep})."),
                    11.0,
                    UiPalette::ACCENT_BLUE,
                );
            }
        });

        card.spawn(Node {
            width: Val::Percent(100.0),
            justify_content: JustifyContent::Center,
            ..default()
        })
        .with_children(|foot| {
            spawn_action_button(
                foot,
                UiAction::CloseEggHatchModal,
                "Awesome!",
                BtnVariant::Primary,
                14.0,
                26.0,
                8.0,
            );
        });
    });
}

/// Модальное окно блендера (`BlenderModal`).
pub fn spawn_blender_modal(
    root: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
    snap: Option<&HudSnapshot>,
) {
    let honey = snap.map(|s| s.honey).unwrap_or(save.honey);
    let tickets = snap.map(|s| s.tickets).unwrap_or(save.tickets);
    let speed_mult = get_blender_speed_multiplier(save);

    spawn_modal_shell(root, 720.0, 90.0, UiPalette::BORDER_GOLD, |modal| {
        // Заголовок
        modal
            .spawn(Node {
                width: Val::Percent(100.0),
                justify_content: JustifyContent::SpaceBetween,
                align_items: AlignItems::Center,
                ..default()
            })
            .with_children(|hdr| {
                hdr.spawn(Node {
                    flex_direction: FlexDirection::Column,
                    row_gap: Val::Px(2.0),
                    ..default()
                })
                .with_children(|title| {
                    spawn_label(title, "BLENDER WORKSHOP", 18.0, UiPalette::ACCENT_GOLD);
                    spawn_label(
                        title,
                        format!(
                            "Honey: {} | Tickets: {} | Speed: {:.2}x (from unique gifted bees)",
                            format_ascii_num(honey),
                            format_ascii_num(tickets),
                            speed_mult
                        ),
                        12.0,
                        UiPalette::TEXT_MUTED,
                    );
                });
                spawn_action_button(
                    hdr,
                    UiAction::CloseBlenderModal,
                    "Close [Esc]",
                    BtnVariant::Ghost,
                    12.0,
                    12.0,
                    6.0,
                );
            });

        // Текущая очередь крафта
        modal
            .spawn((
                Node {
                    flex_direction: FlexDirection::Column,
                    padding: UiRect::all(Val::Px(12.0)),
                    row_gap: Val::Px(8.0),
                    border: UiRect::all(Val::Px(2.0)),
                    border_radius: BorderRadius::all(Val::Px(10.0)),
                    ..default()
                },
                BackgroundColor(if save.blender_queue.is_some() {
                    UiPalette::CARD_GOLD
                } else {
                    UiPalette::CARD_SUBTLE
                }),
                BorderColor::all(if is_blender_ready(save.blender_queue.as_ref()) {
                    UiPalette::BORDER_GREEN
                } else {
                    UiPalette::BORDER_WOOD
                }),
            ))
            .with_children(|qbox| {
                if let Some(job) = save.blender_queue.as_ref() {
                    let ready = is_blender_ready(Some(job));
                    let ratio = if job.duration_sec > 0.0 {
                        (job.progress_sec / job.duration_sec).clamp(0.0, 1.0) as f32
                    } else {
                        1.0
                    };
                    let (out_name, total_out) = catalog
                        .blender_recipe_by_id
                        .get(&job.recipe_id)
                        .map(|r| {
                            (
                                item_name_ascii(catalog, r.output_item_id),
                                r.output_count.saturating_mul(job.count),
                            )
                        })
                        .unwrap_or_else(|| (format!("{:?}", job.recipe_id), job.count));
                    let rem_real_sec =
                        ((job.duration_sec - job.progress_sec).max(0.0)) / speed_mult.max(1.0);
                    let speedup_cost =
                        get_blender_speedup_ticket_cost(Some(job), speed_mult);

                    qbox.spawn(Node {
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
                                "Crafting: {out_name} x{total_out} ({})",
                                if ready {
                                    "READY!".to_string()
                                } else {
                                    format!("{} left", format_cooldown_ascii(rem_real_sec))
                                }
                            ),
                            13.5,
                            if ready {
                                UiPalette::ACCENT_GREEN
                            } else {
                                UiPalette::ACCENT_GOLD
                            },
                        );
                        if ready {
                            spawn_action_button(
                                row,
                                UiAction::CollectBlenderCraft,
                                "Collect Craft",
                                BtnVariant::Primary,
                                12.5,
                                14.0,
                                6.0,
                            );
                        } else {
                            let can_speed = tickets >= speedup_cost;
                            spawn_action_button(
                                row,
                                UiAction::SpeedUpBlender,
                                format!("Finish Now ({} T)", format_ascii_num(speedup_cost)),
                                if can_speed {
                                    BtnVariant::Buy
                                } else {
                                    BtnVariant::Disabled
                                },
                                12.0,
                                12.0,
                                6.0,
                            );
                        }
                    });

                    spawn_progress_bar(
                        qbox,
                        ratio,
                        10.0,
                        if ready {
                            UiPalette::ACCENT_GREEN
                        } else {
                            UiPalette::ACCENT_GOLD
                        },
                        UiPalette::PANEL_HEADER,
                    );
                } else {
                    spawn_label(
                        qbox,
                        "Blender Queue: Idle - select a recipe below to start crafting.",
                        12.5,
                        UiPalette::TEXT_MUTED,
                    );
                }
            });

        // Полоса ключевых материалов
        const KEY_MATS: &[ItemId] = &[
            ItemId::RoyalJelly,
            ItemId::Strawberry,
            ItemId::Blueberry,
            ItemId::Pineapple,
            ItemId::SunflowerSeed,
            ItemId::Gumdrops,
            ItemId::MoonCharm,
            ItemId::Oil,
            ItemId::Enzymes,
            ItemId::RedExtract,
            ItemId::BlueExtract,
            ItemId::Glue,
            ItemId::Glitter,
        ];
        modal
            .spawn(Node {
                flex_wrap: FlexWrap::Wrap,
                column_gap: Val::Px(6.0),
                row_gap: Val::Px(6.0),
                ..default()
            })
            .with_children(|mats| {
                for &mat_id in KEY_MATS {
                    let count = get_item_count(catalog, save, mat_id);
                    spawn_badge(
                        mats,
                        format!("{}: {}", item_name_ascii(catalog, mat_id), count),
                        UiPalette::CARD_SUBTLE,
                        UiPalette::BORDER_WOOD,
                        if count > 0 {
                            UiPalette::TEXT
                        } else {
                            UiPalette::TEXT_MUTED
                        },
                        10.5,
                    );
                }
            });

        // Прокручиваемый список рецептов
        modal
            .spawn((
                UiScrollContainer,
                ScrollPosition::default(),
                Node {
                    width: Val::Percent(100.0),
                    height: Val::Px(370.0),
                    flex_direction: FlexDirection::Column,
                    row_gap: Val::Px(8.0),
                    overflow: Overflow::scroll_y(),
                    padding: UiRect::right(Val::Px(6.0)),
                    ..default()
                },
            ))
            .with_children(|list| {
                for recipe in &catalog.planters.blender_recipes {
                    let out_name = item_name_ascii(catalog, recipe.output_item_id);
                    let owned_out = get_item_count(catalog, save, recipe.output_item_id);
                    let idle = save.blender_queue.is_none();
                    let can1 = idle && can_craft_recipe(catalog, save, recipe.id, 1);
                    let can3 = idle && can_craft_recipe(catalog, save, recipe.id, 3);
                    let can5 = idle && can_craft_recipe(catalog, save, recipe.id, 5);

                    let ing_str = recipe
                        .ingredients
                        .iter()
                        .map(|(&ing_id, &req)| {
                            let have = get_item_count(catalog, save, ing_id);
                            format!("{} {}/{}", item_name_ascii(catalog, ing_id), have, req)
                        })
                        .collect::<Vec<_>>()
                        .join(" | ");

                    list.spawn((
                        Node {
                            flex_direction: FlexDirection::Column,
                            padding: UiRect::all(Val::Px(10.0)),
                            row_gap: Val::Px(6.0),
                            border: UiRect::all(Val::Px(1.5)),
                            border_radius: BorderRadius::all(Val::Px(8.0)),
                            ..default()
                        },
                        BackgroundColor(UiPalette::CARD_BG),
                        BorderColor::all(if can1 {
                            UiPalette::BORDER_GOLD
                        } else {
                            UiPalette::BORDER_WOOD
                        }),
                    ))
                    .with_children(|row| {
                        row.spawn(Node {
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
                                    "{out_name} x{} (Owned: {owned_out})",
                                    recipe.output_count
                                ),
                                14.0,
                                UiPalette::TEXT,
                            );
                            spawn_label(
                                top,
                                format!(
                                    "{} H | {}",
                                    format_ascii_num(recipe.honey_cost),
                                    format_cooldown_ascii(recipe.duration_sec / speed_mult.max(1.0))
                                ),
                                12.0,
                                UiPalette::ACCENT_GOLD,
                            );
                        });

                        spawn_label(
                            row,
                            ascii_text(&recipe.description),
                            11.5,
                            UiPalette::TEXT_MUTED,
                        );
                        spawn_label(
                            row,
                            format!("Ingredients: {ing_str}"),
                            11.0,
                            UiPalette::ACCENT_BLUE,
                        );

                        row.spawn(Node {
                            column_gap: Val::Px(6.0),
                            flex_wrap: FlexWrap::Wrap,
                            ..default()
                        })
                        .with_children(|btns| {
                            spawn_action_button(
                                btns,
                                UiAction::StartBlenderCraft(recipe.id, 1),
                                "Craft x1",
                                if can1 {
                                    BtnVariant::Buy
                                } else {
                                    BtnVariant::Disabled
                                },
                                11.5,
                                10.0,
                                5.0,
                            );
                            spawn_action_button(
                                btns,
                                UiAction::StartBlenderCraft(recipe.id, 3),
                                "x3",
                                if can3 {
                                    BtnVariant::Primary
                                } else {
                                    BtnVariant::Disabled
                                },
                                11.5,
                                10.0,
                                5.0,
                            );
                            spawn_action_button(
                                btns,
                                UiAction::StartBlenderCraft(recipe.id, 5),
                                "x5",
                                if can5 {
                                    BtnVariant::Info
                                } else {
                                    BtnVariant::Disabled
                                },
                                11.5,
                                10.0,
                                5.0,
                            );
                        });
                    });
                }
            });
    });
}

/// Модальное окно Ветреного святилища (`WindShrineModal`).
pub fn spawn_wind_shrine_modal(
    root: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    save: &GameSaveState,
) {
    let now_ms = now_epoch_ms();
    let unlocked = is_wind_shrine_unlocked(catalog, save);
    let favor = save.wind_shrine.as_ref().map(|w| w.favor).unwrap_or(0.0);
    let donations = save
        .wind_shrine
        .as_ref()
        .map(|w| w.total_donations)
        .unwrap_or(0);
    let vials = save
        .wind_shrine
        .as_ref()
        .map(|w| w.cloud_vials_donated)
        .unwrap_or(0);
    let favor_title = get_wind_shrine_favor_title(catalog, favor);
    let favor_col = parse_theme_color_or(favor_title.color, UiPalette::ACCENT_BLUE);
    let cd_sec = get_wind_shrine_cooldown_remaining_sec(catalog, save, now_ms);
    let has_windy = has_windy_bee_unlocked_or_owned(save);
    let tame_chance = get_windy_taming_chance(catalog, save);
    let winds = get_active_field_winds_list(catalog, Some(save), now_ms);

    spawn_modal_shell(root, 720.0, 90.0, UiPalette::BORDER_BLUE, |modal| {
        modal
            .spawn(Node {
                width: Val::Percent(100.0),
                justify_content: JustifyContent::SpaceBetween,
                align_items: AlignItems::Center,
                ..default()
            })
            .with_children(|hdr| {
                hdr.spawn(Node {
                    flex_direction: FlexDirection::Column,
                    row_gap: Val::Px(2.0),
                    ..default()
                })
                .with_children(|title| {
                    spawn_label(title, "WIND SHRINE", 18.0, UiPalette::ACCENT_BLUE);
                    spawn_label(
                        title,
                        format!(
                            "Spirit Rank: {} | Favor: {} | Donations: {} | Cloud Vials: {}",
                            ascii_text(favor_title.title),
                            format_ascii_num(favor),
                            donations,
                            vials
                        ),
                        12.0,
                        favor_col,
                    );
                });
                spawn_action_button(
                    hdr,
                    UiAction::CloseWindShrineModal,
                    "Close [Esc]",
                    BtnVariant::Ghost,
                    12.0,
                    12.0,
                    6.0,
                );
            });

        // Статус святилища и шанс Windy Bee
        modal
            .spawn((
                Node {
                    flex_direction: FlexDirection::Column,
                    padding: UiRect::all(Val::Px(10.0)),
                    row_gap: Val::Px(6.0),
                    border: UiRect::all(Val::Px(1.5)),
                    border_radius: BorderRadius::all(Val::Px(8.0)),
                    ..default()
                },
                BackgroundColor(UiPalette::CARD_INFO),
                BorderColor::all(UiPalette::BORDER_BLUE),
            ))
            .with_children(|status| {
                if !unlocked {
                    spawn_label(
                        status,
                        format!(
                            "Locked: requires {} bees in hive (you have {}).",
                            catalog.wind_shrine.wind_shrine_required_bees,
                            save.bees.len()
                        ),
                        12.5,
                        UiPalette::ACCENT_RED,
                    );
                } else if cd_sec > 0.0 {
                    spawn_label(
                        status,
                        format!("Shrine Cooldown: {} remaining.", format_cooldown_ascii(cd_sec)),
                        12.5,
                        UiPalette::ACCENT_GOLD,
                    );
                } else {
                    spawn_label(
                        status,
                        "Ready for an offering! Donate items to summon Field Winds and earn Spirit Favor.",
                        12.5,
                        UiPalette::ACCENT_GREEN,
                    );
                }

                let windy_txt = if has_windy {
                    "Windy Bee: Already Tamed!".to_string()
                } else {
                    format!(
                        "Windy Bee Taming Chance (with Cloud Vial): {:.1}%",
                        tame_chance * 100.0
                    )
                };
                spawn_label(
                    status,
                    windy_txt,
                    12.0,
                    if has_windy {
                        UiPalette::ACCENT_GREEN
                    } else {
                        UiPalette::TEXT
                    },
                );

                if !winds.is_empty() {
                    let wind_str = winds
                        .iter()
                        .map(|w| {
                            format!(
                                "{} x{} (+{}% / {})",
                                ascii_text(&w.field_name),
                                w.stacks,
                                format_ascii_num(w.pollen_bonus_pct),
                                format_cooldown_ascii(w.remaining_sec)
                            )
                        })
                        .collect::<Vec<_>>()
                        .join(" | ");
                    spawn_label(
                        status,
                        format!("Active Winds: {wind_str}"),
                        11.5,
                        UiPalette::ACCENT_BLUE,
                    );
                }

                if let Some(last) = save.wind_shrine.as_ref().and_then(|w| w.last_result.as_ref()) {
                    let granted = last
                        .winds_granted
                        .iter()
                        .map(|g| format!("{} x{}", field_id_ascii(g.field_id), g.stacks))
                        .collect::<Vec<_>>()
                        .join(", ");
                    spawn_label(
                        status,
                        format!("Spirit: \"{}\"", ascii_text(&last.spirit_message)),
                        11.5,
                        UiPalette::ACCENT_GOLD,
                    );
                    if let Some(ref loot) = last.bonus_loot_label {
                        spawn_label(
                            status,
                            format!(
                                "Last Offering ({} x{}): {} | Winds: {}",
                                item_name_ascii(catalog, last.item_id),
                                last.amount,
                                ascii_text(loot),
                                granted
                            ),
                            11.0,
                            UiPalette::TEXT_MUTED,
                        );
                    }
                }
            });

        // Список пожертвований
        modal
            .spawn((
                UiScrollContainer,
                ScrollPosition::default(),
                Node {
                    width: Val::Percent(100.0),
                    height: Val::Px(330.0),
                    flex_direction: FlexDirection::Column,
                    row_gap: Val::Px(8.0),
                    overflow: Overflow::scroll_y(),
                    padding: UiRect::right(Val::Px(6.0)),
                    ..default()
                },
            ))
            .with_children(|list| {
                for off in &catalog.wind_shrine.shrine_offerings {
                    let owned = get_item_count(catalog, save, off.item_id);
                    let max_amt = (owned.min(off.max_per_donation as u64)).max(1) as u32;
                    let can_donate = unlocked && cd_sec <= 0.0 && owned >= 1;
                    let can_multi = can_donate && owned > 1 && off.max_per_donation > 1;

                    list.spawn((
                        Node {
                            flex_direction: FlexDirection::Column,
                            padding: UiRect::all(Val::Px(10.0)),
                            row_gap: Val::Px(5.0),
                            border: UiRect::all(Val::Px(1.5)),
                            border_radius: BorderRadius::all(Val::Px(8.0)),
                            ..default()
                        },
                        BackgroundColor(UiPalette::CARD_BG),
                        BorderColor::all(if can_donate {
                            UiPalette::BORDER_BLUE
                        } else {
                            UiPalette::BORDER_WOOD
                        }),
                    ))
                    .with_children(|row| {
                        row.spawn(Node {
                            width: Val::Percent(100.0),
                            justify_content: JustifyContent::SpaceBetween,
                            align_items: AlignItems::Center,
                            flex_wrap: FlexWrap::Wrap,
                            ..default()
                        })
                        .with_children(|top| {
                            spawn_label(
                                top,
                                format!(
                                    "{} (Owned: {})",
                                    item_name_ascii(catalog, off.item_id),
                                    owned
                                ),
                                13.5,
                                UiPalette::TEXT,
                            );
                            spawn_label(
                                top,
                                format!(
                                    "Wind Tier {} | +{} Favor/ea (max {})",
                                    off.wind_tier,
                                    format_ascii_num(off.favor_per_unit),
                                    off.max_per_donation
                                ),
                                11.5,
                                UiPalette::ACCENT_BLUE,
                            );
                        });

                        spawn_label(
                            row,
                            ascii_text(&off.note),
                            11.5,
                            UiPalette::TEXT_MUTED,
                        );

                        row.spawn(Node {
                            column_gap: Val::Px(6.0),
                            ..default()
                        })
                        .with_children(|btns| {
                            spawn_action_button(
                                btns,
                                UiAction::DonateWindShrine(off.item_id, 1),
                                "Donate x1",
                                if can_donate {
                                    BtnVariant::Info
                                } else {
                                    BtnVariant::Disabled
                                },
                                11.5,
                                10.0,
                                5.0,
                            );
                            if off.max_per_donation > 1 {
                                spawn_action_button(
                                    btns,
                                    UiAction::DonateWindShrine(off.item_id, max_amt),
                                    format!("Donate Max (x{max_amt})"),
                                    if can_multi {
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
                    });
                }
            });
    });
}

/// Модальное окно сравнения выбитого амулета босса (`AmuletDropModal`).
pub fn spawn_amulet_drop_modal(
    root: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    offer: &BossAmuletDropOffer,
) {
    let accent = parse_theme_color_or(&offer.color, UiPalette::BORDER_GOLD);
    let kind_name = catalog
        .amulets
        .amulet_meta
        .get(&offer.kind)
        .map(|m| ascii_text(&m.name))
        .unwrap_or_else(|| amulet_kind_ascii(offer.kind).to_string());

    spawn_modal_shell(root, 640.0, 90.0, accent, |modal| {
        spawn_label(
            modal,
            format!(
                "AMULET DROP - {} (Lv.{})",
                ascii_text(&offer.boss_name),
                offer.boss_level
            ),
            17.0,
            accent,
        );
        spawn_label(modal, kind_name, 13.5, UiPalette::TEXT_MUTED);

        // Две карточки сравнения: New vs Previous
        modal
            .spawn(Node {
                width: Val::Percent(100.0),
                column_gap: Val::Px(12.0),
                flex_wrap: FlexWrap::Wrap,
                row_gap: Val::Px(10.0),
                ..default()
            })
            .with_children(|cols| {
                // Новая находка
                cols.spawn((
                    Node {
                        flex_grow: 1.0,
                        flex_basis: Val::Px(260.0),
                        flex_direction: FlexDirection::Column,
                        padding: UiRect::all(Val::Px(12.0)),
                        row_gap: Val::Px(6.0),
                        border: UiRect::all(Val::Px(2.0)),
                        border_radius: BorderRadius::all(Val::Px(10.0)),
                        ..default()
                    },
                    BackgroundColor(UiPalette::CARD_SUCCESS),
                    BorderColor::all(UiPalette::BORDER_GREEN),
                ))
                .with_children(|card| {
                    spawn_label(
                        card,
                        format!(
                            "NEW: {} (Tier {})",
                            ascii_text(&offer.candidate.tier_name),
                            offer.candidate.tier
                        ),
                        14.0,
                        UiPalette::ACCENT_GREEN,
                    );
                    spawn_label(
                        card,
                        ascii_text(&format_amulet_bonuses_summary(&offer.candidate.bonuses)),
                        12.5,
                        UiPalette::TEXT,
                    );
                });

                // Предыдущий амулет
                cols.spawn((
                    Node {
                        flex_grow: 1.0,
                        flex_basis: Val::Px(260.0),
                        flex_direction: FlexDirection::Column,
                        padding: UiRect::all(Val::Px(12.0)),
                        row_gap: Val::Px(6.0),
                        border: UiRect::all(Val::Px(2.0)),
                        border_radius: BorderRadius::all(Val::Px(10.0)),
                        ..default()
                    },
                    BackgroundColor(UiPalette::CARD_SUBTLE),
                    BorderColor::all(UiPalette::BORDER_WOOD),
                ))
                .with_children(|card| {
                    if let Some(ref prev) = offer.previous {
                        spawn_label(
                            card,
                            format!(
                                "EQUIPPED: {} (Tier {})",
                                ascii_text(&prev.tier_name),
                                prev.tier
                            ),
                            14.0,
                            UiPalette::ACCENT_GOLD,
                        );
                        spawn_label(
                            card,
                            ascii_text(&format_amulet_bonuses_summary(&prev.bonuses)),
                            12.5,
                            UiPalette::TEXT_MUTED,
                        );
                    } else {
                        spawn_label(card, "EQUIPPED: None", 14.0, UiPalette::TEXT_MUTED);
                        spawn_label(
                            card,
                            "No amulet in this slot yet.",
                            12.0,
                            UiPalette::TEXT_MUTED,
                        );
                    }
                });
            });

        // Кнопки выбора
        modal
            .spawn(Node {
                width: Val::Percent(100.0),
                justify_content: JustifyContent::SpaceBetween,
                column_gap: Val::Px(10.0),
                flex_wrap: FlexWrap::Wrap,
                row_gap: Val::Px(8.0),
                ..default()
            })
            .with_children(|foot| {
                spawn_action_button(
                    foot,
                    UiAction::ResolveBossAmulet(true),
                    "Equip New Amulet",
                    BtnVariant::Primary,
                    13.5,
                    16.0,
                    8.0,
                );
                spawn_action_button(
                    foot,
                    UiAction::ResolveBossAmulet(false),
                    format!(
                        "Keep Old (+{} Honey)",
                        format_ascii_num(offer.salvage_honey)
                    ),
                    BtnVariant::Buy,
                    13.5,
                    16.0,
                    8.0,
                );
            });
    });
}

fn memory_reward_short_label(catalog: &GameCatalog, reward: &roymed_core::types::MemoryMatchRewardDef) -> String {
    let amt = reward.amount.max(1.0);
    match reward.item_id {
        MemoryMatchRewardItemId::Currency(MemoryMatchCurrency::Tickets) => {
            format!("+{} Tickets", format_ascii_num(amt))
        }
        MemoryMatchRewardItemId::Currency(MemoryMatchCurrency::Honey) => {
            format!("+{} Honey", format_ascii_num(amt))
        }
        MemoryMatchRewardItemId::Currency(MemoryMatchCurrency::Treats) => {
            format!("+{} Treats", format_ascii_num(amt))
        }
        MemoryMatchRewardItemId::Item(item_id) => {
            format!("{} x{}", item_name_ascii(catalog, item_id), format_ascii_num(amt))
        }
    }
}

/// Модальное окно мини-игры Memory Match (`MemoryMatchModal`).
pub fn spawn_memory_match_modal(
    root: &mut ChildSpawnerCommands,
    catalog: &GameCatalog,
    mm: &MemoryMatchSession,
) {
    let tier = catalog.memory_match_by_id.get(&mm.tier_id);
    let tier_name = tier
        .map(|t| ascii_text(&t.name))
        .unwrap_or_else(|| format!("{:?}", mm.tier_id));
    let accent = tier
        .map(|t| parse_theme_color_or(&t.accent_color, UiPalette::BORDER_GOLD))
        .unwrap_or(UiPalette::BORDER_GOLD);
    let total_pairs = mm.cards.len() / 2;
    let found_pairs = mm.matched.len() / 2;
    let finished = mm.tries_left == 0 || (total_pairs > 0 && found_pairs >= total_pairs);

    spawn_modal_shell(root, 680.0, 92.0, accent, |modal| {
        modal
            .spawn(Node {
                width: Val::Percent(100.0),
                justify_content: JustifyContent::SpaceBetween,
                align_items: AlignItems::Center,
                flex_wrap: FlexWrap::Wrap,
                row_gap: Val::Px(6.0),
                ..default()
            })
            .with_children(|hdr| {
                hdr.spawn(Node {
                    flex_direction: FlexDirection::Column,
                    row_gap: Val::Px(2.0),
                    ..default()
                })
                .with_children(|title| {
                    spawn_label(title, format!("MEMORY MATCH: {tier_name}"), 17.0, accent);
                    spawn_label(
                        title,
                        format!(
                            "Tries Left: {} | Pairs Found: {}/{}",
                            mm.tries_left, found_pairs, total_pairs
                        ),
                        12.5,
                        UiPalette::TEXT_MUTED,
                    );
                });
                spawn_action_button(
                    hdr,
                    UiAction::FinishMemoryMatch,
                    if finished {
                        "Claim & Close"
                    } else {
                        "Finish Early"
                    },
                    if finished {
                        BtnVariant::Primary
                    } else {
                        BtnVariant::Ghost
                    },
                    12.5,
                    14.0,
                    7.0,
                );
            });

        // Сетка карточек
        let cols: u16 = if mm.cards.len() >= 16 { 5 } else { 4 };
        modal
            .spawn(Node {
                display: Display::Grid,
                width: Val::Percent(100.0),
                grid_template_columns: vec![RepeatedGridTrack::flex(cols, 1.0)],
                column_gap: Val::Px(8.0),
                row_gap: Val::Px(8.0),
                ..default()
            })
            .with_children(|grid| {
                for (idx, card) in mm.cards.iter().enumerate() {
                    let is_matched = mm.matched.contains(&idx);
                    let is_flipped = mm.flipped.contains(&idx);
                    let revealed = is_matched || is_flipped || finished;

                    let card_label = if revealed {
                        let lbl = ascii_text(&card.reward.label);
                        if lbl.trim().is_empty() {
                            memory_reward_short_label(catalog, &card.reward)
                        } else {
                            lbl
                        }
                    } else {
                        format!("#{}", idx + 1)
                    };

                    let card_accent = parse_theme_color_or(&card.reward.color, accent);
                    let (bg, border, fg) = if is_matched {
                        (UiPalette::CARD_SUCCESS, UiPalette::BORDER_GREEN, UiPalette::ACCENT_GREEN)
                    } else if is_flipped {
                        (UiPalette::CARD_GOLD, card_accent, UiPalette::TEXT)
                    } else if finished {
                        (UiPalette::CARD_SUBTLE, UiPalette::BORDER_WOOD, UiPalette::TEXT_MUTED)
                    } else {
                        (UiPalette::CARD_BG, UiPalette::BORDER_GOLD, UiPalette::ACCENT_GOLD)
                    };

                    grid.spawn((
                        UiButton,
                        Hovered::default(),
                        ButtonBaseBg(bg),
                        UiAction::FlipMemoryCard(idx),
                        Node {
                            min_height: Val::Px(64.0),
                            padding: UiRect::all(Val::Px(8.0)),
                            align_items: AlignItems::Center,
                            justify_content: JustifyContent::Center,
                            border: UiRect::new(
                                Val::Px(2.0),
                                Val::Px(2.0),
                                Val::Px(2.0),
                                Val::Px(4.0),
                            ),
                            border_radius: BorderRadius::all(Val::Px(8.0)),
                            ..default()
                        },
                        BackgroundColor(bg),
                        BorderColor::all(border),
                    ))
                    .with_children(|cell| {
                        spawn_label(cell, card_label, if revealed { 11.5 } else { 15.0 }, fg);
                    });
                }
            });

        // Список уже выигранных наград
        modal
            .spawn((
                Node {
                    flex_direction: FlexDirection::Column,
                    padding: UiRect::all(Val::Px(10.0)),
                    row_gap: Val::Px(4.0),
                    border: UiRect::all(Val::Px(1.5)),
                    border_radius: BorderRadius::all(Val::Px(8.0)),
                    ..default()
                },
                BackgroundColor(UiPalette::CARD_SUBTLE),
                BorderColor::all(UiPalette::BORDER_WOOD),
            ))
            .with_children(|rew| {
                spawn_label(
                    rew,
                    if mm.rewards.is_empty() {
                        "Matched Rewards: Match identical pairs to win prizes!".to_string()
                    } else {
                        let list = mm
                            .rewards
                            .iter()
                            .map(|r| memory_reward_short_label(catalog, r))
                            .collect::<Vec<_>>()
                            .join(" | ");
                        format!("Matched Rewards ({}): {list}", mm.rewards.len())
                    },
                    12.0,
                    if mm.rewards.is_empty() {
                        UiPalette::TEXT_MUTED
                    } else {
                        UiPalette::ACCENT_GREEN
                    },
                );
            });
    });
}
