import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  Cookie,
  Egg,
  Gauge,
  Gem,
  Sparkles,
  Swords,
  Wand2,
  X,
} from 'lucide-react';
import {
  BEE_SPECIES,
  BEEQUIP_BY_ID,
  EGG_BY_ID,
  EGGS,
  MAX_BEE_LEVEL,
  MAX_BEEQUIP_LEVEL,
  MAX_HIVE_SLOTS,
  REGULAR_BEE_SPECIES_LIST,
  UNIFIED_ITEM_DEFS,
  WAX_SHOP_OFFERS,
} from '../game/catalog';
import {
  canEquipBeequipOnBee,
  formatBeequipBonusSummary,
  formatNum,
  getBeeMutationSummary,
  getBeePowerMultiplier,
  getBeeXpForNextLevel,
  getEquippedBeequipForBee,
  getHiveSlotMap,
  getItemCount,
  getTreatsNeededForNextLevel,
} from '../game/logic';
import type {
  AutoJellyResult,
  AutoJellyTarget,
  BeequipId,
  EggId,
  GameSaveState,
  RarityTier,
  WaxItemId,
} from '../game/types';
import { BeeAvatarIcon, EggSvgIcon } from './Icons';
import { Badge, Button, Card, Chip, ProgressBar, type CardTone } from './ui';

interface BeeInspectorPanelProps {
  save: GameSaveState;
  beeUid: string;
  swapSourceUid: string | null;
  replaceSelectedSlot: boolean;
  onSetReplaceSelectedSlot: (value: boolean) => void;
  onStartSwap: (uid: string) => void;
  onFeedBee: (beeUid: string, count: number) => void;
  onGiveStarTreat: (beeUid: string) => void;
  onHatchInventoryEgg?: (eggId: EggId, replaceUid?: string) => void;
  onTransformBeeWithJelly: (
    beeUid: string,
    jellyId: 'royal_jelly' | 'star_jelly',
  ) => void;
  onAutoTransformBeeWithJelly: (
    beeUid: string,
    jellyId: 'royal_jelly' | 'star_jelly',
    target: AutoJellyTarget,
  ) => AutoJellyResult | void;
  onFeedNeonberry: (beeUid: string) => void;
  onFeedBitterberry: (beeUid: string) => void;
  onEquipBeequip: (beequipUid: string, beeUid: string) => void;
  onUnequipBeequip: (beequipUid: string) => void;
  onApplyWax: (beequipUid: string, waxId: WaxItemId) => void;
  onClose: () => void;
}

const RARITY_STYLES: Record<
  RarityTier,
  { tone: CardTone; labelColor: string }
> = {
  common: {
    tone: 'default',
    labelColor: 'text-[#CDB68A]',
  },
  rare: {
    tone: 'info',
    labelColor: 'text-[#4DB8FF]',
  },
  epic: {
    tone: 'gold',
    labelColor: 'text-[#FFC83D]',
  },
  legendary: {
    tone: 'info',
    labelColor: 'text-[#75CAFF]',
  },
  mythic: {
    tone: 'mythic',
    labelColor: 'text-[#D58CFF]',
  },
  event: {
    tone: 'success',
    labelColor: 'text-[#3DDC6B]',
  },
};

export const BeeInspectorPanel: React.FC<BeeInspectorPanelProps> = ({
  save,
  beeUid,
  swapSourceUid,
  replaceSelectedSlot,
  onSetReplaceSelectedSlot,
  onStartSwap,
  onFeedBee,
  onGiveStarTreat,
  onHatchInventoryEgg,
  onTransformBeeWithJelly,
  onAutoTransformBeeWithJelly,
  onFeedNeonberry,
  onFeedBitterberry,
  onEquipBeequip,
  onUnequipBeequip,
  onApplyWax,
  onClose,
}) => {
  const [autoJellyKind, setAutoJellyKind] = useState<'royal_jelly' | 'star_jelly'>(
    'royal_jelly',
  );
  const [autoJellyTarget, setAutoJellyTarget] = useState<AutoJellyTarget>('legendary_plus');
  const [customTreatAmt, setCustomTreatAmt] = useState('10');
  const [pendingEggId, setPendingEggId] = useState<EggId | null>(null);
  const [lastAutoJellyFeedback, setLastAutoJellyFeedback] = useState<{
    matched: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    setPendingEggId(null);
  }, [beeUid]);

  const slotMap = getHiveSlotMap(save.bees, MAX_HIVE_SLOTS);
  const mappedSlot = slotMap.findIndex((b) => b?.uid === beeUid);
  const fallbackIndex = save.bees.findIndex((b) => b.uid === beeUid);
  const slotIndex = mappedSlot >= 0 ? mappedSlot : fallbackIndex;
  const bee = save.bees.find((b) => b.uid === beeUid) ?? null;
  if (!bee) return null;

  const ownedEggs = EGGS.filter((egg) => getItemCount(save, egg.id) > 0);
  const parsedCustomTreat = Math.max(0, Math.floor(Number(customTreatAmt) || 0));
  const pendingEggDef = pendingEggId ? EGG_BY_ID[pendingEggId] : null;

  const species = BEE_SPECIES[bee.speciesId];
  const rarity = RARITY_STYLES[species.rarity];
  const xp = bee.xp ?? 0;
  const xpNeed = getBeeXpForNextLevel(bee.level);
  const treatsToNext = getTreatsNeededForNextLevel(bee);
  const hasEmptySlot = save.bees.length < save.hiveSlots;

  const starTreatCount = getItemCount(save, 'star_treat');
  const royalCount = getItemCount(save, 'royal_jelly');
  const starJellyCount = getItemCount(save, 'star_jelly');
  const neonCount = getItemCount(save, 'neonberry');
  const bitterCount = getItemCount(save, 'bitterberry');

  const mut = getBeeMutationSummary(bee);
  const isEventBee = species.rarity === 'event';
  const selectedAutoJellyCount =
    autoJellyKind === 'royal_jelly' ? royalCount : starJellyCount;

  const equippedBq = getEquippedBeequipForBee(save, bee.uid);
  const equippedDef = equippedBq
    ? BEEQUIP_BY_ID[equippedBq.beequipId as BeequipId]
    : null;
  const freeBeequips = (save.beequips ?? []).filter((bq) => !bq.equippedBeeUid);

  const handleRunAutoJelly = () => {
    const res = onAutoTransformBeeWithJelly(bee.uid, autoJellyKind, autoJellyTarget);
    if (!res) return;
    if (!res.ok) {
      const msg =
        res.reason === 'is_event_bee'
          ? 'Ивентовые пчёлы не меняются желе.'
          : res.reason === 'no_item'
            ? 'Недостаточно выбранного желе.'
            : 'Не удалось запустить Авто-желе.';
      setLastAutoJellyFeedback({ matched: false, message: msg });
      return;
    }
    const speciesName = res.finalSpecies?.name ?? 'новая пчела';
    const giftedText = res.becameGifted ? ' ★ Одарённая' : '';
    const msg = res.matched
      ? `Цель выпала за ${res.attempts} поп.: ${speciesName}${giftedText}!`
      : `Потрачено ${res.attempts} желе — сейчас ${speciesName}${giftedText}.`;
    setLastAutoJellyFeedback({ matched: res.matched, message: msg });
  };

  return (
    <motion.aside
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      aria-label={`Инспектор пчелы: ${species.name}`}
      data-testid="bee-inspector-panel"
      className="fixed top-[88px] md:top-[96px] bottom-20 right-2.5 md:right-3.5 z-20 w-[calc(50%-18px)] max-w-[490px] max-sm:w-[calc(100%-20px)] chunky-panel rounded-2xl flex flex-col overflow-hidden pointer-events-auto text-[#FFF4D6]"
    >
      {/* Chunky Honeycomb Header */}
      <div className="chunky-header flex items-center justify-between px-4 py-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Badge tone="gold">Сота #{slotIndex + 1}</Badge>
          <h2 className="font-display font-extrabold text-base md:text-lg text-[#FFF4D6] hud-text-shadow truncate">
            {species.name}
          </h2>
          {bee.gifted && <Badge tone="gold">★ Gifted</Badge>}
        </div>
        <Button
          variant="danger"
          size="sm"
          onClick={onClose}
          aria-label="Закрыть инспектор пчелы"
          className="!px-2 !py-1.5"
        >
          <X className="w-4.5 h-4.5" />
        </Button>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto ui-scroll p-3.5 md:p-4 space-y-3.5">
        <Card tone={rarity.tone} className="p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <BeeAvatarIcon
                speciesId={bee.speciesId}
                gifted={bee.gifted}
                className="w-16 h-16 shrink-0"
              />
              <div className="min-w-0">
                <div className={`text-[13px] font-bold ${rarity.labelColor}`}>
                  {species.rarityLabel} · {species.colorLabel}
                </div>
                <div className="font-display font-extrabold text-lg text-[#FFF4D6] leading-tight">
                  {species.name}
                </div>
                <div className="text-[13px] font-semibold text-[#CDB68A] font-num mt-0.5">
                  Ур.{' '}
                  <span className="font-extrabold text-[#FFF4D6]">
                    {bee.level}/{MAX_BEE_LEVEL}
                  </span>{' '}
                  · Сбор{' '}
                  {Math.round(
                    species.gatherAmount * getBeePowerMultiplier(bee, save),
                  )}
                  {species.color !== 'neutral' && (
                    <span className="text-[#3DDC6B] font-bold">
                      {' '}
                      (+50% свой цвет)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {save.bees.length > 1 && (
              <Button
                variant={swapSourceUid === bee.uid ? 'info' : 'ghost'}
                size="sm"
                onClick={() => onStartSwap(bee.uid)}
                title="Переставить эту пчелу в другую соту улья"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{swapSourceUid === bee.uid ? 'Выбор...' : 'Места'}</span>
              </Button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center text-[13px] font-num">
            <Card tone="subtle" radius="md" className="px-2 py-1.5">
              <div className="text-xs font-semibold text-[#CDB68A] inline-flex items-center gap-1">
                <Swords className="w-3.5 h-3.5 text-[#FF8A8E]" />
                <span>Атака</span>
              </div>
              <div className="font-extrabold text-[#FF8A8E]">
                {Math.max(
                  5,
                  Math.round(
                    species.gatherAmount *
                      0.65 *
                      getBeePowerMultiplier(bee, save) *
                      (bee.speciesId === 'brave' ? 2.0 : bee.speciesId === 'vicious' ? 1.75 : 1.0),
                  ),
                )}
              </div>
            </Card>
            <Card tone="subtle" radius="md" className="px-2 py-1.5">
              <div className="text-xs font-semibold text-[#CDB68A] inline-flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-[#4DB8FF]" />
                <span>Скорость</span>
              </div>
              <div className="font-extrabold text-[#4DB8FF]">
                {species.gatherSpeed.toFixed(2)}×
              </div>
            </Card>
            <Card tone="subtle" radius="md" className="px-2 py-1.5">
              <div className="text-xs font-semibold text-[#CDB68A] inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#3DDC6B]" />
                <span>Способн.</span>
              </div>
              <div className="font-extrabold text-[#3DDC6B]">
                {species.abilityCooldown.toFixed(1)}с
              </div>
            </Card>
          </div>

          <div className="space-y-1.5 text-sm text-[#FFF4D6] leading-snug">
            <div>
              <span className="font-bold text-[#FFC83D]">Способность:</span>{' '}
              {species.abilityDesc}
            </div>
            <Card
              tone={bee.gifted ? 'gold' : 'subtle'}
              radius="md"
              className="px-3 py-2 text-[13px]"
            >
              <span className="font-extrabold text-[#FFC83D]">★ Бонус улья (Gifted):</span>{' '}
              <span className={bee.gifted ? 'text-[#FFF4D6] font-semibold' : 'text-[#CDB68A]'}>
                {species.giftedBonusDesc}
              </span>
            </Card>
          </div>

          {/* Level XP Progress 1..25 */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[13px] font-num">
              <span className="font-semibold text-[#CDB68A]">
                Опыт ({bee.level} → {Math.min(MAX_BEE_LEVEL, bee.level + 1)})
              </span>
              <span className="font-extrabold text-[#FFF4D6]">
                {bee.level >= MAX_BEE_LEVEL
                  ? 'Макс. уровень 25!'
                  : `${xp} / ${xpNeed}`}
              </span>
            </div>
            <ProgressBar
              value={bee.level >= MAX_BEE_LEVEL ? 1 : xp}
              max={bee.level >= MAX_BEE_LEVEL ? 1 : Math.max(1, xpNeed)}
              tone="success"
              height="sm"
            />
          </div>

          {/* Treat Feeding Controls + Custom Amount Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[13px] font-num text-[#CDB68A]">
              <span className="font-bold text-[#FFF4D6] inline-flex items-center gap-1.5">
                <Cookie className="w-4 h-4 text-[#FFC83D]" />
                <span>Угощения для этой пчелы</span>
              </span>
              <span className="font-extrabold text-[#3DDC6B]">{formatNum(save.treats)} шт.</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                variant="buy"
                size="sm"
                disabled={bee.level >= MAX_BEE_LEVEL || save.treats < 1}
                onClick={() => onFeedBee(bee.uid, 1)}
              >
                +1
              </Button>
              <Button
                variant="buy"
                size="sm"
                disabled={bee.level >= MAX_BEE_LEVEL || save.treats < 1}
                onClick={() => onFeedBee(bee.uid, 10)}
              >
                +10
              </Button>
              <Button
                variant="buy"
                size="sm"
                disabled={bee.level >= MAX_BEE_LEVEL || save.treats < 1}
                onClick={() => onFeedBee(bee.uid, 100)}
              >
                +100
              </Button>
              {bee.level < MAX_BEE_LEVEL && (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={save.treats < treatsToNext}
                  onClick={() => onFeedBee(bee.uid, treatsToNext)}
                >
                  Ур.+1 ({treatsToNext})
                </Button>
              )}
              {!bee.gifted && starTreatCount > 0 && (
                <Button
                  variant="buy"
                  size="sm"
                  onClick={() => onGiveStarTreat(bee.uid)}
                >
                  ★ Звёздное ({starTreatCount})
                </Button>
              )}
            </div>

            {save.treats >= 1 && bee.level < MAX_BEE_LEVEL && (
              <div className="flex items-center gap-1.5 pt-0.5">
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, save.treats)}
                  aria-label="Своё количество угощений"
                  data-testid="custom-treat-input"
                  value={customTreatAmt}
                  onChange={(e) => setCustomTreatAmt(e.target.value)}
                  className="w-24 px-2.5 py-1.5 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] text-[13px] font-num font-bold text-[#FFF4D6] focus:outline-none focus:border-[#FFC83D]"
                />
                <Button
                  variant="buy"
                  size="sm"
                  data-testid="custom-treat-btn"
                  disabled={parsedCustomTreat <= 0 || save.treats < 1}
                  onClick={() => {
                    if (parsedCustomTreat > 0) {
                      onFeedBee(bee.uid, Math.min(save.treats, parsedCustomTreat));
                    }
                  }}
                >
                  Покормить
                </Button>
              </div>
            )}
          </div>

          {/* Use Inventory Egg directly on this Bee with Yes/No Confirmation */}
          {onHatchInventoryEgg && ownedEggs.length > 0 && (
            <div className="pt-3 border-t border-[#6E4B2E] space-y-2">
              <div className="text-[13px] font-display font-bold text-[#FFF4D6] flex items-center gap-1.5">
                <Egg className="w-4 h-4 text-[#FFC83D]" />
                <span>Заменить пчелу яйцом из сумки</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ownedEggs.map((egg) => (
                  <Button
                    key={`replace-egg-${egg.id}`}
                    variant={pendingEggId === egg.id ? 'buy' : 'ghost'}
                    size="sm"
                    data-testid={`use-egg-on-bee-${egg.id}`}
                    onClick={() => setPendingEggId(egg.id)}
                  >
                    <EggSvgIcon eggId={egg.id} className="w-5 h-5 shrink-0" />
                    <span>
                      {egg.name} ({getItemCount(save, egg.id)})
                    </span>
                  </Button>
                ))}
              </div>
              {pendingEggDef && (
                <Card
                  tone="gold"
                  radius="md"
                  data-testid="egg-replace-confirm"
                  className="p-3 space-y-2 text-[13px]"
                >
                  <div className="font-semibold text-[#FFF4D6] leading-snug">
                    Заменить <b>{species.name}</b> новым выведением из <b>{pendingEggDef.name}</b>? Текущая пчела исчезнет навсегда.
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      data-testid="egg-replace-confirm-yes"
                      onClick={() => {
                        onHatchInventoryEgg(pendingEggDef.id, bee.uid);
                        setPendingEggId(null);
                      }}
                    >
                      Да
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      data-testid="egg-replace-confirm-no"
                      onClick={() => setPendingEggId(null)}
                    >
                      Нет
                    </Button>
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* Mutation Status + Jellies, Berries & Auto-Jelly */}
          <div className="pt-3 border-t border-[#6E4B2E] space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
              {mut ? (
                <span
                  className="px-2.5 py-0.5 rounded-lg border border-black/30 text-[#1A130C] font-bold"
                  style={{ backgroundColor: mut.color }}
                >
                  Мутация: {mut.label}
                </span>
              ) : (
                <span className="text-[#CDB68A]">Мутации нет</span>
              )}
              {bee.radioactive && (
                <Chip tone="info">☢ Радиоактивна (×3 шанс мутации)</Chip>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <Button
                variant="info"
                size="sm"
                disabled={isEventBee || royalCount <= 0}
                onClick={() => onTransformBeeWithJelly(bee.uid, 'royal_jelly')}
              >
                Корол. желе ({royalCount})
              </Button>
              <Button
                variant="buy"
                size="sm"
                disabled={isEventBee || starJellyCount <= 0}
                onClick={() => onTransformBeeWithJelly(bee.uid, 'star_jelly')}
              >
                Звёзд. желе ({starJellyCount})
              </Button>
              <Button
                variant="info"
                size="sm"
                disabled={neonCount <= 0 || Boolean(bee.radioactive)}
                onClick={() => onFeedNeonberry(bee.uid)}
              >
                Неоновая ({neonCount})
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={bitterCount <= 0}
                onClick={() => onFeedBitterberry(bee.uid)}
              >
                Горькая ({bitterCount})
              </Button>
            </div>

            {/* Auto-Jelly Section */}
            <Card tone="subtle" radius="md" className="p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-display font-bold text-[#D58CFF] inline-flex items-center gap-1.5">
                  <Wand2 className="w-4 h-4" />
                  <span>Авто-желе (до цели)</span>
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant={autoJellyKind === 'royal_jelly' ? 'info' : 'ghost'}
                    size="sm"
                    className="!px-2 !py-0.5 text-xs"
                    onClick={() => setAutoJellyKind('royal_jelly')}
                  >
                    Корол. ({royalCount})
                  </Button>
                  <Button
                    variant={autoJellyKind === 'star_jelly' ? 'buy' : 'ghost'}
                    size="sm"
                    className="!px-2 !py-0.5 text-xs"
                    onClick={() => setAutoJellyKind('star_jelly')}
                  >
                    Звёзд. ({starJellyCount})
                  </Button>
                </div>
              </div>

              {isEventBee ? (
                <div className="text-[13px] font-medium text-[#CDB68A]">
                  Ивентовые пчёлы не меняются желе — переставьте её в другую соту или дайте Звёздное угощение.
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Цель Авто-желе"
                      value={autoJellyTarget}
                      onChange={(e) =>
                        setAutoJellyTarget(e.target.value as AutoJellyTarget)
                      }
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] text-[13px] font-semibold text-[#FFF4D6] cursor-pointer focus:outline-none focus:border-[#FFC83D]"
                    >
                      <option value="gifted">★ Любая Одарённая (Gifted)</option>
                      <option value="legendary_plus">Легендарная или Мифическая</option>
                      <option value="mythic">Мифическая пчела</option>
                      <option value="gifted_or_mythic">★ Одарённая или Мифик</option>
                      <optgroup label="Конкретный вид пчелы">
                        {REGULAR_BEE_SPECIES_LIST.map((spOption) => (
                          <option key={spOption.id} value={spOption.id}>
                            {spOption.name} ({spOption.rarityLabel})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                    <Button
                      variant="info"
                      size="sm"
                      disabled={selectedAutoJellyCount <= 0}
                      onClick={handleRunAutoJelly}
                    >
                      Авто-желе!
                    </Button>
                  </div>
                  {lastAutoJellyFeedback && (
                    <Card
                      tone={lastAutoJellyFeedback.matched ? 'success' : 'gold'}
                      radius="md"
                      className="px-2.5 py-1.5 text-[13px] font-semibold"
                    >
                      {lastAutoJellyFeedback.message}
                    </Card>
                  )}
                </>
              )}
            </Card>
          </div>

          {/* Equipped Beequip & Quick Equip/Wax */}
          <div className="pt-3 border-t border-[#6E4B2E] space-y-2">
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="font-display font-bold text-[#FFF4D6] flex items-center gap-1.5">
                <Gem className="w-4 h-4 text-[#FFC83D]" />
                <span>Биквип пчелы</span>
              </span>
              {equippedBq && equippedDef && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="!px-2.5 !py-1"
                  onClick={() => onUnequipBeequip(equippedBq.uid)}
                >
                  Снять
                </Button>
              )}
            </div>

            {equippedBq && equippedDef ? (
              <Card
                tone="subtle"
                radius="md"
                className="p-3 space-y-2"
                style={{ borderColor: `${equippedDef.color}99` }}
              >
                <div className="flex items-center justify-between gap-2 text-sm font-display font-extrabold text-[#FFF4D6]">
                  <span>{equippedDef.name}</span>
                  <span className="font-num text-[#FFC83D]">
                    Воск Ур. {equippedBq.level}/{MAX_BEEQUIP_LEVEL}
                  </span>
                </div>
                <div className="text-[13px] font-bold text-[#3DDC6B] font-num">
                  {formatBeequipBonusSummary(equippedDef, equippedBq.level)}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {WAX_SHOP_OFFERS.map((offer) => {
                    const wDef = UNIFIED_ITEM_DEFS[offer.itemId];
                    const count = getItemCount(save, offer.itemId);
                    const canUse =
                      count > 0 &&
                      (offer.itemId === 'turpentine'
                        ? equippedBq.level > 1
                        : offer.itemId === 'swirled_wax'
                          ? true
                          : equippedBq.level < MAX_BEEQUIP_LEVEL);
                    return (
                      <Button
                        key={offer.itemId}
                        variant="ghost"
                        size="sm"
                        className="!px-2.5 !py-1 text-xs"
                        disabled={!canUse}
                        onClick={() => onApplyWax(equippedBq.uid, offer.itemId)}
                        title={`${wDef.name}: ${offer.effectLabel}`}
                      >
                        {wDef.shortName} ({count})
                      </Button>
                    );
                  })}
                </div>
              </Card>
            ) : freeBeequips.length === 0 ? (
              <div className="text-[13px] font-medium text-[#CDB68A]">
                Нет свободных биквипов. Купите их в Магазине → Биквипы.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {freeBeequips.map((bq) => {
                  const bqDef = BEEQUIP_BY_ID[bq.beequipId as BeequipId];
                  if (!bqDef) return null;
                  const compat = canEquipBeequipOnBee(bq.beequipId, bee);
                  return (
                    <Button
                      key={bq.uid}
                      variant="ghost"
                      size="sm"
                      disabled={!compat.ok}
                      onClick={() => onEquipBeequip(bq.uid, bee.uid)}
                      title={
                        compat.ok
                          ? formatBeequipBonusSummary(bqDef, bq.level)
                          : compat.reason === 'need_level'
                            ? `Нужен Ур. пчелы ${bqDef.minBeeLevel}+`
                            : 'Нужен другой цвет пчелы'
                      }
                      style={{ borderColor: `${bqDef.color}99` }}
                    >
                      + {bqDef.name} Ур.{bq.level}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          {!hasEmptySlot && (
            <label className="flex items-center gap-2 text-[13px] font-semibold text-[#CDB68A] pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={replaceSelectedSlot}
                onChange={(e) => onSetReplaceSelectedSlot(e.target.checked)}
                className="accent-[#FFC83D] w-4 h-4"
              />
              <span>Заменить эту пчелу при выведении нового яйца</span>
            </label>
          )}
        </Card>
      </div>
    </motion.aside>
  );
};
