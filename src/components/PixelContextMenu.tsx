import React, { useEffect } from 'react';
import { ITEM_DEFS } from '../data/gameData';
import { ContextMenuState, GridItemInstance } from '../types';

export interface ContextMenuAction {
  label: string;
  shortcut?: string;
  danger?: boolean;
  onClick: () => void;
}

interface PixelContextMenuProps {
  menu: ContextMenuState;
  actions: ContextMenuAction[];
  onClose: () => void;
}

export const PixelContextMenu: React.FC<PixelContextMenuProps> = ({
  menu,
  actions,
  onClose,
}) => {
  useEffect(() => {
    const closeOnDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('.px-ctx-menu')) {
        onClose();
      }
    };
    const closeOnKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', closeOnDown);
    window.addEventListener('keydown', closeOnKey);
    return () => {
      window.removeEventListener('pointerdown', closeOnDown);
      window.removeEventListener('keydown', closeOnKey);
    };
  }, [onClose]);

  const menuW = 186;
  const menuH = actions.length * 30 + 34;
  const left = Math.min(window.innerWidth - menuW - 10, Math.max(8, menu.x));
  const top = Math.min(window.innerHeight - menuH - 10, Math.max(8, menu.y));

  const title =
    menu.kind === 'item' && menu.item
      ? ITEM_DEFS[menu.item.defId]?.name ?? '物品操作'
      : menu.boardId === 'storage'
      ? '后厨冷库'
      : menu.boardId === 'workbench'
      ? '前台储物格'
      : '容器网格';

  return (
    <div
      className="px-ctx-menu"
      style={{ left, top }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="px-ctx-title">{title}</div>
      {actions.map((act, idx) => (
        <button
          key={idx}
          className={`px-ctx-item ${act.danger ? 'px-ctx-danger' : ''}`}
          onClick={() => {
            act.onClick();
            onClose();
          }}
        >
          <span>{act.label}</span>
          {act.shortcut && <small className="mono">{act.shortcut}</small>}
        </button>
      ))}
    </div>
  );
};
