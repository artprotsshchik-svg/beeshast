import {
  BLENDER_RECIPE_BY_ID,
  BLENDER_STATION_POS,
  BOSSES,
  FIELD_BY_ID,
  FIELD_NECTAR_MAP,
  FIELDS,
  HIVE_PLAZA,
  NECTAR_BY_ID,
  PLANTER_BY_ID,
  POLLEN_COLOR_META,
  SPRINKLER_BY_ID,
  UNIFIED_ITEM_DEFS,
  WIND_SHRINE_POS,
  WORLD_HALF_SIZE,
} from '../catalog';
import {
  getNearestField,
  getWindShrineCooldownRemainingSec,
  isBlenderReady,
  isFieldGateOpen,
  isWindShrineUnlocked,
} from '../logic';
import { hash2D } from '../random';
import { CHUNK_SIZE, THEME, TILE_GRID } from '../theme';
import type {
  FieldDef,
  FieldId,
  GameSaveState,
  PlacedSprinkler,
  PlanterId,
  PlanterSaveEntry,
} from '../types';
import type { RoadRect } from './types';

export const ROAD_SEGMENTS: RoadRect[] = [
  // Central North-South Spine: Mountain Top (-3585) <-> Hive Plaza (-110) <-> Dandelion (610)
  { x1: -56, y1: -3595, x2: 56, y2: 622 },
  // Central East-West Spine: West Trunk (-945) <-> Hive Plaza <-> East Trunk (945)
  { x1: -950, y1: -160, x2: 950, y2: -50 },
  // West N-S Trunk Corridor
  { x1: -1000, y1: -2635, x2: -890, y2: 1750 },
  // Sunflower east gate <-> West Trunk
  { x1: -1250, y1: 395, x2: -890, y2: 505 },
  // Strawberry east gate <-> West Trunk
  { x1: -3010, y1: -805, x2: -890, y2: -695 },
  // Spider south gate <-> Strawberry-West road
  { x1: -1755, y1: -1130, x2: -1645, y2: -695 },
  // Commando Chick lair west of Spider Field
  { x1: -2760, y1: -1550, x2: -2190, y2: -1450 },
  // Pineapple east gate <-> West Trunk
  { x1: -3100, y1: 1445, x2: -890, y2: 1555 },
  // Coconut north gate loop around Pineapple Field
  { x1: -3205, y1: 2450, x2: -3095, y2: 3020 },
  { x1: -3205, y1: 2450, x2: -2590, y2: 2560 },
  { x1: -2700, y1: 1445, x2: -2590, y2: 2560 },
  // NW Plateau: Pumpkin / Cactus / Wind Shrine / Central Spine
  { x1: -3730, y1: -2635, x2: 56, y2: -2525 },
  { x1: -3730, y1: -2780, x2: -3620, y2: -2525 },
  { x1: -2080, y1: -2930, x2: -1970, y2: -2525 },
  // Wind Shrine plateau pass between Cactus & Mountain Top
  { x1: -1200, y1: -4100, x2: -1100, y2: -2525 },
  // East N-S Trunk Corridor
  { x1: 890, y1: -2635, x2: 1000, y2: 1750 },
  // Blue Flower west gate <-> East Trunk
  { x1: 890, y1: -580, x2: 1250, y2: -470 },
  // Mushroom west gate <-> East Trunk
  { x1: 890, y1: 795, x2: 1250, y2: 905 },
  // Rose avenue weaving between Blue Flower & Mushroom
  { x1: 890, y1: 70, x2: 2780, y2: 180 },
  { x1: 2670, y1: -480, x2: 2780, y2: 180 },
  { x1: 2670, y1: -480, x2: 3305, y2: -370 },
  // South Bear Clearing: Clover <-> King Beetle <-> Stump approach
  { x1: -1130, y1: 1640, x2: 2780, y2: 1750 },
  { x1: -1130, y1: 1640, x2: -1020, y2: 1930 },
  { x1: 645, y1: 1640, x2: 755, y2: 2300 },
  { x1: 2670, y1: 1640, x2: 2780, y2: 1955 },
  { x1: 2670, y1: 1845, x2: 3080, y2: 1955 },
  // Bamboo south gate <-> Pine Tree south gate corridor
  { x1: 890, y1: -1425, x2: 3705, y2: -1315 },
  { x1: 1645, y1: -1580, x2: 1755, y2: -1315 },
  { x1: 3595, y1: -2595, x2: 3705, y2: -1315 },
  // Pepper plateau avenue
  { x1: -56, y1: -2635, x2: 1000, y2: -2525 },
  { x1: 890, y1: -2950, x2: 1000, y2: -2525 },
  { x1: 890, y1: -2950, x2: 1955, y2: -2840 },
  { x1: 1845, y1: -3445, x2: 1955, y2: -2840 },
];

// Vivid, clean stylized lawn palettes per field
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

function isClearDecorSpot(wx: number, wy: number, wallInset: number): boolean {
  if (Math.abs(wx) >= wallInset - 40 || Math.abs(wy) >= wallInset - 40) {
    return false;
  }
  if (
    wx >= HIVE_PLAZA.cx - HIVE_PLAZA.halfW - 44 &&
    wx <= HIVE_PLAZA.cx + HIVE_PLAZA.halfW + 44 &&
    wy >= HIVE_PLAZA.cy - HIVE_PLAZA.halfH - 56 &&
    wy <= HIVE_PLAZA.cy + HIVE_PLAZA.halfH + 44
  ) {
    return false;
  }
  const dxWs = wx - WIND_SHRINE_POS.x;
  const dyWs = wy - WIND_SHRINE_POS.y;
  if (dxWs * dxWs + dyWs * dyWs < 148 * 148) {
    return false;
  }
  for (let i = 0; i < FIELDS.length; i++) {
    const f = FIELDS[i];
    if (
      wx >= f.cx - f.halfW - 82 &&
      wx <= f.cx + f.halfW + 82 &&
      wy >= f.cy - f.halfH - 82 &&
      wy <= f.cy + f.halfH + 82
    ) {
      return false;
    }
  }
  for (let i = 0; i < BOSSES.length; i++) {
    const b = BOSSES[i];
    if ((b.spawnMode ?? 'fixed') !== 'fixed') continue;
    const dx = wx - b.x;
    const dy = wy - b.y;
    if (dx * dx + dy * dy < 105 * 105) {
      return false;
    }
  }
  for (let i = 0; i < ROAD_SEGMENTS.length; i++) {
    const r = ROAD_SEGMENTS[i];
    if (wx >= r.x1 - 26 && wx <= r.x2 + 26 && wy >= r.y1 - 26 && wy <= r.y2 + 26) {
      return false;
    }
  }
  return true;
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
      const checker = ((cx * TILE_GRID + tx + cy * TILE_GRID + ty) & 1) === 0;
      bctx.fillStyle = getSurroundingLawnTile(near, checker);
      bctx.fillRect(tx * tileSz, ty * tileSz, tileSz, tileSz);
    }
  }

  // Smooth rounded cobblestone paths with sculpted flagstones
  for (const road of ROAD_SEGMENTS) {
    if (
      road.x2 < baseX - 18 ||
      road.x1 > baseX + CHUNK_SIZE + 18 ||
      road.y2 < baseY - 18 ||
      road.y1 > baseY + CHUNK_SIZE + 18
    ) {
      continue;
    }
    const rx = road.x1 - baseX;
    const ry = road.y1 - baseY;
    const rw = road.x2 - road.x1;
    const rh = road.y2 - road.y1;

    bctx.fillStyle = THEME.world.roadShadow;
    bctx.beginPath();
    bctx.roundRect(rx - 5, ry - 2, rw + 10, rh + 9, 14);
    bctx.fill();

    bctx.fillStyle = THEME.world.roadCobble;
    bctx.beginPath();
    bctx.roundRect(rx, ry, rw, rh, 12);
    bctx.fill();

    bctx.fillStyle = THEME.world.roadHighlight;
    bctx.beginPath();
    bctx.roundRect(rx + 8, ry + 8, Math.max(4, rw - 16), Math.max(4, rh - 16), 8);
    bctx.fill();

    // Flagstone pavers inside road strip
    bctx.save();
    bctx.beginPath();
    bctx.roundRect(rx + 6, ry + 6, Math.max(4, rw - 12), Math.max(4, rh - 12), 8);
    bctx.clip();
    bctx.fillStyle = 'rgba(212, 195, 157, 0.42)';
    const stepX = 56;
    const stepY = 56;
    const gx0 = Math.floor(Math.max(road.x1, baseX) / stepX) * stepX;
    const gy0 = Math.floor(Math.max(road.y1, baseY) / stepY) * stepY;
    const gx1 = Math.min(road.x2, baseX + CHUNK_SIZE);
    const gy1 = Math.min(road.y2, baseY + CHUNK_SIZE);
    for (let gy = gy0; gy <= gy1; gy += stepY) {
      const rowIdx = Math.round(gy / stepY);
      const stagger = (rowIdx & 1) * 26;
      for (let gx = gx0 - stepX; gx <= gx1 + stepX; gx += stepX) {
        if (((gx / stepX + rowIdx) & 1) === 0) continue;
        bctx.beginPath();
        bctx.roundRect(gx + stagger - baseX + 4, gy - baseY + 4, 42, 36, 7);
        bctx.fill();
      }
    }
    bctx.restore();
  }

  // Outer Park Hedge Wall around 10800x10800 map edge with leafy scallops
  const wallInset = WORLD_HALF_SIZE - 56;
  bctx.fillStyle = THEME.world.outerWall;
  if (baseX < -wallInset) {
    const w = Math.min(CHUNK_SIZE, -wallInset - baseX);
    bctx.fillRect(0, 0, w, CHUNK_SIZE);
    bctx.fillStyle = THEME.world.outerWallTop;
    bctx.fillRect(Math.max(0, w - 12), 0, 12, CHUNK_SIZE);
    for (let y = 18; y < CHUNK_SIZE; y += 36) {
      bctx.beginPath();
      bctx.arc(Math.max(0, w - 8), y, 12, 0, Math.PI * 2);
      bctx.fill();
    }
  }
  if (baseX + CHUNK_SIZE > wallInset) {
    const sx = Math.max(0, wallInset - baseX);
    bctx.fillStyle = THEME.world.outerWall;
    bctx.fillRect(sx, 0, CHUNK_SIZE - sx, CHUNK_SIZE);
    bctx.fillStyle = THEME.world.outerWallTop;
    bctx.fillRect(sx, 0, 12, CHUNK_SIZE);
    for (let y = 18; y < CHUNK_SIZE; y += 36) {
      bctx.beginPath();
      bctx.arc(sx + 8, y, 12, 0, Math.PI * 2);
      bctx.fill();
    }
  }
  if (baseY < -wallInset) {
    const h = Math.min(CHUNK_SIZE, -wallInset - baseY);
    bctx.fillStyle = THEME.world.outerWall;
    bctx.fillRect(0, 0, CHUNK_SIZE, h);
    bctx.fillStyle = THEME.world.outerWallTop;
    bctx.fillRect(0, Math.max(0, h - 12), CHUNK_SIZE, 12);
    for (let x = 18; x < CHUNK_SIZE; x += 36) {
      bctx.beginPath();
      bctx.arc(x, Math.max(0, h - 8), 12, 0, Math.PI * 2);
      bctx.fill();
    }
  }
  if (baseY + CHUNK_SIZE > wallInset) {
    const sy = Math.max(0, wallInset - baseY);
    bctx.fillStyle = THEME.world.outerWall;
    bctx.fillRect(0, sy, CHUNK_SIZE, CHUNK_SIZE - sy);
    bctx.fillStyle = THEME.world.outerWallTop;
    bctx.fillRect(0, sy, CHUNK_SIZE, 12);
    for (let x = 18; x < CHUNK_SIZE; x += 36) {
      bctx.beginPath();
      bctx.arc(x, sy + 8, 12, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  // Central Hive Plaza Terrace (carved limestone courtyard with honey-hex medallion)
  const plazaX = HIVE_PLAZA.cx - HIVE_PLAZA.halfW - baseX;
  const plazaY = HIVE_PLAZA.cy - HIVE_PLAZA.halfH - baseY;
  const plazaW = HIVE_PLAZA.halfW * 2;
  const plazaH = HIVE_PLAZA.halfH * 2;
  if (
    plazaX + plazaW >= -36 &&
    plazaX <= CHUNK_SIZE + 36 &&
    plazaY + plazaH >= -36 &&
    plazaY <= CHUNK_SIZE + 36
  ) {
    bctx.fillStyle = THEME.world.plazaShadow;
    bctx.beginPath();
    bctx.roundRect(plazaX - 6, plazaY + 16, plazaW + 12, plazaH + 10, 32);
    bctx.fill();

    bctx.fillStyle = THEME.world.plazaSkirt;
    bctx.beginPath();
    bctx.roundRect(plazaX, plazaY + 12, plazaW, plazaH, 28);
    bctx.fill();

    bctx.fillStyle = THEME.world.plazaSurface;
    bctx.beginPath();
    bctx.roundRect(plazaX, plazaY, plazaW, plazaH, 28);
    bctx.fill();

    bctx.fillStyle = THEME.world.plazaTrim;
    bctx.beginPath();
    bctx.roundRect(plazaX + 14, plazaY + 14, plazaW - 28, plazaH - 28, 22);
    bctx.fill();

    // Subtle limestone paving grid on plaza
    bctx.save();
    bctx.beginPath();
    bctx.roundRect(plazaX + 14, plazaY + 14, plazaW - 28, plazaH - 28, 22);
    bctx.clip();
    bctx.strokeStyle = 'rgba(212, 195, 157, 0.34)';
    bctx.lineWidth = 2;
    for (let px = -HIVE_PLAZA.halfW; px <= HIVE_PLAZA.halfW; px += 90) {
      const lx = HIVE_PLAZA.cx + px - baseX;
      bctx.beginPath();
      bctx.moveTo(lx, plazaY);
      bctx.lineTo(lx, plazaY + plazaH);
      bctx.stroke();
    }
    for (let py = -HIVE_PLAZA.halfH; py <= HIVE_PLAZA.halfH; py += 75) {
      const ly = HIVE_PLAZA.cy + py - baseY;
      bctx.beginPath();
      bctx.moveTo(plazaX, ly);
      bctx.lineTo(plazaX + plazaW, ly);
      bctx.stroke();
    }

    // Center hexagonal mosaic inlay under the convert pad
    const padLocalX = HIVE_PLAZA.padX - baseX;
    const padLocalY = HIVE_PLAZA.padY - baseY;
    bctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
    bctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const hx = padLocalX + Math.cos(a) * 145;
      const hy = padLocalY + Math.sin(a) * 84;
      if (i === 0) bctx.moveTo(hx, hy);
      else bctx.lineTo(hx, hy);
    }
    bctx.closePath();
    bctx.fill();
    bctx.restore();

    // Ornamental stone corner bollards on plaza
    for (const [bx, by] of [
      [plazaX + 26, plazaY + 26],
      [plazaX + plazaW - 26, plazaY + 26],
      [plazaX + 26, plazaY + plazaH - 26],
      [plazaX + plazaW - 26, plazaY + plazaH - 26],
    ] as const) {
      bctx.fillStyle = THEME.world.plazaSkirt;
      bctx.beginPath();
      bctx.arc(bx, by + 3, 12, 0, Math.PI * 2);
      bctx.fill();
      bctx.fillStyle = THEME.world.plazaSurface;
      bctx.beginPath();
      bctx.arc(bx, by, 10, 0, Math.PI * 2);
      bctx.fill();
      bctx.fillStyle = THEME.world.plazaStepsLight;
      bctx.beginPath();
      bctx.arc(bx, by, 5, 0, Math.PI * 2);
      bctx.fill();
    }

    // Warm steps leading south toward Dandelion Field & north toward Mountain Top
    bctx.fillStyle = THEME.world.plazaSteps;
    bctx.beginPath();
    bctx.roundRect(-64 - baseX, plazaY + plazaH - 12, 128, 26, 9);
    bctx.roundRect(-64 - baseX, plazaY - 12, 128, 22, 9);
    bctx.fill();

    bctx.fillStyle = THEME.world.plazaStepsLight;
    bctx.beginPath();
    bctx.roundRect(-58 - baseX, plazaY + plazaH - 12, 116, 12, 6);
    bctx.roundRect(-58 - baseX, plazaY - 10, 116, 10, 5);
    bctx.fill();
  }

  // Wind Shrine Stone Dais Footprint in background terrain
  const wsX = WIND_SHRINE_POS.x - baseX;
  const wsY = WIND_SHRINE_POS.y - baseY;
  if (wsX >= -180 && wsX <= CHUNK_SIZE + 180 && wsY >= -180 && wsY <= CHUNK_SIZE + 180) {
    bctx.fillStyle = THEME.world.windShrineShadow;
    bctx.beginPath();
    bctx.ellipse(wsX, wsY + 18, 126, 78, 0, 0, Math.PI * 2);
    bctx.fill();

    bctx.fillStyle = THEME.world.windShrineMarbleShade;
    bctx.beginPath();
    bctx.ellipse(wsX, wsY + 12, 116, 70, 0, 0, Math.PI * 2);
    bctx.fill();

    bctx.fillStyle = THEME.world.windShrineMarble;
    bctx.beginPath();
    bctx.ellipse(wsX, wsY + 4, 112, 66, 0, 0, Math.PI * 2);
    bctx.fill();
  }

  // Bright, Smooth Striped Lawns for Fields with beveled curbs & sturdy double-rail fences
  for (const field of FIELDS) {
    const rx = field.cx - field.halfW - baseX;
    const ry = field.cy - field.halfH - baseY;
    const rw = field.halfW * 2;
    const rh = field.halfH * 2;
    if (
      rx + rw < -48 ||
      rx > CHUNK_SIZE + 48 ||
      ry + rh < -48 ||
      ry > CHUNK_SIZE + 48
    ) {
      continue;
    }

    // Soft ambient lawn drop shadow
    bctx.fillStyle = THEME.world.fieldShadow;
    bctx.beginPath();
    bctx.roundRect(rx - 18, ry - 4, rw + 36, rh + 28, 26);
    bctx.fill();

    // Sculpted timber/stone curb
    bctx.fillStyle =
      field.id === 'mountain_top' ? THEME.world.curbMountain : THEME.world.curbTimber;
    bctx.beginPath();
    bctx.roundRect(rx - 12, ry - 1, rw + 24, rh + 17, 20);
    bctx.fill();

    bctx.fillStyle =
      field.id === 'mountain_top' ? THEME.world.curbMountainTop : THEME.world.curbTimberTop;
    bctx.beginPath();
    bctx.roundRect(rx - 12, ry - 9, rw + 24, rh + 17, 20);
    bctx.fill();

    // Bright clipped field lawn with crisp stripes (or baked alpine relief for mountain_top)
    const palette = FIELD_LAWN_THEME[field.id];
    bctx.save();
    bctx.beginPath();
    bctx.roundRect(rx - 4, ry - 4, rw + 8, rh + 8, 15);
    bctx.clip();

    if (field.id === 'mountain_top') {
      // Elevation gradient: meadow grass (south gate) -> slate rock -> alpine snow (north summit)
      const mtnGrad = bctx.createLinearGradient(0, ry, 0, ry + rh);
      mtnGrad.addColorStop(0.0, '#E2ECF5');
      mtnGrad.addColorStop(0.24, '#C8D8E6');
      mtnGrad.addColorStop(0.38, '#879CB0');
      mtnGrad.addColorStop(0.64, '#6E8594');
      mtnGrad.addColorStop(0.76, '#5D8A63');
      mtnGrad.addColorStop(1.0, '#4D8E52');
      bctx.fillStyle = mtnGrad;
      bctx.fillRect(rx - 5, ry - 5, rw + 10, rh + 10);

      // Subtle vertical turf/snow stripes
      bctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      const stripeW = 54;
      const startStripe = Math.floor((field.cx - field.halfW) / stripeW) * stripeW;
      for (let sxWorld = startStripe; sxWorld < field.cx + field.halfW + stripeW; sxWorld += stripeW * 2) {
        const localX = sxWorld - baseX;
        bctx.fillRect(localX, ry - 5, stripeW, rh + 10);
      }

      // Deterministic snow patches across upper & middle terraces
      for (let sy = 0; sy < 11; sy++) {
        for (let sx = 0; sx < 14; sx++) {
          const r = hash2D(sx * 31 + 17, sy * 47 + 91);
          const elevationFrac = 1 - sy / 10; // 1 at top, 0 at bottom
          if (r > 0.25 + elevationFrac * 0.55) continue;
          const px = rx + 65 + ((sx + 0.35 * hash2D(sx + 5, sy * 11)) / 14) * (rw - 130);
          const py = ry + 45 + ((sy + 0.3 * hash2D(sx * 13, sy + 7)) / 11) * (rh * 0.78);
          const radX = 24 + hash2D(sx * 19, sy * 23) * (26 + elevationFrac * 24);
          const radY = radX * 0.48;
          bctx.fillStyle = elevationFrac > 0.55 ? 'rgba(248, 250, 252, 0.72)' : 'rgba(241, 245, 249, 0.45)';
          bctx.beginPath();
          bctx.ellipse(px, py, radX, radY, (r - 0.5) * 0.5, 0, Math.PI * 2);
          bctx.fill();
        }
      }

      // 3 Terraced retaining walls with trail pass gaps
      const mCx = field.cx - baseX;
      const terraces: Array<{ yFrac: number; gateXOffset: number; snowCap: boolean }> = [
        { yFrac: 0.68, gateXOffset: 110, snowCap: false },
        { yFrac: 0.38, gateXOffset: -115, snowCap: true },
        { yFrac: 0.16, gateXOffset: 55, snowCap: true },
      ];
      for (let t = 0; t < terraces.length; t++) {
        const ter = terraces[t];
        const ty = ry + rh * ter.yFrac;
        const passX = mCx + ter.gateXOffset;
        const passHalf = 66;
        const segments: Array<[number, number]> = [
          [rx - 8, passX - passHalf],
          [passX + passHalf, rx + rw + 8],
        ];
        for (const [segStart, segEnd] of segments) {
          if (segEnd <= segStart) continue;
          const sw = segEnd - segStart;
          // Retaining wall drop shadow
          bctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
          bctx.beginPath();
          bctx.roundRect(segStart, ty + 6, sw, 18, 6);
          bctx.fill();
          // Retaining stone wall body
          bctx.fillStyle = '#475569';
          bctx.beginPath();
          bctx.roundRect(segStart, ty - 6, sw, 20, 5);
          bctx.fill();
          // Coping rim
          bctx.fillStyle = ter.snowCap ? '#E2E8F0' : '#94A3B8';
          bctx.beginPath();
          bctx.roundRect(segStart, ty - 8, sw, 7, 3);
          bctx.fill();
          // Stone masonry seams
          bctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
          bctx.lineWidth = 1.5;
          const startBlock = Math.floor((segStart + baseX) / 48) * 48 - baseX;
          for (let bx = startBlock; bx < segEnd; bx += 48) {
            if (bx <= segStart + 8 || bx >= segEnd - 8) continue;
            bctx.beginPath();
            bctx.moveTo(bx, ty - 1);
            bctx.lineTo(bx, ty + 13);
            bctx.stroke();
          }
        }
        // Stone stair steps across the pass gap
        bctx.fillStyle = '#64748B';
        for (let step = 0; step < 3; step++) {
          bctx.beginPath();
          bctx.roundRect(passX - 42, ty - 8 + step * 8, 84, 7, 3);
          bctx.fill();
          bctx.fillStyle = '#CBD5E1';
          bctx.fillRect(passX - 38, ty - 7 + step * 8, 76, 3);
          bctx.fillStyle = '#64748B';
        }
      }

      // Winding mountain trail from south gate to summit
      const drawTrailPath = () => {
        bctx.beginPath();
        bctx.moveTo(mCx, ry + rh + 10);
        bctx.bezierCurveTo(
          mCx + 280,
          ry + rh * 0.85,
          mCx + 210,
          ry + rh * 0.72,
          mCx + 110,
          ry + rh * 0.68,
        );
        bctx.bezierCurveTo(
          mCx - 60,
          ry + rh * 0.58,
          mCx - 340,
          ry + rh * 0.48,
          mCx - 115,
          ry + rh * 0.38,
        );
        bctx.bezierCurveTo(
          mCx + 95,
          ry + rh * 0.30,
          mCx + 230,
          ry + rh * 0.22,
          mCx + 55,
          ry + rh * 0.16,
        );
        bctx.quadraticCurveTo(mCx - 10, ry + rh * 0.11, mCx, ry + 112);
      };
      bctx.save();
      bctx.lineCap = 'round';
      bctx.lineJoin = 'round';
      bctx.strokeStyle = 'rgba(30, 41, 59, 0.32)';
      bctx.lineWidth = 56;
      drawTrailPath();
      bctx.stroke();

      bctx.strokeStyle = '#94A3B8';
      bctx.lineWidth = 46;
      drawTrailPath();
      bctx.stroke();

      bctx.strokeStyle = '#CBD5E1';
      bctx.lineWidth = 34;
      drawTrailPath();
      bctx.stroke();

      bctx.strokeStyle = '#E2E8F0';
      bctx.setLineDash([14, 16]);
      bctx.lineWidth = 18;
      drawTrailPath();
      bctx.stroke();
      bctx.setLineDash([]);
      bctx.restore();

      // Rocky crags & snow ridges along west, east, and north edges
      const drawRidgeCrag = (cxLocal: number, cyLocal: number, size: number, snowy: boolean) => {
        bctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        bctx.beginPath();
        bctx.ellipse(cxLocal, cyLocal + size * 0.38, size * 1.05, size * 0.42, 0, 0, Math.PI * 2);
        bctx.fill();

        bctx.fillStyle = '#475569';
        bctx.strokeStyle = '#1E293B';
        bctx.lineWidth = 1.6;
        bctx.beginPath();
        bctx.moveTo(cxLocal - size, cyLocal + size * 0.35);
        bctx.lineTo(cxLocal - size * 0.35, cyLocal - size * 0.72);
        bctx.lineTo(cxLocal + size * 0.15, cyLocal - size * 0.48);
        bctx.lineTo(cxLocal + size * 0.95, cyLocal + size * 0.35);
        bctx.closePath();
        bctx.fill();
        bctx.stroke();

        bctx.fillStyle = '#64748B';
        bctx.beginPath();
        bctx.moveTo(cxLocal - size * 0.92, cyLocal + size * 0.32);
        bctx.lineTo(cxLocal - size * 0.35, cyLocal - size * 0.68);
        bctx.lineTo(cxLocal - size * 0.05, cyLocal + size * 0.32);
        bctx.closePath();
        bctx.fill();

        if (snowy) {
          bctx.fillStyle = '#F8FAFC';
          bctx.beginPath();
          bctx.moveTo(cxLocal - size * 0.62, cyLocal - size * 0.24);
          bctx.lineTo(cxLocal - size * 0.35, cyLocal - size * 0.72);
          bctx.lineTo(cxLocal + size * 0.02, cyLocal - size * 0.30);
          bctx.lineTo(cxLocal - size * 0.25, cyLocal - size * 0.16);
          bctx.closePath();
          bctx.fill();
        }
      };

      for (let i = 0; i < 12; i++) {
        const yOff = ry + 65 + i * 108;
        const snowy = i < 7;
        const sizeL = 22 + hash2D(i * 17, 101) * 14;
        const sizeR = 22 + hash2D(i * 23, 202) * 14;
        drawRidgeCrag(rx + 20, yOff, sizeL, snowy);
        drawRidgeCrag(rx + rw - 20, yOff, sizeR, snowy);
      }
      for (let i = 0; i < 14; i++) {
        const xOff = rx + 85 + i * 140;
        const sizeN = 24 + hash2D(i * 31, 303) * 14;
        drawRidgeCrag(xOff, ry + 26, sizeN, true);
      }

      // Summit cairn & flag at the peak
      const fx = mCx;
      const fy = ry + 88;
      bctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
      bctx.beginPath();
      bctx.ellipse(fx, fy + 16, 36, 14, 0, 0, Math.PI * 2);
      bctx.fill();

      bctx.fillStyle = '#64748B';
      bctx.strokeStyle = '#1E293B';
      bctx.lineWidth = 1.8;
      bctx.beginPath();
      bctx.ellipse(fx, fy + 8, 28, 13, 0, 0, Math.PI * 2);
      bctx.fill();
      bctx.stroke();

      bctx.fillStyle = '#CBD5E1';
      bctx.beginPath();
      bctx.ellipse(fx, fy + 3, 20, 9, 0, 0, Math.PI * 2);
      bctx.fill();
      bctx.stroke();

      // Flagpole + fluttering red/gold summit pennant
      bctx.strokeStyle = '#1E293B';
      bctx.lineWidth = 5;
      bctx.beginPath();
      bctx.moveTo(fx, fy + 2);
      bctx.lineTo(fx, fy - 48);
      bctx.stroke();
      bctx.strokeStyle = '#F8FAFC';
      bctx.lineWidth = 2.6;
      bctx.beginPath();
      bctx.moveTo(fx, fy + 2);
      bctx.lineTo(fx, fy - 48);
      bctx.stroke();

      bctx.fillStyle = '#E11D48';
      bctx.strokeStyle = '#881337';
      bctx.lineWidth = 1.6;
      bctx.beginPath();
      bctx.moveTo(fx + 2, fy - 46);
      bctx.quadraticCurveTo(fx + 22, fy - 52, fx + 44, fy - 38);
      bctx.quadraticCurveTo(fx + 22, fy - 28, fx + 2, fy - 26);
      bctx.closePath();
      bctx.fill();
      bctx.stroke();

      bctx.fillStyle = '#FACC15';
      bctx.beginPath();
      bctx.arc(fx + 14, fy - 37, 4.2, 0, Math.PI * 2);
      bctx.fill();
      bctx.beginPath();
      bctx.arc(fx, fy - 50, 4.4, 0, Math.PI * 2);
      bctx.fill();
    } else {
      bctx.fillStyle = palette.a;
      bctx.fillRect(rx - 5, ry - 5, rw + 10, rh + 10);

      bctx.fillStyle = palette.b;
      const stripeW = 54;
      const startStripe = Math.floor((field.cx - field.halfW) / stripeW) * stripeW;
      for (let sxWorld = startStripe; sxWorld < field.cx + field.halfW + stripeW; sxWorld += stripeW * 2) {
        const localX = sxWorld - baseX;
        bctx.fillRect(localX, ry - 5, stripeW, rh + 10);
      }
    }

    // Gentle top highlight sheen across lawn edge
    bctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    bctx.fillRect(rx - 5, ry - 5, rw + 10, 15);
    bctx.restore();

    // Clean perimeter fence with double rails & capped posts
    const fTop = ry - 13;
    const fBot = ry + rh + 13;
    const fLeft = rx - 13;
    const fRight = rx + rw + 13;
    const gateHalf = 56;
    const midX = rx + rw * 0.5;
    const midY = ry + rh * 0.5;

    const railColor =
      field.id === 'mountain_top'
        ? THEME.world.railMountain
        : field.id === 'pine_tree'
          ? THEME.world.railPine
          : THEME.world.railDefault;

    const drawRail = (x1: number, y1: number, x2: number, y2: number) => {
      bctx.strokeStyle = 'rgba(20, 48, 18, 0.18)';
      bctx.lineWidth = 6;
      bctx.lineCap = 'round';
      bctx.beginPath();
      bctx.moveTo(x1, y1 - 2);
      bctx.lineTo(x2, y2 - 2);
      bctx.stroke();

      bctx.strokeStyle = railColor;
      bctx.lineWidth = 4.5;
      bctx.beginPath();
      bctx.moveTo(x1, y1 - 8);
      bctx.lineTo(x2, y2 - 8);
      bctx.stroke();

      bctx.lineWidth = 3.2;
      bctx.beginPath();
      bctx.moveTo(x1, y1 - 3);
      bctx.lineTo(x2, y2 - 3);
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

    const drawPost = (px: number, py: number, isCorner = false) => {
      bctx.fillStyle = 'rgba(20, 48, 18, 0.18)';
      bctx.beginPath();
      bctx.ellipse(px, py + 4, isCorner ? 8 : 6.5, 3.5, 0, 0, Math.PI * 2);
      bctx.fill();

      const w = isCorner ? 12 : 10;
      const h = isCorner ? 20 : 18;
      bctx.fillStyle = THEME.world.postBody;
      bctx.beginPath();
      bctx.roundRect(px - w * 0.5, py - h + 3, w, h, 4);
      bctx.fill();

      bctx.fillStyle = THEME.world.postTop;
      bctx.beginPath();
      bctx.roundRect(px - w * 0.5 - 0.5, py - h + 2, w + 1, 7, 3.5);
      bctx.fill();

      bctx.fillStyle = field.accentColor;
      bctx.beginPath();
      bctx.arc(px, py - h + 5.5, isCorner ? 3 : 2.3, 0, Math.PI * 2);
      bctx.fill();
    };

    drawPost(fLeft, fTop, true);
    drawPost(fRight, fTop, true);
    drawPost(fLeft, fBot, true);
    drawPost(fRight, fBot, true);

    for (let x = fLeft + 76; x <= fRight - 76; x += 76) {
      if (Math.abs(x - midX) >= gateHalf + 6) {
        drawPost(x, fTop);
        drawPost(x, fBot);
      }
    }
    for (let y = fTop + 76; y <= fBot - 76; y += 76) {
      if (Math.abs(y - midY) >= gateHalf + 6) {
        drawPost(fLeft, y);
        drawPost(fRight, y);
      }
    }
    drawPost(midX - gateHalf, fTop, true);
    drawPost(midX + gateHalf, fTop, true);
    drawPost(midX - gateHalf, fBot, true);
    drawPost(midX + gateHalf, fBot, true);
    drawPost(fLeft, midY - gateHalf, true);
    drawPost(fLeft, midY + gateHalf, true);
    drawPost(fRight, midY - gateHalf, true);
    drawPost(fRight, midY + gateHalf, true);

    if (field.landmark === 'webs') {
      bctx.strokeStyle = THEME.world.spiderWeb;
      bctx.lineWidth = 2;
      for (const [wx, wy, sxDir, syDir] of [
        [fLeft + 6, fTop + 6, 1, 1],
        [fRight - 6, fTop + 6, -1, 1],
        [fLeft + 6, fBot - 6, 1, -1],
        [fRight - 6, fBot - 6, -1, -1],
      ] as const) {
        bctx.beginPath();
        bctx.moveTo(wx, wy);
        bctx.lineTo(wx + 56 * sxDir, wy + 16 * syDir);
        bctx.moveTo(wx, wy);
        bctx.lineTo(wx + 42 * sxDir, wy + 42 * syDir);
        bctx.moveTo(wx, wy);
        bctx.lineTo(wx + 16 * sxDir, wy + 56 * syDir);
        bctx.stroke();

        bctx.beginPath();
        bctx.moveTo(wx + 24 * sxDir, wy + 6 * syDir);
        bctx.quadraticCurveTo(
          wx + 22 * sxDir,
          wy + 22 * syDir,
          wx + 6 * sxDir,
          wy + 24 * syDir,
        );
        bctx.moveTo(wx + 42 * sxDir, wy + 12 * syDir);
        bctx.quadraticCurveTo(
          wx + 36 * sxDir,
          wy + 36 * syDir,
          wx + 12 * sxDir,
          wy + 42 * syDir,
        );
        bctx.stroke();
      }
    }
  }

  // Deterministic biome decor outside fields, roads, plaza & walls (baked once per chunk)
  const decorGrid = 60; // 6x6 subgrid inside 360px chunk
  const subCount = Math.floor(CHUNK_SIZE / decorGrid);
  for (let sy = 0; sy < subCount; sy++) {
    for (let sx = 0; sx < subCount; sx++) {
      const gx = cx * subCount + sx;
      const gy = cy * subCount + sy;
      const roll = hash2D(gx, gy);
      const nearMapEdge =
        Math.abs(baseX + sx * decorGrid + decorGrid * 0.5) > WORLD_HALF_SIZE - 680 ||
        Math.abs(baseY + sy * decorGrid + decorGrid * 0.5) > WORLD_HALF_SIZE - 680;
      if (roll > (nearMapEdge ? 0.56 : 0.42)) continue;

      const lx = sx * decorGrid + 12 + hash2D(gx * 19 + 7, gy * 37 - 11) * (decorGrid - 24);
      const ly = sy * decorGrid + 12 + hash2D(gx * 43 - 5, gy * 29 + 13) * (decorGrid - 24);
      const wx = baseX + lx;
      const wy = baseY + ly;
      if (!isClearDecorSpot(wx, wy, wallInset)) continue;

      const kindRoll = hash2D(gx * 53 - 3, gy * 71 + 17);
      const scale = 0.82 + hash2D(gx * 83 + 11, gy * 61 - 19) * 0.44;
      const isAlpine = wy < -2190;
      const isSouth = wy > 1375;

      bctx.save();
      bctx.translate(lx, ly);
      bctx.scale(scale, scale);

      if (kindRoll < 0.24) {
        // Grass tufts & clover blades
        bctx.strokeStyle = isAlpine ? '#475569' : '#15803D';
        bctx.lineWidth = 2.4;
        bctx.lineCap = 'round';
        bctx.beginPath();
        bctx.moveTo(-6, 5);
        bctx.quadraticCurveTo(-9, -4, -12, -8);
        bctx.moveTo(0, 6);
        bctx.quadraticCurveTo(1, -5, 0, -11);
        bctx.moveTo(6, 5);
        bctx.quadraticCurveTo(9, -3, 12, -7);
        bctx.stroke();
      } else if (kindRoll < 0.46) {
        // Wildflower / clover patch
        const petal = isAlpine ? '#BAE6FD' : isSouth ? '#FDA4AF' : '#FEF08A';
        bctx.fillStyle = isAlpine ? '#64748B' : '#22C55E';
        bctx.beginPath();
        bctx.ellipse(0, 2, 13, 7, 0, 0, Math.PI * 2);
        bctx.fill();
        bctx.fillStyle = petal;
        for (const [fx, fy] of [
          [-5, 0],
          [4, -2],
          [1, 4],
        ] as const) {
          bctx.beginPath();
          bctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
          bctx.fill();
        }
        bctx.fillStyle = '#F59E0B';
        bctx.beginPath();
        bctx.arc(-5, 0, 1.3, 0, Math.PI * 2);
        bctx.arc(4, -2, 1.3, 0, Math.PI * 2);
        bctx.fill();
      } else if (kindRoll < 0.7) {
        // Smooth pebbles & boulders (granite alpine or mossy meadow)
        bctx.fillStyle = THEME.world.fieldShadow;
        bctx.beginPath();
        bctx.ellipse(0, 7, 15, 6, 0, 0, Math.PI * 2);
        bctx.fill();

        bctx.fillStyle = isAlpine ? THEME.world.mountainRock : '#64748B';
        bctx.strokeStyle = '#1E293B';
        bctx.lineWidth = 1.6;
        bctx.beginPath();
        bctx.ellipse(-2, 1, 12, 8.5, -0.15, 0, Math.PI * 2);
        bctx.fill();
        bctx.stroke();

        bctx.fillStyle = isAlpine ? '#F8FAFC' : '#94A3B8';
        bctx.beginPath();
        bctx.ellipse(-4, -2.5, 6, 3.2, -0.2, 0, Math.PI * 2);
        bctx.fill();

        bctx.fillStyle = isAlpine ? '#CBD5E1' : '#4ADE80';
        bctx.beginPath();
        bctx.ellipse(9, 4, 5.5, 3.8, 0.2, 0, Math.PI * 2);
        bctx.fill();
      } else if (kindRoll < 0.88) {
        // Fluffy bush or alpine spruce sapling
        bctx.fillStyle = THEME.world.fieldShadow;
        bctx.beginPath();
        bctx.ellipse(0, 9, 17, 6.5, 0, 0, Math.PI * 2);
        bctx.fill();

        if (isAlpine) {
          bctx.fillStyle = '#1E5B43';
          bctx.strokeStyle = '#143326';
          bctx.lineWidth = 1.6;
          bctx.beginPath();
          bctx.moveTo(0, -18);
          bctx.lineTo(13, 6);
          bctx.lineTo(-13, 6);
          bctx.closePath();
          bctx.fill();
          bctx.stroke();
          bctx.fillStyle = '#E2E8F0';
          bctx.beginPath();
          bctx.moveTo(0, -18);
          bctx.lineTo(6, -7);
          bctx.lineTo(-6, -7);
          bctx.closePath();
          bctx.fill();
        } else {
          bctx.fillStyle = isSouth ? '#15803D' : '#16A34A';
          bctx.strokeStyle = '#14532D';
          bctx.lineWidth = 1.6;
          bctx.beginPath();
          bctx.arc(-7, 2, 8.5, 0, Math.PI * 2);
          bctx.arc(7, 2, 8.5, 0, Math.PI * 2);
          bctx.arc(0, -5, 9.5, 0, Math.PI * 2);
          bctx.fill();
          bctx.stroke();
          bctx.fillStyle = '#4ADE80';
          bctx.beginPath();
          bctx.arc(-2, -7, 4.5, 0, Math.PI * 2);
          bctx.fill();
        }
      } else if (isAlpine) {
        // Alpine debris: shattered stone slabs, splintered planks & snow cap (обломки)
        bctx.fillStyle = THEME.world.fieldShadow;
        bctx.beginPath();
        bctx.ellipse(0, 7, 18, 5.5, 0, 0, Math.PI * 2);
        bctx.fill();

        bctx.fillStyle = '#475569';
        bctx.strokeStyle = '#1E293B';
        bctx.lineWidth = 1.5;
        bctx.beginPath();
        bctx.moveTo(-14, 4);
        bctx.lineTo(-9, -6);
        bctx.lineTo(3, -3);
        bctx.lineTo(-1, 5);
        bctx.closePath();
        bctx.fill();
        bctx.stroke();

        bctx.fillStyle = '#92400E';
        bctx.beginPath();
        bctx.roundRect(-3, -1, 18, 6, 2);
        bctx.fill();
        bctx.stroke();

        bctx.fillStyle = '#CBD5E1';
        bctx.beginPath();
        bctx.ellipse(-6, -4, 5, 2.2, -0.2, 0, Math.PI * 2);
        bctx.fill();
      } else {
        // Mossy fallen timber log
        bctx.fillStyle = THEME.world.fieldShadow;
        bctx.beginPath();
        bctx.ellipse(0, 6, 17, 5, 0, 0, Math.PI * 2);
        bctx.fill();

        bctx.fillStyle = THEME.world.stumpBark;
        bctx.strokeStyle = '#3B2313';
        bctx.lineWidth = 1.6;
        bctx.beginPath();
        bctx.roundRect(-15, -3, 30, 10, 4.5);
        bctx.fill();
        bctx.stroke();

        bctx.fillStyle = THEME.world.stumpTop;
        bctx.beginPath();
        bctx.ellipse(14, 2, 3.5, 4.8, 0, 0, Math.PI * 2);
        bctx.fill();
        bctx.stroke();

        bctx.fillStyle = '#22C55E';
        bctx.beginPath();
        bctx.ellipse(-4, -3, 6.5, 2.8, 0, 0, Math.PI * 2);
        bctx.fill();
      }

      bctx.restore();
    }
  }

  return bgCanvas;
}

const WORLD_INK = '#23170F';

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
      fRight < viewMinX - 240 ||
      fLeft > viewMaxX + 240 ||
      fBot < viewMinY - 240 ||
      fTop > viewMaxY + 240
    ) {
      continue;
    }

    // Rich 2.5D Sculpted & Outlined Landmarks
    if (field.landmark === 'stump') {
      const sx = field.cx;
      const sy = fTop - 54;
      ctx.fillStyle = THEME.world.stumpShadow;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 24, 82, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#7C4A22';
      ctx.strokeStyle = WORLD_INK;
      ctx.lineWidth = 2;
      for (const ang of [-2.4, -0.7, 0.7, 2.4]) {
        ctx.beginPath();
        ctx.ellipse(sx + Math.cos(ang) * 46, sy + 14 + Math.sin(ang) * 10, 22, 10, ang * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = THEME.world.stumpBark;
      ctx.beginPath();
      ctx.moveTo(sx - 56, sy + 18);
      ctx.quadraticCurveTo(sx - 48, sy - 10, sx - 46, sy - 34);
      ctx.lineTo(sx + 46, sy - 34);
      ctx.quadraticCurveTo(sx + 48, sy - 10, sx + 56, sy + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(69, 26, 3, 0.36)';
      ctx.lineWidth = 3;
      for (const ox of [-28, -8, 12, 30]) {
        ctx.beginPath();
        ctx.moveTo(sx + ox, sy - 22);
        ctx.lineTo(sx + ox * 1.12, sy + 14);
        ctx.stroke();
      }

      ctx.fillStyle = THEME.world.stumpTop;
      ctx.strokeStyle = WORLD_INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 34, 48, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = THEME.world.stumpRing;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 34, 34, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(sx, sy - 34, 18, 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#4ADE80';
      ctx.strokeStyle = WORLD_INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(sx - 28, sy + 8, 14, 7, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(sx + 38, sy - 6, 10, 5, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (field.landmark === 'pine') {
      for (const [px, py] of [
        [fLeft - 52, fTop - 28],
        [fRight + 52, fTop - 28],
        [fLeft - 52, fBot + 28],
        [fRight + 52, fBot + 28],
      ] as const) {
        ctx.fillStyle = THEME.world.pineShadow;
        ctx.beginPath();
        ctx.ellipse(px, py + 18, 34, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = THEME.world.pineTrunk;
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(px - 8, py - 6, 16, 24, 5);
        ctx.fill();
        ctx.stroke();

        for (const [tierY, halfW, tierH, col, hiCol] of [
          [py - 2, 34, 34, '#236B43', THEME.world.pineFoliage],
          [py - 22, 28, 32, THEME.world.pineFoliage, THEME.world.pineFoliageLight],
          [py - 42, 20, 28, THEME.world.pineFoliageLight, '#6EE7B7'],
        ] as const) {
          ctx.fillStyle = col;
          ctx.strokeStyle = WORLD_INK;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(px - halfW, tierY);
          ctx.lineTo(px, tierY - tierH);
          ctx.lineTo(px + halfW, tierY);
          ctx.quadraticCurveTo(px, tierY + 7, px - halfW, tierY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = hiCol;
          ctx.beginPath();
          ctx.moveTo(px - halfW * 0.55, tierY - 3);
          ctx.lineTo(px, tierY - tierH + 2);
          ctx.lineTo(px + halfW * 0.2, tierY - 3);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (field.landmark === 'mountain') {
      for (const [mx, my, mScale] of [
        [fLeft - 56, fTop - 24, 1.0],
        [fRight + 56, fTop - 24, 1.0],
        [field.cx, fTop - 54, 1.25],
      ] as const) {
        ctx.save();
        ctx.translate(mx, my);
        ctx.scale(mScale, mScale);

        ctx.fillStyle = THEME.world.mountainShadow;
        ctx.beginPath();
        ctx.ellipse(0, 14, 48, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#64748B';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(6, 12);
        ctx.lineTo(28, -30);
        ctx.lineTo(48, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = THEME.world.mountainRock;
        ctx.beginPath();
        ctx.moveTo(-46, 12);
        ctx.lineTo(-2, -54);
        ctx.lineTo(42, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = THEME.world.mountainRockLight;
        ctx.beginPath();
        ctx.moveTo(-45, 11);
        ctx.lineTo(-2, -52);
        ctx.lineTo(0, 11);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = THEME.world.mountainSnow;
        ctx.beginPath();
        ctx.moveTo(-19, -26);
        ctx.lineTo(-2, -54);
        ctx.lineTo(17, -25);
        ctx.lineTo(7, -19);
        ctx.lineTo(-1, -27);
        ctx.lineTo(-10, -18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }

      // Flanking alpine spruces, boulders & mountain wreckage around Mountain Top perimeter
      for (const [sxPos, syPos] of [
        [fLeft - 52, field.cy],
        [fRight + 52, field.cy],
        [fLeft - 50, fBot + 24],
        [fRight + 50, fBot + 24],
      ] as const) {
        ctx.fillStyle = THEME.world.mountainShadow;
        ctx.beginPath();
        ctx.ellipse(sxPos, syPos + 16, 26, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1E5B43';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sxPos, syPos - 34);
        ctx.lineTo(sxPos + 20, syPos + 10);
        ctx.lineTo(sxPos - 20, syPos + 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = THEME.world.mountainSnow;
        ctx.beginPath();
        ctx.moveTo(sxPos, syPos - 34);
        ctx.lineTo(sxPos + 10, syPos - 12);
        ctx.lineTo(sxPos - 10, syPos - 12);
        ctx.closePath();
        ctx.fill();
      }

      for (const [rxPos, ryPos] of [
        [fLeft - 48, field.cy - 280],
        [fRight + 48, field.cy + 280],
      ] as const) {
        ctx.fillStyle = THEME.world.mountainShadow;
        ctx.beginPath();
        ctx.ellipse(rxPos, ryPos + 12, 22, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = THEME.world.mountainRock;
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(rxPos, ryPos + 2, 16, 11, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.roundRect(rxPos + 6, ryPos + 2, 14, 5, 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (field.landmark === 'cactus') {
      for (const [cxPos, cyPos] of [
        [fLeft - 46, fTop - 20],
        [fRight + 46, fTop - 20],
        [fLeft - 46, fBot + 20],
        [fRight + 46, fBot + 20],
      ] as const) {
        ctx.fillStyle = THEME.world.pineShadow;
        ctx.beginPath();
        ctx.ellipse(cxPos, cyPos + 15, 26, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#15803D';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(cxPos - 23, cyPos - 24, 15, 9, 4.5);
        ctx.roundRect(cxPos - 23, cyPos - 36, 9.5, 18, 4.5);
        ctx.roundRect(cxPos + 8, cyPos - 19, 15, 9, 4.5);
        ctx.roundRect(cxPos + 13.5, cyPos - 33, 9.5, 20, 4.5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = THEME.world.cactusBody;
        ctx.beginPath();
        ctx.roundRect(cxPos - 9, cyPos - 44, 18, 58, 9);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = THEME.world.cactusHighlight;
        ctx.beginPath();
        ctx.roundRect(cxPos - 4, cyPos - 40, 5, 48, 2.5);
        ctx.fill();

        ctx.strokeStyle = '#FEF9C3';
        ctx.lineWidth = 1.6;
        for (const sy of [-32, -20, -8]) {
          ctx.beginPath();
          ctx.moveTo(cxPos - 9, cyPos + sy);
          ctx.lineTo(cxPos - 13, cyPos + sy - 2);
          ctx.moveTo(cxPos + 9, cyPos + sy);
          ctx.lineTo(cxPos + 13, cyPos + sy - 2);
          ctx.stroke();
        }

        ctx.fillStyle = THEME.world.cactusBloom;
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cxPos - 3, cyPos - 46, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cxPos + 3, cyPos - 46, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cxPos, cyPos - 49, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(cxPos, cyPos - 46, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (field.landmark === 'coconut') {
      for (const [px, py] of [
        [fLeft - 50, fTop - 18],
        [fRight + 50, fTop - 18],
        [fLeft - 50, fBot + 24],
        [fRight + 50, fBot + 24],
      ] as const) {
        ctx.fillStyle = THEME.world.pineShadow;
        ctx.beginPath();
        ctx.ellipse(px, py + 17, 30, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py + 14);
        ctx.quadraticCurveTo(px - 6, py - 10, px + 3, py - 34);
        ctx.stroke();

        ctx.strokeStyle = THEME.world.coconutTrunk;
        ctx.lineWidth = 11.5;
        ctx.beginPath();
        ctx.moveTo(px, py + 14);
        ctx.quadraticCurveTo(px - 6, py - 10, px + 3, py - 34);
        ctx.stroke();

        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px - 1, py + 10);
        ctx.quadraticCurveTo(px - 7, py - 10, px + 1, py - 32);
        ctx.stroke();

        for (let f = 0; f < 6; f++) {
          const ang = (f / 6) * Math.PI * 2 - 0.25;
          ctx.fillStyle = f % 2 === 0 ? THEME.world.coconutFrond : '#16A34A';
          ctx.strokeStyle = WORLD_INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(
            px + 3 + Math.cos(ang) * 20,
            py - 36 + Math.sin(ang) * 11,
            23,
            7.5,
            ang,
            0,
            Math.PI * 2,
          );
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = THEME.world.coconutFrondLight;
          ctx.beginPath();
          ctx.ellipse(
            px + 3 + Math.cos(ang) * 15,
            py - 37 + Math.sin(ang) * 8,
            13,
            3.2,
            ang,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        ctx.fillStyle = THEME.world.coconutFruit;
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.4;
        for (const [cxOff, cyOff, r] of [
          [-3, -27, 5],
          [7, -26, 5],
          [2, -22, 4.8],
        ] as const) {
          ctx.beginPath();
          ctx.arc(px + cxOff, py + cyOff, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    } else if (field.landmark === 'pepper') {
      for (const [px, py] of [
        [fLeft - 46, fTop - 22],
        [fRight + 46, fTop - 22],
        [fLeft - 46, fBot + 22],
        [fRight + 46, fBot + 22],
      ] as const) {
        ctx.fillStyle = THEME.world.pineShadow;
        ctx.beginPath();
        ctx.ellipse(px, py + 14, 28, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#14532D';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(px - 10, py, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px + 10, py, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = THEME.world.pepperBush;
        ctx.beginPath();
        ctx.arc(px - 7, py - 5, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px + 7, py - 5, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, py - 14, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        for (const [ox, oy, rot, col] of [
          [-9, -3, 0.35, THEME.world.pepperPod],
          [8, -5, -0.35, THEME.world.pepperPod],
          [0, -14, 0.08, THEME.world.pepperPodHot],
        ] as const) {
          ctx.save();
          ctx.translate(px + ox, py + oy);
          ctx.rotate(rot);
          ctx.fillStyle = col;
          ctx.strokeStyle = WORLD_INK;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.ellipse(0, 0, 4.8, 9.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.42)';
          ctx.beginPath();
          ctx.ellipse(-1.4, -2.5, 1.4, 3.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    } else if (field.id === 'dandelion') {
      for (const [dx, dy] of [
        [fLeft - 38, fTop - 16],
        [fRight + 38, fTop - 16],
        [fLeft - 38, fBot + 16],
        [fRight + 38, fBot + 16],
      ] as const) {
        ctx.fillStyle = 'rgba(20, 48, 16, 0.16)';
        ctx.beginPath();
        ctx.ellipse(dx, dy + 14, 18, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#15803D';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(dx, dy + 12);
        ctx.quadraticCurveTo(dx - 4, dy - 4, dx + 2, dy - 18);
        ctx.stroke();

        ctx.fillStyle = '#22C55E';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(dx - 8, dy + 7, 9, 4, -0.45, 0, Math.PI * 2);
        ctx.ellipse(dx + 8, dy + 7, 9, 4, 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 252, 240, 0.92)';
        ctx.beginPath();
        ctx.arc(dx + 2, dy - 22, 13.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.arc(dx + 2, dy - 22, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (field.id === 'sunflower') {
      for (const [sx, sy] of [
        [fLeft - 42, fTop - 18],
        [fRight + 42, fTop - 18],
        [fLeft - 42, fBot + 20],
        [fRight + 42, fBot + 20],
      ] as const) {
        ctx.fillStyle = 'rgba(20, 48, 16, 0.18)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 14, 20, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 12);
        ctx.lineTo(sx, sy - 24);
        ctx.stroke();

        for (let p = 0; p < 10; p++) {
          const ang = (p / 10) * Math.PI * 2;
          ctx.fillStyle = p % 2 === 0 ? '#FACC15' : '#FDE047';
          ctx.strokeStyle = WORLD_INK;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(
            sx + Math.cos(ang) * 12,
            sy - 24 + Math.sin(ang) * 12,
            6.5,
            3.6,
            ang,
            0,
            Math.PI * 2,
          );
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#78350F';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sx, sy - 24, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (field.id === 'mushroom') {
      for (const [mx, my, scale] of [
        [fLeft - 44, fTop - 18, 1.05],
        [fRight + 44, fTop - 18, 0.95],
        [fLeft - 44, fBot + 22, 0.95],
        [fRight + 44, fBot + 22, 1.1],
      ] as const) {
        ctx.save();
        ctx.translate(mx, my);
        ctx.scale(scale, scale);
        ctx.fillStyle = 'rgba(20, 48, 16, 0.18)';
        ctx.beginPath();
        ctx.ellipse(0, 14, 24, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#F5ECD8';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-8, -8, 16, 22, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(0, -10, 22, Math.PI, 0);
        ctx.quadraticCurveTo(22, -4, 0, -4);
        ctx.quadraticCurveTo(-22, -4, -22, -10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F5ECD8';
        for (const [px, py, r] of [
          [-10, -15, 3.6],
          [8, -17, 4],
          [0, -23, 3.2],
          [13, -10, 2.6],
        ] as const) {
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (field.id === 'blue_flower') {
      for (const [bx, by] of [
        [fLeft - 42, fTop - 16],
        [fRight + 42, fTop - 16],
        [fLeft - 42, fBot + 18],
        [fRight + 42, fBot + 18],
      ] as const) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(bx, by + 10, 24, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#60A5FA';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.6;
        for (const [ox, oy] of [
          [-8, -4],
          [8, -7],
          [0, -15],
        ] as const) {
          ctx.beginPath();
          ctx.arc(bx + ox, by + oy, 7, Math.PI, 0);
          ctx.lineTo(bx + ox + 8, by + oy + 7);
          ctx.lineTo(bx + ox - 8, by + oy + 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    } else if (field.id === 'clover') {
      for (const [cxPos, cyPos] of [
        [fLeft - 42, fTop - 18],
        [fRight + 42, fTop - 18],
        [fLeft - 42, fBot + 20],
        [fRight + 42, fBot + 20],
      ] as const) {
        ctx.fillStyle = 'rgba(20, 48, 16, 0.18)';
        ctx.beginPath();
        ctx.ellipse(cxPos, cyPos + 13, 22, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22C55E';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.6;
        for (const [lx, ly] of [
          [-8, -8],
          [8, -8],
          [-8, 6],
          [8, 6],
        ] as const) {
          ctx.beginPath();
          ctx.arc(cxPos + lx, cyPos + ly - 6, 8.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#BBF7D0';
        ctx.beginPath();
        ctx.arc(cxPos, cyPos - 6, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (field.id === 'strawberry') {
      for (const [sx, sy] of [
        [fLeft - 44, fTop - 18],
        [fRight + 44, fTop - 18],
        [fLeft - 44, fBot + 20],
        [fRight + 44, fBot + 20],
      ] as const) {
        ctx.fillStyle = '#92400E';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(sx - 20, sy - 6, 40, 22, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#B45309';
        ctx.fillRect(sx - 18, sy + 1, 36, 4);
        for (const [bx, by] of [
          [-10, -8],
          [0, -10],
          [10, -8],
          [-5, -2],
          [6, -2],
        ] as const) {
          ctx.fillStyle = '#F43F5E';
          ctx.beginPath();
          ctx.arc(sx + bx, sy + by, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#22C55E';
          ctx.fillRect(sx + bx - 2.5, sy + by - 6.5, 5, 2.5);
        }
      }
    } else if (field.id === 'bamboo') {
      for (const [bx, by] of [
        [fLeft - 44, fTop - 16],
        [fRight + 44, fTop - 16],
        [fLeft - 44, fBot + 20],
        [fRight + 44, fBot + 20],
      ] as const) {
        ctx.fillStyle = 'rgba(20, 48, 16, 0.18)';
        ctx.beginPath();
        ctx.ellipse(bx, by + 15, 24, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        for (const [ox, h] of [
          [-10, 44],
          [0, 52],
          [10, 40],
        ] as const) {
          ctx.fillStyle = '#16A34A';
          ctx.strokeStyle = WORLD_INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(bx + ox - 3.5, by + 12 - h, 7, h, 3);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#BBF7D0';
          ctx.lineWidth = 1.4;
          for (let seg = 12; seg < h - 4; seg += 14) {
            ctx.beginPath();
            ctx.moveTo(bx + ox - 3.5, by + 12 - seg);
            ctx.lineTo(bx + ox + 3.5, by + 12 - seg);
            ctx.stroke();
          }
        }
      }
    } else if (field.id === 'pineapple') {
      for (const [px, py] of [
        [fLeft - 42, fTop - 18],
        [fRight + 42, fTop - 18],
        [fLeft - 42, fBot + 20],
        [fRight + 42, fBot + 20],
      ] as const) {
        ctx.fillStyle = '#22C55E';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px - 10, py - 14);
        ctx.lineTo(px - 5, py - 32);
        ctx.lineTo(px, py - 18);
        ctx.lineTo(px + 5, py - 32);
        ctx.lineTo(px + 10, py - 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.ellipse(px, py - 2, 13, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (field.id === 'pumpkin') {
      for (const [px, py] of [
        [fLeft - 44, fTop - 18],
        [fRight + 44, fTop - 18],
        [fLeft - 44, fBot + 20],
        [fRight + 44, fBot + 20],
      ] as const) {
        ctx.fillStyle = 'rgba(20, 48, 16, 0.2)';
        ctx.beginPath();
        ctx.ellipse(px, py + 14, 24, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#EA580C';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(px - 7, py - 1, 11, 14, 0, 0, Math.PI * 2);
        ctx.ellipse(px + 7, py - 1, 11, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.ellipse(px, py - 1, 10, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.roundRect(px - 3, py - 21, 6, 8, 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(px - 5, py - 4, 2.2, 0, Math.PI * 2);
        ctx.arc(px + 5, py - 4, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (field.id === 'rose') {
      for (const [rx, ry] of [
        [fLeft - 44, fTop - 18],
        [fRight + 44, fTop - 18],
        [fLeft - 44, fBot + 20],
        [fRight + 44, fBot + 20],
      ] as const) {
        ctx.fillStyle = '#14532D';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(rx - 10, ry, 14, 0, Math.PI * 2);
        ctx.arc(rx + 10, ry, 14, 0, Math.PI * 2);
        ctx.arc(rx, ry - 10, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        for (const [ox, oy] of [
          [-9, -3],
          [8, -4],
          [0, -14],
        ] as const) {
          ctx.fillStyle = '#E11D48';
          ctx.beginPath();
          ctx.arc(rx + ox, ry + oy, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FDA4AF';
          ctx.beginPath();
          ctx.arc(rx + ox - 1.5, ry + oy - 1.5, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (field.id === 'spider') {
      for (const [sx, sy] of [
        [fLeft - 38, fTop - 16],
        [fRight + 38, fTop - 16],
        [fLeft - 38, fBot + 16],
        [fRight + 38, fBot + 16],
      ] as const) {
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = WORLD_INK;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.ellipse(sx, sy + 2, 16, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#64748B';
        ctx.beginPath();
        ctx.ellipse(sx - 3, sy - 1, 8, 5, -0.2, 0, Math.PI * 2);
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

    // Ornate wooden signpost with field color gem & multiplier
    const signX = isHoriz ? gx - 134 : gx + (field.gateSide === 'west' ? -68 : 68);
    const signY = isHoriz ? gy + (field.gateSide === 'north' ? -18 : 18) : gy - 72;

    ctx.fillStyle = THEME.world.signShadow;
    ctx.beginPath();
    ctx.ellipse(signX, signY + 13, 17, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = THEME.world.signPost;
    ctx.strokeStyle = WORLD_INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(signX - 4.5, signY - 8, 9, 21, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = THEME.world.signPlaqueBorder;
    ctx.beginPath();
    ctx.roundRect(signX - 84, signY - 36, 168, 30, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = THEME.world.signPlaqueBg;
    ctx.beginPath();
    ctx.roundRect(signX - 80.5, signY - 33, 161, 24, 8);
    ctx.fill();

    ctx.fillStyle =
      field.dominantColor === 'mixed'
        ? THEME.world.mixedPollenDot
        : POLLEN_COLOR_META[field.dominantColor].softHex;
    ctx.strokeStyle = WORLD_INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(signX - 67, signY - 21, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(signX - 68.6, signY - 22.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = THEME.world.signText;
    ctx.font = '800 11px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `${field.shortName} · ×${field.pollenMult.toFixed(1)}`,
      signX + 5,
      signY - 21,
    );

    if (!open) {
      ctx.save();
      ctx.translate(gx, gy);

      ctx.strokeStyle = 'rgba(20, 48, 18, 0.24)';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (isHoriz) {
        ctx.moveTo(-60, 0);
        ctx.lineTo(60, 0);
      } else {
        ctx.moveTo(0, -57);
        ctx.lineTo(0, 61);
      }
      ctx.stroke();

      ctx.strokeStyle = THEME.world.gatePoleRed;
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      if (isHoriz) {
        ctx.moveTo(-60, -4);
        ctx.lineTo(60, -4);
      } else {
        ctx.moveTo(0, -60);
        ctx.lineTo(0, 60);
      }
      ctx.stroke();

      ctx.setLineDash([12, 12]);
      ctx.strokeStyle = THEME.world.gatePoleWhite;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = THEME.world.gatePlaqueBorder;
      ctx.strokeStyle = WORLD_INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-72, -43, 144, 31, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = THEME.world.gatePlaqueBg;
      ctx.beginPath();
      ctx.roundRect(-69, -40, 138, 25, 8);
      ctx.fill();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(-54, -27.5, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-55, -31.5, 2.2, 8);

      ctx.fillStyle = THEME.world.gatePlaqueText;
      ctx.font = '900 11.5px "Rubik", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Нужно ${field.requiredBees} пчёл`, 6, -27.5);

      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawLockedFieldOverlays(
  ctx: CanvasRenderingContext2D,
  save: GameSaveState,
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
  elapsedSec: number,
) {
  ctx.save();
  const beeCount = save.bees.length;

  for (let i = 0; i < FIELDS.length; i++) {
    const field = FIELDS[i];
    if (isFieldGateOpen(save, field.requiredBees)) continue;

    const fLeft = field.cx - field.halfW;
    const fRight = field.cx + field.halfW;
    const fTop = field.cy - field.halfH;
    const fBot = field.cy + field.halfH;

    if (
      fRight < viewMinX - 24 ||
      fLeft > viewMaxX + 24 ||
      fBot < viewMinY - 24 ||
      fTop > viewMaxY + 24
    ) {
      continue;
    }

    const w = field.halfW * 2;
    const h = field.halfH * 2;

    // 1. Translucent mist veil over locked field
    ctx.fillStyle = 'rgba(15, 23, 42, 0.44)';
    ctx.beginPath();
    ctx.roundRect(fLeft - 4, fTop - 4, w + 8, h + 8, 16);
    ctx.fill();

    // Inner frost/mist rim & gentle drifting mist puffs (no gradients / filters)
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
    ctx.lineWidth = 3;
    ctx.stroke();

    const driftA = Math.sin(elapsedSec * 0.42 + i * 1.3) * 14;
    const driftB = Math.cos(elapsedSec * 0.35 + i * 0.9) * 12;
    ctx.fillStyle = 'rgba(241, 245, 249, 0.14)';
    ctx.beginPath();
    ctx.ellipse(field.cx - w * 0.22 + driftA, field.cy - h * 0.18, w * 0.26, h * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(field.cx + w * 0.2 + driftB, field.cy + h * 0.2, w * 0.28, h * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Crossed heavy metallic chains spanning field corners
    const cLeft = fLeft + 10;
    const cRight = fRight - 10;
    const cTop = fTop + 10;
    const cBot = fBot - 10;

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 10;
    ctx.setLineDash([16, 8]);
    ctx.beginPath();
    ctx.moveTo(cLeft, cTop);
    ctx.lineTo(cRight, cBot);
    ctx.moveTo(cLeft, cBot);
    ctx.lineTo(cRight, cTop);
    ctx.stroke();

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 5.5;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(cLeft, cTop);
    ctx.lineTo(cRight, cBot);
    ctx.moveTo(cLeft, cBot);
    ctx.lineTo(cRight, cTop);
    ctx.stroke();

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 17]);
    ctx.beginPath();
    ctx.moveTo(cLeft, cTop);
    ctx.lineTo(cRight, cBot);
    ctx.moveTo(cLeft, cBot);
    ctx.lineTo(cRight, cTop);
    ctx.stroke();
    ctx.setLineDash([]);

    // Anchor shackles at the 4 corners
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    for (let cxIdx = 0; cxIdx < 2; cxIdx++) {
      const ax = cxIdx === 0 ? cLeft : cRight;
      for (let cyIdx = 0; cyIdx < 2; cyIdx++) {
        const ay = cyIdx === 0 ? cTop : cBot;
        ctx.beginPath();
        ctx.arc(ax, ay, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 3. Central high-contrast lock badge plaque
    const missing = Math.max(1, field.requiredBees - beeCount);
    ctx.save();
    ctx.translate(field.cx, field.cy);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath();
    ctx.roundRect(-108, -33, 216, 68, 16);
    ctx.fill();

    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-106, -36, 212, 66, 15);
    ctx.fill();
    ctx.stroke();

    // Padlock icon on the left side of the plaque
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(-78, -11, 7.5, Math.PI, 0);
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-89, -9, 22, 18, 4.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-78, -1, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-79.1, 0, 2.2, 4.8);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFBEB';
    ctx.font = '800 13px "Rubik", sans-serif';
    ctx.fillText(field.shortName, -56, -13);

    ctx.fillStyle = '#FDE047';
    ctx.font = '900 12.5px "Rubik", sans-serif';
    ctx.fillText(`Нужно ${field.requiredBees} пчёл (−${missing})`, -56, 8);

    ctx.restore();
  }
  ctx.restore();
}

export function drawWindShrine(
  ctx: CanvasRenderingContext2D,
  save: GameSaveState,
  nearWindShrine: boolean,
  elapsedSec: number,
  viewMinX?: number,
  viewMaxX?: number,
  viewMinY?: number,
  viewMaxY?: number,
) {
  const sx = WIND_SHRINE_POS.x;
  const sy = WIND_SHRINE_POS.y;
  if (
    viewMinX !== undefined &&
    viewMaxX !== undefined &&
    viewMinY !== undefined &&
    viewMaxY !== undefined &&
    (sx < viewMinX - 180 ||
      sx > viewMaxX + 180 ||
      sy < viewMinY - 180 ||
      sy > viewMaxY + 180)
  ) {
    return;
  }

  const unlocked = isWindShrineUnlocked(save);
  const cooldownRem = getWindShrineCooldownRemainingSec(save, Date.now());
  const ready = unlocked && cooldownRem <= 0;
  const pulse = 1 + Math.sin(elapsedSec * 3.2) * 0.05;

  ctx.save();
  ctx.translate(sx, sy);

  ctx.fillStyle = unlocked ? THEME.world.windShrineCyanGlow : 'rgba(148, 163, 184, 0.2)';
  ctx.strokeStyle = nearWindShrine
    ? '#FDE047'
    : ready
      ? THEME.world.windShrineCrystal
      : THEME.world.windShrineLocked;
  ctx.lineWidth = nearWindShrine ? 3.8 : 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 6, 86 * pulse, 50 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (unlocked) {
    for (let w = 0; w < 3; w++) {
      const ang = elapsedSec * 1.9 + (w * Math.PI * 2) / 3;
      const rx = Math.cos(ang) * 58;
      const ry = Math.sin(ang) * 28 - 18;
      ctx.fillStyle = w % 2 === 0 ? 'rgba(224, 242, 254, 0.85)' : 'rgba(125, 211, 252, 0.72)';
      ctx.beginPath();
      ctx.ellipse(rx, ry, 14, 5, ang + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outlined marble chime pillars
  ctx.strokeStyle = WORLD_INK;
  ctx.lineWidth = 2;
  for (const side of [-1, 1] as const) {
    const px = side * 46;
    ctx.fillStyle = THEME.world.windShrineMarbleShade;
    ctx.beginPath();
    ctx.roundRect(px - 10, -48, 20, 56, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = THEME.world.windShrineMarble;
    ctx.beginPath();
    ctx.roundRect(px - 8, -46, 16, 50, 5);
    ctx.fill();
    ctx.fillStyle = THEME.world.windShrineGold;
    ctx.beginPath();
    ctx.roundRect(px - 12, -53, 24, 8, 4);
    ctx.fill();
    ctx.stroke();
    const chimeSway = Math.sin(elapsedSec * 4 + side) * 2;
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect(px - 4 + chimeSway, -44, 3, 18, 1.5);
    ctx.roundRect(px + 1 + chimeSway, -44, 3, 14, 1.5);
    ctx.fill();
  }

  // Tiered central marble altar
  ctx.fillStyle = THEME.world.windShrineMarbleShade;
  ctx.beginPath();
  ctx.roundRect(-34, -22, 68, 30, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = THEME.world.windShrineMarble;
  ctx.beginPath();
  ctx.roundRect(-30, -28, 60, 28, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = THEME.world.windShrineGold;
  ctx.beginPath();
  ctx.roundRect(-26, -32, 52, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  // Floating rotating Wind Crystal orb
  const crystalY = -58 + Math.sin(elapsedSec * 2.8) * 5;
  ctx.fillStyle = unlocked ? THEME.world.windShrineCrystal : THEME.world.windShrineLocked;
  ctx.beginPath();
  ctx.moveTo(0, crystalY - 22);
  ctx.lineTo(15, crystalY);
  ctx.lineTo(0, crystalY + 20);
  ctx.lineTo(-15, crystalY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = unlocked ? THEME.world.windShrineCrystalLight : '#E2E8F0';
  ctx.beginPath();
  ctx.moveTo(0, crystalY - 19);
  ctx.lineTo(6, crystalY - 1);
  ctx.lineTo(0, crystalY + 13);
  ctx.lineTo(-9, crystalY - 1);
  ctx.closePath();
  ctx.fill();

  const label = !unlocked
    ? `Храм Ветра · ${WIND_SHRINE_POS.requiredBees} пчёл`
    : nearWindShrine
      ? ready
        ? 'Храм Ветра · ДАР [E]'
        : `Храм Ветра · [E] (${Math.ceil(cooldownRem / 60)}м)`
      : ready
        ? 'Храм Ветра · ГОТОВО'
        : `Храм Ветра (${Math.ceil(cooldownRem / 60)}м)`;

  ctx.font = '800 11.5px "Rubik", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = THEME.world.hivePadTextStroke;
  ctx.lineWidth = 3.6;
  ctx.strokeText(label, 0, -94);
  ctx.fillStyle = !unlocked
    ? '#FECDD3'
    : nearWindShrine
      ? '#FDE047'
      : ready
        ? '#E0F2FE'
        : '#FFFBEB';
  ctx.fillText(label, 0, -94);

  ctx.restore();
}

export function drawBlenderStation(
  ctx: CanvasRenderingContext2D,
  save: GameSaveState,
  nearBlender: boolean,
  elapsedSec: number,
  viewMinX?: number,
  viewMaxX?: number,
  viewMinY?: number,
  viewMaxY?: number,
) {
  const bx = BLENDER_STATION_POS.x;
  const by = BLENDER_STATION_POS.y;
  if (
    viewMinX !== undefined &&
    viewMaxX !== undefined &&
    viewMinY !== undefined &&
    viewMaxY !== undefined &&
    (bx < viewMinX - 140 || bx > viewMaxX + 140 || by < viewMinY - 140 || by > viewMaxY + 140)
  ) {
    return;
  }

  const job = save.blenderQueue ?? null;
  const ready = isBlenderReady(job);
  const recipe = job ? BLENDER_RECIPE_BY_ID[job.recipeId] : null;
  const outDef = recipe ? UNIFIED_ITEM_DEFS[recipe.outputItemId] : null;
  const liquidColor = outDef?.color ?? '#38BDF8';
  const pct =
    job && job.durationSec > 0
      ? Math.min(100, Math.round((job.progressSec / job.durationSec) * 100))
      : 0;

  ctx.save();
  ctx.translate(bx, by);

  // Subtle floor interaction ring
  ctx.fillStyle = ready
    ? 'rgba(34, 197, 94, 0.20)'
    : job
      ? 'rgba(56, 189, 248, 0.18)'
      : 'rgba(245, 158, 11, 0.12)';
  ctx.strokeStyle = nearBlender
    ? '#FDE047'
    : ready
      ? '#4ADE80'
      : job
        ? '#38BDF8'
        : '#B48A5A';
  ctx.lineWidth = nearBlender ? 3.4 : 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 8, 52, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Outlined pedestal base
  ctx.strokeStyle = WORLD_INK;
  ctx.lineWidth = 2;
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(-30, -14, 60, 27, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.roundRect(-26, -18, 52, 18, 6);
  ctx.fill();
  ctx.stroke();

  // Stainless collar under jar
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.roundRect(-21, -22, 42, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  // Control dial + pedestal progress bar
  ctx.fillStyle = ready ? '#4ADE80' : job ? '#38BDF8' : '#FDE047';
  ctx.beginPath();
  ctx.arc(-14, -9, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(-6, -12, 26, 6, 3);
  ctx.fill();
  if (job) {
    ctx.fillStyle = ready ? '#4ADE80' : '#38BDF8';
    const pFill = Math.max(4, Math.round((24 * (ready ? 100 : pct)) / 100));
    ctx.beginPath();
    ctx.roundRect(-5, -11, pFill, 4, 2);
    ctx.fill();
  }

  // Glass blender jar
  ctx.fillStyle = '#E0F2FE';
  ctx.beginPath();
  ctx.roundRect(-20, -64, 40, 44, 10);
  ctx.fill();
  ctx.stroke();

  // Animated liquid inside jar
  const fillH = job ? (ready ? 34 : Math.max(12, Math.round(32 * (pct / 100)))) : 15;
  const wobble = job && !ready ? Math.sin(elapsedSec * 9) * 2.5 : 0;
  ctx.fillStyle = liquidColor;
  ctx.beginPath();
  ctx.roundRect(-16.5, -22 - fillH + wobble * 0.35, 33, fillH - wobble * 0.35, 6);
  ctx.fill();

  // Rotating blender blade cross + swirling ingredients when brewing
  const bladeSpin = job && !ready ? elapsedSec * 14 : 0.4;
  ctx.save();
  ctx.translate(0, -28);
  ctx.rotate(bladeSpin);
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = WORLD_INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-9.5, -2, 19, 4, 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (job && !ready) {
    const bobA = Math.sin(elapsedSec * 7.5) * 4.5;
    const bobB = Math.cos(elapsedSec * 6.8) * 4;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-7, -36 + bobA, 2.8, 0, Math.PI * 2);
    ctx.arc(8, -44 - bobA, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = outDef?.color ?? '#FACC15';
    ctx.beginPath();
    ctx.arc(bobB, -40 + bobA * 0.6, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vertical glass highlight streak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.beginPath();
  ctx.roundRect(-15, -59, 4.5, 32, 2.2);
  ctx.fill();

  // Blender lid + handle
  ctx.strokeStyle = WORLD_INK;
  ctx.lineWidth = 2;
  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.roundRect(-23, -72, 46, 10, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.roundRect(-8, -79, 16, 8, 4);
  ctx.fill();
  ctx.stroke();

  // Status label
  const label = ready
    ? 'Блендер · ГОТОВО! [E]'
    : job
      ? nearBlender
        ? `Блендер · ${pct}% [E]`
        : `Блендер · ${pct}%`
      : nearBlender
        ? 'Блендер · [E]'
        : 'Блендер';
  ctx.font = '800 11.5px "Rubik", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = THEME.world.hivePadTextStroke;
  ctx.lineWidth = 3.6;
  ctx.strokeText(label, 0, -89);
  ctx.fillStyle = ready ? '#86EFAC' : nearBlender ? '#FDE047' : '#FFFBEB';
  ctx.fillText(label, 0, -89);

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
    ctx.fillStyle = `${def.color}16`;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, def.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = def.accentColor;
    for (let k = 0; k < 4; k++) {
      const ang = sprinklerAnimPhase + (k * Math.PI) / 2;
      for (let d = 0; d < 2; d++) {
        const r = 20 + ((elapsedSec * 65 + k * 24 + d * 42) % (def.radius * 0.72));
        ctx.globalAlpha = Math.max(0.25, 1 - r / def.radius);
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * r, Math.sin(ang) * r, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = THEME.world.fieldShadow;
    ctx.beginPath();
    ctx.ellipse(0, 7, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = WORLD_INK;
    ctx.lineWidth = 1.8;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(0, 4, 15, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.arc(-4, -4, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(sprinklerAnimPhase);
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.roundRect(-17, -3.5, 34, 7, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-3.5, -17, 7, 34, 3.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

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
      px < viewMinX - 90 ||
      px > viewMaxX + 90 ||
      py < viewMinY - 90 ||
      py > viewMaxY + 90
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
      const pulse = 30 + Math.sin(elapsedSec * 5) * 4.5;
      ctx.fillStyle = THEME.world.planterReadyGlow;
      ctx.beginPath();
      ctx.arc(0, -8, pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (nectar) {
      ctx.strokeStyle = `${nectar.color}55`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 15, 29, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = THEME.world.fieldShadow;
    ctx.beginPath();
    ctx.ellipse(0, 16, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = WORLD_INK;
    ctx.lineWidth = 1.8;
    ctx.fillStyle = def.color;
    const isClay = entry.planterId === 'blue_clay' || entry.planterId === 'red_clay';
    ctx.beginPath();
    if (isClay) {
      ctx.moveTo(-18, -5);
      ctx.quadraticCurveTo(-21, 7, -11, 15.5);
      ctx.lineTo(11, 15.5);
      ctx.quadraticCurveTo(21, 7, 18, -5);
    } else {
      ctx.moveTo(-18, -5);
      ctx.lineTo(18, -5);
      ctx.lineTo(13, 15);
      ctx.lineTo(-13, 15);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Planter-specific pot ornamentation
    if (entry.planterId === 'candy') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, -3);
      ctx.lineTo(-6, 13);
      ctx.moveTo(-2, -3);
      ctx.lineTo(4, 13);
      ctx.moveTo(8, -3);
      ctx.lineTo(12, 9);
      ctx.stroke();
    } else if (isClay) {
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-15, 4);
      ctx.lineTo(15, 4);
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = WORLD_INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(4, 5);
      ctx.lineTo(0, 10);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (entry.planterId === 'ticket') {
      ctx.fillStyle = '#FFFBEB';
      ctx.strokeStyle = WORLD_INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-8, 1, 16, 9, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.arc(0, 5.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (entry.planterId === 'plastic') {
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-15, 2);
      ctx.lineTo(15, 2);
      ctx.moveTo(-13, 8);
      ctx.lineTo(13, 8);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.roundRect(-12, -2, 6, 14, 3);
      ctx.fill();
    }

    ctx.strokeStyle = WORLD_INK;
    ctx.lineWidth = 1.8;
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.roundRect(-21, -11, 42, 8.5, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = THEME.world.planterSoil;
    ctx.beginPath();
    ctx.ellipse(0, -8.5, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const stemH = 12 + ratio * 22;
    ctx.strokeStyle = WORLD_INK;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.quadraticCurveTo(Math.sin(elapsedSec * 2 + px) * 2.5, -9 - stemH * 0.5, 0, -9 - stemH);
    ctx.stroke();
    ctx.strokeStyle = THEME.world.planterSprout;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.quadraticCurveTo(Math.sin(elapsedSec * 2 + px) * 2.5, -9 - stemH * 0.5, 0, -9 - stemH);
    ctx.stroke();

    const leafScale = 0.6 + ratio * 0.6;
    ctx.fillStyle = THEME.world.planterSproutLeaf;
    ctx.strokeStyle = WORLD_INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-9 * leafScale, -13 - stemH * 0.42, 8.5 * leafScale, 4.2 * leafScale, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(9 * leafScale, -13 - stemH * 0.42, 8.5 * leafScale, 4.2 * leafScale, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (ratio >= 0.45) {
      const bloomR = 5.5 + ratio * 5;
      const sway = ready ? Math.sin(elapsedSec * 4.5) * 1.8 : 0;
      const petalCol = nectar?.color ?? def.accentColor;
      ctx.fillStyle = petalCol;
      ctx.strokeStyle = WORLD_INK;
      ctx.lineWidth = 1.3;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + elapsedSec * (ready ? 0.8 : 0);
        ctx.beginPath();
        ctx.arc(
          sway + Math.cos(a) * bloomR * 0.55,
          -12 - stemH + Math.sin(a) * bloomR * 0.55,
          bloomR * 0.52,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(sway, -12 - stemH, bloomR * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = THEME.world.planterBarBg;
    ctx.beginPath();
    ctx.roundRect(-24, 20, 48, 7, 3.5);
    ctx.fill();

    ctx.fillStyle = ready ? THEME.world.planterBarReady : THEME.world.planterBarFill;
    const barW = Math.max(4, Math.round(44 * ratio));
    ctx.beginPath();
    ctx.roundRect(-22, 21.5, barW, 4, 2);
    ctx.fill();

    ctx.font = '800 10px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = THEME.world.hivePadTextStroke;
    ctx.lineWidth = 3.2;
    const label = ready ? 'ГОТОВО! [E]' : `${Math.floor(ratio * 100)}%`;
    ctx.strokeText(label, 0, -24 - stemH);
    ctx.fillStyle = ready ? '#FEF08A' : '#FFFFFF';
    ctx.fillText(label, 0, -24 - stemH);

    ctx.restore();
  }
  ctx.restore();
}
