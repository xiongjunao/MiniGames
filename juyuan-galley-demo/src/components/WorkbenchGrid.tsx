import React from 'react';
import { ITEM_DEFS, RECIPE_BY_ID } from '../data/gameData';
import { DragPayload, GridItemInstance, HoverInspectInfo, MarqueeRect } from '../types';
import {
  canPlaceGroup,
  canPlaceShape,
  getGroupTransformedItems,
  getShapeCells,
  QUALITY_COLOR,
  rotateShape,
} from '../utils/grid';
import { ItemSprite } from './Sprites';

interface WorkbenchGridProps {
  boardId: string; // 'storage' | 'workbench' | 'container:<uid>'
  labelLeft: string;
  labelRight: string;
  width: number;
  height: number;
  cellSize: number;
  items: GridItemInstance[];
  drag: DragPayload | null;
  hoverCell: { boardId: string; x: number; y: number } | null;
  hoverTarget: string | null;
  isService: boolean;
  openContainerUids?: Set<string>;
  selectedUids?: Set<string>;
  equippedItemUid?: string | null;
  marquee?: MarqueeRect | null;
  hydroReadyCount?: number;
  onStartDrag: (
    e: React.PointerEvent,
    source: 'storage' | 'workbench' | 'container' | 'wok_ready',
    item: GridItemInstance
  ) => void;
  onStartMarquee?: (e: React.PointerEvent, boardId: string, surfaceEl: HTMLElement) => void;
  onItemContextMenu?: (e: React.MouseEvent, boardId: string, item: GridItemInstance) => void;
  onGridContextMenu?: (e: React.MouseEvent, boardId: string) => void;
  onHoverItem?: (info: HoverInspectInfo | null) => void;
  onUseEquippedOnWok?: (wokUid: string) => boolean;
  onQuickTransfer?: (item: GridItemInstance) => void;
  onOpenContainer?: (item: GridItemInstance, clientX: number, clientY: number) => void;
  onPlateFromWok?: (wokUid: string) => void;
  onClearBurntWok?: (wokUid: string) => void;
}

export const WorkbenchGrid: React.FC<WorkbenchGridProps> = ({
  boardId,
  labelLeft,
  labelRight,
  width,
  height,
  cellSize,
  items,
  drag,
  hoverCell,
  hoverTarget,
  isService,
  openContainerUids,
  selectedUids,
  equippedItemUid,
  marquee,
  hydroReadyCount = 0,
  onStartDrag,
  onStartMarquee,
  onItemContextMenu,
  onGridContextMenu,
  onHoverItem,
  onUseEquippedOnWok,
  onPlateFromWok,
  onClearBurntWok,
}) => {
  const existingForCheck = items.map((it) => ({
    uid: it.uid,
    x: it.x,
    y: it.y,
    rotation: it.rotation,
    shape: ITEM_DEFS[it.defId]?.shape ?? [[1]],
  }));

  const isContainerBoard = boardId.startsWith('container:');
  const containerUid = isContainerBoard ? boardId.slice('container:'.length) : undefined;

  const draggedGroupUidSet = drag?.groupEntries
    ? new Set(drag.groupEntries.map((g) => g.item.uid))
    : null;

  let ghostCells = new Set<string>();
  let ghostValid = false;
  if (
    drag &&
    hoverCell &&
    hoverCell.boardId === boardId &&
    !hoverTarget?.startsWith('wok:') &&
    !hoverTarget?.startsWith('container_item:')
  ) {
    const sameSource =
      drag.source === boardId ||
      (drag.source === 'container' && drag.sourceContainerUid === containerUid);

    if (drag.groupEntries && drag.groupWidth && drag.groupHeight) {
      const transformed = getGroupTransformedItems(
        drag.groupEntries,
        drag.groupWidth,
        drag.groupHeight,
        drag.rotation,
        (id) => ITEM_DEFS[id]?.shape ?? [[1]]
      );
      ghostValid = canPlaceGroup(
        width,
        height,
        existingForCheck,
        transformed.items,
        hoverCell.x,
        hoverCell.y,
        (id) => ITEM_DEFS[id]?.shape ?? [[1]],
        sameSource ? draggedGroupUidSet ?? undefined : undefined
      );
      for (const entry of transformed.items) {
        const sh = ITEM_DEFS[entry.item.defId]?.shape ?? [[1]];
        for (const c of getShapeCells(
          sh,
          hoverCell.x + entry.relX,
          hoverCell.y + entry.relY,
          entry.rotation
        )) {
          ghostCells.add(`${c.x},${c.y}`);
        }
      }
    } else {
      const def =
        drag.source === 'wok_ready'
          ? ITEM_DEFS.dish_greens
          : drag.item
          ? ITEM_DEFS[drag.item.defId]
          : null;
      if (def) {
        ghostValid = canPlaceShape(
          width,
          height,
          existingForCheck,
          def.shape,
          hoverCell.x,
          hoverCell.y,
          drag.rotation,
          sameSource ? drag.item?.uid : undefined
        );
        const cells = getShapeCells(def.shape, hoverCell.x, hoverCell.y, drag.rotation);
        ghostCells = new Set(cells.map((c) => `${c.x},${c.y}`));
      }
    }
  }

  const activeMarquee = marquee && marquee.boardId === boardId ? marquee : null;
  const selectedCountOnBoard = selectedUids ? selectedUids.size : 0;

  return (
    <div className={`px-grid-frame px-grid-${isContainerBoard ? 'container' : boardId}`}>
      <div className="px-grid-bar">
        <span>
          {labelLeft}
          {selectedCountOnBoard > 0 && (
            <em className="px-sel-pill">已框选 {selectedCountOnBoard} 件</em>
          )}
        </span>
        <span className="mono">{labelRight}</span>
      </div>

      <div
        className="px-grid-surface"
        data-drop-board={boardId}
        data-cell-size={cellSize}
        data-grid-w={width}
        data-grid-h={height}
        style={{
          width: width * cellSize,
          height: height * cellSize,
          gridTemplateColumns: `repeat(${width}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${height}, ${cellSize}px)`,
        }}
        onPointerDown={(e) => {
          if (e.button !== 0 || !onStartMarquee) return;
          if ((e.target as HTMLElement).closest('.px-item')) return;
          e.preventDefault();
          onStartMarquee(e, boardId, e.currentTarget);
        }}
        onContextMenu={(e) => {
          if (drag) return;
          if ((e.target as HTMLElement).closest('.px-item')) return;
          if (onGridContextMenu) {
            e.preventDefault();
            onGridContextMenu(e, boardId);
          }
        }}
      >
        {Array.from({ length: width * height }).map((_, idx) => {
          const cx = idx % width;
          const cy = Math.floor(idx / width);
          const key = `${cx},${cy}`;
          const isGhost = ghostCells.has(key);
          return (
            <div
              key={key}
              className={`px-cell ${
                isGhost ? (ghostValid ? 'px-cell-valid' : 'px-cell-invalid') : ''
              }`}
            />
          );
        })}

        {items.map((item) => {
          const def = ITEM_DEFS[item.defId];
          if (!def) return null;

          const rotated = rotateShape(def.shape, item.rotation);
          const rows = rotated.length;
          const cols = rotated[0].length;
          const pixelW = cols * cellSize;
          const pixelH = rows * cellSize;
          const isVertical = rows > cols;

          const isWok = def.category === 'wok' && item.wok;
          const isContainer = def.category === 'container';
          const isBeingDragged =
            drag?.item?.uid === item.uid || Boolean(draggedGroupUidSet?.has(item.uid));
          const isSelected = Boolean(selectedUids?.has(item.uid));
          const isWokHovered = isWok && hoverTarget === `wok:${item.uid}`;
          const isContainerHovered = isContainer && hoverTarget === `container_item:${item.uid}`;
          const isContainerOpen = isContainer && openContainerUids?.has(item.uid);

          const wok = item.wok;
          const matchedRecipe = wok?.matchedRecipeId ? RECIPE_BY_ID[wok.matchedRecipeId] : null;
          const oilOptimal = wok?.phase === 'oiling' && wok.oilTemp >= 45;
          const oilDanger = false; // Oil alone holds cleanly at optimal heat and never burns!
          const cookReady = Boolean(
            wok?.phase === 'cooking' && matchedRecipe && wok.cookProgress >= 56 && wok.cookProgress < 100
          );
          const cookPerfect = Boolean(
            wok?.phase === 'cooking' && matchedRecipe && wok.cookProgress >= 62 && wok.cookProgress <= 86
          );
          const cookDanger = Boolean(wok?.phase === 'cooking' && matchedRecipe && wok.cookProgress > 86);

          const wokClass = isWok
            ? `px-item-wok ${isWokHovered ? 'px-wok-hover' : ''} ${
                oilOptimal ? 'px-wok-oil-ok' : ''
              } ${cookPerfect ? 'px-wok-perfect' : ''} ${
                oilDanger || cookDanger || wok?.phase === 'burnt' ? 'px-wok-danger' : ''
              }`
            : '';

          const containerClass = isContainer
            ? `px-item-container ${isContainerOpen ? 'px-container-open' : ''} ${
                isContainerHovered ? 'px-container-hover' : ''
              }`
            : '';

          const capacityRatio =
            def.maxCapacity && typeof item.capacity === 'number'
              ? item.capacity / def.maxCapacity
              : 1;
          const containerCount = item.contents?.length ?? 0;
          const isHydroPod = def.id === 'hydro_pod';
          const containerFillRatio =
            isHydroPod
              ? hydroReadyCount > 0
                ? 1
                : 0.4
              : def.id === 'plate_stack' || def.id === 'greens_bundle'
              ? containerCount / 6
              : containerCount > 0
              ? Math.min(1, containerCount / 8)
              : 0;

          const startSource: 'storage' | 'workbench' | 'container' =
            isContainerBoard ? 'container' : (boardId as 'storage' | 'workbench');
          const isEquipped = equippedItemUid === item.uid;
          const baseW = def.shape[0].length * cellSize;
          const baseH = def.shape.length * cellSize;
          const rotDeg = item.rotation * 90;

          return (
            <div
              key={item.uid}
              data-drop-wok-uid={isWok && boardId === 'workbench' ? item.uid : undefined}
              data-drop-container-uid={isContainer ? item.uid : undefined}
              className={`px-item ${wokClass} ${containerClass} ${
                isSelected ? 'px-item-selected' : ''
              } ${isEquipped ? 'px-item-equipped' : ''} ${
                isBeingDragged ? 'px-item-ghosted' : ''
              }`}
              style={{
                left: item.x * cellSize,
                top: item.y * cellSize,
                width: pixelW,
                height: pixelH,
                pointerEvents: isBeingDragged ? 'none' : 'auto',
              }}
              onPointerEnter={(e) =>
                onHoverItem?.({
                  kind: 'item',
                  item,
                  boardId,
                  clientX: e.clientX,
                  clientY: e.clientY,
                })
              }
              onPointerMove={(e) =>
                onHoverItem?.({
                  kind: 'item',
                  item,
                  boardId,
                  clientX: e.clientX,
                  clientY: e.clientY,
                })
              }
              onPointerLeave={() => onHoverItem?.(null)}
              onContextMenu={(e) => {
                if (drag) return;
                if (onItemContextMenu) {
                  e.preventDefault();
                  e.stopPropagation();
                  onItemContextMenu(e, boardId, item);
                }
              }}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                if ((e.target as HTMLElement).closest('button')) return;
                e.preventDefault();
                if (isWok && isService && onUseEquippedOnWok && onUseEquippedOnWok(item.uid)) {
                  return;
                }
                if (isWok && isService) {
                  if (cookReady) {
                    onStartDrag(e, 'wok_ready', item);
                  } else if (wok?.phase === 'empty') {
                    onStartDrag(e, startSource, item);
                  }
                  return;
                }
                onStartDrag(e, startSource, item);
              }}
            >
              {isWok && wok ? (
                <div className={`px-wok-inner px-wok-fullbleed ${isVertical ? 'px-wok-vertical' : ''}`}>
                  <div
                    className="px-full-rot-box"
                    style={{
                      width: baseW,
                      height: baseH,
                      transform: rotDeg ? `rotate(${rotDeg}deg)` : undefined,
                    }}
                  >
                    <ItemSprite defId="wok" fillBox wok={wok} />
                  </div>

                  {wok.phase === 'oiling' && (
                    <div className="px-wok-overlay-bar">
                      <div className="px-mini-gauge">
                        <div className="px-zone-oil" />
                        <div
                          className="px-mini-fill"
                          style={{
                            width: `${wok.oilTemp}%`,
                            backgroundColor: oilDanger ? '#EF4444' : oilOptimal ? '#59A653' : '#D9A754',
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {wok.phase === 'cooking' && (
                    <div className="px-wok-overlay-bar">
                      <div className="px-wok-cook-footer">
                        <div className="px-mini-gauge">
                          <div className="px-zone-cook" />
                          <div
                            className="px-mini-fill"
                            style={{
                              width: `${wok.cookProgress}%`,
                              backgroundColor: cookDanger
                                ? '#EF4444'
                                : cookPerfect
                                ? '#E8BF5A'
                                : '#5BA3C9',
                            }}
                          />
                        </div>
                        {cookReady && onPlateFromWok && (
                          <button
                            className={`px-wok-btn ${cookPerfect ? 'px-wok-btn-gold' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onPlateFromWok(item.uid);
                            }}
                          >
                            装盘
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {wok.phase === 'burnt' && onClearBurntWok && (
                    <div className="px-wok-overlay-bar">
                      <button
                        className="px-wok-btn px-wok-btn-red"
                        onClick={(e) => {
                          e.stopPropagation();
                          onClearBurntWok(item.uid);
                        }}
                      >
                        洗锅
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="px-item-inner px-item-pure">
                  <div
                    className="px-full-rot-box"
                    style={{
                      width: baseW,
                      height: baseH,
                      transform: !isContainer && rotDeg ? `rotate(${rotDeg}deg)` : undefined,
                    }}
                  >
                    <ItemSprite
                      defId={item.defId}
                      fillBox
                      fillRatio={isContainer ? containerFillRatio : capacityRatio}
                    />
                  </div>

                  {def.maxCapacity && typeof item.capacity === 'number' && (
                    <div className="px-cap-slim">
                      <div
                        className="px-cap-fill"
                        style={{
                          width: `${Math.max(0, Math.min(100, capacityRatio * 100))}%`,
                          backgroundColor: def.accentColor,
                        }}
                      />
                    </div>
                  )}

                  {isContainer && !isHydroPod && (
                    <span className="px-badge-count">{containerCount}</span>
                  )}
                  {isHydroPod && hydroReadyCount > 0 && (
                    <span className="hydro-ready-dot">熟{hydroReadyCount}</span>
                  )}

                  {(def.category === 'ingredient' || def.category === 'dish') && item.quality !== 'C' && (
                    <span
                      className="px-badge-q"
                      style={{
                        backgroundColor: QUALITY_COLOR[item.quality],
                        color: '#141918',
                      }}
                    >
                      {item.quality}
                    </span>
                  )}

                  {item.washed && <span className="px-badge-state px-state-wash">💧</span>}
                  {item.chopped && <span className="px-badge-state px-state-chop">🔪</span>}
                </div>
              )}
            </div>
          );
        })}

        {/* Active Marquee Selection Rectangle */}
        {activeMarquee && (
          <div
            className="px-marquee-box"
            style={{
              left: Math.min(activeMarquee.startX, activeMarquee.curX),
              top: Math.min(activeMarquee.startY, activeMarquee.curY),
              width: Math.abs(activeMarquee.curX - activeMarquee.startX),
              height: Math.abs(activeMarquee.curY - activeMarquee.startY),
            }}
          />
        )}
      </div>
    </div>
  );
};
