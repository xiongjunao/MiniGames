import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FloatingContainerWindow } from './components/FloatingContainerWindow';
import { FloatingDragPreview } from './components/FloatingDragPreview';
import { FloatingHydroWindow } from './components/FloatingHydroWindow';
import { GuideModal } from './components/GuideModal';
import { ItemHoverTooltip } from './components/ItemHoverTooltip';
import { ContextMenuAction, PixelContextMenu } from './components/PixelContextMenu';
import { DrawerTab, ShopDiorama } from './components/ShopDiorama';
import { SleepScheduleModal } from './components/SleepScheduleModal';
import { ItemSprite } from './components/Sprites';
import { SummaryModal } from './components/SummaryModal';
import {
  canAcceptIngredientInWok,
  createFilledPlateStack,
  createGreensBundle,
  createIdleWokData,
  createInitialHydroItems,
  createInitialStorage,
  createInitialWorkbench,
  CUSTOMER_POOL,
  generateDailyMarketTrends,
  generateDailyVisitors,
  getReputationTier,
  HYDRO_MODULES,
  isRecipeUnlockedForShift,
  ITEM_DEFS,
  matchWokRecipe,
  MEAL_SHIFTS,
  RECIPE_BY_ID,
  RECIPES,
  RENT_AMOUNT,
  RENT_CYCLE_DAYS,
  SLEEP_OPTION_BY_ID,
  STORAGE_HEIGHT,
  STORAGE_WIDTH,
  WORKBENCH_BASE_HEIGHT,
  WORKBENCH_BASE_WIDTH,
  WORKBENCH_EXPANDED_HEIGHT,
  WORKBENCH_EXPANDED_WIDTH,
} from './data/gameData';
import {
  ContextMenuState,
  CustomerOrder,
  DaySummary,
  DragPayload,
  EquippedToolState,
  GamePhase,
  GridItemInstance,
  GroupDragEntry,
  HoverInspectInfo,
  HydroPlacedItem,
  MarketTrend,
  MarqueeRect,
  MealShiftId,
  OpenContainerWindow,
  QualityTier,
  SelectionState,
  SleepOptionId,
  StationSlotState,
  UpgradeState,
  VisitorEncounter,
  VisitorOffer,
} from './types';
import {
  autoArrangeItems,
  canPlaceGroup,
  canPlaceShape,
  countItemsByDef,
  dishQualityFromScore,
  findFreePlacement,
  getGroupTransformedItems,
  nextUid,
  QUALITY_LABEL,
  QUALITY_PRICE_MULT,
  QUALITY_SCORE_MAP,
  rotateShape,
} from './utils/grid';
import { computeHydroGridMetrics, evaluateCropItemMetrics } from './utils/hydro';
import { sound } from './utils/sound';

const SHIFT_DURATION_SEC = 90;

const CATEGORY_RANK: Record<string, number> = {
  wok: 0,
  container: 1,
  consumable: 2,
  plate: 3,
  dish: 4,
  ingredient: 5,
  waste: 6,
};

function canContainerAccept(containerDefId: string, itemDefId: string): boolean {
  const cDef = ITEM_DEFS[containerDefId];
  const iDef = ITEM_DEFS[itemDefId];
  if (!cDef || !iDef || cDef.category !== 'container') return false;
  if (iDef.category === 'container') return false;
  if (cDef.allowedDefIds) return cDef.allowedDefIds.includes(iDef.id);
  if (cDef.allowedCategories) return cDef.allowedCategories.includes(iDef.category);
  return true;
}

export default function App() {
  const [day, setDay] = useState(1);
  const [currentShiftId, setCurrentShiftId] = useState<MealShiftId>('breakfast');
  const [lastSleepId, setLastSleepId] = useState<SleepOptionId>('normal');
  const [showSleepModal, setShowSleepModal] = useState(false);
  const [phase, setPhase] = useState<GamePhase>('PREP');
  const [cash, setCash] = useState(50);
  const [reputation, setReputation] = useState(1);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showDossier, setShowDossier] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const [upgrades, setUpgrades] = useState<UpgradeState>({
    workbenchExpanded: false,
    wok2Unlocked: false,
    fastWash: false,
    fastChop: false,
    farmExpanded: false,
  });

  const [storageItems, setStorageItems] = useState<GridItemInstance[]>(() => createInitialStorage());
  const [workbenchItems, setWorkbenchItems] = useState<GridItemInstance[]>(() =>
    createInitialWorkbench()
  );
  const [activeDrawerTab, setActiveDrawerTab] = useState<DrawerTab>('workbench');
  const [openContainers, setOpenContainers] = useState<OpenContainerWindow[]>([]);
  const [hydroItems, setHydroItems] = useState<HydroPlacedItem[]>(() => createInitialHydroItems());
  const [marketTrends, setMarketTrends] = useState<MarketTrend[]>(() =>
    generateDailyMarketTrends(1)
  );
  const [visitors, setVisitors] = useState<VisitorEncounter[]>([]);
  const [visitorIndex, setVisitorIndex] = useState(0);

  // Service runtime
  const [timeRemaining, setTimeRemaining] = useState(SHIFT_DURATION_SEC);
  const [nextSpawnIn, setNextSpawnIn] = useState(4.0);
  const [customers, setCustomers] = useState<CustomerOrder[]>([]);
  const [washSink, setWashSink] = useState<StationSlotState>({ item: null, progress: 0, done: false });
  const [chopBoard, setChopBoard] = useState<StationSlotState>({ item: null, progress: 0, done: false });

  const [ordersServed, setOrdersServed] = useState(0);
  const [ordersMissed, setOrdersMissed] = useState(0);
  const [perfectCount, setPerfectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [shiftDishRevenue, setShiftDishRevenue] = useState(0);
  const [shiftTipsRevenue, setShiftTipsRevenue] = useState(0);
  const [shiftEventBonusRevenue, setShiftEventBonusRevenue] = useState(0);
  const [shiftRepDelta, setShiftRepDelta] = useState(0);
  const [daySummary, setDaySummary] = useState<DaySummary | null>(null);

  // Interaction states (1:1 Probably Stolen)
  const [toast, setToast] = useState<{ text: string; kind: 'info' | 'good' | 'warn' } | null>(null);
  const [drag, setDrag] = useState<DragPayload | null>(null);
  const [hoverCell, setHoverCell] = useState<{ boardId: string; x: number; y: number } | null>(null);
  const [hoverTarget, setHoverTarget] = useState<string | null>(null);
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [marquee, setMarquee] = useState<MarqueeRect | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [equippedTool, setEquippedTool] = useState<EquippedToolState | null>(null);
  const [equipCursor, setEquipCursor] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoverInspect, setHoverInspect] = useState<HoverInspectInfo | null>(null);
  const [inspectedItem, setInspectedItem] = useState<GridItemInstance | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const tabHoverTimerRef = useRef<number | null>(null);
  const wokDingedRef = useRef<Record<string, boolean>>({});
  const serviceEndLockRef = useRef(false);
  const dragRef = useRef<DragPayload | null>(null);
  dragRef.current = drag;
  const lastClickRef = useRef<{ uid: string; time: number } | null>(null);

  const workbenchWidth = upgrades.workbenchExpanded
    ? WORKBENCH_EXPANDED_WIDTH
    : WORKBENCH_BASE_WIDTH;
  const workbenchHeight = upgrades.workbenchExpanded
    ? WORKBENCH_EXPANDED_HEIGHT
    : WORKBENCH_BASE_HEIGHT;
  const currentShift = MEAL_SHIFTS[currentShiftId];
  const currentSleep = SLEEP_OPTION_BY_ID[lastSleepId];
  const targetOrders = Math.min(8, 4 + day);

  const openContainerUids = useMemo(
    () => new Set(openContainers.map((w) => w.containerUid)),
    [openContainers]
  );

  const showToast = useCallback((text: string, kind: 'info' | 'good' | 'warn' = 'info') => {
    setToast({ text, kind });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const toggleMute = () => {
    sound.muted = !muted;
    setMuted(!muted);
  };

  // --- CONTAINER HELPERS ---

  const findContainerLocation = useCallback(
    (containerUid: string): { board: 'storage' | 'workbench'; item: GridItemInstance } | null => {
      const inWb = workbenchItems.find((i) => i.uid === containerUid);
      if (inWb) return { board: 'workbench', item: inWb };
      const inSt = storageItems.find((i) => i.uid === containerUid);
      if (inSt) return { board: 'storage', item: inSt };
      return null;
    },
    [storageItems, workbenchItems]
  );

  const updateContainerContents = useCallback(
    (containerUid: string, updater: (contents: GridItemInstance[]) => GridItemInstance[]) => {
      setWorkbenchItems((prev) =>
        prev.map((it) =>
          it.uid === containerUid ? { ...it, contents: updater(it.contents ?? []) } : it
        )
      );
      setStorageItems((prev) =>
        prev.map((it) =>
          it.uid === containerUid ? { ...it, contents: updater(it.contents ?? []) } : it
        )
      );
    },
    []
  );

  const handleOpenContainer = useCallback(
    (item: GridItemInstance, clientX: number, clientY: number) => {
      const def = ITEM_DEFS[item.defId];
      if (!def || def.category !== 'container') return;
      sound.playPickup();
      setOpenContainers((prev) => {
        const exists = prev.find((w) => w.containerUid === item.uid);
        if (exists) return prev.filter((w) => w.containerUid !== item.uid);
        const winW = (def.containerWidth ?? 5) * 40 + 36;
        const winH = (def.containerHeight ?? 5) * 40 + 90;
        const prefX = clientX + 26;
        const x =
          prefX + winW < window.innerWidth - 12 ? prefX : Math.max(12, clientX - winW - 22);
        const y = Math.max(12, Math.min(window.innerHeight - winH - 16, clientY - 50));
        return [...prev, { containerUid: item.uid, x, y }];
      });
    },
    []
  );

  const handleMoveContainerWindow = (containerUid: string, x: number, y: number) => {
    setOpenContainers((prev) =>
      prev.map((w) => (w.containerUid === containerUid ? { ...w, x, y } : w))
    );
  };

  const handleCloseContainerWindow = (containerUid: string) => {
    sound.playSnap();
    setOpenContainers((prev) => prev.filter((w) => w.containerUid !== containerUid));
  };

  const handleSortBoard = (boardId: string, mode: 'compact' | 'category') => {
    const rankFn = (defId: string) => CATEGORY_RANK[ITEM_DEFS[defId]?.category ?? 'waste'] ?? 9;
    if (boardId === 'storage') {
      setStorageItems((prev) =>
        autoArrangeItems(
          STORAGE_WIDTH,
          STORAGE_HEIGHT,
          prev,
          (id) => ITEM_DEFS[id]?.shape ?? [[1]],
          mode,
          rankFn
        )
      );
    } else if (boardId === 'workbench') {
      setWorkbenchItems((prev) =>
        autoArrangeItems(
          workbenchWidth,
          workbenchHeight,
          prev,
          (id) => ITEM_DEFS[id]?.shape ?? [[1]],
          mode,
          rankFn
        )
      );
    } else if (boardId.startsWith('container:')) {
      const cid = boardId.slice('container:'.length);
      const loc = findContainerLocation(cid);
      const def = loc ? ITEM_DEFS[loc.item.defId] : null;
      if (loc && def?.containerWidth && def.containerHeight) {
        updateContainerContents(cid, (prev) =>
          autoArrangeItems(
            def.containerWidth!,
            def.containerHeight!,
            prev,
            (id) => ITEM_DEFS[id]?.shape ?? [[1]],
            mode,
            rankFn
          )
        );
      }
    }
    sound.playSnap();
    showToast(mode === 'category' ? '已按品类归类排列' : '已智能紧密整理', 'info');
  };

  const addItemIntoList = (
    list: GridItemInstance[],
    width: number,
    height: number,
    incoming: Omit<GridItemInstance, 'uid' | 'x' | 'y' | 'rotation'> & { uid?: string }
  ): GridItemInstance[] | null => {
    const def = ITEM_DEFS[incoming.defId];
    if (!def) return null;
    const check = list.map((x) => ({
      uid: x.uid,
      x: x.x,
      y: x.y,
      rotation: x.rotation,
      shape: ITEM_DEFS[x.defId]?.shape ?? [[1]],
    }));
    const slot = findFreePlacement(width, height, check, def.shape, 0);
    if (!slot) return null;
    return [
      ...list,
      {
        ...incoming,
        uid: incoming.uid ?? nextUid('it'),
        x: slot.x,
        y: slot.y,
        rotation: slot.rotation,
      },
    ];
  };

  const spawnCustomer = useCallback(
    (
      existing: CustomerOrder[],
      forceRecipeId?: string,
      wbStockOverride?: Record<string, number>
    ): CustomerOrder | null => {
      const usedSlots = new Set(existing.map((c) => c.slotIndex));
      let freeSlot = -1;
      for (let i = 0; i < 3; i++) {
        if (!usedSlots.has(i)) {
          freeSlot = i;
          break;
        }
      }
      if (freeSlot === -1) return null;

      const shift = MEAL_SHIFTS[currentShiftId];
      const unlockedRecipes = RECIPES.filter((r) =>
        isRecipeUnlockedForShift(r, day, currentShiftId)
      );
      const wbCountsNow = wbStockOverride ?? countItemsByDef(workbenchItems);
      const craftableUnlocked = unlockedRecipes.filter((r) =>
        r.requirements.every((req) => (wbCountsNow[req.defId] ?? 0) > 0)
      );
      const featuredCraftable = craftableUnlocked.filter((r) =>
        shift.featuredRecipeIds.includes(r.id)
      );

      let chosenRecipe = unlockedRecipes[0];
      if (forceRecipeId && RECIPE_BY_ID[forceRecipeId]) {
        chosenRecipe = RECIPE_BY_ID[forceRecipeId];
      } else if (featuredCraftable.length > 0 && Math.random() < 0.78) {
        chosenRecipe = featuredCraftable[Math.floor(Math.random() * featuredCraftable.length)];
      } else if (craftableUnlocked.length > 0) {
        chosenRecipe = craftableUnlocked[Math.floor(Math.random() * craftableUnlocked.length)];
      } else {
        const featuredUnlocked = unlockedRecipes.filter((r) =>
          shift.featuredRecipeIds.includes(r.id)
        );
        const pool = featuredUnlocked.length > 0 ? featuredUnlocked : unlockedRecipes;
        chosenRecipe = pool[Math.floor(Math.random() * pool.length)];
      }

      const person =
        Math.random() < shift.inspectorBias
          ? CUSTOMER_POOL.find((p) => p.avatarId === 'inspector') ?? CUSTOMER_POOL[0]
          : CUSTOMER_POOL[Math.floor(Math.random() * CUSTOMER_POOL.length)];
      const minQuality =
        person.avatarId === 'inspector' && (day >= 2 || currentShiftId === 'dinner')
          ? 'A'
          : Math.random() < 0.24 + shift.inspectorBias * 0.5
          ? 'B'
          : undefined;

      const baseMaxSec = day === 1 ? 48 : Math.max(30, 46 - day * 2);
      const maxSec = Math.max(24, Math.round(baseMaxSec * shift.patienceMult));
      return {
        uid: nextUid('cust'),
        customerName: person.name,
        customerRole: person.role,
        avatarId: person.avatarId,
        recipeId: chosenRecipe.id,
        minQuality,
        patienceSec: maxSec,
        maxPatienceSec: maxSec,
        slotIndex: freeSlot,
      };
    },
    [currentShiftId, day, workbenchItems]
  );

  // Conclude shift
  const finishShift = useCallback(() => {
    if (serviceEndLockRef.current) return;
    serviceEndLockRef.current = true;
    setPaused(false);
    setDrag(null);
    setHoverCell(null);
    setHoverTarget(null);
    setOpenContainers([]);
    setSelection(null);
    setEquippedTool(null);
    setContextMenu(null);
    setInspectedItem(null);

    const shift = MEAL_SHIFTS[currentShiftId];
    const tier = getReputationTier(reputation + shiftRepDelta);
    const ratio = Math.min(1, ordersServed / Math.max(1, targetOrders));
    const rawStipend =
      ordersServed >= targetOrders ? tier.stipendBonus : Math.round(tier.stipendBonus * ratio * 0.75);
    const fixedStipend =
      ordersServed >= targetOrders ? Math.round(rawStipend * shift.stipendMult) : rawStipend;

    const isRentDay = day % RENT_CYCLE_DAYS === 0;
    const rentPaid = isRentDay ? RENT_AMOUNT : 0;
    const netCashDelta =
      fixedStipend + shiftDishRevenue + shiftTipsRevenue + shiftEventBonusRevenue - rentPaid;

    const keptOnWb: GridItemInstance[] = [];
    const returnPool: GridItemInstance[] = [];
    for (const it of workbenchItems) {
      const def = ITEM_DEFS[it.defId];
      if (!def) continue;
      if (def.category === 'wok') {
        keptOnWb.push({ ...it, wok: createIdleWokData() });
      } else if (def.category === 'container') {
        keptOnWb.push({
          ...it,
          contents: (it.contents ?? []).map((c) => ({ ...c, washed: false, chopped: false })),
        });
      } else if (def.category !== 'dish' && def.category !== 'waste') {
        returnPool.push({ ...it, washed: false, chopped: false });
      }
    }
    if (washSink.item) returnPool.push({ ...washSink.item, washed: false });
    if (chopBoard.item) returnPool.push({ ...chopBoard.item, chopped: false });

    setStorageItems((prev) => {
      let next = [...prev];
      for (const item of returnPool) {
        const merged = addItemIntoList(next, STORAGE_WIDTH, STORAGE_HEIGHT, item);
        if (merged) next = merged;
      }
      return next;
    });

    setWorkbenchItems(keptOnWb);
    setWashSink({ item: null, progress: 0, done: false });
    setChopBoard({ item: null, progress: 0, done: false });
    setCustomers([]);

    setHydroItems((prev) =>
      prev.map((h) =>
        HYDRO_MODULES[h.moduleId]?.category === 'crop' ? { ...h, readyToHarvest: true } : h
      )
    );

    setCash((c) => Math.max(0, c + netCashDelta));
    setReputation((r) => Math.max(0, r + shiftRepDelta));
    setDaySummary({
      day,
      shiftId: currentShiftId,
      ordersServed,
      ordersMissed,
      perfectCount,
      targetOrders,
      fixedStipend,
      dishRevenue: shiftDishRevenue,
      tipsRevenue: shiftTipsRevenue,
      eventBonusRevenue: shiftEventBonusRevenue,
      rentPaid,
      repGained: shiftRepDelta,
      netCashDelta,
    });
    setPhase('SUMMARY');
    sound.playServeCash(ordersServed >= targetOrders);
  }, [
    chopBoard.item,
    currentShiftId,
    day,
    ordersMissed,
    ordersServed,
    perfectCount,
    reputation,
    shiftDishRevenue,
    shiftEventBonusRevenue,
    shiftRepDelta,
    shiftTipsRevenue,
    targetOrders,
    washSink.item,
    workbenchItems,
  ]);

  // Real-time Service tick (100ms)
  useEffect(() => {
    if (phase !== 'SERVICE' || paused) return;
    const dt = 0.1;
    const shift = MEAL_SHIFTS[currentShiftId];
    const sleepMult = SLEEP_OPTION_BY_ID[lastSleepId].prepSpeedMult;

    const timer = window.setInterval(() => {
      setTimeRemaining((prev) => Math.max(0, prev - dt));

      setWashSink((prev) => {
        if (!prev.item || prev.done) return prev;
        const speed = (upgrades.fastWash ? 84 : 48) * sleepMult;
        const nextProg = Math.min(100, prev.progress + speed * dt);
        if (nextProg >= 100) {
          sound.playReadyDing();
          return { item: { ...prev.item, washed: true }, progress: 100, done: true };
        }
        return { ...prev, progress: nextProg };
      });

      setChopBoard((prev) => {
        if (!prev.item || prev.done) return prev;
        const speed = (upgrades.fastChop ? 84 : 50) * sleepMult;
        const nextProg = Math.min(100, prev.progress + speed * dt);
        if (nextProg >= 100) {
          sound.playReadyDing();
          return { item: { ...prev.item, chopped: true }, progress: 100, done: true };
        }
        return { ...prev, progress: nextProg };
      });

      setWorkbenchItems((prevItems) =>
        prevItems.map((it) => {
          if (it.defId !== 'wok' || !it.wok) return it;
          const wok = it.wok;
          if (wok.phase === 'oiling') {
            // Oil preheats smoothly and holds at optimal temperature (76°); oil alone never burns!
            const nextTemp = Math.min(76, wok.oilTemp + 10.5 * shift.cookSpeedMult * dt);
            if (wok.oilTemp < 45 && nextTemp >= 45) sound.playReadyDing();
            return { ...it, wok: { ...wok, oilTemp: nextTemp } };
          }
          if (wok.phase === 'cooking') {
            const recipe = wok.matchedRecipeId ? RECIPE_BY_ID[wok.matchedRecipeId] : null;
            if (!recipe) {
              return {
                ...it,
                wok: { ...wok, cookProgress: Math.min(44, wok.cookProgress + 8 * dt) },
              };
            }
            const nextProg = wok.cookProgress + ((100 / recipe.cookDuration) * shift.cookSpeedMult) * dt;
            const dingKey = `${it.uid}_${recipe.id}`;
            if (wok.cookProgress < 62 && nextProg >= 62 && !wokDingedRef.current[dingKey]) {
              wokDingedRef.current[dingKey] = true;
              sound.playReadyDing();
            }
            if (nextProg >= 100) {
              sound.playBurntAlarm();
              return { ...it, wok: { ...wok, phase: 'burnt', cookProgress: 100 } };
            }
            return { ...it, wok: { ...wok, cookProgress: nextProg } };
          }
          return it;
        })
      );

      setNextSpawnIn((prevSp) => {
        const nextSp = Math.max(0, prevSp - dt);
        if (nextSp <= 0) {
          setCustomers((prevCusts) => {
            if (prevCusts.length >= 3) return prevCusts;
            const fresh = spawnCustomer(prevCusts);
            if (fresh) sound.playPickup();
            return fresh ? [...prevCusts, fresh] : prevCusts;
          });
          const baseInterval = day === 1 ? 7.2 : Math.max(4.5, 6.8 - day * 0.45);
          return Number((baseInterval * shift.spawnIntervalMult).toFixed(2));
        }
        return nextSp;
      });

      setCustomers((prev) => {
        let missedNow = 0;
        const kept: CustomerOrder[] = [];
        for (const c of prev) {
          if (c.servedFeedback) {
            kept.push(c);
            continue;
          }
          const nextSec = c.patienceSec - dt;
          if (nextSec <= 0) missedNow += 1;
          else kept.push({ ...c, patienceSec: nextSec });
        }
        if (missedNow > 0) {
          sound.playError();
          setOrdersMissed((m) => m + missedNow);
          setCombo(0);
          setShiftRepDelta((r) => r - missedNow * shift.missRepPenalty);
          showToast(`有顾客等餐超时离开了！信誉 -${missedNow * shift.missRepPenalty}`, 'warn');
        }
        return kept;
      });
    }, 100);

    return () => window.clearInterval(timer);
  }, [
    currentShiftId,
    day,
    lastSleepId,
    paused,
    phase,
    showToast,
    spawnCustomer,
    upgrades.fastChop,
    upgrades.fastWash,
  ]);

  useEffect(() => {
    if (phase === 'SERVICE' && timeRemaining <= 0 && !serviceEndLockRef.current) {
      finishShift();
    }
  }, [finishShift, phase, timeRemaining]);

  // Esc clears selection / equipped tool / menus
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !dragRef.current) {
        setSelection(null);
        setEquippedTool(null);
        setContextMenu(null);
        setInspectedItem(null);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, []);

  // Track cursor & right-click cancel while an item is Equipped (Probably Stolen continuous use!)
  useEffect(() => {
    if (!equippedTool) return;
    const onMove = (e: PointerEvent) => setEquipCursor({ x: e.clientX, y: e.clientY });
    const onCtx = (e: MouseEvent) => {
      e.preventDefault();
      sound.playSnap();
      setEquippedTool(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('contextmenu', onCtx);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('contextmenu', onCtx);
    };
  }, [equippedTool]);

  // --- PREP ACTIONS ---

  const handleQuickTransfer = (from: 'storage' | 'workbench', item: GridItemInstance) => {
    const def = ITEM_DEFS[item.defId];
    if (!def) return;
    if (from === 'storage') {
      if (item.defId === 'hydro_pod') {
        sound.playError();
        showToast('生态培育舱只能放在【后厨仓库】中！双击即可打开培育', 'warn');
        return;
      }
      const added = addItemIntoList(workbenchItems, workbenchWidth, workbenchHeight, item);
      if (!added) {
        sound.playError();
        showToast('下方储物格空间不足！可以把菜放进菜篮里压缩空间', 'warn');
        return;
      }
      sound.playSnap();
      setStorageItems((prev) => prev.filter((x) => x.uid !== item.uid));
      setWorkbenchItems(added);
    } else {
      if (def.category === 'wok' && workbenchItems.filter((i) => i.defId === 'wok').length <= 1) {
        showToast('至少保留一口平底锅在储物格里做菜！', 'info');
        return;
      }
      const added = addItemIntoList(storageItems, STORAGE_WIDTH, STORAGE_HEIGHT, item);
      if (!added) {
        sound.playError();
        showToast('冷库已满！', 'warn');
        return;
      }
      sound.playSnap();
      setWorkbenchItems((prev) => prev.filter((x) => x.uid !== item.uid));
      setStorageItems(added);
    }
  };

  const handleAutoPack = () => {
    let nextStorage = [...storageItems];
    let nextWb = [...workbenchItems];
    let moved = 0;

    const essentialIds = ['oil', 'plate_stack'];
    if (day >= 2 || currentShiftId === 'dinner' || currentShiftId === 'late_night') {
      essentialIds.push('spice');
    }

    for (const defId of essentialIds) {
      const alreadyOnWb = nextWb.some(
        (i) => i.defId === defId && (defId !== 'plate_stack' || (i.contents?.length ?? 0) > 0)
      );
      if (alreadyOnWb) continue;
      const chosen = nextStorage.find((i) => i.defId === defId);
      if (!chosen) continue;
      const added = addItemIntoList(nextWb, workbenchWidth, workbenchHeight, chosen);
      if (added) {
        nextStorage = nextStorage.filter((x) => x.uid !== chosen.uid);
        nextWb = added;
        moved += 1;
      }
    }

    const basketIdx = nextWb.findIndex((i) => i.defId === 'basket');
    if (basketIdx >= 0) {
      const bItem = nextWb[basketIdx];
      let bContents = [...(bItem.contents ?? [])];
      const preferredIngs = new Set(
        MEAL_SHIFTS[currentShiftId].featuredRecipeIds.flatMap(
          (rid) => RECIPE_BY_ID[rid]?.requirements.map((r) => r.defId) ?? []
        )
      );
      const candidates = nextStorage
        .filter((i) => ITEM_DEFS[i.defId]?.category === 'ingredient')
        .sort((a, b) => {
          const prefDiff = Number(preferredIngs.has(b.defId)) - Number(preferredIngs.has(a.defId));
          if (prefDiff !== 0) return prefDiff;
          return QUALITY_SCORE_MAP[b.quality] - QUALITY_SCORE_MAP[a.quality];
        });

      for (const ing of candidates) {
        const added = addItemIntoList(bContents, 5, 5, ing);
        if (!added) continue;
        bContents = added;
        nextStorage = nextStorage.filter((x) => x.uid !== ing.uid);
        moved += 1;
      }
      nextWb = nextWb.map((x, idx) => (idx === basketIdx ? { ...x, contents: bContents } : x));
    }

    if (moved > 0) {
      sound.playSnap();
      setStorageItems(nextStorage);
      setWorkbenchItems(nextWb);
      showToast(`已按【${currentShift.name}】需求装填 ${moved} 件物资到桌面与菜篮！`, 'good');
    } else {
      showToast('所需油、餐盘堆与菜篮食材均已就位！双击菜篮可查看里面', 'info');
    }
  };

  const handleOpenShop = () => {
    const counts = countItemsByDef(workbenchItems);
    const hasWok = (counts.wok ?? 0) > 0;
    const hasOil = workbenchItems.some((i) => i.defId === 'oil' && (i.capacity ?? 0) > 0);
    const hasPlate = (counts.plate ?? 0) > 0;
    const hasIng =
      (counts.greens ?? 0) +
        (counts.egg ?? 0) +
        (counts.shroom ?? 0) +
        (counts.tomato ?? 0) +
        (counts.steak ?? 0) >
      0;

    if (!hasWok || !hasOil || !hasPlate || !hasIng) {
      sound.playError();
      showToast('开店前灶台桌面至少需要：平底锅 + 菜籽油 + 餐盘(堆) + 食材！', 'warn');
      return;
    }

    const wbUids = new Set(workbenchItems.map((i) => i.uid));
    setOpenContainers((prev) => prev.filter((w) => wbUids.has(w.containerUid)));
    setActiveDrawerTab('workbench');
    setSelection(null);
    setContextMenu(null);

    serviceEndLockRef.current = false;
    wokDingedRef.current = {};
    setPaused(false);
    setTimeRemaining(SHIFT_DURATION_SEC);
    // Customers walk in gradually after opening shutter (no instant crowd at t=0!)
    setNextSpawnIn(Number((3.2 * currentShift.spawnIntervalMult).toFixed(2)));
    setOrdersServed(0);
    setOrdersMissed(0);
    setPerfectCount(0);
    setCombo(0);
    setShiftDishRevenue(0);
    setShiftTipsRevenue(0);
    setShiftEventBonusRevenue(0);
    setShiftRepDelta(0);
    setWashSink({ item: null, progress: 0, done: false });
    setChopBoard({ item: null, progress: 0, done: false });

    setCustomers([]);
    setPhase('SERVICE');
    sound.playServeCash(false);
    showToast(
      `${currentShift.icon} ${currentShift.name}拉闸开张！趁首批客人到来前可先热锅倒油`,
      'good'
    );
  };

  // --- PLATE & WOK HELPERS ---

  const consumeOnePlateFromWb = useCallback(
    (items: GridItemInstance[], preferredStackUid?: string): GridItemInstance[] | null => {
      if (preferredStackUid) {
        const stack = items.find((i) => i.uid === preferredStackUid && i.defId === 'plate_stack');
        if (stack && (stack.contents?.length ?? 0) > 0) {
          const popped = stack.contents![stack.contents!.length - 1];
          return items.map((i) =>
            i.uid === preferredStackUid
              ? { ...i, contents: (i.contents ?? []).filter((p) => p.uid !== popped.uid) }
              : i
          );
        }
        return null;
      }
      const loosePlate = items.find((i) => i.defId === 'plate');
      if (loosePlate) return items.filter((i) => i.uid !== loosePlate.uid);
      const nonEmptyStack = items.find(
        (i) => i.defId === 'plate_stack' && (i.contents?.length ?? 0) > 0
      );
      if (nonEmptyStack) {
        const popped = nonEmptyStack.contents![nonEmptyStack.contents!.length - 1];
        return items.map((i) =>
          i.uid === nonEmptyStack.uid
            ? { ...i, contents: (i.contents ?? []).filter((p) => p.uid !== popped.uid) }
            : i
        );
      }
      return null;
    },
    []
  );

  const buildPlatedDishFromWok = (wokItem: GridItemInstance): GridItemInstance | null => {
    const wok = wokItem.wok;
    if (!wok || !wok.matchedRecipeId) return null;
    const recipe = RECIPE_BY_ID[wok.matchedRecipeId];
    if (!recipe) return null;
    const avgQ =
      wok.ingredients.reduce((sum, ing) => sum + QUALITY_SCORE_MAP[ing.quality], 0) /
      Math.max(1, wok.ingredients.length);
    const perfectCook = wok.cookProgress >= 62 && wok.cookProgress <= 86;
    const quality = dishQualityFromScore(avgQ, wok.perfectOilEntry, perfectCook);

    return {
      uid: nextUid('dish'),
      defId: recipe.dishDefId,
      x: 0,
      y: 0,
      rotation: 0,
      quality,
      count: 1,
      dishPerfect: perfectCook,
    };
  };

  const resetWokInWb = (items: GridItemInstance[], wokUid: string): GridItemInstance[] => {
    Object.keys(wokDingedRef.current).forEach((k) => {
      if (k.startsWith(`${wokUid}_`)) delete wokDingedRef.current[k];
    });
    return items.map((it) => (it.uid === wokUid ? { ...it, wok: createIdleWokData() } : it));
  };

  const serveDishToCustomer = useCallback(
    (dishItem: GridItemInstance, customerUid: string, onConsumed: () => void) => {
      const cust = customers.find((c) => c.uid === customerUid && !c.servedFeedback);
      if (!cust) return false;
      const dishDef = ITEM_DEFS[dishItem.defId];
      if (!dishDef || dishDef.category !== 'dish') {
        sound.playError();
        showToast('只能把【装好盘的热菜】端给顾客！', 'warn');
        return false;
      }
      if (dishDef.recipeId !== cust.recipeId) {
        sound.playError();
        showToast(`这位客人点的是【${RECIPE_BY_ID[cust.recipeId]?.name}】！`, 'warn');
        return false;
      }

      const shift = MEAL_SHIFTS[currentShiftId];
      const recipe = RECIPE_BY_ID[cust.recipeId];
      const basePay = Math.round(recipe.basePay * shift.basePayMult);
      const qMult = QUALITY_PRICE_MULT[dishItem.quality] ?? 1;
      const qualityBonus = Math.round(basePay * (qMult - 1) * 0.55 * shift.qualityTipMult);
      const fastServed = cust.patienceSec / cust.maxPatienceSec >= 0.5;
      const speedBonus = fastServed ? Math.round(basePay * 0.2 * shift.speedTipMult) : 0;
      const perfectBonus = dishItem.dishPerfect ? Math.round(basePay * 0.22) : 0;
      const comboBonus = Math.round(Math.min(18, combo * 3) * shift.comboTipMult);
      const totalTips = qualityBonus + speedBonus + perfectBonus + comboBonus;

      const metQualityReq =
        !cust.minQuality || QUALITY_SCORE_MAP[dishItem.quality] >= QUALITY_SCORE_MAP[cust.minQuality];
      const isPerfect = Boolean(dishItem.dishPerfect && metQualityReq);

      // Shift-specific event triggers!
      let eventBonus = 0;
      let eventRep = 0;
      if (currentShiftId === 'breakfast' && fastServed) {
        eventBonus = 6;
      } else if (
        currentShiftId === 'dinner' &&
        (dishItem.quality === 'A' || dishItem.quality === 'S')
      ) {
        eventRep = 4;
      } else if (currentShiftId === 'late_night' && isPerfect) {
        eventBonus = 12;
      }

      const totalEarned = basePay + totalTips + eventBonus;
      const rawRep =
        recipe.reputationReward +
        (isPerfect ? 3 : 0) +
        (dishItem.quality === 'S' ? 4 : dishItem.quality === 'A' ? 2 : 0);
      const repGain = Math.round(rawRep * shift.repMult) + eventRep;

      onConsumed();
      sound.playServeCash(isPerfect);
      setOrdersServed((n) => n + 1);
      if (isPerfect) setPerfectCount((p) => p + 1);
      setCombo((c) => c + 1);
      setShiftDishRevenue((v) => v + basePay);
      setShiftTipsRevenue((v) => v + totalTips);
      if (eventBonus > 0) setShiftEventBonusRevenue((v) => v + eventBonus);
      setShiftRepDelta((r) => r + repGain);

      setCustomers((prev) =>
        prev.map((c) =>
          c.uid === customerUid
            ? {
                ...c,
                servedFeedback: {
                  text: `${QUALITY_LABEL[dishItem.quality]}出品`,
                  earned: totalEarned,
                  rep: repGain,
                  grade: isPerfect ? 'PERFECT' : 'GOOD',
                },
              }
            : c
        )
      );

      window.setTimeout(() => {
        setCustomers((prev) => prev.filter((c) => c.uid !== customerUid));
      }, 1250);

      return true;
    },
    [combo, currentShiftId, customers, showToast]
  );

  const plateDishOntoWorkbench = (
    wokUid: string,
    afterPlateConsumedWb: GridItemInstance[],
    targetCell?: { x: number; y: number; rotation: 0 | 1 | 2 | 3 }
  ): boolean => {
    const wokItem = workbenchItems.find((w) => w.uid === wokUid);
    if (!wokItem) return false;
    const dish = buildPlatedDishFromWok(wokItem);
    if (!dish) return false;
    const dishDef = ITEM_DEFS[dish.defId];
    const resetList = resetWokInWb(afterPlateConsumedWb, wokUid);

    const check = resetList.map((x) => ({
      uid: x.uid,
      x: x.x,
      y: x.y,
      rotation: x.rotation,
      shape: ITEM_DEFS[x.defId]?.shape ?? [[1]],
    }));

    const placement =
      targetCell &&
      canPlaceShape(
        workbenchWidth,
        workbenchHeight,
        check,
        dishDef.shape,
        targetCell.x,
        targetCell.y,
        targetCell.rotation
      )
        ? targetCell
        : findFreePlacement(workbenchWidth, workbenchHeight, check, dishDef.shape, 0);

    if (!placement) {
      sound.playError();
      showToast('储物格已满放不下热菜！请腾出 3×2 空间，或直接从热锅拖给顾客！', 'warn');
      return false;
    }

    sound.playSnap();
    setWorkbenchItems([
      ...resetList,
      { ...dish, x: placement.x, y: placement.y, rotation: placement.rotation },
    ]);
    showToast(`装盘完成：【${dishDef.name}】(${dish.quality}级) → 拖给顾客！`, 'good');
    return true;
  };

  const handlePlateFromWok = (
    wokUid: string,
    targetCell?: { x: number; y: number; rotation: 0 | 1 | 2 | 3 },
    preferredStackUid?: string
  ) => {
    const wokItem = workbenchItems.find((w) => w.uid === wokUid);
    if (
      !wokItem?.wok ||
      wokItem.wok.phase !== 'cooking' ||
      !wokItem.wok.matchedRecipeId ||
      wokItem.wok.cookProgress < 55
    ) {
      sound.playError();
      showToast('菜还没炒熟，等进度条进入装盘区！', 'warn');
      return;
    }

    const afterPlate = consumeOnePlateFromWb(workbenchItems, preferredStackUid);
    if (!afterPlate) {
      sound.playError();
      showToast('没有可用的【餐盘】了（检查餐盘堆是否已空）！', 'warn');
      return;
    }

    plateDishOntoWorkbench(wokUid, afterPlate, targetCell);
  };

  const handleClearBurntWok = (wokUid: string) => {
    setWorkbenchItems((prev) => resetWokInWb(prev, wokUid));
    sound.playWashSplash();
    showToast('已清理焦糊平底锅', 'info');
  };

  // Continuous Equip Mode: Left-click a Pan while holding equipped Oil or Spice!
  const handleUseEquippedOnWok = useCallback(
    (wokUid: string): boolean => {
      if (!equippedTool || phase !== 'SERVICE') return false;
      const wokItem = workbenchItems.find((w) => w.uid === wokUid);
      if (!wokItem?.wok) return false;
      const wok = wokItem.wok;

      const sourceItem =
        workbenchItems.find((i) => i.uid === equippedTool.itemUid) ??
        storageItems.find((i) => i.uid === equippedTool.itemUid);
      if (!sourceItem) {
        setEquippedTool(null);
        return false;
      }
      const def = ITEM_DEFS[sourceItem.defId];
      const cost = def?.useCost ?? 100;

      if (sourceItem.defId === 'oil') {
        if (wok.phase !== 'empty') {
          sound.playError();
          showToast('这口锅已经有油或在炒菜啦！', 'warn');
          return true;
        }
        if ((sourceItem.capacity ?? 0) < cost) {
          setEquippedTool(null);
          showToast('这瓶菜籽油已倒空！', 'warn');
          return true;
        }
        const nextCap = (sourceItem.capacity ?? 0) - cost;
        setWorkbenchItems((prev) =>
          prev
            .filter((x) => !(x.uid === sourceItem.uid && nextCap <= 0))
            .map((x) => {
              if (x.uid === sourceItem.uid) return { ...x, capacity: nextCap };
              if (x.uid === wokUid) {
                return { ...x, wok: { ...createIdleWokData(), phase: 'oiling', oilTemp: 8 } };
              }
              return x;
            })
        );
        if (nextCap <= 0) setEquippedTool(null);
        sound.playSizzle();
        showToast(`手持倒油 ${cost}ml 预热（剩 ${Math.max(0, nextCap)}ml）`, 'info');
        return true;
      }

      if (sourceItem.defId === 'spice') {
        if (wok.phase === 'empty' || wok.phase === 'burnt') {
          sound.playError();
          showToast('请先热锅下肉排后再撒黑椒！', 'warn');
          return true;
        }
        const curIds = wok.ingredients.map((i) => i.defId);
        if (!canAcceptIngredientInWok(curIds, 'spice', day, currentShiftId)) {
          sound.playError();
          showToast('当前锅内食材不需要黑椒！', 'warn');
          return true;
        }
        const nextCap = (sourceItem.capacity ?? 0) - cost;
        const nextIngs = [...wok.ingredients, { defId: 'spice', quality: sourceItem.quality }];
        const matched = matchWokRecipe(
          nextIngs.map((i) => i.defId),
          day,
          currentShiftId
        );
        setWorkbenchItems((prev) =>
          prev
            .filter((x) => !(x.uid === sourceItem.uid && nextCap <= 0))
            .map((x) => {
              if (x.uid === sourceItem.uid) return { ...x, capacity: nextCap };
              if (x.uid === wokUid && x.wok) {
                return {
                  ...x,
                  wok: {
                    ...x.wok,
                    phase: 'cooking',
                    ingredients: nextIngs,
                    matchedRecipeId: matched ? matched.id : null,
                    cookProgress: Math.min(x.wok.cookProgress, 42),
                  },
                };
              }
              return x;
            })
        );
        if (nextCap <= 0) setEquippedTool(null);
        sound.playSizzle();
        showToast(`已撒入 ${cost}g 星尘黑椒！`, 'good');
        return true;
      }

      return false;
    },
    [currentShiftId, day, equippedTool, phase, showToast, storageItems, workbenchItems]
  );

  // Ctrl+Click instant smart transfer (Probably Stolen 1:1!)
  const handleCtrlQuickMove = (
    source: 'storage' | 'workbench' | 'container',
    item: GridItemInstance,
    sourceContainerUid?: string
  ) => {
    const def = ITEM_DEFS[item.defId];
    if (!def) return;

    if (source === 'container' && sourceContainerUid) {
      const addedWb = addItemIntoList(workbenchItems, workbenchWidth, workbenchHeight, item);
      if (addedWb) {
        updateContainerContents(sourceContainerUid, (prev) => prev.filter((x) => x.uid !== item.uid));
        setWorkbenchItems(addedWb);
        sound.playSnap();
        return;
      }
      if (phase === 'PREP') {
        const addedSt = addItemIntoList(storageItems, STORAGE_WIDTH, STORAGE_HEIGHT, item);
        if (addedSt) {
          updateContainerContents(sourceContainerUid, (prev) => prev.filter((x) => x.uid !== item.uid));
          setStorageItems(addedSt);
          sound.playSnap();
          return;
        }
      }
      sound.playError();
      showToast('目标网格已满！', 'warn');
      return;
    }

    for (const win of openContainers) {
      const loc = findContainerLocation(win.containerUid);
      if (!loc || loc.item.uid === item.uid) continue;
      if (phase === 'SERVICE' && loc.board === 'storage') continue;
      if (!canContainerAccept(loc.item.defId, item.defId)) continue;
      const cDef = ITEM_DEFS[loc.item.defId];
      if (!cDef?.containerWidth || !cDef.containerHeight) continue;
      const added = addItemIntoList(loc.item.contents ?? [], cDef.containerWidth, cDef.containerHeight, item);
      if (added) {
        if (source === 'storage') setStorageItems((p) => p.filter((x) => x.uid !== item.uid));
        else setWorkbenchItems((p) => p.filter((x) => x.uid !== item.uid));
        updateContainerContents(loc.item.uid, () => added);
        sound.playSnap();
        return;
      }
    }

    if (phase !== 'SERVICE' && (source === 'storage' || source === 'workbench')) {
      handleQuickTransfer(source, item);
    }
  };

  const handleSelectDrawerTab = useCallback(
    (tab: DrawerTab) => {
      if (phase === 'SERVICE' && tab !== 'workbench') {
        sound.playError();
        showToast('营业期间仓库与培育舱已锁闭！', 'warn');
        return;
      }
      setActiveDrawerTab(tab);
      setSelection(null);
      setContextMenu(null);
    },
    [phase, showToast]
  );

  // Build a fresh purchasable item instance for Visitor counter buy / drag
  const createPurchasedItem = (defId: string, quality?: QualityTier): GridItemInstance => {
    const def = ITEM_DEFS[defId];
    if (defId === 'plate_stack') {
      return {
        uid: nextUid('pstk'),
        defId: 'plate_stack',
        x: 0,
        y: 0,
        rotation: 0,
        quality: quality ?? 'B',
        count: 1,
        contents: createFilledPlateStack(6).contents,
      };
    }
    if (defId === 'greens_bundle') {
      const q = quality ?? 'B';
      return createGreensBundle([q, q, 'B', 'B']);
    }
    if (defId === 'basket') {
      return {
        uid: nextUid('bsk'),
        defId: 'basket',
        x: 0,
        y: 0,
        rotation: 0,
        quality: quality ?? 'B',
        count: 1,
        contents: [],
      };
    }
    return {
      uid: nextUid('buy'),
      defId,
      x: 0,
      y: 0,
      rotation: 0,
      quality: quality ?? (def?.category === 'ingredient' ? 'C' : 'B'),
      count: 1,
      capacity: def?.maxCapacity,
    };
  };

  const markVisitorOfferSold = useCallback((offerUid?: string) => {
    if (!offerUid) return;
    setVisitors((prev) =>
      prev.map((v) => ({
        ...v,
        offers: v.offers.map((o) => (o.uid === offerUid ? { ...o, sold: true } : o)),
      }))
    );
  }, []);

  // Drag straight off the visiting merchant's counter into Warehouse / Workbench / Hydroponic Bay!
  const handleStartVisitorOfferDrag = (e: React.PointerEvent, offer: VisitorOffer) => {
    if (offer.sold || cash < offer.price || offer.kind === 'upgrade') return;
    const startX = e.clientX;
    const startY = e.clientY;
    let promoted = false;

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    const onMove = (ev: PointerEvent) => {
      if (promoted) return;
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) >= 5) {
        promoted = true;
        cleanup();
        sound.playPickup();
        if (offer.kind === 'hydro' && offer.hydroModuleId) {
          setActiveDrawerTab('storage');
          // Auto-open the physical Hydro Pod container window if it isn't open yet!
          const podItem = storageItems.find((i) => i.defId === 'hydro_pod');
          if (podItem && !openContainerUids.has(podItem.uid)) {
            handleOpenContainer(podItem, Math.min(window.innerWidth - 360, ev.clientX + 40), Math.max(80, ev.clientY - 20));
          }
          const payload: DragPayload = {
            source: 'hydro_palette',
            hydroModuleId: offer.hydroModuleId,
            vendorBuyPrice: offer.price,
            vendorOfferUid: offer.uid,
            rotation: 0,
            pointerX: ev.clientX,
            pointerY: ev.clientY,
          };
          dragRef.current = payload;
          setDrag(payload);
        } else if (offer.kind === 'item' && offer.defId) {
          const fresh = createPurchasedItem(offer.defId, offer.quality);
          const payload: DragPayload = {
            source: 'vendor',
            vendorBuyPrice: offer.price,
            vendorOfferUid: offer.uid,
            vendorQuality: offer.quality,
            item: fresh,
            rotation: 0,
            pointerX: ev.clientX,
            pointerY: ev.clientY,
          };
          dragRef.current = payload;
          setDrag(payload);
        }
      }
    };

    const onUp = () => {
      cleanup();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // --- MARQUEE SELECTION & UNIFIED POINTER DRAG ENGINE ---

  const getItemsOnBoard = useCallback(
    (boardId: string): GridItemInstance[] => {
      if (boardId === 'storage') return storageItems;
      if (boardId === 'workbench') return workbenchItems;
      if (boardId.startsWith('container:')) {
        const cid = boardId.slice('container:'.length);
        return findContainerLocation(cid)?.item.contents ?? [];
      }
      return [];
    },
    [findContainerLocation, storageItems, workbenchItems]
  );

  const handleStartMarquee = (e: React.PointerEvent, boardId: string, surfaceEl: HTMLElement) => {
    setContextMenu(null);
    const rect = surfaceEl.getBoundingClientRect();
    const cellSize = Number(surfaceEl.dataset.cellSize || 29);
    const startX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const startY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    const boardItems = getItemsOnBoard(boardId);
    let movedEnough = false;

    setMarquee({ boardId, startX, startY, curX: startX, curY: startY });

    const computeSelected = (curX: number, curY: number): string[] => {
      const left = Math.min(startX, curX);
      const right = Math.max(startX, curX);
      const top = Math.min(startY, curY);
      const bottom = Math.max(startY, curY);
      const hits: string[] = [];

      for (const it of boardItems) {
        const def = ITEM_DEFS[it.defId];
        if (!def) continue;
        if (phase === 'SERVICE' && def.category === 'wok' && it.wok && it.wok.phase !== 'empty') {
          continue;
        }
        const rotShape = rotateShape(def.shape, it.rotation);
        const il = it.x * cellSize;
        const itop = it.y * cellSize;
        const ir = il + rotShape[0].length * cellSize;
        const ib = itop + rotShape.length * cellSize;
        if (il < right && ir > left && itop < bottom && ib > top) {
          hits.push(it.uid);
        }
      }
      return hits;
    };

    const onMove = (ev: PointerEvent) => {
      const curX = Math.max(0, Math.min(rect.width, ev.clientX - rect.left));
      const curY = Math.max(0, Math.min(rect.height, ev.clientY - rect.top));
      if (Math.hypot(curX - startX, curY - startY) >= 4) movedEnough = true;
      setMarquee({ boardId, startX, startY, curX, curY });
      if (movedEnough) {
        const uids = computeSelected(curX, curY);
        setSelection(uids.length > 0 ? { boardId, uids } : null);
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setMarquee(null);
      if (!movedEnough) setSelection(null);
      else sound.playPickup();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startItemDrag = (
    e: React.PointerEvent,
    source: 'storage' | 'workbench' | 'container' | 'wash' | 'chop' | 'wok_ready',
    item: GridItemInstance,
    sourceContainerUid?: string
  ) => {
    const startX = e.clientX;
    const startY = e.clientY;
    const isShift = e.shiftKey;
    const isCtrl = e.ctrlKey || e.metaKey;
    const itemBoardId =
      source === 'container' && sourceContainerUid ? `container:${sourceContainerUid}` : source;
    let promoted = false;
    setContextMenu(null);

    const cleanup = () => {
      window.removeEventListener('pointermove', onPendingMove);
      window.removeEventListener('pointerup', onPendingUp);
    };

    const onPendingMove = (ev: PointerEvent) => {
      if (promoted) return;
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) >= 5) {
        promoted = true;
        cleanup();
        sound.playPickup();

        const isGroupDrag =
          (source === 'storage' || source === 'workbench' || source === 'container') &&
          selection &&
          selection.boardId === itemBoardId &&
          selection.uids.includes(item.uid) &&
          selection.uids.length > 1;

        if (isGroupDrag) {
          const allOnBoard = getItemsOnBoard(itemBoardId);
          const selSet = new Set(selection.uids);
          const selectedItems = allOnBoard.filter((x) => selSet.has(x.uid));
          if (selectedItems.length > 1) {
            let minX = Infinity;
            let minY = Infinity;
            let maxX = -Infinity;
            let maxY = -Infinity;
            for (const si of selectedItems) {
              const rs = rotateShape(ITEM_DEFS[si.defId]?.shape ?? [[1]], si.rotation);
              minX = Math.min(minX, si.x);
              minY = Math.min(minY, si.y);
              maxX = Math.max(maxX, si.x + rs[0].length);
              maxY = Math.max(maxY, si.y + rs.length);
            }
            const entries: GroupDragEntry[] = selectedItems.map((si) => ({
              item: si,
              relX: si.x - minX,
              relY: si.y - minY,
            }));
            const payload: DragPayload = {
              source,
              sourceContainerUid,
              item,
              groupEntries: entries,
              groupWidth: maxX - minX,
              groupHeight: maxY - minY,
              rotation: 0,
              pointerX: ev.clientX,
              pointerY: ev.clientY,
            };
            dragRef.current = payload;
            setDrag(payload);
            return;
          }
        }

        setSelection(null);
        const payload: DragPayload = {
          source,
          sourceContainerUid,
          item,
          sourceWokUid: source === 'wok_ready' ? item.uid : undefined,
          rotation: item.rotation ?? 0,
          pointerX: ev.clientX,
          pointerY: ev.clientY,
        };
        dragRef.current = payload;
        setDrag(payload);
      }
    };

    const onPendingUp = (ev: PointerEvent) => {
      cleanup();
      if (promoted) return;

      if (isCtrl && (source === 'storage' || source === 'workbench' || source === 'container')) {
        handleCtrlQuickMove(source, item, sourceContainerUid);
        return;
      }

      if (isShift && (source === 'storage' || source === 'workbench' || source === 'container')) {
        sound.playPickup();
        setSelection((prev) => {
          if (!prev || prev.boardId !== itemBoardId) {
            return { boardId: itemBoardId, uids: [item.uid] };
          }
          const exists = prev.uids.includes(item.uid);
          const nextUids = exists
            ? prev.uids.filter((id) => id !== item.uid)
            : [...prev.uids, item.uid];
          return nextUids.length > 0 ? { boardId: itemBoardId, uids: nextUids } : null;
        });
        return;
      }

      const now = Date.now();
      const prev = lastClickRef.current;
      if (prev && prev.uid === item.uid && now - prev.time <= 380) {
        lastClickRef.current = null;
        setSelection(null);
        const def = ITEM_DEFS[item.defId];
        if (def?.category === 'container') {
          handleOpenContainer(item, ev.clientX, ev.clientY);
        } else if (phase !== 'SERVICE' && (source === 'storage' || source === 'workbench')) {
          handleQuickTransfer(source, item);
        } else if (phase === 'SERVICE') {
          setInspectedItem(item);
          sound.playPickup();
        }
      } else {
        lastClickRef.current = { uid: item.uid, time: now };
      }
    };

    window.addEventListener('pointermove', onPendingMove);
    window.addEventListener('pointerup', onPendingUp);
  };

  const startHydroDrag = (
    e: React.PointerEvent,
    source: 'hydro_palette' | 'hydro_grid',
    moduleId: string,
    hydroUid?: string,
    rotation: 0 | 1 | 2 | 3 = 0
  ) => {
    sound.playPickup();
    const payload: DragPayload = {
      source,
      hydroModuleId: moduleId,
      hydroUid,
      rotation,
      pointerX: e.clientX,
      pointerY: e.clientY,
    };
    dragRef.current = payload;
    setDrag(payload);
  };

  const computeClampedCell = (
    el: Element,
    clientX: number,
    clientY: number,
    shape: number[][],
    rotation: 0 | 1 | 2 | 3,
    fallbackCellSize: number
  ) => {
    const rect = el.getBoundingClientRect();
    const cellSize = Number((el as HTMLElement).dataset.cellSize || fallbackCellSize);
    const gridW = Number((el as HTMLElement).dataset.gridW || Math.round(rect.width / cellSize));
    const gridH = Number((el as HTMLElement).dataset.gridH || Math.round(rect.height / cellSize));
    const rotated = rotateShape(shape, rotation);
    const cols = rotated[0].length;
    const rows = rotated.length;
    const rawX = Math.round((clientX - rect.left - (cols * cellSize) / 2) / cellSize);
    const rawY = Math.round((clientY - rect.top - (rows * cellSize) / 2) / cellSize);
    return {
      x: Math.max(0, Math.min(Math.max(0, gridW - cols), rawX)),
      y: Math.max(0, Math.min(Math.max(0, gridH - rows), rawY)),
    };
  };

  const getActiveDragFootprint = (activeDrag: DragPayload): { shape: number[][]; rotation: 0 | 1 | 2 | 3 } => {
    if (activeDrag.groupEntries && activeDrag.groupWidth && activeDrag.groupHeight) {
      const transformed = getGroupTransformedItems(
        activeDrag.groupEntries,
        activeDrag.groupWidth,
        activeDrag.groupHeight,
        activeDrag.rotation,
        (id) => ITEM_DEFS[id]?.shape ?? [[1]]
      );
      return {
        shape: Array.from({ length: transformed.height }, () => Array(transformed.width).fill(1)),
        rotation: 0,
      };
    }
    if (activeDrag.source === 'wok_ready') {
      return { shape: ITEM_DEFS.dish_greens.shape, rotation: activeDrag.rotation };
    }
    if (activeDrag.item && ITEM_DEFS[activeDrag.item.defId]) {
      return { shape: ITEM_DEFS[activeDrag.item.defId].shape, rotation: activeDrag.rotation };
    }
    if (activeDrag.hydroModuleId && HYDRO_MODULES[activeDrag.hydroModuleId]) {
      return { shape: HYDRO_MODULES[activeDrag.hydroModuleId].shape, rotation: activeDrag.rotation };
    }
    return { shape: [[1]], rotation: 0 };
  };

  const resolveDropAtPoint = useCallback(
    (clientX: number, clientY: number, activeDrag: DragPayload) => {
      const els = document.elementsFromPoint(clientX, clientY);
      const isGroup = Boolean(activeDrag.groupEntries && activeDrag.groupEntries.length > 1);
      const footprint = getActiveDragFootprint(activeDrag);

      for (const el of els) {
        const boardId = (el as HTMLElement).dataset?.dropBoard;
        if (boardId && boardId.startsWith('container:')) {
          const pos = computeClampedCell(el, clientX, clientY, footprint.shape, footprint.rotation, 40);
          return { type: 'board' as const, boardId, x: pos.x, y: pos.y };
        }
      }

      // Drawer Tab button drop / hover-switch (桌面 / 仓库 / 培育舱)
      if (phase !== 'SERVICE') {
        for (const el of els) {
          const tab = (el as HTMLElement).dataset?.dropTab as DrawerTab | undefined;
          if (tab) return { type: 'tab' as const, id: tab };
        }
      }

      if (!isGroup) {
        for (const el of els) {
          const custUid = (el as HTMLElement).dataset?.dropCustomer;
          if (custUid) return { type: 'customer' as const, id: custUid };
        }
      }

      for (const el of els) {
        const st = (el as HTMLElement).dataset?.dropStation;
        if (st && (!isGroup || st === 'disposal')) {
          return { type: 'station' as const, id: st };
        }
      }

      if (
        !isGroup &&
        activeDrag.source !== 'wok_ready' &&
        activeDrag.item &&
        activeDrag.item.defId !== 'wok'
      ) {
        for (const el of els) {
          const wokUid = (el as HTMLElement).dataset?.dropWokUid;
          if (wokUid && wokUid !== activeDrag.item.uid) {
            return { type: 'wok' as const, id: wokUid };
          }
        }
      }

      const groupUids = isGroup ? new Set(activeDrag.groupEntries!.map((g) => g.item.uid)) : null;
      if (activeDrag.source === 'hydro_palette') {
        for (const el of els) {
          const cUid = (el as HTMLElement).dataset?.dropContainerUid;
          if (!cUid) continue;
          const loc = findContainerLocation(cUid);
          if (loc && loc.item.defId === 'hydro_pod') {
            return { type: 'container_item' as const, id: cUid };
          }
        }
      }
      if (isGroup || (activeDrag.item && ITEM_DEFS[activeDrag.item.defId]?.category !== 'container')) {
        for (const el of els) {
          const cUid = (el as HTMLElement).dataset?.dropContainerUid;
          if (!cUid) continue;
          if (isGroup && groupUids?.has(cUid)) continue;
          if (!isGroup && cUid === activeDrag.item?.uid) continue;
          const loc = findContainerLocation(cUid);
          if (!loc || loc.item.defId === 'hydro_pod') continue;
          if (isGroup) {
            if (activeDrag.groupEntries!.some((g) => canContainerAccept(loc.item.defId, g.item.defId))) {
              return { type: 'container_item' as const, id: cUid };
            }
          } else if (activeDrag.item && canContainerAccept(loc.item.defId, activeDrag.item.defId)) {
            return { type: 'container_item' as const, id: cUid };
          }
        }
      }

      for (const el of els) {
        const boardId = (el as HTMLElement).dataset?.dropBoard;
        if (boardId) {
          const pos = computeClampedCell(el, clientX, clientY, footprint.shape, footprint.rotation, 29);
          return { type: 'board' as const, boardId, x: pos.x, y: pos.y };
        }
      }

      return null;
    },
    [findContainerLocation]
  );

  const isDragging = drag !== null;

  useEffect(() => {
    if (!isDragging) return;

    const clearTabTimer = () => {
      if (tabHoverTimerRef.current) {
        window.clearTimeout(tabHoverTimerRef.current);
        tabHoverTimerRef.current = null;
      }
    };

    const updateHover = (x: number, y: number, cur: DragPayload) => {
      const hit = resolveDropAtPoint(x, y, cur);
      if (hit?.type !== 'tab') clearTabTimer();

      if (hit?.type === 'board') {
        setHoverCell({ boardId: hit.boardId, x: hit.x, y: hit.y });
        setHoverTarget(null);
      } else if (hit?.type === 'tab') {
        setHoverCell(null);
        setHoverTarget(`tab:${hit.id}`);
        // Auto-switch drawer tab smoothly if hovering over the other tab while dragging!
        if (hit.id !== activeDrawerTab && !tabHoverTimerRef.current) {
          const targetTab = hit.id;
          tabHoverTimerRef.current = window.setTimeout(() => {
            tabHoverTimerRef.current = null;
            setActiveDrawerTab(targetTab);
            sound.playPickup();
          }, 260);
        }
      } else if (hit?.type === 'customer') {
        setHoverCell(null);
        setHoverTarget(`customer:${hit.id}`);
      } else if (hit?.type === 'wok') {
        setHoverCell(null);
        setHoverTarget(`wok:${hit.id}`);
      } else if (hit?.type === 'container_item') {
        setHoverCell(null);
        setHoverTarget(`container_item:${hit.id}`);
      } else if (hit?.type === 'station') {
        setHoverCell(null);
        setHoverTarget(`station:${hit.id}`);
      } else {
        setHoverCell(null);
        setHoverTarget(null);
      }
    };

    const handleMove = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const updated = { ...cur, pointerX: e.clientX, pointerY: e.clientY };
      dragRef.current = updated;
      setDrag(updated);
      updateHover(e.clientX, e.clientY, updated);
    };

    const rotateDrag = (step: 1 | 2 | 3 = 1) => {
      const cur = dragRef.current;
      if (!cur) return;
      sound.playRotate();
      const updated: DragPayload = {
        ...cur,
        rotation: ((cur.rotation + step) % 4) as 0 | 1 | 2 | 3,
      };
      dragRef.current = updated;
      setDrag(updated);
      updateHover(updated.pointerX, updated.pointerY, updated);
    };

    const cancelDrag = () => {
      sound.playSnap();
      dragRef.current = null;
      setDrag(null);
      setHoverCell(null);
      setHoverTarget(null);
    };

    // Probably Stolen 1:1 controls: Wheel Up/Down rotates CW/CCW; Q/E/R/F rotate & flip; Right-Click cancels drag!
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      rotateDrag(e.deltaY < 0 ? 1 : 3);
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'e' || e.key === 'E' || e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        rotateDrag(1);
      } else if (e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        rotateDrag(3);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        rotateDrag(2);
      } else if (e.key === 'Escape') {
        cancelDrag();
      }
    };

    const handleAuxDown = (e: PointerEvent) => {
      if (e.button === 1) {
        e.preventDefault();
        rotateDrag(2);
      } else if (e.button === 2) {
        e.preventDefault();
        cancelDrag();
      }
    };

    const handleCtx = (e: MouseEvent) => {
      e.preventDefault();
      cancelDrag();
    };

    const handleUp = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const active = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      setHoverCell(null);
      setHoverTarget(null);
      if (!active) return;

      const hit = resolveDropAtPoint(e.clientX, e.clientY, active);
      if (!hit) return;

      // 1. Hydro Farm drops (supports direct drop onto [培育舱] tab OR hydro grid!)
      if (active.source === 'hydro_palette' || active.source === 'hydro_grid') {
        const mod = active.hydroModuleId ? HYDRO_MODULES[active.hydroModuleId] : null;
        if (!mod) return;
        const farmW = 6;
        const farmH = upgrades.farmExpanded ? 5 : 4;
        const existing = hydroItems.map((h) => ({
          uid: h.uid,
          x: h.x,
          y: h.y,
          rotation: h.rotation,
          shape: HYDRO_MODULES[h.moduleId]?.shape ?? [[1]],
        }));

        let targetX = -1;
        let targetY = -1;
        let targetRot = active.rotation;

        if (hit.type === 'board' && hit.boardId === 'hydro') {
          const ok = canPlaceShape(
            farmW,
            farmH,
            existing,
            mod.shape,
            hit.x,
            hit.y,
            active.rotation,
            active.source === 'hydro_grid' ? active.hydroUid : undefined
          );
          if (!ok) {
            sound.playError();
            showToast('培育舱该位置放不下！滚轮或 E/Q 旋转', 'warn');
            return;
          }
          targetX = hit.x;
          targetY = hit.y;
        } else if (
          active.source === 'hydro_palette' &&
          (hit.type === 'container_item' || (hit.type === 'tab' && hit.id === 'storage'))
        ) {
          const slot = findFreePlacement(farmW, farmH, existing, mod.shape, active.rotation);
          if (!slot) {
            sound.playError();
            showToast('培育舱已满！双击生态培育舱整理或拆除旧模块', 'warn');
            return;
          }
          targetX = slot.x;
          targetY = slot.y;
          targetRot = slot.rotation;
        } else {
          return;
        }

        if (active.source === 'hydro_palette') {
          const effectiveCost = active.vendorBuyPrice ?? mod.cost;
          if (cash < effectiveCost) {
            sound.playError();
            showToast('资金不足！', 'warn');
            return;
          }
          setCash((c) => c - effectiveCost);
          setHydroItems((prev) => [
            ...prev,
            {
              uid: nextUid('hy'),
              moduleId: mod.id,
              x: targetX,
              y: targetY,
              rotation: targetRot,
              readyToHarvest: false,
            },
          ]);
          markVisitorOfferSold(active.vendorOfferUid);
          sound.playSnap();
          showToast(`购入并装入生态培育舱：【${mod.name}】(-${effectiveCost} 贝)`, 'good');
        } else if (active.hydroUid) {
          setHydroItems((prev) =>
            prev.map((h) =>
              h.uid === active.hydroUid
                ? { ...h, x: targetX, y: targetY, rotation: targetRot }
                : h
            )
          );
          sound.playSnap();
        }
        return;
      }

      // 2. Direct drag from cooked Pan -> Customer OR Workbench slot
      if (active.source === 'wok_ready' && active.sourceWokUid) {
        const wokItem = workbenchItems.find((w) => w.uid === active.sourceWokUid);
        if (!wokItem?.wok || wokItem.wok.cookProgress < 55) return;

        if (hit.type === 'customer') {
          const afterPlate = consumeOnePlateFromWb(workbenchItems);
          if (!afterPlate) {
            sound.playError();
            showToast('工作台没有可用【餐盘】可装盘！', 'warn');
            return;
          }
          const dish = buildPlatedDishFromWok(wokItem);
          if (!dish) return;
          serveDishToCustomer(dish, hit.id, () => {
            setWorkbenchItems(resetWokInWb(afterPlate, wokItem.uid));
          });
        } else if (hit.type === 'board' && hit.boardId === 'workbench') {
          handlePlateFromWok(wokItem.uid, { x: hit.x, y: hit.y, rotation: active.rotation });
        }
        return;
      }

      // 2.5. Multi-item Group Drag drop
      if (
        active.groupEntries &&
        active.groupEntries.length > 1 &&
        active.groupWidth &&
        active.groupHeight
      ) {
        const entries = active.groupEntries;
        const transformed = getGroupTransformedItems(
          entries,
          active.groupWidth,
          active.groupHeight,
          active.rotation,
          (id) => ITEM_DEFS[id]?.shape ?? [[1]]
        );
        const removeUidsFromSource = (uidsToRemove: Set<string>) => {
          if (active.source === 'storage') {
            setStorageItems((prev) => prev.filter((x) => !uidsToRemove.has(x.uid)));
          } else if (active.source === 'workbench') {
            setWorkbenchItems((prev) => prev.filter((x) => !uidsToRemove.has(x.uid)));
          } else if (active.source === 'container' && active.sourceContainerUid) {
            updateContainerContents(active.sourceContainerUid, (prev) =>
              prev.filter((x) => !uidsToRemove.has(x.uid))
            );
          }
        };

        if (hit.type === 'station' && hit.id === 'disposal' && phase === 'SERVICE') {
          const discardable = new Set(
            entries
              .map((g) => g.item)
              .filter((it) => {
                const c = ITEM_DEFS[it.defId]?.category;
                return c !== 'wok' && c !== 'container';
              })
              .map((it) => it.uid)
          );
          if (discardable.size > 0) {
            removeUidsFromSource(discardable);
            setSelection(null);
            sound.playSnap();
            showToast(`已批量丢弃 ${discardable.size} 件物品`, 'info');
          }
          return;
        }

        if (
          hit.type === 'container_item' ||
          (hit.type === 'board' && hit.boardId.startsWith('container:'))
        ) {
          const targetCid =
            hit.type === 'container_item' ? hit.id : hit.boardId.slice('container:'.length);
          const loc = findContainerLocation(targetCid);
          if (!loc) return;
          const cDef = ITEM_DEFS[loc.item.defId];
          if (!cDef?.containerWidth || !cDef.containerHeight) return;

          const sameContainer =
            active.source === 'container' && active.sourceContainerUid === targetCid;
          const allAccepted = transformed.items.every(
            (t) => t.item.uid !== targetCid && canContainerAccept(loc.item.defId, t.item.defId)
          );

          if (hit.type === 'board' && allAccepted) {
            const curContents = loc.item.contents ?? [];
            const check = curContents.map((x) => ({
              uid: x.uid,
              x: x.x,
              y: x.y,
              rotation: x.rotation,
              shape: ITEM_DEFS[x.defId]?.shape ?? [[1]],
            }));
            const ignoreSet = sameContainer ? new Set(entries.map((g) => g.item.uid)) : undefined;
            const offsets = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
            for (const [dx, dy] of offsets) {
              if (
                canPlaceGroup(
                  cDef.containerWidth,
                  cDef.containerHeight,
                  check,
                  transformed.items,
                  hit.x + dx,
                  hit.y + dy,
                  (id) => ITEM_DEFS[id]?.shape ?? [[1]],
                  ignoreSet
                )
              ) {
                const movedItems: GridItemInstance[] = transformed.items.map((t) => ({
                  ...t.item,
                  x: hit.x + dx + t.relX,
                  y: hit.y + dy + t.relY,
                  rotation: t.rotation,
                }));
                const movedUids = new Set(movedItems.map((m) => m.uid));
                if (sameContainer) {
                  updateContainerContents(targetCid, (prev) => [
                    ...prev.filter((x) => !movedUids.has(x.uid)),
                    ...movedItems,
                  ]);
                } else {
                  removeUidsFromSource(movedUids);
                  updateContainerContents(targetCid, (prev) => [...prev, ...movedItems]);
                }
                setSelection({ boardId: `container:${targetCid}`, uids: [...movedUids] });
                sound.playSnap();
                return;
              }
            }
          }

          if (sameContainer) {
            sound.playError();
            showToast('容器内该位置整组放不下！滚轮旋转试试', 'warn');
            return;
          }
          let nextContents = [...(loc.item.contents ?? [])];
          const packedUids = new Set<string>();
          for (const t of transformed.items) {
            if (t.item.uid === targetCid || !canContainerAccept(loc.item.defId, t.item.defId)) {
              continue;
            }
            const shape = ITEM_DEFS[t.item.defId]?.shape ?? [[1]];
            const check = nextContents.map((x) => ({
              uid: x.uid,
              x: x.x,
              y: x.y,
              rotation: x.rotation,
              shape: ITEM_DEFS[x.defId]?.shape ?? [[1]],
            }));
            const slot = findFreePlacement(
              cDef.containerWidth,
              cDef.containerHeight,
              check,
              shape,
              t.rotation
            );
            if (slot) {
              nextContents.push({ ...t.item, x: slot.x, y: slot.y, rotation: slot.rotation });
              packedUids.add(t.item.uid);
            }
          }

          if (packedUids.size > 0) {
            removeUidsFromSource(packedUids);
            updateContainerContents(targetCid, () => nextContents);
            setSelection(null);
            sound.playSnap();
            showToast(`已将 ${packedUids.size}/${entries.length} 件物品批量收入【${cDef.name}】`, 'good');
          } else {
            sound.playError();
            showToast(`【${cDef.name}】空间不足或物品类型不符！`, 'warn');
          }
          return;
        }

        if (hit.type === 'tab' && phase !== 'SERVICE' && (hit.id === 'workbench' || hit.id === 'storage')) {
          const toWb = hit.id === 'workbench';
          const sameBoard = active.source === hit.id;
          if (sameBoard) return;
          const boardW = toWb ? workbenchWidth : STORAGE_WIDTH;
          const boardH = toWb ? workbenchHeight : STORAGE_HEIGHT;
          let nextTarget = [...(toWb ? workbenchItems : storageItems)];
          const packedUids = new Set<string>();
          for (const t of transformed.items) {
            const shape = ITEM_DEFS[t.item.defId]?.shape ?? [[1]];
            const check = nextTarget.map((x) => ({
              uid: x.uid,
              x: x.x,
              y: x.y,
              rotation: x.rotation,
              shape: ITEM_DEFS[x.defId]?.shape ?? [[1]],
            }));
            const slot = findFreePlacement(boardW, boardH, check, shape, t.rotation);
            if (slot) {
              nextTarget.push({ ...t.item, x: slot.x, y: slot.y, rotation: slot.rotation });
              packedUids.add(t.item.uid);
            }
          }
          if (packedUids.size > 0) {
            removeUidsFromSource(packedUids);
            if (toWb) setWorkbenchItems(nextTarget);
            else setStorageItems(nextTarget);
            setSelection(null);
            sound.playSnap();
            showToast(`已将 ${packedUids.size} 件物品转入【${toWb ? '桌面' : '仓库'}】`, 'good');
          } else {
            sound.playError();
            showToast(`【${toWb ? '桌面' : '仓库'}】空间不足！`, 'warn');
          }
          return;
        }

        if (hit.type === 'board' && (hit.boardId === 'storage' || hit.boardId === 'workbench')) {
          if (phase === 'SERVICE' && hit.boardId === 'storage') return;
          const toWb = hit.boardId === 'workbench';
          const targetList = toWb ? workbenchItems : storageItems;
          const boardW = toWb ? workbenchWidth : STORAGE_WIDTH;
          const boardH = toWb ? workbenchHeight : STORAGE_HEIGHT;
          const sameBoard = active.source === hit.boardId;
          const groupUidSet = new Set(entries.map((g) => g.item.uid));

          const existingCheck = targetList.map((x) => ({
            uid: x.uid,
            x: x.x,
            y: x.y,
            rotation: x.rotation,
            shape: ITEM_DEFS[x.defId]?.shape ?? [[1]],
          }));

          const offsets = [
            [0, 0],
            [1, 0], [-1, 0], [0, 1], [0, -1],
            [1, 1], [-1, 1], [1, -1], [-1, -1],
          ];
          let snapped: { x: number; y: number } | null = null;
          for (const [dx, dy] of offsets) {
            if (
              canPlaceGroup(
                boardW,
                boardH,
                existingCheck,
                transformed.items,
                hit.x + dx,
                hit.y + dy,
                (id) => ITEM_DEFS[id]?.shape ?? [[1]],
                sameBoard ? groupUidSet : undefined
              )
            ) {
              snapped = { x: hit.x + dx, y: hit.y + dy };
              break;
            }
          }

          if (snapped) {
            const movedItems: GridItemInstance[] = transformed.items.map((t) => ({
              ...t.item,
              x: snapped!.x + t.relX,
              y: snapped!.y + t.relY,
              rotation: t.rotation,
            }));
            if (sameBoard) {
              const setter = toWb ? setWorkbenchItems : setStorageItems;
              setter((prev) => [...prev.filter((x) => !groupUidSet.has(x.uid)), ...movedItems]);
            } else {
              removeUidsFromSource(groupUidSet);
              const setter = toWb ? setWorkbenchItems : setStorageItems;
              setter((prev) => [...prev, ...movedItems]);
            }
            setSelection({ boardId: hit.boardId, uids: [...groupUidSet] });
            sound.playSnap();
            return;
          }

          // Cross-board fallback unless Shift is held for strict formation!
          if (!sameBoard && !e.shiftKey) {
            let nextTarget = [...targetList];
            const packedUids = new Set<string>();
            for (const t of transformed.items) {
              const shape = ITEM_DEFS[t.item.defId]?.shape ?? [[1]];
              const check = nextTarget.map((x) => ({
                uid: x.uid,
                x: x.x,
                y: x.y,
                rotation: x.rotation,
                shape: ITEM_DEFS[x.defId]?.shape ?? [[1]],
              }));
              const slot = findFreePlacement(boardW, boardH, check, shape, t.rotation);
              if (slot) {
                nextTarget.push({ ...t.item, x: slot.x, y: slot.y, rotation: slot.rotation });
                packedUids.add(t.item.uid);
              }
            }
            if (packedUids.size > 0) {
              removeUidsFromSource(packedUids);
              if (toWb) setWorkbenchItems(nextTarget);
              else setStorageItems(nextTarget);
              setSelection({ boardId: hit.boardId, uids: [...packedUids] });
              sound.playSnap();
              showToast(`已批量移入 ${packedUids.size} 件物品`, 'good');
              return;
            }
          }

          sound.playError();
          showToast('整组在该位置放不下！滚轮或 Q/E 旋转试试', 'warn');
        }
        return;
      }

      // 3. Single item drags
      const item = active.item;
      if (!item) return;
      const def = ITEM_DEFS[item.defId];
      if (!def) return;

      const isVendorBuy = active.source === 'vendor';
      const vendorCost = active.vendorBuyPrice ?? 0;
      if (isVendorBuy && cash < vendorCost) {
        sound.playError();
        showToast('资金不足！', 'warn');
        return;
      }

      const removeFromSource = () => {
        if (isVendorBuy) {
          setCash((c) => c - vendorCost);
          markVisitorOfferSold(active.vendorOfferUid);
          return;
        }
        if (active.source === 'storage') {
          setStorageItems((prev) => prev.filter((x) => x.uid !== item.uid));
        } else if (active.source === 'workbench') {
          setWorkbenchItems((prev) => prev.filter((x) => x.uid !== item.uid));
        } else if (active.source === 'container' && active.sourceContainerUid) {
          updateContainerContents(active.sourceContainerUid, (prev) =>
            prev.filter((x) => x.uid !== item.uid)
          );
        } else if (active.source === 'wash') {
          setWashSink({ item: null, progress: 0, done: false });
        } else if (active.source === 'chop') {
          setChopBoard({ item: null, progress: 0, done: false });
        }
      };

      // Direct drop onto [桌面] / [仓库] Tab button -> auto-pack into that page!
      if (hit.type === 'tab' && phase !== 'SERVICE' && (hit.id === 'workbench' || hit.id === 'storage')) {
        const toWb = hit.id === 'workbench';
        if (toWb && item.defId === 'hydro_pod') {
          sound.playError();
          showToast('生态培育舱只能放在后厨仓库中！', 'warn');
          return;
        }
        if (active.source === hit.id) return;
        const boardW = toWb ? workbenchWidth : STORAGE_WIDTH;
        const boardH = toWb ? workbenchHeight : STORAGE_HEIGHT;
        const targetList = toWb ? workbenchItems : storageItems;
        const added = addItemIntoList(targetList, boardW, boardH, item);
        if (!added) {
          sound.playError();
          showToast(`【${toWb ? '桌面' : '仓库'}】空间不足！`, 'warn');
          return;
        }
        removeFromSource();
        if (toWb) setWorkbenchItems(added);
        else setStorageItems(added);
        sound.playSnap();
        showToast(
          isVendorBuy
            ? `购入【${def.name}】放入${toWb ? '桌面' : '仓库'} (-${vendorCost} 贝)`
            : `已移至【${toWb ? '桌面' : '仓库'}】`,
          'good'
        );
        return;
      }

      const consumeCapacityFromSource = (cost: number) => {
        const nextCap = (item.capacity ?? def.maxCapacity ?? 0) - cost;
        const apply = (list: GridItemInstance[]) =>
          nextCap <= 0
            ? list.filter((x) => x.uid !== item.uid)
            : list.map((x) => (x.uid === item.uid ? { ...x, capacity: nextCap } : x));

        if (active.source === 'workbench') setWorkbenchItems(apply);
        else if (active.source === 'storage') setStorageItems(apply);
        else if (active.source === 'container' && active.sourceContainerUid) {
          updateContainerContents(active.sourceContainerUid, apply);
        }
      };

      if (hit.type === 'customer' && phase === 'SERVICE') {
        serveDishToCustomer(item, hit.id, removeFromSource);
        return;
      }

      if (hit.type === 'station' && phase === 'SERVICE') {
        if (hit.id === 'disposal') {
          if (def.category === 'wok') {
            handleClearBurntWok(item.uid);
            return;
          }
          if (def.category === 'container') {
            sound.playError();
            showToast('容器不能直接扔进垃圾桶！', 'warn');
            return;
          }
          removeFromSource();
          sound.playSnap();
          showToast(`已丢弃【${def.name}】`, 'info');
          return;
        }
        if (hit.id === 'wash') {
          // Dragging an 【一把青菜】 bundle onto the Wash Sink pops 1 stalk out to wash!
          if (item.defId === 'greens_bundle') {
            if (washSink.item) {
              sound.playError();
              showToast('水槽正忙，先取出里面的食材！', 'warn');
              return;
            }
            const bundleContents = item.contents ?? [];
            if (bundleContents.length === 0) {
              sound.playError();
              showToast('这把青菜已经抽空啦！', 'warn');
              return;
            }
            const popped = bundleContents[bundleContents.length - 1];
            const remaining = bundleContents.slice(0, -1);
            if (active.source === 'workbench') {
              setWorkbenchItems((prev) =>
                prev.map((x) => (x.uid === item.uid ? { ...x, contents: remaining } : x))
              );
            } else if (active.source === 'storage') {
              setStorageItems((prev) =>
                prev.map((x) => (x.uid === item.uid ? { ...x, contents: remaining } : x))
              );
            }
            setWashSink({ item: popped, progress: 0, done: false });
            sound.playWashSplash();
            return;
          }
          if (def.prepReq !== 'wash') {
            sound.playError();
            showToast(`【${def.name}】无需放入水槽！`, 'warn');
            return;
          }
          if (item.washed) {
            showToast('已经洗净，直接拖入热锅！', 'info');
            return;
          }
          if (washSink.item) {
            sound.playError();
            showToast('水槽正忙，先取出里面的食材！', 'warn');
            return;
          }
          removeFromSource();
          setWashSink({ item, progress: 0, done: false });
          sound.playWashSplash();
          return;
        }
        if (hit.id === 'chop') {
          if (def.prepReq !== 'chop') {
            sound.playError();
            showToast(`【${def.name}】不需要切配！`, 'warn');
            return;
          }
          if (item.chopped) {
            showToast('已经切好，直接拖入热锅！', 'info');
            return;
          }
          if (chopBoard.item) {
            sound.playError();
            showToast('砧板正忙，先取出上面的食材！', 'warn');
            return;
          }
          removeFromSource();
          setChopBoard({ item, progress: 0, done: false });
          sound.playChop();
          return;
        }
      }

      if (hit.type === 'wok') {
        if (phase !== 'SERVICE') {
          showToast('备料阶段请把油和菜放在空位，点【▶ 拉闸开店】后再下锅！', 'info');
          return;
        }
        const wokItem = workbenchItems.find((w) => w.uid === hit.id);
        if (!wokItem?.wok) return;
        const wok = wokItem.wok;

        if (wok.phase === 'burnt') {
          sound.playError();
          showToast('这口锅糊了！点击锅上的【洗锅】', 'warn');
          return;
        }

        if (item.defId === 'oil') {
          if (wok.phase !== 'empty') {
            sound.playError();
            showToast('锅里已经有油或在炒菜啦！', 'warn');
            return;
          }
          const cost = def.useCost ?? 100;
          if ((item.capacity ?? 0) < cost) {
            sound.playError();
            showToast('这瓶菜籽油已倒空！', 'warn');
            return;
          }
          consumeCapacityFromSource(cost);
          setWorkbenchItems((prev) =>
            prev.map((w) =>
              w.uid === wokItem.uid
                ? { ...w, wok: { ...createIdleWokData(), phase: 'oiling', oilTemp: 8 } }
                : w
            )
          );
          sound.playSizzle();
          showToast(`倒入 ${cost}ml 菜籽油开始预热！（剩余 ${Math.max(0, (item.capacity ?? 0) - cost)}ml）`, 'info');
          return;
        }

        if (item.defId === 'plate') {
          if (wok.phase !== 'cooking' || !wok.matchedRecipeId || wok.cookProgress < 55) {
            sound.playError();
            showToast('菜还没炒熟，稍等进入装盘区！', 'warn');
            return;
          }
          const afterWb =
            active.source === 'workbench'
              ? workbenchItems.filter((x) => x.uid !== item.uid)
              : workbenchItems;
          const ok = plateDishOntoWorkbench(wokItem.uid, afterWb);
          if (ok && active.source !== 'workbench') removeFromSource();
          return;
        }

        if (item.defId === 'plate_stack') {
          handlePlateFromWok(wokItem.uid, undefined, item.uid);
          return;
        }

        if (def.category === 'ingredient' || item.defId === 'spice') {
          if (wok.phase === 'empty') {
            sound.playError();
            showToast('请先把【菜籽油】拖向平底锅预热！', 'warn');
            return;
          }
          if (wok.phase === 'oiling' && wok.oilTemp < 30) {
            sound.playError();
            showToast(`油温偏低（${Math.round(wok.oilTemp)}°），等进绿区再下菜！`, 'warn');
            return;
          }
          if (def.prepReq === 'wash' && !item.washed) {
            sound.playError();
            showToast(`【${def.name}】需先拖到左侧【水槽】洗净！`, 'warn');
            return;
          }
          if (def.prepReq === 'chop' && !item.chopped) {
            sound.playError();
            showToast(`【${def.name}】需先拖到右侧【砧板】切配！`, 'warn');
            return;
          }

          const curIds = wok.ingredients.map((i) => i.defId);
          if (!canAcceptIngredientInWok(curIds, item.defId, day, currentShiftId)) {
            sound.playError();
            showToast('与锅内已有食材无法搭配成菜谱！', 'warn');
            return;
          }

          const nextIngs = [...wok.ingredients, { defId: item.defId, quality: item.quality }];
          const matched = matchWokRecipe(
            nextIngs.map((i) => i.defId),
            day,
            currentShiftId
          );
          const perfectOil =
            wok.phase === 'oiling' ? wok.oilTemp >= 45 && wok.oilTemp <= 82 : wok.perfectOilEntry;

          if (item.defId === 'spice') consumeCapacityFromSource(def.useCost ?? 100);
          else removeFromSource();

          sound.playSizzle();
          setWorkbenchItems((prev) =>
            prev.map((w) =>
              w.uid === wokItem.uid && w.wok
                ? {
                    ...w,
                    wok: {
                      ...w.wok,
                      phase: 'cooking',
                      perfectOilEntry: perfectOil,
                      ingredients: nextIngs,
                      matchedRecipeId: matched ? matched.id : null,
                      cookProgress: w.wok.phase === 'oiling' ? 8 : Math.min(w.wok.cookProgress, 42),
                    },
                  }
                : w
            )
          );

          if (wok.phase === 'oiling' && perfectOil) {
            showToast('🔥 最佳油温下锅！品质加成已激活', 'good');
          }
          return;
        }
      }

      if (hit.type === 'container_item') {
        const loc = findContainerLocation(hit.id);
        if (!loc) return;
        const cDef = ITEM_DEFS[loc.item.defId];
        if (!cDef?.containerWidth || !cDef.containerHeight) return;

        if (!canContainerAccept(loc.item.defId, item.defId)) {
          sound.playError();
          showToast(
            loc.item.defId === 'basket' ? '菜篮里只能放生鲜食材！' : '餐盘堆里只能放 2×1 餐盘！',
            'warn'
          );
          return;
        }
        const curContents = loc.item.contents ?? [];
        const check = curContents.map((x) => ({
          uid: x.uid,
          x: x.x,
          y: x.y,
          rotation: x.rotation,
          shape: ITEM_DEFS[x.defId]?.shape ?? [[1]],
        }));
        const slot = findFreePlacement(
          cDef.containerWidth,
          cDef.containerHeight,
          check,
          def.shape,
          active.rotation
        );
        if (!slot) {
          sound.playError();
          showToast(`【${cDef.name}】已经装满啦！可双击打开整理腾挪`, 'warn');
          return;
        }
        removeFromSource();
        updateContainerContents(loc.item.uid, (prev) => [
          ...prev,
          { ...item, x: slot.x, y: slot.y, rotation: slot.rotation },
        ]);
        sound.playSnap();
        showToast(`已将【${def.name}】收入【${cDef.name}】`, 'info');
        return;
      }

      if (hit.type === 'board' && hit.boardId.startsWith('container:')) {
        const targetCid = hit.boardId.slice('container:'.length);
        if (item.uid === targetCid) {
          sound.playError();
          showToast('不能把容器放进自己里面！', 'warn');
          return;
        }
        const loc = findContainerLocation(targetCid);
        if (!loc) return;
        const cDef = ITEM_DEFS[loc.item.defId];
        if (!cDef?.containerWidth || !cDef.containerHeight) return;

        if (!canContainerAccept(loc.item.defId, item.defId)) {
          sound.playError();
          showToast(
            loc.item.defId === 'basket' ? '菜篮里只能放生鲜食材！' : '餐盘堆里只能放 2×1 餐盘！',
            'warn'
          );
          return;
        }

        const sameContainer =
          active.source === 'container' && active.sourceContainerUid === targetCid;
        const curContents = loc.item.contents ?? [];
        const check = curContents.map((x) => ({
          uid: x.uid,
          x: x.x,
          y: x.y,
          rotation: x.rotation,
          shape: ITEM_DEFS[x.defId]?.shape ?? [[1]],
        }));

        const offsets = [
          [0, 0],
          [1, 0], [-1, 0], [0, 1], [0, -1],
          [1, 1], [-1, 1], [1, -1], [-1, -1],
        ];
        let snapped: { x: number; y: number } | null = null;
        for (const [dx, dy] of offsets) {
          if (
            canPlaceShape(
              cDef.containerWidth,
              cDef.containerHeight,
              check,
              def.shape,
              hit.x + dx,
              hit.y + dy,
              active.rotation,
              sameContainer ? item.uid : undefined
            )
          ) {
            snapped = { x: hit.x + dx, y: hit.y + dy };
            break;
          }
        }

        if (!snapped) {
          sound.playError();
          showToast('容器内该位置放不下！滚轮或 Q/E 旋转', 'warn');
          return;
        }

        sound.playSnap();
        const moved: GridItemInstance = { ...item, x: snapped.x, y: snapped.y, rotation: active.rotation };
        if (sameContainer) {
          updateContainerContents(targetCid, (prev) =>
            prev.map((x) => (x.uid === item.uid ? moved : x))
          );
        } else {
          removeFromSource();
          updateContainerContents(targetCid, (prev) => [...prev, moved]);
        }
        return;
      }

      if (hit.type === 'board' && (hit.boardId === 'storage' || hit.boardId === 'workbench')) {
        if (phase === 'SERVICE' && hit.boardId === 'storage') return;
        const toWb = hit.boardId === 'workbench';
        if (toWb && item.defId === 'hydro_pod') {
          sound.playError();
          showToast('生态培育舱只能放在后厨仓库中！', 'warn');
          return;
        }
        const targetList = toWb ? workbenchItems : storageItems;
        const boardW = toWb ? workbenchWidth : STORAGE_WIDTH;
        const boardH = toWb ? workbenchHeight : STORAGE_HEIGHT;

        const existingCheck = targetList.map((x) => ({
          uid: x.uid,
          x: x.x,
          y: x.y,
          rotation: x.rotation,
          shape: ITEM_DEFS[x.defId]?.shape ?? [[1]],
        }));

        const offsets = [
          [0, 0],
          [1, 0], [-1, 0], [0, 1], [0, -1],
          [1, 1], [-1, 1], [1, -1], [-1, -1],
        ];
        let snappedPos: { x: number; y: number } | null = null;
        for (const [dx, dy] of offsets) {
          if (
            canPlaceShape(
              boardW,
              boardH,
              existingCheck,
              def.shape,
              hit.x + dx,
              hit.y + dy,
              active.rotation,
              active.source === hit.boardId ? item.uid : undefined
            )
          ) {
            snappedPos = { x: hit.x + dx, y: hit.y + dy };
            break;
          }
        }

        if (!snappedPos) {
          sound.playError();
          showToast('这里放不下或重叠了！滚轮或 Q/E 旋转', 'warn');
          return;
        }

        sound.playSnap();
        const moved: GridItemInstance = {
          ...item,
          x: snappedPos.x,
          y: snappedPos.y,
          rotation: active.rotation,
        };

        if (active.source === hit.boardId) {
          if (toWb) setWorkbenchItems((prev) => prev.map((x) => (x.uid === item.uid ? moved : x)));
          else setStorageItems((prev) => prev.map((x) => (x.uid === item.uid ? moved : x)));
        } else {
          removeFromSource();
          if (toWb) setWorkbenchItems((prev) => [...prev, moved]);
          else setStorageItems((prev) => [...prev, moved]);
        }
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointerdown', handleAuxDown);
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKey);
    window.addEventListener('contextmenu', handleCtx);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointerdown', handleAuxDown);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('contextmenu', handleCtx);
      clearTabTimer();
    };
  }, [
    activeDrawerTab,
    cash,
    chopBoard.item,
    consumeOnePlateFromWb,
    currentShiftId,
    day,
    findContainerLocation,
    hydroItems,
    isDragging,
    markVisitorOfferSold,
    phase,
    resolveDropAtPoint,
    serveDishToCustomer,
    showToast,
    storageItems,
    updateContainerContents,
    upgrades.farmExpanded,
    washSink.item,
    workbenchHeight,
    workbenchItems,
    workbenchWidth,
  ]);

  // --- CONTEXT MENU & HOVER INSPECT ---

  const handleItemContextMenu = (e: React.MouseEvent, boardId: string, item: GridItemInstance) => {
    setEquippedTool(null);
    setContextMenu({ x: e.clientX, y: e.clientY, kind: 'item', boardId, item });
  };

  const handleGridContextMenu = (e: React.MouseEvent, boardId: string) => {
    if (equippedTool) {
      setEquippedTool(null);
      sound.playSnap();
      return;
    }
    setContextMenu({ x: e.clientX, y: e.clientY, kind: 'grid', boardId });
  };

  const buildContextMenuActions = (menu: ContextMenuState): ContextMenuAction[] => {
    if (menu.kind === 'grid') {
      const acts: ContextMenuAction[] = [
        { label: '智能紧密排列', onClick: () => handleSortBoard(menu.boardId, 'compact') },
        { label: '按品类归类排列', onClick: () => handleSortBoard(menu.boardId, 'category') },
      ];
      if (selection && selection.boardId === menu.boardId) {
        acts.push({
          label: `取消框选 (${selection.uids.length})`,
          shortcut: 'Esc',
          onClick: () => setSelection(null),
        });
      }
      return acts;
    }

    const item = menu.item;
    if (!item) return [];
    const def = ITEM_DEFS[item.defId];
    if (!def) return [];
    const acts: ContextMenuAction[] = [];

    const removeItemFromMenuBoard = () => {
      if (menu.boardId === 'storage') setStorageItems((p) => p.filter((x) => x.uid !== item.uid));
      else if (menu.boardId === 'workbench') setWorkbenchItems((p) => p.filter((x) => x.uid !== item.uid));
      else if (menu.boardId.startsWith('container:')) {
        const cid = menu.boardId.slice('container:'.length);
        updateContainerContents(cid, (p) => p.filter((x) => x.uid !== item.uid));
      }
    };

    if (def.category === 'container') {
      const isOpen = openContainerUids.has(item.uid);
      acts.push({
        label: isOpen ? `关闭【${def.name}】` : `打开【${def.name}】`,
        shortcut: '双击',
        onClick: () => handleOpenContainer(item, menu.x, menu.y),
      });
      if (def.id === 'hydro_pod') {
        const hasReady = hydroItems.some(
          (h) => HYDRO_MODULES[h.moduleId]?.category === 'crop' && h.readyToHarvest
        );
        if (hasReady) {
          acts.push({
            label: '✦ 一键收获成熟作物',
            onClick: handleHarvestAll,
          });
        }
      } else {
        acts.push({
          label: '智能整理内部',
          onClick: () => handleSortBoard(`container:${item.uid}`, 'category'),
        });
      }
    }

    if (phase === 'SERVICE' && (item.defId === 'oil' || item.defId === 'spice')) {
      const isEq = equippedTool?.itemUid === item.uid;
      acts.push({
        label: isEq ? '放下工具' : '手持连续使用（点锅即倒）',
        onClick: () => {
          if (isEq) setEquippedTool(null);
          else {
            setEquippedTool({ boardId: menu.boardId, itemUid: item.uid, defId: item.defId });
            setEquipCursor({ x: menu.x, y: menu.y });
            sound.playPickup();
            showToast(`已拿起【${def.name}】：左键点平底锅即可连续使用，右键放下`, 'good');
          }
        },
      });
    }

    if (def.category === 'wok' && item.wok && phase === 'SERVICE') {
      if (item.wok.phase === 'cooking' && item.wok.matchedRecipeId && item.wok.cookProgress >= 55) {
        acts.push({ label: '立即装盘出锅', onClick: () => handlePlateFromWok(item.uid) });
      }
      if (item.wok.phase === 'burnt') {
        acts.push({ label: '清理洗锅', onClick: () => handleClearBurntWok(item.uid) });
      }
    }

    if (phase === 'SERVICE' && def.category === 'ingredient') {
      if (def.prepReq === 'wash' && !item.washed) {
        acts.push({
          label: '送入左侧水槽洗菜',
          onClick: () => {
            if (washSink.item) {
              sound.playError();
              showToast('水槽正忙，先取出里面的食材！', 'warn');
              return;
            }
            removeItemFromMenuBoard();
            setWashSink({ item, progress: 0, done: false });
            sound.playWashSplash();
          },
        });
      }
      if (def.prepReq === 'chop' && !item.chopped) {
        acts.push({
          label: '送入右侧砧板切配',
          onClick: () => {
            if (chopBoard.item) {
              sound.playError();
              showToast('砧板正忙，先取出上面的食材！', 'warn');
              return;
            }
            removeItemFromMenuBoard();
            setChopBoard({ item, progress: 0, done: false });
            sound.playChop();
          },
        });
      }
    }

    if ((def.category === 'ingredient' || def.id === 'plate') && !menu.boardId.startsWith('container:')) {
      const searchList = menu.boardId === 'storage' ? storageItems : workbenchItems;
      const targetContainer =
        def.id === 'plate'
          ? searchList.find((c) => c.defId === 'plate_stack')
          : def.id === 'greens'
          ? searchList.find((c) => c.defId === 'greens_bundle' && (c.contents?.length ?? 0) < 6) ??
            searchList.find((c) => c.defId === 'basket')
          : searchList.find((c) => c.defId === 'basket');
      if (targetContainer) {
        const cDef = ITEM_DEFS[targetContainer.defId];
        acts.push({
          label: `快速收入【${cDef.name}】`,
          onClick: () => {
            const added = addItemIntoList(
              targetContainer.contents ?? [],
              cDef.containerWidth ?? 5,
              cDef.containerHeight ?? 5,
              item
            );
            if (!added) {
              sound.playError();
              showToast(`【${cDef.name}】空间已满！`, 'warn');
              return;
            }
            removeItemFromMenuBoard();
            updateContainerContents(targetContainer.uid, () => added);
            sound.playSnap();
          },
        });
      }

      // Allow tying 2+ loose greens on the same board into a stacked 2x2 【一把青菜】!
      if (def.id === 'greens') {
        const looseGreens = searchList.filter((x) => x.defId === 'greens' && !x.washed);
        if (looseGreens.length >= 2) {
          acts.push({
            label: `捆成【一把青菜】(${Math.min(6, looseGreens.length)}根)`,
            onClick: () => {
              const toTie = looseGreens.slice(0, 6);
              const tieIds = new Set(toTie.map((g) => g.uid));
              const remaining = searchList.filter((x) => !tieIds.has(x.uid));
              const bundle = createGreensBundle(toTie.map((g) => g.quality));
              const boardW = menu.boardId === 'storage' ? STORAGE_WIDTH : workbenchWidth;
              const boardH = menu.boardId === 'storage' ? STORAGE_HEIGHT : workbenchHeight;
              const added = addItemIntoList(remaining, boardW, boardH, bundle);
              if (!added) {
                sound.playError();
                showToast('需要 2×2 空位来放置【一把青菜】！', 'warn');
                return;
              }
              if (menu.boardId === 'storage') setStorageItems(added);
              else setWorkbenchItems(added);
              sound.playSnap();
              showToast(`已将 ${toTie.length} 根青菜捆成【一把青菜】！`, 'good');
            },
          });
        }
      }
    }

    if (
      phase !== 'SERVICE' &&
      item.defId !== 'hydro_pod' &&
      (menu.boardId === 'storage' || menu.boardId === 'workbench')
    ) {
      acts.push({
        label: menu.boardId === 'storage' ? '移至桌面' : '移回仓库',
        shortcut: 'Ctrl+点',
        onClick: () => handleQuickTransfer(menu.boardId as 'storage' | 'workbench', item),
      });
    }

    if (menu.boardId.startsWith('container:')) {
      const cid = menu.boardId.slice('container:'.length);
      acts.push({
        label: '取出到工作台',
        shortcut: 'Ctrl+点',
        onClick: () => handleCtrlQuickMove('container', item, cid),
      });
    }

    acts.push({
      label: '检视物品详情',
      onClick: () => {
        setInspectedItem(item);
        sound.playPickup();
      },
    });

    if (phase === 'SERVICE' && def.category !== 'wok' && def.category !== 'container') {
      acts.push({
        label: '丢弃物品',
        danger: true,
        onClick: () => {
          removeItemFromMenuBoard();
          sound.playSnap();
          showToast(`已丢弃【${def.name}】`, 'info');
        },
      });
    }

    return acts;
  };

  // --- AFTER-HOURS ACTIONS ---

  const handleRemoveHydroItem = (uid: string) => {
    const target = hydroItems.find((h) => h.uid === uid);
    if (!target) return;
    const mod = HYDRO_MODULES[target.moduleId];
    const refund = Math.round((mod?.cost ?? 16) * 0.7);
    setHydroItems((prev) => prev.filter((h) => h.uid !== uid));
    setCash((c) => c + refund);
    sound.playSnap();
    showToast(`拆除【${mod?.name}】返还 ${refund} 贝`, 'info');
  };

  const handleHarvestAll = () => {
    const farmW = 6;
    const farmH = upgrades.farmExpanded ? 5 : 4;
    const { cells } = computeHydroGridMetrics(farmW, farmH, hydroItems);

    let nextStorage = [...storageItems];
    let totalHarvested = 0;
    let highGrade = 0;

    const updatedHydro = hydroItems.map((h) => {
      const mod = HYDRO_MODULES[h.moduleId];
      if (!mod || mod.category !== 'crop' || !h.readyToHarvest || !mod.producesDefId) return h;

      const evalRes = evaluateCropItemMetrics(h, cells);
      let placedAny = false;
      for (let k = 0; k < evalRes.yieldCount; k++) {
        // Harvested greens automatically stack neatly into an existing 【一把青菜】 bundle if room!
        if (mod.producesDefId === 'greens') {
          const bIdx = nextStorage.findIndex(
            (x) => x.defId === 'greens_bundle' && (x.contents?.length ?? 0) < 6
          );
          if (bIdx >= 0) {
            const bundle = nextStorage[bIdx];
            const addedInBundle = addItemIntoList(bundle.contents ?? [], 2, 6, {
              defId: 'greens',
              quality: evalRes.quality,
              count: 1,
            });
            if (addedInBundle) {
              nextStorage = nextStorage.map((x, idx) =>
                idx === bIdx ? { ...x, contents: addedInBundle } : x
              );
              totalHarvested += 1;
              placedAny = true;
              if (evalRes.quality === 'A' || evalRes.quality === 'S') highGrade += 1;
              continue;
            }
          }
        }
        const merged = addItemIntoList(nextStorage, STORAGE_WIDTH, STORAGE_HEIGHT, {
          defId: mod.producesDefId,
          quality: evalRes.quality,
          count: 1,
        });
        if (merged) {
          nextStorage = merged;
          totalHarvested += 1;
          placedAny = true;
          if (evalRes.quality === 'A' || evalRes.quality === 'S') highGrade += 1;
        }
      }
      return placedAny ? { ...h, readyToHarvest: false } : h;
    });

    if (totalHarvested > 0) {
      sound.playHarvestPop();
      setStorageItems(nextStorage);
      setHydroItems(updatedHydro);
      setActiveDrawerTab('storage');
      showToast(
        `收获 ${totalHarvested} 份独立鲜材入仓库！${highGrade > 0 ? `含 ${highGrade} 份精选/珍品！` : ''}`,
        'good'
      );
    } else {
      sound.playError();
      showToast('仓库空间已满！请先整理仓库或放进菜篮', 'warn');
    }
  };

  const handleBuyUpgrade = (key: keyof UpgradeState, cost: number) => {
    if (cash < cost) return;
    setCash((c) => c - cost);
    setUpgrades((prev) => ({ ...prev, [key]: true }));
    if (key === 'wok2Unlocked') {
      setWorkbenchItems((prev) => {
        const added = addItemIntoList(prev, workbenchWidth, workbenchHeight, {
          defId: 'wok',
          quality: 'A',
          count: 1,
          wok: createIdleWokData(),
        });
        if (!added) {
          setStorageItems((st) => {
            const stAdded = addItemIntoList(st, STORAGE_WIDTH, STORAGE_HEIGHT, {
              defId: 'wok',
              quality: 'A',
              count: 1,
              wok: createIdleWokData(),
            });
            return stAdded ?? st;
          });
          return prev;
        }
        return added;
      });
    }
    sound.playServeCash(true);
    showToast('设备改造部署完成！', 'good');
  };

  // One-by-one Visitor Reception handlers (1:1 Deep Space Pawnshop!)
  const handleBuyVisitorOffer = (offer: VisitorOffer) => {
    if (offer.sold) return;
    if (cash < offer.price) {
      sound.playError();
      showToast('资金不足！', 'warn');
      return;
    }

    if (offer.kind === 'upgrade' && offer.upgradeKey) {
      handleBuyUpgrade(offer.upgradeKey, offer.price);
      markVisitorOfferSold(offer.uid);
      return;
    }

    if (offer.kind === 'hydro' && offer.hydroModuleId) {
      const mod = HYDRO_MODULES[offer.hydroModuleId];
      if (!mod) return;
      const farmW = 6;
      const farmH = upgrades.farmExpanded ? 5 : 4;
      const existing = hydroItems.map((h) => ({
        uid: h.uid,
        x: h.x,
        y: h.y,
        rotation: h.rotation,
        shape: HYDRO_MODULES[h.moduleId]?.shape ?? [[1]],
      }));
      const slot = findFreePlacement(farmW, farmH, existing, mod.shape, 0);
      if (!slot) {
        sound.playError();
        showToast('生态培育舱已满！双击仓库中的培育舱整理或拆除旧模块', 'warn');
        setActiveDrawerTab('storage');
        return;
      }
      setCash((c) => c - offer.price);
      setHydroItems((prev) => [
        ...prev,
        {
          uid: nextUid('hy'),
          moduleId: mod.id,
          x: slot.x,
          y: slot.y,
          rotation: slot.rotation,
          readyToHarvest: false,
        },
      ]);
      markVisitorOfferSold(offer.uid);
      setActiveDrawerTab('storage');
      const podItem = storageItems.find((i) => i.defId === 'hydro_pod');
      if (podItem && !openContainerUids.has(podItem.uid)) {
        handleOpenContainer(podItem, window.innerWidth - 360, 140);
      }
      sound.playSnap();
      showToast(`购入【${mod.name}】装入生态培育舱 (-${offer.price} 贝)`, 'good');
      return;
    }

    if (offer.kind === 'item' && offer.defId) {
      const def = ITEM_DEFS[offer.defId];
      if (!def) return;
      const fresh = createPurchasedItem(offer.defId, offer.quality);
      const next = addItemIntoList(storageItems, STORAGE_WIDTH, STORAGE_HEIGHT, fresh);
      if (!next) {
        sound.playError();
        showToast('仓库空间已满！请先整理仓库或放进菜篮', 'warn');
        return;
      }
      setCash((c) => c - offer.price);
      setStorageItems(next);
      markVisitorOfferSold(offer.uid);
      setActiveDrawerTab('storage');
      sound.playSnap();
      showToast(`购入【${def.name}】存入仓库 (-${offer.price} 贝)`, 'good');
    }
  };

  const handleHaggleVisitor = () => {
    const cur = visitors[visitorIndex];
    if (!cur || cur.haggleUsed) return;
    const succeeded = Math.random() < 0.76;
    setVisitors((prev) =>
      prev.map((v, idx) => {
        if (idx !== visitorIndex) return v;
        if (!succeeded) {
          return {
            ...v,
            haggleUsed: true,
            haggleResult: 'fail',
            greeting: '老板这价真是贴着成本线了，实在再让不动咯！',
          };
        }
        return {
          ...v,
          haggleUsed: true,
          haggleResult: 'success',
          greeting: '行吧行吧，看你是老主顾，桌上剩下的全都给你打八五折！',
          offers: v.offers.map((o) =>
            o.sold ? o : { ...o, price: Math.max(2, Math.round(o.price * 0.85)) }
          ),
        };
      })
    );
    if (succeeded) {
      sound.playReadyDing();
      showToast('砍价成功！当前访客全部商品 -15%', 'good');
    } else {
      sound.playError();
      showToast('对方拒绝降价！', 'warn');
    }
  };

  const handleNextVisitor = () => {
    sound.playPickup();
    const nextIdx = visitorIndex + 1;
    setVisitorIndex(nextIdx);
    if (nextIdx >= visitors.length) {
      showToast('今日访客已全部接待完毕！点击右下角睡袋熄灯排班', 'info');
    }
  };

  const handleConfirmSleep = (sleepOptionId: SleepOptionId, nextShiftId: MealShiftId) => {
    const nextDay = day + 1;
    const sleepOpt = SLEEP_OPTION_BY_ID[sleepOptionId];
    const nextShift = MEAL_SHIFTS[nextShiftId];

    // If staying up late to tend hydroponics, grant +1 A-grade bonus crop from an active crop pod!
    let bonusCropName: string | null = null;
    if (sleepOpt.hydroBonusCrop) {
      const cropPods = hydroItems.filter((h) => HYDRO_MODULES[h.moduleId]?.producesDefId);
      if (cropPods.length > 0) {
        const picked = cropPods[Math.floor(Math.random() * cropPods.length)];
        const prodId = HYDRO_MODULES[picked.moduleId]?.producesDefId;
        if (prodId) {
          setStorageItems((prev) => {
            const added = addItemIntoList(prev, STORAGE_WIDTH, STORAGE_HEIGHT, {
              defId: prodId,
              quality: 'A',
              count: 1,
            });
            return added ?? prev;
          });
          bonusCropName = ITEM_DEFS[prodId]?.name ?? null;
        }
      }
    }

    setShowSleepModal(false);
    setDay(nextDay);
    setCurrentShiftId(nextShiftId);
    setLastSleepId(sleepOptionId);
    setMarketTrends(generateDailyMarketTrends(nextDay));
    setDaySummary(null);
    setOpenContainers([]);
    setSelection(null);
    setEquippedTool(null);
    setActiveDrawerTab('workbench');
    setPhase('PREP');
    sound.playReadyDing();

    const extraMsg = bonusCropName ? ` · 熬夜照看水培多收 1 份 A 级【${bonusCropName}】！` : '';
    showToast(
      `第 ${nextDay} 天 · ${nextShift.icon} ${nextShift.name}（${nextShift.playstyleTag}）备料开始！${extraMsg}`,
      'good'
    );
  };

  const handleResetDemo = () => {
    setDay(1);
    setCurrentShiftId('breakfast');
    setLastSleepId('normal');
    setShowSleepModal(false);
    setPhase('PREP');
    setCash(50);
    setReputation(1);
    setPaused(false);
    setOpenContainers([]);
    setSelection(null);
    setEquippedTool(null);
    setContextMenu(null);
    setInspectedItem(null);
    setUpgrades({
      workbenchExpanded: false,
      wok2Unlocked: false,
      fastWash: false,
      fastChop: false,
      farmExpanded: false,
    });
    setStorageItems(createInitialStorage());
    setWorkbenchItems(createInitialWorkbench());
    setHydroItems(createInitialHydroItems());
    setMarketTrends(generateDailyMarketTrends(1));
    setVisitors([]);
    setVisitorIndex(0);
    setDaySummary(null);
    showToast('进度已重置至第 1 天早饭档', 'info');
  };

  const readyCropsCount = useMemo(
    () =>
      hydroItems.filter((h) => HYDRO_MODULES[h.moduleId]?.category === 'crop' && h.readyToHarvest)
        .length,
    [hydroItems]
  );

  return (
    <div className="px-app-shell">
      <header className="px-header">
        <div className="px-brand">
          <div className="px-brand-icon">灶</div>
          <div>
            <div className="px-brand-cn">聚缘小灶</div>
            <div className="px-brand-en">JUYUAN GALLEY</div>
          </div>
        </div>

        <div className="px-stats-strip">
          <div className="px-stat-pill">
            <span>{currentShift.icon}</span> 第 <strong className="mono">{day}</strong> 天 ·{' '}
            <strong style={{ color: currentShift.accentColor }}>{currentShift.name}</strong>
          </div>
          <div className="px-stat-pill">
            <span className="text-amber">◉</span> <strong className="mono">{cash}</strong> 贝
          </div>
          <div className="px-stat-pill">
            <span className="text-cyan">☆</span> 信誉 <strong className="mono">{reputation}</strong>
          </div>
          <button className="px-top-util-btn" onClick={() => setShowGuide(true)}>
            ? 操作指南
          </button>
          <button className="px-top-util-btn" onClick={toggleMute}>
            {muted ? '🔇' : '🔊'}
          </button>
          <button className="px-top-util-btn" onClick={handleResetDemo} title="重置进度">
            ↺
          </button>
        </div>
      </header>

      <main className="px-stage-wrap">
        <ShopDiorama
          mode={phase === 'SUMMARY' ? 'SERVICE' : phase}
          day={day}
          currentShiftId={currentShiftId}
          cash={cash}
          reputation={reputation}
          upgrades={upgrades}
          paused={paused}
          timeRemaining={timeRemaining}
          nextSpawnIn={nextSpawnIn}
          ordersServed={ordersServed}
          ordersMissed={ordersMissed}
          targetOrders={targetOrders}
          workbenchWidth={workbenchWidth}
          workbenchHeight={workbenchHeight}
          activeDrawerTab={activeDrawerTab}
          storageItems={storageItems}
          workbenchItems={workbenchItems}
          customers={customers}
          washSink={washSink}
          chopBoard={chopBoard}
          hydroItems={hydroItems}
          visitors={visitors}
          visitorIndex={visitorIndex}
          drag={drag}
          hoverCell={hoverCell}
          hoverTarget={hoverTarget}
          openContainerUids={openContainerUids}
          selection={selection}
          equippedItemUid={equippedTool?.itemUid ?? null}
          marquee={marquee}
          onSelectDrawerTab={handleSelectDrawerTab}
          onChangeDay1Shift={(sid) => {
            setCurrentShiftId(sid);
            sound.playPickup();
            showToast(
              `已切换今日为【${MEAL_SHIFTS[sid].icon} ${MEAL_SHIFTS[sid].name} · ${MEAL_SHIFTS[sid].playstyleTag}】`,
              'info'
            );
          }}
          onStartDrag={(e, src, item) => startItemDrag(e, src, item)}
          onStartVisitorOfferDrag={handleStartVisitorOfferDrag}
          onStartMarquee={handleStartMarquee}
          onItemContextMenu={handleItemContextMenu}
          onGridContextMenu={handleGridContextMenu}
          onHoverItem={setHoverInspect}
          onUseEquippedOnWok={handleUseEquippedOnWok}
          onQuickTransfer={handleQuickTransfer}
          onOpenContainer={handleOpenContainer}
          onAutoPack={handleAutoPack}
          onOpenShop={handleOpenShop}
          onTogglePause={() => setPaused((p) => !p)}
          onEndShiftEarly={finishShift}
          onPlateFromWok={(uid) => handlePlateFromWok(uid)}
          onClearBurntWok={handleClearBurntWok}
          onOpenDossier={() => setShowDossier(true)}
          onBuyVisitorOffer={handleBuyVisitorOffer}
          onHaggleVisitor={handleHaggleVisitor}
          onNextVisitor={handleNextVisitor}
          onOpenSleepModal={() => {
            sound.playPickup();
            setShowSleepModal(true);
          }}
        />
      </main>

      {/* DEEP SPACE PAWNSHOP CURSOR-FOLLOWING HOVER TOOLTIP */}
      <ItemHoverTooltip
        info={hoverInspect}
        hidden={Boolean(drag)}
        hydroReadyCount={readyCropsCount}
      />

      {/* OPEN FLOATING CONTAINER WINDOWS (Veg Basket / Plate Stack / Greens Bundle / Hydro Pod!) */}
      {phase !== 'SUMMARY' &&
        openContainers.map((win) => {
          const loc = findContainerLocation(win.containerUid);
          if (!loc) return null;
          if (phase === 'SERVICE' && loc.board === 'storage') return null;
          if (loc.item.defId === 'hydro_pod') {
            return (
              <FloatingHydroWindow
                key={win.containerUid}
                win={win}
                farmWidth={6}
                farmHeight={upgrades.farmExpanded ? 5 : 4}
                hydroItems={hydroItems}
                drag={drag}
                hoverCell={hoverCell}
                onMoveWindow={handleMoveContainerWindow}
                onClose={handleCloseContainerWindow}
                onStartHydroDrag={startHydroDrag}
                onRemoveHydroItem={handleRemoveHydroItem}
                onHarvestAll={handleHarvestAll}
                onHoverItem={setHoverInspect}
              />
            );
          }
          return (
            <FloatingContainerWindow
              key={win.containerUid}
              win={win}
              containerItem={loc.item}
              locationLabel={loc.board === 'workbench' ? '位置：桌面' : '位置：仓库'}
              drag={drag}
              hoverCell={hoverCell}
              hoverTarget={hoverTarget}
              isService={phase === 'SERVICE'}
              selectedUids={
                selection?.boardId === `container:${win.containerUid}`
                  ? new Set(selection.uids)
                  : undefined
              }
              equippedItemUid={equippedTool?.itemUid ?? null}
              marquee={marquee}
              onMoveWindow={handleMoveContainerWindow}
              onClose={handleCloseContainerWindow}
              onAutoSort={(cid) => handleSortBoard(`container:${cid}`, 'category')}
              onStartItemDrag={(e, cid, it) => startItemDrag(e, 'container', it, cid)}
              onStartMarquee={handleStartMarquee}
              onItemContextMenu={handleItemContextMenu}
              onGridContextMenu={handleGridContextMenu}
              onHoverItem={setHoverInspect}
            />
          );
        })}

      {/* RIGHT-CLICK CONTEXT MENU (Probably Stolen 1:1) */}
      {contextMenu && (
        <PixelContextMenu
          menu={contextMenu}
          actions={buildContextMenuActions(contextMenu)}
          onClose={() => setContextMenu(null)}
        />
      )}

      {/* CONTINUOUS EQUIP CURSOR FOLLOWER */}
      {equippedTool && !drag && (
        <div
          className="px-equip-follower"
          style={{ left: equipCursor.x + 16, top: equipCursor.y + 14 }}
        >
          <ItemSprite defId={equippedTool.defId} size={22} />
          <span>点锅使用 · 右键放下</span>
        </div>
      )}

      {/* ITEM INSPECT FLOATING CARD */}
      {inspectedItem && ITEM_DEFS[inspectedItem.defId] && (
        <div className="px-inspect-card">
          <div className="px-cwin-header">
            <div className="px-cwin-title">
              <strong>物品检视</strong>
              <small className="mono">{ITEM_DEFS[inspectedItem.defId].enName}</small>
            </div>
            <button className="px-cwin-close" onClick={() => setInspectedItem(null)}>
              ×
            </button>
          </div>
          <div className="px-inspect-body">
            <ItemSprite defId={inspectedItem.defId} size={46} wok={inspectedItem.wok} />
            <div>
              <strong>{ITEM_DEFS[inspectedItem.defId].name}</strong>
              <div className="px-inspect-tags">
                <span>品阶：{inspectedItem.quality} ({QUALITY_LABEL[inspectedItem.quality]})</span>
                {ITEM_DEFS[inspectedItem.defId].maxCapacity && (
                  <span>
                    剩余：{inspectedItem.capacity}/{ITEM_DEFS[inspectedItem.defId].maxCapacity}
                    {ITEM_DEFS[inspectedItem.defId].capacityUnit}
                  </span>
                )}
                {inspectedItem.washed && <span className="text-cyan">已洗净</span>}
                {inspectedItem.chopped && <span className="text-amber">已切配</span>}
              </div>
              <p>{ITEM_DEFS[inspectedItem.defId].description}</p>
            </div>
          </div>
        </div>
      )}

      {phase === 'SUMMARY' && daySummary && (
        <SummaryModal
          summary={daySummary}
          reputation={reputation}
          cash={cash}
          onProceedToAfterHours={() => {
            const tier = getReputationTier(reputation);
            const queue = generateDailyVisitors(
              day,
              currentShiftId,
              tier.level,
              upgrades,
              marketTrends,
              currentSleep.vendorDiscountMult
            );
            setVisitors(queue);
            setVisitorIndex(0);
            setActiveDrawerTab('storage');
            setPhase('AFTER_HOURS');
            sound.playHarvestPop();
          }}
        />
      )}

      {phase === 'AFTER_HOURS' && showSleepModal && (
        <SleepScheduleModal
          day={day}
          currentShiftId={currentShiftId}
          onConfirmSleep={handleConfirmSleep}
          onClose={() => setShowSleepModal(false)}
        />
      )}

      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}

      {showDossier && (
        <div className="modal-backdrop" onClick={() => setShowDossier(false)}>
          <div className="px-modal-card dossier-modal" onClick={(e) => e.stopPropagation()}>
            <div className="px-modal-head">
              <span className="px-modal-tag">RECIPE DOSSIER // 聚缘小灶菜谱图鉴</span>
              <h2>全部菜谱与当前可制作状态</h2>
            </div>
            <div className="dossier-recipe-list">
              {(() => {
                const availCounts = countItemsByDef(
                  phase === 'SERVICE' ? workbenchItems : [...workbenchItems, ...storageItems]
                );
                return RECIPES.map((r) => {
                  const unlocked = isRecipeUnlockedForShift(r, day, currentShiftId);
                  const isSig = currentShift.signatureRecipeIds.includes(r.id);
                  const hasReqs = r.requirements.every((req) => (availCounts[req.defId] ?? 0) > 0);
                  const canCookNow = unlocked && hasReqs;
                  return (
                    <div
                      key={r.id}
                      className={`dossier-recipe-row ${
                        canCookNow ? 'dossier-row-can' : 'dossier-row-disabled'
                      }`}
                    >
                      <ItemSprite defId={r.dishDefId} size={36} />
                      <div>
                        <strong>
                          {isSig && '★ '}
                          {r.name}{' '}
                          <span className={`mono ${canCookNow ? 'text-amber' : 'text-muted'}`}>
                            {Math.round(r.basePay * currentShift.basePayMult)} 贝
                          </span>
                          {!unlocked ? (
                            <small className="recipe-status-tag">第 {r.unlockDay} 天或对应时段解锁</small>
                          ) : hasReqs ? (
                            <small className="recipe-status-tag recipe-status-ok">可制作</small>
                          ) : (
                            <small className="recipe-status-tag">缺原料</small>
                          )}
                        </strong>
                        <p>{r.description}</p>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
            <button className="px-btn-open px-btn-full" onClick={() => setShowDossier(false)}>
              合上档案袋
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className={`px-toast px-toast-${toast.kind}`}>
          <span>{toast.text}</span>
        </div>
      )}

      <FloatingDragPreview drag={drag} cellSize={29} />
    </div>
  );
}
