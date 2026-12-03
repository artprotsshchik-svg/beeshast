import { BEAR_QUESTS, BEARS, CONSUMABLE_ITEMS } from '../catalog';
import type {
  ActiveQuestTrackerEntry,
  BearId,
  BearQuestProgress,
  BossKind,
  FieldId,
  GameSaveState,
  MobKind,
  PollenByColor,
  QuestDef,
  QuestObjective,
} from '../types';
import { formatNum } from './format';
import { buildInventoryFromState, syncLegacyContainersFromInventory } from './items';

export function createInitialBearQuests(): Record<BearId, BearQuestProgress> {
  return {
    black_bear: { questIndex: 0, objectives: {}, completedCount: 0 },
    brown_bear: { questIndex: 0, objectives: {}, completedCount: 0 },
    mother_bear: { questIndex: 0, objectives: {}, completedCount: 0 },
    panda_bear: { questIndex: 0, objectives: {}, completedCount: 0 },
  };
}

export function getBearQuestView(
  state: GameSaveState,
  bearId: BearId,
): {
  quest: QuestDef | null;
  objectives: QuestObjective[];
  progress: Record<string, number>;
  isComplete: boolean;
  completedCount: number;
} {
  const chain = BEAR_QUESTS[bearId] ?? [];
  const entry = state.bearQuests?.[bearId] ?? {
    questIndex: 0,
    objectives: {},
    completedCount: 0,
  };
  if (chain.length === 0) {
    return {
      quest: null,
      objectives: [],
      progress: {},
      isComplete: false,
      completedCount: entry.completedCount,
    };
  }

  const bearMeta = BEARS.find((b) => b.id === bearId);
  let quest: QuestDef | null = null;
  let scale = 1;

  if (entry.questIndex < chain.length) {
    quest = chain[entry.questIndex];
  } else if (bearMeta?.repeatableAfterChain) {
    const repeatIdx = (entry.questIndex - chain.length) % chain.length;
    const cycle = Math.floor((entry.questIndex - chain.length) / chain.length) + 1;
    quest = chain[repeatIdx];
    scale = Math.pow(1.65, cycle);
  }

  if (!quest) {
    return {
      quest: null,
      objectives: [],
      progress: {},
      isComplete: false,
      completedCount: entry.completedCount,
    };
  }

  const objectives = quest.objectives.map((obj) => ({
    ...obj,
    target:
      obj.type === 'bee_count' || obj.type === 'defeat_boss'
        ? obj.target
        : Math.round(obj.target * scale),
  }));

  const progress: Record<string, number> = {};
  let allDone = true;
  for (const obj of objectives) {
    const val =
      obj.type === 'bee_count'
        ? state.bees.length
        : Math.min(obj.target, entry.objectives[obj.id] ?? 0);
    progress[obj.id] = val;
    if (val < obj.target) allDone = false;
  }

  return {
    quest,
    objectives,
    progress,
    isComplete: allDone,
    completedCount: entry.completedCount,
  };
}

export function recordQuestProgress(
  state: GameSaveState,
  event: {
    fieldId?: FieldId | null;
    pollenByColor?: Partial<PollenByColor>;
    convertedHoney?: number;
    mobKind?: MobKind;
    bossKind?: BossKind;
    treatsFed?: number;
  },
): GameSaveState {
  const prevQuests = state.bearQuests ?? createInitialBearQuests();
  let changed = false;
  const nextQuests: Record<BearId, BearQuestProgress> = { ...prevQuests };

  const totalBatchPollen =
    (event.pollenByColor?.white ?? 0) +
    (event.pollenByColor?.blue ?? 0) +
    (event.pollenByColor?.red ?? 0);

  for (const bear of BEARS) {
    const view = getBearQuestView(state, bear.id);
    if (!view.quest) continue;

    const entry = prevQuests[bear.id] ?? {
      questIndex: 0,
      objectives: {},
      completedCount: 0,
    };
    let entryChanged = false;
    const nextObj = { ...entry.objectives };

    for (const obj of view.objectives) {
      let delta = 0;
      if (obj.type === 'field_pollen' && event.fieldId && obj.fieldId === event.fieldId) {
        delta = totalBatchPollen;
      } else if (obj.type === 'color_pollen' && obj.pollenColor && event.pollenByColor) {
        delta = event.pollenByColor[obj.pollenColor] ?? 0;
      } else if (obj.type === 'total_pollen') {
        delta = totalBatchPollen;
      } else if (obj.type === 'convert_honey' && event.convertedHoney) {
        delta = event.convertedHoney;
      } else if (obj.type === 'defeat_mobs' && event.mobKind) {
        if (!obj.mobKind || obj.mobKind === 'any' || obj.mobKind === event.mobKind) {
          delta = 1;
        }
      } else if (obj.type === 'defeat_boss' && event.bossKind) {
        if (!obj.bossKind || obj.bossKind === 'any' || obj.bossKind === event.bossKind) {
          delta = 1;
        }
      } else if (obj.type === 'feed_treats' && event.treatsFed) {
        delta = event.treatsFed;
      }

      if (delta > 0) {
        const cur = nextObj[obj.id] ?? 0;
        const nextVal = Math.min(obj.target, cur + delta);
        if (nextVal > cur) {
          nextObj[obj.id] = nextVal;
          entryChanged = true;
        }
      }
    }

    if (entryChanged) {
      nextQuests[bear.id] = { ...entry, objectives: nextObj };
      changed = true;
    }
  }

  return changed ? { ...state, bearQuests: nextQuests } : state;
}

export function claimBearQuest(
  state: GameSaveState,
  bearId: BearId,
): { ok: boolean; questTitle?: string; reward?: QuestDef['reward']; state: GameSaveState } {
  const view = getBearQuestView(state, bearId);
  if (!view.quest || !view.isComplete) {
    return { ok: false, state };
  }

  const bearMeta = BEARS.find((b) => b.id === bearId);
  const chainLen = (BEAR_QUESTS[bearId] ?? []).length;
  const entry = state.bearQuests[bearId];
  const cycle =
    bearMeta?.repeatableAfterChain && entry.questIndex >= chainLen
      ? Math.floor((entry.questIndex - chainLen) / chainLen) + 1
      : 0;
  const rewardScale = cycle > 0 ? Math.pow(1.45, cycle) : 1;

  const r = view.quest.reward;
  const honeyAdd = Math.round((r.honey ?? 0) * rewardScale);
  const treatsAdd = Math.round((r.treats ?? 0) * rewardScale);
  const ticketsAdd = r.tickets ?? 0;
  const starAdd = r.starTreats ?? 0;

  const nextInv = buildInventoryFromState(state);
  if (treatsAdd > 0) {
    nextInv.treat = (nextInv.treat ?? 0) + treatsAdd;
  }
  if (starAdd > 0) {
    nextInv.star_treat = (nextInv.star_treat ?? 0) + starAdd;
  }
  if (r.eggId) {
    nextInv[r.eggId] = (nextInv[r.eggId] ?? 0) + 1;
  }
  if (r.items) {
    for (const k of CONSUMABLE_ITEMS) {
      const add = r.items[k] ?? 0;
      if (add > 0) {
        nextInv[k] = (nextInv[k] ?? 0) + add;
      }
    }
  }

  return {
    ok: true,
    questTitle: view.quest.title,
    reward: r,
    state: {
      ...state,
      honey: state.honey + honeyAdd,
      tickets: state.tickets + ticketsAdd,
      ...syncLegacyContainersFromInventory(state, nextInv),
      bearQuests: {
        ...state.bearQuests,
        [bearId]: {
          questIndex: entry.questIndex + 1,
          objectives: {},
          completedCount: entry.completedCount + 1,
        },
      },
      stats: {
        ...state.stats,
        totalHoney: state.stats.totalHoney + honeyAdd,
        runHoney: (state.stats.runHoney ?? 0) + honeyAdd,
        questsCompleted: (state.stats.questsCompleted ?? 0) + 1,
      },
    },
  };
}

export function getActiveQuestTrackers(state: GameSaveState): ActiveQuestTrackerEntry[] {
  const list: ActiveQuestTrackerEntry[] = [];
  for (const bear of BEARS) {
    const view = getBearQuestView(state, bear.id);
    if (!view.quest) continue;
    let sumRatio = 0;
    for (const obj of view.objectives) {
      const cur = view.progress[obj.id] ?? 0;
      sumRatio += Math.min(1, cur / Math.max(1, obj.target));
    }
    const ratio = sumRatio / Math.max(1, view.objectives.length);
    const firstPending =
      view.objectives.find((o) => (view.progress[o.id] ?? 0) < o.target) ??
      view.objectives[0];
    const pCur = firstPending ? Math.floor(view.progress[firstPending.id] ?? 0) : 0;
    const progressLabel = view.isComplete
      ? `Готово! Поговори с ${bear.name.split(' ')[0]}`
      : firstPending
        ? `${firstPending.label}: ${formatNum(pCur)}/${formatNum(firstPending.target)}`
        : '';
    list.push({
      bearId: bear.id,
      bearName: bear.name,
      accentColor: bear.accentColor,
      questTitle: view.quest.title,
      progressLabel,
      ratio,
      canComplete: view.isComplete,
    });
  }
  return list;
}
