import {
  BOSS_BY_ID,
  BOSSES,
  FIELD_BY_ID,
  FIELD_MOB_SPAWNS,
  MOBS,
  STICKER_BY_ID,
  UNIFIED_ITEM_DEFS,
  WORLD_HALF_SIZE,
} from '../catalog';
import {
  addDirectHoney,
  addInventoryItem,
  addSticker,
  applyBossDefeatRewards,
  computeBossStrikeDamage,
  computeLeadAimTarget,
  getBossDynamicLevel,
  getBossPhase,
  getGiftedBonuses,
  getMobLevel,
  getScaledBossMaxHp,
  getScaledMobStats,
  getTotalDefenseAndHpBonuses,
  isFieldGateOpen,
  pickRogueField,
  rollBossAmuletDrop,
  rollStickerDrop,
} from '../logic';
import { soundEngine } from '../audio';
import type {
  BossEntity,
  FieldStingerEntity,
  MobEntity,
  TelegraphStrike,
} from '../render/types';
import type { BossAmuletDropOffer, FieldId, GameSaveState } from '../types';
import type { EngineRuntimeContext } from './EngineContext';

const TELEGRAPH_POOL_SIZE = 12;

export interface RogueHintSnapshot {
  kind: 'stinger' | 'vicious_bee';
  fieldId: FieldId;
  label: string;
}

export class MobBossController {
  public mobs: MobEntity[] = [];
  public bosses: BossEntity[] = [];
  public stingers: FieldStingerEntity[] = [];
  public telegraphs: TelegraphStrike[] = [];
  public playerHp = 100;
  public playerInvuln = 0;

  private telegraphCursor = 0;
  private nextStingerTimer = 14;
  private stingerIdSeq = 1;
  private prevPlayerX = 0;
  private prevPlayerY = 0;
  private playerVelX = 0;
  private playerVelY = 0;
  private hasPrevPlayerPos = false;

  public init(save: GameSaveState) {
    this.hasPrevPlayerPos = false;
    this.playerVelX = 0;
    this.playerVelY = 0;
    if (this.telegraphs.length === 0) {
      for (let i = 0; i < TELEGRAPH_POOL_SIZE; i++) {
        this.telegraphs.push({
          active: false,
          x: 0,
          y: 0,
          radius: 70,
          progress: 0,
          duration: 1.0,
          damage: 20,
          color: '#F43F5E',
          isWind: false,
          knockback: 0,
          sourceName: '',
          shape: 'circle',
          endX: 0,
          endY: 0,
          width: 52,
        });
      }
    } else {
      for (const t of this.telegraphs) {
        t.active = false;
      }
    }

    this.stingers = [];
    this.nextStingerTimer = 14;

    this.mobs = FIELD_MOB_SPAWNS.map((sp) => {
      const f = FIELD_BY_ID[sp.fieldId];
      const def = MOBS[sp.kind];
      const baseDifficulty = 1 + Math.floor(f.requiredBees / 10);
      const level = getMobLevel(save, baseDifficulty);
      const scaled = getScaledMobStats(def, level);
      const x = f.cx + sp.offsetX;
      const y = f.cy + sp.offsetY;
      return {
        id: sp.id,
        kind: sp.kind,
        fieldId: sp.fieldId,
        level,
        homeX: x,
        homeY: y,
        x,
        y,
        hp: scaled.maxHp,
        maxHp: scaled.maxHp,
        attackTimer: 0,
        respawnTimer: 0,
        hitFlash: 0,
        bobPhase: Math.random() * Math.PI * 2,
        aiState: 'patrol',
        patternTimer: 1.8 + Math.random() * 1.4,
        windupTimer: 0,
        windupDuration: 0,
        recoverTimer: 0,
        dashTimer: 0,
      };
    });

    this.bosses = BOSSES.map((b) => {
      const level = getBossDynamicLevel(save, b.kind, 1 + Math.floor((b.requiredBees ?? 0) / 12));
      const maxHp = getScaledBossMaxHp(b.baseHp, level);
      const isFixed = (b.spawnMode ?? 'fixed') === 'fixed';
      return {
        kind: b.kind,
        active: isFixed,
        fieldId: b.fieldId,
        homeX: b.x,
        homeY: b.y,
        x: b.x,
        y: b.y,
        hp: isFixed ? maxHp : 0,
        maxHp,
        level,
        phase: 1,
        attackTimer: 0,
        specialTimer: 2.2,
        respawnTimer: 0,
        despawnTimer: 0,
        hitFlash: 0,
        bobPhase: Math.random() * Math.PI * 2,
        aiState: 'patrol',
        windupTimer: 0,
        windupDuration: 0,
        recoverTimer: 0,
        dashTimer: 0,
      };
    });
  }

  public resetPlayerHp(maxHp: number) {
    this.playerHp = maxHp;
    this.playerInvuln = 0;
  }

  public getNearestAliveBoss(
    px: number,
    py: number,
    save: GameSaveState,
    maxDist = 660,
  ): BossEntity | null {
    let nearestAliveBoss: BossEntity | null = null;
    let nearestBossDist = maxDist;
    for (const b of this.bosses) {
      if (!b.active || b.hp <= 0) continue;
      const def = BOSS_BY_ID[b.kind];
      if ((def.spawnMode ?? 'fixed') === 'fixed' && !isFieldGateOpen(save, def.requiredBees ?? 0)) {
        continue;
      }
      const d = Math.hypot(px - b.x, py - b.y);
      if (d < nearestBossDist) {
        nearestBossDist = d;
        nearestAliveBoss = b;
      }
    }
    return nearestAliveBoss;
  }

  public getRogueHint(): RogueHintSnapshot | null {
    const vicious = this.bosses.find((b) => b.kind === 'vicious_bee');
    if (vicious && vicious.active && vicious.hp > 0 && vicious.fieldId) {
      return {
        kind: 'vicious_bee',
        fieldId: vicious.fieldId,
        label: `Злая пчела: ${FIELD_BY_ID[vicious.fieldId].shortName}`,
      };
    }
    if (this.stingers.length > 0) {
      const st = this.stingers[0];
      return {
        kind: 'stinger',
        fieldId: st.fieldId,
        label: `Шип на поле: ${FIELD_BY_ID[st.fieldId].shortName}`,
      };
    }
    return null;
  }

  public checkStingerInteract(
    x: number,
    y: number,
    range: number,
    save: GameSaveState,
    ctx: EngineRuntimeContext,
  ): boolean {
    for (let i = 0; i < this.stingers.length; i++) {
      const st = this.stingers[i];
      if (Math.hypot(st.x - x, st.y - y) <= range + 16) {
        this.stingers.splice(i, 1);
        this.awakenViciousBee(st, save, ctx);
        return true;
      }
    }
    return false;
  }

  private awakenViciousBee(
    st: FieldStingerEntity,
    save: GameSaveState,
    ctx: EngineRuntimeContext,
  ) {
    const boss = this.bosses.find((b) => b.kind === 'vicious_bee');
    if (!boss) return;
    const def = BOSS_BY_ID.vicious_bee;
    const lvl = getBossDynamicLevel(save, 'vicious_bee', 1);
    const maxHp = getScaledBossMaxHp(def.baseHp, lvl);
    boss.active = true;
    boss.fieldId = st.fieldId;
    boss.homeX = st.x;
    boss.homeY = st.y;
    boss.x = st.x;
    boss.y = st.y;
    boss.level = lvl;
    boss.maxHp = maxHp;
    boss.hp = maxHp;
    boss.phase = 1;
    boss.attackTimer = 0.6;
    boss.specialTimer = 1.6;
    boss.respawnTimer = 0;
    boss.despawnTimer = 90;
    boss.hitFlash = 0;
    boss.aiState = 'chase';
    boss.windupTimer = 0;
    boss.recoverTimer = 0;
    boss.dashTimer = 0;

    soundEngine.playGateOpen();
    ctx.spawnShockwave(st.x, st.y, 145, def.accentColor);
    ctx.spawnParticles(st.x, st.y - 10, def.accentColor, 10, 175);
    ctx.showBanner(
      `${def.name} (Ур. ${lvl})!`,
      `Пробудилась на поле: ${FIELD_BY_ID[st.fieldId].name}`,
      def.accentColor,
      3.0,
    );
  }

  private spawnTelegraph(
    x: number,
    y: number,
    radius: number,
    duration: number,
    damage: number,
    color: string,
    isWind: boolean,
    knockback: number,
    sourceName: string,
    opts?: {
      shape?: TelegraphStrike['shape'];
      endX?: number;
      endY?: number;
      width?: number;
    },
  ) {
    let slot = this.telegraphs.find((t) => !t.active);
    if (!slot) {
      slot = this.telegraphs[this.telegraphCursor];
      this.telegraphCursor = (this.telegraphCursor + 1) % TELEGRAPH_POOL_SIZE;
    }
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.radius = radius;
    slot.progress = 0;
    slot.duration = duration;
    slot.damage = damage;
    slot.color = color;
    slot.isWind = isWind;
    slot.knockback = knockback;
    slot.sourceName = sourceName;
    slot.shape = opts?.shape ?? 'circle';
    slot.endX = opts?.endX;
    slot.endY = opts?.endY;
    slot.width = opts?.width;
  }

  private triggerBossSpecial(
    boss: BossEntity,
    aimX: number,
    aimY: number,
  ) {
    const def = BOSS_BY_ID[boss.kind];
    const phase = boss.phase;
    const strikeDmg = computeBossStrikeDamage(def.damage, phase, def.phase2Mult ?? 1.3);
    const durBase = phase === 2 ? 0.85 : 1.05;
    const style = def.attackStyle ?? 'shock_ring';

    if (style === 'stinger_fan') {
      const count = phase === 2 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const offsetAngle = (i / count) * Math.PI * 2 + boss.bobPhase * 0.3;
        const dist = i === 0 ? 18 : 88;
        this.spawnTelegraph(
          aimX + Math.cos(offsetAngle) * dist,
          aimY + Math.sin(offsetAngle) * dist,
          82,
          durBase + i * 0.12,
          strikeDmg,
          def.accentColor,
          false,
          0,
          def.name,
        );
      }
      return;
    }

    if (style === 'meteor_slam') {
      const drops = boss.kind === 'coconut_crab' ? (phase === 2 ? 3 : 2) : phase === 2 ? 2 : 1;
      for (let i = 0; i < drops; i++) {
        const spread = i === 0 ? 14 : 92;
        const ang = (i * 2.1) + boss.bobPhase * 0.4;
        this.spawnTelegraph(
          aimX + Math.cos(ang) * spread,
          aimY + Math.sin(ang) * spread,
          104,
          durBase + i * 0.16,
          strikeDmg,
          def.accentColor,
          false,
          120,
          def.name,
        );
      }
      return;
    }

    if (style === 'crystal') {
      const ang = Math.atan2(aimY - boss.y, aimX - boss.x);
      const count = phase === 2 ? 3 : 2;
      for (let k = 1; k <= count; k++) {
        this.spawnTelegraph(
          boss.x + Math.cos(ang) * (88 * k),
          boss.y + Math.sin(ang) * (88 * k),
          78,
          durBase * 0.72 + (k - 1) * 0.18,
          strikeDmg,
          def.accentColor,
          false,
          95,
          def.name,
          { shape: 'circle' },
        );
      }
      return;
    }

    if (style === 'charge') {
      const dx = aimX - boss.x;
      const dy = aimY - boss.y;
      const d = Math.hypot(dx, dy);
      const dashLen = Math.min(240, Math.max(110, d + 30));
      const ux = d > 1 ? dx / d : 1;
      const uy = d > 1 ? dy / d : 0;
      this.spawnTelegraph(
        boss.x,
        boss.y,
        74,
        0.55,
        strikeDmg,
        def.accentColor,
        false,
        105,
        def.name,
        {
          shape: 'line',
          endX: boss.x + ux * dashLen,
          endY: boss.y + uy * dashLen,
          width: 74,
        },
      );
      return;
    }

    // shock_ring (stump_snail, default)
    this.spawnTelegraph(
      boss.kind === 'stump_snail' ? boss.x : aimX,
      boss.kind === 'stump_snail' ? boss.y : aimY,
      boss.kind === 'stump_snail' ? (phase === 2 ? 180 : 146) : phase === 2 ? 128 : 104,
      durBase,
      strikeDmg,
      def.accentColor,
      false,
      boss.kind === 'stump_snail' ? 0 : 96,
      def.name,
      { shape: 'ring' },
    );
  }

  public update(dt: number, save: GameSaveState, ctx: EngineRuntimeContext) {
    const maxHp = ctx.getMaxPlayerHp(save);
    this.playerInvuln = Math.max(0, this.playerInvuln - dt);
    if (this.playerInvuln <= 0 && this.playerHp < maxHp) {
      this.playerHp = Math.min(maxHp, this.playerHp + 4.5 * dt);
    }

    const pos = ctx.getPlayerPos();
    const elapsedSec = ctx.getElapsedSec();
    if (this.hasPrevPlayerPos && dt > 0.0005) {
      const invDt = 1 / dt;
      this.playerVelX = (pos.x - this.prevPlayerX) * invDt;
      this.playerVelY = (pos.y - this.prevPlayerY) * invDt;
    } else {
      this.playerVelX = 0;
      this.playerVelY = 0;
      this.hasPrevPlayerPos = true;
    }
    this.prevPlayerX = pos.x;
    this.prevPlayerY = pos.y;

    // Update field stingers & check touch-to-awaken
    for (let i = this.stingers.length - 1; i >= 0; i--) {
      const st = this.stingers[i];
      st.life -= dt;
      if (st.life <= 0) {
        this.stingers.splice(i, 1);
        continue;
      }
      if (Math.hypot(pos.x - st.x, pos.y - st.y) <= 42) {
        this.stingers.splice(i, 1);
        this.awakenViciousBee(st, save, ctx);
      }
    }

    // Spawn rogue stinger for Vicious Bee
    const viciousBoss = this.bosses.find((b) => b.kind === 'vicious_bee');
    if (viciousBoss && !viciousBoss.active && this.stingers.length === 0) {
      this.nextStingerTimer -= dt;
      if (this.nextStingerTimer <= 0) {
        this.nextStingerTimer = 38;
        const targetField = pickRogueField(
          save,
          ['spider', 'clover', 'cactus', 'rose', 'pumpkin', 'pine_tree', 'mountain_top'],
          Math.random(),
        );
        const sx = targetField.cx + (Math.random() - 0.5) * targetField.halfW * 1.1;
        const sy = targetField.cy + (Math.random() - 0.5) * targetField.halfH * 1.1;
        this.stingers.push({
          id: this.stingerIdSeq++,
          fieldId: targetField.id,
          x: sx,
          y: sy,
          life: 75,
          maxLife: 75,
          pulse: Math.random() * Math.PI * 2,
        });
      }
    }

    // Update telegraphed area strikes
    for (const t of this.telegraphs) {
      if (!t.active) continue;
      t.progress += dt;
      if (t.progress >= t.duration) {
        t.active = false;
        const curPos = ctx.getPlayerPos();
        if (t.shape === 'line' && t.endX !== undefined && t.endY !== undefined) {
          const midX = (t.x + t.endX) * 0.5;
          const midY = (t.y + t.endY) * 0.5;
          const halfW = (t.width ?? 52) * 0.5;
          ctx.spawnShockwave(midX, midY, halfW + 18, t.color);
          ctx.spawnShockwave(t.endX, t.endY, halfW + 12, t.color);
          ctx.spawnParticles(midX, midY, t.color, 6, 150);
          ctx.spawnParticles(t.endX, t.endY, t.color, 5, 140);

          const vx = t.endX - t.x;
          const vy = t.endY - t.y;
          const lenSq = vx * vx + vy * vy;
          const proj =
            lenSq > 1
              ? Math.max(0, Math.min(1, ((curPos.x - t.x) * vx + (curPos.y - t.y) * vy) / lenSq))
              : 0;
          const closestX = t.x + vx * proj;
          const closestY = t.y + vy * proj;
          const segDist = Math.hypot(curPos.x - closestX, curPos.y - closestY);
          if (segDist <= halfW + 14) {
            this.damagePlayer(t.damage, t.sourceName, ctx);
            if (t.knockback > 0) {
              const ang =
                segDist > 1
                  ? Math.atan2(curPos.y - closestY, curPos.x - closestX)
                  : Math.atan2(vy, vx) + Math.PI * 0.5;
              const limit = WORLD_HALF_SIZE - 56;
              const nx = Math.max(-limit, Math.min(limit, curPos.x + Math.cos(ang) * t.knockback));
              const ny = Math.max(-limit, Math.min(limit, curPos.y + Math.sin(ang) * t.knockback));
              ctx.setPlayerPos(nx, ny);
            }
          }
        } else {
          ctx.spawnShockwave(t.x, t.y, t.radius, t.color);
          ctx.spawnParticles(t.x, t.y, t.color, 6, 150);
          const dist = Math.hypot(curPos.x - t.x, curPos.y - t.y);
          if (dist <= t.radius + 14) {
            this.damagePlayer(t.damage, t.sourceName, ctx);
            if (t.knockback > 0) {
              const ang =
                dist > 1
                  ? Math.atan2(curPos.y - t.y, curPos.x - t.x)
                  : Math.random() * Math.PI * 2;
              const limit = WORLD_HALF_SIZE - 56;
              const nx = Math.max(-limit, Math.min(limit, curPos.x + Math.cos(ang) * t.knockback));
              const ny = Math.max(-limit, Math.min(limit, curPos.y + Math.sin(ang) * t.knockback));
              ctx.setPlayerPos(nx, ny);
            }
          }
        }
      }
    }

    const gifted = getGiftedBonuses(save.bees);
    const respawnSpeed = 1 / Math.max(0.5, 1 - gifted.mobRespawnBonus);

    // Update mobs: patrol -> chase -> telegraph -> dash -> recover
    for (const mob of this.mobs) {
      mob.bobPhase += dt * 4.5;
      mob.hitFlash = Math.max(0, mob.hitFlash - dt);
      mob.attackTimer = Math.max(0, mob.attackTimer - dt);

      const def = MOBS[mob.kind];
      const field = FIELD_BY_ID[mob.fieldId];
      const mobLevel = mob.level ?? getMobLevel(save, 1 + Math.floor(field.requiredBees / 10));
      const mobScaled = getScaledMobStats(def, mobLevel);
      const style = def.attackStyle ?? 'shock_ring';
      if (mob.hp <= 0) {
        mob.aiState = 'patrol';
        mob.windupTimer = 0;
        mob.recoverTimer = 0;
        mob.dashTimer = 0;
        mob.respawnTimer -= dt * respawnSpeed;
        if (mob.respawnTimer <= 0) {
          const nextLvl = getMobLevel(save, 1 + Math.floor(field.requiredBees / 10));
          const nextScaled = getScaledMobStats(def, nextLvl);
          mob.level = nextLvl;
          mob.hp = nextScaled.maxHp;
          mob.maxHp = nextScaled.maxHp;
          mob.x = mob.homeX;
          mob.y = mob.homeY;
          mob.patternTimer = 1.8 + Math.random() * 1.2;
        }
        continue;
      }

      if (!isFieldGateOpen(save, field.requiredBees)) continue;

      const fMinX = field.cx - field.halfW - 48;
      const fMaxX = field.cx + field.halfW + 48;
      const fMinY = field.cy - field.halfH - 48;
      const fMaxY = field.cy + field.halfH + 48;

      if (mob.aiState === 'telegraph' || (mob.windupTimer && mob.windupTimer > 0)) {
        mob.aiState = 'telegraph';
        mob.windupTimer = Math.max(0, (mob.windupTimer ?? 0) - dt);
        if (mob.windupTimer <= 0) {
          const tx = mob.targetX ?? pos.x;
          const ty = mob.targetY ?? pos.y;
          const ldx = tx - mob.x;
          const ldy = ty - mob.y;
          const lDist = Math.hypot(ldx, ldy);
          const ux = lDist > 1 ? ldx / lDist : 1;
          const uy = lDist > 1 ? ldy / lDist : 0;

          if (style === 'charge' || style === 'lunge' || style === 'pincer') {
            const dashDur = 0.2;
            const dashDist = Math.min(185, Math.max(76, lDist + 18));
            mob.aiState = 'dash';
            mob.dashDuration = dashDur;
            mob.dashTimer = dashDur;
            mob.dashDirX = ux;
            mob.dashDirY = uy;
            mob.dashSpeed = dashDist / dashDur;
            mob.dashHitPlayer = false;
          } else {
            ctx.spawnShockwave(mob.x, mob.y, 44, def.accentColor);
            mob.aiState = 'recover';
            mob.recoverTimer = 0.56;
          }
        }
        continue;
      }

      if (mob.aiState === 'dash') {
        mob.dashTimer = Math.max(0, (mob.dashTimer ?? 0) - dt);
        const step = (mob.dashSpeed ?? def.speed * 2.8) * dt;
        mob.x = Math.max(fMinX, Math.min(fMaxX, mob.x + (mob.dashDirX ?? 1) * step));
        mob.y = Math.max(fMinY, Math.min(fMaxY, mob.y + (mob.dashDirY ?? 0) * step));
        if (!mob.dashHitPlayer && Math.hypot(pos.x - mob.x, pos.y - mob.y) <= 48) {
          mob.dashHitPlayer = true;
          mob.attackTimer = def.attackCooldown;
          this.damagePlayer(Math.round(mobScaled.damage * 1.18), def.name, ctx);
          ctx.spawnParticles(mob.x, mob.y - 8, def.accentColor, 5, 135);
        }
        if (mob.dashTimer <= 0) {
          ctx.spawnShockwave(mob.x, mob.y, 52, def.accentColor);
          mob.aiState = 'recover';
          mob.recoverTimer = 0.64;
        }
        continue;
      }

      if (mob.aiState === 'recover') {
        mob.recoverTimer = Math.max(0, (mob.recoverTimer ?? 0) - dt);
        if (mob.recoverTimer <= 0) {
          mob.aiState = 'chase';
          mob.patternTimer = 2.6;
        }
        continue;
      }

      const dx = pos.x - mob.x;
      const dy = pos.y - mob.y;
      const dist = Math.hypot(dx, dy);
      const playerNearField =
        Math.abs(pos.x - field.cx) <= field.halfW + 120 &&
        Math.abs(pos.y - field.cy) <= field.halfH + 120;

      if (playerNearField && dist <= def.aggroRadius) {
        mob.aiState = 'chase';
        mob.patternTimer = (mob.patternTimer ?? 2.4) - dt;
        if (mob.patternTimer <= 0 && dist <= Math.max(200, def.aggroRadius * 0.92)) {
          const lead = computeLeadAimTarget(
            mob.x,
            mob.y,
            pos.x,
            pos.y,
            this.playerVelX,
            this.playerVelY,
            0.42,
            135,
          );
          const aimDx = lead.x - mob.x;
          const aimDy = lead.y - mob.y;
          const aimAng = Math.atan2(aimDy, aimDx);
          const aimDist = Math.hypot(aimDx, aimDy);

          if (style === 'web') {
            mob.patternTimer = 3.2;
            mob.patternKind = 'web';
            mob.aiState = 'telegraph';
            mob.windupDuration = 0.44;
            mob.windupTimer = 0.44;
            mob.targetX = lead.x;
            mob.targetY = lead.y;
            this.spawnTelegraph(
              lead.x,
              lead.y,
              68,
              0.92,
              Math.round(def.damage * 1.15),
              '#A855F7',
              false,
              0,
              def.name,
              { shape: 'circle' },
            );
            for (const side of [-0.72, 0.72]) {
              this.spawnTelegraph(
                lead.x + Math.cos(aimAng + side) * 86,
                lead.y + Math.sin(aimAng + side) * 86,
                56,
                1.02,
                def.damage,
                '#C084FC',
                false,
                0,
                def.name,
                { shape: 'circle' },
              );
            }
          } else if (style === 'venom') {
            mob.patternTimer = 3.0;
            mob.patternKind = 'venom';
            mob.aiState = 'telegraph';
            mob.windupDuration = 0.4;
            mob.windupTimer = 0.4;
            mob.targetX = lead.x;
            mob.targetY = lead.y;
            for (const spread of [-0.55, 0, 0.55]) {
              this.spawnTelegraph(
                mob.x + Math.cos(aimAng + spread) * Math.min(135, Math.max(75, aimDist + 14)),
                mob.y + Math.sin(aimAng + spread) * Math.min(135, Math.max(75, aimDist + 14)),
                54,
                0.84,
                def.damage,
                '#22C55E',
                false,
                40,
                def.name,
                { shape: 'circle' },
              );
            }
          } else if (style === 'slash') {
            mob.patternTimer = 2.85;
            mob.patternKind = 'slash';
            mob.aiState = 'telegraph';
            mob.windupDuration = 0.42;
            mob.windupTimer = 0.42;
            mob.targetX = lead.x;
            mob.targetY = lead.y;
            this.spawnTelegraph(
              lead.x + Math.cos(aimAng) * 16,
              lead.y + Math.sin(aimAng) * 16,
              86,
              0.78,
              Math.round(def.damage * 1.2),
              '#84CC16',
              false,
              95,
              def.name,
              { shape: 'cross' },
            );
          } else if (style === 'crystal') {
            mob.patternTimer = 3.1;
            mob.patternKind = 'crystal';
            mob.aiState = 'telegraph';
            mob.windupDuration = 0.46;
            mob.windupTimer = 0.46;
            mob.targetX = lead.x;
            mob.targetY = lead.y;
            const stepLen = Math.max(68, Math.min(105, aimDist / 2.2));
            for (let k = 1; k <= 3; k++) {
              this.spawnTelegraph(
                mob.x + Math.cos(aimAng) * stepLen * k,
                mob.y + Math.sin(aimAng) * stepLen * k,
                62,
                0.68 + (k - 1) * 0.2,
                Math.round(def.damage * 1.25),
                '#38BDF8',
                false,
                95,
                def.name,
                { shape: 'circle' },
              );
            }
          } else if (style === 'shock_ring') {
            mob.patternTimer = 2.8;
            mob.patternKind = 'charge';
            mob.aiState = 'telegraph';
            mob.windupDuration = 0.42;
            mob.windupTimer = 0.42;
            const isSelfRing = mob.kind === 'ladybug';
            const rx = isSelfRing ? mob.x : lead.x;
            const ry = isSelfRing ? mob.y : lead.y;
            mob.targetX = rx;
            mob.targetY = ry;
            this.spawnTelegraph(
              rx,
              ry,
              isSelfRing ? 92 : 78,
              0.78,
              Math.round(def.damage * 1.15),
              mob.kind === 'ant' ? '#F97316' : '#FB7185',
              false,
              72,
              def.name,
              { shape: 'ring' },
            );
          } else if (style === 'pincer') {
            mob.patternTimer = 2.8;
            mob.patternKind = 'pinch';
            mob.aiState = 'telegraph';
            mob.windupDuration = 0.44;
            mob.windupTimer = 0.44;
            mob.targetX = lead.x;
            mob.targetY = lead.y;
            for (const side of [-1, 1]) {
              const pAng = aimAng + side * (Math.PI * 0.5);
              this.spawnTelegraph(
                lead.x + Math.cos(pAng) * 52,
                lead.y + Math.sin(pAng) * 52,
                66,
                0.76,
                Math.round(def.damage * 1.1),
                '#FB7185',
                false,
                65,
                def.name,
                { shape: 'circle' },
              );
            }
          } else {
            // charge & lunge: telegraphed line rush corridor + dash
            const isWerewolf = style === 'lunge';
            const windupDur = isWerewolf ? 0.52 : 0.64;
            const dashDist = Math.min(185, Math.max(85, aimDist + 22));
            const endX = Math.max(fMinX, Math.min(fMaxX, mob.x + Math.cos(aimAng) * dashDist));
            const endY = Math.max(fMinY, Math.min(fMaxY, mob.y + Math.sin(aimAng) * dashDist));
            mob.patternTimer = 2.8;
            mob.patternKind = isWerewolf ? 'lunge' : 'charge';
            mob.aiState = 'telegraph';
            mob.windupDuration = windupDur;
            mob.windupTimer = windupDur;
            mob.targetX = endX;
            mob.targetY = endY;
            this.spawnTelegraph(
              mob.x,
              mob.y,
              isWerewolf ? 62 : 56,
              windupDur,
              Math.round(def.damage * 1.15),
              isWerewolf ? '#EF4444' : '#F59E0B',
              false,
              isWerewolf ? 95 : 85,
              def.name,
              {
                shape: 'line',
                endX,
                endY,
                width: isWerewolf ? 62 : 56,
              },
            );
          }
          continue;
        }

        if (dist > 26) {
          const step = Math.min(dist, def.speed * dt);
          mob.x = Math.max(fMinX, Math.min(fMaxX, mob.x + (dx / dist) * step));
          mob.y = Math.max(fMinY, Math.min(fMaxY, mob.y + (dy / dist) * step));
        }
        if (dist <= 40 && mob.attackTimer <= 0) {
          mob.attackTimer = def.attackCooldown;
          this.damagePlayer(mobScaled.damage, def.name, ctx);
        }
      } else {
        mob.aiState = 'patrol';
        mob.patternTimer = Math.max(1.2, mob.patternTimer ?? 1.8);
        const patrolX = mob.homeX + Math.cos(elapsedSec * 0.9 + mob.bobPhase * 0.2) * 34;
        const patrolY = mob.homeY + Math.sin(elapsedSec * 0.8 + mob.bobPhase * 0.2) * 26;
        const pdx = patrolX - mob.x;
        const pdy = patrolY - mob.y;
        const pDist = Math.hypot(pdx, pdy);
        if (pDist > 2) {
          const step = Math.min(pDist, def.speed * 0.45 * dt);
          mob.x += (pdx / pDist) * step;
          mob.y += (pdy / pDist) * step;
        }
      }
    }

    // Update bosses: patrol -> chase -> telegraph -> dash/strike -> recover
    for (const boss of this.bosses) {
      boss.bobPhase += dt * 2.6;
      boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      boss.attackTimer = Math.max(0, boss.attackTimer - dt);

      const def = BOSS_BY_ID[boss.kind];
      const spawnMode = def.spawnMode ?? 'fixed';
      const style = def.attackStyle ?? 'shock_ring';

      if (!boss.active || boss.hp <= 0) {
        boss.aiState = 'patrol';
        boss.windupTimer = 0;
        boss.recoverTimer = 0;
        boss.dashTimer = 0;
        if (spawnMode === 'fixed') {
          boss.respawnTimer -= dt * respawnSpeed;
          if (boss.respawnTimer <= 0) {
            const lvl = getBossDynamicLevel(
              save,
              boss.kind,
              1 + Math.floor((def.requiredBees ?? 0) / 12),
            );
            boss.level = lvl;
            boss.maxHp = getScaledBossMaxHp(def.baseHp, lvl);
            boss.hp = boss.maxHp;
            boss.phase = 1;
            boss.specialTimer = 2.2;
            boss.active = true;
            boss.x = boss.homeX;
            boss.y = boss.homeY;
          }
        }
        continue;
      }

      if (spawnMode === 'fixed' && !isFieldGateOpen(save, def.requiredBees ?? 0)) {
        continue;
      }

      if (spawnMode !== 'fixed') {
        boss.despawnTimer -= dt;
        if (boss.despawnTimer <= 0) {
          boss.active = false;
          boss.hp = 0;
          continue;
        }
      }

      boss.phase = getBossPhase(boss.hp, boss.maxHp);

      if (boss.aiState === 'telegraph' && (boss.windupTimer ?? 0) > 0) {
        boss.windupTimer = Math.max(0, (boss.windupTimer ?? 0) - dt);
        if (boss.windupTimer <= 0) {
          const tx = boss.targetX ?? pos.x;
          const ty = boss.targetY ?? pos.y;
          this.triggerBossSpecial(boss, tx, ty);
          if (style === 'charge' || style === 'stinger_fan') {
            const dx = tx - boss.x;
            const dy = ty - boss.y;
            const d = Math.hypot(dx, dy);
            boss.aiState = 'dash';
            boss.dashTimer = 0.22;
            boss.dashDirX = d > 1 ? dx / d : 1;
            boss.dashDirY = d > 1 ? dy / d : 0;
            boss.dashSpeed = def.speed * (boss.phase === 2 ? 3.2 : 2.7);
            boss.dashHitPlayer = false;
          } else {
            boss.aiState = 'recover';
            boss.recoverTimer = boss.phase === 2 ? 0.48 : 0.64;
          }
        }
        continue;
      }

      if (boss.aiState === 'dash') {
        boss.dashTimer = Math.max(0, (boss.dashTimer ?? 0) - dt);
        const step = (boss.dashSpeed ?? def.speed * 2.7) * dt;
        boss.x += (boss.dashDirX ?? 1) * step;
        boss.y += (boss.dashDirY ?? 0) * step;
        if (!boss.dashHitPlayer && Math.hypot(pos.x - boss.x, pos.y - boss.y) <= 58) {
          boss.dashHitPlayer = true;
          boss.attackTimer = def.attackCooldown;
          const dmg = computeBossStrikeDamage(def.damage, boss.phase, def.phase2Mult ?? 1.3);
          this.damagePlayer(dmg, def.name, ctx);
        }
        if (boss.dashTimer <= 0) {
          ctx.spawnShockwave(boss.x, boss.y, 76, def.accentColor);
          boss.aiState = 'recover';
          boss.recoverTimer = boss.phase === 2 ? 0.52 : 0.68;
        }
        continue;
      }

      if (boss.aiState === 'recover') {
        boss.recoverTimer = Math.max(0, (boss.recoverTimer ?? 0) - dt);
        if (boss.recoverTimer <= 0) {
          boss.aiState = 'chase';
          boss.specialTimer = boss.phase === 2 ? 2.4 : 3.5;
        }
        continue;
      }

      boss.specialTimer -= dt * (boss.phase === 2 ? 1.4 : 1.0);

      const dx = pos.x - boss.x;
      const dy = pos.y - boss.y;
      const dist = Math.hypot(dx, dy);
      const fromHome = Math.hypot(pos.x - boss.homeX, pos.y - boss.homeY);

      if (dist <= def.aggroRadius && fromHome <= 760) {
        boss.aiState = 'chase';
        if (dist > 42) {
          const speedBoost = boss.phase === 2 ? 1.15 : 1.0;
          const step = Math.min(dist, def.speed * speedBoost * dt);
          boss.x += (dx / dist) * step;
          boss.y += (dy / dist) * step;
        }
        if (dist <= 56 && boss.attackTimer <= 0) {
          boss.attackTimer = def.attackCooldown / (boss.phase === 2 ? 1.25 : 1.0);
          const dmg = computeBossStrikeDamage(def.damage, boss.phase, def.phase2Mult ?? 1.3);
          this.damagePlayer(dmg, def.name, ctx);
        }
        if (boss.specialTimer <= 0) {
          const lead = computeLeadAimTarget(
            boss.x,
            boss.y,
            pos.x,
            pos.y,
            this.playerVelX,
            this.playerVelY,
            boss.phase === 2 ? 0.5 : 0.42,
            165,
          );
          const windupDur = boss.phase === 2 ? 0.42 : 0.54;
          boss.aiState = 'telegraph';
          boss.windupDuration = windupDur;
          boss.windupTimer = windupDur;
          boss.targetX = lead.x;
          boss.targetY = lead.y;
          boss.specialTimer = boss.phase === 2 ? 2.6 : 3.8;
        }
      } else {
        boss.aiState = 'patrol';
        const hdx = boss.homeX - boss.x;
        const hdy = boss.homeY - boss.y;
        const hDist = Math.hypot(hdx, hdy);
        if (hDist > 4) {
          const step = Math.min(hDist, def.speed * 0.7 * dt);
          boss.x += (hdx / hDist) * step;
          boss.y += (hdy / hDist) * step;
        }
      }
    }
  }

  public damagePlayer(dmg: number, attackerName: string, ctx: EngineRuntimeContext) {
    if (this.playerInvuln > 0 || ctx.getPhase() !== 'playing') return;
    const save = ctx.getSaveState();
    const pos = ctx.getPlayerPos();
    const bonuses = getTotalDefenseAndHpBonuses(save);
    const mitigated = Math.max(1, Math.round(dmg * (1 - bonuses.defenseBonus)));
    this.playerHp = Math.max(0, this.playerHp - mitigated);
    this.playerInvuln = 0.75;
    ctx.addTrauma(0.22);
    soundEngine.playHurt();
    ctx.spawnCritText(pos.x, pos.y - 76, `-${mitigated} HP`, '#F87171');
    ctx.spawnParticles(pos.x, pos.y - 12, '#EF4444', 5, 130);

    if (this.playerHp <= 0) {
      this.playerHp = ctx.getMaxPlayerHp(save);
      if (ctx.handlePlayerDefeatedInChallenge?.()) {
        return;
      }
      ctx.onPlayerDefeated();
      ctx.showBanner(
        `Вас одолел: ${attackerName}!`,
        'Пыльца из рюкзака потеряна, вы возвращены к улью',
        '#EF4444',
        3.0,
      );
    }
  }

  public damageMob(mob: MobEntity, dmg: number, ctx: EngineRuntimeContext) {
    if (mob.hp <= 0) return;
    const def = MOBS[mob.kind];
    mob.hp = Math.max(0, mob.hp - dmg);
    mob.hitFlash = 0.16;
    if (mob.hp > 0) soundEngine.playHit();
    ctx.spawnParticles(mob.x, mob.y - 10, def.accentColor, 3, 110);

    if (mob.hp <= 0) {
      mob.respawnTimer = def.respawnSec;
      const luck = 1 + getGiftedBonuses(ctx.getSaveState().bees).lootLuckBonus;
      const gotTicket = Math.random() < def.ticketChance * luck ? 1 : 0;
      const rolledLoot: Array<{ itemId: keyof typeof UNIFIED_ITEM_DEFS; count: number }> = [];
      if (def.lootTable && def.lootTable.length > 0) {
        for (const entry of def.lootTable) {
          if (Math.random() < Math.min(0.95, entry.chance * luck)) {
            rolledLoot.push({ itemId: entry.itemId, count: entry.count });
          }
        }
      } else if (def.berryDrop && Math.random() < 0.45 * luck) {
        rolledLoot.push({ itemId: def.berryDrop, count: 1 });
      }

      const stickerChance = (def.stickerChance ?? 0) * luck;
      const pickedSticker =
        def.stickerPool && def.stickerPool.length > 0 && stickerChance > 0 && Math.random() < stickerChance
          ? STICKER_BY_ID[def.stickerPool[Math.floor(Math.random() * def.stickerPool.length)]] ?? null
          : null;

      ctx.spawnShockwave(mob.x, mob.y, 70, def.bodyColor);
      ctx.spawnParticles(mob.x, mob.y - 10, '#FBBF24', 8, 150);
      ctx.spawnHoneyOrbToCounter(mob.x, mob.y - 12);

      const mobRewards = getScaledMobStats(def, mob.level ?? 1);
      ctx.setSaveState((prev) => {
        let next = addDirectHoney(prev, mobRewards.rewardHoney);
        next = addInventoryItem(next, 'treat', mobRewards.rewardTreats);
        for (const item of rolledLoot) {
          next = addInventoryItem(next, item.itemId, item.count);
        }
        if (pickedSticker) {
          next = addSticker(next, pickedSticker.id, 1);
        }
        next = {
          ...next,
          tickets: next.tickets + gotTicket,
          stats: {
            ...next.stats,
            mobsDefeated: (next.stats.mobsDefeated ?? 0) + 1,
            mobsByKind: {
              ...(next.stats.mobsByKind ?? {}),
              [mob.kind]: ((next.stats.mobsByKind ?? {})[mob.kind] ?? 0) + 1,
            },
          },
        };
        return next;
      });

      soundEngine.playSuccess();
      const extraParts = [
        `+${mobRewards.rewardHoney} мёда`,
        `+${mobRewards.rewardTreats} угощ.`,
        gotTicket > 0 ? '+1 билет' : null,
        ...rolledLoot.map((l) => `+${l.count} ${UNIFIED_ITEM_DEFS[l.itemId]?.shortName ?? l.itemId}`),
        pickedSticker ? `Стикер «${pickedSticker.name}»` : null,
      ]
        .filter(Boolean)
        .join(' · ');
      if (pickedSticker) {
        ctx.spawnCritText(mob.x, mob.y - 54, `Стикер: ${pickedSticker.name}!`, pickedSticker.color);
      }
      ctx.spawnCritText(mob.x, mob.y - 36, `${def.name}: победа!`, '#FDE047');
      ctx.showBanner(`${def.name} побеждён!`, extraParts, '#86EFAC', 2.2);
    }
  }

  public damageBoss(boss: BossEntity, dmg: number, ctx: EngineRuntimeContext) {
    if (!boss.active || boss.hp <= 0) return;
    const def = BOSS_BY_ID[boss.kind];
    const prevPhase = boss.phase;
    boss.hp = Math.max(0, boss.hp - dmg);
    boss.hitFlash = 0.18;

    const newPhase = getBossPhase(boss.hp, boss.maxHp);
    if (boss.hp > 0) {
      soundEngine.playHit();
      if (newPhase === 2 && prevPhase === 1) {
        boss.phase = 2;
        ctx.spawnShockwave(boss.x, boss.y - 12, 160, '#F43F5E');
        ctx.spawnCritText(boss.x, boss.y - 46, 'ФАЗА 2!', '#F43F5E');
        soundEngine.playGateOpen();
      }
    }
    ctx.spawnParticles(boss.x, boss.y - 18, def.accentColor, 4, 130);

    if (boss.hp <= 0) {
      boss.active = false;
      boss.respawnTimer = def.respawnSec;
      boss.despawnTimer = 0;

      ctx.addTrauma(0.32);
      ctx.spawnShockwave(boss.x, boss.y - 16, 210, def.accentColor);
      ctx.spawnParticles(boss.x, boss.y - 20, '#FBBF24', 14, 210);
      for (let i = 0; i < 6; i++) {
        ctx.spawnHoneyOrbToCounter(
          boss.x + (Math.random() - 0.5) * 44,
          boss.y - 24,
        );
      }

      const droppedSticker = rollStickerDrop('boss', Math.random(), Math.random());
      let rewardSummary = '';
      let amuletOffer: BossAmuletDropOffer | null = null;
      ctx.setSaveState((prev) => {
        const res = applyBossDefeatRewards(prev, def, boss.level, Date.now());
        const r = res.rewards;
        const dropPart =
          r.itemId && r.itemCount > 0
            ? ` · +${r.itemCount} ${UNIFIED_ITEM_DEFS[r.itemId].shortName}`
            : '';
        const stickerPart = droppedSticker ? ` · Стикер «${droppedSticker.name}»` : '';
        rewardSummary = `+${r.honey} мёда · +${r.treats} угощ. · +${r.tickets} билетов${dropPart}${stickerPart}`;
        const nextState = droppedSticker ? addSticker(res.state, droppedSticker.id, 1) : res.state;
        amuletOffer = rollBossAmuletDrop(
          nextState,
          def,
          boss.level,
          Math.random(),
          Math.random(),
          Math.random(),
        );
        return nextState;
      });

      if (droppedSticker) {
        ctx.spawnCritText(boss.x, boss.y - 54, `Стикер: ${droppedSticker.name}!`, droppedSticker.color);
      }
      if (amuletOffer) {
        ctx.onBossAmuletDrop?.(amuletOffer);
      }
      soundEngine.playQuestComplete();
      ctx.showBanner(
        `${def.name} (Ур. ${boss.level}) побеждён!`,
        rewardSummary,
        def.accentColor,
        3.2,
      );
    }
  }
}
