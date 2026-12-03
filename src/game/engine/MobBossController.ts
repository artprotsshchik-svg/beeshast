import {
  BOSS_BY_ID,
  BOSSES,
  FIELD_BY_ID,
  FIELD_MOB_SPAWNS,
  MOBS,
  UNIFIED_ITEM_DEFS,
  WORLD_HALF_SIZE,
} from '../catalog';
import {
  addDirectHoney,
  addInventoryItem,
  addSticker,
  applyBossDefeatRewards,
  computeBossStrikeDamage,
  getBossPhase,
  getGiftedBonuses,
  getScaledBossMaxHp,
  getTotalDefenseAndHpBonuses,
  isFieldGateOpen,
  pickRogueField,
  recordQuestProgress,
  rollStickerDrop,
} from '../logic';
import { soundEngine } from '../audio';
import type {
  BossEntity,
  FieldStingerEntity,
  MobEntity,
  TelegraphStrike,
} from '../render/types';
import type { FieldId, GameSaveState } from '../types';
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

  public init(save: GameSaveState) {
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
      const x = f.cx + sp.offsetX;
      const y = f.cy + sp.offsetY;
      return {
        id: sp.id,
        kind: sp.kind,
        fieldId: sp.fieldId,
        homeX: x,
        homeY: y,
        x,
        y,
        hp: def.maxHp,
        maxHp: def.maxHp,
        attackTimer: 0,
        respawnTimer: 0,
        hitFlash: 0,
        bobPhase: Math.random() * Math.PI * 2,
        patternTimer: 1.8 + Math.random() * 1.4,
        windupTimer: 0,
        windupDuration: 0,
      };
    });

    this.bosses = BOSSES.map((b) => {
      const level = 1 + (save.stats.bossesByKind?.[b.kind] ?? 0);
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
    const lvl = 1 + (save.stats.bossesByKind?.vicious_bee ?? 0);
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

  public spawnWildWindyBeeOnField(
    fieldId: FieldId,
    save: GameSaveState,
    ctx: EngineRuntimeContext,
  ) {
    const boss = this.bosses.find((b) => b.kind === 'windy_bee');
    const field = FIELD_BY_ID[fieldId];
    if (!boss || !field) return;
    const def = BOSS_BY_ID.windy_bee;
    const lvl = 1 + (save.stats.bossesByKind?.windy_bee ?? 0);
    const maxHp = getScaledBossMaxHp(def.baseHp, lvl);
    const sx = field.cx + (Math.random() - 0.5) * field.halfW * 0.9;
    const sy = field.cy + (Math.random() - 0.5) * field.halfH * 0.9;
    boss.active = true;
    boss.fieldId = fieldId;
    boss.homeX = sx;
    boss.homeY = sy;
    boss.x = sx;
    boss.y = sy;
    boss.level = lvl;
    boss.maxHp = maxHp;
    boss.hp = maxHp;
    boss.phase = 1;
    boss.attackTimer = 0.6;
    boss.specialTimer = 1.6;
    boss.respawnTimer = 0;
    boss.despawnTimer = 90;
    boss.hitFlash = 0;

    soundEngine.playGateOpen();
    ctx.spawnShockwave(sx, sy, 145, def.accentColor);
    ctx.spawnParticles(sx, sy - 10, def.accentColor, 10, 175);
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
  }

  private triggerBossSpecial(
    boss: BossEntity,
    playerX: number,
    playerY: number,
  ) {
    const def = BOSS_BY_ID[boss.kind];
    const phase = boss.phase;
    const strikeDmg = computeBossStrikeDamage(def.damage, phase, def.phase2Mult ?? 1.3);
    const durBase = phase === 2 ? 0.95 : 1.15;

    switch (boss.kind) {
      case 'windy_bee': {
        this.spawnTelegraph(
          playerX,
          playerY,
          126,
          durBase,
          strikeDmg,
          def.accentColor,
          true,
          215,
          def.name,
        );
        if (phase === 2) {
          const ang = Math.random() * Math.PI * 2;
          this.spawnTelegraph(
            playerX + Math.cos(ang) * 115,
            playerY + Math.sin(ang) * 115,
            106,
            durBase + 0.15,
            Math.round(strikeDmg * 0.85),
            def.accentColor,
            true,
            190,
            def.name,
          );
        }
        break;
      }
      case 'vicious_bee': {
        const count = phase === 2 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const offsetAngle = (i / count) * Math.PI * 2 + boss.bobPhase * 0.3;
          const dist = i === 0 ? 22 : 90;
          this.spawnTelegraph(
            playerX + Math.cos(offsetAngle) * dist,
            playerY + Math.sin(offsetAngle) * dist,
            82,
            durBase + i * 0.12,
            strikeDmg,
            def.accentColor,
            false,
            0,
            def.name,
          );
        }
        break;
      }
      case 'coconut_crab': {
        const drops = phase === 2 ? 3 : 2;
        for (let i = 0; i < drops; i++) {
          const ang = Math.random() * Math.PI * 2;
          const r = i === 0 ? 18 : 80 + Math.random() * 65;
          this.spawnTelegraph(
            playerX + Math.cos(ang) * r,
            playerY + Math.sin(ang) * r,
            102,
            1.1 + i * 0.15,
            strikeDmg,
            def.accentColor,
            false,
            110,
            def.name,
          );
        }
        break;
      }
      case 'stump_snail': {
        this.spawnTelegraph(
          boss.x,
          boss.y,
          phase === 2 ? 176 : 142,
          1.2,
          strikeDmg,
          def.accentColor,
          false,
          0,
          def.name,
        );
        break;
      }
      case 'commando_chick':
      case 'mondo_chick': {
        const bombs = phase === 2 ? 2 : 1;
        for (let i = 0; i < bombs; i++) {
          const spread = i === 0 ? 0 : 105;
          const ang = Math.random() * Math.PI * 2;
          this.spawnTelegraph(
            playerX + Math.cos(ang) * spread,
            playerY + Math.sin(ang) * spread,
            104,
            durBase + i * 0.2,
            strikeDmg,
            def.accentColor,
            false,
            130,
            def.name,
          );
        }
        break;
      }
      default: {
        // king_beetle / tunnel_bear stomp ring
        this.spawnTelegraph(
          playerX,
          playerY,
          phase === 2 ? 124 : 102,
          durBase,
          strikeDmg,
          def.accentColor,
          false,
          96,
          def.name,
        );
        break;
      }
    }
  }

  public update(dt: number, save: GameSaveState, ctx: EngineRuntimeContext) {
    const maxHp = ctx.getMaxPlayerHp(save);
    this.playerInvuln = Math.max(0, this.playerInvuln - dt);
    if (this.playerInvuln <= 0 && this.playerHp < maxHp) {
      this.playerHp = Math.min(maxHp, this.playerHp + 4.5 * dt);
    }

    const pos = ctx.getPlayerPos();
    const elapsedSec = ctx.getElapsedSec();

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
        ctx.spawnShockwave(t.x, t.y, t.radius, t.color);
        ctx.spawnParticles(t.x, t.y, t.color, 6, 150);
        const curPos = ctx.getPlayerPos();
        const dist = Math.hypot(curPos.x - t.x, curPos.y - t.y);
        if (dist <= t.radius + 14) {
          this.damagePlayer(t.damage, t.sourceName, ctx);
          if (t.knockback > 0) {
            const ang = dist > 1 ? Math.atan2(curPos.y - t.y, curPos.x - t.x) : Math.random() * Math.PI * 2;
            const limit = WORLD_HALF_SIZE - 56;
            const nx = Math.max(-limit, Math.min(limit, curPos.x + Math.cos(ang) * t.knockback));
            const ny = Math.max(-limit, Math.min(limit, curPos.y + Math.sin(ang) * t.knockback));
            ctx.setPlayerPos(nx, ny);
          }
        }
      }
    }

    const gifted = getGiftedBonuses(save.bees);
    const respawnSpeed = 1 / Math.max(0.5, 1 - gifted.mobRespawnBonus);

    // Update mobs with patterned attacks
    for (const mob of this.mobs) {
      mob.bobPhase += dt * 4.5;
      mob.hitFlash = Math.max(0, mob.hitFlash - dt);
      mob.attackTimer = Math.max(0, mob.attackTimer - dt);

      const def = MOBS[mob.kind];
      if (mob.hp <= 0) {
        mob.windupTimer = 0;
        mob.respawnTimer -= dt * respawnSpeed;
        if (mob.respawnTimer <= 0) {
          mob.hp = def.maxHp;
          mob.maxHp = def.maxHp;
          mob.x = mob.homeX;
          mob.y = mob.homeY;
          mob.patternTimer = 1.8 + Math.random() * 1.2;
        }
        continue;
      }

      const field = FIELD_BY_ID[mob.fieldId];
      if (!isFieldGateOpen(save, field.requiredBees)) continue;

      if (mob.windupTimer && mob.windupTimer > 0) {
        mob.windupTimer -= dt;
        if (mob.windupTimer <= 0) {
          mob.windupTimer = 0;
          const tx = mob.targetX ?? pos.x;
          const ty = mob.targetY ?? pos.y;
          const ldx = tx - mob.x;
          const ldy = ty - mob.y;
          const lDist = Math.hypot(ldx, ldy);
          const dashDist = Math.min(185, Math.max(70, lDist + 18));
          const ux = lDist > 1 ? ldx / lDist : 1;
          const uy = lDist > 1 ? ldy / lDist : 0;
          mob.x = Math.max(
            field.cx - field.halfW - 48,
            Math.min(field.cx + field.halfW + 48, mob.x + ux * dashDist),
          );
          mob.y = Math.max(
            field.cy - field.halfH - 48,
            Math.min(field.cy + field.halfH + 48, mob.y + uy * dashDist),
          );
          ctx.spawnShockwave(mob.x, mob.y, 58, def.accentColor);
          ctx.spawnParticles(mob.x, mob.y - 8, def.accentColor, 6, 145);
          if (Math.hypot(pos.x - mob.x, pos.y - mob.y) <= 52) {
            mob.attackTimer = def.attackCooldown;
            this.damagePlayer(Math.round(def.damage * 1.2), def.name, ctx);
          }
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
        mob.patternTimer = (mob.patternTimer ?? 2.4) - dt;
        if (mob.patternTimer <= 0 && dist <= Math.max(180, def.aggroRadius * 0.85)) {
          if (mob.kind === 'spider') {
            mob.patternTimer = 3.2;
            this.spawnTelegraph(
              pos.x,
              pos.y,
              86,
              0.92,
              Math.round(def.damage * 1.15),
              '#A855F7',
              false,
              0,
              def.name,
            );
          } else if (mob.kind === 'scorpion') {
            mob.patternTimer = 3.1;
            const ang = Math.atan2(dy, dx);
            for (const side of [-0.45, 0.45]) {
              this.spawnTelegraph(
                pos.x + Math.cos(ang + side) * 44,
                pos.y + Math.sin(ang + side) * 44,
                56,
                0.88,
                def.damage,
                '#22C55E',
                false,
                0,
                def.name,
              );
            }
          } else if (mob.kind === 'mantis') {
            mob.patternTimer = 2.9;
            const ang = Math.atan2(dy, dx);
            this.spawnTelegraph(
              pos.x + Math.cos(ang) * 18,
              pos.y + Math.sin(ang) * 18,
              76,
              0.78,
              Math.round(def.damage * 1.2),
              '#84CC16',
              false,
              95,
              def.name,
            );
          } else if (mob.kind === 'cave_monster') {
            mob.patternTimer = 3.0;
            this.spawnTelegraph(
              pos.x,
              pos.y,
              92,
              0.85,
              Math.round(def.damage * 1.25),
              '#38BDF8',
              false,
              110,
              def.name,
            );
          } else {
            mob.patternTimer = 2.8;
            mob.patternKind =
              mob.kind === 'werewolf'
                ? 'lunge'
                : mob.kind === 'mini_crab'
                  ? 'pinch'
                  : 'charge';
            mob.windupDuration = mob.kind === 'werewolf' ? 0.52 : 0.64;
            mob.windupTimer = mob.windupDuration;
            mob.targetX = pos.x;
            mob.targetY = pos.y;
            continue;
          }
        }

        if (dist > 26) {
          const step = Math.min(dist, def.speed * dt);
          mob.x += (dx / dist) * step;
          mob.y += (dy / dist) * step;
          mob.x = Math.max(
            field.cx - field.halfW - 48,
            Math.min(field.cx + field.halfW + 48, mob.x),
          );
          mob.y = Math.max(
            field.cy - field.halfH - 48,
            Math.min(field.cy + field.halfH + 48, mob.y),
          );
        }
        if (dist <= 40 && mob.attackTimer <= 0) {
          mob.attackTimer = def.attackCooldown;
          this.damagePlayer(def.damage, def.name, ctx);
        }
      } else {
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

    // Update bosses
    for (const boss of this.bosses) {
      boss.bobPhase += dt * 2.6;
      boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      boss.attackTimer = Math.max(0, boss.attackTimer - dt);

      const def = BOSS_BY_ID[boss.kind];
      const spawnMode = def.spawnMode ?? 'fixed';

      if (!boss.active || boss.hp <= 0) {
        if (spawnMode === 'fixed') {
          boss.respawnTimer -= dt * respawnSpeed;
          if (boss.respawnTimer <= 0) {
            const lvl = 1 + (save.stats.bossesByKind?.[boss.kind] ?? 0);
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
      boss.specialTimer -= dt * (boss.phase === 2 ? 1.4 : 1.0);

      const curPos = ctx.getPlayerPos();
      const dx = curPos.x - boss.x;
      const dy = curPos.y - boss.y;
      const dist = Math.hypot(dx, dy);
      const fromHome = Math.hypot(curPos.x - boss.homeX, curPos.y - boss.homeY);

      if (dist <= def.aggroRadius && fromHome <= 760) {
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
          boss.specialTimer = boss.phase === 2 ? 2.6 : 3.8;
          this.triggerBossSpecial(boss, curPos.x, curPos.y);
        }
      } else {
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
      const gotBerry = def.berryDrop && Math.random() < 0.45 * luck ? def.berryDrop : null;
      ctx.spawnShockwave(mob.x, mob.y, 70, def.bodyColor);
      ctx.spawnParticles(mob.x, mob.y - 10, '#FBBF24', 8, 150);
      ctx.spawnHoneyOrbToCounter(mob.x, mob.y - 12);

      ctx.setSaveState((prev) => {
        let next = addDirectHoney(prev, def.rewardHoney);
        next = addInventoryItem(next, 'treat', def.rewardTreats);
        if (gotBerry) {
          next = addInventoryItem(next, gotBerry, 1);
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
        return recordQuestProgress(next, { mobKind: mob.kind });
      });

      soundEngine.playSuccess();
      const extraParts = [
        `+${def.rewardHoney} мёда`,
        `+${def.rewardTreats} угощ.`,
        gotTicket > 0 ? '+1 билет' : null,
      ]
        .filter(Boolean)
        .join(' · ');
      ctx.spawnCritText(mob.x, mob.y - 36, `${def.name}: победа!`, '#FDE047');
      ctx.showBanner(`${def.name} побеждён!`, extraParts, '#86EFAC', 2.0);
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
      ctx.setSaveState((prev) => {
        const res = applyBossDefeatRewards(prev, def, boss.level, Date.now());
        const r = res.rewards;
        const dropPart =
          r.itemId && r.itemCount > 0
            ? ` · +${r.itemCount} ${UNIFIED_ITEM_DEFS[r.itemId].shortName}`
            : '';
        const stickerPart = droppedSticker ? ` · Стикер «${droppedSticker.name}»` : '';
        rewardSummary = `+${r.honey} мёда · +${r.treats} угощ. · +${r.tickets} билетов${dropPart}${stickerPart}`;
        return droppedSticker ? addSticker(res.state, droppedSticker.id, 1) : res.state;
      });

      if (droppedSticker) {
        ctx.spawnCritText(boss.x, boss.y - 54, `Стикер: ${droppedSticker.name}!`, droppedSticker.color);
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
