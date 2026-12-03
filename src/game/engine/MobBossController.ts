import {
  BOSS_BY_ID,
  BOSSES,
  FIELD_BY_ID,
  FIELD_MOB_SPAWNS,
  MOBS,
} from '../catalog';
import {
  addDirectHoney,
  addInventoryItem,
  getEquipmentBonuses,
  isFieldGateOpen,
  recordQuestProgress,
} from '../logic';
import { soundEngine } from '../audio';
import type { BossEntity, MobEntity } from '../render/types';
import type { GameSaveState } from '../types';
import type { EngineRuntimeContext } from './EngineContext';

export class MobBossController {
  public mobs: MobEntity[] = [];
  public bosses: BossEntity[] = [];
  public playerHp = 100;
  public playerInvuln = 0;

  public init(save: GameSaveState) {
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
      };
    });

    this.bosses = BOSSES.map((b) => {
      const level = 1 + (save.stats.bossesByKind?.[b.kind] ?? 0);
      const maxHp = Math.round(b.baseHp * Math.pow(1.45, level - 1));
      return {
        kind: b.kind,
        homeX: b.x,
        homeY: b.y,
        x: b.x,
        y: b.y,
        hp: maxHp,
        maxHp,
        level,
        attackTimer: 0,
        respawnTimer: 0,
        hitFlash: 0,
        bobPhase: Math.random() * Math.PI * 2,
      };
    });
  }

  public resetPlayerHp(maxHp: number) {
    this.playerHp = maxHp;
    this.playerInvuln = 0;
  }

  public getNearestAliveBoss(px: number, py: number, maxDist = 660): BossEntity | null {
    let nearestAliveBoss: BossEntity | null = null;
    let nearestBossDist = maxDist;
    for (const b of this.bosses) {
      if (b.hp <= 0) continue;
      const d = Math.hypot(px - b.x, py - b.y);
      if (d < nearestBossDist) {
        nearestBossDist = d;
        nearestAliveBoss = b;
      }
    }
    return nearestAliveBoss;
  }

  public update(dt: number, save: GameSaveState, ctx: EngineRuntimeContext) {
    const maxHp = ctx.getMaxPlayerHp(save);
    this.playerInvuln = Math.max(0, this.playerInvuln - dt);
    if (this.playerInvuln <= 0 && this.playerHp < maxHp) {
      this.playerHp = Math.min(maxHp, this.playerHp + 4.5 * dt);
    }

    const pos = ctx.getPlayerPos();
    const elapsedSec = ctx.getElapsedSec();

    for (const mob of this.mobs) {
      mob.bobPhase += dt * 4.5;
      mob.hitFlash = Math.max(0, mob.hitFlash - dt);
      mob.attackTimer = Math.max(0, mob.attackTimer - dt);

      const def = MOBS[mob.kind];
      if (mob.hp <= 0) {
        mob.respawnTimer -= dt;
        if (mob.respawnTimer <= 0) {
          mob.hp = def.maxHp;
          mob.maxHp = def.maxHp;
          mob.x = mob.homeX;
          mob.y = mob.homeY;
        }
        continue;
      }

      const field = FIELD_BY_ID[mob.fieldId];
      if (!isFieldGateOpen(save, field.requiredBees)) continue;

      const dx = pos.x - mob.x;
      const dy = pos.y - mob.y;
      const dist = Math.hypot(dx, dy);
      const playerNearField =
        Math.abs(pos.x - field.cx) <= field.halfW + 90 &&
        Math.abs(pos.y - field.cy) <= field.halfH + 90;

      if (playerNearField && dist <= def.aggroRadius) {
        if (dist > 22) {
          const step = Math.min(dist, def.speed * dt);
          mob.x += (dx / dist) * step;
          mob.y += (dy / dist) * step;
          mob.x = Math.max(
            field.cx - field.halfW - 40,
            Math.min(field.cx + field.halfW + 40, mob.x),
          );
          mob.y = Math.max(
            field.cy - field.halfH - 40,
            Math.min(field.cy + field.halfH + 40, mob.y),
          );
        }
        if (dist <= 30 && mob.attackTimer <= 0) {
          mob.attackTimer = def.attackCooldown;
          this.damagePlayer(def.damage, def.name, ctx);
        }
      } else {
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

    for (const boss of this.bosses) {
      boss.bobPhase += dt * 2.6;
      boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      boss.attackTimer = Math.max(0, boss.attackTimer - dt);

      const def = BOSS_BY_ID[boss.kind];
      if (boss.hp <= 0) {
        boss.respawnTimer -= dt;
        if (boss.respawnTimer <= 0) {
          const lvl = 1 + (save.stats.bossesByKind?.[boss.kind] ?? 0);
          boss.level = lvl;
          boss.maxHp = Math.round(def.baseHp * Math.pow(1.45, lvl - 1));
          boss.hp = boss.maxHp;
          boss.x = boss.homeX;
          boss.y = boss.homeY;
        }
        continue;
      }

      const dx = pos.x - boss.x;
      const dy = pos.y - boss.y;
      const dist = Math.hypot(dx, dy);
      const fromHome = Math.hypot(pos.x - boss.homeX, pos.y - boss.homeY);

      if (dist <= def.aggroRadius && fromHome <= 440) {
        if (dist > 34) {
          const step = Math.min(dist, def.speed * dt);
          boss.x += (dx / dist) * step;
          boss.y += (dy / dist) * step;
        }
        if (dist <= 44 && boss.attackTimer <= 0) {
          boss.attackTimer = def.attackCooldown;
          this.damagePlayer(def.damage, def.name, ctx);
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
    const bonuses = getEquipmentBonuses(save);
    const mitigated = Math.max(1, Math.round(dmg * (1 - bonuses.defenseBonus)));
    this.playerHp = Math.max(0, this.playerHp - mitigated);
    this.playerInvuln = 0.75;
    ctx.addTrauma(0.22);
    soundEngine.playHurt();
    ctx.spawnCritText(pos.x, pos.y - 76, `-${mitigated} HP`, '#F87171');
    ctx.spawnParticles(pos.x, pos.y - 12, '#EF4444', 5, 130);

    if (this.playerHp <= 0) {
      this.playerHp = ctx.getMaxPlayerHp(save);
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
      const gotTicket = Math.random() < def.ticketChance ? 1 : 0;
      const gotBerry = def.berryDrop && Math.random() < 0.45 ? def.berryDrop : null;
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
    if (boss.hp <= 0) return;
    const def = BOSS_BY_ID[boss.kind];
    boss.hp = Math.max(0, boss.hp - dmg);
    boss.hitFlash = 0.18;
    if (boss.hp > 0) soundEngine.playHit();
    ctx.spawnParticles(boss.x, boss.y - 18, def.accentColor, 4, 130);

    if (boss.hp <= 0) {
      boss.respawnTimer = def.respawnSec;
      const scale = Math.pow(1.35, boss.level - 1);
      const rewardHoney = Math.round(def.rewardHoney * scale);
      const rewardTreats = Math.round(def.rewardTreats * scale);
      const rewardTickets = def.rewardTickets + Math.floor((boss.level - 1) * 1.5);
      ctx.addTrauma(0.32);
      ctx.spawnShockwave(boss.x, boss.y - 16, 210, def.accentColor);
      ctx.spawnParticles(boss.x, boss.y - 20, '#FBBF24', 14, 210);
      for (let i = 0; i < 6; i++) {
        ctx.spawnHoneyOrbToCounter(
          boss.x + (Math.random() - 0.5) * 44,
          boss.y - 24,
        );
      }

      ctx.setSaveState((prev) => {
        let next = addDirectHoney(prev, rewardHoney);
        next = addInventoryItem(next, 'treat', rewardTreats);
        next = {
          ...next,
          tickets: next.tickets + rewardTickets,
          stats: {
            ...next.stats,
            bearBossDefeats: (next.stats.bearBossDefeats ?? 0) + 1,
            bossesDefeated: (next.stats.bossesDefeated ?? 0) + 1,
            bossesByKind: {
              ...(next.stats.bossesByKind ?? {}),
              [boss.kind]: ((next.stats.bossesByKind ?? {})[boss.kind] ?? 0) + 1,
            },
          },
        };
        return recordQuestProgress(next, { bossKind: boss.kind });
      });

      soundEngine.playQuestComplete();
      ctx.showBanner(
        `${def.name} (Ур. ${boss.level}) побеждён!`,
        `+${rewardHoney} мёда · +${rewardTreats} угощ. · +${rewardTickets} билетов`,
        def.accentColor,
        3.2,
      );
    }
  }
}
