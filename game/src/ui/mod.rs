//! Полный Chunky Game UI на `bevy_ui` поверх `roymed_core` (`HudSnapshot`, `GameSaveState`, `GameCatalog`).

pub mod common;
pub mod hud;
pub mod inventory_map_ranks;
pub mod modals;
pub mod screens;
pub mod shop;
pub mod swarm;

use bevy::input::mouse::AccumulatedMouseScroll;
use bevy::picking::hover::Hovered;
use bevy::prelude::*;
use bevy::ui::Pressed;
use bevy::ui_widgets::{Activate, Button as UiButton};
use rand::SeedableRng;
use rand_chacha::ChaCha8Rng;
use roymed_core::catalog::JellyKind;
use roymed_core::logic::{
    apply_memory_match_completion, auto_transform_bee_with_jelly, buy_and_hatch_egg,
    buy_ant_pass, buy_beequip, buy_consumable_with_tickets, buy_hive_slot,
    buy_or_equip_backpack, buy_or_equip_belt, buy_or_equip_boots, buy_or_equip_guard,
    buy_or_equip_mask, buy_or_equip_sprinkler, buy_or_equip_tool, buy_or_place_event_bee,
    buy_planter, buy_robo_drive_offer, buy_robo_pass, buy_special_shop_item, buy_star_treat,
    buy_sticker_with_tickets, buy_treats_pack, buy_wax_item, claim_badge_reward,
    claim_free_ant_pass, claim_free_robo_pass, claim_meta_milestone, collect_blender_craft,
    create_initial_save_state, donate_to_wind_shrine, enhance_digital_bee_with_drive,
    equip_beequip, feed_bee_treats, feed_bitterberry_to_bee, feed_neonberry_to_bee,
    forge_or_reroll_ant_amulet, forge_or_reroll_cog_amulet, forge_or_reroll_king_beetle_amulet,
    forge_or_reroll_moon_amulet, forge_or_reroll_star_amulet, forge_or_reroll_stick_bug_amulet,
    get_hive_slot_map, get_treats_needed_for_next_level, give_bee_star_treat,
    hatch_inventory_egg, mark_all_unlocked_fields_seen, move_bee_to_hive_slot,
    resolve_boss_amulet_drop, speed_up_blender_with_tickets, stack_sticker, start_blender_craft,
    start_memory_match_session, swap_hive_bees, swap_hotbar_slots, assign_hotbar_slot,
    transform_bee_with_jelly, unequip_beequip, unlock_or_place_digital_bee, apply_wax_to_beequip,
    AntPassPayment, BeequipSortBy, BossAmuletDecision, BuyOrPlaceEventBeeOptions,
    EventBeePayment, RoboPassPayment,
};
use roymed_core::types::{
    AmuletKind, AutoJellyPreset, AutoJellyTarget, BackpackId, BadgeId, BeeSpeciesId, BeequipId,
    BeltId, BlenderRecipeId, BootsId, BossAmuletDropOffer, ConsumableItemId, DriveItemId,
    EggHatchResult, EggId, EntityInspectKind, FieldId, GamePhase, GuardId, HotbarAssignableId,
    ItemId, MaskId, MemoryMatchCard, MemoryMatchRewardDef, MemoryMatchTierId, MetaMilestoneId,
    OfflineSummary, PlanterId, PollenColor, RoboUpgradeId, SprinklerId, StickerId, ToolId,
    WaxItemId,
};

use crate::app::{HudSnapshotState, SimEngineResource};
use crate::audio::SoundEngineState;
use crate::render::{EntityInfoHotspot, GameUpdateSet};
use crate::theme::parse_theme_color_or;

use self::common::{ascii_text, now_epoch_ms, save_state_to_disk, ButtonBaseBg, UiPalette};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WorkshopTab {
    Swarm,
    Shop,
    Inventory,
    Map,
    Ranks,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ShopSubtab {
    Gear,
    Equipment,
    Planters,
    Boosts,
    Beequips,
    Stickers,
    Amulets,
    Robo,
}

#[derive(Debug, Clone)]
pub struct MemoryMatchSession {
    pub tier_id: MemoryMatchTierId,
    pub cards: Vec<MemoryMatchCard>,
    pub flipped: Vec<usize>,
    pub matched: Vec<usize>,
    pub rewards: Vec<MemoryMatchRewardDef>,
    pub tries_left: usize,
    pub reveal_timer: f32,
    pub settled: bool,
}

#[derive(Debug, Clone)]
pub struct ActiveBannerToast {
    pub text: String,
    pub subtext: Option<String>,
    pub color: Color,
    pub timer: f32,
}

#[derive(Resource)]
pub struct UiState {
    pub has_saved_progress: bool,
    pub offline_summary: Option<OfflineSummary>,
    pub offline_banner_shown: bool,
    pub active_tab: Option<WorkshopTab>,
    pub shop_subtab: ShopSubtab,
    pub selected_bee_uid: Option<String>,
    pub swap_source_uid: Option<String>,
    pub replace_selected_slot: bool,
    pub auto_jelly_kind: JellyKind,
    pub auto_jelly_preset: AutoJellyPreset,
    pub expanded_pollen_color: Option<PollenColor>,
    pub beequip_sort: BeequipSortBy,
    pub hotbar_assign_item: Option<HotbarAssignableId>,
    pub confirm_reset: bool,
    pub save_notice: Option<String>,
    pub inspector_feedback: Option<String>,
    pub egg_hatch_result: Option<EggHatchResult>,
    pub blender_open: bool,
    pub wind_shrine_open: bool,
    pub boss_amulet_offer: Option<BossAmuletDropOffer>,
    pub memory_match: Option<MemoryMatchSession>,
    pub inspect_entity: Option<(EntityInfoHotspot, EntityInspectKind)>,
    pub banner_toast: Option<ActiveBannerToast>,
    pub rng: ChaCha8Rng,
    pub autosave_timer: f32,
    pub live_refresh_timer: f32,
    pub hud_rebuild_cooldown: f32,
    pub pending_hud_refresh: bool,
    pub saved_drawer_scroll_y: f32,
    pub dirty: bool,
}

impl Default for UiState {
    fn default() -> Self {
        Self {
            has_saved_progress: false,
            offline_summary: None,
            offline_banner_shown: false,
            active_tab: None,
            shop_subtab: ShopSubtab::Gear,
            selected_bee_uid: None,
            swap_source_uid: None,
            replace_selected_slot: false,
            auto_jelly_kind: JellyKind::RoyalJelly,
            auto_jelly_preset: AutoJellyPreset::LegendaryPlus,
            expanded_pollen_color: None,
            beequip_sort: BeequipSortBy::Power,
            hotbar_assign_item: None,
            confirm_reset: false,
            save_notice: None,
            inspector_feedback: None,
            egg_hatch_result: None,
            blender_open: false,
            wind_shrine_open: false,
            boss_amulet_offer: None,
            memory_match: None,
            inspect_entity: None,
            banner_toast: None,
            rng: ChaCha8Rng::seed_from_u64(0xB335_0A7A_1337),
            autosave_timer: 15.0,
            live_refresh_timer: 0.0,
            hud_rebuild_cooldown: 0.0,
            pending_hud_refresh: false,
            saved_drawer_scroll_y: 0.0,
            dirty: true,
        }
    }
}

impl UiState {
    pub fn is_modal_open(&self) -> bool {
        self.egg_hatch_result.is_some()
            || self.blender_open
            || self.wind_shrine_open
            || self.boss_amulet_offer.is_some()
            || self.memory_match.is_some()
    }

    pub fn is_blocking_world(&self, phase: GamePhase) -> bool {
        phase != GamePhase::Playing || self.active_tab.is_some() || self.is_modal_open()
    }

    pub fn mark_dirty(&mut self) {
        self.dirty = true;
    }
}

#[derive(Component)]
pub struct UiRootMarker;

#[derive(Component)]
pub struct UiScrollContainer;

#[derive(Component, Clone)]
pub enum UiAction {
    // Screens & global
    StartGame,
    ResumeGame,
    OpenPause,
    GoToTitle,
    ToggleMute,
    ToggleScreenShake,
    ToggleClickToMove,
    ManualSave,
    AskResetConfirm(bool),
    ConfirmResetProgress,
    ZoomAdjust(f64),
    CloseInspectEntity,

    // Navigation & HUD actions
    ToggleTab(WorkshopTab),
    CloseDrawer,
    SetShopSubtab(ShopSubtab),
    ConvertPollen,
    InteractNearby,
    UseHotbarSlot(usize),

    // Swarm / Hive / Bee Inspector
    SelectBee(Option<String>),
    StartSwapBee(String),
    CancelSwap,
    MoveBeeToSlot(u32),
    ToggleReplaceSelectedSlot,
    BuyHiveSlot,
    BuyAndHatchEgg(EggId),
    HatchInventoryEgg(EggId),
    BuyEventBee(BeeSpeciesId, bool),
    BuyTreatsPackIdx(usize),
    BuyStarTreat,
    FeedBeeTreats(String, u64),
    FeedBeeToNextLevel(String),
    GiveBeeStarTreat(String),
    TransformBeeJelly(String, JellyKind),
    SetAutoJellyKind(JellyKind),
    SetAutoJellyPreset(AutoJellyPreset),
    RunAutoJelly(String),
    FeedNeonberry(String),
    FeedBitterberry(String),
    TogglePollenBreakdownColor(PollenColor),

    // Shop: Gear / Equipment / Planters / Boosts / Beequips / Stickers / Amulets / Robo
    BuyOrEquipTool(ToolId),
    BuyOrEquipBackpack(BackpackId),
    BuyOrEquipSprinkler(SprinklerId),
    BuyOrEquipMask(MaskId),
    BuyOrEquipBoots(BootsId),
    BuyOrEquipBelt(BeltId),
    BuyOrEquipGuard(GuardId),
    BuyPlanter(PlanterId),
    PlantPlanter(PlanterId),
    HarvestPlanter(u32),
    ReclaimPlanter(u32),
    BuyTicketConsumable(ConsumableItemId, i64),
    BuySpecialShopItem(ItemId),
    BuyBeequip(BeequipId),
    BuyWax(WaxItemId),
    SetBeequipSort(BeequipSortBy),
    EquipBeequipOnSelected(String),
    UnequipBeequip(String),
    ApplyWaxToBeequip(String, WaxItemId),
    BuySticker(StickerId),
    StackSticker(StickerId),
    ForgeAmulet(AmuletKind),
    ClaimFreeRoboPass,
    BuyRoboPass(bool),
    StartRoboChallenge,
    BuyRoboUpgrade(RoboUpgradeId),
    SkipRoboUpgrade,
    RerollRoboUpgrades,
    AbandonRoboChallenge,
    BuyRoboDrive(DriveItemId),
    UnlockDigitalBee,
    EnhanceDigitalBee(DriveItemId),

    // Inventory & Hotbar
    UseBoostItem(ItemId),
    PickHotbarAssignItem(Option<HotbarAssignableId>),
    AssignOrSwapHotbarSlot(usize),

    // Map & World Events
    TeleportToHive,
    TeleportToField(FieldId),
    PlantMagicBean,
    StartHoneystorm,
    StartStickBug,
    StartMeteorShower,
    StartGumdropRain,
    ClaimFreeAntPass,
    BuyAntPass(bool),
    StartAntChallenge,
    StartMemoryMatch(MemoryMatchTierId),

    // Ranks / Badges / Milestones
    ClaimBadge(BadgeId),
    ClaimMetaMilestone(MetaMilestoneId),

    // Modals
    CloseEggHatchModal,
    OpenBlenderModal,
    CloseBlenderModal,
    StartBlenderCraft(BlenderRecipeId, u32),
    CollectBlenderCraft,
    SpeedUpBlender,
    OpenWindShrineModal,
    CloseWindShrineModal,
    DonateWindShrine(ItemId, u32),
    ResolveBossAmulet(bool),
    FlipMemoryCard(usize),
    FinishMemoryMatch,
}

pub struct GameUiPlugin;

impl Plugin for GameUiPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<UiState>()
            .add_observer(on_ui_button_activate)
            .add_systems(
                Update,
                (
                    update_button_visuals_system,
                    scroll_ui_system,
                    sync_ui_from_sim_events_system,
                    tick_ui_timers_system,
                    autosave_system,
                    rebuild_ui_when_dirty_system,
                )
                    .chain()
                    .in_set(GameUpdateSet::Camera),
            );
    }
}

fn trigger_offline_banner_if_needed(sim: &mut SimEngineResource, ui: &mut UiState) {
    if ui.offline_banner_shown {
        return;
    }
    let Some(sum) = ui.offline_summary else {
        return;
    };
    ui.offline_banner_shown = true;
    let mins = (sum.elapsed_sec / 60.0).round().max(1.0) as u64;
    let mut parts = vec![format!("offline {mins} min")];
    if sum.ready_planters_count > 0 {
        parts.push(format!("ready planters: {}", sum.ready_planters_count));
    }
    if sum.blender_completed {
        parts.push("blender ready".to_string());
    }
    sim.engine.announce_banner(
        &format!("Welcome back! ({})", parts.join(" | ")),
        Some("#FDE047"),
        None,
    );
}

fn sync_ui_from_sim_events_system(
    mut sim: ResMut<SimEngineResource>,
    mut hud: ResMut<HudSnapshotState>,
    mut ui: ResMut<UiState>,
) {
    if hud.dirty {
        hud.dirty = false;
        ui.pending_hud_refresh = true;
    }

    // Проверяем накопленные UI-события в UiState (если app.rs переслал или через ресурс).
    // Чтобы не терять баннеры из HudSnapshot:
    if let Some(snap) = sim.engine.latest_hud_snapshot().cloned() {
        if let Some(banner) = snap.banner {
            let need_update = ui
                .banner_toast
                .as_ref()
                .is_none_or(|cur| cur.text != ascii_text(&banner.text));
            if need_update {
                ui.banner_toast = Some(ActiveBannerToast {
                    text: ascii_text(&banner.text),
                    subtext: banner.subtext.as_deref().map(ascii_text),
                    color: parse_theme_color_or(&banner.color, UiPalette::ACCENT_GOLD),
                    timer: 2.6,
                });
                ui.dirty = true;
            }
        }
    }

    // Если выбрана пчела в симуляции, синхронизируем выбранную пчелу
    let sim_sel = sim.engine.world().selected_bee_uid.clone();
    if sim_sel.is_some() && sim_sel != ui.selected_bee_uid {
        ui.selected_bee_uid = sim_sel;
        ui.active_tab = Some(WorkshopTab::Swarm);
        ui.dirty = true;
    }

    // Если блендер открылся или святилище открылось через Pending (см. app.rs)
    if sim.engine.world().phase == GamePhase::Playing && !ui.offline_banner_shown {
        trigger_offline_banner_if_needed(&mut sim, &mut ui);
    }
}

/// Обновляет цвет кнопок при наведении/нажатии (`Hovered` / `Pressed`).
fn update_button_visuals_system(
    mut q: Query<(&Hovered, Has<Pressed>, &ButtonBaseBg, &mut BackgroundColor), With<UiButton>>,
) {
    for (hovered, pressed, base, mut bg) in &mut q {
        let target = if pressed {
            base.0.darker(0.12)
        } else if hovered.get() {
            base.0.lighter(0.08)
        } else {
            base.0
        };
        if bg.0 != target {
            bg.0 = target;
        }
    }
}

/// Обрабатывает нажатия на все `UiAction`-кнопки через `Activate`.
fn on_ui_button_activate(
    activate: On<Activate>,
    actions: Query<&UiAction>,
    mut sim: ResMut<SimEngineResource>,
    mut ui: ResMut<UiState>,
    mut sound_state: ResMut<SoundEngineState>,
) {
    let Ok(action) = actions.get(activate.event().entity) else {
        return;
    };

    let catalog = sim.engine.catalog().clone();
    let now_ms = now_epoch_ms();
    sim.engine.set_now_ms(now_ms);
    ui.dirty = true;

    match action.clone() {
        UiAction::StartGame | UiAction::ResumeGame => {
            sim.engine.clear_inputs();
            sim.engine.set_phase(GamePhase::Playing);
            ui.confirm_reset = false;
            ui.save_notice = None;
            trigger_offline_banner_if_needed(&mut sim, &mut ui);
        }
        UiAction::OpenPause => {
            sim.engine.clear_inputs();
            sim.engine.set_phase(GamePhase::Paused);
            ui.confirm_reset = false;
        }
        UiAction::GoToTitle => {
            sim.engine.clear_inputs();
            ui.active_tab = None;
            ui.blender_open = false;
            ui.wind_shrine_open = false;
            ui.confirm_reset = false;
            sim.engine.set_phase(GamePhase::Title);
        }
        UiAction::ToggleMute => {
            sound_state.toggle_muted();
            let muted = sound_state.is_muted();
            sim.engine.mutate_save(|_, s| {
                let mut next = s.clone();
                next.muted = muted;
                next
            });
        }
        UiAction::ToggleScreenShake => {
            sim.engine.mutate_save(|_, s| {
                let mut next = s.clone();
                next.screen_shake = Some(!(s.screen_shake.unwrap_or(true)));
                next
            });
        }
        UiAction::ToggleClickToMove => {
            sim.engine.mutate_save(|_, s| {
                let mut next = s.clone();
                next.click_to_move = Some(!s.click_to_move.unwrap_or(false));
                next
            });
        }
        UiAction::ManualSave => {
            let mut save_copy = sim.engine.save().clone();
            save_copy.last_saved_at_ms = Some(now_ms);
            sim.engine.replace_save_state(save_copy.clone());
            match save_state_to_disk(&catalog, &save_copy, now_ms) {
                Ok(path) => {
                    ui.has_saved_progress = true;
                    ui.save_notice = Some(format!("Saved to {path}"));
                }
                Err(e) => {
                    ui.save_notice = Some(format!("Save warning: {e}"));
                }
            }
        }
        UiAction::AskResetConfirm(confirm) => {
            ui.confirm_reset = confirm;
        }
        UiAction::ConfirmResetProgress => {
            let fresh = create_initial_save_state(&catalog, now_ms);
            sim.engine.replace_save_state(fresh.clone());
            let _ = save_state_to_disk(&catalog, &fresh, now_ms);
                ui.confirm_reset = false;
                ui.active_tab = None;
                ui.selected_bee_uid = None;
                ui.swap_source_uid = None;
                ui.egg_hatch_result = None;
                ui.blender_open = false;
                ui.wind_shrine_open = false;
                ui.boss_amulet_offer = None;
                ui.memory_match = None;
                ui.has_saved_progress = false;
                ui.save_notice = Some("Progress reset.".to_string());
                sim.engine.set_phase(GamePhase::Playing);
            }
            UiAction::ZoomAdjust(delta) => {
                sim.engine.adjust_zoom(delta);
            }
            UiAction::CloseInspectEntity => {
                ui.inspect_entity = None;
            }
            UiAction::ToggleTab(tab) => {
                if ui.active_tab == Some(tab) {
                    ui.active_tab = None;
                } else {
                    ui.active_tab = Some(tab);
                    if tab == WorkshopTab::Map {
                        let next = mark_all_unlocked_fields_seen(&catalog, sim.engine.save());
                        sim.engine.replace_save_state(next);
                    }
                }
                ui.hotbar_assign_item = None;
                ui.saved_drawer_scroll_y = 0.0;
            }
            UiAction::CloseDrawer => {
                ui.active_tab = None;
                ui.hotbar_assign_item = None;
                ui.saved_drawer_scroll_y = 0.0;
            }
            UiAction::SetShopSubtab(sub) => {
                ui.shop_subtab = sub;
                ui.saved_drawer_scroll_y = 0.0;
            }
            UiAction::ConvertPollen => {
                sim.engine.start_conversion();
            }
            UiAction::InteractNearby => {
                sim.engine.interact_nearby();
            }
            UiAction::UseHotbarSlot(slot) => {
                sim.engine.use_hotbar_slot(slot);
            }
            UiAction::SelectBee(uid) => {
                ui.selected_bee_uid = uid.clone();
                ui.inspector_feedback = None;
                sim.engine.set_selected_bee_uid(uid);
            }
            UiAction::StartSwapBee(uid) => {
                if ui.swap_source_uid.as_deref() == Some(uid.as_str()) {
                    ui.swap_source_uid = None;
                } else {
                    ui.swap_source_uid = Some(uid);
                }
            }
            UiAction::CancelSwap => {
                ui.swap_source_uid = None;
            }
            UiAction::MoveBeeToSlot(target_slot) => {
                if let Some(src_uid) = ui.swap_source_uid.clone() {
                    let save_now = sim.engine.save().clone();
                    let slot_map =
                        get_hive_slot_map(&catalog, &save_now.bees, catalog.constants.max_hive_slots);
                    if let Some(Some(dest_bee)) = slot_map.get(target_slot as usize) {
                        if dest_bee.uid != src_uid {
                            let res = swap_hive_bees(&save_now, &src_uid, &dest_bee.uid);
                            if res.ok {
                                sim.engine.replace_save_state(res.state);
                                ui.selected_bee_uid = Some(src_uid);
                            }
                        }
                    } else {
                        let res = move_bee_to_hive_slot(
                            &catalog,
                            &save_now,
                            &src_uid,
                            target_slot as i64,
                        );
                        if res.ok {
                            sim.engine.replace_save_state(res.state);
                            ui.selected_bee_uid = Some(src_uid);
                        }
                    }
                    ui.swap_source_uid = None;
                }
            }
            UiAction::ToggleReplaceSelectedSlot => {
                ui.replace_selected_slot = !ui.replace_selected_slot;
            }
            UiAction::BuyHiveSlot => {
                let res = buy_hive_slot(&catalog, sim.engine.save());
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuyAndHatchEgg(egg_id) => {
                let replace_uid = if ui.replace_selected_slot {
                    ui.selected_bee_uid.clone()
                } else {
                    None
                };
                if let Ok(res) = buy_and_hatch_egg(
                    &catalog,
                    sim.engine.save(),
                    egg_id,
                    replace_uid.as_deref(),
                    None,
                    None,
                    None,
                    now_ms,
                    &mut ui.rng,
                ) {
                    if res.ok {
                        sim.engine.replace_save_state(res.state);
                        if let Some(hatch) = res.hatch_result {
                            ui.selected_bee_uid = Some(hatch.bee.uid.clone());
                            ui.egg_hatch_result = Some(hatch);
                        }
                    }
                }
            }
            UiAction::HatchInventoryEgg(egg_id) => {
                let replace_uid = if ui.replace_selected_slot {
                    ui.selected_bee_uid.clone()
                } else {
                    None
                };
                if let Ok(res) = hatch_inventory_egg(
                    &catalog,
                    sim.engine.save(),
                    egg_id,
                    replace_uid.as_deref(),
                    None,
                    None,
                    None,
                    now_ms,
                    &mut ui.rng,
                ) {
                    if res.ok {
                        sim.engine.replace_save_state(res.state);
                        if let Some(hatch) = res.hatch_result {
                            ui.selected_bee_uid = Some(hatch.bee.uid.clone());
                            ui.egg_hatch_result = Some(hatch);
                        }
                    }
                }
            }
            UiAction::BuyEventBee(species_id, use_alt) => {
                let replace_uid = if ui.replace_selected_slot {
                    ui.selected_bee_uid.as_deref()
                } else {
                    None
                };
                let payment = if use_alt {
                    EventBeePayment::Alt
                } else {
                    EventBeePayment::Tickets
                };
                let res = buy_or_place_event_bee(
                    &catalog,
                    sim.engine.save(),
                    species_id,
                    &BuyOrPlaceEventBeeOptions {
                        replace_uid,
                        payment,
                        now_ms,
                    },
                );
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                    if let Some(bee) = res.bee {
                        ui.selected_bee_uid = Some(bee.uid);
                    }
                }
            }
            UiAction::BuyTreatsPackIdx(idx) => {
                if let Some(pack) = catalog.constants.treat_packs.get(idx) {
                    let res = buy_treats_pack(
                        &catalog,
                        sim.engine.save(),
                        pack.amount as i64,
                        Some(pack.cost),
                    );
                    if res.ok {
                        sim.engine.replace_save_state(res.state);
                    }
                }
            }
            UiAction::BuyStarTreat => {
                let res = buy_star_treat(&catalog, sim.engine.save());
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::FeedBeeTreats(bee_uid, amount) => {
                let res = feed_bee_treats(&catalog, sim.engine.save(), &bee_uid, amount);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::FeedBeeToNextLevel(bee_uid) => {
                let save_now = sim.engine.save().clone();
                if let Some(bee) = save_now.bees.iter().find(|b| b.uid == bee_uid) {
                    let need = get_treats_needed_for_next_level(&catalog, bee);
                    if need > 0 {
                        let res = feed_bee_treats(&catalog, &save_now, &bee_uid, need);
                        if res.ok {
                            sim.engine.replace_save_state(res.state);
                        }
                    }
                }
            }
            UiAction::GiveBeeStarTreat(bee_uid) => {
                let res = give_bee_star_treat(&catalog, sim.engine.save(), &bee_uid);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::TransformBeeJelly(bee_uid, kind) => {
                if let Ok(res) = transform_bee_with_jelly(
                    &catalog,
                    sim.engine.save(),
                    &bee_uid,
                    kind,
                    None,
                    None,
                    None,
                    &mut ui.rng,
                ) {
                    if res.ok {
                        sim.engine.replace_save_state(res.state);
                        if let Some(sp) = res.new_species {
                            let gifted_str = if res.became_gifted == Some(true) {
                                " [GIFTED]"
                            } else {
                                ""
                            };
                            ui.inspector_feedback =
                                Some(format!("Transformed -> {}{}", ascii_text(&sp.name), gifted_str));
                        }
                    }
                }
            }
            UiAction::SetAutoJellyKind(kind) => {
                ui.auto_jelly_kind = kind;
            }
            UiAction::SetAutoJellyPreset(preset) => {
                ui.auto_jelly_preset = preset;
            }
            UiAction::RunAutoJelly(bee_uid) => {
                if let Ok(res) = auto_transform_bee_with_jelly(
                    &catalog,
                    sim.engine.save(),
                    &bee_uid,
                    ui.auto_jelly_kind,
                    AutoJellyTarget::Preset(ui.auto_jelly_preset),
                    50,
                    &mut ui.rng,
                ) {
                    sim.engine.replace_save_state(res.state);
                    let sp_name = res
                        .final_species
                        .map(|s| ascii_text(&s.name))
                        .unwrap_or_else(|| "Bee".to_string());
                    ui.inspector_feedback = Some(if res.matched {
                        format!("Auto-Jelly matched {sp_name} in {} tries!", res.attempts)
                    } else if res.ok {
                        format!("Auto-Jelly: {} tries -> {sp_name}", res.attempts)
                    } else {
                        "Auto-Jelly unavailable".to_string()
                    });
                }
            }
            UiAction::FeedNeonberry(bee_uid) => {
                let res = feed_neonberry_to_bee(&catalog, sim.engine.save(), &bee_uid);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                    ui.inspector_feedback = Some("Fed Neonberry (Radioactive!)".to_string());
                }
            }
            UiAction::FeedBitterberry(bee_uid) => {
                let res = feed_bitterberry_to_bee(
                    &catalog,
                    sim.engine.save(),
                    &bee_uid,
                    None,
                    None,
                    None,
                    &mut ui.rng,
                );
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                    ui.inspector_feedback = Some(if res.mutated {
                        "Mutation unlocked!".to_string()
                    } else {
                        "Fed Bitterberry (+XP)".to_string()
                    });
                }
            }
            UiAction::TogglePollenBreakdownColor(col) => {
                if ui.expanded_pollen_color == Some(col) {
                    ui.expanded_pollen_color = None;
                } else {
                    ui.expanded_pollen_color = Some(col);
                }
            }
            UiAction::BuyOrEquipTool(id) => {
                let res = buy_or_equip_tool(&catalog, sim.engine.save(), id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuyOrEquipBackpack(id) => {
                let res = buy_or_equip_backpack(&catalog, sim.engine.save(), id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuyOrEquipSprinkler(id) => {
                let res = buy_or_equip_sprinkler(&catalog, sim.engine.save(), id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuyOrEquipMask(id) => {
                let res = buy_or_equip_mask(&catalog, sim.engine.save(), id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuyOrEquipBoots(id) => {
                let res = buy_or_equip_boots(&catalog, sim.engine.save(), id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuyOrEquipBelt(id) => {
                let res = buy_or_equip_belt(&catalog, sim.engine.save(), id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuyOrEquipGuard(id) => {
                let res = buy_or_equip_guard(&catalog, sim.engine.save(), id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuyPlanter(id) => {
                let res = buy_planter(&catalog, sim.engine.save(), id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::PlantPlanter(id) => {
                sim.engine.plant_planter_on_current_field(id, None);
            }
            UiAction::HarvestPlanter(slot) => {
                sim.engine.harvest_planter_at_slot(slot);
            }
            UiAction::ReclaimPlanter(slot) => {
                sim.engine.reclaim_planter_at_slot(slot);
            }
            UiAction::BuyTicketConsumable(id, amount) => {
                let res = buy_consumable_with_tickets(&catalog, sim.engine.save(), id, amount);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuySpecialShopItem(id) => {
                let res = buy_special_shop_item(&catalog, sim.engine.save(), id, 1);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuyBeequip(id) => {
                let res = buy_beequip(&catalog, sim.engine.save(), id, now_ms, None, &mut ui.rng);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuyWax(wax_id) => {
                let res = buy_wax_item(&catalog, sim.engine.save(), wax_id, 1);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::SetBeequipSort(sort_by) => {
                ui.beequip_sort = sort_by;
            }
            UiAction::EquipBeequipOnSelected(bq_uid) => {
                if let Some(bee_uid) = ui.selected_bee_uid.clone() {
                    let res = equip_beequip(&catalog, sim.engine.save(), &bq_uid, &bee_uid);
                    if res.ok {
                        sim.engine.replace_save_state(res.state);
                    }
                }
            }
            UiAction::UnequipBeequip(bq_uid) => {
                let res = unequip_beequip(sim.engine.save(), &bq_uid);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::ApplyWaxToBeequip(bq_uid, wax_id) => {
                let res = apply_wax_to_beequip(
                    &catalog,
                    sim.engine.save(),
                    &bq_uid,
                    wax_id,
                    None,
                    None,
                    &mut ui.rng,
                );
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                    ui.inspector_feedback = Some(if res.upgraded {
                        format!("Wax applied! Lv.{} -> Lv.{}", res.old_level, res.new_level)
                    } else if res.reset {
                        "Wax reset beequip level!".to_string()
                    } else {
                        ascii_text(&res.message)
                    });
                }
            }
            UiAction::BuySticker(id) => {
                let res = buy_sticker_with_tickets(&catalog, sim.engine.save(), id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::StackSticker(id) => {
                let res = stack_sticker(&catalog, sim.engine.save(), id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::ForgeAmulet(kind) => {
                let save_now = sim.engine.save();
                let res = match kind {
                    AmuletKind::Star => {
                        forge_or_reroll_star_amulet(&catalog, save_now, None, &mut ui.rng)
                    }
                    AmuletKind::Moon => {
                        forge_or_reroll_moon_amulet(&catalog, save_now, None, None, &mut ui.rng)
                    }
                    AmuletKind::KingBeetle => {
                        forge_or_reroll_king_beetle_amulet(&catalog, save_now, None, &mut ui.rng)
                    }
                    AmuletKind::StickBug => {
                        forge_or_reroll_stick_bug_amulet(&catalog, save_now, None, &mut ui.rng)
                    }
                    AmuletKind::Cog => {
                        forge_or_reroll_cog_amulet(&catalog, save_now, None, None, &mut ui.rng)
                    }
                    AmuletKind::Ant => {
                        forge_or_reroll_ant_amulet(&catalog, save_now, None, None, &mut ui.rng)
                    }
                    AmuletKind::Shell => return,
                };
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::ClaimFreeRoboPass => {
                let res = claim_free_robo_pass(&catalog, sim.engine.save(), now_ms);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuyRoboPass(use_tickets) => {
                let pay = if use_tickets {
                    RoboPassPayment::Tickets
                } else {
                    RoboPassPayment::Honey
                };
                let res = buy_robo_pass(&catalog, sim.engine.save(), pay);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::StartRoboChallenge => {
                if sim.engine.start_robo_challenge() {
                    ui.active_tab = None;
                }
            }
            UiAction::BuyRoboUpgrade(uid) => {
                sim.engine.buy_robo_upgrade_choice(uid);
            }
            UiAction::SkipRoboUpgrade => {
                sim.engine.skip_robo_upgrade_choice();
            }
            UiAction::RerollRoboUpgrades => {
                sim.engine.reroll_robo_upgrade_choices();
            }
            UiAction::AbandonRoboChallenge => {
                sim.engine.abandon_robo_challenge();
            }
            UiAction::BuyRoboDrive(id) => {
                let res = buy_robo_drive_offer(&catalog, sim.engine.save(), id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::UnlockDigitalBee => {
                let replace_uid = if ui.replace_selected_slot {
                    ui.selected_bee_uid.as_deref()
                } else {
                    None
                };
                let res = unlock_or_place_digital_bee(&catalog, sim.engine.save(), replace_uid, now_ms);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                    if let Some(bee) = res.bee {
                        ui.selected_bee_uid = Some(bee.uid);
                    }
                }
            }
            UiAction::EnhanceDigitalBee(drive_id) => {
                let res = enhance_digital_bee_with_drive(&catalog, sim.engine.save(), drive_id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::UseBoostItem(id) => {
                sim.engine.use_inventory_boost(id);
            }
            UiAction::PickHotbarAssignItem(item) => {
                if ui.hotbar_assign_item == item {
                    ui.hotbar_assign_item = None;
                } else {
                    ui.hotbar_assign_item = item;
                }
            }
            UiAction::AssignOrSwapHotbarSlot(slot_idx) => {
                if let Some(item_id) = ui.hotbar_assign_item {
                    let res = assign_hotbar_slot(&catalog, sim.engine.save(), slot_idx, item_id);
                    if res.ok {
                        sim.engine.replace_save_state(res.state);
                    }
                    ui.hotbar_assign_item = None;
                } else if slot_idx > 0 {
                    let res = swap_hotbar_slots(&catalog, sim.engine.save(), slot_idx, slot_idx - 1);
                    if res.ok {
                        sim.engine.replace_save_state(res.state);
                    }
                }
            }
            UiAction::TeleportToHive => {
                if sim.engine.teleport_to_hive() {
                    ui.active_tab = None;
                }
            }
            UiAction::TeleportToField(fid) => {
                if sim.engine.teleport_to_field(fid) {
                    ui.active_tab = None;
                }
            }
            UiAction::PlantMagicBean => {
                if sim.engine.plant_magic_bean_on_current_field() {
                    ui.active_tab = None;
                }
            }
            UiAction::StartHoneystorm => {
                if sim.engine.start_honeystorm_event() {
                    ui.active_tab = None;
                }
            }
            UiAction::StartStickBug => {
                if sim.engine.start_stick_bug_challenge() {
                    ui.active_tab = None;
                }
            }
            UiAction::StartMeteorShower => {
                if sim.engine.start_meteor_shower_event() {
                    ui.active_tab = None;
                }
            }
            UiAction::StartGumdropRain => {
                if sim.engine.start_gumdrop_rain_event() {
                    ui.active_tab = None;
                }
            }
            UiAction::ClaimFreeAntPass => {
                let res = claim_free_ant_pass(&catalog, sim.engine.save(), now_ms);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::BuyAntPass(use_tickets) => {
                let pay = if use_tickets {
                    AntPassPayment::Tickets
                } else {
                    AntPassPayment::Honey
                };
                let res = buy_ant_pass(&catalog, sim.engine.save(), pay);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::StartAntChallenge => {
                if sim.engine.start_ant_challenge_event() {
                    ui.active_tab = None;
                }
            }
            UiAction::StartMemoryMatch(tier_id) => {
                if let Ok(res) =
                    start_memory_match_session(&catalog, sim.engine.save(), tier_id, now_ms, &mut ui.rng)
                {
                    if res.ok {
                        sim.engine.replace_save_state(res.state);
                        if let Some(tier) = catalog.memory_match_by_id.get(&tier_id) {
                            ui.active_tab = None;
                            ui.memory_match = Some(MemoryMatchSession {
                                tier_id,
                                cards: res.cards,
                                flipped: Vec::new(),
                                matched: Vec::new(),
                                rewards: Vec::new(),
                                tries_left: tier.max_tries,
                                reveal_timer: 0.0,
                                settled: false,
                            });
                        }
                    }
                }
            }
            UiAction::ClaimBadge(id) => {
                let res = claim_badge_reward(&catalog, sim.engine.save(), id);
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::ClaimMetaMilestone(id) => {
                if let Ok(res) = claim_meta_milestone(&catalog, sim.engine.save(), id) {
                    if res.ok {
                        sim.engine.replace_save_state(res.state);
                    }
                }
            }
            UiAction::CloseEggHatchModal => {
                ui.egg_hatch_result = None;
            }
            UiAction::OpenBlenderModal => {
                ui.blender_open = true;
            }
            UiAction::CloseBlenderModal => {
                ui.blender_open = false;
            }
            UiAction::StartBlenderCraft(recipe_id, count) => {
                let res = start_blender_craft(
                    &catalog,
                    sim.engine.save(),
                    recipe_id,
                    count as i64,
                    now_ms,
                );
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::CollectBlenderCraft => {
                let res = collect_blender_craft(&catalog, sim.engine.save());
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::SpeedUpBlender => {
                let res = speed_up_blender_with_tickets(&catalog, sim.engine.save());
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::OpenWindShrineModal => {
                ui.wind_shrine_open = true;
            }
            UiAction::CloseWindShrineModal => {
                ui.wind_shrine_open = false;
            }
            UiAction::DonateWindShrine(item_id, amount) => {
                let res = donate_to_wind_shrine(
                    &catalog,
                    sim.engine.save(),
                    item_id,
                    amount as i64,
                    None,
                    None,
                    None,
                    now_ms,
                    &mut ui.rng,
                );
                if res.ok {
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::ResolveBossAmulet(equip_new) => {
                if let Some(offer) = ui.boss_amulet_offer.take() {
                    let decision = if equip_new {
                        BossAmuletDecision::Equip
                    } else {
                        BossAmuletDecision::KeepOld
                    };
                    let res = resolve_boss_amulet_drop(sim.engine.save(), &offer, decision);
                    sim.engine.replace_save_state(res.state);
                }
            }
            UiAction::FlipMemoryCard(card_idx) => {
                if let Some(mm) = ui.memory_match.as_mut() {
                    if mm.reveal_timer > 0.0
                        || mm.settled
                        || mm.tries_left == 0
                        || mm.matched.contains(&card_idx)
                        || mm.flipped.contains(&card_idx)
                    {
                        return;
                    }
                    mm.flipped.push(card_idx);
                    if mm.flipped.len() >= 2 {
                        let a_idx = mm.flipped[0];
                        let b_idx = mm.flipped[1];
                        let matched_pair = match (mm.cards.get(a_idx), mm.cards.get(b_idx)) {
                            (Some(a), Some(b)) if a.pair_id == b.pair_id => {
                                Some(a.reward.clone())
                            }
                            _ => None,
                        };
                        if let Some(reward) = matched_pair {
                            mm.matched.push(a_idx);
                            mm.matched.push(b_idx);
                            mm.rewards.push(reward);
                            mm.flipped.clear();
                        } else {
                            mm.tries_left = mm.tries_left.saturating_sub(1);
                            mm.reveal_timer = 0.65;
                        }
                    }
                }
            }
            UiAction::FinishMemoryMatch => {
                if let Some(mm) = ui.memory_match.take() {
                    let next = apply_memory_match_completion(&catalog, sim.engine.save(), &mm.rewards);
                    sim.engine.replace_save_state(next);
                }
            }
    }
}

/// Прокручивает открытые `Overflow::scroll_y` контейнеры колёсиком мыши.
fn scroll_ui_system(
    scroll: Res<AccumulatedMouseScroll>,
    sim: Res<SimEngineResource>,
    mut ui: ResMut<UiState>,
    mut q: Query<&mut ScrollPosition, With<UiScrollContainer>>,
) {
    if scroll.delta.y.abs() <= 0.001 {
        return;
    }
    if !ui.is_blocking_world(sim.engine.world().phase) {
        return;
    }
    for mut pos in &mut q {
        pos.0.y = (pos.0.y - scroll.delta.y * 36.0).max(0.0);
        ui.saved_drawer_scroll_y = pos.0.y;
    }
}

/// Обновляет таймеры баннеров, переворота Memory Match и периодическое обновление UI-панелей.
fn tick_ui_timers_system(time: Res<Time>, mut ui: ResMut<UiState>) {
    let dt = time.delta_secs();
    if ui.hud_rebuild_cooldown > 0.0 {
        ui.hud_rebuild_cooldown = (ui.hud_rebuild_cooldown - dt).max(0.0);
    }
    if let Some(toast) = ui.banner_toast.as_mut() {
        toast.timer -= dt;
        if toast.timer <= 0.0 {
            ui.banner_toast = None;
            ui.dirty = true;
        }
    }
    if let Some(mm) = ui.memory_match.as_mut() {
        if mm.reveal_timer > 0.0 {
            mm.reveal_timer -= dt;
            if mm.reveal_timer <= 0.0 {
                mm.reveal_timer = 0.0;
                mm.flipped.clear();
                ui.dirty = true;
            }
        }
    }
    if ui.blender_open || ui.wind_shrine_open || ui.active_tab.is_some() {
        ui.live_refresh_timer += dt;
        if ui.live_refresh_timer >= 1.0 {
            ui.live_refresh_timer = 0.0;
            ui.dirty = true;
        }
    } else {
        ui.live_refresh_timer = 0.0;
    }
    if ui.pending_hud_refresh && ui.hud_rebuild_cooldown <= 0.0 {
        ui.pending_hud_refresh = false;
        ui.dirty = true;
    }
}

/// Периодическое автосохранение прогресса на диск каждые 15 секунд.
fn autosave_system(time: Res<Time>, sim: Res<SimEngineResource>, mut ui: ResMut<UiState>) {
    if sim.engine.world().phase != GamePhase::Playing {
        return;
    }
    ui.autosave_timer -= time.delta_secs();
    if ui.autosave_timer <= 0.0 {
        ui.autosave_timer = 15.0;
        let _ = save_state_to_disk(sim.engine.catalog(), sim.engine.save(), now_epoch_ms());
    }
}

/// Перестраивает дерево `bevy_ui` при изменении `UiState::dirty`.
fn rebuild_ui_when_dirty_system(
    mut commands: Commands,
    mut ui: ResMut<UiState>,
    sim: Res<SimEngineResource>,
    sound_state: Res<SoundEngineState>,
    root_q: Query<Entity, With<UiRootMarker>>,
) {
    if !ui.dirty {
        return;
    }
    ui.dirty = false;
    ui.pending_hud_refresh = false;
    ui.hud_rebuild_cooldown = if ui.active_tab.is_some() || ui.is_modal_open() {
        0.85
    } else {
        0.20
    };

    for ent in &root_q {
        commands.entity(ent).despawn();
    }

    let phase = sim.engine.world().phase;
    let save = sim.engine.save();
    let catalog = sim.engine.catalog();
    let snap = sim.engine.latest_hud_snapshot();

    commands
        .spawn((
            UiRootMarker,
            Node {
                position_type: PositionType::Absolute,
                left: Val::Px(0.0),
                top: Val::Px(0.0),
                width: Val::Percent(100.0),
                height: Val::Percent(100.0),
                ..default()
            },
            ZIndex(50),
        ))
        .with_children(|root| {
            match phase {
                GamePhase::Title => {
                    screens::spawn_title_screen(root, ui.has_saved_progress, catalog, save);
                }
                GamePhase::Paused => {
                    hud::spawn_hud_overlay(root, catalog, save, snap, &ui, &sound_state);
                    screens::spawn_pause_modal(root, catalog, save, &ui, &sound_state);
                }
                GamePhase::Playing => {
                    hud::spawn_hud_overlay(root, catalog, save, snap, &ui, &sound_state);

                    if let Some(tab) = ui.active_tab {
                        spawn_workshop_drawer(root, tab, catalog, save, snap, &ui);
                    }

                    if let Some((ref hotspot, kind)) = ui.inspect_entity {
                        screens::spawn_entity_inspect_popover(root, catalog, hotspot, kind);
                    }
                }
            }

            // Модальные окна поверх всего
            if let Some(ref hatch) = ui.egg_hatch_result {
                modals::spawn_egg_hatch_modal(root, catalog, hatch);
            } else if let Some(ref offer) = ui.boss_amulet_offer {
                modals::spawn_amulet_drop_modal(root, catalog, offer);
            } else if let Some(ref mm) = ui.memory_match {
                modals::spawn_memory_match_modal(root, catalog, mm);
            } else if ui.blender_open {
                modals::spawn_blender_modal(root, catalog, save, snap);
            } else if ui.wind_shrine_open {
                modals::spawn_wind_shrine_modal(root, catalog, save);
            }
        });
}

fn spawn_workshop_drawer(
    root: &mut ChildSpawnerCommands,
    tab: WorkshopTab,
    catalog: &roymed_core::catalog::GameCatalog,
    save: &roymed_core::types::GameSaveState,
    snap: Option<&roymed_core::types::HudSnapshot>,
    ui: &UiState,
) {
    let badges = roymed_core::logic::get_tab_badge_counts(catalog, save);
    root.spawn((
        Node {
            position_type: PositionType::Absolute,
            left: Val::Px(0.0),
            top: Val::Px(0.0),
            width: Val::Percent(100.0),
            height: Val::Percent(100.0),
            justify_content: JustifyContent::FlexEnd,
            ..default()
        },
        BackgroundColor(UiPalette::BACKDROP),
    ))
    .with_children(|overlay| {
        overlay
            .spawn((
                Node {
                    width: Val::Px(780.0),
                    max_width: Val::Percent(96.0),
                    height: Val::Percent(100.0),
                    flex_direction: FlexDirection::Column,
                    border: UiRect::left(Val::Px(3.0)),
                    ..default()
                },
                BackgroundColor(UiPalette::PANEL_BG),
                BorderColor::all(UiPalette::BORDER_GOLD),
            ))
            .with_children(|drawer| {
                // Шапка дроуэра с вкладками
                drawer
                    .spawn((
                        Node {
                            width: Val::Percent(100.0),
                            padding: UiRect::all(Val::Px(12.0)),
                            flex_direction: FlexDirection::Column,
                            row_gap: Val::Px(8.0),
                            border: UiRect::bottom(Val::Px(2.0)),
                            ..default()
                        },
                        BackgroundColor(UiPalette::PANEL_HEADER),
                        BorderColor::all(UiPalette::BORDER_WOOD),
                    ))
                    .with_children(|hdr| {
                        hdr.spawn(Node {
                            width: Val::Percent(100.0),
                            justify_content: JustifyContent::SpaceBetween,
                            align_items: AlignItems::Center,
                            ..default()
                        })
                        .with_children(|top_row| {
                            top_row.spawn(Node {
                                column_gap: Val::Px(12.0),
                                align_items: AlignItems::Center,
                                ..default()
                            })
                            .with_children(|stats| {
                                common::spawn_label(
                                    stats,
                                    format!(
                                        "Honey: {} | Tickets: {} | Bees: {}/{}",
                                        common::format_ascii_num(save.honey),
                                        common::format_ascii_num(save.tickets),
                                        save.bees.len(),
                                        save.hive_slots
                                    ),
                                    14.0,
                                    UiPalette::ACCENT_GOLD,
                                );
                            });
                            common::spawn_action_button(
                                top_row,
                                UiAction::CloseDrawer,
                                "X Close",
                                common::BtnVariant::Danger,
                                12.0,
                                10.0,
                                5.0,
                            );
                        });

                        // 5 вкладок меню
                        hdr.spawn(Node {
                            width: Val::Percent(100.0),
                            column_gap: Val::Px(6.0),
                            flex_wrap: FlexWrap::Wrap,
                            row_gap: Val::Px(6.0),
                            ..default()
                        })
                        .with_children(|tabs| {
                            let tab_defs: &[(WorkshopTab, &str, u32)] = &[
                                (WorkshopTab::Swarm, "Hive & Eggs", badges.swarm),
                                (WorkshopTab::Shop, "Shop", badges.shop),
                                (WorkshopTab::Inventory, "Bag & Hotbar", badges.inventory),
                                (WorkshopTab::Map, "Map & Events", badges.map + badges.new_locations),
                                (WorkshopTab::Ranks, "Ranks & Badges", badges.ranks),
                            ];
                            for &(t, title, count) in tab_defs {
                                let label = if count > 0 {
                                    format!("{title} ({count})")
                                } else {
                                    title.to_string()
                                };
                                let variant = if tab == t {
                                    common::BtnVariant::Buy
                                } else {
                                    common::BtnVariant::Ghost
                                };
                                common::spawn_action_button(
                                    tabs,
                                    UiAction::ToggleTab(t),
                                    label,
                                    variant,
                                    12.5,
                                    10.0,
                                    6.0,
                                );
                            }
                        });
                    });

                // Прокручиваемое тело вкладки
                drawer
                    .spawn((
                        UiScrollContainer,
                        ScrollPosition(Vec2::new(0.0, ui.saved_drawer_scroll_y)),
                        Node {
                            width: Val::Percent(100.0),
                            flex_grow: 1.0,
                            flex_direction: FlexDirection::Column,
                            padding: UiRect::all(Val::Px(14.0)),
                            row_gap: Val::Px(12.0),
                            overflow: Overflow::scroll_y(),
                            ..default()
                        },
                    ))
                    .with_children(|body| match tab {
                        WorkshopTab::Swarm => swarm::spawn_swarm_tab(body, catalog, save, snap, ui),
                        WorkshopTab::Shop => shop::spawn_shop_tab(body, catalog, save, snap, ui),
                        WorkshopTab::Inventory => {
                            inventory_map_ranks::spawn_inventory_tab(body, catalog, save, ui)
                        }
                        WorkshopTab::Map => {
                            inventory_map_ranks::spawn_map_tab(body, catalog, save, snap)
                        }
                        WorkshopTab::Ranks => {
                            inventory_map_ranks::spawn_ranks_tab(body, catalog, save)
                        }
                    });
            });
    });
}
