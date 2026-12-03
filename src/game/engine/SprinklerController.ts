import { FIELD_BY_ID, SPRINKLER_BY_ID } from '../catalog';
import {
  addColoredPollenBatch,
  getColorPollenBuffMultiplier,
  getCurrentSprinkler,
  getFieldAt,
  getGatherCoefficient,
  isFieldGateOpen,
  recordQuestProgress,
} from '../logic';
import { soundEngine } from '../audio';
import type { FieldId, GameSaveState, PlacedSprinkler, PollenByColor } from '../types';
import type { EngineRuntimeContext } from './EngineContext';

export class SprinklerController {
  public placedSprinklers: PlacedSprinkler[] = [];
  public animPhase = 0;
  private harvestAccum = 0;

  public clear() {
    this.placedSprinklers = [];
    this.harvestAccum = 0;
  }

  public getRegrowBoostAt(fieldId: FieldId, fx: number, fy: number): number {
    let regrowBoost = 1;
    for (let i = 0; i < this.placedSprinklers.length; i++) {
      const sp = this.placedSprinklers[i];
      if (sp.fieldId !== fieldId) continue;
      const sDef = SPRINKLER_BY_ID[sp.sprinklerId];
      if (sDef && Math.hypot(fx - sp.x, fy - sp.y) <= sDef.radius) {
        regrowBoost = Math.max(regrowBoost, sDef.regrowBoost);
      }
    }
    return regrowBoost;
  }

  public placeSprinkler(ctx: EngineRuntimeContext) {
    if (ctx.getPhase() !== 'playing') return;
    const save = ctx.getSaveState();
    const def = getCurrentSprinkler(save);
    if (!def) {
      ctx.showBanner(
        'Нет спринклера!',
        'Купите Спринклер в Магазине',
        '#38BDF8',
        2.1,
      );
      return;
    }

    const pos = ctx.getPlayerPos();
    const field = getFieldAt(pos.x, pos.y);
    if (!field) {
      ctx.showBanner(
        'Встаньте на поле!',
        'Спринклер устанавливается только на цветочном поле',
        '#FBBF24',
        2.0,
      );
      return;
    }
    if (!isFieldGateOpen(save, field.requiredBees)) return;

    const existingNearIdx = this.placedSprinklers.findIndex(
      (s) => Math.hypot(s.x - pos.x, s.y - pos.y) <= 44,
    );
    if (existingNearIdx >= 0) {
      this.placedSprinklers.splice(existingNearIdx, 1);
    } else if (this.placedSprinklers.length >= def.maxPlaced) {
      this.placedSprinklers.shift();
    }

    this.placedSprinklers.push({
      id: `sp-${Date.now()}-${Math.random()}`,
      sprinklerId: def.id,
      fieldId: field.id,
      x: pos.x,
      y: pos.y,
    });
    ctx.spawnShockwave(pos.x, pos.y, def.radius * 0.65, def.accentColor);
    ctx.spawnParticles(pos.x, pos.y, def.accentColor, 8, 120);
    soundEngine.playSprinklerPlace();
    ctx.showBanner(
      `${def.name} установлен!`,
      `${this.placedSprinklers.length}/${def.maxPlaced} на полях`,
      def.accentColor,
      1.8,
    );
    ctx.emitHudSnapshot();
  }

  public update(
    dt: number,
    save: GameSaveState,
    backpackFull: boolean,
    ctx: EngineRuntimeContext,
  ) {
    if (this.placedSprinklers.length === 0) return;
    this.animPhase += dt * 4.2;
    this.harvestAccum += dt;
    if (this.harvestAccum < 0.5) return;
    const stepSec = this.harvestAccum;
    this.harvestAccum = 0;

    if (backpackFull) return;

    const coeff = getGatherCoefficient(save);
    const buffs = ctx.getBuffs();
    const elapsedSec = ctx.getElapsedSec();

    for (const sp of this.placedSprinklers) {
      const def = SPRINKLER_BY_ID[sp.sprinklerId];
      const field = FIELD_BY_ID[sp.fieldId];
      if (!def || !field) continue;

      const batch: PollenByColor = { white: 0, blue: 0, red: 0 };
      const r = def.radius;
      const rSq = r * r;
      let hits = 0;
      const fieldBoost = ctx.getFieldBoostMultiplier(save, field.id);

      ctx.forEachFlowerInBox(sp.x - r, sp.x + r, sp.y - r, sp.y + r, (f) => {
        if (f.pollen <= 0.5 || hits >= 6 || !ctx.isFlowerAccessible(f, save)) {
          return true;
        }
        const dx = f.x - sp.x;
        const dy = f.y - sp.y;
        if (dx * dx + dy * dy <= rSq) {
          const colorBuff = getColorPollenBuffMultiplier(
            buffs,
            f.pollenColor,
            elapsedSec,
            save,
          );
          const want =
            def.powerPerSec *
            stepSec *
            0.35 *
            coeff *
            field.pollenMult *
            colorBuff *
            fieldBoost;
          const take = Math.min(f.pollen, want);
          f.pollen -= take;
          f.bounce = 0.75;
          if (f.pollen <= 0.5) {
            ctx.markFlowerHarvested(f, f.regrowDuration);
          }
          batch[f.pollenColor] += take;
          hits++;
        }
        return true;
      });

      const total = batch.white + batch.blue + batch.red;
      if (total > 0) {
        let addedByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
        let added = 0;
        ctx.setSaveState((prev) => {
          const res = addColoredPollenBatch(prev, batch);
          added = res.added;
          addedByColor = res.addedByColor;
          return recordQuestProgress(res.state, {
            fieldId: field.id,
            pollenByColor: res.addedByColor,
          });
        });
        if (added > 0) {
          ctx.addBackpackColors(addedByColor);
          ctx.onFieldPollenGathered(field.id, added);
          ctx.spawnParticles(sp.x, sp.y - 6, def.accentColor, 2, 70);
          ctx.emitColoredPollenNumbers(addedByColor, sp.x, sp.y - 26);
        }
      }
    }
  }
}
