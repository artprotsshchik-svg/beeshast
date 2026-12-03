import {
  CANNONS,
  DISPENSERS,
  FIELD_BY_ID,
  FIELD_NECTAR_MAP,
  FIELDS,
  HIVE_PLAZA,
  NECTAR_BY_ID,
  PLANTER_BY_ID,
  POLLEN_COLOR_META,
  SPRINKLER_BY_ID,
  WORLD_HALF_SIZE,
} from '../catalog';
import {
  canUseCannon,
  getDispenserStatus,
  getNearestField,
  isFieldGateOpen,
} from '../logic';
import { CHUNK_SIZE, THEME, TILE_GRID } from '../theme';
import type {
  CannonId,
  DispenserId,
  FieldDef,
  FieldId,
  GameSaveState,
  PlacedSprinkler,
  PlanterId,
  PlanterSaveEntry,
} from '../types';
import type { RoadRect } from './types';

export const ROAD_SEGMENTS: RoadRect[] = [
  // Central North-South Spine: Mountain Top (-1792) <-> Hive (-64) <-> Dandelion (416) <-> South Clearing (1024)
  { x1: -44, y1: -1540, x2: 44, y2: 1060 },
  // Central East-West Spine: Strawberry (-1568) <-> Sunflower (-768) <-> Hive (0) <-> Blue Flower (768) <-> Rose (1728)
  { x1: -1320, y1: -260, x2: 1420, y2: -176 },
  // West Corridor (Spider <-> Sunflower <-> Pineapple <-> Clover)
  { x1: -540, y1: -672, x2: -452, y2: 460 },
  { x1: -1340, y1: -360, x2: -1252, y2: 720 },
  { x1: -1340, y1: 632, x2: -460, y2: 716 },
  { x1: -520, y1: 632, x2: -436, y2: 816 },
  // Northwest Spur to Pumpkin (-1632, -1408)
  { x1: -1676, y1: -1190, x2: -1588, y2: -560 },
  { x1: -1676, y1: -980, x2: 44, y2: -896 },
  // East Corridor (Pine Tree <-> Bamboo <-> Blue Flower <-> Mushroom <-> Stump)
  { x1: 452, y1: -880, x2: 536, y2: 420 },
  { x1: 724, y1: -1120, x2: 1676, y2: -1036 },
  { x1: 1588, y1: -1120, x2: 1676, y2: -440 },
  { x1: 452, y1: 340, x2: 1320, y2: 424 },
  { x1: 1236, y1: 340, x2: 1324, y2: 910 },
  // South Bear Clearing Spur (Dandelion <-> Clover <-> Bear Pedestal <-> Stump)
  { x1: -480, y1: 980, x2: 1320, y2: 1064 },
  // Commando Chick lair spur west of Spider Field (-1180, -672)
  { x1: -1240, y1: -712, x2: -1056, y2: -632 },
  // Cactus Field (-832, -1472) south gate down to NW spur
  { x1: -876, y1: -1248, x2: -788, y2: -896 },
  // Coconut Field (-1408, 1536) north gate up to Pineapple Field
  { x1: -1452, y1: 896, x2: -1364, y2: 1280 },
  // Pepper Field (832, -1728) south gate down to East Corridor
  { x1: 788, y1: -1472, x2: 876, y2: -1088 },
];

// Vivid, clean Roblox-plastic lawn palettes per field (replacing muddy/dark soil beds)
const FIELD_LAWN_THEME: Record<FieldId, { a: string; b: string }> = {
  dandelion: { a: '#6DD35F', b: '#78DC6A' },
  sunflower: { a: '#A8D84E', b: '#B4E15A' },
  mushroom: { a: '#7BC954', b: '#87D360' },
  blue_flower: { a: '#5BC87D', b: '#68D389' },
  clover: { a: '#52CC5C', b: '#60D769' },
  spider: { a: '#60A976', b: '#6BB582' },
  strawberry: { a: '#7EC44E', b: '#8BD05B' },
  bamboo: { a: '#50BA7E', b: '#5CC68A' },
  pineapple: { a: '#9CD24A', b: '#A9DD57' },
  stump: { a: '#4FAD77', b: '#5BB983' },
  pumpkin: { a: '#B59B49', b: '#C2A854' },
  pine_tree: { a: '#3FA17B', b: '#4BAE87' },
  cactus: { a: '#85B34A', b: '#94C257' },
  rose: { a: '#8F6A58', b: '#9D7765' },
  coconut: { a: '#84BD52', b: '#92CA5F' },
  mountain_top: { a: '#7F9BB3', b: '#8CA7BE' },
  pepper: { a: '#865A41', b: '#97674C' },
};

function getSurroundingLawnTile(field: FieldDef, stripe: boolean): string {
  return stripe ? field.lawnColor : field.lawnPatch;
}

export function generateWorldChunkBgCanvas(cx: number, cy: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const baseX = cx * CHUNK_SIZE;
  const baseY = cy * CHUNK_SIZE;
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = CHUNK_SIZE;
  bgCanvas.height = CHUNK_SIZE;
  const bctx = bgCanvas.getContext('2d', { alpha: false });
  if (!bctx) return bgCanvas;

  // Clean soft-patterned bright grass tiles across the world
  const tileSz = CHUNK_SIZE / TILE_GRID; // 40px
  for (let ty = 0; ty < TILE_GRID; ty++) {
    for (let tx = 0; tx < TILE_GRID; tx++) {
      const wx = baseX + (tx + 0.5) * tileSz;
      const wy = baseY + (ty + 0.5) * tileSz;
      const near = getNearestField(wx, wy);
      const stripe = ((cx * TILE_GRID + tx) & 1) === 0;
      bctx.fillStyle = getSurroundingLawnTile(near, stripe);
      bctx.fillRect(tx * tileSz, ty * tileSz, tileSz, tileSz);
    }
  }

  // Smooth rounded cobblestone paths (no dark strokes)
  for (const road of ROAD_SEGMENTS) {
    if (
      road.x2 < baseX - 14 ||
      road.x1 > baseX + CHUNK_SIZE + 14 ||
      road.y2 < baseY - 14 ||
      road.y1 > baseY + CHUNK_SIZE + 14
    ) {
      continue;
    }
    const rx = road.x1 - baseX;
    const ry = road.y1 - baseY;
    const rw = road.x2 - road.x1;
    const rh = road.y2 - road.y1;

    bctx.fillStyle = THEME.world.roadShadow;
    bctx.beginPath();
    bctx.roundRect(rx - 4, ry - 2, rw + 8, rh + 8, 12);
    bctx.fill();

    bctx.fillStyle = THEME.world.roadCobble;
    bctx.beginPath();
    bctx.roundRect(rx, ry, rw, rh, 10);
    bctx.fill();

    bctx.fillStyle = THEME.world.roadHighlight;
    bctx.beginPath();
    bctx.roundRect(rx + 6, ry + 6, Math.max(4, rw - 12), Math.max(4, rh - 14), 6);
    bctx.fill();
  }

  // Outer Park Hedge Wall around 5120x5120 map edge (smooth plastic top bevel, no harsh black stroke)
  const wallInset = WORLD_HALF_SIZE - 44;
  bctx.fillStyle = THEME.world.outerWall;
  if (baseX < -wallInset) {
    const w = Math.min(CHUNK_SIZE, -wallInset - baseX);
    bctx.fillRect(0, 0, w, CHUNK_SIZE);
    bctx.fillStyle = THEME.world.outerWallTop;
    bctx.fillRect(Math.max(0, w - 10), 0, 10, CHUNK_SIZE);
  }
  if (baseX + CHUNK_SIZE > wallInset) {
    const sx = Math.max(0, wallInset - baseX);
    bctx.fillStyle = THEME.world.outerWall;
    bctx.fillRect(sx, 0, CHUNK_SIZE - sx, CHUNK_SIZE);
    bctx.fillStyle = THEME.world.outerWallTop;
    bctx.fillRect(sx, 0, 10, CHUNK_SIZE);
  }
  if (baseY < -wallInset) {
    const h = Math.min(CHUNK_SIZE, -wallInset - baseY);
    bctx.fillStyle = THEME.world.outerWall;
    bctx.fillRect(0, 0, CHUNK_SIZE, h);
    bctx.fillStyle = THEME.world.outerWallTop;
    bctx.fillRect(0, Math.max(0, h - 10), CHUNK_SIZE, 10);
  }
  if (baseY + CHUNK_SIZE > wallInset) {
    const sy = Math.max(0, wallInset - baseY);
    bctx.fillStyle = THEME.world.outerWall;
    bctx.fillRect(0, sy, CHUNK_SIZE, CHUNK_SIZE - sy);
    bctx.fillStyle = THEME.world.outerWallTop;
    bctx.fillRect(0, sy, CHUNK_SIZE, 10);
  }

  // Central Hive Plaza Terrace (smooth light stone terrace without dark borders)
  const plazaX = HIVE_PLAZA.cx - HIVE_PLAZA.halfW - baseX;
  const plazaY = HIVE_PLAZA.cy - HIVE_PLAZA.halfH - baseY;
  const plazaW = HIVE_PLAZA.halfW * 2;
  const plazaH = HIVE_PLAZA.halfH * 2;
  if (
    plazaX + plazaW >= -24 &&
    plazaX <= CHUNK_SIZE + 24 &&
    plazaY + plazaH >= -24 &&
    plazaY <= CHUNK_SIZE + 24
  ) {
    bctx.fillStyle = THEME.world.plazaShadow;
    bctx.beginPath();
    bctx.roundRect(plazaX - 4, plazaY + 14, plazaW + 8, plazaH + 8, 26);
    bctx.fill();

    bctx.fillStyle = THEME.world.plazaSkirt;
    bctx.beginPath();
    bctx.roundRect(plazaX, plazaY + 10, plazaW, plazaH, 24);
    bctx.fill();

    bctx.fillStyle = THEME.world.plazaSurface;
    bctx.beginPath();
    bctx.roundRect(plazaX, plazaY, plazaW, plazaH, 24);
    bctx.fill();

    bctx.fillStyle = THEME.world.plazaTrim;
    bctx.beginPath();
    bctx.roundRect(plazaX + 10, plazaY + 10, plazaW - 20, plazaH - 22, 18);
    bctx.fill();

    // Warm steps leading south toward Dandelion Field
    bctx.fillStyle = THEME.world.plazaSteps;
    bctx.beginPath();
    bctx.roundRect(-50 - baseX, plazaY + plazaH - 10, 100, 22, 8);
    bctx.fill();

    bctx.fillStyle = THEME.world.plazaStepsLight;
    bctx.beginPath();
    bctx.roundRect(-46 - baseX, plazaY + plazaH - 10, 92, 11, 6);
    bctx.fill();
  }

  // Bright, Smooth Striped Lawns for Fields (zero dark soil boxes, zero dark outlines)
  for (const field of FIELDS) {
    const rx = field.cx - field.halfW - baseX;
    const ry = field.cy - field.halfH - baseY;
    const rw = field.halfW * 2;
    const rh = field.halfH * 2;
    if (
      rx + rw < -40 ||
      rx > CHUNK_SIZE + 40 ||
      ry + rh < -40 ||
      ry > CHUNK_SIZE + 40
    ) {
      continue;
    }

    // Soft ambient lawn drop shadow
    bctx.fillStyle = THEME.world.fieldShadow;
    bctx.beginPath();
    bctx.roundRect(rx - 14, ry - 4, rw + 28, rh + 24, 22);
    bctx.fill();

    // Clean plastic timber/stone curb
    bctx.fillStyle =
      field.id === 'mountain_top' ? THEME.world.curbMountain : THEME.world.curbTimber;
    bctx.beginPath();
    bctx.roundRect(rx - 9, ry - 1, rw + 18, rh + 14, 18);
    bctx.fill();

    bctx.fillStyle =
      field.id === 'mountain_top' ? THEME.world.curbMountainTop : THEME.world.curbTimberTop;
    bctx.beginPath();
    bctx.roundRect(rx - 9, ry - 8, rw + 18, rh + 14, 18);
    bctx.fill();

    // Bright clipped field lawn with subtle diagonal/striped lawn pattern
    const palette = FIELD_LAWN_THEME[field.id];
    bctx.save();
    bctx.beginPath();
    bctx.roundRect(rx - 3, ry - 3, rw + 6, rh + 6, 13);
    bctx.clip();

    bctx.fillStyle = palette.a;
    bctx.fillRect(rx - 4, ry - 4, rw + 8, rh + 8);

    // Subtle smooth lawn stripes (clean, zero noise)
    bctx.fillStyle = palette.b;
    const stripeW = 48;
    const startStripe = Math.floor((field.cx - field.halfW) / stripeW) * stripeW;
    for (let sxWorld = startStripe; sxWorld < field.cx + field.halfW + stripeW; sxWorld += stripeW * 2) {
      const localX = sxWorld - baseX;
      bctx.fillRect(localX, ry - 4, stripeW, rh + 8);
    }

    // Gentle top highlight sheen across lawn edge
    bctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    bctx.fillRect(rx - 4, ry - 4, rw + 8, 12);
    bctx.restore();

    // Clean smooth perimeter fence (no dark outlines)
    const fTop = ry - 11;
    const fBot = ry + rh + 11;
    const fLeft = rx - 11;
    const fRight = rx + rw + 11;
    const gateHalf = 48;
    const midX = rx + rw * 0.5;
    const midY = ry + rh * 0.5;

    const railColor =
      field.id === 'mountain_top'
        ? THEME.world.railMountain
        : field.id === 'pine_tree'
          ? THEME.world.railPine
          : THEME.world.railDefault;

    const drawRail = (x1: number, y1: number, x2: number, y2: number) => {
      bctx.strokeStyle = 'rgba(20, 48, 18, 0.16)';
      bctx.lineWidth = 5;
      bctx.lineCap = 'round';
      bctx.beginPath();
      bctx.moveTo(x1, y1 - 3);
      bctx.lineTo(x2, y2 - 3);
      bctx.stroke();

      bctx.strokeStyle = railColor;
      bctx.lineWidth = 4;
      bctx.beginPath();
      bctx.moveTo(x1, y1 - 6);
      bctx.lineTo(x2, y2 - 6);
      bctx.stroke();
    };

    drawRail(fLeft, fTop, midX - gateHalf, fTop);
    drawRail(midX + gateHalf, fTop, fRight, fTop);
    drawRail(fLeft, fBot, midX - gateHalf, fBot);
    drawRail(midX + gateHalf, fBot, fRight, fBot);
    drawRail(fLeft, fTop, fLeft, midY - gateHalf);
    drawRail(fLeft, midY + gateHalf, fLeft, fBot);
    drawRail(fRight, fTop, fRight, midY - gateHalf);
    drawRail(fRight, midY + gateHalf, fRight, fBot);

    const drawPost = (px: number, py: number) => {
      bctx.fillStyle = 'rgba(20, 48, 18, 0.16)';
      bctx.beginPath();
      bctx.ellipse(px, py + 4, 6, 3, 0, 0, Math.PI * 2);
      bctx.fill();

      bctx.fillStyle = THEME.world.postBody;
      bctx.beginPath();
      bctx.roundRect(px - 4.5, py - 14, 9, 17, 3.5);
      bctx.fill();

      bctx.fillStyle = THEME.world.postTop;
      bctx.beginPath();
      bctx.roundRect(px - 4.5, py - 14, 9, 6, 3);
      bctx.fill();

      bctx.fillStyle = field.accentColor;
      bctx.beginPath();
      bctx.arc(px, py - 11, 2.2, 0, Math.PI * 2);
      bctx.fill();
    };

    for (let x = fLeft; x <= fRight; x += 64) {
      if (Math.abs(x - midX) >= gateHalf - 4) {
        drawPost(x, fTop);
        drawPost(x, fBot);
      }
    }
    for (let y = fTop; y <= fBot; y += 64) {
      if (Math.abs(y - midY) >= gateHalf - 4) {
        drawPost(fLeft, y);
        drawPost(fRight, y);
      }
    }
    drawPost(midX - gateHalf, fTop);
    drawPost(midX + gateHalf, fTop);
    drawPost(midX - gateHalf, fBot);
    drawPost(midX + gateHalf, fBot);
    drawPost(fLeft, midY - gateHalf);
    drawPost(fLeft, midY + gateHalf);
    drawPost(fRight, midY - gateHalf);
    drawPost(fRight, midY + gateHalf);

    if (field.landmark === 'webs') {
      bctx.strokeStyle = THEME.world.spiderWeb;
      bctx.lineWidth = 1.8;
      for (const [wx, wy, sxDir, syDir] of [
        [fLeft + 4, fTop + 4, 1, 1],
        [fRight - 4, fTop + 4, -1, 1],
        [fLeft + 4, fBot - 4, 1, -1],
        [fRight - 4, fBot - 4, -1, -1],
      ] as const) {
        bctx.beginPath();
        bctx.moveTo(wx, wy);
        bctx.lineTo(wx + 34 * sxDir, wy + 12 * syDir);
        bctx.moveTo(wx, wy);
        bctx.lineTo(wx + 12 * sxDir, wy + 34 * syDir);
        bctx.stroke();
      }
    }
  }

  return bgCanvas;
}

export function drawFieldGatesSignsAndLandmarks(
  ctx: CanvasRenderingContext2D,
  save: GameSaveState,
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
) {
  ctx.save();
  for (const field of FIELDS) {
    const fLeft = field.cx - field.halfW;
    const fRight = field.cx + field.halfW;
    const fTop = field.cy - field.halfH;
    const fBot = field.cy + field.halfH;
    if (
      fRight < viewMinX - 180 ||
      fLeft > viewMaxX + 180 ||
      fBot < viewMinY - 180 ||
      fTop > viewMaxY + 180
    ) {
      continue;
    }

    // Smooth plastic Landmarks (zero dark outlines, soft ground shadows)
    if (field.landmark === 'stump') {
      const sx = field.cx;
      const sy = fTop - 42;
      ctx.fillStyle = THEME.world.stumpShadow;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 16, 56, 19, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.world.stumpBark;
      ctx.beginPath();
      ctx.roundRect(sx - 40, sy - 26, 80, 40, 12);
      ctx.fill();

      ctx.fillStyle = THEME.world.stumpTop;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 24, 40, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = THEME.world.stumpRing;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 24, 24, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (field.landmark === 'pine') {
      for (const [px, py] of [
        [fLeft - 38, fTop - 24],
        [fRight + 38, fTop - 24],
        [fLeft - 38, fBot + 24],
        [fRight + 38, fBot + 24],
      ] as const) {
        ctx.fillStyle = THEME.world.pineShadow;
        ctx.beginPath();
        ctx.ellipse(px, py + 14, 26, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = THEME.world.pineTrunk;
        ctx.beginPath();
        ctx.roundRect(px - 6, py - 4, 12, 18, 4);
        ctx.fill();

        ctx.fillStyle = THEME.world.pineFoliage;
        ctx.beginPath();
        ctx.moveTo(px - 27, py - 2);
        ctx.lineTo(px, py - 52);
        ctx.lineTo(px + 27, py - 2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = THEME.world.pineFoliageLight;
        ctx.beginPath();
        ctx.moveTo(px - 19, py - 18);
        ctx.lineTo(px, py - 52);
        ctx.lineTo(px + 19, py - 18);
        ctx.closePath();
        ctx.fill();
      }
    } else if (field.landmark === 'mountain') {
      for (const [mx, my] of [
        [fLeft - 42, fTop - 20],
        [fRight + 42, fTop - 20],
        [field.cx, fTop - 44],
      ] as const) {
        ctx.fillStyle = THEME.world.mountainShadow;
        ctx.beginPath();
        ctx.ellipse(mx, my + 12, 38, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = THEME.world.mountainRock;
        ctx.beginPath();
        ctx.moveTo(mx - 36, my + 10);
        ctx.lineTo(mx, my - 42);
        ctx.lineTo(mx + 36, my + 10);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = THEME.world.mountainRockLight;
        ctx.beginPath();
        ctx.moveTo(mx - 36, my + 10);
        ctx.lineTo(mx, my - 42);
        ctx.lineTo(mx, my + 10);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = THEME.world.mountainSnow;
        ctx.beginPath();
        ctx.moveTo(mx - 13, my - 22);
        ctx.lineTo(mx, my - 42);
        ctx.lineTo(mx + 13, my - 22);
        ctx.closePath();
        ctx.fill();
      }
    } else if (field.landmark === 'cactus') {
      for (const [cxPos, cyPos] of [
        [fLeft - 34, fTop - 16],
        [fRight + 34, fTop - 16],
        [fLeft - 34, fBot + 16],
        [fRight + 34, fBot + 16],
      ] as const) {
        ctx.fillStyle = THEME.world.pineShadow;
        ctx.beginPath();
        ctx.ellipse(cxPos, cyPos + 12, 20, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = THEME.world.cactusBody;
        ctx.beginPath();
        ctx.roundRect(cxPos - 7, cyPos - 34, 14, 46, 7);
        ctx.roundRect(cxPos - 18, cyPos - 22, 12, 8, 4);
        ctx.roundRect(cxPos - 18, cyPos - 30, 8, 14, 4);
        ctx.roundRect(cxPos + 6, cyPos - 18, 12, 8, 4);
        ctx.roundRect(cxPos + 10, cyPos - 28, 8, 16, 4);
        ctx.fill();

        ctx.fillStyle = THEME.world.cactusHighlight;
        ctx.beginPath();
        ctx.roundRect(cxPos - 3, cyPos - 31, 4, 38, 2);
        ctx.fill();

        ctx.fillStyle = THEME.world.cactusBloom;
        ctx.beginPath();
        ctx.arc(cxPos, cyPos - 36, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (field.landmark === 'coconut') {
      for (const [px, py] of [
        [fLeft - 36, fTop - 16],
        [fRight + 36, fTop - 16],
        [fLeft - 36, fBot + 20],
        [fRight + 36, fBot + 20],
      ] as const) {
        ctx.fillStyle = THEME.world.pineShadow;
        ctx.beginPath();
        ctx.ellipse(px, py + 14, 24, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = THEME.world.coconutTrunk;
        ctx.beginPath();
        ctx.roundRect(px - 5, py - 24, 10, 38, 5);
        ctx.fill();

        ctx.fillStyle = THEME.world.coconutFrond;
        for (let f = 0; f < 5; f++) {
          const ang = (f / 5) * Math.PI * 2 - 0.3;
          ctx.beginPath();
          ctx.ellipse(
            px + Math.cos(ang) * 16,
            py - 26 + Math.sin(ang) * 9,
            18,
            6.5,
            ang,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        ctx.fillStyle = THEME.world.coconutFruit;
        ctx.beginPath();
        ctx.arc(px - 5, py - 20, 4.2, 0, Math.PI * 2);
        ctx.arc(px + 5, py - 19, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (field.landmark === 'pepper') {
      for (const [px, py] of [
        [fLeft - 34, fTop - 18],
        [fRight + 34, fTop - 18],
        [fLeft - 34, fBot + 18],
        [fRight + 34, fBot + 18],
      ] as const) {
        ctx.fillStyle = THEME.world.pineShadow;
        ctx.beginPath();
        ctx.ellipse(px, py + 11, 22, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = THEME.world.pepperBush;
        ctx.beginPath();
        ctx.arc(px - 7, py - 2, 11, 0, Math.PI * 2);
        ctx.arc(px + 7, py - 2, 11, 0, Math.PI * 2);
        ctx.arc(px, py - 10, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = THEME.world.pepperPod;
        ctx.beginPath();
        ctx.ellipse(px - 6, py - 4, 4, 7.5, 0.25, 0, Math.PI * 2);
        ctx.ellipse(px + 5, py - 6, 4, 7.5, -0.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = THEME.world.pepperPodHot;
        ctx.beginPath();
        ctx.ellipse(px, py - 12, 3.5, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Compute gate center based on gateSide
    let gx = field.cx;
    let gy = fBot + 14;
    let isHoriz = true;
    if (field.gateSide === 'north') {
      gx = field.cx;
      gy = fTop - 14;
      isHoriz = true;
    } else if (field.gateSide === 'south') {
      gx = field.cx;
      gy = fBot + 14;
      isHoriz = true;
    } else if (field.gateSide === 'west') {
      gx = fLeft - 14;
      gy = field.cy;
      isHoriz = false;
    } else {
      gx = fRight + 14;
      gy = field.cy;
      isHoriz = false;
    }

    const open = isFieldGateOpen(save, field.requiredBees);

    // Light plastic signpost (zero dark outline)
    const signX = isHoriz ? gx - 118 : gx + (field.gateSide === 'west' ? -62 : 62);
    const signY = isHoriz ? gy + (field.gateSide === 'north' ? -14 : 16) : gy - 58;

    ctx.fillStyle = THEME.world.signShadow;
    ctx.beginPath();
    ctx.ellipse(signX, signY + 11, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = THEME.world.signPost;
    ctx.beginPath();
    ctx.roundRect(signX - 3.5, signY - 6, 7, 17, 2.5);
    ctx.fill();

    ctx.fillStyle = THEME.world.signPlaqueBorder;
    ctx.beginPath();
    ctx.roundRect(signX - 75, signY - 32, 150, 27, 9);
    ctx.fill();

    ctx.fillStyle = THEME.world.signPlaqueBg;
    ctx.beginPath();
    ctx.roundRect(signX - 72, signY - 29.5, 144, 22, 7);
    ctx.fill();

    ctx.fillStyle =
      field.dominantColor === 'mixed'
        ? THEME.world.mixedPollenDot
        : POLLEN_COLOR_META[field.dominantColor].softHex;
    ctx.beginPath();
    ctx.arc(signX - 60, signY - 18.5, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = THEME.world.signText;
    ctx.font = '800 10.5px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `${field.shortName} · ×${field.pollenMult.toFixed(1)}`,
      signX + 5,
      signY - 18.5,
    );

    if (!open) {
      ctx.save();
      ctx.translate(gx, gy);

      ctx.strokeStyle = 'rgba(20, 48, 18, 0.2)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (isHoriz) {
        ctx.moveTo(-54, -1);
        ctx.lineTo(54, -1);
      } else {
        ctx.moveTo(0, -51);
        ctx.lineTo(0, 57);
      }
      ctx.stroke();

      ctx.strokeStyle = THEME.world.gatePoleRed;
      ctx.lineWidth = 7;
      ctx.beginPath();
      if (isHoriz) {
        ctx.moveTo(-54, -4);
        ctx.lineTo(54, -4);
      } else {
        ctx.moveTo(0, -54);
        ctx.lineTo(0, 54);
      }
      ctx.stroke();

      ctx.setLineDash([12, 12]);
      ctx.strokeStyle = THEME.world.gatePoleWhite;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = THEME.world.gatePlaqueBorder;
      ctx.beginPath();
      ctx.roundRect(-67, -38, 134, 28, 9);
      ctx.fill();

      ctx.fillStyle = THEME.world.gatePlaqueBg;
      ctx.beginPath();
      ctx.roundRect(-64, -35.5, 128, 23, 7);
      ctx.fill();

      ctx.fillStyle = THEME.world.gatePlaqueText;
      ctx.font = '900 11px "Rubik", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Нужно ${field.requiredBees} пчёл`, 0, -24);

      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawDispensers(
  ctx: CanvasRenderingContext2D,
  save: GameSaveState,
  nearDispenserId: DispenserId | null,
  viewMinX?: number,
  viewMaxX?: number,
  viewMinY?: number,
  viewMaxY?: number,
) {
  const nowMs = Date.now();
  ctx.save();
  for (const disp of DISPENSERS) {
    if (
      viewMinX !== undefined &&
      viewMaxX !== undefined &&
      viewMinY !== undefined &&
      viewMaxY !== undefined &&
      (disp.x < viewMinX - 80 ||
        disp.x > viewMaxX + 80 ||
        disp.y < viewMinY - 80 ||
        disp.y > viewMaxY + 80)
    ) {
      continue;
    }
    const status = getDispenserStatus(save, disp.id, nowMs);
    const near = nearDispenserId === disp.id;

    ctx.save();
    ctx.translate(disp.x, disp.y);

    ctx.fillStyle = THEME.world.dispenserShadow;
    ctx.beginPath();
    ctx.ellipse(0, 16, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = status.ready ? THEME.world.dispenserReadyFill : THEME.world.dispenserIdleFill;
    ctx.strokeStyle = status.ready
      ? THEME.world.dispenserReadyStroke
      : near
        ? THEME.world.dispenserNearStroke
        : THEME.world.dispenserIdleStroke;
    ctx.lineWidth = near ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 14, 30, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = disp.color;
    ctx.beginPath();
    ctx.roundRect(-17, -23, 34, 34, 9);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.roundRect(-15, -22, 30, 10, 6);
    ctx.fill();

    ctx.fillStyle = disp.accentColor;
    ctx.beginPath();
    ctx.roundRect(-11, -17, 22, 12, 5);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    if (disp.id === 'glue_dispenser' || disp.id === 'blueberry_dispenser' || disp.id === 'strawberry_dispenser') {
      ctx.beginPath();
      ctx.arc(0, -11, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (disp.id === 'royal_jelly_dispenser') {
      ctx.beginPath();
      ctx.moveTo(-5, -9);
      ctx.lineTo(-3, -15);
      ctx.lineTo(0, -11);
      ctx.lineTo(3, -15);
      ctx.lineTo(5, -9);
      ctx.closePath();
      ctx.fill();
    } else if (
      disp.id === 'red_field_booster' ||
      disp.id === 'blue_field_booster' ||
      disp.id === 'mountain_field_booster' ||
      disp.id === 'field_booster'
    ) {
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(4.5, -11);
      ctx.lineTo(0, -6);
      ctx.lineTo(-4.5, -11);
      ctx.closePath();
      ctx.fill();
    }

    ctx.font = '800 10px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = THEME.world.hivePadTextStroke;
    ctx.lineWidth = 3;
    const label = status.ready
      ? `${disp.shortName} · ГОТОВО`
      : `${disp.shortName} (${Math.ceil(status.remainingSec / 60)}м)`;
    ctx.strokeText(label, 0, -30);
    ctx.fillStyle = status.ready ? THEME.world.dispenserReadyLabel : THEME.world.dispenserIdleLabel;
    ctx.fillText(label, 0, -30);

    ctx.restore();
  }
  ctx.restore();
}

export function drawCannons(
  ctx: CanvasRenderingContext2D,
  save: GameSaveState,
  nearCannonId: CannonId | null,
  elapsedSec: number,
  viewMinX?: number,
  viewMaxX?: number,
  viewMinY?: number,
  viewMaxY?: number,
) {
  ctx.save();
  for (const cannon of CANNONS) {
    if (
      viewMinX !== undefined &&
      viewMaxX !== undefined &&
      viewMinY !== undefined &&
      viewMaxY !== undefined &&
      (cannon.x < viewMinX - 110 ||
        cannon.x > viewMaxX + 110 ||
        cannon.y < viewMinY - 110 ||
        cannon.y > viewMaxY + 110)
    ) {
      continue;
    }

    const check = canUseCannon(save, cannon.id);
    const unlocked = check.ok;
    const near = nearCannonId === cannon.id;
    const targetField = FIELD_BY_ID[cannon.targetFieldId];
    const dirSign = targetField && targetField.cx < cannon.x ? -1 : 1;

    ctx.save();
    ctx.translate(cannon.x, cannon.y);

    // Base shadow & launch pad ring
    ctx.fillStyle = THEME.world.dispenserShadow;
    ctx.beginPath();
    ctx.ellipse(0, 18, 38, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    const pulse = near && unlocked ? 1 + Math.sin(elapsedSec * 6) * 0.06 : 1;
    ctx.fillStyle = unlocked ? `${cannon.color}2A` : 'rgba(100, 116, 139, 0.24)';
    ctx.strokeStyle = near
      ? '#FDE047'
      : unlocked
        ? cannon.color
        : '#94A3B8';
    ctx.lineWidth = near ? 3.4 : 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 14, 34 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wooden carriage base
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.roundRect(-22, -2, 44, 14, 6);
    ctx.fill();
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.roundRect(-19, -1, 38, 5, 3);
    ctx.fill();

    // Tilted 2.5D Roblox-plastic barrel pointing toward target
    ctx.save();
    ctx.translate(0, -6);
    ctx.scale(dirSign, 1);
    ctx.rotate(-0.56);

    // Main barrel body
    ctx.fillStyle = unlocked ? cannon.color : '#64748B';
    ctx.beginPath();
    ctx.roundRect(-14, -14, 42, 26, 11);
    ctx.fill();

    // Top specular gloss
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.roundRect(-10, -11, 34, 8, 5);
    ctx.fill();

    // Accent trim band
    ctx.fillStyle = unlocked ? cannon.accentColor : '#CBD5E1';
    ctx.beginPath();
    ctx.roundRect(-2, -14.5, 8, 27, 3);
    ctx.fill();

    // Muzzle rim + dark bore
    ctx.fillStyle = unlocked ? '#FACC15' : '#94A3B8';
    ctx.beginPath();
    ctx.roundRect(24, -15.5, 9, 29, 4);
    ctx.fill();

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(30, -1, 3.4, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Front wheel
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(-8, 12, 9, 0, Math.PI * 2);
    ctx.arc(10, 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(-8, 12, 3.6, 0, Math.PI * 2);
    ctx.arc(10, 12, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Label plaque above cannon
    const badgeText = unlocked
      ? near
        ? `${cannon.shortName} → ${targetField?.shortName ?? ''} [F]`
        : `${cannon.shortName} → ${targetField?.shortName ?? ''}`
      : `${cannon.shortName} · ${cannon.requiredBees} пч.`;

    ctx.font = '800 10.5px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = THEME.world.hivePadTextStroke;
    ctx.lineWidth = 3.2;
    ctx.strokeText(badgeText, 0, -40);
    ctx.fillStyle = unlocked ? (near ? '#FDE047' : '#FFFBEB') : '#FECDD3';
    ctx.fillText(badgeText, 0, -40);

    ctx.restore();
  }
  ctx.restore();
}

export function drawSprinklers(
  ctx: CanvasRenderingContext2D,
  placedSprinklers: PlacedSprinkler[],
  sprinklerAnimPhase: number,
  elapsedSec: number,
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
) {
  if (placedSprinklers.length === 0) return;
  ctx.save();
  for (const sp of placedSprinklers) {
    const def = SPRINKLER_BY_ID[sp.sprinklerId];
    if (!def) continue;
    if (
      sp.x + def.radius < viewMinX ||
      sp.x - def.radius > viewMaxX ||
      sp.y + def.radius < viewMinY ||
      sp.y - def.radius > viewMaxY
    ) {
      continue;
    }

    ctx.save();
    ctx.translate(sp.x, sp.y);

    ctx.strokeStyle = `${def.accentColor}66`;
    ctx.fillStyle = `${def.color}18`;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, def.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = def.accentColor;
    for (let k = 0; k < 4; k++) {
      const ang = sprinklerAnimPhase + (k * Math.PI) / 2;
      const r = 18 + ((elapsedSec * 45 + k * 22) % (def.radius * 0.68));
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * r, Math.sin(ang) * r, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = THEME.world.fieldShadow;
    ctx.beginPath();
    ctx.ellipse(0, 5, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(sprinklerAnimPhase);
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.roundRect(-14, -3.5, 28, 7, 3.5);
    ctx.fill();

    ctx.restore();
  }
  ctx.restore();
}

export function drawPlanters(
  ctx: CanvasRenderingContext2D,
  planters: PlanterSaveEntry[],
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
  elapsedSec: number,
) {
  if (planters.length === 0) return;
  ctx.save();
  for (const entry of planters) {
    const def = PLANTER_BY_ID[entry.planterId as PlanterId];
    const field = FIELD_BY_ID[entry.fieldId];
    if (!def || !field) continue;

    const px = entry.x ?? field.cx;
    const py = entry.y ?? field.cy;
    if (
      px < viewMinX - 80 ||
      px > viewMaxX + 80 ||
      py < viewMinY - 80 ||
      py > viewMaxY + 80
    ) {
      continue;
    }

    const dur = Math.max(1, entry.durationSec);
    const ratio = Math.max(0, Math.min(1, entry.progressSec / dur));
    const ready = ratio >= 1;
    const nectar = NECTAR_BY_ID[FIELD_NECTAR_MAP[entry.fieldId]];

    ctx.save();
    ctx.translate(px, py);

    if (ready) {
      const pulse = 26 + Math.sin(elapsedSec * 5) * 4;
      ctx.fillStyle = THEME.world.planterReadyGlow;
      ctx.beginPath();
      ctx.arc(0, -6, pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft ground shadow
    ctx.fillStyle = THEME.world.fieldShadow;
    ctx.beginPath();
    ctx.ellipse(0, 14, 21, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rounded plastic pot body
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.roundRect(-15, -4, 30, 18, 6);
    ctx.fill();

    // Pot rim
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.roundRect(-18, -9, 36, 8, 4);
    ctx.fill();

    // Soil oval
    ctx.fillStyle = THEME.world.planterSoil;
    ctx.beginPath();
    ctx.ellipse(0, -7, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sprout & blossom scaled by growth ratio
    const stemH = 10 + ratio * 18;
    ctx.strokeStyle = THEME.world.planterSprout;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, -8 - stemH);
    ctx.stroke();

    const leafScale = 0.55 + ratio * 0.55;
    ctx.fillStyle = THEME.world.planterSproutLeaf;
    ctx.beginPath();
    ctx.ellipse(-7 * leafScale, -12 - stemH * 0.45, 7 * leafScale, 3.8 * leafScale, -0.4, 0, Math.PI * 2);
    ctx.ellipse(7 * leafScale, -12 - stemH * 0.45, 7 * leafScale, 3.8 * leafScale, 0.4, 0, Math.PI * 2);
    ctx.fill();

    if (ratio >= 0.5) {
      const bloomR = 4.5 + ratio * 4;
      const sway = ready ? Math.sin(elapsedSec * 4.5) * 1.5 : 0;
      ctx.fillStyle = nectar?.color ?? def.accentColor;
      ctx.beginPath();
      ctx.arc(sway, -10 - stemH, bloomR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sway - 1.5, -11.5 - stemH, bloomR * 0.36, 0, Math.PI * 2);
      ctx.fill();
    }

    // Progress bar + label
    ctx.fillStyle = THEME.world.planterBarBg;
    ctx.beginPath();
    ctx.roundRect(-22, 18, 44, 6.5, 3);
    ctx.fill();

    ctx.fillStyle = ready ? THEME.world.planterBarReady : THEME.world.planterBarFill;
    const barW = Math.max(4, Math.round(40 * ratio));
    ctx.beginPath();
    ctx.roundRect(-20, 19.5, barW, 3.5, 2);
    ctx.fill();

    ctx.font = '800 9.5px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = THEME.world.hivePadTextStroke;
    ctx.lineWidth = 3;
    const label = ready ? 'ГОТОВО!' : `${Math.floor(ratio * 100)}%`;
    ctx.strokeText(label, 0, -18 - stemH);
    ctx.fillStyle = ready ? '#FEF08A' : '#FFFFFF';
    ctx.fillText(label, 0, -18 - stemH);

    ctx.restore();
  }
  ctx.restore();
}
