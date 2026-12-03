import { BLENDER_RECIPE_BY_ID, UNIFIED_ITEM_DEFS } from '../catalog';
import type { BlenderRecipeId, GameSaveState } from '../types';
import { addInventoryItem, consumeInventoryItem, getItemCount } from './items';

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
