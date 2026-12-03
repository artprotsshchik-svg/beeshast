import { BEE_SPECIES, TOKEN_META } from '../catalog';
import {
  addColoredPollenBatch,
  getColorPollenBuffMultiplier,
  getFieldAt,
  getGatherCoefficient,
  getGiftedBonuses,
  getNearestField,
  getSwarmAttackMultiplier,
  isBackpackFull,
  recordQuestProgress,
} from '../logic';
import { soundEngine } from '../audio';
import type { AbilityTokenEntity, BeeActor } from '../render/types';
import type { PollenByColor } from '../types';
import type { EngineRuntimeContext } from './EngineContext';

export class TokenController {
  public tokens: AbilityTokenEntity[] = [];

  public clear() {
    this.tokens = [];
  }

  public spawnNearPlayer(bee: BeeActor, ctx: EngineRuntimeContext) {
    if (this.tokens.length >= 8) return;
    const species = BEE_SPECIES[bee.speciesId];
    const pool = species.tokenPool;
    const kind = pool[Math.floor(Math.random() * pool.length)] ?? 'pollen_mark';
    const meta = TOKEN_META[kind];

    const pos = ctx.getPlayerPos();
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 130;
    const x = pos.x + Math.cos(angle) * dist;
    const y = pos.y + Math.sin(angle) * dist;

    this.tokens.push({
      id: ctx.nextId(),
      kind,
      speciesId: species.id,
      x,
      y,
      label: meta.label,
      color: meta.color,
      life: 10.5,
      pulse: 0,
    });

    ctx.spawnParticles(x, y, meta.color, 4, 80);
  }

  public update(dt: number, ctx: EngineRuntimeContext) {
    const pos = ctx.getPlayerPos();
    const tokenMagnetRange = 88;
    const tokenMagnetSpeed = 210;

    for (let i = this.tokens.length - 1; i >= 0; i--) {
      const token = this.tokens[i];
      token.life -= dt;
      token.pulse += dt * 5;
      const dx = pos.x - token.x;
      const dy = pos.y - token.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 44 && dist <= tokenMagnetRange) {
        const pull = Math.min(dist, tokenMagnetSpeed * dt);
        token.x += (dx / dist) * pull;
        token.y += (dy / dist) * pull;
      }
      if (dist <= 46) {
        this.activateToken(token, ctx);
        this.tokens.splice(i, 1);
        continue;
      }
      if (token.life <= 0) {
        this.tokens.splice(i, 1);
      }
    }
  }

  public collectTokensInRadius(
    originX: number,
    originY: number,
    radius: number,
    ctx: EngineRuntimeContext,
  ): boolean {
    let grabbed = false;
    for (let i = this.tokens.length - 1; i >= 0; i--) {
      const t = this.tokens[i];
      if (Math.hypot(t.x - originX, t.y - originY) <= radius) {
        this.activateToken(t, ctx);
        this.tokens.splice(i, 1);
        grabbed = true;
      }
    }
    return grabbed;
  }

  public activateToken(token: AbilityTokenEntity, ctx: EngineRuntimeContext) {
    const save = ctx.getSaveState();
    const field = getFieldAt(token.x, token.y) ?? getNearestField(token.x, token.y);

    ctx.setSaveState((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        abilitiesTriggered: prev.stats.abilitiesTriggered + 1,
      },
    }));

    if (token.kind === 'bomb') {
      soundEngine.playAbility('bomb');
      ctx.addTrauma(0.3);
      ctx.spawnShockwave(token.x, token.y, 195, '#FB923C');
      ctx.spawnParticles(token.x, token.y, '#FB923C', 10, 190);

      const batch: PollenByColor = { white: 0, blue: 0, red: 0 };
      const coeff = getGatherCoefficient(save);
      const gifted = getGiftedBonuses(save.bees);
      const bombBonus = 1 + gifted.bombPollenBonus;
      const rSq = 195 * 195;
      const burstAmount =
        30 * coeff * field.pollenMult * field.bomberMult * bombBonus;
      const buffs = ctx.getBuffs();
      const elapsedSec = ctx.getElapsedSec();

      if (!isBackpackFull(save)) {
        ctx.forEachFlowerInBox(
          token.x - 195,
          token.x + 195,
          token.y - 195,
          token.y + 195,
          (f) => {
            if (f.pollen <= 0.5 || !ctx.isFlowerAccessible(f, save)) return true;
            const dx = f.x - token.x;
            const dy = f.y - token.y;
            if (dx * dx + dy * dy <= rSq) {
              const colorBuff = getColorPollenBuffMultiplier(
                buffs,
                f.pollenColor,
                elapsedSec,
                save,
              );
              const fieldBoost = ctx.getFieldBoostMultiplier(save, f.fieldId);
              const redBombBonus =
                f.pollenColor === 'red' ? 1 + gifted.redBombPollenBonus : 1;
              const blueAbilityBonus =
                f.pollenColor === 'blue' ? 1 + gifted.blueAbilityPollenBonus : 1;
              const take = Math.min(
                f.pollen,
                burstAmount * colorBuff * fieldBoost * redBombBonus * blueAbilityBonus,
              );
              f.pollen -= take;
              f.bounce = 1.0;
              if (f.pollen <= 0.5) {
                ctx.markFlowerHarvested(f, f.regrowDuration);
              }
              batch[f.pollenColor] += take;
            }
            return true;
          },
        );
      }
      const attackMult = getSwarmAttackMultiplier(buffs, save.bees, elapsedSec, save);
      for (const mob of ctx.getMobs()) {
        if (mob.hp > 0 && Math.hypot(mob.x - token.x, mob.y - token.y) <= 210) {
          ctx.damageMob(mob, burstAmount * 1.3 * attackMult);
        }
      }
      for (const boss of ctx.getBosses()) {
        if (boss.hp > 0 && Math.hypot(boss.x - token.x, boss.y - token.y) <= 230) {
          ctx.damageBoss(boss, burstAmount * 1.45 * attackMult);
        }
      }
      const totalBurst = batch.white + batch.blue + batch.red;
      if (totalBurst > 0) {
        let added = 0;
        let addedByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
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
          ctx.pulseBackpack(1);
          ctx.emitColoredPollenNumbers(addedByColor, token.x, token.y - 24);
        }
      }
      return;
    }

    const meta = TOKEN_META[token.kind];
    ctx.applyBuff(token.kind);
    soundEngine.playTokenPickup();
    ctx.spawnShockwave(token.x, token.y, 64, meta.color);
    ctx.spawnParticles(token.x, token.y, meta.color, 9, 145);
    if (token.kind === 'inspire') {
      ctx.spawnShockwave(token.x, token.y, 175, meta.color);
    }
    ctx.emitHudSnapshot();
  }
}
