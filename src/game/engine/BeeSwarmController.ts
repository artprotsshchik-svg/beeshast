import {
  BEE_BASE_ATTACK_COOLDOWN,
  BEE_BASE_SPEED,
  BEE_CONVERT_SPEED_MULT,
  BEE_SPECIES,
  BEEQUIP_BY_ID,
  BOSS_BY_ID,
  FIELD_BY_ID,
  FIELD_GATES,
  FIELDS,
  MOBS,
  POLLEN_COLOR_META,
  ROBO_MOBS,
} from '../catalog';
import {
  addColoredPollenBatch,
  addDirectHoney,
  getActiveSynergies,
  getBeeBeequipMultipliers,
  getBeeFlowerColorMultiplier,
  getBeePowerMultiplier,
  getColorPollenBuffMultiplier,
  getConvertRatePerSec,
  getCritStats,
  getEffectiveBeeSlot,
  getEquippedBeequipForBee,
  getFieldWindBonus,
  getGatherCoefficient,
  getGiftedBonuses,
  getSwarmAttackMultiplier,
  isFieldGateOpen,
} from '../logic';
import { soundEngine } from '../audio';
import { getHiveCellWorldPosition } from '../render/characters';
import type { BeeActor, FlowerEntity } from '../render/types';
import type { BeequipId, FieldDef, GameSaveState, PollenByColor } from '../types';
import type { EngineRuntimeContext, WorldCombatTarget } from './EngineContext';

export class BeeSwarmController {
  public beeActors: BeeActor[] = [];
  private prevBeeCount = 0;
  private chainExplosionCooldown = 2.0;
  private stormHasteCooldown = 3.0;
  private goldenAlchemyCooldown = 5.0;

  public initFromSave(save: GameSaveState) {
    this.prevBeeCount = save.bees.length;
  }

  public syncBees(save: GameSaveState, ctx: EngineRuntimeContext) {
    const newCount = save.bees.length;
    if (newCount > this.prevBeeCount) {
      const unlockedGate = FIELD_GATES.find(
        (g) => this.prevBeeCount < g && newCount >= g,
      );
      if (unlockedGate) {
        soundEngine.playGateOpen();
        ctx.showBanner(
          `Открыты ворота ${unlockedGate} пчёл!`,
          'Новые поля доступны на карте',
          '#86EFAC',
          2.6,
        );
      }
    }
    this.prevBeeCount = newCount;

    const pos = ctx.getPlayerPos();
    const existingMap = new Map(this.beeActors.map((b) => [b.uid, b]));
    const nextActors: BeeActor[] = save.bees.map((owned, idx) => {
      const equippedBq = getEquippedBeequipForBee(save, owned.uid);
      const bqColor = equippedBq
        ? BEEQUIP_BY_ID[equippedBq.beequipId as BeequipId]?.color
        : undefined;
      const existing = existingMap.get(owned.uid);
      if (existing) {
        existing.speciesId = owned.speciesId;
        existing.level = owned.level;
        existing.gifted = owned.gifted;
        existing.mutationKind = owned.mutation?.kind;
        existing.radioactive = owned.radioactive;
        existing.beequipColor = bqColor;
        existing.slotIndex = getEffectiveBeeSlot(owned, idx);
        return existing;
      }
      const angle = (idx / Math.max(1, save.bees.length)) * Math.PI * 2;
      return {
        uid: owned.uid,
        speciesId: owned.speciesId,
        level: owned.level,
        gifted: owned.gifted,
        mutationKind: owned.mutation?.kind,
        radioactive: owned.radioactive,
        beequipColor: bqColor,
        x: pos.x - 24 + Math.cos(angle) * 44,
        y: pos.y - 18 + Math.sin(angle) * 36,
        vx: 0,
        vy: 0,
        altitude: owned.speciesId === 'royal' ? 30 : 18,
        state: 'patrol',
        targetFlowerKey: null,
        harvestTimer: 0,
        abilityTimer: idx === 0 ? 1.5 : 2.2 + idx * 0.75 + Math.random() * 1.4,
        wingPhase: Math.random() * Math.PI * 2,
        orbitAngle: angle,
        zigPhase: Math.random() * Math.PI * 2,
        dashCooldown: 0,
        chainRemaining: 0,
        staticCharge: 0,
        divePhase: 0,
        attackTimer: BEE_BASE_ATTACK_COOLDOWN * (0.5 + Math.random() * 0.6),
        slotIndex: getEffectiveBeeSlot(owned, idx),
        convertPhase: 'to_player',
        convertPollenCarry: 0,
        convertWaitTimer: 0,
        combatTargetKey: null,
        combatOvershootX: 0,
        combatOvershootY: 0,
        combatOvershootTimer: 0,
        combatDashPhase: 0,
      };
    });
    this.beeActors = nextActors;
  }

  public resetPositionsNear(x: number, y: number) {
    for (let i = 0; i < this.beeActors.length; i++) {
      const b = this.beeActors[i];
      const ang = (i / Math.max(1, this.beeActors.length)) * Math.PI * 2;
      b.x = x + Math.cos(ang) * 44;
      b.y = y - 22 + Math.sin(ang) * 28;
      b.targetFlowerKey = null;
      b.state = 'patrol';
    }
  }

  public update(
    dt: number,
    save: GameSaveState,
    activeField: FieldDef,
    hasteMult: number,
    backpackFull: boolean,
    ctx: EngineRuntimeContext,
  ) {
    const pos = ctx.getPlayerPos();
    const moveDir = ctx.getLastMoveDir();
    const walking = ctx.isPlayerWalking();
    const phase = ctx.getPhase();
    const buffs = ctx.getBuffs();
    const elapsedSec = ctx.getElapsedSec();
    const onField = ctx.isPlayerOnField();
    const converting = phase === 'playing' && ctx.isConverting() && save.pollen > 0;
    const totalConvertRate = converting
      ? getConvertRatePerSec(save, buffs, elapsedSec)
      : 0;

    const activeSynergies = getActiveSynergies(save.bees);
    const coeff = getGatherCoefficient(save);
    const { critChance, critMultiplier } = getCritStats(
      buffs,
      save.bees,
      elapsedSec,
      save,
    );
    const gifted = getGiftedBonuses(save.bees);
    const royalSwarmSpeedMult = 1 + gifted.swarmGatherSpeedBonus;

    this.chainExplosionCooldown = Math.max(0, this.chainExplosionCooldown - dt);
    this.stormHasteCooldown = Math.max(0, this.stormHasteCooldown - dt);
    this.goldenAlchemyCooldown = Math.max(0, this.goldenAlchemyCooldown - dt);

    const beeBatch: PollenByColor = { white: 0, blue: 0, red: 0 };
    let directHoneyFromBees = 0;

    const royalPositions: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < this.beeActors.length; i++) {
      if (this.beeActors[i].speciesId === 'royal') {
        royalPositions.push({ x: this.beeActors[i].x, y: this.beeActors[i].y });
      }
    }

    const claimedFlowers = new Set<string>();
    for (let i = 0; i < this.beeActors.length; i++) {
      const k = this.beeActors[i].targetFlowerKey;
      if (k !== null) claimedFlowers.add(k);
    }

    const mobs = ctx.getMobs();
    const bosses = ctx.getBosses();
    const roboMobs = ctx.getRoboMobs();
    const combatTargets: WorldCombatTarget[] = [];

    if (phase === 'playing' && !converting) {
      for (const boss of bosses) {
        if (!boss.active || boss.hp <= 0) continue;
        const bDef = BOSS_BY_ID[boss.kind];
        if (
          (bDef.spawnMode ?? 'fixed') === 'fixed' &&
          !isFieldGateOpen(save, bDef.requiredBees ?? 0)
        ) {
          continue;
        }
        if (Math.hypot(boss.x - pos.x, boss.y - pos.y) <= 440) {
          combatTargets.push({
            key: `boss:${boss.kind}`,
            x: boss.x,
            y: boss.y,
            speed: bDef.speed * (boss.phase === 2 ? 1.15 : 1.0),
            hitRadius: 40,
            isBoss: true,
            applyDamage: (dmg) => ctx.damageBoss(boss, dmg),
          });
        }
      }
      for (const wt of ctx.getWorldCombatTargets()) {
        if (Math.hypot(wt.x - pos.x, wt.y - pos.y) <= 400) {
          combatTargets.push(wt);
        }
      }
      for (const rm of roboMobs) {
        if (rm.hp <= 0) continue;
        if (Math.hypot(rm.x - pos.x, rm.y - pos.y) <= 370) {
          const rDef = ROBO_MOBS[rm.kind];
          combatTargets.push({
            key: `robo:${rm.id}`,
            x: rm.x,
            y: rm.y,
            speed: rDef.speed,
            hitRadius: 30,
            applyDamage: (dmg) => ctx.damageRoboMob(rm, dmg),
          });
        }
      }
      for (const mob of mobs) {
        if (mob.hp <= 0) continue;
        const mField = FIELD_BY_ID[mob.fieldId];
        if (mField && !isFieldGateOpen(save, mField.requiredBees)) continue;
        if (Math.hypot(mob.x - pos.x, mob.y - pos.y) <= 350) {
          const mDef = MOBS[mob.kind];
          combatTargets.push({
            key: `mob:${mob.id}`,
            x: mob.x,
            y: mob.y,
            speed: mDef.speed,
            hitRadius: 30,
            applyDamage: (dmg) => ctx.damageMob(mob, dmg),
          });
        }
      }
    }

    for (let i = 0; i < this.beeActors.length; i++) {
      const bee = this.beeActors[i];
      const species = BEE_SPECIES[bee.speciesId];
      bee.wingPhase += dt * (bee.speciesId === 'shocked' ? 46 : 34);
      bee.orbitAngle += dt * (bee.speciesId === 'royal' ? 1.5 : 2.1);
      bee.zigPhase += dt * 9.5;
      bee.dashCooldown = Math.max(0, bee.dashCooldown - dt);
      bee.attackTimer = Math.max(0, bee.attackTimer - dt);

      const owned = save.bees[i];
      const bqMult = owned
        ? getBeeBeequipMultipliers(save, owned.uid)
        : { gatherMult: 1, convertMult: 1, attackMult: 1, speedMult: 1, abilityMult: 1 };
      const mutAttackMult =
        owned?.mutation?.kind === 'attack' ? 1 + owned.mutation.valuePct / 100 : 1;
      const mutEnergyMult =
        owned?.mutation?.kind === 'energy' ? 1 + owned.mutation.valuePct / 100 : 1;
      const mutAbilityMult =
        owned?.mutation?.kind === 'ability' ? 1 + owned.mutation.valuePct / 100 : 1;

      if (bee.gifted && Math.random() < dt * 2.4) {
        ctx.spawnParticles(bee.x, bee.y - bee.altitude, '#FDE047', 1, 35);
      }

      let commanderBoost = royalSwarmSpeedMult;
      for (const rp of royalPositions) {
        if (Math.hypot(bee.x - rp.x, bee.y - rp.y) <= 185) {
          commanderBoost = Math.max(commanderBoost, 1.32);
          break;
        }
      }

      const moveSpeed =
        BEE_BASE_SPEED *
        species.gatherSpeed *
        hasteMult *
        commanderBoost *
        mutEnergyMult *
        bqMult.speedMult;

      if ((bee.combatOvershootTimer ?? 0) > 0 && phase === 'playing' && !converting) {
        bee.combatOvershootTimer = Math.max(0, (bee.combatOvershootTimer ?? 0) - dt);
        bee.combatDashPhase = Math.max(0, (bee.combatDashPhase ?? 0) - dt * 5);
        bee.vx = bee.combatOvershootX ?? bee.vx;
        bee.vy = bee.combatOvershootY ?? bee.vy;
        bee.x += bee.vx * dt;
        bee.y += bee.vy * dt;
        continue;
      }
      bee.combatDashPhase = Math.max(0, (bee.combatDashPhase ?? 0) - dt * 4.5);

      if (phase === 'playing' && !converting && combatTargets.length > 0) {
        let ct = combatTargets[0];
        let bestDist = Math.hypot(ct.x - bee.x, ct.y - bee.y) * (ct.isBoss ? 0.85 : 1);
        for (let tIdx = 1; tIdx < combatTargets.length; tIdx++) {
          const cand = combatTargets[tIdx];
          const score = Math.hypot(cand.x - bee.x, cand.y - bee.y) * (cand.isBoss ? 0.85 : 1);
          if (score < bestDist) {
            bestDist = score;
            ct = cand;
          }
        }
        const combatSpeed = Math.max(moveSpeed * 1.15, ct.speed * 1.1 + moveSpeed * 0.85);
        const enemyDistFromPlayer = Math.hypot(ct.x - pos.x, ct.y - pos.y);

        if (bee.attackTimer <= 0) {
          bee.combatTargetKey = ct.key;
          bee.targetFlowerKey = null;
          bee.state = 'patrol';
          bee.combatDashPhase = 1.0;
          bee.altitude += (15 - bee.altitude) * Math.min(1, dt * 12);

          const dx = ct.x - bee.x;
          const dy = ct.y - bee.y;
          const dist = Math.hypot(dx, dy);
          const ux = dist > 0.5 ? dx / dist : bee.vx >= 0 ? 1 : -1;
          const uy = dist > 0.5 ? dy / dist : 0;
          const prevX = bee.x;
          const prevY = bee.y;
          const step = Math.min(dist, combatSpeed * dt);
          bee.vx = ux * combatSpeed;
          bee.vy = uy * combatSpeed;
          bee.x += ux * step;
          bee.y += uy * step;

          if (Math.hypot(ct.x - bee.x, ct.y - bee.y) <= ct.hitRadius) {
            const beePowerMult = owned ? getBeePowerMultiplier(owned, save) : 1;
            const attackMult = getSwarmAttackMultiplier(buffs, save.bees, elapsedSec, save);
            const braveMult =
              bee.speciesId === 'brave' ? 2.0 : bee.speciesId === 'vicious' ? 1.75 : 1.0;
            const beeDmg = Math.max(
              5,
              species.gatherAmount *
                0.65 *
                beePowerMult *
                attackMult *
                braveMult *
                mutAttackMult *
                bqMult.attackMult,
            );
            ct.applyDamage(beeDmg);
            ctx.spawnShockwave(ct.x, ct.y - 8, ct.isBoss ? 52 : 36, species.accentColor);
            ctx.spawnParticles(ct.x, ct.y - 12, species.accentColor, 4, 150);
            ctx.spawnLightning(
              [
                { x: prevX - ux * 16, y: prevY - bee.altitude - uy * 16 },
                { x: ct.x + ux * 18, y: ct.y - 10 + uy * 18 },
              ],
              species.accentColor,
            );
            bee.attackTimer =
              BEE_BASE_ATTACK_COOLDOWN /
              (species.gatherSpeed * mutEnergyMult * bqMult.speedMult);
            bee.combatOvershootTimer = 0.13;
            bee.combatOvershootX = ux * combatSpeed;
            bee.combatOvershootY = uy * combatSpeed;
            bee.combatDashPhase = 1.0;
          }
          continue;
        } else if (!onField || enemyDistFromPlayer <= 230) {
          bee.combatTargetKey = ct.key;
          bee.targetFlowerKey = null;
          bee.state = 'patrol';
          bee.altitude += (22 - bee.altitude) * Math.min(1, dt * 8);
          const orbitR = ct.isBoss ? 78 : 56;
          const orbX = ct.x + Math.cos(bee.orbitAngle * 2.1 + i) * orbitR;
          const orbY = ct.y + Math.sin(bee.orbitAngle * 2.1 + i) * (orbitR * 0.72);
          this.steerBeeBySpecies(bee, orbX, orbY, combatSpeed * 0.78, dt);
          continue;
        }
      } else {
        bee.combatTargetKey = null;
      }

      if (converting) {
        bee.targetFlowerKey = null;
        bee.state = 'patrol';
        bee.altitude += (24 - bee.altitude) * Math.min(1, dt * 8);
        const carryBatch = Math.max(
          4,
          (totalConvertRate / Math.max(1, save.bees.length)) * 0.72 * bqMult.convertMult,
        );
        const convertFlightSpeed = moveSpeed * BEE_CONVERT_SPEED_MULT;
        if (!bee.convertPhase || bee.convertPhase === 'to_player') {
          const px = pos.x + Math.cos(i * 1.9) * 18;
          const py = pos.y - 16 + Math.sin(i * 1.9) * 12;
          this.steerBeeBySpecies(bee, px, py, convertFlightSpeed, dt);
          if (Math.hypot(px - bee.x, py - bee.y) <= 22) {
            bee.convertPollenCarry = carryBatch;
            bee.convertPhase = 'to_hive';
          }
        } else {
          const targetSlot = owned ? getEffectiveBeeSlot(owned, i) : (bee.slotIndex ?? i);
          const cellPos = getHiveCellWorldPosition(targetSlot);
          this.steerBeeBySpecies(bee, cellPos.x, cellPos.y, convertFlightSpeed, dt);
          if (Math.hypot(cellPos.x - bee.x, cellPos.y - bee.y) <= 18) {
            ctx.onBeeConvertedAtHive(bee, bee.convertPollenCarry ?? carryBatch, cellPos);
            bee.convertPollenCarry = 0;
            bee.convertPhase = 'to_player';
          }
        }
        continue;
      } else {
        bee.convertPhase = 'to_player';
        bee.convertPollenCarry = 0;
      }

      if (phase === 'playing' && onField && !backpackFull) {
        const giftedCdFactor = bee.gifted ? 1.15 : 1.0;
        bee.abilityTimer -=
          dt *
          (hasteMult > 1 ? 1.15 : 1) *
          giftedCdFactor *
          mutAbilityMult *
          bqMult.abilityMult;
        if (bee.abilityTimer <= 0) {
          bee.abilityTimer = species.abilityCooldown * (0.85 + Math.random() * 0.3);
          ctx.spawnAbilityTokenNearPlayer(bee);
        }
      }

      if (phase === 'title' || !onField || backpackFull) {
        const targetX = pos.x + Math.cos(bee.orbitAngle + i) * 72;
        const targetY = pos.y - 12 + Math.sin(bee.orbitAngle * 1.3 + i) * 44;
        bee.altitude += (22 - bee.altitude) * Math.min(1, dt * 6);
        this.steerBeeBySpecies(bee, targetX, targetY, moveSpeed * 0.85, dt);
        bee.state = 'patrol';
        bee.targetFlowerKey = null;
        continue;
      }

      if (bee.state === 'patrol' || bee.state === 'seeking') {
        let target =
          bee.targetFlowerKey !== null
            ? ctx.getActiveFlowerByKey(bee.targetFlowerKey)
            : undefined;

        const maxSearchDist =
          bee.speciesId === 'royal' || bee.speciesId === 'looker' ? 820 : 640;
        if (
          !target ||
          target.pollen <= 0.5 ||
          !ctx.isFlowerAccessible(target, save) ||
          Math.hypot(target.x - pos.x, target.y - pos.y) > maxSearchDist
        ) {
          if (bee.targetFlowerKey) claimedFlowers.delete(bee.targetFlowerKey);
          target = this.pickFlowerForBee(bee, claimedFlowers, save, ctx);
          bee.targetFlowerKey = target ? target.key : null;
          if (target) claimedFlowers.add(target.key);
        }

        if (!target) {
          const side = i % 2 === 0 ? 1 : -1;
          const rank = Math.floor(i / 2) + 1;
          const forwardLead = walking ? 44 : 0;
          const formX =
            pos.x +
            moveDir.x * forwardLead -
            moveDir.x * rank * 22 +
            -moveDir.y * side * (28 + rank * 18) +
            Math.cos(bee.orbitAngle) * 14;
          const formY =
            pos.y +
            moveDir.y * forwardLead -
            moveDir.y * rank * 16 +
            moveDir.x * side * (22 + rank * 14) +
            Math.sin(bee.orbitAngle) * 12;
          const targetAlt = bee.speciesId === 'royal' ? 30 : 20;
          bee.altitude += (targetAlt - bee.altitude) * Math.min(1, dt * 6);
          this.steerBeeBySpecies(bee, formX, formY, moveSpeed, dt);
          bee.state = 'patrol';
        } else {
          bee.state = 'seeking';
          const wantAlt =
            bee.speciesId === 'bomber' || bee.speciesId === 'rascal'
              ? 34
              : bee.speciesId === 'royal'
                ? 30
                : 20;
          bee.altitude += (wantAlt - bee.altitude) * Math.min(1, dt * 7);

          const horizDist = Math.hypot(target.x - bee.x, target.y - bee.y);
          if (
            bee.speciesId === 'shocked' &&
            bee.dashCooldown <= 0 &&
            horizDist > 175
          ) {
            const oldX = bee.x;
            const oldY = bee.y;
            bee.x = target.x - 10;
            bee.y = target.y - 6;
            bee.dashCooldown = 1.45;
            ctx.spawnLightning(
              [
                { x: oldX, y: oldY - bee.altitude },
                { x: bee.x, y: bee.y - bee.altitude },
              ],
              '#38BDF8',
            );
          } else {
            this.steerBeeBySpecies(bee, target.x, target.y, moveSpeed, dt);
          }

          if (
            (bee.speciesId === 'bomber' || bee.speciesId === 'rascal') &&
            horizDist < 46
          ) {
            bee.state = 'dive';
            bee.divePhase = 0;
          } else if (horizDist < 24) {
            bee.state = 'harvesting';
            bee.harvestTimer = 1.15 / (species.gatherSpeed * hasteMult * commanderBoost);
          }
        }
      } else if (bee.state === 'dive') {
        const target =
          bee.targetFlowerKey !== null
            ? ctx.getActiveFlowerByKey(bee.targetFlowerKey)
            : undefined;
        if (!target || target.pollen <= 0.5) {
          bee.state = 'patrol';
          bee.targetFlowerKey = null;
          continue;
        }
        bee.divePhase += dt * 3.6;
        bee.altitude = Math.max(6, 36 * (1 - bee.divePhase));
        this.steerBeeBySpecies(bee, target.x, target.y, moveSpeed * 1.15, dt);

        if (bee.divePhase >= 1) {
          const owned = save.bees[i];
          const beePowerMult = owned ? getBeePowerMultiplier(owned, save) : 1;
          const flowerField =
            FIELDS.find((fld) => fld.id === target.fieldId) ?? activeField;
          const bombBonus = 1 + gifted.bombPollenBonus;
          const baseSplash =
            species.gatherAmount *
            0.68 *
            beePowerMult *
            bqMult.gatherMult *
            coeff *
            flowerField.pollenMult *
            flowerField.bomberMult *
            bombBonus;

          let splashHits = 0;
          ctx.forEachFlowerInBox(
            target.x - 95,
            target.x + 95,
            target.y - 95,
            target.y + 95,
            (f) => {
              if (f.pollen <= 0.5 || splashHits >= 4 || !ctx.isFlowerAccessible(f, save)) {
                return true;
              }
              if (Math.hypot(f.x - target.x, f.y - target.y) <= 98) {
                const colorMatch = getBeeFlowerColorMultiplier(species.color, f.pollenColor);
                const colorBuff = getColorPollenBuffMultiplier(
                  buffs,
                  f.pollenColor,
                  elapsedSec,
                  save,
                );
                const fieldBoost = ctx.getFieldBoostMultiplier(save, f.fieldId);
                const redBombBonus =
                  f.pollenColor === 'red' ? 1 + gifted.redBombPollenBonus : 1;
                const take = ctx.harvestFlower(
                  f,
                  baseSplash * colorMatch * colorBuff * fieldBoost * redBombBonus,
                  2,
                );
                beeBatch[f.pollenColor] += take;
                splashHits++;
              }
              return true;
            },
          );

          const splashColor = species.color === 'red' ? '#FB7185' : '#FB923C';
          ctx.spawnShockwave(target.x, target.y, 78, splashColor);
          ctx.spawnParticles(target.x, target.y - 8, splashColor, 4, 130);

          const attackMult = getSwarmAttackMultiplier(buffs, save.bees, elapsedSec, save);
          for (const mob of mobs) {
            if (mob.hp > 0 && Math.hypot(mob.x - target.x, mob.y - target.y) <= 165) {
              ctx.damageMob(mob, baseSplash * 0.8 * attackMult);
            }
          }
          for (const boss of bosses) {
            if (
              boss.active &&
              boss.hp > 0 &&
              Math.hypot(boss.x - target.x, boss.y - target.y) <= 195
            ) {
              ctx.damageBoss(boss, baseSplash * 0.9 * attackMult);
            }
          }
          for (const rm of roboMobs) {
            if (rm.hp > 0 && Math.hypot(rm.x - target.x, rm.y - target.y) <= 180) {
              ctx.damageRoboMob(rm, baseSplash * 0.85 * attackMult);
            }
          }

          bee.altitude = 24;
          bee.targetFlowerKey = null;
          bee.state = 'seeking';
        }
      } else if (bee.state === 'harvesting') {
        const target =
          bee.targetFlowerKey !== null
            ? ctx.getActiveFlowerByKey(bee.targetFlowerKey)
            : undefined;
        if (!target || target.pollen <= 0.5) {
          bee.state = 'patrol';
          bee.targetFlowerKey = null;
          continue;
        }
        bee.altitude += (11 - bee.altitude) * Math.min(1, dt * 10);
        this.steerBeeBySpecies(bee, target.x, target.y, moveSpeed * 0.35, dt);
        bee.harvestTimer -= dt;
        if (bee.harvestTimer <= 0) {
          const owned = save.bees[i];
          const beePowerMult = owned ? getBeePowerMultiplier(owned, save) : 1;
          const flowerField =
            FIELDS.find((fld) => fld.id === target.fieldId) ?? activeField;
          const colorMatch = getBeeFlowerColorMultiplier(
            species.color,
            target.pollenColor,
          );
          const colorBuff = getColorPollenBuffMultiplier(
            buffs,
            target.pollenColor,
            elapsedSec,
            save,
          );
          const critMult = Math.random() < critChance ? critMultiplier : 1;
          const fieldBoost = ctx.getFieldBoostMultiplier(save, flowerField.id);
          const blueAbilityMult =
            (bee.speciesId === 'bubble' || bee.speciesId === 'tadpole') &&
            target.pollenColor === 'blue'
              ? 1 + gifted.blueAbilityPollenBonus
              : 1;

          const want =
            0.72 *
            species.gatherAmount *
            beePowerMult *
            bqMult.gatherMult *
            coeff *
            flowerField.pollenMult *
            colorMatch *
            colorBuff *
            fieldBoost *
            blueAbilityMult *
            critMult;

          const taken = ctx.harvestFlower(target, want, 1);
          const windInstant = getFieldWindBonus(save, flowerField.id).instantConvertBonus;
          if (windInstant > 0) {
            const instant = taken * windInstant;
            beeBatch[target.pollenColor] += taken - instant;
            directHoneyFromBees += instant;
          } else {
            beeBatch[target.pollenColor] += taken;
          }

          if (bee.speciesId === 'honey') {
            const directHoney = Math.max(
              1,
              Math.round(taken * 0.2 * flowerField.honeyMult),
            );
            directHoneyFromBees += directHoney;
            ctx.spawnParticles(target.x, target.y - 10, '#F59E0B', 3, 95);
          }

          if (bee.speciesId === 'bubble' || bee.speciesId === 'tadpole') {
            ctx.spawnShockwave(target.x, target.y, 44, '#60A5FA');
          } else if (bee.speciesId === 'fuzzy' || bee.speciesId === 'spicy') {
            const burstColor = bee.speciesId === 'spicy' ? '#FB7185' : '#E879F9';
            ctx.spawnShockwave(target.x, target.y, 52, burstColor);
          }

          if (bee.speciesId === 'shocked') {
            bee.staticCharge += 1;
            if (bee.staticCharge >= 3) {
              bee.staticCharge = 0;
              const chainPts: Array<{ x: number; y: number }> = [
                { x: target.x, y: target.y - 10 },
              ];
              let chainHits = 0;
              const maxChainHits = gifted.shockedChainBonus > 0 ? 4 : 3;
              ctx.forEachFlowerInBox(
                target.x - 150,
                target.x + 150,
                target.y - 150,
                target.y + 150,
                (f) => {
                  if (
                    f.key === target.key ||
                    f.pollen <= 0.5 ||
                    chainHits >= maxChainHits ||
                    !ctx.isFlowerAccessible(f, save)
                  ) {
                    return true;
                  }
                  const extra = ctx.harvestFlower(
                    f,
                    want * (0.75 + gifted.shockedChainBonus),
                    2,
                  );
                  beeBatch[f.pollenColor] += extra;
                  chainHits++;
                  chainPts.push({ x: f.x, y: f.y - 10 });
                  ctx.spawnParticles(f.x, f.y - 8, '#38BDF8', 2, 110);
                  return true;
                },
              );
              if (chainPts.length >= 2) {
                ctx.spawnLightning(chainPts, '#38BDF8');
              }
            }
          }

          ctx.spawnParticles(
            target.x,
            target.y - 10,
            POLLEN_COLOR_META[target.pollenColor].hex,
            2,
            85,
          );

          if (bee.speciesId === 'basic') {
            bee.chainRemaining = (bee.chainRemaining + 1) % 3;
          }
          claimedFlowers.delete(target.key);
          bee.targetFlowerKey = null;
          bee.state = 'seeking';
        }
      }
    }

    if (phase === 'playing' && onField && !backpackFull && !converting) {
      if (
        this.chainExplosionCooldown <= 0 &&
        activeSynergies.some((s) => s.id === 'chain_explosion')
      ) {
        const bombers = this.beeActors.filter((b) => b.speciesId === 'bomber');
        const shockeds = this.beeActors.filter((b) => b.speciesId === 'shocked');
        let pairMid: { x: number; y: number } | null = null;
        for (const b of bombers) {
          for (const s of shockeds) {
            if (Math.hypot(b.x - s.x, b.y - s.y) <= 185) {
              pairMid = { x: (b.x + s.x) * 0.5, y: (b.y + s.y) * 0.5 };
              break;
            }
          }
          if (pairMid) break;
        }
        if (pairMid) {
          this.chainExplosionCooldown = 6.2;
          this.triggerChainExplosionSynergy(pairMid.x, pairMid.y, save, activeField, ctx);
        }
      }

      if (
        this.stormHasteCooldown <= 0 &&
        hasteMult > 1 &&
        activeSynergies.some((s) => s.id === 'storm_haste')
      ) {
        this.stormHasteCooldown = 2.6;
        let sparkTarget: FlowerEntity | undefined;
        ctx.forEachFlowerInBox(
          pos.x - 380,
          pos.x + 380,
          pos.y - 380,
          pos.y + 380,
          (f) => {
            if (f.pollen > 0.5 && ctx.isFlowerAccessible(f, save)) {
              sparkTarget = f;
              return false;
            }
            return true;
          },
        );
        if (sparkTarget) {
          const take = ctx.harvestFlower(
            sparkTarget,
            15 * coeff * activeField.pollenMult,
            2,
          );
          ctx.spawnLightning(
            [
              { x: pos.x, y: pos.y - 12 },
              { x: sparkTarget.x, y: sparkTarget.y },
            ],
            '#38BDF8',
          );
          beeBatch[sparkTarget.pollenColor] += take;
        }
      }

      if (
        this.goldenAlchemyCooldown <= 0 &&
        activeSynergies.some((s) => s.id === 'golden_alchemy')
      ) {
        this.goldenAlchemyCooldown = 7.5;
        const bonus = Math.max(5, Math.round(9 * activeField.honeyMult));
        directHoneyFromBees += bonus;
        ctx.spawnHoneyOrbToCounter(pos.x, pos.y - 22);
      }
    }

    const totalBeePollen = beeBatch.white + beeBatch.blue + beeBatch.red;
    if (totalBeePollen > 0 || directHoneyFromBees > 0) {
      let addedPollen = 0;
      let addedByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
      let filledNow = false;
      ctx.setSaveState((prev) => {
        let next = prev;
        if (totalBeePollen > 0) {
          const res = addColoredPollenBatch(next, beeBatch, ctx.getBuffs(), ctx.getElapsedSec());
          addedPollen = res.added;
          addedByColor = res.addedByColor;
          filledNow = res.isFull;
          next = res.state;
        }
        if (directHoneyFromBees > 0) {
          next = addDirectHoney(next, directHoneyFromBees);
        }
        return next;
      });
      if (addedPollen > 0) {
        ctx.addBackpackColors(addedByColor);
        ctx.pulseBackpack(0.55);
        ctx.onFieldPollenGathered(activeField.id, addedPollen);
        soundEngine.playGather(0.95);
        ctx.emitColoredPollenNumbers(addedByColor, pos.x - 10, pos.y - 68);
      }
      if (filledNow) {
        ctx.notifyBackpackFull();
      }
      if (directHoneyFromBees > 0) {
        ctx.spawnRoutineGroupedText(
          pos.x + 12,
          pos.y - 82,
          directHoneyFromBees,
          'honey',
          '#F59E0B',
        );
      }
    }
  }

  private triggerChainExplosionSynergy(
    cx: number,
    cy: number,
    save: GameSaveState,
    activeField: FieldDef,
    ctx: EngineRuntimeContext,
  ) {
    const coeff = getGatherCoefficient(save);
    const nearby: FlowerEntity[] = [];
    ctx.forEachFlowerInBox(cx - 280, cx + 280, cy - 280, cy + 280, (f) => {
      if (f.pollen > 0.5 && ctx.isFlowerAccessible(f, save)) nearby.push(f);
      return true;
    });
    const candidates = nearby
      .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))
      .slice(0, 5);

    if (candidates.length === 0) return;

    const points: Array<{ x: number; y: number }> = [{ x: cx, y: cy }];
    const batch: PollenByColor = { white: 0, blue: 0, red: 0 };
    const hitAmount = 26 * coeff * activeField.pollenMult * activeField.bomberMult;

    for (const f of candidates) {
      points.push({ x: f.x, y: f.y });
      const take = ctx.harvestFlower(f, hitAmount, 2);
      batch[f.pollenColor] += take;
      ctx.spawnShockwave(f.x, f.y, 64, '#FB923C');
      ctx.spawnParticles(f.x, f.y, '#FB923C', 3, 130);
    }

    ctx.spawnLightning(points, '#38BDF8');
    ctx.triggerElectricFlash(0.25);
    ctx.addTrauma(0.28);
    soundEngine.playAbility('bomb');
    soundEngine.playAbility('bolt');

    let added = 0;
    let addedByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
    ctx.setSaveState((prev) => {
      const res = addColoredPollenBatch(prev, batch, ctx.getBuffs(), ctx.getElapsedSec());
      added = res.added;
      addedByColor = res.addedByColor;
      return {
        ...res.state,
        stats: {
          ...res.state.stats,
          synergiesTriggered: (res.state.stats.synergiesTriggered ?? 0) + 1,
        },
      };
    });

    if (added > 0) {
      ctx.addBackpackColors(addedByColor);
    }
    ctx.spawnCritText(cx, cy - 34, `ЦЕПНОЙ ВЗРЫВ! +${Math.round(added)}`, '#FB923C');
  }

  private steerBeeBySpecies(
    bee: BeeActor,
    tx: number,
    ty: number,
    speed: number,
    dt: number,
  ) {
    const dx = tx - bee.x;
    const dy = ty - bee.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 1) return;

    let nx = dx / dist;
    let ny = dy / dist;

    if (bee.speciesId === 'shocked' || bee.speciesId === 'hasty') {
      const zig = Math.sin(bee.zigPhase * 2.1) * 0.48;
      nx += -ny * zig;
      ny += nx * zig;
    } else if (bee.speciesId === 'bomber' || bee.speciesId === 'rascal') {
      ny += dist > 45 ? -0.22 : 0.22;
    } else if (bee.speciesId === 'honey' || bee.speciesId === 'music') {
      ny += Math.sin(bee.zigPhase * 0.55) * 0.28;
    } else if (bee.speciesId === 'royal' || bee.speciesId === 'fuzzy') {
      const swoop = Math.cos(bee.orbitAngle * 1.6) * 0.3;
      nx += -ny * swoop;
      ny += nx * swoop;
    }

    const normLen = Math.hypot(nx, ny) || 1;
    nx /= normLen;
    ny /= normLen;

    const step = Math.min(dist, speed * dt);
    bee.vx = nx * speed;
    bee.vy = ny * speed;
    bee.x += nx * step;
    bee.y += ny * step;
  }

  private pickFlowerForBee(
    bee: BeeActor,
    claimedFlowers: Set<string>,
    save: GameSaveState,
    ctx: EngineRuntimeContext,
  ): FlowerEntity | undefined {
    let best: FlowerEntity | undefined;
    let bestScore = Infinity;
    const pos = ctx.getPlayerPos();
    const species = BEE_SPECIES[bee.speciesId];
    const maxR = bee.speciesId === 'royal' || bee.speciesId === 'looker' ? 760 : 600;
    const maxDistSq = maxR * maxR;
    const anchorX =
      bee.speciesId === 'basic' && bee.chainRemaining > 0 ? bee.x : pos.x;
    const anchorY =
      bee.speciesId === 'basic' && bee.chainRemaining > 0 ? bee.y : pos.y;

    const peerPositions: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < this.beeActors.length; i++) {
      const other = this.beeActors[i];
      if (other.uid === bee.uid || !other.targetFlowerKey) continue;
      const otherFlower = ctx.getActiveFlowerByKey(other.targetFlowerKey);
      if (otherFlower) {
        peerPositions.push({ x: otherFlower.x, y: otherFlower.y });
      }
    }
    const spreadRadiusSq = 74 * 74;

    ctx.forEachFlowerInBox(
      anchorX - maxR,
      anchorX + maxR,
      anchorY - maxR,
      anchorY + maxR,
      (f) => {
        if (f.pollen <= 0.5 || !ctx.isFlowerAccessible(f, save)) return true;
        const pdx = f.x - pos.x;
        const pdy = f.y - pos.y;
        const playerDistSq = pdx * pdx + pdy * pdy;
        if (playerDistSq > maxDistSq) return true;
        const dx = f.x - bee.x;
        const dy = f.y - bee.y;
        let score = dx * dx + dy * dy;

        if (playerDistSq < 46 * 46) {
          score *= 2.4;
        }

        if (claimedFlowers.has(f.key)) {
          score *= 18;
        } else {
          for (let p = 0; p < peerPositions.length; p++) {
            const ox = f.x - peerPositions[p].x;
            const oy = f.y - peerPositions[p].y;
            if (ox * ox + oy * oy < spreadRadiusSq) {
              score *= 12;
              break;
            }
          }
        }
        if (species.color !== 'neutral' && f.pollenColor === species.color) {
          score *= 0.62;
        }
        if (bee.speciesId === 'royal' || bee.speciesId === 'fuzzy') {
          if (f.specialType === 'golden') score *= 0.14;
          else if (f.specialType !== 'normal') score *= 0.42;
        } else if (bee.speciesId === 'honey') {
          if (f.specialType === 'rich' || f.specialType === 'golden') score *= 0.48;
        }
        if (score < bestScore) {
          bestScore = score;
          best = f;
        }
        return true;
      },
    );
    return best;
  }
}
