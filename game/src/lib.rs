//! Презентационный слой, 3D-рендер на Bevy `0.20.1`, процедурное аудио и минимальный HUD «Рой и Мёд».

pub mod app;
pub mod audio;
pub mod render;
pub mod theme;

pub use app::run;
