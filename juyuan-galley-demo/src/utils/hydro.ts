import { HYDRO_MODULES } from '../data/gameData';
import { HydroCellMetrics, HydroPlacedItem } from '../types';
import { getShapeCells, scoreToQuality } from './grid';

export function computeHydroGridMetrics(
  width: number,
  height: number,
  items: HydroPlacedItem[]
): {
  cells: HydroCellMetrics[][];
  poweredPipeKeys: Set<string>;
} {
  const cells: HydroCellMetrics[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => ({
      water: 35,
      light: 35,
      nutrient: 25,
      score: 32,
      predictedQuality: 'C',
      bonusYield: false,
      pipePowered: false,
    }))
  );

  const purifierCells: Array<{ x: number; y: number }> = [];
  const pipeCellMap = new Map<string, { x: number; y: number }>();
  const lampCells: Array<{ x: number; y: number }> = [];
  const pumpCells: Array<{ x: number; y: number }> = [];

  for (const item of items) {
    const def = HYDRO_MODULES[item.moduleId];
    if (!def || def.category !== 'device') continue;
    const occupied = getShapeCells(def.shape, item.x, item.y, item.rotation);
    if (def.deviceType === 'purifier') purifierCells.push(...occupied);
    if (def.deviceType === 'pipe') {
      for (const c of occupied) pipeCellMap.set(`${c.x},${c.y}`, c);
    }
    if (def.deviceType === 'lamp') lampCells.push(...occupied);
    if (def.deviceType === 'pump') pumpCells.push(...occupied);
  }

  // BFS from purifier cells through orthogonal pipe cells (Endfield pipeline conduction!)
  const poweredPipeKeys = new Set<string>();
  const queue: Array<{ x: number; y: number }> = [...purifierCells];
  const visited = new Set<string>(purifierCells.map((c) => `${c.x},${c.y}`));
  const dirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const d of dirs) {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      const key = `${nx},${ny}`;
      if (!visited.has(key) && pipeCellMap.has(key)) {
        visited.add(key);
        poweredPipeKeys.add(key);
        queue.push({ x: nx, y: ny });
      }
    }
  }

  // Apply Water from Purifiers (+42 orthogonal neighbors)
  const addWater = (x: number, y: number, amt: number) => {
    if (x >= 0 && y >= 0 && x < width && y < height) {
      cells[y][x].water = Math.min(100, cells[y][x].water + amt);
    }
  };

  for (const p of purifierCells) {
    addWater(p.x, p.y, 45);
    for (const d of dirs) addWater(p.x + d.dx, p.y + d.dy, 42);
  }

  // Apply Water from powered pipes (+30 orthogonal neighbors)
  for (const key of poweredPipeKeys) {
    const p = pipeCellMap.get(key)!;
    cells[p.y][p.x].pipePowered = true;
    addWater(p.x, p.y, 35);
    for (const d of dirs) addWater(p.x + d.dx, p.y + d.dy, 30);
  }

  // Apply Light from Lamps (+45 to 3x3 around each occupied lamp cell, capped per lamp)
  const lampInfluenced = new Set<string>();
  for (const item of items) {
    const def = HYDRO_MODULES[item.moduleId];
    if (def?.deviceType !== 'lamp') continue;
    const occupied = getShapeCells(def.shape, item.x, item.y, item.rotation);
    const localAffected = new Set<string>();
    for (const c of occupied) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = c.x + dx;
          const ny = c.y + dy;
          if (nx >= 0 && ny >= 0 && nx < width && ny < height) {
            localAffected.add(`${nx},${ny}`);
          }
        }
      }
    }
    for (const key of localAffected) {
      const [sx, sy] = key.split(',').map(Number);
      cells[sy][sx].light = Math.min(100, cells[sy][sx].light + 45);
      lampInfluenced.add(key);
    }
  }

  // Apply Nutrient from Pumps (+45 in cross range 2)
  for (const p of pumpCells) {
    cells[p.y][p.x].nutrient = Math.min(100, cells[p.y][p.x].nutrient + 45);
    for (const d of dirs) {
      for (let step = 1; step <= 2; step++) {
        const nx = p.x + d.dx * step;
        const ny = p.y + d.dy * step;
        if (nx >= 0 && ny >= 0 && nx < width && ny < height) {
          cells[ny][nx].nutrient = Math.min(100, cells[ny][nx].nutrient + 45);
        }
      }
    }
  }

  // Finalize cell scores
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const c = cells[y][x];
      c.score = Math.round(c.water * 0.46 + c.light * 0.3 + c.nutrient * 0.24);
      c.predictedQuality = scoreToQuality(c.score);
      c.bonusYield = c.nutrient >= 70;
    }
  }

  return { cells, poweredPipeKeys };
}

export function evaluateCropItemMetrics(
  item: HydroPlacedItem,
  metrics: HydroCellMetrics[][]
): {
  water: number;
  light: number;
  nutrient: number;
  score: number;
  quality: 'C' | 'B' | 'A' | 'S';
  yieldCount: number;
} {
  const def = HYDRO_MODULES[item.moduleId];
  if (!def) {
    return { water: 35, light: 35, nutrient: 25, score: 32, quality: 'C', yieldCount: 1 };
  }
  const occupied = getShapeCells(def.shape, item.x, item.y, item.rotation);
  let w = 0;
  let l = 0;
  let n = 0;
  for (const c of occupied) {
    const cell = metrics[c.y]?.[c.x];
    if (cell) {
      w += cell.water;
      l += cell.light;
      n += cell.nutrient;
    }
  }
  const cnt = Math.max(1, occupied.length);
  const water = Math.round(w / cnt);
  const light = Math.round(l / cnt);
  const nutrient = Math.round(n / cnt);
  const score = Math.round(water * 0.46 + light * 0.3 + nutrient * 0.24);
  const quality = scoreToQuality(score);
  const baseYield = def.baseYield ?? 1;
  const yieldCount = baseYield + (nutrient >= 70 ? 1 : 0);
  return { water, light, nutrient, score, quality, yieldCount };
}
