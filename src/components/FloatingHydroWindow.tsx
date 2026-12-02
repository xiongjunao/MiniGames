import React, { useRef, useState } from 'react';
import { HYDRO_MODULES } from '../data/gameData';
import {
  DragPayload,
  HoverInspectInfo,
  HydroPlacedItem,
  OpenContainerWindow,
} from '../types';
import { canPlaceShape, getShapeCells, QUALITY_COLOR, rotateShape } from '../utils/grid';
import { computeHydroGridMetrics, evaluateCropItemMetrics } from '../utils/hydro';
import { HydroIcon } from './Sprites';

interface FloatingHydroWindowProps {
  win: OpenContainerWindow;
  farmWidth: number;
  farmHeight: number;
  hydroItems: HydroPlacedItem[];
  drag: DragPayload | null;
  hoverCell: { boardId: string; x: number; y: number } | null;
  onMoveWindow: (containerUid: string, x: number, y: number) => void;
  onClose: (containerUid: string) => void;
  onStartHydroDrag: (
    e: React.PointerEvent,
    source: 'hydro_palette' | 'hydro_grid',
    moduleId: string,
    hydroUid?: string,
    rotation?: 0 | 1 | 2 | 3
  ) => void;
  onRemoveHydroItem: (uid: string) => void;
  onHarvestAll: () => void;
  onHoverItem: (info: HoverInspectInfo | null) => void;
}

export const FloatingHydroWindow: React.FC<FloatingHydroWindowProps> = ({
  win,
  farmWidth,
  farmHeight,
  hydroItems,
  drag,
  hoverCell,
  onMoveWindow,
  onClose,
  onStartHydroDrag,
  onRemoveHydroItem,
  onHarvestAll,
  onHoverItem,
}) => {
  const [overlay, setOverlay] = useState<'quality' | 'water' | 'light' | 'nutrient'>('quality');
  const dragWinRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  const cellSize = 48;
  const { cells: hydroMetrics, poweredPipeKeys } = computeHydroGridMetrics(
    farmWidth,
    farmHeight,
    hydroItems
  );
  const readyCropsCount = hydroItems.filter(
    (h) => HYDRO_MODULES[h.moduleId]?.category === 'crop' && h.readyToHarvest
  ).length;

  let ghostCells = new Set<string>();
  let ghostValid = false;
  if (drag && drag.hydroModuleId && hoverCell && hoverCell.boardId === 'hydro') {
    const mod = HYDRO_MODULES[drag.hydroModuleId];
    if (mod) {
      const existing = hydroItems.map((h) => ({
        uid: h.uid,
        x: h.x,
        y: h.y,
        rotation: h.rotation,
        shape: HYDRO_MODULES[h.moduleId]?.shape ?? [[1]],
      }));
      ghostValid = canPlaceShape(
        farmWidth,
        farmHeight,
        existing,
        mod.shape,
        hoverCell.x,
        hoverCell.y,
        drag.rotation,
        drag.source === 'hydro_grid' ? drag.hydroUid : undefined
      );
      ghostCells = new Set(
        getShapeCells(mod.shape, hoverCell.x, hoverCell.y, drag.rotation).map(
          (c) => `${c.x},${c.y}`
        )
      );
    }
  }

  const handleHeaderPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    dragWinRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
    };

    const onMove = (ev: PointerEvent) => {
      if (!dragWinRef.current) return;
      const nx = Math.max(
        10,
        Math.min(window.innerWidth - 340, dragWinRef.current.origX + (ev.clientX - dragWinRef.current.startX))
      );
      const ny = Math.max(
        10,
        Math.min(window.innerHeight - 280, dragWinRef.current.origY + (ev.clientY - dragWinRef.current.startY))
      );
      onMoveWindow(win.containerUid, nx, ny);
    };

    const onUp = () => {
      dragWinRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      className="px-container-win px-hydro-win"
      style={{ left: win.x, top: win.y }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Unified Deep Space Pawnshop Container Window Header */}
      <div className="px-cwin-header" onPointerDown={handleHeaderPointerDown}>
        <div className="px-cwin-title">
          <span className="px-cwin-dot" style={{ backgroundColor: '#6DC5E8' }} />
          <strong>生态培育舱</strong>
          <span className="mono px-cwin-dim">
            {farmWidth}×{farmHeight}
          </span>
        </div>
        <div className="px-cwin-actions">
          <button
            className={`px-cwin-sort ${readyCropsCount > 0 ? 'harvest-pulse' : ''}`}
            disabled={readyCropsCount === 0}
            onClick={onHarvestAll}
          >
            {readyCropsCount > 0 ? `✦ 收获(${readyCropsCount})` : '已收'}
          </button>
          <button className="px-cwin-close" onClick={() => onClose(win.containerUid)}>
            ×
          </button>
        </div>
      </div>

      {/* Subtle Overlay Switch Strip */}
      <div className="px-cwin-sub hydro-cwin-sub">
        <div className="hydro-drawer-ov">
          {(['quality', 'water', 'light', 'nutrient'] as const).map((k) => (
            <button
              key={k}
              className={overlay === k ? 'ov-on' : ''}
              onClick={() => setOverlay(k)}
            >
              {k === 'quality' ? '品质' : k === 'water' ? '水质' : k === 'light' ? '光照' : '肥力'}
            </button>
          ))}
        </div>
        <span className="mono">位置：仓库</span>
      </div>

      {/* UNIFIED DARK PLUM GRID INTERIOR (Identical style to Warehouse & Basket!) */}
      <div className="px-cwin-body">
        <div className="px-grid-frame px-grid-container">
          <div
            className="px-grid-surface"
            data-drop-board="hydro"
            data-cell-size={cellSize}
            data-grid-w={farmWidth}
            data-grid-h={farmHeight}
            style={{
              width: farmWidth * cellSize,
              height: farmHeight * cellSize,
              gridTemplateColumns: `repeat(${farmWidth}, ${cellSize}px)`,
              gridTemplateRows: `repeat(${farmHeight}, ${cellSize}px)`,
            }}
          >
            {Array.from({ length: farmWidth * farmHeight }).map((_, idx) => {
              const cx = idx % farmWidth;
              const cy = Math.floor(idx / farmWidth);
              const m = hydroMetrics[cy][cx];
              const key = `${cx},${cy}`;
              const isGhost = ghostCells.has(key);

              let tint = 'transparent';
              let label: string = m.predictedQuality;
              let labelColor = QUALITY_COLOR[m.predictedQuality];
              if (overlay === 'water') {
                tint = `rgba(91, 163, 201, ${(m.water - 30) / 130})`;
                label = `${m.water}`;
                labelColor = '#7CC7D9';
              } else if (overlay === 'light') {
                tint = `rgba(229, 185, 76, ${(m.light - 30) / 130})`;
                label = `${m.light}`;
                labelColor = '#E8BF5A';
              } else if (overlay === 'nutrient') {
                tint = `rgba(169, 120, 201, ${(m.nutrient - 20) / 130})`;
                label = `${m.nutrient}`;
                labelColor = '#C99CE6';
              } else {
                tint =
                  m.predictedQuality === 'S'
                    ? 'rgba(229, 185, 76, 0.16)'
                    : m.predictedQuality === 'A'
                    ? 'rgba(102, 168, 91, 0.14)'
                    : m.predictedQuality === 'B'
                    ? 'rgba(91, 163, 201, 0.1)'
                    : 'transparent';
              }

              return (
                <div
                  key={key}
                  className={`px-cell hydro-unified-cell ${
                    isGhost ? (ghostValid ? 'px-cell-valid' : 'px-cell-invalid') : ''
                  }`}
                  style={{ backgroundColor: isGhost ? undefined : tint }}
                >
                  <span className="hydro-cell-metric mono" style={{ color: labelColor }}>
                    {label}
                  </span>
                </div>
              );
            })}

            {hydroItems.map((item) => {
              const mod = HYDRO_MODULES[item.moduleId];
              if (!mod) return null;
              const rotated = rotateShape(mod.shape, item.rotation);
              const rows = rotated.length;
              const cols = rotated[0].length;
              const isDragging = drag?.hydroUid === item.uid;
              const cropEval =
                mod.category === 'crop' ? evaluateCropItemMetrics(item, hydroMetrics) : null;
              const isPipePowered =
                mod.deviceType === 'pipe' && poweredPipeKeys.has(`${item.x},${item.y}`);
              const cellMetric = hydroMetrics[item.y]?.[item.x];

              const pushHover = (e: React.PointerEvent) =>
                onHoverItem({
                  kind: 'hydro',
                  hydroItem: item,
                  hydroEval: {
                    quality: cropEval?.quality ?? cellMetric?.predictedQuality ?? 'C',
                    yieldCount: cropEval?.yieldCount ?? mod.baseYield ?? 0,
                    water: cellMetric?.water ?? 0,
                    light: cellMetric?.light ?? 0,
                    nutrient: cellMetric?.nutrient ?? 0,
                  },
                  clientX: e.clientX,
                  clientY: e.clientY,
                });

              return (
                <div
                  key={item.uid}
                  className={`px-item px-hydro-unified-item ${isDragging ? 'px-item-ghosted' : ''} ${
                    isPipePowered ? 'hydro-pipe-powered' : ''
                  } ${item.readyToHarvest ? 'hydro-item-ready' : ''}`}
                  style={{
                    left: item.x * cellSize,
                    top: item.y * cellSize,
                    width: cols * cellSize,
                    height: rows * cellSize,
                    pointerEvents: isDragging ? 'none' : 'auto',
                  }}
                  onPointerEnter={pushHover}
                  onPointerMove={pushHover}
                  onPointerLeave={() => onHoverItem(null)}
                  onPointerDown={(e) => {
                    if (e.button !== 0 || (e.target as HTMLElement).closest('.hydro-del')) return;
                    e.preventDefault();
                    onStartHydroDrag(e, 'hydro_grid', item.moduleId, item.uid, item.rotation);
                  }}
                >
                  <div className="px-item-inner px-item-pure hydro-pure-tile">
                    <HydroIcon moduleId={mod.id} size={Math.min(cols, rows) * cellSize - 10} />
                    {cropEval && (
                      <span
                        className="px-badge-q"
                        style={{
                          backgroundColor: QUALITY_COLOR[cropEval.quality],
                          color: '#141918',
                        }}
                      >
                        {cropEval.quality}×{cropEval.yieldCount}
                      </span>
                    )}
                    {item.readyToHarvest && <span className="hydro-ready-dot">熟</span>}
                    <button
                      className="hydro-del"
                      title="拆除返还70%"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveHydroItem(item.uid);
                      }}
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
