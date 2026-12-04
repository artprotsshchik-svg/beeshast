import { BLENDER_RECIPE_BY_ID, UNIFIED_ITEM_DEFS } from '../catalog';
import type { BlenderJob, BlenderRecipeId, GameSaveState } from '../types';
import { getGiftedBonuses } from './bees';
import { addInventoryItem, consumeInventoryItem, getItemCount } from './items';
import { clampNowMs } from './realtime';

export function getBlenderSpeedMultiplier(state: GameSaveState): number {
  const uniqueGifted = getGiftedBonuses(state.bees).uniqueGiftedSpeciesCount;
  return 1 + uniqueGifted * 0.04; // Научный медведь: +4% за каждый уникальный Одарённый вид // BSS-approx
}

export function isBlenderReady(job: BlenderJob | null | undefined): boolean {
  if (!job) return false;
  return job.durationSec > 0 && job.progressSec >= job.durationSec;
}

export function getBlenderSpeedupTicketCost(
  job: BlenderJob | null | undefined,
  speedMult = 1,
): number {
  if (!job || isBlenderReady(job)) return 0;
  const remCraftSec = Math.max(0, job.durationSec - job.progressSec);
  const remRealSec = remCraftSec / Math.max(1, speedMult);
  return Math.max(1, Math.ceil(remRealSec / 25)); // BSS-approx
}

export function canCraftRecipe(
  state: GameSaveState,
  recipeId: BlenderRecipeId,
  count = 1,
): boolean {
  const recipe = BLENDER_RECIPE_BY_ID[recipeId];
  const cleanCount = Math.floor(count);
  if (!recipe || cleanCount <= 0) return false;
  if (state.honey < recipe.honeyCost * cleanCount) return false;
  for (const [ingId, req] of Object.entries(recipe.ingredients)) {
    if ((req ?? 0) > 0 && getItemCount(state, ingId) < (req ?? 0) * cleanCount) {
      return false;
    }
  }
  return true;
}

export function craftBlenderRecipe(
  state: GameSaveState,
  recipeId: BlenderRecipeId,
  count = 1,
): { ok: boolean; state: GameSaveState; message: string } {
  const recipe = BLENDER_RECIPE_BY_ID[recipeId];
  const cleanCount = Math.floor(count);
  if (!recipe || cleanCount <= 0) {
    return { ok: false, state, message: 'Неверный рецепт' };
  }
  if (!canCraftRecipe(state, recipeId, cleanCount)) {
    return { ok: false, state, message: 'Недостаточно мёда или ингредиентов' };
  }

  let next: GameSaveState = {
    ...state,
    honey: state.honey - recipe.honeyCost * cleanCount,
  };

  for (const [ingId, req] of Object.entries(recipe.ingredients)) {
    if ((req ?? 0) > 0) {
      const res = consumeInventoryItem(next, ingId, (req ?? 0) * cleanCount);
      if (!res.ok) {
        return { ok: false, state, message: 'Недостаточно ингредиентов' };
      }
      next = res.state;
    }
  }

  const totalOut = recipe.outputCount * cleanCount;
  next = addInventoryItem(next, recipe.outputItemId, totalOut);
  next = {
    ...next,
    stats: {
      ...next.stats,
      upgradesBought: next.stats.upgradesBought + cleanCount,
    },
  };

  const outDef = UNIFIED_ITEM_DEFS[recipe.outputItemId];
  return {
    ok: true,
    state: next,
    message: `Скрафчено: ${outDef?.name ?? recipe.outputItemId} ×${totalOut}`,
  };
}

export function startBlenderCraft(
  state: GameSaveState,
  recipeId: BlenderRecipeId,
  count = 1,
  nowMs = Date.now(),
): {
  ok: boolean;
  state: GameSaveState;
  message: string;
  reason?: 'busy' | 'invalid' | 'missing_resources';
} {
  const recipe = BLENDER_RECIPE_BY_ID[recipeId];
  const cleanCount = Math.floor(count);
  if (!recipe || cleanCount <= 0) {
    return { ok: false, state, message: 'Неверный рецепт', reason: 'invalid' };
  }
  if (state.blenderQueue) {
    return {
      ok: false,
      state,
      message: 'Блендер уже занят — дождитесь окончания или ускорьте за билеты.',
      reason: 'busy',
    };
  }
  if (!canCraftRecipe(state, recipeId, cleanCount)) {
    return {
      ok: false,
      state,
      message: 'Недостаточно мёда или ингредиентов',
      reason: 'missing_resources',
    };
  }

  let next: GameSaveState = {
    ...state,
    honey: state.honey - recipe.honeyCost * cleanCount,
  };

  for (const [ingId, req] of Object.entries(recipe.ingredients)) {
    if ((req ?? 0) > 0) {
      const res = consumeInventoryItem(next, ingId, (req ?? 0) * cleanCount);
      if (!res.ok) {
        return {
          ok: false,
          state,
          message: 'Недостаточно ингредиентов',
          reason: 'missing_resources',
        };
      }
      next = res.state;
    }
  }

  const job: BlenderJob = {
    recipeId,
    count: cleanCount,
    durationSec: recipe.durationSec * cleanCount,
    progressSec: 0,
    startedAtMs: clampNowMs(nowMs, 0),
  };

  const outDef = UNIFIED_ITEM_DEFS[recipe.outputItemId];
  return {
    ok: true,
    state: {
      ...next,
      blenderQueue: job,
    },
    message: `Запущен крафт: ${outDef?.name ?? recipe.outputItemId} ×${recipe.outputCount * cleanCount}`,
  };
}

export const craftRecipe = startBlenderCraft;

export function advanceBlenderQueue(
  state: GameSaveState,
  dtSec: number,
): GameSaveState {
  const job = state.blenderQueue;
  if (!job || dtSec <= 0 || isBlenderReady(job)) return state;
  const speed = getBlenderSpeedMultiplier(state);
  const nextProgress = Math.min(job.durationSec, job.progressSec + dtSec * speed);
  if (nextProgress === job.progressSec) return state;
  return {
    ...state,
    blenderQueue: {
      ...job,
      progressSec: nextProgress,
    },
  };
}

export function collectBlenderCraft(state: GameSaveState): {
  ok: boolean;
  state: GameSaveState;
  outputItemId?: string;
  outputCount?: number;
  message: string;
} {
  const job = state.blenderQueue;
  if (!job) {
    return { ok: false, state, message: 'В блендере пусто' };
  }
  if (!isBlenderReady(job)) {
    return { ok: false, state, message: 'Крафт ещё не завершён' };
  }
  const recipe = BLENDER_RECIPE_BY_ID[job.recipeId];
  if (!recipe) {
    return {
      ok: false,
      state: { ...state, blenderQueue: null },
      message: 'Рецепт устарел',
    };
  }
  const totalOut = recipe.outputCount * job.count;
  let next = addInventoryItem(state, recipe.outputItemId, totalOut);
  next = {
    ...next,
    blenderQueue: null,
    stats: {
      ...next.stats,
      upgradesBought: next.stats.upgradesBought + job.count,
    },
  };
  const outDef = UNIFIED_ITEM_DEFS[recipe.outputItemId];
  return {
    ok: true,
    state: next,
    outputItemId: recipe.outputItemId,
    outputCount: totalOut,
    message: `Готово из блендера: ${outDef?.name ?? recipe.outputItemId} ×${totalOut}!`,
  };
}

export function speedUpBlenderWithTickets(state: GameSaveState): {
  ok: boolean;
  state: GameSaveState;
  ticketsSpent: number;
  message: string;
} {
  const job = state.blenderQueue;
  if (!job) {
    return { ok: false, state, ticketsSpent: 0, message: 'В блендере пусто' };
  }
  if (isBlenderReady(job)) {
    const col = collectBlenderCraft(state);
    return { ok: col.ok, state: col.state, ticketsSpent: 0, message: col.message };
  }
  const ticketCost = getBlenderSpeedupTicketCost(job, getBlenderSpeedMultiplier(state));
  if ((state.tickets ?? 0) < ticketCost) {
    return {
      ok: false,
      state,
      ticketsSpent: 0,
      message: `Нужно ${ticketCost} билет(ов) для ускорения`,
    };
  }
  const completed: GameSaveState = {
    ...state,
    tickets: state.tickets - ticketCost,
    blenderQueue: {
      ...job,
      progressSec: job.durationSec,
    },
  };
  const col = collectBlenderCraft(completed);
  return {
    ok: col.ok,
    state: col.state,
    ticketsSpent: ticketCost,
    message: `${col.message} (-${ticketCost} бил.)`,
  };
}
