import React, { useRef } from 'react';
import { ITEM_DEFS } from '../data/gameData';
import { DragPayload, GridItemInstance, HoverInspectInfo, MarqueeRect, OpenContainerWindow } from '../types';
import { WorkbenchGrid } from './WorkbenchGrid';

interface FloatingContainerWindowProps {
  win: OpenContainerWindow;
  containerItem: GridItemInstance;
  locationLabel: string;
  drag: DragPayload | null;
  hoverCell: { boardId: string; x: number; y: number } | null;
  hoverTarget: string | null;
  isService: boolean;
  selectedUids?: Set<string>;
  equippedItemUid?: string | null;
  marquee?: MarqueeRect | null;
  onMoveWindow: (containerUid: string, x: number, y: number) => void;
  onClose: (containerUid: string) => void;
  onAutoSort: (containerUid: string) => void;
  onStartItemDrag: (
    e: React.PointerEvent,
    containerUid: string,
    item: GridItemInstance
  ) => void;
  onStartMarquee: (e: React.PointerEvent, boardId: string, surfaceEl: HTMLElement) => void;
  onItemContextMenu: (e: React.MouseEvent, boardId: string, item: GridItemInstance) => void;
  onGridContextMenu: (e: React.MouseEvent, boardId: string) => void;
  onHoverItem: (info: HoverInspectInfo | null) => void;
}

export const FloatingContainerWindow: React.FC<FloatingContainerWindowProps> = ({
  win,
  containerItem,
  locationLabel,
  drag,
  hoverCell,
  hoverTarget,
  isService,
  selectedUids,
  equippedItemUid,
  marquee,
  onMoveWindow,
  onClose,
  onAutoSort,
  onStartItemDrag,
  onStartMarquee,
  onItemContextMenu,
  onGridContextMenu,
  onHoverItem,
}) => {
  const def = ITEM_DEFS[containerItem.defId];
  const dragWinOffsetRef = useRef<{ dx: number; dy: number } | null>(null);

  if (!def || !def.containerWidth || !def.containerHeight) return null;

  const contents = containerItem.contents ?? [];
  const cellSize = def.id === 'plate_stack' ? 38 : 40;
  const boardId = `container:${containerItem.uid}`;

  const handleHeaderPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    dragWinOffsetRef.current = { dx: e.clientX - win.x, dy: e.clientY - win.y };

    const onMove = (ev: PointerEvent) => {
      if (!dragWinOffsetRef.current) return;
      const nx = Math.max(8, Math.min(window.innerWidth - 220, ev.clientX - dragWinOffsetRef.current.dx));
      const ny = Math.max(8, Math.min(window.innerHeight - 160, ev.clientY - dragWinOffsetRef.current.dy));
      onMoveWindow(containerItem.uid, nx, ny);
    };
    const onUp = () => {
      dragWinOffsetRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      className="px-container-win"
      style={{ left: win.x, top: win.y }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="px-cwin-header" onPointerDown={handleHeaderPointerDown}>
        <div className="px-cwin-title">
          <span className="px-cwin-dot" style={{ backgroundColor: def.accentColor }} />
          <strong>{def.name}</strong>
          <span className="mono px-cwin-dim">
            {def.containerWidth}×{def.containerHeight}
          </span>
          <small>({contents.length})</small>
        </div>
        <div className="px-cwin-actions">
          <button
            className="px-cwin-sort"
            onClick={() => onAutoSort(containerItem.uid)}
            title="一键整理容器内物品"
          >
            整理
          </button>
          <button
            className="px-cwin-close"
            onClick={() => onClose(containerItem.uid)}
            title="关闭小窗"
          >
            ×
          </button>
        </div>
      </div>

      <div className="px-cwin-sub">
        <span>{locationLabel}</span>
        <span>{def.id === 'basket' ? '仅限放入食材' : '仅限放入 2×1 餐盘'}</span>
      </div>

      <div className="px-cwin-body">
        <WorkbenchGrid
          boardId={boardId}
          labelLeft="拖入 / 拖出"
          labelRight="滚轮旋转"
          width={def.containerWidth}
          height={def.containerHeight}
          cellSize={cellSize}
          items={contents}
          drag={drag}
          hoverCell={hoverCell}
          hoverTarget={hoverTarget}
          isService={isService}
          selectedUids={selectedUids}
          equippedItemUid={equippedItemUid}
          marquee={marquee}
          onStartDrag={(e, _src, item) => onStartItemDrag(e, containerItem.uid, item)}
          onStartMarquee={onStartMarquee}
          onItemContextMenu={onItemContextMenu}
          onGridContextMenu={onGridContextMenu}
          onHoverItem={onHoverItem}
        />
      </div>
    </div>
  );
};
