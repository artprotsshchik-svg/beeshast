import React from 'react';
import { motion } from 'motion/react';
import { Clock, FastForward, FlaskConical, X } from 'lucide-react';
import {
  BLENDER_RECIPE_BY_ID,
  BLENDER_RECIPES,
  UNIFIED_ITEM_DEFS,
} from '../game/catalog';
import {
  canCraftRecipe,
  formatNum,
  getBlenderSpeedMultiplier,
  getBlenderSpeedupTicketCost,
  getItemCount,
  isBlenderReady,
} from '../game/logic';
import type {
  BlenderJob,
  BlenderRecipeId,
  GameSaveState,
  ItemId,
} from '../game/types';
import { BlenderTabSvgIcon, ItemSvgIcon, TicketIcon } from './Icons';
import { Badge, Button, Card, Chip, Panel, ProgressBar } from './ui';

interface BlenderModalProps {
  save: GameSaveState;
  hudBlenderQueue?: BlenderJob | null;
  onStartCraft: (recipeId: BlenderRecipeId, count?: number) => void;
  onCollectCraft: () => void;
  onSpeedUpCraft: () => void;
  onClose: () => void;
}

const KEY_MATERIALS: ItemId[] = [
  'royal_jelly',
  'moon_charm',
  'magic_bean',
  'soft_wax',
  'hard_wax',
  'strawberry',
  'blueberry',
  'pineapple',
  'sunflower_seed',
];

export const BlenderModal: React.FC<BlenderModalProps> = ({
  save,
  hudBlenderQueue,
  onStartCraft,
  onCollectCraft,
  onSpeedUpCraft,
  onClose,
}) => {
  const speedMult = getBlenderSpeedMultiplier(save);
  const speedPct = Math.round((speedMult - 1) * 100);
  const job = hudBlenderQueue ?? save.blenderQueue ?? null;
  const jobRecipe = job ? BLENDER_RECIPE_BY_ID[job.recipeId as BlenderRecipeId] : null;
  const jobOutDef = jobRecipe ? UNIFIED_ITEM_DEFS[jobRecipe.outputItemId] : null;
  const jobReady = job ? isBlenderReady(job) : false;
  const jobRemSec = job
    ? Math.max(0, (job.durationSec - job.progressSec) / Math.max(1, speedMult))
    : 0;
  const jobPct = job
    ? Math.min(100, Math.max(0, Math.round((job.progressSec / Math.max(1, job.durationSec)) * 100)))
    : 0;
  const speedupTickets = job ? getBlenderSpeedupTicketCost(job, speedMult) : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      data-testid="blender-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Блендер на площади улья"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#120A05]/72 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[680px]"
        onClick={(e) => e.stopPropagation()}
      >
        <Panel
          radius="xl"
          className="w-full max-h-[88vh]"
          header={
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#1C3346] border border-[#4DB8FF]/70 flex items-center justify-center shrink-0">
                <BlenderTabSvgIcon className="w-8 h-8" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-extrabold text-base sm:text-lg leading-tight text-[#FFF4D6] truncate">
                  Блендер на площади улья
                </h2>
                <div className="text-xs font-semibold text-[#CDB68A] font-num">
                  Ускорение варки: <span className="text-[#4DB8FF]">+{speedPct}%</span> · Билеты:{' '}
                  <span className="text-[#FFC83D]">{formatNum(save.tickets)}</span> · Мёд:{' '}
                  <span className="text-[#FFC83D]">{formatNum(save.honey)}</span>
                </div>
              </div>
            </div>

            <Button
              variant="danger"
              size="sm"
              aria-label="Закрыть блендер"
              onClick={onClose}
              className="!p-2 !rounded-xl"
            >
              <X className="w-4.5 h-4.5" />
            </Button>
          </div>
        }
      >
        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto ui-scroll p-4 space-y-3.5">
          {/* Active Queue */}
          <Card tone={jobReady ? 'success' : 'info'} radius="lg" className="p-3.5 space-y-2.5">
            {job && jobOutDef && jobRecipe ? (
              <>
                <div className="flex items-center justify-between gap-2 text-sm font-display font-bold text-[#FFF4D6]">
                  <span className="flex items-center gap-2 min-w-0">
                    <ItemSvgIcon itemId={jobRecipe.outputItemId} className="w-6 h-6 shrink-0" />
                    <span className="truncate">
                      {jobOutDef.name} ×{jobRecipe.outputCount * job.count}
                    </span>
                  </span>
                  <span className="font-num font-extrabold text-[#4DB8FF] whitespace-nowrap shrink-0">
                    {jobReady ? 'Готово!' : `${Math.ceil(jobRemSec)}с (${jobPct}%)`}
                  </span>
                </div>
                <ProgressBar
                  value={jobReady ? 100 : jobPct}
                  max={100}
                  tone={jobReady ? 'success' : 'info'}
                  height="sm"
                />
                <div className="flex items-center justify-end gap-2">
                  {jobReady ? (
                    <Button variant="primary" size="sm" onClick={onCollectCraft}>
                      Забрать из блендера!
                    </Button>
                  ) : (
                    <Button
                      variant="buy"
                      size="sm"
                      disabled={save.tickets < speedupTickets}
                      onClick={onSpeedUpCraft}
                    >
                      <FastForward className="w-4 h-4 shrink-0" />
                      <span>Ускорить · {speedupTickets}</span>
                      <TicketIcon className="w-4 h-4 shrink-0" />
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <div className="text-[13px] font-semibold text-[#FFF4D6] flex items-center gap-2">
                <FlaskConical className="w-4 h-4 shrink-0 text-[#4DB8FF]" />
                <span>Блендер свободен. Выберите рецепт ниже, чтобы запустить варку.</span>
              </div>
            )}
          </Card>

          {/* Materials overview */}
          <div className="flex flex-wrap gap-1.5 text-xs font-num">
            {KEY_MATERIALS.map((matId) => {
              const def = UNIFIED_ITEM_DEFS[matId];
              const count = getItemCount(save, matId);
              return (
                <Chip
                  key={matId}
                  tone={count > 0 ? 'neutral' : 'neutral'}
                  title={def.description}
                  className="!py-1"
                >
                  <ItemSvgIcon itemId={matId} className="w-4 h-4 shrink-0" />
                  <span>{def.shortName}:</span>
                  <b className={count > 0 ? 'text-[#3DDC6B]' : 'text-[#CDB68A]'}>{count}</b>
                </Chip>
              );
            })}
          </div>

          {/* Recipes */}
          <div className="space-y-2.5">
            {BLENDER_RECIPES.map((recipe) => {
              const outDef = UNIFIED_ITEM_DEFS[recipe.outputItemId];
              const ownedOut = getItemCount(save, recipe.outputItemId);
              const busy = Boolean(job);
              const can1 = !busy && canCraftRecipe(save, recipe.id, 1);
              const can3 = !busy && canCraftRecipe(save, recipe.id, 3);
              const can5 = !busy && canCraftRecipe(save, recipe.id, 5);
              const adjSec = Math.max(2, Math.round(recipe.durationSec / speedMult));

              return (
                <Card key={recipe.id} radius="lg" className="p-3.5 space-y-2">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                      <ItemSvgIcon itemId={recipe.outputItemId} className="w-8 h-8" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-bold text-[15px] text-[#FFF4D6] flex items-center gap-2 flex-wrap">
                        <span>
                          {outDef.name} ×{recipe.outputCount}
                        </span>
                        <span className="text-xs font-num font-bold text-[#3DDC6B]">
                          (есть {ownedOut})
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-num font-bold text-[#4DB8FF]">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          {adjSec}с
                        </span>
                      </div>
                      <div className="text-[13px] text-[#CDB68A] mt-0.5">
                        {recipe.description}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-num font-bold">
                      <Badge tone={save.honey >= recipe.honeyCost ? 'success' : 'danger'} size="sm">
                        {formatNum(recipe.honeyCost)} мёда
                      </Badge>
                      {Object.entries(recipe.ingredients).map(([ingId, req]) => {
                        if (!req) return null;
                        const have = getItemCount(save, ingId);
                        const iDef = UNIFIED_ITEM_DEFS[ingId as ItemId];
                        const met = have >= req;
                        return (
                          <Badge key={ingId} tone={met ? 'success' : 'danger'} size="sm">
                            <ItemSvgIcon itemId={ingId as ItemId} className="w-3.5 h-3.5 shrink-0" />
                            <span>{iDef?.shortName ?? ingId} {have}/{req}</span>
                          </Badge>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {([
                        { count: 1, ok: can1 },
                        { count: 3, ok: can3 },
                        { count: 5, ok: can5 },
                      ] as const).map((opt) => (
                        <Button
                          key={opt.count}
                          variant="buy"
                          size="sm"
                          disabled={!opt.ok}
                          onClick={() => onStartCraft(recipe.id, opt.count)}
                        >
                          ×{opt.count}
                        </Button>
                      ))}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
        </Panel>
      </motion.div>
    </motion.div>
  );
};
