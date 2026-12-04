import { soundEngine } from '../audio';
import {
  ANT_CHALLENGE_DURATION_SEC,
  ANT_MOB_BY_KIND,
  ANT_MOB_VARIANTS,
  FIELD_BY_ID,
  FIELDS,
  GUMDROP_DROP_INTERVAL_SEC,
  GUMDROP_RAIN_DURATION_SEC,
  HONEYSTORM_DROP_INTERVAL_SEC,
  HONEYSTORM_DURATION_SEC,
  METEOR_DROP_INTERVAL_SEC,
  METEOR_SHOWER_DURATION_SEC,
  ROBO_MOBS,
  ROBO_UPGRADE_BY_ID,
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
  addSticker,
  applyAntChallengeRewards,
  applySproutRewards,
  applyStickBugRewards,
  buyRoboRunUpgrade,
  canStartGumdropRain,
  canStartHoneystorm,
  canStartMeteorShower,
  canStartStickBug,
  completeCurrentRoboRound,
  computeGumdropDropReward,
  computeMeteorDropReward,
  computeSproutPollenTarget,
  computeSproutRewards,
  computeStickBugMaxHp,
  consumeInventoryItem,
  finishRoboChallengeRun,
  getFieldAt,
  isFieldGateOpen,
  isRoboRoundObjectiveMet,
  pickSproutField,
  recordRoboRunMobKill,
  recordRoboRunPollen,
  rerollRoboRunUpgrades,
  rollSproutTier,
  rollStickerDrop,
  skipRoboRunUpgradeAndContinue,
  startAntChallengeSave,
  startGumdropRainSave,
  startHoneystormSave,
  startMeteorShowerSave,
  startRoboChallengeRun,
  startStickBugSave,
} from '../logic';
import type {
  ActiveSproutEntity,
  AntChallengeMobEntity,
  GumdropDropEntity,
  HoneyDropEntity,
  MeteorDropEntity,
  RoboMobEntity,
  StickBugEntity,
  StickTotemEntity,
} from '../render/types';
import { THEME } from '../theme';
import type {
  AntMobVariantKind,
  FieldDef,
  FieldId,
  GameSaveState,
  ItemId,
  RoboMobKind,
  RoboUpgradeId,
} from '../types';
import type { EngineRuntimeContext } from './EngineContext';

export class WorldEventController {
  public activeSprout: ActiveSproutEntity | null = null;
  public honeystormRemainingSec = 0;
  public honeyDrops: HoneyDropEntity[] = [];
  public meteorShowerRemainingSec = 0;
  public meteors: MeteorDropEntity[] = [];
  public gumdropRainRemainingSec = 0;
  public gumdrops: GumdropDropEntity[] = [];
  public stickBug: StickBugEntity | null = null;
  public stickTotems: StickTotemEntity[] = [];
  public roboMobs: RoboMobEntity[] = [];
  public antMobs: AntChallengeMobEntity[] = [];
  public antChallenge: {
    active: boolean;
    fieldId: FieldId;
    wave: number;
    score: number;
    remainingSec: number;
  } | null = null;

  private wildSproutTimer = 36; // First wild sprout arrives relatively early
  private honeystormDropTimer = 0;
  private meteorDropTimer = 0;
  private gumdropDropTimer = 0;
  private roboSpawnTimer = 0.8;
  private roboTimerFloat = 0;
  private roboRoundSyncKey = '';

  public clear() {
    this.activeSprout = null;
    this.honeystormRemainingSec = 0;
    this.honeyDrops = [];
    this.meteorShowerRemainingSec = 0;
    this.meteors = [];
    this.gumdropRainRemainingSec = 0;
    this.gumdrops = [];
    this.stickBug = null;
    this.stickTotems = [];
    this.roboMobs = [];
    this.antMobs = [];
    this.antChallenge = null;
    this.wildSproutTimer = 36;
    this.honeystormDropTimer = 0;
    this.meteorDropTimer = 0;
    this.gumdropDropTimer = 0;
    this.roboSpawnTimer = 0.8;
    this.roboTimerFloat = 0;
    this.roboRoundSyncKey = '';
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
    if (pollenAmount <= 0) return;

    if (this.activeSprout && this.activeSprout.fieldId === fieldId) {
      this.activeSprout.pollenRemaining = Math.max(
        0,
        this.activeSprout.pollenRemaining - pollenAmount,
      );
      this.activeSprout.popHit = 0.25;

      if (this.activeSprout.pollenRemaining <= 0) {
        this.popActiveSprout(ctx);
      }
    }

    const save = ctx.getSaveState();
    const run = save.roboChallenge?.activeRun;
    if (run && run.active && run.phase === 'round' && run.targetFieldId === fieldId) {
      let roundReady = false;
      ctx.setSaveState((prev) => {
        const next = recordRoboRunPollen(prev, fieldId, pollenAmount);
        roundReady = isRoboRoundObjectiveMet(next.roboChallenge?.activeRun);
        return next;
      });
      if (roundReady) {
        this.completeRoboRound(ctx);
      }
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
    const droppedSticker = rollStickerDrop('sprout', Math.random(), Math.random());

    ctx.setSaveState((prev) => {
      let next = applySproutRewards(prev, rewards, Date.now());
      if (droppedSticker) {
        next = addSticker(next, droppedSticker.id, 1);
      }
      return next;
    });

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
    if (droppedSticker) {
      ctx.spawnCritText(sprout.x, sprout.y - 68, `Стикер: ${droppedSticker.name}!`, droppedSticker.color);
    }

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
    const stickerNote = droppedSticker ? ` · Стикер «${droppedSticker.name}»` : '';
    ctx.showBanner(
      `${tier.name} созрел!`,
      `+${rewards.honey} мёда · +${rewards.treats} угощ. · +${rewards.tickets} бил. · ${dropsText}${stickerNote}`,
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
      { dx: -155, dy: -85 },
      { dx: 155, dy: 85 },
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

  public damageStickTotemDirect(
    totem: StickTotemEntity,
    dmg: number,
    ctx: EngineRuntimeContext,
  ): boolean {
    if (!this.stickBug || !this.stickBug.active || totem.hp <= 0) return false;
    totem.hp = Math.max(0, totem.hp - dmg);
    totem.hitFlash = 0.16;
    this.stickBug.totalDamage += Math.round(dmg);
    ctx.spawnParticles(totem.x, totem.y - 12, '#84CC16', 3, 95);
    if (totem.hp <= 0) {
      this.stickTotems = this.stickTotems.filter((t) => t.id !== totem.id);
      this.stickBug.totalDamage += 140;
      soundEngine.playSuccess();
      ctx.spawnShockwave(totem.x, totem.y, 90, '#A3E635');
      ctx.spawnCritText(totem.x, totem.y - 34, 'Тотем сломан! +140', '#BEF264');
      ctx.setSaveState((prev) => addDirectHoney(prev, 75));
    }
    return true;
  }

  public damageStickBugDirect(
    bug: StickBugEntity,
    dmg: number,
    ctx: EngineRuntimeContext,
  ): boolean {
    if (!bug.active) return false;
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
    return true;
  }

  public damageStickTarget(
    x: number,
    y: number,
    range: number,
    dmg: number,
    ctx: EngineRuntimeContext,
  ): boolean {
    if (!this.stickBug || !this.stickBug.active) return false;
    for (let i = this.stickTotems.length - 1; i >= 0; i--) {
      const totem = this.stickTotems[i];
      if (totem.hp <= 0) continue;
      if (Math.hypot(totem.x - x, totem.y - y) <= range + 16) {
        return this.damageStickTotemDirect(totem, dmg, ctx);
      }
    }
    const bug = this.stickBug;
    if (Math.hypot(bug.x - x, bug.y - y) <= range + 28) {
      return this.damageStickBugDirect(bug, dmg, ctx);
    }
    return false;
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
          const dist = 70 + Math.random() * 275;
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
        Math.hypot(drop.x - pos.x, drop.y - pos.y) <= 52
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

    // 5. Robo Bear Challenge update
    this.updateRoboChallenge(dt, save, ctx);

    // 6. Mythic Meteor Shower update
    this.updateMeteorShower(dt, save, ctx);

    // 7. Gumdrop Rain update
    this.updateGumdropRain(dt, save, ctx);

    // 8. Ant Challenge waves update
    this.updateAntChallenge(dt, save, ctx);
  }

  private pickRoboMobKind(round: number): RoboMobKind {
    const r = Math.random();
    if (round >= 5 && r < 0.22) return 'mega_mechsquito';
    if (round >= 4 && r < 0.34) return 'golden_cogmower';
    if (round >= 2 && r < 0.62) return 'cogmower';
    return 'mechsquito';
  }

  private updateRoboChallenge(dt: number, save: GameSaveState, ctx: EngineRuntimeContext) {
    const run = save.roboChallenge?.activeRun;
    if (!run || !run.active || run.phase !== 'round') {
      if (this.roboMobs.length > 0) this.roboMobs = [];
      return;
    }

    const key = `${run.round}:${run.maxRoundSec}`;
    if (this.roboRoundSyncKey !== key) {
      this.roboRoundSyncKey = key;
      this.roboTimerFloat = run.remainingSec;
      this.roboSpawnTimer = 0.5;
    }

    this.roboTimerFloat -= dt;
    const ceilSec = Math.max(0, Math.ceil(this.roboTimerFloat));
    if (this.roboTimerFloat <= 0) {
      let summary: ReturnType<typeof finishRoboChallengeRun> | null = null;
      ctx.setSaveState((prev) => {
        summary = finishRoboChallengeRun(prev);
        return summary.state;
      });
      this.roboMobs = [];
      this.roboRoundSyncKey = '';
      soundEngine.playHurt();
      const s = summary as ReturnType<typeof finishRoboChallengeRun> | null;
      ctx.showBanner(
        'Время Робо-Челленджа вышло!',
        `Пройдено раундов: ${s?.roundReached ?? 0} · Набрано ${s?.cogsInRun ?? 0} шестерёнок`,
        '#F87171',
        3.4,
      );
      ctx.emitHudSnapshot();
      return;
    }

    if (ceilSec !== run.remainingSec) {
      ctx.setSaveState((prev) => {
        const curRun = prev.roboChallenge?.activeRun;
        if (!curRun || !curRun.active || curRun.phase !== 'round') return prev;
        return {
          ...prev,
          roboChallenge: {
            ...prev.roboChallenge!,
            activeRun: {
              ...curRun,
              remainingSec: ceilSec,
            },
          },
        };
      });
    }

    const targetField = FIELD_BY_ID[run.targetFieldId] ?? FIELDS[0];
    const mobsNeeded = Math.max(0, run.targetMobs - run.mobsDefeated);
    const desiredAlive = Math.min(3, Math.max(1, mobsNeeded));
    this.roboSpawnTimer -= dt;
    if (this.roboMobs.length < desiredAlive && this.roboSpawnTimer <= 0) {
      this.roboSpawnTimer = 1.6;
      const kind = this.pickRoboMobKind(run.round);
      const def = ROBO_MOBS[kind];
      const maxHp = Math.round(def.baseHp * (1 + (run.round - 1) * 0.28));
      const sx =
        targetField.cx + (Math.random() - 0.5) * Math.max(60, targetField.halfW * 1.15);
      const sy =
        targetField.cy + (Math.random() - 0.5) * Math.max(60, targetField.halfH * 1.15);
      this.roboMobs.push({
        id: ctx.nextId(),
        kind,
        fieldId: targetField.id,
        x: sx,
        y: sy,
        hp: maxHp,
        maxHp,
        attackTimer: 0.7,
        hitFlash: 0,
        bobPhase: Math.random() * Math.PI * 2,
      });
      ctx.spawnShockwave(sx, sy, 68, def.accentColor);
    }

    const pos = ctx.getPlayerPos();
    for (const mob of this.roboMobs) {
      if (mob.hp <= 0) continue;
      const def = ROBO_MOBS[mob.kind];
      mob.bobPhase += dt * 5.2;
      mob.hitFlash = Math.max(0, mob.hitFlash - dt);
      mob.attackTimer = Math.max(0, mob.attackTimer - dt);

      const dx = pos.x - mob.x;
      const dy = pos.y - mob.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= def.aggroRadius) {
        if (dist > 28) {
          const step = Math.min(dist, def.speed * dt);
          mob.x += (dx / dist) * step;
          mob.y += (dy / dist) * step;
        }
        if (dist <= 38 && mob.attackTimer <= 0) {
          mob.attackTimer = def.attackCooldown;
          ctx.damagePlayer(def.damage, def.name);
        }
      } else {
        const hdx = targetField.cx - mob.x;
        const hdy = targetField.cy - mob.y;
        const hDist = Math.hypot(hdx, hdy);
        if (hDist > 24) {
          const step = Math.min(hDist, def.speed * 0.65 * dt);
          mob.x += (hdx / hDist) * step;
          mob.y += (hdy / hDist) * step;
        }
      }
    }
  }

  public damageRoboMob(mob: RoboMobEntity, dmg: number, ctx: EngineRuntimeContext) {
    if (mob.hp <= 0) return;
    const def = ROBO_MOBS[mob.kind];
    mob.hp = Math.max(0, mob.hp - dmg);
    mob.hitFlash = 0.16;
    if (mob.hp > 0) {
      soundEngine.playHit();
    }
    ctx.spawnParticles(mob.x, mob.y - 10, def.accentColor, 3, 120);

    if (mob.hp <= 0) {
      this.roboMobs = this.roboMobs.filter((m) => m.id !== mob.id);
      const droppedSticker = rollStickerDrop(
        'robo',
        Math.random() < def.stickerChance ? 0 : 1,
        Math.random(),
      );
      let cogsAwarded = 0;
      let roundReady = false;
      ctx.setSaveState((prev) => {
        const res = recordRoboRunMobKill(prev, def.cogReward);
        cogsAwarded = res.cogsAwarded;
        let next = res.state;
        if (droppedSticker) {
          next = addSticker(next, droppedSticker.id, 1);
        }
        roundReady = isRoboRoundObjectiveMet(next.roboChallenge?.activeRun);
        return next;
      });
      soundEngine.playSuccess();
      ctx.spawnShockwave(mob.x, mob.y, 78, def.accentColor);
      ctx.spawnParticles(mob.x, mob.y - 10, '#22D3EE', 9, 150);
      ctx.spawnCritText(
        mob.x,
        mob.y - 34,
        `${def.name}: +${cogsAwarded} шест.`,
        def.accentColor,
      );
      if (droppedSticker) {
        ctx.spawnCritText(
          mob.x,
          mob.y - 58,
          `Стикер: ${droppedSticker.name}!`,
          droppedSticker.color,
        );
      }
      if (roundReady) {
        this.completeRoboRound(ctx);
      } else {
        ctx.emitHudSnapshot();
      }
    }
  }

  private completeRoboRound(ctx: EngineRuntimeContext) {
    this.roboMobs = [];
    this.roboRoundSyncKey = '';
    const bonusSticker = rollStickerDrop('robo', Math.random(), Math.random());
    let outcome: ReturnType<typeof completeCurrentRoboRound> | null = null;
    ctx.setSaveState((prev) => {
      const res = completeCurrentRoboRound(
        prev,
        Math.random(),
        Math.random(),
        Math.random(),
      );
      outcome = res;
      if (res.ok && bonusSticker) {
        return addSticker(res.state, bonusSticker.id, 1);
      }
      return res.state;
    });

    const res = outcome as ReturnType<typeof completeCurrentRoboRound> | null;
    if (!res || !res.ok) return;

    soundEngine.playQuestComplete();
    const pos = ctx.getPlayerPos();
    ctx.spawnShockwave(pos.x, pos.y, 210, '#22D3EE');
    ctx.spawnHoneyOrbToCounter(pos.x, pos.y - 18);

    const driveNote = res.driveReward
      ? ` · +1 ${UNIFIED_ITEM_DEFS[res.driveReward]?.shortName ?? res.driveReward}`
      : '';
    const stickerNote = bonusSticker ? ` · Стикер «${bonusSticker.name}»` : '';

    if (res.completedChallenge) {
      ctx.showBanner(
        `Робо-Челлендж 25/25 пройден!`,
        `+${res.cogsAwarded} шест. · +${res.honeyAwarded} мёда · +${res.ticketsAwarded} бил.${driveNote}${stickerNote}`,
        '#FACC15',
        4.2,
      );
    } else {
      ctx.showBanner(
        `Раунд ${res.roundCleared} пройден!`,
        `+${res.cogsAwarded} шест. · +${res.honeyAwarded} мёда${driveNote}${stickerNote} — выберите модуль!`,
        '#22D3EE',
        3.4,
      );
    }
    ctx.emitHudSnapshot();
  }

  public startRoboChallenge(ctx: EngineRuntimeContext): boolean {
    let outcome: ReturnType<typeof startRoboChallengeRun> | null = null;
    ctx.setSaveState((prev) => {
      const res = startRoboChallengeRun(prev, Math.random());
      outcome = res;
      return res.state;
    });
    const res = outcome as ReturnType<typeof startRoboChallengeRun> | null;
    if (!res || !res.ok) {
      if (res?.reason === 'not_enough_bees') {
        ctx.showBanner(
          'Нужно 15 пчёл!',
          'Робо-Челлендж открывается при 15 пчёлах в улье',
          '#22D3EE',
          2.4,
        );
      } else if (res?.reason === 'no_pass') {
        ctx.showBanner(
          'Нет Робо-пропуска!',
          'Заберите бесплатный пропуск или купите в вкладке Робо',
          '#FBBF24',
          2.4,
        );
      } else {
        ctx.showBanner('Челлендж уже активен!', 'Завершите текущий забег', '#22D3EE', 2.0);
      }
      return false;
    }

    this.roboMobs = [];
    this.roboRoundSyncKey = '';
    const run = res.state.roboChallenge?.activeRun;
    const fieldName = run ? (FIELD_BY_ID[run.targetFieldId]?.shortName ?? run.targetFieldId) : '';
    soundEngine.playGateOpen();
    ctx.showBanner(
      'Робо-Челлендж начался! (Раунд 1)',
      `Поле «${fieldName}» · Пыльца: ${run?.targetPollen ?? 0} · Роботы: ${run?.targetMobs ?? 0}`,
      '#22D3EE',
      3.5,
    );
    ctx.emitHudSnapshot();
    return true;
  }

  public buyRoboUpgrade(upgradeId: RoboUpgradeId, ctx: EngineRuntimeContext): boolean {
    let outcome: ReturnType<typeof buyRoboRunUpgrade> | null = null;
    ctx.setSaveState((prev) => {
      const res = buyRoboRunUpgrade(prev, upgradeId, Math.random());
      outcome = res;
      return res.state;
    });
    const res = outcome as ReturnType<typeof buyRoboRunUpgrade> | null;
    if (!res || !res.ok) {
      if (res?.reason === 'no_cogs') {
        ctx.showBanner('Не хватает шестерёнок!', 'Выберите другой модуль или пропустите', '#FBBF24', 2.0);
      }
      return false;
    }
    this.roboMobs = [];
    this.roboRoundSyncKey = '';
    const upg = ROBO_UPGRADE_BY_ID[upgradeId];
    const run = res.state.roboChallenge?.activeRun;
    const fieldName = run ? (FIELD_BY_ID[run.targetFieldId]?.shortName ?? run.targetFieldId) : '';
    soundEngine.playSuccess();
    ctx.showBanner(
      `Модуль: ${upg?.name ?? upgradeId} → Раунд ${run?.round ?? ''}`,
      `Новое поле «${fieldName}» · Пыльца: ${run?.targetPollen ?? 0} · Роботы: ${run?.targetMobs ?? 0}`,
      upg?.color ?? '#22D3EE',
      3.4,
    );
    ctx.emitHudSnapshot();
    return true;
  }

  public skipRoboUpgrade(ctx: EngineRuntimeContext): boolean {
    let outcome: ReturnType<typeof skipRoboRunUpgradeAndContinue> | null = null;
    ctx.setSaveState((prev) => {
      const res = skipRoboRunUpgradeAndContinue(prev, Math.random());
      outcome = res;
      return res.state;
    });
    const res = outcome as ReturnType<typeof skipRoboRunUpgradeAndContinue> | null;
    if (!res || !res.ok) return false;

    this.roboMobs = [];
    this.roboRoundSyncKey = '';
    const run = res.state.roboChallenge?.activeRun;
    const fieldName = run ? (FIELD_BY_ID[run.targetFieldId]?.shortName ?? run.targetFieldId) : '';
    soundEngine.playGateOpen();
    ctx.showBanner(
      `Раунд ${run?.round ?? ''} начался!`,
      `Поле «${fieldName}» · Пыльца: ${run?.targetPollen ?? 0} · Роботы: ${run?.targetMobs ?? 0}`,
      '#22D3EE',
      3.2,
    );
    ctx.emitHudSnapshot();
    return true;
  }

  public rerollRoboUpgrades(ctx: EngineRuntimeContext): boolean {
    let outcome: ReturnType<typeof rerollRoboRunUpgrades> | null = null;
    ctx.setSaveState((prev) => {
      const res = rerollRoboRunUpgrades(prev, Math.random(), Math.random(), Math.random());
      outcome = res;
      return res.state;
    });
    const res = outcome as ReturnType<typeof rerollRoboRunUpgrades> | null;
    if (!res || !res.ok) {
      ctx.showBanner('Мало шестерёнок для реролла!', undefined, '#FBBF24', 1.8);
      return false;
    }
    soundEngine.playTokenPickup();
    ctx.emitHudSnapshot();
    return true;
  }

  public abandonRoboChallenge(ctx: EngineRuntimeContext): boolean {
    let outcome: ReturnType<typeof finishRoboChallengeRun> | null = null;
    ctx.setSaveState((prev) => {
      const res = finishRoboChallengeRun(prev);
      outcome = res;
      return res.state;
    });
    const res = outcome as ReturnType<typeof finishRoboChallengeRun> | null;
    if (!res || !res.ok) return false;
    this.roboMobs = [];
    this.roboRoundSyncKey = '';
    ctx.showBanner(
      'Забег Робо-Челленджа завершён',
      `Пройдено раундов: ${res.roundReached} · Шестерёнок за забег: ${res.cogsInRun}`,
      '#94A3B8',
      2.8,
    );
    ctx.emitHudSnapshot();
    return true;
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

  public startMeteorShower(ctx: EngineRuntimeContext): boolean {
    const save = ctx.getSaveState();
    const now = Date.now();
    const check = canStartMeteorShower(save, now);
    if (!check.ok) {
      if (check.reason === 'need_bees') {
        ctx.showBanner(
          'Нужно 10 пчёл или Мифик!',
          'Метеоритный дождь открывается при 10 пчёлах или мифической пчеле',
          '#C084FC',
          2.4,
        );
      } else {
        ctx.showBanner(
          'Метеориты заряжаются',
          `Доступно через ${check.remainingSec} сек.`,
          '#C084FC',
          2.0,
        );
      }
      return false;
    }

    let started = false;
    ctx.setSaveState((prev) => {
      const res = startMeteorShowerSave(prev, now);
      started = res.ok;
      return res.state;
    });
    if (!started) return false;

    this.meteorShowerRemainingSec = METEOR_SHOWER_DURATION_SEC;
    this.meteorDropTimer = 0.25;
    soundEngine.playQuestComplete();
    const pos = ctx.getPlayerPos();
    ctx.spawnShockwave(pos.x, pos.y, 240, '#C084FC');
    ctx.showBanner(
      'Мифический метеоритный дождь!',
      'Подбирайте упавшие звёздные кристаллы ради редкого лута',
      '#C084FC',
      3.4,
    );
    ctx.emitHudSnapshot();
    return true;
  }

  private updateMeteorShower(dt: number, save: GameSaveState, ctx: EngineRuntimeContext) {
    const pos = ctx.getPlayerPos();
    if (this.meteorShowerRemainingSec > 0) {
      this.meteorShowerRemainingSec = Math.max(0, this.meteorShowerRemainingSec - dt);
      this.meteorDropTimer -= dt;
      if (this.meteorDropTimer <= 0) {
        this.meteorDropTimer = METEOR_DROP_INTERVAL_SEC;
        const ang = Math.random() * Math.PI * 2;
        const dist = 75 + Math.random() * 270;
        this.meteors.push({
          id: ctx.nextId(),
          x: pos.x + Math.cos(ang) * dist,
          y: pos.y + Math.sin(ang) * dist,
          fallProgress: 0,
          radius: 42,
          pulse: Math.random() * Math.PI * 2,
          landed: false,
          collectLife: 13,
        });
      }
      if (this.meteorShowerRemainingSec <= 0) {
        ctx.showBanner(
          'Метеоритный дождь утих',
          'Успейте собрать упавшие звёздные осколки!',
          '#E879F9',
          2.2,
        );
      }
    }

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      if (!m.landed) {
        m.fallProgress = Math.min(1, m.fallProgress + dt * 1.15);
        if (m.fallProgress >= 1) {
          m.landed = true;
          soundEngine.playMeteorImpact();
          ctx.addTrauma(0.14);
          ctx.spawnShockwave(m.x, m.y, 92, '#C084FC');
          ctx.spawnParticles(m.x, m.y, '#E879F9', 9, 160);
        }
      } else {
        m.collectLife -= dt;
        if (m.collectLife <= 0) {
          this.meteors.splice(i, 1);
          continue;
        }
        if (Math.hypot(m.x - pos.x, m.y - pos.y) <= 54) {
          const reward = computeMeteorDropReward(save.bees.length, Math.random());
          ctx.setSaveState((prev) => {
            let next = addDirectHoney(prev, reward.honey);
            next = addInventoryItem(next, 'treat', reward.treats);
            if (reward.tickets > 0) {
              next = { ...next, tickets: next.tickets + reward.tickets };
            }
            if (reward.itemId && reward.itemCount) {
              next = addInventoryItem(next, reward.itemId, reward.itemCount);
            }
            return next;
          });
          soundEngine.playTokenPickup();
          ctx.spawnHoneyOrbToCounter(m.x, m.y - 10);
          ctx.spawnRoutineGroupedText(m.x, m.y - 22, reward.honey, 'honey', '#E879F9');
          if (reward.itemId) {
            ctx.spawnCritText(
              m.x,
              m.y - 44,
              `+${reward.itemCount ?? 1} ${UNIFIED_ITEM_DEFS[reward.itemId]?.shortName ?? reward.itemId}`,
              '#F5D0FE',
            );
          } else if (reward.tickets > 0) {
            ctx.spawnCritText(m.x, m.y - 44, '+1 билет!', '#FACC15');
          }
          this.meteors.splice(i, 1);
        }
      }
    }
  }

  public startGumdropRain(ctx: EngineRuntimeContext): boolean {
    const save = ctx.getSaveState();
    const now = Date.now();
    const check = canStartGumdropRain(save, now);
    if (!check.ok) {
      if (check.reason === 'need_bees') {
        ctx.showBanner(
          'Нужно 5 пчёл!',
          'Ливень гамдропов открывается при 5 пчёлах',
          '#F472B6',
          2.2,
        );
      } else {
        ctx.showBanner(
          'Туча гамдропов копится',
          `Доступно через ${check.remainingSec} сек.`,
          '#F472B6',
          2.0,
        );
      }
      return false;
    }

    let started = false;
    ctx.setSaveState((prev) => {
      const res = startGumdropRainSave(prev, now);
      started = res.ok;
      return res.state;
    });
    if (!started) return false;

    this.gumdropRainRemainingSec = GUMDROP_RAIN_DURATION_SEC;
    this.gumdropDropTimer = 0.15;
    soundEngine.playAbility('buff');
    const pos = ctx.getPlayerPos();
    ctx.spawnShockwave(pos.x, pos.y, 210, '#F472B6');
    ctx.showBanner(
      'Ливень гамдропов начался!',
      'Собирайте конфеты для гамдропов, клея и баффа Липкого мёда',
      '#F472B6',
      3.0,
    );
    ctx.emitHudSnapshot();
    return true;
  }

  private updateGumdropRain(dt: number, save: GameSaveState, ctx: EngineRuntimeContext) {
    const pos = ctx.getPlayerPos();
    if (this.gumdropRainRemainingSec > 0) {
      this.gumdropRainRemainingSec = Math.max(0, this.gumdropRainRemainingSec - dt);
      this.gumdropDropTimer -= dt;
      if (this.gumdropDropTimer <= 0) {
        this.gumdropDropTimer = GUMDROP_DROP_INTERVAL_SEC;
        const palette = THEME.effects.gumdropPalette;
        for (let i = 0; i < 2; i++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 62 + Math.random() * 250;
          this.gumdrops.push({
            id: ctx.nextId(),
            x: pos.x + Math.cos(ang) * dist,
            y: pos.y + Math.sin(ang) * dist,
            fallProgress: 0,
            life: 10,
            maxLife: 10,
            color: palette[Math.floor(Math.random() * palette.length)],
            pulse: Math.random() * Math.PI * 2,
          });
        }
      }
    }

    for (let i = this.gumdrops.length - 1; i >= 0; i--) {
      const drop = this.gumdrops[i];
      if (drop.fallProgress < 1) {
        drop.fallProgress = Math.min(1, drop.fallProgress + dt * 2.4);
      } else {
        drop.life -= dt;
      }
      if (drop.life <= 0) {
        this.gumdrops.splice(i, 1);
        continue;
      }
      if (drop.fallProgress >= 0.75 && Math.hypot(drop.x - pos.x, drop.y - pos.y) <= 52) {
        const reward = computeGumdropDropReward(save.bees.length, Math.random());
        ctx.setSaveState((prev) => {
          let next = addDirectHoney(prev, reward.honey);
          next = addInventoryItem(next, 'gumdrops', reward.gumdrops);
          if (reward.glue > 0) {
            next = addInventoryItem(next, 'glue', reward.glue);
          }
          return next;
        });
        ctx.applyBuff('gumdrops_boost');
        soundEngine.playTokenPickup();
        ctx.spawnParticles(drop.x, drop.y - 6, drop.color, 5, 110);
        ctx.spawnCritText(
          drop.x,
          drop.y - 28,
          reward.glue > 0 ? `+${reward.gumdrops} конф. +1 клей!` : `+${reward.gumdrops} конф.`,
          drop.color,
        );
        this.gumdrops.splice(i, 1);
      }
    }
  }

  public startAntChallenge(ctx: EngineRuntimeContext): boolean {
    if (this.antChallenge?.active) {
      ctx.showBanner(
        'Испытание муравьёв уже идёт!',
        `Волна ${this.antChallenge.wave} · Счёт: ${this.antChallenge.score}`,
        '#EF4444',
        2.0,
      );
      return false;
    }

    let outcome: ReturnType<typeof startAntChallengeSave> | null = null;
    ctx.setSaveState((prev) => {
      const res = startAntChallengeSave(prev, Date.now());
      outcome = res;
      return res.state;
    });

    const res = outcome as ReturnType<typeof startAntChallengeSave> | null;
    if (!res || !res.ok) {
      if (res?.reason === 'need_bees') {
        ctx.showBanner(
          'Нужно 10 пчёл!',
          'Испытание муравьёв открывается при 10 пчёлах',
          '#EF4444',
          2.4,
        );
      } else {
        ctx.showBanner(
          'Нет Муравьиного пропуска!',
          'Заберите бесплатный пропуск или купите во вкладке «События»',
          '#FBBF24',
          2.4,
        );
      }
      return false;
    }

    const pos = ctx.getPlayerPos();
    const curField = getFieldAt(pos.x, pos.y);
    const arenaField =
      curField && isFieldGateOpen(res.state, curField.requiredBees)
        ? curField
        : FIELD_BY_ID.clover ?? FIELDS[0];

    if (!curField || curField.id !== arenaField.id) {
      ctx.setPlayerPos(arenaField.cx, arenaField.cy + 20);
    }

    this.antChallenge = {
      active: true,
      fieldId: arenaField.id,
      wave: 1,
      score: 0,
      remainingSec: ANT_CHALLENGE_DURATION_SEC,
    };
    this.antMobs = [];
    this.spawnAntWave(1, arenaField, ctx);
    soundEngine.playAntWave();
    ctx.spawnShockwave(arenaField.cx, arenaField.cy, 200, '#EF4444');
    ctx.showBanner(
      'Испытание муравьёв началось!',
      `Арена «${arenaField.shortName}» · Бейте волны муравьёв за 65с!`,
      '#EF4444',
      3.4,
    );
    ctx.emitHudSnapshot();
    return true;
  }

  private pickAntKindForWave(wave: number): AntMobVariantKind {
    const pool = ANT_MOB_VARIANTS.filter((v) => v.minWave <= wave);
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? ANT_MOB_VARIANTS[0];
    return chosen.kind;
  }

  private spawnAntWave(wave: number, field: FieldDef, ctx: EngineRuntimeContext) {
    const count = Math.min(7, 2 + wave);
    for (let i = 0; i < count; i++) {
      const kind =
        wave >= 3 && i === 0 && Math.random() < 0.55
          ? 'giant_ant'
          : this.pickAntKindForWave(wave);
      const def = ANT_MOB_BY_KIND[kind];
      const maxHp = Math.round(def.baseHp * (1 + (wave - 1) * 0.25));
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
      const rx = Math.max(55, field.halfW * 0.85);
      const ry = Math.max(55, field.halfH * 0.85);
      const sx = field.cx + Math.cos(ang) * rx * 0.7;
      const sy = field.cy + Math.sin(ang) * ry * 0.7;
      this.antMobs.push({
        id: ctx.nextId(),
        kind,
        fieldId: field.id,
        x: sx,
        y: sy,
        hp: maxHp,
        maxHp,
        attackTimer: 0.7 + i * 0.15,
        hitFlash: 0,
        bobPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  public damageAntMobDirect(
    target: AntChallengeMobEntity,
    dmg: number,
    ctx: EngineRuntimeContext,
  ): boolean {
    if (!this.antChallenge?.active || target.hp <= 0) return false;
    const def = ANT_MOB_BY_KIND[target.kind];
    target.hp = Math.max(0, target.hp - dmg);
    target.hitFlash = 0.15;
    if (target.hp > 0) {
      soundEngine.playHit();
    }
    ctx.spawnParticles(target.x, target.y - 8, def.accentColor, 4, 125);

    if (target.hp <= 0) {
      this.antMobs = this.antMobs.filter((m) => m.id !== target.id);
      this.antChallenge.score += def.scoreValue;
      soundEngine.playSuccess();
      ctx.spawnShockwave(target.x, target.y, 70, def.accentColor);
      ctx.spawnCritText(
        target.x,
        target.y - 34,
        `+${def.scoreValue} очк. (${def.name})`,
        def.accentColor,
      );
      if (this.antMobs.length === 0) {
        this.antChallenge.wave += 1;
        const field = FIELD_BY_ID[this.antChallenge.fieldId] ?? FIELDS[0];
        this.spawnAntWave(this.antChallenge.wave, field, ctx);
        soundEngine.playAntWave();
        const pos = ctx.getPlayerPos();
        ctx.spawnCritText(
          pos.x,
          pos.y - 86,
          `ВОЛНА ${this.antChallenge.wave}!`,
          '#FACC15',
        );
      }
      ctx.emitHudSnapshot();
    }
    return true;
  }

  public damageAntTarget(
    x: number,
    y: number,
    range: number,
    dmg: number,
    ctx: EngineRuntimeContext,
  ): boolean {
    if (!this.antChallenge?.active || this.antMobs.length === 0) return false;
    let target: AntChallengeMobEntity | null = null;
    let bestDist = Infinity;
    for (const mob of this.antMobs) {
      if (mob.hp <= 0) continue;
      const d = Math.hypot(mob.x - x, mob.y - y);
      if (d <= range + 22 && d < bestDist) {
        bestDist = d;
        target = mob;
      }
    }
    if (!target) return false;
    return this.damageAntMobDirect(target, dmg, ctx);
  }

  public handlePlayerDefeatInChallenge(ctx: EngineRuntimeContext): boolean {
    if (!this.antChallenge?.active) return false;
    this.finishAntChallenge(ctx, true);
    return true;
  }

  private updateAntChallenge(dt: number, _save: GameSaveState, ctx: EngineRuntimeContext) {
    const ch = this.antChallenge;
    if (!ch || !ch.active) return;

    ch.remainingSec -= dt;
    if (ch.remainingSec <= 0) {
      this.finishAntChallenge(ctx, false);
      return;
    }

    const pos = ctx.getPlayerPos();
    const field = FIELD_BY_ID[ch.fieldId] ?? FIELDS[0];
    for (const mob of this.antMobs) {
      if (mob.hp <= 0) continue;
      const def = ANT_MOB_BY_KIND[mob.kind];
      mob.bobPhase += dt * 7;
      mob.hitFlash = Math.max(0, mob.hitFlash - dt);
      mob.attackTimer = Math.max(0, mob.attackTimer - dt);

      const dx = pos.x - mob.x;
      const dy = pos.y - mob.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 30 && dist < 820) {
        const step = Math.min(dist, def.speed * dt);
        mob.x += (dx / dist) * step;
        mob.y += (dy / dist) * step;
      } else if (dist >= 820) {
        const hdx = field.cx - mob.x;
        const hdy = field.cy - mob.y;
        const hd = Math.hypot(hdx, hdy);
        if (hd > 18) {
          mob.x += (hdx / hd) * def.speed * 0.75 * dt;
          mob.y += (hdy / hd) * def.speed * 0.75 * dt;
        }
      }
      if (dist <= 36 && mob.attackTimer <= 0) {
        mob.attackTimer = 1.15;
        const dmg = Math.round(def.damage * (1 + (ch.wave - 1) * 0.12));
        ctx.damagePlayer(dmg, def.name);
        if (!this.antChallenge?.active) return;
      }
    }
  }

  private finishAntChallenge(ctx: EngineRuntimeContext, defeated: boolean) {
    const ch = this.antChallenge;
    this.antChallenge = null;
    this.antMobs = [];
    if (!ch) return;

    let outcome: ReturnType<typeof applyAntChallengeRewards> | null = null;
    ctx.setSaveState((prev) => {
      const res = applyAntChallengeRewards(prev, ch.score, Date.now(), Math.random());
      outcome = res;
      return res.state;
    });

    const res = outcome as ReturnType<typeof applyAntChallengeRewards> | null;
    if (!res) return;
    const s = res.summary;

    if (defeated) {
      ctx.setPlayerPos(0, -20);
    }
    soundEngine.playQuestComplete();
    const pos = ctx.getPlayerPos();
    ctx.spawnHoneyOrbToCounter(pos.x, pos.y - 18);
    const itemsText = s.items
      .slice(0, 3)
      .map((d) => `${UNIFIED_ITEM_DEFS[d.itemId]?.shortName ?? d.itemId} ×${d.count}`)
      .join(', ');
    ctx.showBanner(
      `${s.rankLabel}: ${s.score} очк. (Волна ${ch.wave})`,
      `+${s.honey} мёда · +${s.treats} угощ. · +${s.tickets} бил. · ${itemsText}`,
      '#EF4444',
      4.2,
    );
    ctx.emitHudSnapshot();
  }
}
