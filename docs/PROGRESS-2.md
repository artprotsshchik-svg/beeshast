# Прогресс разработки — Этап 2 («Рой и Мёд»)

## Задачи

### F. Стиль GUI
- [x] F1 — Токены и примитивы (`@theme` и `--ui-*` в `src/index.css`, `src/components/ui.tsx`, `scripts/contrast.ts`, подключение общих кнопок в `HivePanel.tsx` и `WorkshopDrawer.tsx`)
- [x] F2 — `HudOverlay` целиком на `ui.tsx` и Chunky Game UI
- [x] F3 — Окна на `ui.tsx` и Chunky Game UI:
  - [x] `WorkshopDrawer.tsx` (включая `HivePanel.tsx`, `BeeInspectorPanel.tsx`)
  - [x] `PauseModal.tsx`
  - [x] `EggHatchModal.tsx`
  - [x] `TitleScreen.tsx`
  - [x] `WorldMapPanel.tsx`
  - [x] Прочие модалки (`AmuletDropModal.tsx`, `BlenderModal.tsx`, `MemoryMatchModal.tsx`; `BearDialogModal` отсутствует в проекте)
- [x] F4 — Анимации (`motion`) и доступность (`prefers-reduced-motion`, `focus-visible`, `aria-label`) — `<MotionConfig reducedMotion="user">` + `<AnimatePresence>` и плавные входы/выходы для экранов/дроуэров/модалок, `:focus-visible`, расширенный `@media (prefers-reduced-motion: reduce)`, полные `aria-label` на интерактивных элементах

### G. Сумка как в BSS
- [x] G1 — Полоска рюкзака в HUD (`BackpackSvgIcon`, 3 цветных сегмента, засечки 25/50/75%, 90%/100% состояния, скорость конвертации, тултип разбивки) — `backpackId` в `HudSnapshot`, сегменты по цветам и шкала 25/50/75%, предупреждение на 90%+, пульсация при 100%, скорость конвертации и поповер разбивки
- [x] G2 — Магазин → Рюкзак (крупная иконка, вместимость + прогресс относительно макс., ×N к предыдущему, +N к текущему, цена/нехватка мёда) — сводка текущего рюкзака, крупные иконки, `ProgressBar` к максимуму, множитель к предыдущему, дельта к текущему и сумма нехватки мёда

### H. Иконки и модели
- [x] H1 — `src/components/GameIcons.tsx` (15 баффов, 10 жетонов, 14+ полей, мобы, боссы, диспенсеры, статы, цвета пыльцы, dev-страница `?icons=1`) — 29 баффов, 19 жетонов, 17 полей, 9 мобов, 7 боссов, 10 диспенсеров, 12 статов, 4 цвета пыльцы, dev-галерея `?icons=1` в `main.tsx`, подключение в `HudOverlay` и `WorldMapPanel`
- [x] H2 — Улучшение существующих SVG в `src/components/Icons.tsx` (все виды пчёл данными, силуэты масок/ботинок/поясов/рюкзаков/яиц/инструментов) — таблица `BEE_AVATAR_TRAITS` для всех 27 видов пчёл, уникальные силуэты 5 яиц, 10 рюкзаков, 16 инструментов, 6 масок, 4 ботинок, 4 поясов и 5 щитов
- [x] H3 — Canvas-модели в `src/game/render/characters.ts` (пчёлы, мобы, игрок, мини-иконки сот улья, кэш-спрайты, dev-счётчик FPS `?debug=1`) — offscreen-кэш спрайтов `beeBodySpriteCache` (все 27 видов), `hiveCellSpriteCache` (видовые мини-иконки в сотах), `hiveWallSpriteCache`, `mobBodySpriteCache` (9 мобов × 3 тинта), детализация игрока и счётчик FPS/спрайтов `?debug=1` в `HudOverlay` и `engine.ts`
- [x] H4 — Иконки и модели для амулетов, плантеров, блендера и стикеров — добавлены `AmuletSvgIcon`, `PlanterSvgIcon`, `BeequipSvgIcon`, `ItemSvgIcon` в `Icons.tsx`, обновлены Canvas-модели станции Блендера и 6 видов плантеров в `world.ts`, расширена галерея `?icons=1` в `GameIcons.tsx` и подключены в модалки/дроуэр

### I. Фазы цветов
- [x] I1 — Фазы цветов (`full`, `mid`, `low`, `empty`, `sprout`, `bud`, `bloomPop`) и ленивый кэш спрайтов по ключу — добавлен тип `FlowerPhase`, `getFlowerPhase`, `getFlowerPhaseSpriteKey`, `getOrCreateFlowerSprite` в `flowers.ts`, пошаговые спрайты созревания/убывания и анимация `bloomPop` при прорастании в `engine.ts`
- [ ] I2 — Оверлеи состояний цветов (спринклер, `field_boost`, живое мерцание особых цветов, подсветка зоны инструмента, `FlowerRenderCtx`)

### J. Гора
- [ ] J1 — Расширение `mountain_top` (×1.5 `halfW`/`halfH` с сохранением южного края) + запечённый рельеф (уступы, скалы, снег, тропа, флаг)
- [ ] J2 — Мобы горы (4–5 мобов по уступам), горный декор, проверка оверлея, карты и обновление тестов

### K. Модель взаимодействий
- [ ] K1 — Единая модель множителей пыльцы (`getPollenMultiplierBreakdown`, категории и потолки в `catalog.ts`)
- [ ] K2 — Стаки баффов с отдельными таймерами (`expiries: number[]` в `BuffStackState`)
- [ ] K3 — Устранение рассинхронов (Вдохновение ×2, Haste, единые описания из констант, таблица `docs/MECHANICS.md`)
- [ ] K4 — UI разбивки множителя в «Рой → Характеристики роя» и тултипы баффов + тесты

### L. Ребаланс
- [ ] L1 — Симулятор `scripts/sim.ts` и описание модели в `docs/BALANCE.md`
- [ ] L2 — Калибровка вех и констант в `src/game/catalog.ts`
- [ ] L3 — Финальная таблица «цель / факт» в `docs/BALANCE.md` и инвариантные юнит-тесты

## Реестр
*(обновляется по мере выполнения подпунктов)*
- `@theme` Chunky Game UI + `--ui-*` (`--ui-panel-bg: #2B1A10`, `--ui-panel-bg-end: #3A2415`, `--ui-card-bg: #3B2616`, `--ui-card-border: #6E4B2E`, `--ui-border-gold: #F5B731`, `--ui-text: #FFF4D6`, `--ui-text-muted: #CDB68A`, `--ui-accent: #FFC83D`, `--ui-success: #3DDC6B`, `--ui-danger: #FF5A5F`, `--ui-info: #4DB8FF`, `.chunky-panel`, `.chunky-header`, `.chunky-card`) → `src/index.css` → тёплая шоколадно-медовая палитра Chunky Game UI и сотовая текстура шапок.
- `Panel`, `Card`, `Button`, `getChunkyButtonClass`, `Chip`, `Badge`, `ProgressBar`, `StatRow`, `SectionTitle`, `BUY_BTN_READY`, `BUY_BTN_DISABLED`, `EQUIP_BTN`, `DANGER_BTN`, `GHOST_BTN`, `EQUIPPED_BADGE` → `src/components/ui.tsx`, `src/components/HivePanel.tsx`, `src/components/WorkshopDrawer.tsx` → переиспользуемые примитивы Chunky Game UI с 3D-фаской 4px и WCAG-контрастом.
- `scripts/contrast.ts` → `scripts/contrast.ts` → скрипт проверки WCAG-контраста 19 цветовых пар (≥ 4.5:1 / ≥ 3:1, `npx tsx scripts/contrast.ts`).
- `HudOverlay` → `src/components/HudOverlay.tsx` → верхние бары, меню, карта, зум, хотбар `1–0`, банеры, чипы событий и поповеры поля/моба переведены на примитивы `ui.tsx` (`Panel`, `Card`, `Button`, `Chip`, `Badge`, `ProgressBar`) и палитру Chunky Game UI.
- `PauseModal`, `EggHatchModal`, `TitleScreen` → `src/components/PauseModal.tsx`, `src/components/EggHatchModal.tsx`, `src/components/TitleScreen.tsx` → переведены на `Panel`, `Card`, `Button`, `Badge` и палитру Chunky Game UI.
- `AmuletDropModal`, `BlenderModal`, `MemoryMatchModal` → `src/components/AmuletDropModal.tsx`, `src/components/BlenderModal.tsx`, `src/components/MemoryMatchModal.tsx` → переведены на `Panel`, `Card`, `Button`, `Badge`, `Chip`, `ProgressBar` и тёмно-шоколадные/золотые поверхности Chunky Game UI.
- `WorldMapPanel` → `src/components/WorldMapPanel.tsx` → карта горы, список полей по высоте, мировые события, таймеры, Испытание муравьёв, Memory Match и статистика пыльцы по цветам переведены на `Card`, `Button`, `Badge`, `Chip`, `SectionTitle`.
- `WorkshopDrawer`, `HivePanel`, `BeeInspectorPanel` → `src/components/WorkshopDrawer.tsx`, `src/components/HivePanel.tsx`, `src/components/BeeInspectorPanel.tsx` → все вкладки магазина (инструменты, рюкзаки, спринклеры, маска/ботинки/пояс/наплечники/амулеты, плантаторы, блендер, предметы, биквипы, робо-челлендж), инвентарь, стикеры, значки и мастерство, улей и инспектор пчелы переведены на `ui.tsx` и Chunky Game UI.
- `MotionConfig`, `AnimatePresence`, a11y (`focus-visible`, `prefers-reduced-motion`, `aria-label`) → `src/App.tsx`, `src/index.css`, `src/components/*` → анимации появления/закрытия дроуэров, модалок и титульного экрана на `motion/react` с уважением `prefers-reduced-motion`, глобальный золотой `:focus-visible` контур и `aria-label` для всех кнопок-иконок и полей ввода.
- `HudSnapshot.backpackId`, HUD Backpack Bar & Tooltip → `src/game/types.ts`, `src/game/engine.ts`, `src/App.tsx`, `src/components/HudOverlay.tsx` → полоска рюкзака в стиле BSS с `BackpackSvgIcon`, 3 цветными сегментами, засечками 25/50/75%, состояниями 90%/100%, скоростью конвертации и тултипом разбивки по цветам.
- `shop-backpacks-section` → `src/components/WorkshopDrawer.tsx` → витрина рюкзаков с крупной иконкой, `ProgressBar` относительно макс. рюкзака, бейджами `×N к пред.` и `+N к текущему`, ценой и индикацией нехватки мёда.
- `BuffSvgIcon`, `AbilityTokenSvgIcon`, `FieldSvgIcon`, `MobSvgIcon`, `BossSvgIcon`, `DispenserSvgIcon`, `StatSvgIcon`, `PollenColorSvgIcon`, `IconGalleryPage` → `src/components/GameIcons.tsx`, `src/main.tsx`, `src/components/HudOverlay.tsx`, `src/components/WorldMapPanel.tsx` → полная библиотека векторных SVG-иконок и dev-витрина `?icons=1`.
- `BEE_AVATAR_TRAITS`, `EggSvgIcon`, `BackpackSvgIcon`, `ToolSvgIcon`, `MaskSvgIcon`, `BootsSvgIcon`, `BeltSvgIcon`, `GuardSvgIcon` → `src/components/Icons.tsx` → покрыты все 27 видов пчёл и дифференцированы силуэты всей экипировки и яиц.
- `getCharacterSpriteCacheStats`, `beeBodySpriteCache`, `hiveCellSpriteCache`, `hiveWallSpriteCache`, `mobBodySpriteCache`, `HudSnapshot.debugStats` → `src/game/render/characters.ts`, `src/game/types.ts`, `src/game/engine.ts`, `src/components/HudOverlay.tsx` → offscreen-кэширование Canvas 2D спрайтов пчёл, сот улья, стены улья и мобов + dev-счётчик FPS `?debug=1`.
- `AmuletSvgIcon`, `PlanterSvgIcon`, `BeequipSvgIcon`, `ItemSvgIcon`, `drawBlenderStation`, `drawPlanters`, `IconGalleryPage` (H4) → `src/components/Icons.tsx`, `src/components/AmuletDropModal.tsx`, `src/components/BlenderModal.tsx`, `src/components/WorkshopDrawer.tsx`, `src/components/GameIcons.tsx`, `src/game/render/world.ts` → уникальные SVG-иконки 7 амулетов, 6 плантеров, 8 биквипов, всех расходников/материалов блендера и 22 стикеров; детализированные Canvas-модели станции Блендера и плантеров без `ctx.filter`/перкадровых градиентов.
- `FlowerPhase`, `FlowerEntity.style/tier/bloomPop`, `getFlowerPhase`, `getFlowerPhaseSpriteKey`, `getOrCreateFlowerSprite` → `src/game/render/types.ts`, `src/game/render/flowers.ts`, `src/game/engine.ts` → 7 визуальных фаз цветка (`full`, `mid`, `low`, `empty`, `sprout`, `bud`, `bloomPop`) и ленивый кэш offscreen-спрайтов по ключу фазы/цвета/стиля/тира.

## Допущения
1. Зависимости этапа 1 (A1–E1, включая A2 и D1–D4) уже выполнены и отмечены `[x]` в `docs/PROGRESS.md`; `SAVE_VERSION = 10` сохраняется без поломки существующих сохранений.
2. Компонент `BearDialogModal.tsx` в текущей кодовой базе отсутствует (система медведей-квестодателей была ранее удалена), поэтому в задаче F3 обновляются все существующие окна и модалки проекта.
3. При наличии дополнительных модалок из этапа 1 (`AmuletDropModal.tsx`, `BlenderModal.tsx`, `MemoryMatchModal.tsx`, `HivePanel.tsx`, `BeeInspectorPanel.tsx`) они также приводятся к единой стилистике Chunky Game UI в рамках F3.
