import React from 'react';
import { HYDRO_MODULES, ITEM_DEFS, RECIPE_BY_ID } from '../data/gameData';
import { HoverInspectInfo } from '../types';
import { QUALITY_COLOR, QUALITY_LABEL } from '../utils/grid';
import { HydroIcon, ItemSprite } from './Sprites';

interface ItemHoverTooltipProps {
  info: HoverInspectInfo | null;
  hidden?: boolean;
  hydroReadyCount?: number;
}

export const ItemHoverTooltip: React.FC<ItemHoverTooltipProps> = ({
  info,
  hidden = false,
  hydroReadyCount = 0,
}) => {
  if (!info || hidden) return null;

  const tipW = 248;
  const tipH = 132;
  const pad = 16;
  const left =
    info.clientX + pad + tipW > window.innerWidth - 10
      ? Math.max(10, info.clientX - tipW - pad)
      : info.clientX + pad;
  const top =
    info.clientY + pad + tipH > window.innerHeight - 10
      ? Math.max(10, info.clientY - tipH - pad)
      : info.clientY + pad;

  if (info.kind === 'item' && info.item) {
    const it = info.item;
    const def = ITEM_DEFS[it.defId];
    if (!def) return null;

    const dims = `${def.shape[0].length}×${def.shape.length}`;
    const tags: Array<{ text: string; color?: string }> = [];

    if (def.category === 'ingredient' || def.category === 'dish') {
      tags.push({
        text: `${it.quality}级 · ${QUALITY_LABEL[it.quality]}`,
        color: QUALITY_COLOR[it.quality],
      });
    }
    if (def.maxCapacity && typeof it.capacity === 'number') {
      tags.push({ text: `${it.capacity}/${def.maxCapacity}${def.capacityUnit}` });
    }
    if (def.id === 'hydro_pod') {
      tags.push({
        text: hydroReadyCount > 0 ? `✦ ${hydroReadyCount} 株已成熟` : '双击打开培育舱',
        color: hydroReadyCount > 0 ? '#82E075' : '#6DC5E8',
      });
    } else if (def.category === 'container') {
      const capMax = def.id === 'plate_stack' || def.id === 'greens_bundle' ? '/6' : '';
      tags.push({ text: `内含 ${it.contents?.length ?? 0}${capMax} 件` });
    }
    if (it.washed) tags.push({ text: '💧已洗净', color: '#6DC5E8' });
    if (it.chopped) tags.push({ text: '🔪已切配', color: '#E2B857' });
    if (def.category === 'wok' && it.wok) {
      const matched = it.wok.matchedRecipeId ? RECIPE_BY_ID[it.wok.matchedRecipeId] : null;
      if (it.wok.phase === 'empty') tags.push({ text: '空锅' });
      else if (it.wok.phase === 'oiling') tags.push({ text: `热油 ${Math.round(it.wok.oilTemp)}°`, color: '#82E075' });
      else if (it.wok.phase === 'burnt') tags.push({ text: '已焦糊', color: '#F06E6A' });
      else
        tags.push({
          text: `${matched?.name ?? '翻炒中'} ${Math.round(it.wok.cookProgress)}%`,
          color: '#E2B857',
        });
    }

    return (
      <div className="ps-tooltip-card" style={{ left, top }}>
        <div className="ps-tip-head">
          <div className="ps-tip-icon">
            <ItemSprite defId={it.defId} size={30} wok={it.wok} />
          </div>
          <div className="ps-tip-title">
            <strong>{def.name}</strong>
            <small className="mono">
              {def.enName} · {dims}
            </small>
          </div>
        </div>
        {tags.length > 0 && (
          <div className="ps-tip-tags">
            {tags.map((t, idx) => (
              <span key={idx} style={t.color ? { borderColor: t.color, color: t.color } : undefined}>
                {t.text}
              </span>
            ))}
          </div>
        )}
        <p className="ps-tip-desc">{def.description}</p>
      </div>
    );
  }

  if (info.kind === 'hydro' && info.hydroItem) {
    const mod = HYDRO_MODULES[info.hydroItem.moduleId];
    if (!mod) return null;
    const ev = info.hydroEval;
    return (
      <div className="ps-tooltip-card" style={{ left, top }}>
        <div className="ps-tip-head">
          <div className="ps-tip-icon">
            <HydroIcon moduleId={mod.id} size={28} />
          </div>
          <div className="ps-tip-title">
            <strong>{mod.name}</strong>
            <small className="mono">
              {mod.enName} · {mod.shape[0].length}×{mod.shape.length}
            </small>
          </div>
        </div>
        {ev && (
          <div className="ps-tip-tags">
            {mod.category === 'crop' && (
              <span
                style={{
                  borderColor: QUALITY_COLOR[ev.quality],
                  color: QUALITY_COLOR[ev.quality],
                }}
              >
                预计 {ev.quality}级 ×{ev.yieldCount}
              </span>
            )}
            <span style={{ color: '#7CC7D9' }}>水 {ev.water}</span>
            <span style={{ color: '#E8BF5A' }}>光 {ev.light}</span>
            <span style={{ color: '#C99CE6' }}>肥 {ev.nutrient}</span>
          </div>
        )}
        <p className="ps-tip-desc">{mod.description}</p>
      </div>
    );
  }

  if (info.kind === 'offer' && info.offer) {
    const offer = info.offer;
    const itemDef = offer.defId ? ITEM_DEFS[offer.defId] : null;
    const hydroMod = offer.hydroModuleId ? HYDRO_MODULES[offer.hydroModuleId] : null;
    const desc =
      itemDef?.description ??
      hydroMod?.description ??
      `购置后立即生效：${offer.label}（${offer.subLabel}）`;

    return (
      <div className="ps-tooltip-card" style={{ left, top }}>
        <div className="ps-tip-head">
          <div className="ps-tip-icon">
            {offer.kind === 'item' && offer.defId ? (
              <ItemSprite defId={offer.defId} size={28} />
            ) : offer.kind === 'hydro' && offer.hydroModuleId ? (
              <HydroIcon moduleId={offer.hydroModuleId} size={26} />
            ) : (
              <span>📐</span>
            )}
          </div>
          <div className="ps-tip-title">
            <strong>{offer.label}</strong>
            <small className="mono text-amber">{offer.price} 贝 · {offer.subLabel}</small>
          </div>
        </div>
        <div className="ps-tip-tags">
          {offer.quality && offer.quality !== 'C' && (
            <span
              style={{
                borderColor: QUALITY_COLOR[offer.quality],
                color: QUALITY_COLOR[offer.quality],
              }}
            >
              {offer.quality}级 {QUALITY_LABEL[offer.quality]}
            </span>
          )}
          <span>{offer.kind === 'hydro' ? '点击或拖入培育舱' : offer.kind === 'upgrade' ? '点击购置' : '点击或拖入仓库'}</span>
        </div>
        <p className="ps-tip-desc">{desc}</p>
      </div>
    );
  }

  return null;
};
