# WORKFLOW.md — Первоочередной алгоритм работы над миграцией

Этот документ задаёт обязательный порядок действий для каждой задачи из `migration/TASKS.md`. После выполнения каждого пункта/подпункта статус фиксируется прямо здесь (в разделе текущего прогона) и в `migration/TASKS.md` / `migration/STATE.md`, после чего сразу начинается следующий пункт — до тех пор, пока не возникнут вопросы или неясность.

---

## Алгоритм выполнения одной задачи

1. **Изучение контекста**
   - Прочитать `migration/CONTRACT.md`, `migration/STATE.md` и следующую задачу (`status = todo` с выполненными зависимостями) в `migration/TASKS.md`.
   - Прочитать исходный фрагмент TS-файла (строго по диапазону из `TASKS.md`) и привязанные тесты из `src/game/logic.test.ts`.
   - Проверить зависимости в уже портированных модулях `core/src/**`.

2. **Проверка на неясности и неточности**
   - Если обнаружена несовместимость с `CONTRACT.md`, неоднозначность типов, отсутствие нужной зависимости или противоречие между TS-кодом и тестами — **остановиться**, зафиксировать в разделе `Вопросы / неясности` и задать вопрос пользователю.
   - Если всё однозначно — переходить к реализации.

3. **Реализация 1:1 в Rust (`core/src/**`)**
   - Портировать типы, константы, формулы, порядок вычислений и граничные случаи 1:1.
   - Странное поведение TS сохранять и помечать `// TS-QUIRK: ...`.
   - Не использовать `todo!()`, `unimplemented!()`, `unwrap()` на внешних данных, а также `bevy`/графику в `core`.
   - Для `serde` сохранять точную JSON-совместимость (`#[serde(rename_all = "camelCase")]` / `#[serde(rename = "...")]`).

4. **Перенос тестов в `#[cfg(test)]`**
   - Перенести все привязанные тесты из `src/game/logic.test.ts` в `#[cfg(test)]` целевого модуля с сохранением названий (в `snake_case`) и ожидаемых значений.

5. **Ручной аудит кода (без `cargo`)**
   - Перечитать весь написанный/изменённый Rust-код на:
     - ошибки заимствований и времени жизни;
     - несовпадения типов (`f64` vs `usize`/`u32`/`i32`, `Option`, `Result`);
     - неиспользуемые импорты, переменные, мёртвый код;
     - соответствие JSON-полей каталогам `core/data/catalog/*.json` и TS-сейвам.
   - Никогда не утверждать, что код проверен компилятором `cargo`.

6. **Фиксация состояния**
   - Обновить `migration/TASKS.md` (`todo` → `done`).
   - Обновить `migration/STATE.md`: добавить задачу в `Сделано` с пометкой `*(не проверено cargo)*`, перечислить новые `pub`-сигнатуры, зафиксировать решения и отличия от TS.
   - Отметить завершение в журнале ниже и перейти к следующему пункту.

---

## Журнал выполнения по очереди

- [x] `SCAFFOLD` *(не проверено cargo)*
- [x] `CAT-EXPORT` *(проверено в Node/`tsx`)*
- [x] `CORE-RANDOM` *(не проверено cargo)*
- [x] `CORE-ERRORS` *(не проверено cargo)*
- [x] `TYPES-1` *(не проверено cargo)* — перенос `src/game/types.ts` (L1–560)
- [x] `TYPES-2` *(не проверено cargo)* — перенос `src/game/types.ts` (L561–1125)
- [x] `TYPES-3` *(не проверено cargo)* — перенос `src/game/types.ts` (L1126–1696)
- [x] `CAT-RUST` *(не проверено cargo)* — загрузчик JSON каталогов + 2 функции + тесты
- [ ] Этап 2 (`SYS-*`) — системы логики в порядке `TASKS.md`
  - [x] `SYS-REALTIME` (`src/game/systems/realtime.ts`) *(не проверено cargo)*
  - [x] `SYS-FORMAT` (`src/game/systems/format.ts`) *(не проверено cargo)*
  - [x] `SYS-BUFFS` (`src/game/systems/buffs.ts`) *(не проверено cargo)*
  - [x] `SYS-WORLD` (`src/game/systems/world.ts`) *(не проверено cargo)*
  - [x] `SYS-ITEMS` (`src/game/systems/items.ts`) *(не проверено cargo)*
  - [x] `SYS-BADGES` (`src/game/systems/badges.ts`) *(не проверено cargo)*
  - [x] `SYS-STICKERS` (`src/game/systems/stickers.ts`) *(не проверено cargo)*
  - [x] `SYS-META` (`src/game/systems/meta.ts`) *(не проверено cargo)*
  - [x] `SYS-BEEQUIPS-1` (`src/game/systems/beequips.ts` L1–399) *(не проверено cargo)*
  - [x] `SYS-BEEQUIPS-2` (`src/game/systems/beequips.ts` L400–607) *(не проверено cargo)*
  - [x] `SYS-BEES-1` (`src/game/systems/bees.ts` L1–589) *(не проверено cargo)*
  - [x] `SYS-BEES-2` (`src/game/systems/bees.ts` L590–1140) *(не проверено cargo)*
  - [x] `SYS-CRAFTING` (`src/game/systems/crafting.ts` L1–263) *(не проверено cargo)*
  - [x] `SYS-PLANTERS` (`src/game/systems/planters.ts` L1–540) *(не проверено cargo)*
  - [x] `SYS-AMULETS-1`, `SYS-AMULETS-2` (`src/game/systems/amulets.ts` L1–682) *(не проверено cargo)*
  - [x] `SYS-ROBO-1`, `SYS-ROBO-2` (`src/game/systems/roboChallenge.ts` L1–865) *(не проверено cargo)*
  - [x] `SYS-ECONOMY-1` (`src/game/systems/economy.ts` L598–1039 + L1282–1329) *(не проверено cargo)*
  - [x] `SYS-WIND-SHRINE` (`src/game/systems/windShrine.ts` L1–448) *(не проверено cargo)*
  - [x] `SYS-ECONOMY-2` (`src/game/systems/economy.ts` L106–597) *(не проверено cargo)*
  - [ ] `SYS-ECONOMY-3` (`src/game/systems/economy.ts` L1040–1281 + L1330–1383)
  - [ ] Остальные `SYS-*` по `TASKS.md`
- [ ] Этап 3 (`SIM-*`) — детерминированная симуляция мира в порядке `TASKS.md`
- [ ] Этап 4 (`GAME-*`) — презентация и 3D-рендер на Bevy (позже)
