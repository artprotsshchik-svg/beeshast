//! Чистый слой детерминированной симуляции мира (`src/game/engine/*` и `src/game/engine.ts`).
//! Без Canvas2D, DOM, `AudioContext` и Bevy — визуальные и звуковые эффекты эмитятся через `SimEvent`.

pub mod ctx;
pub mod entities;
pub mod mobs;
pub mod sprinkler;
pub mod swarm;
pub mod token;
pub mod world_events;

pub use ctx::{
    harvest_flower_entity, mark_flower_harvested_entity, EngineRuntimeContext, SimAbilitySound,
    SimEvent, SimSound, WorldCombatTarget, WorldCombatTargetKind,
};
pub use entities::{
    AbilityTokenEntity, ActiveSproutEntity, AntChallengeMobEntity, BeeActor, BeeConvertPhase,
    BeeState, BossEntity, CombatAiState, FieldStingerEntity, FloatGroupKey, FlowerEntity,
    GumdropDropEntity, HoneyDropEntity, MeteorDropEntity, MobEntity, MobPatternKind,
    RoboMobEntity, StickBugEntity, StickTotemEntity, TelegraphShape, TelegraphStrike,
};
pub use mobs::{MobBossController, RogueHintSnapshot};
pub use sprinkler::SprinklerController;
pub use swarm::{get_hive_cell_world_position, BeeSwarmController};
pub use token::TokenController;
pub use world_events::{AntChallengeWorldState, WorldEventController};
