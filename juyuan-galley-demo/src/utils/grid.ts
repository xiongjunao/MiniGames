import { GridItemInstance, QualityTier, ShapeMatrix } from '../types';

export function rotateShape(shape: ShapeMatrix, rotation: 0 | 1 | 2 | 3): ShapeMatrix {
  let current = shape.map((row) => [...row]);
  for (let r = 0; r < rotation; r++) {
    const rows = current.length;
    const cols = current[0].length;
    const next: ShapeMatrix = Array.from({ length: cols }, () => Array(rows).fill(0));
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        next[x][rows - 1 - y] = current[y][x];
      }
    }
    current = next;
  }
  return current;
}

export function getShapeCells(
  shape: ShapeMatrix,
  x: number,
  y: number,
  rotation: 0 | 1 | 2 | 3
): Array<{ x: number; y: number }> {
  const rotated = rotateShape(shape, rotation);
  const cells: Array<{ x: number; y: number }> = [];
  for (let dy = 0; dy < rotated.length; dy++) {
    for (let dx = 0; dx < rotated[0].length; dx++) {
      if (rotated[dy][dx] === 1) {
        cells.push({ x: x + dx, y: y + dy });
      }
    }
  }
  return cells;
}

export function canPlaceShape(
  width: number,
  height: number,
  existingItems: Array<{ uid: string; x: number; y: number; rotation: 0 | 1 | 2 | 3; shape: ShapeMatrix }>,
  shape: ShapeMatrix,
  x: number,
  y: number,
  rotation: 0 | 1 | 2 | 3,
  ignoreUid?: string
): boolean {
  const targetCells = getShapeCells(shape, x, y, rotation);
  for (const c of targetCells) {
    if (c.x < 0 || c.y < 0 || c.x >= width || c.y >= height) return false;
  }

  const occupied = new Set<string>();
  for (const item of existingItems) {
    if (item.uid === ignoreUid) continue;
    const cells = getShapeCells(item.shape, item.x, item.y, item.rotation);
    for (const c of cells) {
      occupied.add(`${c.x},${c.y}`);
    }
  }

  for (const c of targetCells) {
    if (occupied.has(`${c.x},${c.y}`)) return false;
  }
  return true;
}

export function findFreePlacement(
  width: number,
  height: number,
  existingItems: Array<{ uid: string; x: number; y: number; rotation: 0 | 1 | 2 | 3; shape: ShapeMatrix }>,
  shape: ShapeMatrix,
  preferredRotation: 0 | 1 | 2 | 3 = 0
): { x: number; y: number; rotation: 0 | 1 | 2 | 3 } | null {
  const rotations: Array<0 | 1 | 2 | 3> = [
    preferredRotation,
    (((preferredRotation + 1) % 4) as 0 | 1 | 2 | 3),
    (((preferredRotation + 2) % 4) as 0 | 1 | 2 | 3),
    (((preferredRotation + 3) % 4) as 0 | 1 | 2 | 3),
  ];

  for (const rot of rotations) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (canPlaceShape(width, height, existingItems, shape, x, y, rot)) {
          return { x, y, rotation: rot };
        }
      }
    }
  }
  return null;
}

export const QUALITY_SCORE_MAP: Record<QualityTier, number> = {
  C: 1,
  B: 2,
  A: 3,
  S: 4,
};

export const QUALITY_LABEL: Record<QualityTier, string> = {
  C: '普通',
  B: '优良',
  A: '精选',
  S: '珍品',
};

export const QUALITY_PRICE_MULT: Record<QualityTier, number> = {
  C: 1.0,
  B: 1.35,
  A: 1.85,
  S: 2.6,
};

export const QUALITY_COLOR: Record<QualityTier, string> = {
  C: '#94A3B8',
  B: '#38BDF8',
  A: '#34D399',
  S: '#F5C518',
};

export function scoreToQuality(score: number): QualityTier {
  if (score >= 86) return 'S';
  if (score >= 68) return 'A';
  if (score >= 48) return 'B';
  return 'C';
}

export function dishQualityFromScore(avgQualityNum: number, perfectOil: boolean, perfectCook: boolean): QualityTier {
  let score = avgQualityNum;
  if (perfectOil) score += 0.35;
  if (perfectCook) score += 0.45;
  if (score >= 3.65) return 'S';
  if (score >= 2.75) return 'A';
  if (score >= 1.85) return 'B';
  return 'C';
}

let uidCounter = 100;
export function nextUid(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

export function sortItemsByAreaDesc<T extends { shape: ShapeMatrix }>(items: T[]): T[] {
  const area = (s: ShapeMatrix) => s.flat().reduce((a, b) => a + b, 0);
  return [...items].sort((a, b) => area(b.shape) - area(a.shape));
}

export function countItemsByDef(items: GridItemInstance[]): Record<string, number> {
  const counts: Record<string, number> = {};
  const walk = (list: GridItemInstance[]) => {
    for (const item of list) {
      counts[item.defId] = (counts[item.defId] ?? 0) + item.count;
      if (item.contents && item.contents.length > 0) {
        walk(item.contents);
      }
    }
  };
  walk(items);
  return counts;
}

export function getGroupTransformedItems(
  entries: Array<{ item: GridItemInstance; relX: number; relY: number }>,
  groupWidth: number,
  groupHeight: number,
  groupRotation: 0 | 1 | 2 | 3,
  getShape: (defId: string) => ShapeMatrix
): {
  width: number;
  height: number;
  items: Array<{
    item: GridItemInstance;
    relX: number;
    relY: number;
    rotation: 0 | 1 | 2 | 3;
  }>;
} {
  let w = groupWidth;
  let h = groupHeight;
  let current = entries.map((e) => ({
    item: e.item,
    relX: e.relX,
    relY: e.relY,
    rotation: e.item.rotation,
  }));

  for (let r = 0; r < groupRotation; r++) {
    const nextW = h;
    const nextH = w;
    current = current.map((e) => {
      const rotShape = rotateShape(getShape(e.item.defId), e.rotation);
      const itemH = rotShape.length;
      const newX = h - (e.relY + itemH);
      const newY = e.relX;
      return {
        item: e.item,
        relX: newX,
        relY: newY,
        rotation: (((e.rotation + 1) % 4) as 0 | 1 | 2 | 3),
      };
    });
    w = nextW;
    h = nextH;
  }

  return { width: w, height: h, items: current };
}

export function canPlaceGroup(
  boardW: number,
  boardH: number,
  existingItems: Array<{ uid: string; x: number; y: number; rotation: 0 | 1 | 2 | 3; shape: ShapeMatrix }>,
  transformedItems: Array<{ item: GridItemInstance; relX: number; relY: number; rotation: 0 | 1 | 2 | 3 }>,
  baseX: number,
  baseY: number,
  getShape: (defId: string) => ShapeMatrix,
  ignoreUids?: Set<string>
): boolean {
  const occupied = new Set<string>();
  for (const ex of existingItems) {
    if (ignoreUids?.has(ex.uid)) continue;
    for (const c of getShapeCells(ex.shape, ex.x, ex.y, ex.rotation)) {
      occupied.add(`${c.x},${c.y}`);
    }
  }

  for (const entry of transformedItems) {
    const shape = getShape(entry.item.defId);
    const cells = getShapeCells(shape, baseX + entry.relX, baseY + entry.relY, entry.rotation);
    for (const c of cells) {
      if (c.x < 0 || c.y < 0 || c.x >= boardW || c.y >= boardH) return false;
      if (occupied.has(`${c.x},${c.y}`)) return false;
      occupied.add(`${c.x},${c.y}`);
    }
  }
  return true;
}

export function autoArrangeItems(
  width: number,
  height: number,
  items: GridItemInstance[],
  getShape: (defId: string) => ShapeMatrix,
  mode: 'compact' | 'category' = 'compact',
  getCategoryRank?: (defId: string) => number
): GridItemInstance[] {
  const sorted = [...items].sort((a, b) => {
    if (mode === 'category' && getCategoryRank) {
      const catDiff = getCategoryRank(a.defId) - getCategoryRank(b.defId);
      if (catDiff !== 0) return catDiff;
      if (a.defId !== b.defId) return a.defId.localeCompare(b.defId);
      const qDiff = QUALITY_SCORE_MAP[b.quality] - QUALITY_SCORE_MAP[a.quality];
      if (qDiff !== 0) return qDiff;
    }
    const areaA = getShape(a.defId).flat().reduce((s, v) => s + v, 0);
    const areaB = getShape(b.defId).flat().reduce((s, v) => s + v, 0);
    return areaB - areaA;
  });
  const placed: GridItemInstance[] = [];
  for (const it of sorted) {
    const shape = getShape(it.defId);
    const check = placed.map((p) => ({
      uid: p.uid,
      x: p.x,
      y: p.y,
      rotation: p.rotation,
      shape: getShape(p.defId),
    }));
    const slot = findFreePlacement(width, height, check, shape, 0);
    if (slot) {
      placed.push({ ...it, x: slot.x, y: slot.y, rotation: slot.rotation });
    } else {
      placed.push(it);
    }
  }
  return placed;
}
