import React from 'react';
import { HYDRO_MODULES, ITEM_DEFS, RECIPE_BY_ID } from '../data/gameData';
import { DragPayload } from '../types';
import { getGroupTransformedItems, rotateShape } from '../utils/grid';
import { HydroIcon, ItemSprite } from './Sprites';

interface FloatingDragPreviewProps {
  drag: DragPayload | null;
  cellSize: number;
}

export const FloatingDragPreview: React.FC<FloatingDragPreviewProps> = ({ drag, cellSize }) => {
  if (!drag) return null;

  // Multi-item group drag preview!
  if (drag.groupEntries && drag.groupWidth && drag.groupHeight) {
    const transformed = getGroupTransformedItems(
      drag.groupEntries,
      drag.groupWidth,
      drag.groupHeight,
      drag.rotation,
      (id) => ITEM_DEFS[id]?.shape ?? [[1]]
    );
    const totalW = transformed.width * cellSize;
    const totalH = transformed.height * cellSize;

    return (
      <div
        className="drag-ghost-grid"
        style={{
          left: drag.pointerX - totalW / 2,
          top: drag.pointerY - totalH / 2,
          width: totalW,
          height: totalH,
        }}
      >
        {transformed.items.map((entry) => {
          const def = ITEM_DEFS[entry.item.defId];
          if (!def) return null;
          const rotShape = rotateShape(def.shape, entry.rotation);
          const w = rotShape[0].length * cellSize;
          const h = rotShape.length * cellSize;
          const capRatio =
            def.maxCapacity && typeof entry.item.capacity === 'number'
              ? entry.item.capacity / def.maxCapacity
              : 1;
          const containerFill =
            def.category === 'container'
              ? def.id === 'plate_stack'
                ? (entry.item.contents?.length ?? 0) / 6
                : Math.min(1, (entry.item.contents?.length ?? 0) / 8)
              : 1;
          const baseW = def.shape[0].length * cellSize;
          const baseH = def.shape.length * cellSize;
          const rotDeg = entry.rotation * 90;
          return (
            <div
              key={entry.item.uid}
              className="px-drag-box px-drag-group-piece px-drag-fullbleed"
              style={{
                left: entry.relX * cellSize,
                top: entry.relY * cellSize,
                width: w,
                height: h,
              }}
            >
              <div
                className="px-full-rot-box"
                style={{
                  width: baseW,
                  height: baseH,
                  transform: def.category !== 'container' && rotDeg ? `rotate(${rotDeg}deg)` : undefined,
                }}
              >
                <ItemSprite
                  defId={entry.item.defId}
                  fillBox
                  wok={entry.item.wok}
                  fillRatio={def.category === 'container' ? containerFill : capRatio}
                />
              </div>
            </div>
          );
        })}
        <span className="px-drag-group-badge mono">×{transformed.items.length}</span>
      </div>
    );
  }

  if (drag.source === 'wok_ready' && drag.item?.wok?.matchedRecipeId) {
    const recipe = RECIPE_BY_ID[drag.item.wok.matchedRecipeId];
    return (
      <div className="drag-ghost-pill" style={{ left: drag.pointerX, top: drag.pointerY }}>
        <div className="px-drag-dish-pill">
          <ItemSprite defId={recipe.dishDefId} size={34} />
        </div>
      </div>
    );
  }

  if (drag.hydroModuleId) {
    const mod = HYDRO_MODULES[drag.hydroModuleId];
    if (!mod) return null;
    const rotated = rotateShape(mod.shape, drag.rotation);
    const rows = rotated.length;
    const cols = rotated[0].length;
    const sz = 58;
    return (
      <div
        className="drag-ghost-grid"
        style={{
          left: drag.pointerX - (cols * sz) / 2,
          top: drag.pointerY - (rows * sz) / 2,
          width: cols * sz,
          height: rows * sz,
        }}
      >
        <div className="px-drag-box" style={{ borderColor: mod.accentColor }}>
          <HydroIcon moduleId={mod.id} size={34} />
        </div>
      </div>
    );
  }

  if (!drag.item) return null;
  const def = ITEM_DEFS[drag.item.defId];
  if (!def) return null;
  const rotated = rotateShape(def.shape, drag.rotation);
  const rows = rotated.length;
  const cols = rotated[0].length;
  const pixelW = cols * cellSize;
  const pixelH = rows * cellSize;
  const capacityRatio =
    def.maxCapacity && typeof drag.item.capacity === 'number'
      ? drag.item.capacity / def.maxCapacity
      : 1;
  const containerFill =
    def.category === 'container'
      ? def.id === 'plate_stack'
        ? (drag.item.contents?.length ?? 0) / 6
        : Math.min(1, (drag.item.contents?.length ?? 0) / 8)
      : 1;

  const baseW = def.shape[0].length * cellSize;
  const baseH = def.shape.length * cellSize;
  const rotDeg = drag.rotation * 90;

  return (
    <div
      className="drag-ghost-grid"
      style={{
        left: drag.pointerX - pixelW / 2,
        top: drag.pointerY - pixelH / 2,
        width: pixelW,
        height: pixelH,
      }}
    >
      <div className="px-drag-box px-drag-fullbleed">
        <div
          className="px-full-rot-box"
          style={{
            width: baseW,
            height: baseH,
            transform: def.category !== 'container' && rotDeg ? `rotate(${rotDeg}deg)` : undefined,
          }}
        >
          <ItemSprite
            defId={drag.item.defId}
            fillBox
            wok={drag.item.wok}
            fillRatio={def.category === 'container' ? containerFill : capacityRatio}
          />
        </div>
      </div>
    </div>
  );
};
