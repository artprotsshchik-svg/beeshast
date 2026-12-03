import { BEE_SPECIES, TOKEN_META } from '../catalog';
import {
  addColoredPollenBatch,
  addDirectHoney,
  addInventoryItem,
  addTabbyLoveStack,
  getActiveSynergies,
  getColorPollenBuffMultiplier,
  getDigitalDriveBonuses,
  getFieldAt,
  getFieldWindBonus,
  getGatherCoefficient,
  getGiftedBonuses,
  getNearestField,
  getSwarmAttackMultiplier,
  isBackpackFull,
  recordQuestProgress,
} from '../logic';
import { soundEngine } from '../audio';
import type { AbilityTokenEntity, BeeActor, FlowerEntity } from '../render/types';
import type { PollenByColor } from '../types';
import type { EngineRuntimeContext } from './EngineContext';

export class TokenController {
  public tokens: AbilityTokenEntity[] = [];

  public clear() {
    this.tokens = [];
  }

  public spawnNearPlayer(bee: BeeActor, ctx: EngineRuntimeContext) {
    if (this.tokens.length >= 10) return;
    const species = BEE_SPECIES[bee.speciesId];
    const pool = species.tokenPool;
    const kind = pool[Math.floor(Math.random() * pool.length)] ?? 'pollen_mark';
    const meta = TOKEN_META[kind];

    const pos = ctx.getPlayerPos();
    const angle = Math.random() * Math.PI * 2;
    const dist = 95 + Math.random() * 165;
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
    const tokenMagnetRange = 110;
    const tokenMagnetSpeed = 245;

    for (let i = this.tokens.length - 1; i >= 0; i--) {
      const token = this.tokens[i];
      token.life -= dt;
      token.pulse += dt * 5;
      const dx = pos.x - token.x;
      const dy = pos.y - token.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 48 && dist <= tokenMagnetRange) {
        const pull = Math.min(dist, tokenMagnetSpeed * dt);
        token.x += (dx / dist) * pull;
        token.y += (dy / dist) * pull;
      }
      if (dist <= 52) {
        this.tokens.splice(i, 1);
        this.activateToken(token, ctx);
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
        this.tokens.splice(i, 1);
        this.activateToken(t, ctx);
        grabbed = true;
      }
    }
    return grabbed;
  }

  private collectFlowersList(
    flowers: FlowerEntity[],
    basePower: number,
    fieldPollenMult: number,
    ctx: EngineRuntimeContext,
    options?: {
      instantConvertRatio?: number;
      directHoneyRatio?: number;
      colorBonus?: (f: FlowerEntity) => number;
      fxColor?: string;
    },
  ) {
    const save = ctx.getSaveState();
    const buffs = ctx.getBuffs();
    const elapsedSec = ctx.getElapsedSec();
    const field = getFieldAt(ctx.getPlayerPos().x, ctx.getPlayerPos().y) ?? getNearestField(ctx.getPlayerPos().x, ctx.getPlayerPos().y);

    const batch: PollenByColor = { white: 0, blue: 0, red: 0 };
    let directHoney = 0;

    for (const f of flowers) {
      if (f.pollen <= 0.5 || !ctx.isFlowerAccessible(f, save)) continue;
      const colorBuff = getColorPollenBuffMultiplier(buffs, f.pollenColor, elapsedSec, save);
      const fieldBoost = ctx.getFieldBoostMultiplier(save, f.fieldId);
      const mult = options?.colorBonus ? options.colorBonus(f) : 1;
      const rawTake = Math.min(f.pollen, basePower * fieldPollenMult * colorBuff * fieldBoost * mult);
      f.pollen -= rawTake;
      f.bounce = 1.0;
      if (f.pollen <= 0.5) {
        ctx.markFlowerHarvested(f, f.regrowDuration);
      }
      const windInstant = getFieldWindBonus(save, f.fieldId).instantConvertBonus;
      const icRatio = Math.max(0, Math.min(0.95, (options?.instantConvertRatio ?? 0) + windInstant));
      const instantHoney = rawTake * icRatio;
      const backpackPollen = rawTake - instantHoney;
      batch[f.pollenColor] += backpackPollen;
      directHoney += instantHoney + rawTake * (options?.directHoneyRatio ?? 0);
      if (options?.fxColor) {
        ctx.spawnParticles(f.x, f.y - 6, options.fxColor, 2, 110);
      }
    }

    const totalBatch = batch.white + batch.blue + batch.red;
    if (totalBatch > 0 || directHoney > 0) {
      let added = 0;
      let addedByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
      const roundedHoney = Math.round(directHoney);
      ctx.setSaveState((prev) => {
        let next = prev;
        if (totalBatch > 0) {
          const res = addColoredPollenBatch(next, batch);
          added = res.added;
          addedByColor = res.addedByColor;
          next = recordQuestProgress(res.state, {
            fieldId: field.id,
            pollenByColor: res.addedByColor,
          });
        }
        if (roundedHoney > 0) {
          next = addDirectHoney(next, roundedHoney);
        }
        return next;
      });
      if (added > 0) {
        ctx.addBackpackColors(addedByColor);
        ctx.pulseBackpack(0.9);
        ctx.onFieldPollenGathered(field.id, added);
        ctx.emitColoredPollenNumbers(addedByColor, ctx.getPlayerPos().x, ctx.getPlayerPos().y - 32);
      }
      if (roundedHoney > 0) {
        ctx.spawnRoutineGroupedText(
          ctx.getPlayerPos().x + 12,
          ctx.getPlayerPos().y - 64,
          roundedHoney,
          'honey',
          '#FACC15',
        );
      }
    }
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

    const coeff = getGatherCoefficient(save);
    const gifted = getGiftedBonuses(save.bees);
    const buffs = ctx.getBuffs();
    const elapsedSec = ctx.getElapsedSec();
    const attackMult = getSwarmAttackMultiplier(buffs, save.bees, elapsedSec, save);

    if (token.kind === 'bomb') {
      soundEngine.playAbility('bomb');
      ctx.addTrauma(0.3);
      ctx.spawnShockwave(token.x, token.y, 240, '#FB923C');
      ctx.spawnParticles(token.x, token.y, '#FB923C', 10, 190);

      const batch: PollenByColor = { white: 0, blue: 0, red: 0 };
      const bombBonus = 1 + gifted.bombPollenBonus;
      const rSq = 240 * 240;
      const burstAmount =
        30 * coeff * field.pollenMult * field.bomberMult * bombBonus;

      if (!isBackpackFull(save)) {
        ctx.forEachFlowerInBox(
          token.x - 240,
          token.x + 240,
          token.y - 240,
          token.y + 240,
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
      for (const mob of ctx.getMobs()) {
        if (mob.hp > 0 && Math.hypot(mob.x - token.x, mob.y - token.y) <= 260) {
          ctx.damageMob(mob, burstAmount * 1.3 * attackMult);
        }
      }
      for (const boss of ctx.getBosses()) {
        if (boss.hp > 0 && Math.hypot(boss.x - token.x, boss.y - token.y) <= 285) {
          ctx.damageBoss(boss, burstAmount * 1.45 * attackMult);
        }
      }
      for (const rm of ctx.getRoboMobs()) {
        if (rm.hp > 0 && Math.hypot(rm.x - token.x, rm.y - token.y) <= 270) {
          ctx.damageRoboMob(rm, burstAmount * 1.4 * attackMult);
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
          ctx.onFieldPollenGathered(field.id, added);
          ctx.emitColoredPollenNumbers(addedByColor, token.x, token.y - 24);
        }
      }
      return;
    }

    if (token.kind === 'tabby_love') {
      soundEngine.playAbility('bolt');
      let nextStacks = save.tabbyLoveStacks ?? 0;
      ctx.setSaveState((prev) => {
        const updated = addTabbyLoveStack(prev, 1);
        nextStacks = updated.tabbyLoveStacks ?? nextStacks;
        return updated;
      });
      const scratchFlowers: FlowerEntity[] = [];
      ctx.forEachFlowerInBox(
        token.x - 175,
        token.x + 175,
        token.y - 175,
        token.y + 175,
        (f) => {
          if (f.pollen > 0.5 && ctx.isFlowerAccessible(f, save)) scratchFlowers.push(f);
          return true;
        },
      );
      const picked = scratchFlowers.slice(0, 8);
      const loveMult = 1 + nextStacks * 0.01;
      this.collectFlowersList(picked, 18 * coeff * loveMult, field.pollenMult, ctx, {
        fxColor: '#FB923C',
      });
      ctx.spawnShockwave(token.x, token.y, 170, '#FB923C');
      ctx.spawnParticles(token.x, token.y, '#FB923C', 10, 175);
      ctx.spawnCritText(token.x, token.y - 30, `КОШАЧЬЯ ЛЮБОВЬ ×${nextStacks}!`, '#FB923C');
      ctx.emitHudSnapshot();
      return;
    }

    if (token.kind === 'beamstorm') {
      soundEngine.playAbility('bolt');
      ctx.triggerElectricFlash(0.22);
      const candidates: FlowerEntity[] = [];
      ctx.forEachFlowerInBox(
        token.x - 320,
        token.x + 320,
        token.y - 320,
        token.y + 320,
        (f) => {
          if (f.pollen > 0.5 && ctx.isFlowerAccessible(f, save)) candidates.push(f);
          return true;
        },
      );
      const picked = candidates.slice(0, 12);
      for (let i = 0; i < Math.min(6, picked.length); i++) {
        ctx.spawnLightning(
          [
            { x: token.x, y: token.y - 80 },
            { x: picked[i].x, y: picked[i].y },
          ],
          '#FEF08A',
        );
      }
      this.collectFlowersList(picked, 26 * coeff, field.pollenMult, ctx, {
        instantConvertRatio: 0.15,
        fxColor: '#FEF08A',
      });
      ctx.spawnShockwave(token.x, token.y, 265, '#FEF08A');
      ctx.spawnCritText(token.x, token.y - 34, 'СВЕТОВОЙ ЛИВЕНЬ!', '#FEF08A');
      ctx.emitHudSnapshot();
      return;
    }

    if (token.kind === 'impale') {
      soundEngine.playAbility('bomb');
      ctx.addTrauma(0.32);
      ctx.spawnShockwave(token.x, token.y, 290, '#F43F5E');
      ctx.spawnParticles(token.x, token.y, '#F43F5E', 14, 210);
      const spikeDmg = Math.max(45, (48 + save.bees.length * 16) * attackMult);
      let hits = 0;
      for (const mob of ctx.getMobs()) {
        if (mob.hp > 0 && Math.hypot(mob.x - token.x, mob.y - token.y) <= 430) {
          ctx.damageMob(mob, spikeDmg);
          ctx.spawnLightning(
            [
              { x: mob.x, y: mob.y + 18 },
              { x: mob.x, y: mob.y - 42 },
            ],
            '#38BDF8',
          );
          hits++;
        }
      }
      for (const boss of ctx.getBosses()) {
        if (boss.active && boss.hp > 0 && Math.hypot(boss.x - token.x, boss.y - token.y) <= 450) {
          ctx.damageBoss(boss, spikeDmg * 1.35);
          ctx.spawnLightning(
            [
              { x: boss.x, y: boss.y + 24 },
              { x: boss.x, y: boss.y - 54 },
            ],
            '#F43F5E',
          );
          hits++;
        }
      }
      for (const rm of ctx.getRoboMobs()) {
        if (rm.hp > 0 && Math.hypot(rm.x - token.x, rm.y - token.y) <= 440) {
          ctx.damageRoboMob(rm, spikeDmg * 1.25);
          ctx.spawnLightning(
            [
              { x: rm.x, y: rm.y + 18 },
              { x: rm.x, y: rm.y - 42 },
            ],
            '#22D3EE',
          );
          hits++;
        }
      }
      if (ctx.tryAttackWorldEventTarget(token.x, token.y, token.x, token.y, spikeDmg * 1.2)) {
        hits++;
      }
      const flowers: FlowerEntity[] = [];
      ctx.forEachFlowerInBox(
        token.x - 205,
        token.x + 205,
        token.y - 205,
        token.y + 205,
        (f) => {
          if (f.pollen > 0.5 && ctx.isFlowerAccessible(f, save)) flowers.push(f);
          return true;
        },
      );
      this.collectFlowersList(flowers.slice(0, 8), 22 * coeff, field.pollenMult, ctx, {
        fxColor: '#38BDF8',
      });
      ctx.spawnCritText(
        token.x,
        token.y - 34,
        hits > 0 ? `ПРОНЗАНИЕ! (${hits})` : 'ПРОНЗАНИЕ!',
        '#F43F5E',
      );
      ctx.emitHudSnapshot();
      return;
    }

    if (token.kind === 'gumdrop_barrage') {
      soundEngine.playAbility('bolt');
      ctx.applyBuff('gumdrops_boost');
      const candidates: FlowerEntity[] = [];
      ctx.forEachFlowerInBox(
        token.x - 270,
        token.x + 270,
        token.y - 270,
        token.y + 270,
        (f) => {
          if (f.pollen > 0.5 && ctx.isFlowerAccessible(f, save)) candidates.push(f);
          return true;
        },
      );
      this.collectFlowersList(candidates.slice(0, 10), 24 * coeff, field.pollenMult, ctx, {
        directHoneyRatio: 0.25,
        fxColor: '#F472B6',
      });
      ctx.spawnShockwave(token.x, token.y, 225, '#F472B6');
      ctx.spawnParticles(token.x, token.y, '#F472B6', 12, 165);
      ctx.spawnCritText(token.x, token.y - 30, 'ЖВАЧНЫЙ ЗАЛП!', '#F472B6');
      ctx.emitHudSnapshot();
      return;
    }

    if (token.kind === 'red_pulse' || token.kind === 'blue_pulse') {
      const isRed = token.kind === 'red_pulse';
      const fxColor = isRed ? '#EF4444' : '#3B82F6';
      soundEngine.playAbility('bolt');
      ctx.applyBuff(isRed ? 'red_boost' : 'blue_boost');
      const hasDuoSynergy = getActiveSynergies(save.bees).some(
        (s) => s.id === 'crimson_cobalt',
      );
      const synMult = hasDuoSynergy ? 1.35 : 1.0;

      const candidates: FlowerEntity[] = [];
      ctx.forEachFlowerInBox(
        token.x - 295,
        token.x + 295,
        token.y - 295,
        token.y + 295,
        (f) => {
          if (f.pollen > 0.5 && ctx.isFlowerAccessible(f, save)) candidates.push(f);
          return true;
        },
      );
      candidates.sort((a, b) => {
        const aMatch = a.pollenColor === (isRed ? 'red' : 'blue') ? 0 : 1;
        const bMatch = b.pollenColor === (isRed ? 'red' : 'blue') ? 0 : 1;
        return aMatch - bMatch;
      });
      this.collectFlowersList(candidates.slice(0, 14), 22 * coeff * synMult, field.pollenMult, ctx, {
        colorBonus: (f) => (f.pollenColor === (isRed ? 'red' : 'blue') ? 1.6 : 0.9),
        fxColor,
      });
      ctx.spawnShockwave(token.x, token.y, 265, fxColor);
      ctx.spawnCritText(
        token.x,
        token.y - 30,
        isRed ? 'КРАСНЫЙ ИМПУЛЬС!' : 'СИНИЙ ИМПУЛЬС!',
        fxColor,
      );
      ctx.emitHudSnapshot();
      return;
    }

    if (token.kind === 'tornado') {
      soundEngine.playAbility('bolt');
      const candidates: FlowerEntity[] = [];
      ctx.forEachFlowerInBox(
        token.x - 330,
        token.x + 330,
        token.y - 330,
        token.y + 330,
        (f) => {
          if (f.pollen > 0.5 && ctx.isFlowerAccessible(f, save)) candidates.push(f);
          return true;
        },
      );
      this.collectFlowersList(candidates.slice(0, 16), 24 * coeff, field.pollenMult, ctx, {
        fxColor: '#E0F2FE',
      });
      ctx.spawnShockwave(token.x, token.y, 305, '#E0F2FE');
      ctx.spawnParticles(token.x, token.y, '#7DD3FC', 14, 210);
      ctx.spawnCritText(token.x, token.y - 32, 'ТОРНАДО!', '#7DD3FC');

      // Pull & activate remaining tokens across the field (excluding other tornadoes to prevent loops)
      for (let i = this.tokens.length - 1; i >= 0; i--) {
        const other = this.tokens[i];
        if (other.kind !== 'tornado' && Math.hypot(other.x - token.x, other.y - token.y) <= 560) {
          this.tokens.splice(i, 1);
          this.activateToken(other, ctx);
        }
      }
      ctx.emitHudSnapshot();
      return;
    }

    if (token.kind === 'festive_gift') {
      soundEngine.playSuccess();
      ctx.applyBuff('festive_blessing');
      const honeyGift = Math.max(40, Math.round(save.bees.length * 22 * field.honeyMult));
      const gotTicket = Math.random() < 0.25 ? 1 : 0;
      ctx.setSaveState((prev) => {
        let next = addDirectHoney(prev, honeyGift);
        next = addInventoryItem(next, 'treat', 2);
        if (gotTicket > 0) {
          next = { ...next, tickets: next.tickets + gotTicket };
        }
        return next;
      });
      ctx.spawnShockwave(token.x, token.y, 215, '#22C55E');
      ctx.spawnParticles(token.x, token.y, '#EF4444', 10, 175);
      ctx.spawnParticles(token.x, token.y, '#22C55E', 10, 175);
      ctx.spawnCritText(
        token.x,
        token.y - 34,
        `ПОДАРОК! +${honeyGift} мёда${gotTicket ? ' +1🎫' : ''}`,
        '#4ADE80',
      );
      ctx.emitHudSnapshot();
      return;
    }

    if (token.kind === 'mind_hack') {
      soundEngine.playAbility('bolt');
      ctx.triggerElectricFlash(0.24);
      ctx.applyBuff('focus');
      const digital = getDigitalDriveBonuses(save);
      const glitchedDrives = save.roboChallenge?.digitalEnhancements?.glitchedDrives ?? 0;
      const maxTargets = 12 + Math.floor(glitchedDrives / 2);
      const candidates: FlowerEntity[] = [];
      ctx.forEachFlowerInBox(
        token.x - 305,
        token.x + 305,
        token.y - 305,
        token.y + 305,
        (f) => {
          if (f.pollen > 0.5 && ctx.isFlowerAccessible(f, save)) candidates.push(f);
          return true;
        },
      );
      const picked = candidates.slice(0, maxTargets);
      for (let i = 0; i < Math.min(5, picked.length); i++) {
        ctx.spawnLightning(
          [
            { x: token.x, y: token.y - 24 },
            { x: picked[i].x, y: picked[i].y },
          ],
          '#22D3EE',
        );
      }
      const powerMult = 1 + digital.pollenBonus;
      this.collectFlowersList(picked, 26 * coeff * powerMult, field.pollenMult, ctx, {
        instantConvertRatio: Math.min(0.65, 0.22 + digital.instantConvertRatio * 2),
        fxColor: '#22D3EE',
      });
      const hackDmg = Math.max(38, (35 + save.bees.length * 10 + glitchedDrives * 6) * attackMult);
      for (const rm of ctx.getRoboMobs()) {
        if (rm.hp > 0 && Math.hypot(rm.x - token.x, rm.y - token.y) <= 360) {
          ctx.damageRoboMob(rm, hackDmg);
        }
      }
      ctx.spawnShockwave(token.x, token.y, 265, '#22D3EE');
      ctx.spawnParticles(token.x, token.y, '#E879F9', 12, 185);
      ctx.spawnCritText(token.x, token.y - 34, 'ВЗЛОМ ПОЛЯ!', '#22D3EE');
      ctx.emitHudSnapshot();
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

