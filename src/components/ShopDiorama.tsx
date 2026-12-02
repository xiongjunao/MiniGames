import React from 'react';
import {
  getReputationTier,
  HYDRO_MODULES,
  isRecipeUnlockedForShift,
  ITEM_DEFS,
  MEAL_SHIFT_ORDER,
  MEAL_SHIFTS,
  RECIPE_BY_ID,
  RECIPES,
  RENT_AMOUNT,
  RENT_CYCLE_DAYS,
  REPUTATION_TIERS,
  STORAGE_HEIGHT,
  STORAGE_WIDTH,
} from '../data/gameData';
import {
  CustomerOrder,
  DragPayload,
  GridItemInstance,
  HoverInspectInfo,
  HydroPlacedItem,
  MarqueeRect,
  MealShiftId,
  SelectionState,
  StationSlotState,
  UpgradeState,
  VisitorEncounter,
  VisitorOffer,
} from '../types';
import {
  countItemsByDef,
  QUALITY_COLOR,
  QUALITY_LABEL,
} from '../utils/grid';
import { CustomerAvatar, HydroIcon, ItemSprite } from './Sprites';
import { WorkbenchGrid } from './WorkbenchGrid';

export type DrawerTab = 'workbench' | 'storage';

interface ShopDioramaProps {
  mode: 'PREP' | 'SERVICE' | 'AFTER_HOURS';
  day: number;
  currentShiftId: MealShiftId;
  cash: number;
  reputation: number;
  upgrades: UpgradeState;
  paused: boolean;
  timeRemaining: number;
  nextSpawnIn: number;
  ordersServed: number;
  ordersMissed: number;
  targetOrders: number;
  workbenchWidth: number;
  workbenchHeight: number;
  activeDrawerTab: DrawerTab;
  storageItems: GridItemInstance[];
  workbenchItems: GridItemInstance[];
  customers: CustomerOrder[];
  washSink: StationSlotState;
  chopBoard: StationSlotState;
  hydroItems: HydroPlacedItem[];
  visitors: VisitorEncounter[];
  visitorIndex: number;
  drag: DragPayload | null;
  hoverCell: { boardId: string; x: number; y: number } | null;
  hoverTarget: string | null;
  openContainerUids: Set<string>;
  selection: SelectionState | null;
  equippedItemUid: string | null;
  marquee: MarqueeRect | null;
  onSelectDrawerTab: (tab: DrawerTab) => void;
  onChangeDay1Shift: (shiftId: MealShiftId) => void;
  onStartDrag: (
    e: React.PointerEvent,
    source: 'storage' | 'workbench' | 'container' | 'wash' | 'chop' | 'wok_ready',
    item: GridItemInstance
  ) => void;
  onStartVisitorOfferDrag: (e: React.PointerEvent, offer: VisitorOffer) => void;
  onStartMarquee: (e: React.PointerEvent, boardId: string, surfaceEl: HTMLElement) => void;
  onItemContextMenu: (e: React.MouseEvent, boardId: string, item: GridItemInstance) => void;
  onGridContextMenu: (e: React.MouseEvent, boardId: string) => void;
  onHoverItem: (info: HoverInspectInfo | null) => void;
  onUseEquippedOnWok: (wokUid: string) => boolean;
  onQuickTransfer: (from: 'storage' | 'workbench', item: GridItemInstance) => void;
  onOpenContainer: (item: GridItemInstance, clientX: number, clientY: number) => void;
  onAutoPack: () => void;
  onOpenShop: () => void;
  onTogglePause: () => void;
  onEndShiftEarly: () => void;
  onPlateFromWok: (wokUid: string) => void;
  onClearBurntWok: (wokUid: string) => void;
  onOpenDossier: () => void;
  onBuyVisitorOffer: (offer: VisitorOffer) => void;
  onHaggleVisitor: () => void;
  onNextVisitor: () => void;
  onOpenSleepModal: () => void;
}

// Exterior pixel-art scenery seen through the real shop window (4 time-of-day palettes)
const WindowBackdropArt: React.FC<{ shiftId: MealShiftId }> = ({ shiftId }) => {
  const palette = {
    breakfast: {
      skyTop: '#24485E',
      skyMid: '#4A7D8C',
      skyLow: '#C7A97B',
      farHill: '#243C47',
      midBldg: '#1D2F38',
      winGlow: '#F7E3A3',
      accent: '#7CC7D9',
      isNight: false,
      sunY: 16,
      sunColor: '#FCE59A',
    },
    lunch: {
      skyTop: '#2C5C78',
      skyMid: '#4F89A1',
      skyLow: '#8FBAC2',
      farHill: '#294854',
      midBldg: '#1E343D',
      winGlow: '#D9F2F7',
      accent: '#E2B857',
      isNight: false,
      sunY: 8,
      sunColor: '#FFF4C2',
    },
    dinner: {
      skyTop: '#2E233B',
      skyMid: '#7D3E3C',
      skyLow: '#D67C49',
      farHill: '#33202E',
      midBldg: '#211824',
      winGlow: '#FFCA6B',
      accent: '#E08A42',
      isNight: false,
      sunY: 22,
      sunColor: '#FFA857',
    },
    late_night: {
      skyTop: '#0C0E1C',
      skyMid: '#181A33',
      skyLow: '#2A2347',
      farHill: '#131526',
      midBldg: '#0F1120',
      winGlow: '#C78BFF',
      accent: '#6DC5E8',
      isNight: true,
      sunY: 11,
      sunColor: '#DCE8FF',
    },
  }[shiftId];

  return (
    <svg
      className="window-scenery-svg"
      viewBox="0 0 320 110"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="320" height="36" fill={palette.skyTop} />
      <rect x="0" y="36" width="320" height="36" fill={palette.skyMid} />
      <rect x="0" y="72" width="320" height="38" fill={palette.skyLow} />
      {Array.from({ length: 40 }).map((_, i) => (
        <rect key={i} x={i * 8} y="34" width="4" height="2" fill={palette.skyMid} opacity="0.6" />
      ))}
      {Array.from({ length: 40 }).map((_, i) => (
        <rect key={i} x={i * 8 + 4} y="70" width="4" height="2" fill={palette.skyLow} opacity="0.6" />
      ))}

      <rect x="242" y={palette.sunY} width="16" height="16" fill={palette.sunColor} opacity="0.9" />
      <rect x="240" y={palette.sunY + 2} width="20" height="12" fill={palette.sunColor} opacity="0.4" />

      {palette.isNight ? (
        <>
          <rect x="24" y="10" width="2" height="2" fill="#E6F2FF" />
          <rect x="68" y="18" width="2" height="2" fill="#A8C8FF" />
          <rect x="112" y="8" width="2" height="2" fill="#FFF2CC" />
          <rect x="158" y="20" width="2" height="2" fill="#E6F2FF" />
          <rect x="196" y="12" width="2" height="2" fill="#C9A8FF" />
          <rect x="288" y="14" width="2" height="2" fill="#E6F2FF" />
        </>
      ) : (
        <>
          <rect x="34" y="16" width="36" height="5" fill="#FFFFFF" opacity="0.2" />
          <rect x="148" y="22" width="44" height="5" fill="#FFFFFF" opacity="0.18" />
        </>
      )}

      <rect x="0" y="66" width="320" height="44" fill={palette.farHill} />
      <rect x="18" y="54" width="44" height="14" fill={palette.farHill} />
      <rect x="24" y="48" width="32" height="8" fill={palette.farHill} />
      <rect x="272" y="34" width="4" height="36" fill={palette.farHill} />
      <rect x="254" y="38" width="36" height="3" fill={palette.farHill} />

      <rect x="0" y="78" width="320" height="32" fill={palette.midBldg} />
      <rect x="8" y="58" width="34" height="32" fill={palette.midBldg} />
      <rect x="64" y="62" width="46" height="28" fill={palette.midBldg} />
      <rect x="132" y="52" width="28" height="38" fill={palette.midBldg} />
      <rect x="196" y="60" width="52" height="30" fill={palette.midBldg} />
      <rect x="266" y="55" width="46" height="35" fill={palette.midBldg} />

      <rect x="14" y="64" width="6" height="4" fill={palette.winGlow} opacity="0.7" />
      <rect x="72" y="66" width="10" height="6" fill={palette.accent} opacity="0.5" />
      <rect x="88" y="66" width="12" height="6" fill={palette.winGlow} opacity="0.65" />
      <rect x="138" y="58" width="6" height="5" fill={palette.winGlow} opacity="0.75" />
      <rect x="206" y="66" width="14" height="5" fill={palette.winGlow} opacity="0.65" />
      <rect x="276" y="62" width="8" height="4" fill={palette.winGlow} opacity="0.7" />

      {/* Hanging warm industrial counter lamps */}
      {[56, 160, 264].map((lx) => (
        <g key={lx}>
          <rect x={lx - 1} y="0" width="2" height="8" fill="#141A1C" />
          <rect x={lx - 10} y="7" width="20" height="4" fill="#2A343A" />
          <rect x={lx - 12} y="10" width="24" height="3" fill="#445259" />
          <rect x={lx - 8} y="13" width="16" height="2" fill={palette.winGlow} />
        </g>
      ))}
    </svg>
  );
};

export const ShopDiorama: React.FC<ShopDioramaProps> = ({
  mode,
  day,
  currentShiftId,
  cash,
  reputation,
  upgrades,
  paused,
  timeRemaining,
  nextSpawnIn,
  ordersServed,
  ordersMissed,
  targetOrders,
  workbenchWidth,
  workbenchHeight,
  activeDrawerTab,
  storageItems,
  workbenchItems,
  customers,
  washSink,
  chopBoard,
  hydroItems,
  visitors,
  visitorIndex,
  drag,
  hoverCell,
  hoverTarget,
  openContainerUids,
  selection,
  equippedItemUid,
  marquee,
  onSelectDrawerTab,
  onChangeDay1Shift,
  onStartDrag,
  onStartVisitorOfferDrag,
  onStartMarquee,
  onItemContextMenu,
  onGridContextMenu,
  onHoverItem,
  onUseEquippedOnWok,
  onQuickTransfer,
  onOpenContainer,
  onAutoPack,
  onOpenShop,
  onTogglePause,
  onEndShiftEarly,
  onPlateFromWok,
  onClearBurntWok,
  onOpenDossier,
  onBuyVisitorOffer,
  onHaggleVisitor,
  onNextVisitor,
  onOpenSleepModal,
}) => {
  const isService = mode === 'SERVICE';
  const isPrep = mode === 'PREP';
  const isAfterHours = mode === 'AFTER_HOURS';

  const shift = MEAL_SHIFTS[currentShiftId];

  const wbCounts = countItemsByDef(workbenchItems);
  const spiceServingsOnWb = workbenchItems.reduce((sum, item) => {
    if (item.defId !== 'spice') return sum;
    const cost = ITEM_DEFS.spice?.useCost ?? 100;
    return sum + Math.floor((item.capacity ?? 0) / cost);
  }, 0);

  // ONLY craftable recipes on desktop + portion count
  const craftableMenu = RECIPES.filter((r) => isRecipeUnlockedForShift(r, day, currentShiftId))
    .map((r) => {
      const reqCounts: Record<string, number> = {};
      for (const req of r.requirements) reqCounts[req.defId] = (reqCounts[req.defId] ?? 0) + 1;
      let portions = Infinity;
      for (const [defId, need] of Object.entries(reqCounts)) {
        const have = defId === 'spice' ? spiceServingsOnWb : wbCounts[defId] ?? 0;
        portions = Math.min(portions, Math.floor(have / need));
      }
      return { recipe: r, portions: Number.isFinite(portions) ? portions : 0 };
    })
    .filter((entry) => entry.portions > 0);

  const hasWok = (wbCounts.wok ?? 0) > 0;
  const hasOil = workbenchItems.some((i) => i.defId === 'oil' && (i.capacity ?? 0) > 0);
  const hasPlate = (wbCounts.plate ?? 0) > 0;
  const totalWbIngredients =
    (wbCounts.greens ?? 0) +
    (wbCounts.egg ?? 0) +
    (wbCounts.shroom ?? 0) +
    (wbCounts.tomato ?? 0) +
    (wbCounts.steak ?? 0);
  const hasIng = totalWbIngredients > 0;
  const canOpen = hasWok && hasOil && hasPlate && hasIng;

  const daysToRent = RENT_CYCLE_DAYS - ((day - 1) % RENT_CYCLE_DAYS);
  const activeCustomers = customers.filter((c) => !c.servedFeedback).length;
  const repTier = getReputationTier(reputation);
  const nextRepTier = REPUTATION_TIERS.find((t) => t.level === repTier.level + 1);

  const wbCellSize = upgrades.workbenchExpanded ? 34 : 36;
  const storageCellSize = 25;

  const clockMin = String(Math.floor(timeRemaining / 60)).padStart(2, '0');
  const clockSec = String(Math.ceil(timeRemaining % 60) % 60).padStart(2, '0');

  const readyCropsCount = hydroItems.filter(
    (h) => HYDRO_MODULES[h.moduleId]?.category === 'crop' && h.readyToHarvest
  ).length;

  const shownTab: DrawerTab = isService ? 'workbench' : activeDrawerTab;
  const trashHovered = hoverTarget === 'station:disposal';
  const currentVisitor = isAfterHours ? visitors[visitorIndex] ?? null : null;
  const visitorsLeft = Math.max(0, visitors.length - visitorIndex - 1);

  // Interactive drag cues so player immediately sees WHICH scene props accept the held item
  const draggedDef = drag?.item ? ITEM_DEFS[drag.item.defId] : null;
  const washRelevant =
    isService && draggedDef?.prepReq === 'wash' && !drag?.item?.washed && !washSink.item;
  const chopRelevant =
    isService && draggedDef?.prepReq === 'chop' && !drag?.item?.chopped && !chopBoard.item;
  const trashRelevant =
    isService &&
    Boolean(
      drag?.item &&
        draggedDef &&
        draggedDef.category !== 'wok' &&
        draggedDef.category !== 'container'
    );

  return (
    <div className={`diorama-stage shift-theme-${currentShiftId}`}>
      {/* UPPER SCENE: ORIGINAL 3-ZONE PROPORTION WITH CONTINUOUS SHOP DETAIL */}
      <div className="diorama-upper">
        {/* LEFT WALL: CRT SIGN + MUTED SPICE NICHE */}
        <div className="diorama-wall-left">
          <div className="px-crt-monitor">
            {isService ? (
              <>
                <div className="crt-line-big">
                  {shift.icon} {shift.name} · 等餐 {activeCustomers}
                </div>
                <div className="crt-line">
                  完成 {ordersServed}/{targetOrders} · 逾期 {ordersMissed}
                </div>
                <div className="crt-line-dim">下位 {nextSpawnIn.toFixed(1)}s</div>
              </>
            ) : isPrep ? (
              <>
                <div className="crt-line-big">
                  DAY {day} · {shift.name}
                </div>
                <div className="crt-line">{shift.playstyleTag}</div>
                <div className="crt-line-dim">
                  {daysToRent === 1 ? `今晚维护费 ${RENT_AMOUNT}贝` : `${daysToRent}天后维护费`}
                </div>
              </>
            ) : (
              <>
                <div className="crt-line-big">
                  打烊接待 · {currentVisitor ? `${visitorIndex + 1}/${visitors.length}` : '结束'}
                </div>
                <div className="crt-line">信誉 Lv.{repTier.level} ({reputation})</div>
                <div className="crt-line-dim">
                  {nextRepTier ? `距升级差 ${nextRepTier.minRep - reputation}` : '最高供货等级'}
                </div>
              </>
            )}
          </div>

          {/* Muted background spice & hanging utensil rack (low-contrast architectural detail!) */}
          <div className="px-wall-shelf bg-prop-muted" aria-hidden="true">
            <svg width="100%" height="94" viewBox="0 0 132 68" shapeRendering="crispEdges">
              <rect x="0" y="0" width="132" height="68" fill="#171E21" />
              <rect x="3" y="3" width="126" height="62" fill="#212B2F" />
              <rect x="3" y="21" width="126" height="1" fill="#1A2225" />
              <rect x="3" y="41" width="126" height="5" fill="#523A28" />
              <rect x="3" y="41" width="126" height="2" fill="#705139" />

              <rect x="10" y="13" width="20" height="28" fill="#141B1E" />
              <rect x="12" y="15" width="16" height="24" fill="#294237" />
              <rect x="13" y="17" width="14" height="20" fill="#3D7053" />
              <rect x="13" y="10" width="14" height="5" fill="#7D6447" />

              <rect x="38" y="10" width="14" height="31" fill="#141217" />
              <rect x="42" y="6" width="6" height="6" fill="#241E21" />
              <rect x="40" y="12" width="10" height="27" fill="#38221F" />
              <rect x="40" y="21" width="10" height="10" fill="#A6977B" />
              <rect x="42" y="24" width="6" height="4" fill="#8C332E" />

              <rect x="60" y="14" width="20" height="27" fill="#171221" />
              <rect x="62" y="16" width="16" height="23" fill="#442B5E" />
              <rect x="64" y="18" width="12" height="19" fill="#68458A" />
              <rect x="63" y="11" width="14" height="4" fill="#6F7D8C" />

              <rect x="88" y="17" width="18" height="24" fill="#1C1814" />
              <rect x="90" y="19" width="14" height="20" fill="#8C6B3F" />
              <rect x="112" y="27" width="13" height="14" fill="#63382A" />
              <rect x="114" y="17" width="9" height="9" fill="#3B733E" />

              <rect x="8" y="50" width="116" height="2" fill="#5E4F36" />
              <rect x="26" y="51" width="2" height="9" fill="#6C7A87" />
              <rect x="22" y="59" width="10" height="5" fill="#505D6B" />
              <rect x="64" y="51" width="2" height="8" fill="#785A3D" />
              <rect x="60" y="58" width="10" height="6" fill="#6C7A87" />
              <rect x="98" y="51" width="16" height="13" fill="#9E9480" />
            </svg>
          </div>
        </div>

        {/* CENTER WINDOW BAY (ALWAYS THE REAL SHOP WINDOW!) */}
        <div className={`diorama-window-bay window-shift-${currentShiftId}`}>
          {/* 1. SERVICE WINDOW */}
          {isService && (
            <div className="service-window-interior">
              <WindowBackdropArt shiftId={currentShiftId} />
              <div className="window-spotlight spot-1" />
              <div className="window-spotlight spot-2" />
              <div className="window-spotlight spot-3" />

              <div className="window-customers-row">
                {[0, 1, 2].map((slotIdx) => {
                  const cust = customers.find((c) => c.slotIndex === slotIdx);
                  if (!cust) return <div key={slotIdx} className="window-customer-slot empty" />;
                  const recipe = RECIPE_BY_ID[cust.recipeId];
                  const pct = Math.max(0, Math.min(100, (cust.patienceSec / cust.maxPatienceSec) * 100));
                  const urgent = cust.patienceSec <= 9 && !cust.servedFeedback;
                  const isHover = hoverTarget === `customer:${cust.uid}`;
                  const matchingDragged =
                    (drag?.item && ITEM_DEFS[drag.item.defId]?.recipeId === cust.recipeId) ||
                    (drag?.source === 'wok_ready' &&
                      drag.item?.wok?.matchedRecipeId === cust.recipeId);

                  return (
                    <div
                      key={cust.uid}
                      data-drop-customer={cust.uid}
                      className={`window-customer-slot ${isHover ? 'cust-drop-hover' : ''} ${
                        matchingDragged ? 'cust-drop-match' : ''
                      }`}
                    >
                      <div className="customer-figure-wrap">
                        <CustomerAvatar avatarId={cust.avatarId} urgent={urgent} />
                        {cust.servedFeedback && (
                          <div className="px-served-pop">
                            <span className="px-served-grade">{cust.servedFeedback.grade}</span>
                            <strong>+{cust.servedFeedback.earned} 贝</strong>
                            <small>信誉 +{cust.servedFeedback.rep}</small>
                          </div>
                        )}
                      </div>

                      <div className="customer-sill-card">
                        <div className="sill-top-line">
                          <span className="sill-dish">{recipe.name}</span>
                          <span className={`sill-sec mono ${urgent ? 'text-red' : ''}`}>
                            {Math.ceil(cust.patienceSec)}s
                          </span>
                        </div>
                        <div className="sill-sub-line">
                          <span>{cust.customerRole}</span>
                          <span className={cust.minQuality ? 'text-amber' : ''}>
                            {cust.minQuality
                              ? `${QUALITY_LABEL[cust.minQuality]}菜`
                              : `${Math.round(recipe.basePay * shift.basePayMult)} 贝`}
                          </span>
                        </div>
                        <div className="sill-bar-track">
                          <div
                            className="sill-bar-fill"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: urgent ? '#D9534F' : pct > 45 ? '#D4B26A' : '#E08A42',
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. PREP SHUTTER MENU (Zero fluff: ONLY craftable dishes + servable portions!) */}
          {isPrep && (
            <div className="prep-shutter-bay">
              <div className="prep-shutter-left">
                <div className="prep-shift-header-row">
                  <span className="prep-eyebrow" style={{ color: shift.accentColor }}>
                    {shift.icon} {shift.name} {shift.timeRange} · {shift.playstyleTag}
                  </span>
                  {day === 1 && (
                    <div className="day1-shift-pills">
                      {MEAL_SHIFT_ORDER.map((sid) => {
                        const s = MEAL_SHIFTS[sid];
                        return (
                          <button
                            key={sid}
                            className={`d1-shift-btn ${sid === currentShiftId ? 'd1-on' : ''}`}
                            onClick={() => onChangeDay1Shift(sid)}
                          >
                            {s.icon}
                            {s.name.replace('档', '')}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {craftableMenu.length > 0 ? (
                  <div className="prep-craftable-board">
                    {craftableMenu.map(({ recipe, portions }) => {
                      const isSig = shift.signatureRecipeIds.includes(recipe.id);
                      return (
                        <div
                          key={recipe.id}
                          className={`prep-dish-card ${isSig ? 'prep-dish-sig' : ''}`}
                        >
                          <ItemSprite defId={recipe.dishDefId} size={34} />
                          <div className="prep-dish-info">
                            <strong>
                              {isSig && <span className="text-amber">★ </span>}
                              {recipe.name}
                            </strong>
                            <span className="mono prep-dish-portions">可做 {portions} 份</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="prep-empty-menu">暂无可制作菜品</div>
                )}
              </div>

              <div className="prep-shutter-right">
                <div className="prep-check-mini">
                  <div className={hasWok ? 'ok' : ''}>锅 {wbCounts.wok ?? 0}</div>
                  <div className={hasOil ? 'ok' : ''}>油 {hasOil ? '✓' : '缺'}</div>
                  <div className={hasPlate ? 'ok' : ''}>盘 {wbCounts.plate ?? 0}</div>
                  <div className={hasIng ? 'ok' : ''}>菜 {totalWbIngredients}</div>
                </div>
                <button className="px-btn-sub" onClick={onAutoPack}>
                  一键备料
                </button>
                <button
                  className={`px-btn-open ${canOpen ? '' : 'px-btn-dim'}`}
                  onClick={onOpenShop}
                >
                  ▶ 开启{shift.name}
                </button>
              </div>
            </div>
          )}

          {/* 3. AFTER-HOURS WINDOW: 1:1 DEEP SPACE PAWNSHOP ONE-BY-ONE VISITOR RECEPTION! */}
          {isAfterHours && (
            <div className="visitor-window-scene">
              <WindowBackdropArt shiftId={currentShiftId} />
              <div className="window-spotlight spot-2" />

              {currentVisitor ? (
                <div className="visitor-stage-inner">
                  {/* Visitor standing behind window + Speech Bubble */}
                  <div className="visitor-top-row">
                    <div className="visitor-bust-box">
                      <CustomerAvatar avatarId={currentVisitor.avatarId} />
                    </div>

                    <div className="visitor-dialogue-col">
                      <div className="visitor-speech-bubble">
                        <div className="vsb-name-line">
                          <strong>{currentVisitor.name}</strong>
                          <span>{currentVisitor.role}</span>
                          <em className="mono vsb-queue">
                            访客 {visitorIndex + 1}/{visitors.length}
                          </em>
                        </div>
                        <p>{currentVisitor.greeting}</p>
                      </div>

                      <div className="visitor-action-row">
                        <button
                          className="px-btn-sub vsb-haggle-btn"
                          disabled={currentVisitor.haggleUsed}
                          onClick={onHaggleVisitor}
                        >
                          {currentVisitor.haggleUsed
                            ? currentVisitor.haggleResult === 'success'
                              ? '✓ 砍价成功 (-15%)'
                              : '已讲过价'
                            : '💬 砍价 (-15%)'}
                        </button>
                        <button className="px-btn-open vsb-next-btn" onClick={onNextVisitor}>
                          {visitorsLeft > 0 ? `下一位访客 (余 ${visitorsLeft}) →` : '送客并结束接待 →'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Physical Goods laid right on the Counter Sill (Click to buy OR drag straight into drawer below!) */}
                  <div className="visitor-counter-tray">
                    {currentVisitor.offers.map((offer) => {
                      const poor = cash < offer.price;
                      const isHydro = offer.kind === 'hydro';
                      const isUpgrade = offer.kind === 'upgrade';
                      const canDrag = !offer.sold && !poor && !isUpgrade;

                      return (
                        <div
                          key={offer.uid}
                          className={`visitor-offer-card shop-interactive ${
                            offer.sold ? 'vo-sold' : ''
                          } ${!offer.sold && poor ? 'vo-poor' : ''} ${
                            isHydro ? 'vo-hydro' : isUpgrade ? 'vo-upgrade' : ''
                          }`}
                          onPointerEnter={(e) =>
                            !offer.sold &&
                            onHoverItem({
                              kind: 'offer',
                              offer,
                              clientX: e.clientX,
                              clientY: e.clientY,
                            })
                          }
                          onPointerMove={(e) =>
                            !offer.sold &&
                            onHoverItem({
                              kind: 'offer',
                              offer,
                              clientX: e.clientX,
                              clientY: e.clientY,
                            })
                          }
                          onPointerLeave={() => onHoverItem(null)}
                          onPointerDown={(e) => {
                            if (!canDrag || e.button !== 0) return;
                            e.preventDefault();
                            onStartVisitorOfferDrag(e, offer);
                          }}
                          onClick={() => {
                            if (offer.sold || poor) return;
                            onBuyVisitorOffer(offer);
                          }}
                        >
                          {offer.quality && offer.quality !== 'C' && !offer.sold && (
                            <span
                              className="vo-q-badge"
                              style={{
                                backgroundColor: QUALITY_COLOR[offer.quality],
                                color: '#141918',
                              }}
                            >
                              {offer.quality}
                            </span>
                          )}

                          <div className="vo-art">
                            {offer.kind === 'item' && offer.defId ? (
                              <ItemSprite defId={offer.defId} size={34} />
                            ) : offer.kind === 'hydro' && offer.hydroModuleId ? (
                              <HydroIcon moduleId={offer.hydroModuleId} size={30} />
                            ) : (
                              <span className="vo-blueprint-icon">📐</span>
                            )}
                          </div>

                          <div className="vo-meta">
                            <span className="vo-name">{offer.label}</span>
                            <span className="mono vo-price">
                              {offer.sold ? '已购' : `${offer.price} 贝`}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="visitor-all-done">
                  <strong>今日上门访客已全部接待完毕</strong>
                  <p>检查下方「后厨仓库」与「培育舱」收成后，点击右下角睡袋熄灯排班</p>
                  <button className="px-btn-open" onClick={onOpenSleepModal}>
                    🌙 熄灯睡觉 · 决定明日开店时段
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT WALL: DIGITAL CLOCK + MUTED BACKGROUND PIPES/POSTERS */}
        <div className="diorama-wall-right">
          <div className="px-digital-clock">
            <div className="clock-readout mono" style={{ color: shift.accentColor }}>
              {isService ? `${clockMin}:${clockSec}` : shift.timeRange.split(' - ')[0]}
            </div>
            {isService ? (
              <div className="clock-btn-row">
                <button className="clock-btn" onClick={onTogglePause}>
                  {paused ? '继续' : '暂停'}
                </button>
                <button className="clock-btn clock-btn-end" onClick={onEndShiftEarly}>
                  打烊
                </button>
              </div>
            ) : (
              <div className="clock-sub">
                {shift.icon} {shift.name}
              </div>
            )}
          </div>

          {/* Muted background wall conduits & vintage posters */}
          <div className="px-wall-posters bg-prop-muted" aria-hidden="true">
            <svg width="100%" height="104" viewBox="0 0 132 76" shapeRendering="crispEdges">
              <rect x="6" y="0" width="6" height="76" fill="#202B30" />
              <rect x="7" y="0" width="2" height="76" fill="#3C5059" />
              <rect x="118" y="0" width="7" height="76" fill="#4A3227" />
              <rect x="120" y="0" width="2" height="76" fill="#7D5640" />
              <rect x="114" y="12" width="12" height="12" fill="#241912" />
              <rect x="116" y="14" width="8" height="8" fill="#BFB59F" />
              <rect x="119" y="15" width="2" height="4" fill="#99342E" />

              <rect x="18" y="4" width="34" height="26" fill="#1B2226" />
              <rect x="20" y="6" width="30" height="22" fill="#3B494F" />
              <rect x="22" y="8" width="26" height="18" fill="#B5B0A1" />
              <rect x="25" y="11" width="10" height="8" fill="#3C6354" />
              <rect x="25" y="21" width="18" height="2" fill="#8C332E" />

              <rect x="58" y="3" width="52" height="62" fill="#1C1514" />
              <rect x="60" y="5" width="48" height="58" fill="#733E32" />
              <rect x="63" y="8" width="42" height="28" fill="#BFA886" />
              <rect x="70" y="20" width="28" height="9" fill="#335C57" />
              <rect x="66" y="41" width="36" height="4" fill="#C9B79C" />
              <rect x="66" y="48" width="26" height="3" fill="#B09574" />

              <rect x="19" y="36" width="32" height="34" fill="#1C1712" />
              <rect x="21" y="38" width="28" height="30" fill="#63533C" />
              <rect x="24" y="41" width="22" height="24" fill="#BFB697" />
              <rect x="27" y="46" width="16" height="2" fill="#524B3E" />
              <rect x="27" y="52" width="13" height="2" fill="#524B3E" />
            </svg>
          </div>
        </div>
      </div>

      {/* COUNTERTOP LEDGE (Left: Interactive Sink | Center: 3-Tab Physical Drawer Console | Right: Interactive Chopping Board) */}
      <div className="diorama-counter-ledge">
        <div
          data-drop-station="wash"
          className={`counter-sink-zone shop-interactive ${washRelevant ? 'prop-cue-cyan' : ''} ${
            hoverTarget === 'station:wash' ? 'station-lit' : ''
          } ${washSink.done ? 'station-done-lit' : ''}`}
          title="水槽：拖入青菜/番茄清洗"
        >
          <div className="px-sink-basin">
            <svg className="px-faucet-svg" width="66" height="30" viewBox="0 0 33 15" shapeRendering="crispEdges">
              <rect x="2" y="6" width="5" height="9" fill="#2A4A42" />
              <rect x="3" y="7" width="3" height="7" fill="#59A68A" />
              <rect x="3" y="4" width="3" height="2" fill="#CBD5E1" />
              <rect x="5" y="4" width="3" height="1" fill="#E2E8F0" />
              <rect x="22" y="3" width="4" height="12" fill="#64748B" />
              <rect x="23" y="3" width="2" height="12" fill="#CBD5E1" />
              <rect x="15" y="1" width="11" height="3" fill="#94A3B8" />
              <rect x="16" y="1" width="8" height="1" fill="#F1F5F9" />
              <rect x="14" y="3" width="3" height="4" fill="#64748B" />
              <rect x="15" y="3" width="1" height="4" fill="#E2E8F0" />
              {washSink.item && !washSink.done && (
                <>
                  <rect x="15" y="7" width="2" height="8" fill="#6DC5E8" />
                  <rect x="14" y="11" width="4" height="3" fill="#C4F1FF" />
                </>
              )}
            </svg>

            {washSink.item ? (
              <div
                className={`sink-active-item ${washSink.done ? 'draggable-station-item' : ''}`}
                onPointerDown={(e) => {
                  if (e.button !== 0 || !washSink.item || !washSink.done) return;
                  e.preventDefault();
                  onStartDrag(e, 'wash', washSink.item);
                }}
              >
                <ItemSprite defId={washSink.item.defId} size={30} />
                <div className="sink-item-col">
                  <span className={washSink.done ? 'text-emerald' : 'text-cyan'}>
                    {washSink.done ? '已洗净·拖出' : '冲洗中'}
                  </span>
                  <div className="px-mini-gauge">
                    <div
                      className="px-mini-fill"
                      style={{ width: `${washSink.progress}%`, backgroundColor: '#5CB6D1' }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="sink-water-idle">
                <span className="sink-drain-grate" />
              </div>
            )}
          </div>
          <div className="counter-station-caption">水槽 · 洗菜</div>
        </div>

        {/* CENTER COUNTER SLAB: 2-PAGE DRAWER SWITCHER (桌面 / 仓库，培育舱以实体物品放在仓库内！) */}
        <div className="counter-center-slab">
          <div className="drawer-tab-strip">
            <button
              data-drop-tab="workbench"
              className={`drawer-tab-btn ${shownTab === 'workbench' ? 'dtab-active' : ''} ${
                hoverTarget === 'tab:workbench' ? 'dtab-drop-hover' : ''
              }`}
              onClick={() => onSelectDrawerTab('workbench')}
            >
              <span>灶台桌面</span>
              <small className="mono">
                {workbenchWidth}×{workbenchHeight}
              </small>
            </button>
            <button
              data-drop-tab={isService ? undefined : 'storage'}
              className={`drawer-tab-btn ${shownTab === 'storage' ? 'dtab-active' : ''} ${
                isService ? 'dtab-locked' : ''
              } ${hoverTarget === 'tab:storage' ? 'dtab-drop-hover' : ''}`}
              onClick={() => onSelectDrawerTab('storage')}
            >
              <span>{isService ? '🔒 仓库' : '后厨仓库'}</span>
              {!isService && readyCropsCount > 0 ? (
                <em className="tab-ready-dot">培育熟{readyCropsCount}</em>
              ) : (
                !isService && (
                  <small className="mono">
                    {STORAGE_WIDTH}×{STORAGE_HEIGHT}
                  </small>
                )
              )}
            </button>
          </div>
        </div>

        {/* RIGHT COUNTER: FULL BUTCHER-BLOCK CHOPPING BOARD */}
        <div
          data-drop-station="chop"
          className={`counter-chop-zone counter-chop-full shop-interactive ${
            chopRelevant ? 'prop-cue-amber' : ''
          } ${hoverTarget === 'station:chop' ? 'station-lit' : ''} ${
            chopBoard.done ? 'station-done-lit' : ''
          }`}
          title="砧板：拖入星菇/肉排切配"
        >
          <div className="px-chop-board-rich">
            {chopBoard.item ? (
              <div
                className={`sink-active-item ${chopBoard.done ? 'draggable-station-item' : ''}`}
                onPointerDown={(e) => {
                  if (e.button !== 0 || !chopBoard.item || !chopBoard.done) return;
                  e.preventDefault();
                  onStartDrag(e, 'chop', chopBoard.item);
                }}
              >
                <ItemSprite defId={chopBoard.item.defId} size={30} />
                <div className="sink-item-col">
                  <span className="text-amber">
                    {chopBoard.done ? '已切好·拖出' : '切配中'}
                  </span>
                  <div className="px-mini-gauge">
                    <div
                      className="px-mini-fill"
                      style={{ width: `${chopBoard.progress}%`, backgroundColor: '#D9A754' }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="chop-idle-scene">
                <svg width="58" height="22" viewBox="0 0 29 11" shapeRendering="crispEdges">
                  <rect x="2" y="2" width="16" height="7" fill="#182026" />
                  <rect x="3" y="3" width="14" height="5" fill="#CBD5E1" />
                  <rect x="3" y="3" width="14" height="2" fill="#F1F5F9" />
                  <rect x="3" y="7" width="14" height="1" fill="#64748B" />
                  <rect x="18" y="3" width="9" height="4" fill="#2B1C12" />
                  <rect x="18" y="4" width="8" height="2" fill="#7D4F2E" />
                  <rect x="20" y="4" width="1" height="1" fill="#E2B857" />
                  <rect x="23" y="4" width="1" height="1" fill="#E2B857" />
                </svg>
              </div>
            )}
          </div>
          <div className="counter-station-caption">砧板 · 切配</div>
        </div>
      </div>

      {/* LOWER CABINET: ORIGINAL 3-ZONE LAYOUT (Left: Vent + Bottom-Left Trash Bin | Center: 3-Page Drawer | Right: Dossier + Bedroll) */}
      <div className="diorama-lower">
        <div className="diorama-cabinet-left">
          {/* Muted architectural metal vent at top-left under counter (no cluttered sticky note!) */}
          <div className="px-metal-vent bg-prop-muted" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>

          {/* BOTTOM-LEFT CORNER: REALISTIC FLOOR-STANDING KITCHEN TRASH BIN */}
          <div
            data-drop-station="disposal"
            className={`px-floor-trashbin shop-interactive ${
              trashRelevant ? 'prop-cue-red' : ''
            } ${trashHovered ? 'trashbin-open' : ''}`}
            title="厨余垃圾桶：拖入废弃食材或菜品丢弃"
          >
            <svg width="108" height="122" viewBox="0 0 40 46" shapeRendering="crispEdges">
              <rect x="4" y="41" width="32" height="5" fill="#080C0C" opacity="0.8" />
              <rect x="2" y="43" width="36" height="2" fill="#080C0C" opacity="0.5" />

              {trashHovered ? (
                <>
                  <rect x="6" y="1" width="26" height="5" fill="#182024" />
                  <rect x="7" y="2" width="24" height="3" fill="#99ACB5" />
                  <rect x="8" y="2" width="20" height="1" fill="#E6F0F5" />
                  <rect x="6" y="7" width="28" height="6" fill="#111618" />
                  <rect x="8" y="8" width="24" height="4" fill="#21181B" />
                  <rect x="11" y="9" width="18" height="2" fill="#D9534F" opacity="0.55" />
                </>
              ) : (
                <>
                  <rect x="15" y="4" width="10" height="3" fill="#1A2226" />
                  <rect x="16" y="5" width="8" height="2" fill="#A6B8C0" />
                  <rect x="6" y="7" width="28" height="6" fill="#182024" />
                  <rect x="7" y="8" width="26" height="4" fill="#82949C" />
                  <rect x="8" y="8" width="22" height="2" fill="#C4D4DB" />
                  <rect x="9" y="8" width="14" height="1" fill="#EEF5F8" />
                  <rect x="5" y="11" width="30" height="3" fill="#465459" />
                </>
              )}

              <rect x="6" y="14" width="28" height="28" fill="#151C1F" />
              <rect x="7" y="14" width="26" height="27" fill="#596970" />
              <rect x="8" y="14" width="6" height="27" fill="#7D919A" />
              <rect x="9" y="14" width="2" height="27" fill="#B2C5CE" />
              <rect x="26" y="14" width="7" height="27" fill="#3D4A4F" />
              <rect x="30" y="14" width="3" height="27" fill="#283236" />

              <rect x="13" y="16" width="2" height="22" fill="#3F4D54" />
              <rect x="19" y="16" width="2" height="22" fill="#3F4D54" />
              <rect x="25" y="16" width="2" height="22" fill="#2E393E" />

              <rect x="4" y="17" width="3" height="6" fill="#232D30" />
              <rect x="5" y="18" width="1" height="4" fill="#7D919A" />
              <rect x="33" y="17" width="3" height="6" fill="#232D30" />

              <rect x="7" y="24" width="26" height="5" fill="#252C30" />
              <rect x="8" y="25" width="24" height="3" fill="#C79B44" />
              <rect x="10" y="25" width="3" height="3" fill="#1E2326" />
              <rect x="16" y="25" width="3" height="3" fill="#1E2326" />
              <rect x="22" y="25" width="3" height="3" fill="#1E2326" />
              <rect x="28" y="25" width="3" height="3" fill="#1E2326" />

              <rect x="6" y="39" width="28" height="3" fill="#1D2426" />
              <rect x="14" y="40" width="12" height="3" fill="#111618" />
              <rect x="15" y="41" width="10" height="2" fill="#A6B8C0" />
            </svg>
            <span className="prop-pill-tag">{trashHovered ? '松手丢弃' : '垃圾桶'}</span>
          </div>
        </div>

        {/* CENTER 3-PAGE RECESSED DRAWER WELL (灶台桌面 / 后厨仓库 / 培育舱) */}
        <div className="diorama-workbench-well">
          {shownTab === 'workbench' && (
            <WorkbenchGrid
              boardId="workbench"
              labelLeft="灶台桌面"
              labelRight={`${workbenchWidth}×${workbenchHeight}`}
              width={workbenchWidth}
              height={workbenchHeight}
              cellSize={wbCellSize}
              items={workbenchItems}
              drag={drag}
              hoverCell={hoverCell}
              hoverTarget={hoverTarget}
              isService={isService}
              openContainerUids={openContainerUids}
              selectedUids={
                selection?.boardId === 'workbench' ? new Set(selection.uids) : undefined
              }
              equippedItemUid={equippedItemUid}
              marquee={marquee}
              onStartDrag={(e, src, item) => onStartDrag(e, src, item)}
              onStartMarquee={onStartMarquee}
              onItemContextMenu={onItemContextMenu}
              onGridContextMenu={onGridContextMenu}
              onHoverItem={onHoverItem}
              onUseEquippedOnWok={onUseEquippedOnWok}
              onQuickTransfer={!isService ? (item) => onQuickTransfer('workbench', item) : undefined}
              onOpenContainer={onOpenContainer}
              onPlateFromWok={onPlateFromWok}
              onClearBurntWok={onClearBurntWok}
            />
          )}

          {shownTab === 'storage' && (
            <WorkbenchGrid
              boardId="storage"
              labelLeft="后厨仓库（双击生态培育舱开启培育）"
              labelRight={`${STORAGE_WIDTH}×${STORAGE_HEIGHT}`}
              width={STORAGE_WIDTH}
              height={STORAGE_HEIGHT}
              cellSize={storageCellSize}
              items={storageItems}
              drag={drag}
              hoverCell={hoverCell}
              hoverTarget={hoverTarget}
              isService={false}
              openContainerUids={openContainerUids}
              selectedUids={selection?.boardId === 'storage' ? new Set(selection.uids) : undefined}
              equippedItemUid={equippedItemUid}
              marquee={marquee}
              hydroReadyCount={readyCropsCount}
              onStartDrag={(e, src, item) => onStartDrag(e, src, item)}
              onStartMarquee={onStartMarquee}
              onItemContextMenu={onItemContextMenu}
              onGridContextMenu={onGridContextMenu}
              onHoverItem={onHoverItem}
              onQuickTransfer={(item) => onQuickTransfer('storage', item)}
              onOpenContainer={onOpenContainer}
            />
          )}
        </div>

        {/* RIGHT CABINET: ORIGINAL LAYOUT (Dossier Folder + Vent + Bottom-Right Bedroll!) */}
        <div className="diorama-cabinet-right">
          <button
            className="px-dossier-btn shop-interactive"
            onClick={onOpenDossier}
            title="翻阅菜谱档案袋"
          >
            <svg width="110" height="62" viewBox="0 0 36 20" shapeRendering="crispEdges">
              <rect x="2" y="4" width="32" height="15" fill="#1A1510" />
              <rect x="3" y="2" width="12" height="3" fill="#A68B60" />
              <rect x="3" y="4" width="30" height="14" fill="#9E8258" />
              <rect x="4" y="5" width="28" height="12" fill="#C4A879" />
              <rect x="4" y="5" width="28" height="5" fill="#DAC092" />
              <rect x="15" y="8" width="6" height="4" fill="#59462D" />
              <rect x="16" y="9" width="4" height="2" fill="#F0CF73" />
              <rect x="25" y="12" width="5" height="3" fill="#A63B35" />
            </svg>
            <span className="prop-pill-tag">菜谱档案</span>
          </button>

          <div className="px-metal-vent bg-prop-muted" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>

          <button
            type="button"
            className={`px-bedroll-prop shop-interactive ${
              isAfterHours ? 'bedroll-ready' : 'bedroll-idle'
            }`}
            disabled={!isAfterHours}
            onClick={() => isAfterHours && onOpenSleepModal()}
            title={
              isAfterHours
                ? '点击睡袋：决定今晚入睡时间与明日开店时段'
                : '打烊接待完成后点击睡袋熄灯排班'
            }
          >
            <svg width="108" height="88" viewBox="0 0 36 30" shapeRendering="crispEdges">
              <rect x="4" y="25" width="28" height="4" fill="#080C0C" opacity="0.78" />
              <rect x="10" y="3" width="16" height="6" fill="#231F1B" />
              <rect x="11" y="4" width="14" height="4" fill="#D9D2C0" />
              <rect x="12" y="4" width="8" height="2" fill="#F2EDE0" />
              <rect x="4" y="8" width="28" height="18" fill="#261712" />
              <rect x="5" y="9" width="26" height="16" fill="#8C4E34" />
              <rect x="7" y="9" width="20" height="13" fill="#B56A47" />
              <rect x="9" y="10" width="14" height="5" fill="#D48B63" />
              <rect x="5" y="11" width="6" height="12" fill="#593222" />
              <rect x="6" y="13" width="4" height="8" fill="#9E5E40" />
              <rect x="7" y="15" width="2" height="4" fill="#3B2016" />
              <rect x="13" y="8" width="3" height="18" fill="#36221A" />
              <rect x="13" y="14" width="3" height="4" fill="#D9B15F" />
              <rect x="24" y="8" width="3" height="18" fill="#36221A" />
              <rect x="24" y="14" width="3" height="4" fill="#D9B15F" />
            </svg>
            <span className={`prop-pill-tag ${isAfterHours ? 'prop-pill-gold' : ''}`}>
              {isAfterHours ? '🌙 睡觉排班' : '睡袋'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
