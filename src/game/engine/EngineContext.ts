import type {
  ActiveBuffs,
  BossAmuletDropOffer,
  BuffId,
  FieldDef,
  FieldId,
  GamePhase,
  GameSaveState,
  PollenByColor,
} from '../types';
import type {
  AbilityTokenEntity,
  BeeActor,
  BossEntity,
  FloatGroupKey,
  FlowerEntity,
  MobEntity,
  RoboMobEntity,
} from '../render/types';

export interface EngineRuntimeContext {
  getPhase(): GamePhase;
  getElapsedSec(): number;
  getPlayerPos(): { x: number; y: number };
  setPlayerPos(x: number, y: number): void;
  getLastMoveDir(): { x: number; y: number };
  isPlayerWalking(): boolean;

  getSaveState(): GameSaveState;
  setSaveState(updater: (prev: GameSaveState) => GameSaveState): void;
  getBuffs(): ActiveBuffs;
  applyBuff(id: BuffId): void;
  getMaxPlayerHp(save: GameSaveState): number;

  forEachFlowerInBox(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    cb: (f: FlowerEntity) => boolean | void,
  ): void;
  getActiveFlowerByKey(key: string): FlowerEntity | undefined;
  isFlowerAccessible(f: FlowerEntity, save: GameSaveState): boolean;
  harvestFlower(f: FlowerEntity, rawWantedPollen: number, layerBreak?: number): number;
  markFlowerHarvested(f: FlowerEntity, regrowDur: number): void;
  getFieldBoostMultiplier(save: GameSaveState, fieldId: FieldId): number;

  addBackpackColors(addedByColor: PollenByColor): void;
  pulseBackpack(amount: number): void;
  notifyBackpackFull(): void;
  emitColoredPollenNumbers(addedByColor: PollenByColor, x: number, y: number): void;

  spawnParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    speed: number,
  ): void;
  spawnShockwave(x: number, y: number, maxRadius: number, color: string): void;
  spawnLightning(points: Array<{ x: number; y: number }>, color: string): void;
  spawnHoneyOrbToCounter(worldX: number, worldY: number): void;
  spawnCritText(x: number, y: number, text: string, color: string): void;
  spawnRoutineGroupedText(
    x: number,
    y: number,
    amount: number,
    groupKey: FloatGroupKey,
    color: string,
  ): void;
  showBanner(
    text: string,
    subtext: string | undefined,
    color: string,
    duration?: number,
  ): void;
  addTrauma(amount: number): void;
  triggerElectricFlash(alpha: number): void;
  nextId(): number;
  emitHudSnapshot(): void;
  onPlayerDefeated(): void;
  handlePlayerDefeatedInChallenge?(): boolean;
  onBossAmuletDrop?: (offer: BossAmuletDropOffer) => void;

  // Cross-subsystem queries/actions
  getMobs(): MobEntity[];
  getBosses(): BossEntity[];
  getRoboMobs(): RoboMobEntity[];
  damageMob(mob: MobEntity, dmg: number): void;
  damageBoss(boss: BossEntity, dmg: number): void;
  damageRoboMob(mob: RoboMobEntity, dmg: number): void;
  damagePlayer(dmg: number, attackerName: string): void;
  spawnAbilityTokenNearPlayer(bee: BeeActor): void;
  getTokens(): AbilityTokenEntity[];
  activateToken(token: AbilityTokenEntity): void;
  getActiveField(save: GameSaveState): FieldDef;
  isPlayerOnField(): boolean;
  isConverting(): boolean;
  onBeeConvertedAtHive(
    bee: BeeActor,
    pollenAmount: number,
    cellPos: { x: number; y: number },
  ): void;
  tryAwakenStingerNear(x: number, y: number, range: number): boolean;
  onFieldPollenGathered(fieldId: FieldId, amount: number): void;
  getWorldCombatTargets(): WorldCombatTarget[];
  tryAttackWorldEventTarget(
    playerX: number,
    playerY: number,
    beeX: number,
    beeY: number,
    dmg: number,
  ): boolean;
}

export interface WorldCombatTarget {
  key: string;
  x: number;
  y: number;
  speed: number;
  hitRadius: number;
  isBoss?: boolean;
  applyDamage: (dmg: number) => void;
}
