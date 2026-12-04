import React from 'react';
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
import { BlenderTabSvgIcon, TicketIcon } from './Icons';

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
    <div
      data-testid="blender-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0F0A06]/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[680px] max-h-[88vh] flex flex-col bss-panel-shell rounded-2xl overflow-hidden text-[color:var(--ui-text)] animate-banner-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b-2 border-[#C8B28B] bg-[#EFE3CB] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#DCEEFB] border border-sky-400 flex items-center justify-center shrink-0">
              <BlenderTabSvgIcon className="w-8 h-8" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-extrabold text-base sm:text-lg leading-tight text-[#1A130C] truncate">
                Блендер на площади улья
              </h2>
              <div className="text-xs font-semibold text-[#4A3E31] font-num">
                Ускорение варки: +{speedPct}% · Билеты: {formatNum(save.tickets)} · Мёд:{' '}
                {formatNum(save.honey)}
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="Закрыть блендер"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#E4D3B3] hover:bg-[#D6C198] border border-[#BFA882] text-[#1A130C] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#FAF6ED]">
          {/* Active Queue */}
          <div className="p-3.5 rounded-2xl bg-[#E8F3FA] border border-sky-400 space-y-2.5">
            {job && jobOutDef && jobRecipe ? (
              <>
                <div className="flex items-center justify-between gap-2 text-sm font-display font-bold text-[#1A130C]">
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: jobOutDef.color }}
                    />
                    <span className="truncate">
                      {jobOutDef.name} ×{jobRecipe.outputCount * job.count}
                    </span>
                  </span>
                  <span className="font-num font-extrabold text-[#0369A1] whitespace-nowrap shrink-0">
                    {jobReady ? 'Готово!' : `${Math.ceil(jobRemSec)}с (${jobPct}%)`}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#CBDDE8] rounded-full overflow-hidden border border-sky-300">
                  <div
                    className="h-full transition-[width] duration-200 rounded-full"
                    style={{
                      width: `${jobReady ? 100 : jobPct}%`,
                      backgroundColor: jobReady ? '#15803D' : '#0284C7',
                    }}
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  {jobReady ? (
                    <button
                      type="button"
                      onClick={onCollectCraft}
                      className="px-4 py-2 rounded-xl bss-gloss bg-gradient-to-b from-[#16A34A] to-[#15803D] hover:brightness-105 text-white border border-[#064E3B] font-display font-bold text-[13px] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Забрать из блендера!
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={save.tickets < speedupTickets}
                      onClick={onSpeedUpCraft}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-display font-bold text-[13px] font-num whitespace-nowrap shrink-0 ${
                        save.tickets >= speedupTickets
                          ? 'bss-gloss bg-gradient-to-b from-[#FDE047] to-[#EA8C00] hover:brightness-105 text-[#1A130C] border border-[#78350F] cursor-pointer'
                          : 'bg-[#DDD0B8] text-[#524434] border border-[#B8A382] cursor-not-allowed'
                      }`}
                    >
                      <FastForward className="w-4 h-4 shrink-0" />
                      <span>Ускорить · {speedupTickets}</span>
                      <TicketIcon className="w-4 h-4 shrink-0" />
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="text-[13px] font-semibold text-[#0C4A6E] flex items-center gap-2">
                <FlaskConical className="w-4 h-4 shrink-0 text-[#0284C7]" />
                <span>Блендер свободен. Выберите рецепт ниже, чтобы запустить варку.</span>
              </div>
            )}
          </div>

          {/* Materials overview */}
          <div className="flex flex-wrap gap-1.5 text-xs font-num">
            {KEY_MATERIALS.map((matId) => {
              const def = UNIFIED_ITEM_DEFS[matId];
              const count = getItemCount(save, matId);
              return (
                <span
                  key={matId}
                  title={def.description}
                  className="px-2.5 py-1 rounded-lg bg-[#F1E6D2] border border-[#BFA882] font-semibold text-[#1A130C]"
                >
                  {def.shortName}: <b className="text-[#046C4E]">{count}</b>
                </span>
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
                <div
                  key={recipe.id}
                  className="p-3.5 rounded-2xl bg-[#F4EAD7] border border-[#C6B08A] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="font-display font-bold text-[15px] text-[#1A130C] flex items-center gap-2 flex-wrap">
                        <span
                          className="w-3.5 h-3.5 rounded-full inline-block shrink-0"
                          style={{ backgroundColor: outDef.color }}
                        />
                        <span>
                          {outDef.name} ×{recipe.outputCount}
                        </span>
                        <span className="text-xs font-num font-bold text-[#046C4E]">
                          (есть {ownedOut})
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-num font-bold text-[#0369A1]">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          {adjSec}с
                        </span>
                      </div>
                      <div className="text-[13px] text-[#4A3E31] mt-0.5">
                        {recipe.description}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-num font-bold">
                      <span
                        className={`px-2 py-0.5 rounded-md border ${
                          save.honey >= recipe.honeyCost
                            ? 'bg-emerald-50 border-emerald-400 text-[#046C4E]'
                            : 'bg-rose-50 border-rose-400 text-[#B91C1C]'
                        }`}
                      >
                        {formatNum(recipe.honeyCost)} мёда
                      </span>
                      {Object.entries(recipe.ingredients).map(([ingId, req]) => {
                        if (!req) return null;
                        const have = getItemCount(save, ingId);
                        const iDef = UNIFIED_ITEM_DEFS[ingId as ItemId];
                        const met = have >= req;
                        return (
                          <span
                            key={ingId}
                            className={`px-2 py-0.5 rounded-md border ${
                              met
                                ? 'bg-emerald-50 border-emerald-400 text-[#046C4E]'
                                : 'bg-rose-50 border-rose-400 text-[#B91C1C]'
                            }`}
                          >
                            {iDef?.shortName ?? ingId} {have}/{req}
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {([
                        { count: 1, ok: can1 },
                        { count: 3, ok: can3 },
                        { count: 5, ok: can5 },
                      ] as const).map((opt) => (
                        <button
                          key={opt.count}
                          type="button"
                          disabled={!opt.ok}
                          onClick={() => onStartCraft(recipe.id, opt.count)}
                          className={`px-3 py-1.5 rounded-xl font-display font-bold text-xs font-num whitespace-nowrap shrink-0 ${
                            opt.ok
                              ? 'bss-gloss bg-gradient-to-b from-[#FDE047] to-[#EA8C00] hover:brightness-105 text-[#1A130C] border border-[#78350F] cursor-pointer'
                              : 'bg-[#DDD0B8] text-[#524434] border border-[#B8A382] cursor-not-allowed'
                          }`}
                        >
                          ×{opt.count}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
