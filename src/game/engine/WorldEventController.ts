import { soundEngine } from '../audio';
import {
  FIELD_BY_ID,
  FIELDS,
  HONEYSTORM_DROP_INTERVAL_SEC,
  HONEYSTORM_DURATION_SEC,
  SPROUT_LIFETIME_SEC,
  SPROUT_SPAWN_INTERVAL_SEC,
  SPROUT_TIER_BY_ID,
  STICK_BUG_DURATION_SEC,
  STICK_BUG_RELOCATE_INTERVAL_SEC,
  UNIFIED_ITEM_DEFS,
} from '../catalog';
import {
  addDirectHoney,
  addInventoryItem,
  applySproutRewards,
  applyStickBugRewards,
  canStartHoneystorm,
  canStartStickBug,
  computeSproutPollenTarget,
  computeSproutRewards,
  computeStickBugMaxHp,
  consumeInventoryItem,
  getFieldAt,
  isFieldGateOpen,
  pickSproutField,
  rollSproutTier,
  startHoneystormSave,
  startStickBugSave,
} from '../logic';
import type {
  ActiveSproutEntity,
  HoneyDropEntity,
  StickBugEntity,
  StickTotemEntity,
} from '../render/types';
import type { FieldDef, FieldId, GameSaveState, ItemId } from '../types';
import type { EngineRuntimeContext } from './EngineContext';

export class WorldEventController {
  public activeSprout: ActiveSproutEntity | null = null;
  public honeystormRemainingSec = 0;
  public honeyDrops: HoneyDropEntity[] = [];
  public stickBug: StickBugEntity | null = null;
  public stickTotems: StickTotemEntity[] = [];

  private wildSproutTimer = 36; // First wild sprout arrives relatively early
  private honeystormDropTimer = 0;

  public clear() {
    this.activeSprout = null;
    this.honeystormRemainingSec = 0;
    this.honeyDrops = [];
    this.stickBug = null;
    this.stickTotems = [];
    this.wildSproutTimer = 36;
    this.honeystormDropTimer = 0;
  }

  public plantMagicBean(
    targetField: FieldDef,
    ctx: EngineRuntimeContext,
  ): boolean {
    const save = ctx.getSaveState();
    if (!isFieldGateOpen(save, targetField.requiredBees)) {
      ctx.showBanner(
        'Поле закрыто',
        `Нужно ${targetField.requiredBees} пчёл`,
        '#FBBF24',
        2.0,
      );
      return false;
    }
    if (this.activeSprout) {
      ctx.showBanner(
        'Росток уже растёт!',
        `${SPROUT_TIER_BY_ID[this.activeSprout.tierId].name} на поле «${FIELD_BY_ID[this.activeSprout.fieldId].shortName}»`,
        '#4ADE80',
        2.2,
      );
      return false;
    }

    let ok = false;
    ctx.setSaveState((prev) => {
      const res = consumeInventoryItem(prev, 'magic_bean', 1);
      ok = res.ok;
      return res.state;
    });
    if (!ok) {
      ctx.showBanner(
        'Нет Волшебных бобов!',
        'Купите бобы в Магазине за билеты',
        '#FBBF24',
        2.0,
      );
      return false;
    }

    const pos = ctx.getPlayerPos();
    const isOnField = getFieldAt(pos.x, pos.y)?.id === targetField.id;
    const sx = isOnField
      ? Math.max(
          targetField.cx - targetField.halfW + 46,
          Math.min(targetField.cx + targetField.halfW - 46, pos.x),
        )
      : targetField.cx;
    const sy = isOnField
      ? Math.max(
          targetField.cy - targetField.halfH + 46,
          Math.min(targetField.cy + targetField.halfH - 46, pos.y),
        )
      : targetField.cy;

    this.spawnSproutOnField(targetField, sx, sy, true, ctx);
    return true;
  }

  private spawnSproutOnField(
    field: FieldDef,
    x: number,
    y: number,
    fromMagicBean: boolean,
    ctx: EngineRuntimeContext,
  ) {
    const tier = rollSproutTier(Math.random(), fromMagicBean ? 1.85 : 1);
    const pollenMax = computeSproutPollenTarget(field, tier.id);
    this.activeSprout = {
      id: ctx.nextId(),
      tierId: tier.id,
      fieldId: field.id,
      x,
      y,
      pollenRemaining: pollenMax,
      pollenMax,
      remainingSec: SPROUT_LIFETIME_SEC,
      pulse: 0,
      popHit: 0,
    };
    soundEngine.playSprinklerPlace();
    ctx.spawnShockwave(x, y, 130, tier.color);
    ctx.spawnParticles(x, y - 10, tier.color, 12, 140);
    ctx.showBanner(
      `${tier.name} появился!`,
      `${field.shortName} · Соберите ${pollenMax} пыльцы на этом поле`,
      tier.color,
      2.8,
    );
    ctx.emitHudSnapshot();
  }

  public onFieldPollenGathered(
    fieldId: FieldId,
    pollenAmount: number,
    ctx: EngineRuntimeContext,
  ) {
    if (!this.activeSprout || pollenAmount <= 0) return;
    if (this.activeSprout.fieldId !== fieldId) return;

    this.activeSprout.pollenRemaining = Math.max(
      0,
      this.activeSprout.pollenRemaining - pollenAmount,
    );
    this.activeSprout.popHit = 0.25;

    if (this.activeSprout.pollenRemaining <= 0) {
      this.popActiveSprout(ctx);
    }
  }

  private popActiveSprout(ctx: EngineRuntimeContext) {
    const sprout = this.activeSprout;
    if (!sprout) return;
    this.activeSprout = null;
    this.wildSproutTimer = SPROUT_SPAWN_INTERVAL_SEC;

    const field = FIELD_BY_ID[sprout.fieldId] ?? FIELDS[0];
    const tier = SPROUT_TIER_BY_ID[sprout.tierId];
    const rewards = computeSproutRewards(sprout.tierId, field, Math.random());

    ctx.setSaveState((prev) => applySproutRewards(prev, rewards, Date.now()));

    soundEngine.playQuestComplete();
    ctx.addTrauma(0.32);
    ctx.spawnShockwave(sprout.x, sprout.y, 200, tier.color);
    ctx.spawnParticles(sprout.x, sprout.y - 12, tier.color, 20, 190);
    ctx.spawnHoneyOrbToCounter(sprout.x, sprout.y - 14);
    ctx.spawnCritText(
      sprout.x,
      sprout.y - 42,
      `${tier.name}! +${rewards.honey} мёда`,
      tier.color,
    );

    // Scatter a few bonus golden honey droplets right around the popped sprout
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 36 + Math.random() * 44;
      this.honeyDrops.push({
        id: ctx.nextId(),
        x: sprout.x + Math.cos(ang) * dist,
        y: sprout.y + Math.sin(ang) * dist,
        fallProgress: 0.25,
        life: 12,
        maxLife: 12,
        pulse: Math.random() * Math.PI * 2,
      });
    }

    const dropsText = rewards.items
      .slice(0, 3)
      .map((d) => `${UNIFIED_ITEM_DEFS[d.itemId]?.shortName ?? d.itemId} ×${d.count}`)
      .join(', ');
    ctx.showBanner(
      `${tier.name} созрел!`,
      `+${rewards.honey} мёда · +${rewards.treats} угощ. · +${rewards.tickets} бил. · ${dropsText}`,
      tier.color,
      3.4,
    );
    ctx.emitHudSnapshot();
  }

  public startHoneystorm(ctx: EngineRuntimeContext): boolean {
    const save = ctx.getSaveState();
    const now = Date.now();
    const check = canStartHoneystorm(save, now);
    if (!check.ok) {
      if (check.reason === 'need_bees') {
        ctx.showBanner(
          'Мало пчёл для шторма!',
          'Откройте 5 пчёл для вызова Медового шторма',
          '#FBBF24',
          2.2,
        );
      } else {
        ctx.showBanner(
          'Шторм заряжается',
          `Подождите ещё ${check.remainingSec} сек.`,
          '#FBBF24',
          2.0,
        );
      }
      return false;
    }

    let started = false;
    ctx.setSaveState((prev) => {
      const res = startHoneystormSave(prev, now);
      started = res.ok;
      return res.state;
    });
    if (!started) return false;

    this.honeystormRemainingSec = HONEYSTORM_DURATION_SEC;
    this.honeystormDropTimer = 0.1;
    soundEngine.playQuestComplete();
    const pos = ctx.getPlayerPos();
    ctx.spawnShockwave(pos.x, pos.y, 240, '#FACC15');
    ctx.showBanner(
      'Медовый шторм начался!',
      'Собирайте золотые капли мёда и бонусные предметы',
      '#FACC15',
      3.0,
    );
    ctx.emitHudSnapshot();
    return true;
  }

  public startStickBug(ctx: EngineRuntimeContext): boolean {
    const save = ctx.getSaveState();
    const now = Date.now();
    const check = canStartStickBug(save, now);
    if (!check.ok) {
      if (check.reason === 'need_bees') {
        ctx.showBanner(
          'Нужно 10 пчёл!',
          'Испытание Палочника открывается при 10 пчёлах',
          '#84CC16',
          2.2,
        );
      } else {
        ctx.showBanner(
          'Палочник отдыхает',
          `Вызов будет готов через ${check.remainingSec} сек.`,
          '#FBBF24',
          2.0,
        );
      }
      return false;
    }

    if (this.stickBug?.active) {
      ctx.showBanner(
        'Испытание уже идёт!',
        `Палочник на поле «${FIELD_BY_ID[this.stickBug.fieldId].shortName}»`,
        '#84CC16',
        2.0,
      );
      return false;
    }

    let started = false;
    ctx.setSaveState((prev) => {
      const res = startStickBugSave(prev, now);
      started = res.ok;
      return res.state;
    });
    if (!started) return false;

    const field = this.pickStickBugField(save);
    const maxHp = computeStickBugMaxHp(save.bees.length);
    this.stickBug = {
      active: true,
      fieldId: field.id,
      x: field.cx,
      y: field.cy,
      targetX: field.cx,
      targetY: field.cy,
      hp: maxHp,
      maxHp,
      totalDamage: 0,
      remainingSec: STICK_BUG_DURATION_SEC,
      relocateTimer: STICK_BUG_RELOCATE_INTERVAL_SEC,
      moveTimer: 1.5,
      attackTimer: 3.4,
      hitFlash: 0,
      wave: 1,
    };
    this.spawnTotemsOnField(field, maxHp, ctx);

    soundEngine.playGateOpen();
    ctx.spawnShockwave(field.cx, field.cy, 180, '#84CC16');
    ctx.showBanner(
      'Испытание Палочника!',
      `Найдите Жука-палочника на поле «${field.shortName}»!`,
      '#84CC16',
      3.2,
    );
    ctx.emitHudSnapshot();
    return true;
  }

  private pickStickBugField(save: GameSaveState, excludeId?: FieldId): FieldDef {
    const unlocked = FIELDS.filter((f) => isFieldGateOpen(save, f.requiredBees));
    const filtered = unlocked.filter((f) => f.id !== excludeId);
    const pool = filtered.length > 0 ? filtered : unlocked;
    const preferred = pool.filter(
      (f) => f.id === 'clover' || f.id === 'pineapple' || f.id === 'pumpkin' || f.id === 'sunflower',
    );
    const finalPool = preferred.length > 0 ? preferred : pool;
    return finalPool[Math.floor(Math.random() * finalPool.length)] ?? FIELDS[0];
  }

  private spawnTotemsOnField(
    field: FieldDef,
    bugMaxHp: number,
    ctx: EngineRuntimeContext,
  ) {
    this.stickTotems = [];
    const totemHp = Math.max(180, Math.round(bugMaxHp * 0.2));
    const offsets = [
      { dx: -95, dy: -55 },
      { dx: 95, dy: 55 },
    ];
    for (const off of offsets) {
      this.stickTotems.push({
        id: ctx.nextId(),
        fieldId: field.id,
        x: Math.max(
          field.cx - field.halfW + 34,
          Math.min(field.cx + field.halfW - 34, field.cx + off.dx),
        ),
        y: Math.max(
          field.cy - field.halfH + 34,
          Math.min(field.cy + field.halfH - 34, field.cy + off.dy),
        ),
        hp: totemHp,
        maxHp: totemHp,
        hitFlash: 0,
        pulse: Math.random() * Math.PI * 2,
      });
    }
  }

  public damageStickTarget(
    x: number,
    y: number,
    range: number,
    dmg: number,
    ctx: EngineRuntimeContext,
  ): boolean {
    if (!this.stickBug || !this.stickBug.active) return false;
    let hit = false;

    for (let i = this.stickTotems.length - 1; i >= 0; i--) {
      const totem = this.stickTotems[i];
      if (totem.hp <= 0) continue;
      if (Math.hypot(totem.x - x, totem.y - y) <= range + 16) {
        hit = true;
        totem.hp = Math.max(0, totem.hp - dmg);
        totem.hitFlash = 0.16;
        this.stickBug.totalDamage += Math.round(dmg);
        ctx.spawnParticles(totem.x, totem.y - 12, '#84CC16', 3, 95);
        if (totem.hp <= 0) {
          this.stickTotems.splice(i, 1);
          this.stickBug.totalDamage += 140;
          soundEngine.playSuccess();
          ctx.spawnShockwave(totem.x, totem.y, 90, '#A3E635');
          ctx.spawnCritText(totem.x, totem.y - 34, 'Тотем сломан! +140', '#BEF264');
          ctx.setSaveState((prev) => addDirectHoney(prev, 75));
        }
        return true;
      }
    }

    const bug = this.stickBug;
    if (Math.hypot(bug.x - x, bug.y - y) <= range + 28) {
      hit = true;
      const hasShield = this.stickTotems.some((t) => t.hp > 0);
      const effectiveDmg = Math.max(1, dmg * (hasShield ? 0.5 : 1));
      bug.hp -= effectiveDmg;
      bug.totalDamage += Math.round(effectiveDmg);
      bug.hitFlash = 0.16;
      ctx.spawnParticles(bug.x, bug.y - 18, '#BEF264', 3, 110);

      if (bug.hp <= 0) {
        bug.wave += 1;
        bug.totalDamage += 300;
        const save = ctx.getSaveState();
        bug.maxHp = Math.round(computeStickBugMaxHp(save.bees.length) * (1 + (bug.wave - 1) * 0.45));
        bug.hp = bug.maxHp;
        soundEngine.playQuestComplete();
        ctx.spawnShockwave(bug.x, bug.y, 150, '#BEF264');
        ctx.spawnCritText(
          bug.x,
          bug.y - 46,
          `ВОЛНА ${bug.wave}! +300 очков`,
          '#FACC15',
        );
        const curField = FIELD_BY_ID[bug.fieldId] ?? FIELDS[0];
        this.spawnTotemsOnField(curField, bug.maxHp, ctx);
      }
    }

    return hit;
  }

  public update(dt: number, save: GameSaveState, ctx: EngineRuntimeContext) {
    const pos = ctx.getPlayerPos();
    const activeField = ctx.getActiveField(save);

    // 1. Wild Sprout spawning & countdown
    if (this.activeSprout) {
      this.activeSprout.pulse += dt * 4.2;
      this.activeSprout.popHit = Math.max(0, this.activeSprout.popHit - dt);
      this.activeSprout.remainingSec -= dt;
      if (this.activeSprout.remainingSec <= 0) {
        const expiredField = FIELD_BY_ID[this.activeSprout.fieldId];
        this.activeSprout = null;
        this.wildSproutTimer = SPROUT_SPAWN_INTERVAL_SEC;
        if (expiredField) {
          ctx.showBanner(
            'Росток завял',
            `Поле «${expiredField.shortName}» ждёт следующий росток`,
            '#94A3B8',
            2.0,
          );
        }
      }
    } else {
      this.wildSproutTimer -= dt;
      if (this.wildSproutTimer <= 0) {
        const field = pickSproutField(save, Math.random());
        const fx = field.cx + (Math.random() - 0.5) * Math.max(40, field.halfW * 0.9);
        const fy = field.cy + (Math.random() - 0.5) * Math.max(40, field.halfH * 0.9);
        this.spawnSproutOnField(field, fx, fy, false, ctx);
      }
    }

    // 2. Honey Storm rain
    if (this.honeystormRemainingSec > 0) {
      this.honeystormRemainingSec = Math.max(0, this.honeystormRemainingSec - dt);
      this.honeystormDropTimer -= dt;
      if (this.honeystormDropTimer <= 0) {
        this.honeystormDropTimer = HONEYSTORM_DROP_INTERVAL_SEC;
        for (let i = 0; i < 2; i++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 55 + Math.random() * 210;
          this.honeyDrops.push({
            id: ctx.nextId(),
            x: pos.x + Math.cos(ang) * dist,
            y: pos.y + Math.sin(ang) * dist,
            fallProgress: 0,
            life: 11,
            maxLife: 11,
            pulse: Math.random() * Math.PI * 2,
          });
        }
      }
      if (this.honeystormRemainingSec <= 0) {
        ctx.showBanner(
          'Медовый шторм стих',
          'Соберите оставшиеся золотые капли!',
          '#FDE047',
          2.0,
        );
      }
    }

    // 3. Honey Drops update & pickup
    for (let i = this.honeyDrops.length - 1; i >= 0; i--) {
      const drop = this.honeyDrops[i];
      drop.pulse += dt * 5;
      if (drop.fallProgress < 1) {
        drop.fallProgress = Math.min(1, drop.fallProgress + dt * 2.2);
      } else {
        drop.life -= dt;
      }
      if (drop.life <= 0) {
        this.honeyDrops.splice(i, 1);
        continue;
      }
      if (
        drop.fallProgress >= 0.75 &&
        Math.hypot(drop.x - pos.x, drop.y - pos.y) <= 44
      ) {
        this.collectHoneyDrop(drop, save, activeField, ctx);
        this.honeyDrops.splice(i, 1);
      }
    }

    // 4. Stick Bug Challenge update
    if (this.stickBug && this.stickBug.active) {
      const bug = this.stickBug;
      bug.remainingSec -= dt;
      bug.hitFlash = Math.max(0, bug.hitFlash - dt);
      bug.relocateTimer -= dt;
      bug.moveTimer -= dt;

      for (const totem of this.stickTotems) {
        totem.pulse += dt * 4;
        totem.hitFlash = Math.max(0, totem.hitFlash - dt);
      }

      if (bug.remainingSec <= 0) {
        this.finishStickBugChallenge(ctx);
        return;
      }

      if (bug.relocateTimer <= 0) {
        bug.relocateTimer = STICK_BUG_RELOCATE_INTERVAL_SEC;
        const nextField = this.pickStickBugField(save, bug.fieldId);
        bug.fieldId = nextField.id;
        bug.x = nextField.cx;
        bug.y = nextField.cy;
        bug.targetX = nextField.cx;
        bug.targetY = nextField.cy;
        if (this.stickTotems.length === 0) {
          this.spawnTotemsOnField(nextField, bug.maxHp, ctx);
        } else {
          for (const t of this.stickTotems) {
            t.fieldId = nextField.id;
            t.x = nextField.cx + (Math.random() - 0.5) * 140;
            t.y = nextField.cy + (Math.random() - 0.5) * 90;
          }
        }
        ctx.spawnShockwave(bug.x, bug.y, 130, '#84CC16');
        ctx.showBanner(
          'Палочник перепрыгнул!',
          `Ищите его на поле «${nextField.shortName}»`,
          '#BEF264',
          2.4,
        );
      }

      const curField = FIELD_BY_ID[bug.fieldId] ?? FIELDS[0];
      if (bug.moveTimer <= 0) {
        bug.moveTimer = 1.6 + Math.random() * 1.1;
        bug.targetX = curField.cx + (Math.random() - 0.5) * Math.max(40, curField.halfW * 1.1);
        bug.targetY = curField.cy + (Math.random() - 0.5) * Math.max(40, curField.halfH * 1.1);
      }
      const dx = bug.targetX - bug.x;
      const dy = bug.targetY - bug.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const step = Math.min(dist, 125 * dt);
        bug.x += (dx / dist) * step;
        bug.y += (dy / dist) * step;
      }
    }
  }

  private collectHoneyDrop(
    drop: HoneyDropEntity,
    save: GameSaveState,
    activeField: FieldDef,
    ctx: EngineRuntimeContext,
  ) {
    const honeyAmt = Math.round(
      24 + save.bees.length * 10 + activeField.pollenMult * 12,
    );
    const roll = Math.random();
    let bonusLabel = '';
    let bonusItem: ItemId | null = null;
    let bonusTickets = 0;

    if (roll < 0.08) {
      bonusTickets = 1;
      bonusLabel = '+1 бил.';
    } else if (roll < 0.22) {
      bonusItem = 'gumdrops';
      bonusLabel = '+1 конф.';
    } else if (roll < 0.3) {
      bonusItem = 'royal_jelly';
      bonusLabel = '+1 желе';
    } else if (roll < 0.65) {
      bonusItem = 'treat';
      bonusLabel = '+1 угощ.';
    }

    ctx.setSaveState((prev) => {
      let next = addDirectHoney(prev, honeyAmt);
      if (bonusTickets > 0) {
        next = { ...next, tickets: next.tickets + bonusTickets };
      }
      if (bonusItem) {
        next = addInventoryItem(next, bonusItem, 1);
      }
      return next;
    });

    soundEngine.playTokenPickup();
    ctx.spawnParticles(drop.x, drop.y - 6, '#FACC15', 5, 110);
    ctx.spawnHoneyOrbToCounter(drop.x, drop.y - 6);
    ctx.spawnRoutineGroupedText(
      drop.x,
      drop.y - 22,
      honeyAmt,
      'honey',
      '#FACC15',
    );
    if (bonusLabel) {
      ctx.spawnCritText(drop.x, drop.y - 42, bonusLabel, '#FEF08A');
    }
  }

  private finishStickBugChallenge(ctx: EngineRuntimeContext) {
    const bug = this.stickBug;
    this.stickBug = null;
    this.stickTotems = [];
    if (!bug) return;

    let summary: ReturnType<typeof applyStickBugRewards>['summary'] | null = null;
    ctx.setSaveState((prev) => {
      const res = applyStickBugRewards(prev, bug.totalDamage, Date.now());
      summary = res.summary;
      return res.state;
    });

    if (!summary) return;
    const finalSummary = summary as ReturnType<typeof applyStickBugRewards>['summary'];
    soundEngine.playQuestComplete();
    const pos = ctx.getPlayerPos();
    ctx.spawnHoneyOrbToCounter(pos.x, pos.y - 20);
    const itemDesc = finalSummary.items
      .slice(0, 3)
      .map((d) => `${UNIFIED_ITEM_DEFS[d.itemId]?.shortName ?? d.itemId} ×${d.count}`)
      .join(', ');
    ctx.showBanner(
      `${finalSummary.rankLabel}: ${bug.totalDamage} урона`,
      `+${finalSummary.honey} мёда · +${finalSummary.tickets} бил. · ${itemDesc}`,
      '#84CC16',
      4.0,
    );
    ctx.emitHudSnapshot();
  }
}
