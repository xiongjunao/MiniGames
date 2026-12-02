import {
  GridItemInstance,
  HydroModuleDef,
  HydroPlacedItem,
  ItemDef,
  MarketTrend,
  MealShiftDef,
  MealShiftId,
  QualityTier,
  RecipeDef,
  SleepOptionDef,
  SleepOptionId,
  UpgradeState,
  VisitorEncounter,
  VisitorOffer,
  WokRuntimeData,
} from '../types';
import { nextUid } from '../utils/grid';

export const WORKBENCH_BASE_WIDTH = 12;
export const WORKBENCH_BASE_HEIGHT = 7;
export const WORKBENCH_EXPANDED_WIDTH = 14;
export const WORKBENCH_EXPANDED_HEIGHT = 8;

export const STORAGE_WIDTH = 24;
export const STORAGE_HEIGHT = 14;

export const RENT_CYCLE_DAYS = 3;
export const RENT_AMOUNT = 120;

export const MEAL_SHIFT_ORDER: MealShiftId[] = ['breakfast', 'lunch', 'dinner', 'late_night'];

export const MEAL_SHIFTS: Record<MealShiftId, MealShiftDef> = {
  breakfast: {
    id: 'breakfast',
    name: '早饭档',
    enName: 'BREAKFAST',
    timeRange: '06:30 - 10:00',
    icon: '☀',
    playstyleTag: '极速翻台流',
    accentColor: '#7CC7D9',
    eventTitle: '早高峰通勤潮',
    eventDesc: '客流紧凑、出锅加快 15%；剩余耐心 ≥50% 交付额外触发通勤快手赏 +6 贝！',
    prepHint: '主打轻便快炒：多备【青菜】与免洗切的【晨露鲜蛋 (1×1)】，菜篮省格冲连击！',
    vendorHint: '早市直供：晨露鲜蛋上架 · 青菜 -30% · 菜篮 -20%',
    vendorClerkName: '晨露早市菜农',
    vendorAvatarId: 'courier',
    signatureRecipeIds: ['egg_greens', 'stir_fry_greens'],
    featuredRecipeIds: ['stir_fry_greens', 'egg_greens', 'pan_shroom'],
    patienceMult: 0.84,
    spawnIntervalMult: 0.78,
    cookSpeedMult: 1.15,
    basePayMult: 0.92,
    speedTipMult: 1.8,
    qualityTipMult: 0.9,
    comboTipMult: 1.5,
    stipendMult: 1.0,
    repMult: 1.0,
    missRepPenalty: 2,
    inspectorBias: 0.05,
    vendorDiscountMap: { greens: 0.7, egg: 0.8, basket: 0.8 },
    vendorEarlyUnlockIds: ['egg'],
    vendorExclusiveIds: ['egg', 'greens'],
  },
  lunch: {
    id: 'lunch',
    name: '中饭档',
    enName: 'LUNCH',
    timeRange: '11:30 - 14:30',
    icon: '🌤',
    playstyleTag: '套餐补贴流',
    accentColor: '#E2B857',
    eventTitle: '后勤集中供餐',
    eventDesc: '节奏稳健，双拼招牌菜热销；达标后聚缘庄固定补贴额外 +35%！',
    prepHint: '主打经典双拼：均衡备齐【青菜 + 星菇 + 番茄】与满格【餐盘堆】，稳扎稳打！',
    vendorHint: '午市补给：霜玉番茄提前直供 · 菜籽油 -25% · 餐盘堆 -25%',
    vendorClerkName: '聚缘后勤补给官',
    vendorAvatarId: 'engineer',
    signatureRecipeIds: ['shroom_greens', 'tomato_shroom'],
    featuredRecipeIds: ['shroom_greens', 'tomato_shroom', 'stir_fry_greens', 'pan_shroom'],
    patienceMult: 1.04,
    spawnIntervalMult: 1.0,
    cookSpeedMult: 1.0,
    basePayMult: 1.08,
    speedTipMult: 1.0,
    qualityTipMult: 1.1,
    comboTipMult: 1.0,
    stipendMult: 1.35,
    repMult: 1.05,
    missRepPenalty: 3,
    inspectorBias: 0.12,
    vendorDiscountMap: { oil: 0.75, plate_stack: 0.75, tomato: 0.85 },
    vendorEarlyUnlockIds: ['tomato'],
    vendorExclusiveIds: ['tomato', 'plate_stack', 'oil'],
  },
  dinner: {
    id: 'dinner',
    name: '晚饭档',
    enName: 'DINNER',
    timeRange: '17:30 - 21:00',
    icon: '🌆',
    playstyleTag: '精品品控流',
    accentColor: '#E08A42',
    eventTitle: '农庄品控晚宴',
    eventDesc: '顾客耐心充裕但挑剔品质；交付 A/S 级菜品品质小费 ×1.6 且信誉额外 +4！',
    prepHint: '主打大菜与水培精品：桌面留出空间给【2×2 嫩肉排】与 A/S 级自产鲜材！',
    vendorHint: '晚市特供：嫩肉排提前供货 (-15%) · 番茄与水培设施热销',
    vendorClerkName: '农科特供品控商',
    vendorAvatarId: 'botanist',
    signatureRecipeIds: ['seared_steak', 'tomato_shroom'],
    featuredRecipeIds: ['seared_steak', 'tomato_shroom', 'shroom_greens'],
    patienceMult: 1.24,
    spawnIntervalMult: 1.12,
    cookSpeedMult: 0.96,
    basePayMult: 1.18,
    speedTipMult: 0.9,
    qualityTipMult: 1.6,
    comboTipMult: 1.0,
    stipendMult: 1.05,
    repMult: 1.35,
    missRepPenalty: 3,
    inspectorBias: 0.42,
    vendorDiscountMap: { steak: 0.85, tomato: 0.9, spice: 0.9 },
    vendorEarlyUnlockIds: ['tomato', 'steak', 'spice'],
    vendorExclusiveIds: ['steak', 'tomato'],
  },
  late_night: {
    id: 'late_night',
    name: '夜宵档',
    enName: 'LATE NIGHT',
    timeRange: '22:00 - 02:00',
    icon: '🌙',
    playstyleTag: '黑市暴击流',
    accentColor: '#A978C9',
    eventTitle: '深夜秘客与黑市货船',
    eventDesc: '单价与赏金 +35%，完美出餐暴击 +12 贝！但夜客脾气急（逾期扣信誉 -5）且需熬夜入睡。',
    prepHint: '主打重口下酒菜：必备【星尘黑椒】+【星菇/嫩肉排/鲜蛋】，高风险高回报！',
    vendorHint: '黑市暗档：免信誉直购黑椒 (-25%) & 走私肉排 (-20%) & 鲜蛋现货',
    vendorClerkName: '雾港深夜黑市商',
    vendorAvatarId: 'inspector',
    signatureRecipeIds: ['pepper_shroom', 'seared_steak'],
    featuredRecipeIds: ['pepper_shroom', 'seared_steak', 'egg_greens', 'pan_shroom'],
    patienceMult: 0.9,
    spawnIntervalMult: 1.08,
    cookSpeedMult: 1.05,
    basePayMult: 1.35,
    speedTipMult: 1.15,
    qualityTipMult: 1.2,
    comboTipMult: 1.25,
    stipendMult: 0.9,
    repMult: 1.15,
    missRepPenalty: 5,
    inspectorBias: 0.2,
    vendorDiscountMap: { spice: 0.75, steak: 0.8, shroom: 0.85, egg: 0.9 },
    vendorEarlyUnlockIds: ['spice', 'steak', 'egg'],
    vendorExclusiveIds: ['spice', 'steak', 'shroom'],
  },
};

export const SLEEP_OPTIONS: SleepOptionDef[] = [
  {
    id: 'early',
    timeLabel: '21:30',
    name: '早睡养精蓄锐',
    desc: '打烊后早早熄灯休息，次日精力拉满，适合冲早饭极速档。',
    buffText: '明日洗菜/切菜速度 +25%',
    constraintText: '全时段可选（仅在非夜宵档后可选早睡）',
    prepSpeedMult: 1.25,
    vendorDiscountMult: 1.0,
    hydroBonusCrop: false,
    blocksBreakfastTomorrow: false,
    minAllowedAfterShifts: ['breakfast', 'lunch', 'dinner'],
  },
  {
    id: 'normal',
    timeLabel: '23:30',
    name: '常规整理入睡',
    desc: '按部就班收拾台面与水培舱，作息稳定均衡。',
    buffText: '明日精力平稳 · 采购额外 -5%',
    constraintText: '全时段可选（夜宵凌晨打烊后不可选）',
    prepSpeedMult: 1.0,
    vendorDiscountMult: 0.95,
    hydroBonusCrop: false,
    blocksBreakfastTomorrow: false,
    minAllowedAfterShifts: ['breakfast', 'lunch', 'dinner'],
  },
  {
    id: 'late',
    timeLabel: '02:30',
    name: '熬夜对接夜船',
    desc: '通宵盯梢水培营养循环并与深夜货船谈价，但明早起不来赶早市。',
    buffText: '明日全采购 -12% · 随机水培额外多收 1 份',
    constraintText: '明日无法选择「早饭档 (06:30)」',
    prepSpeedMult: 0.92,
    vendorDiscountMult: 0.88,
    hydroBonusCrop: true,
    blocksBreakfastTomorrow: true,
    minAllowedAfterShifts: ['breakfast', 'lunch', 'dinner', 'late_night'],
  },
];

export const SLEEP_OPTION_BY_ID: Record<SleepOptionId, SleepOptionDef> = Object.fromEntries(
  SLEEP_OPTIONS.map((o) => [o.id, o])
) as Record<SleepOptionId, SleepOptionDef>;

export function createIdleWokData(): WokRuntimeData {
  return {
    phase: 'empty',
    oilTemp: 0,
    perfectOilEntry: false,
    ingredients: [],
    matchedRecipeId: null,
    cookProgress: 0,
  };
}

export const ITEM_DEFS: Record<string, ItemDef> = {
  wok: {
    id: 'wok',
    name: '平底锅',
    enName: 'PAN',
    category: 'wok',
    shape: [
      [1, 1, 1, 1],
      [1, 1, 1, 1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    baseBuyPrice: 0,
    baseSellPrice: 0,
    accentColor: '#94A3B8',
    description: '4×2（滚轮/E/Q 旋转为 2×4）。拖入菜籽油预热 → 下食材翻炒 → 餐盘装盘。',
  },
  basket: {
    id: 'basket',
    name: '菜篮',
    enName: 'BASKET',
    category: 'container',
    shape: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    containerWidth: 5,
    containerHeight: 5,
    allowedCategories: ['ingredient'],
    baseBuyPrice: 36,
    baseSellPrice: 18,
    accentColor: '#C49A5B',
    description: '占 3×3，内部容量 5×5（仅限存放生鲜食材）。双击打开小窗整理，紧凑桌面必备！',
  },
  hydro_pod: {
    id: 'hydro_pod',
    name: '生态培育舱',
    enName: 'HYDRO POD',
    category: 'container',
    shape: [
      [1, 1, 1, 1],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    containerWidth: 6,
    containerHeight: 4,
    baseBuyPrice: 0,
    baseSellPrice: 0,
    accentColor: '#6DC5E8',
    description: '放在仓库中的水培培育舱（内部 6×4）。双击打开排布净水塔、水路管、生态灯与苗床，每日打烊成熟收获！',
  },
  greens_bundle: {
    id: 'greens_bundle',
    name: '一把青菜',
    enName: 'GREENS BUNDLE',
    category: 'container',
    shape: [
      [1, 1],
      [1, 1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    containerWidth: 2,
    containerHeight: 6,
    allowedDefIds: ['greens'],
    baseBuyPrice: 28,
    baseSellPrice: 14,
    accentColor: '#66A85B',
    description: '叠放捆扎的 2×2 青菜把（最多收纳 6 根青菜）。双击拆取，或直接拖向【水槽】自动抽出 1 根冲洗！',
  },
  oil: {
    id: 'oil',
    name: '菜籽油',
    enName: 'OIL',
    category: 'consumable',
    shape: [
      [1],
      [1],
      [1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    maxCapacity: 600,
    capacityUnit: 'ml',
    useCost: 100,
    baseBuyPrice: 18,
    baseSellPrice: 10,
    accentColor: '#D9A754',
    description: '容量制（600ml）。拖向平底锅倒 100ml 预热（仅放油不会烧焦）。',
  },
  plate_stack: {
    id: 'plate_stack',
    name: '餐盘堆',
    enName: 'PLATE STACK',
    category: 'container',
    shape: [
      [1, 1],
      [1, 1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    containerWidth: 2,
    containerHeight: 6,
    allowedDefIds: ['plate'],
    baseBuyPrice: 18,
    baseSellPrice: 9,
    accentColor: '#CBD5E1',
    description: '占 2×2 的容器，内可叠放 6 个 2×1 餐盘。双击打开或直接拖向熟锅装盘！',
  },
  plate: {
    id: 'plate',
    name: '餐盘',
    enName: 'PLATE',
    category: 'plate',
    shape: [[1, 1]],
    prepReq: 'none',
    defaultCount: 1,
    baseBuyPrice: 4,
    baseSellPrice: 2,
    accentColor: '#E2E8F0',
    description: '单个 2×1 餐盘。可放进【餐盘堆】收纳，或直接拖向炒熟的平底锅装盘！',
  },
  greens: {
    id: 'greens',
    name: '青菜',
    enName: 'GREENS',
    category: 'ingredient',
    shape: [[1, 1]],
    prepReq: 'wash',
    defaultCount: 1,
    baseBuyPrice: 7,
    baseSellPrice: 6,
    accentColor: '#66A85B',
    description: '单根修长青菜（2×1）。先拖去【水槽】洗净再下热锅。',
  },
  egg: {
    id: 'egg',
    name: '晨露鲜蛋',
    enName: 'EGG',
    category: 'ingredient',
    shape: [[1]],
    prepReq: 'none',
    defaultCount: 1,
    baseBuyPrice: 6,
    baseSellPrice: 5,
    accentColor: '#F2D08A',
    description: '单枚晨露鲜蛋（1×1）。无需洗切可直接下热锅，早饭/夜宵快炒利器！',
  },
  shroom: {
    id: 'shroom',
    name: '星菇',
    enName: 'SHROOM',
    category: 'ingredient',
    shape: [[1]],
    prepReq: 'chop',
    defaultCount: 1,
    baseBuyPrice: 8,
    baseSellPrice: 7,
    accentColor: '#5BA3C9',
    description: '单颗荧光星菇（1×1）。先拖去【砧板】切配再下热锅。',
  },
  tomato: {
    id: 'tomato',
    name: '番茄',
    enName: 'TOMATO',
    category: 'ingredient',
    shape: [[1]],
    prepReq: 'wash',
    defaultCount: 1,
    baseBuyPrice: 9,
    baseSellPrice: 8,
    accentColor: '#D9635B',
    description: '单颗霜玉番茄（1×1）。塞菜篮极省格，先洗净再炒茄汁。',
  },
  steak: {
    id: 'steak',
    name: '嫩肉排',
    enName: 'STEAK',
    category: 'ingredient',
    shape: [
      [1, 1],
      [1, 1],
    ],
    prepReq: 'chop',
    defaultCount: 1,
    baseBuyPrice: 22,
    baseSellPrice: 20,
    accentColor: '#D47B4A',
    description: '厚切肉排（2×2）。先拖去【砧板】改刀再配黑椒煎制，晚饭/夜宵招牌主菜！',
  },
  spice: {
    id: 'spice',
    name: '黑椒',
    enName: 'PEPPER',
    category: 'consumable',
    shape: [
      [1],
      [1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    maxCapacity: 400,
    capacityUnit: 'g',
    useCost: 100,
    baseBuyPrice: 20,
    baseSellPrice: 10,
    accentColor: '#A978C9',
    description: '容量制（400g）。拖向热锅撒 100g，可做【黑椒煎星菇】与【黑椒肉排】。',
  },
  // Plated dishes (3x2)
  dish_greens: {
    id: 'dish_greens',
    name: '清炒青菜',
    enName: 'GREENS',
    category: 'dish',
    shape: [
      [1, 1, 1],
      [1, 1, 1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    baseBuyPrice: 0,
    baseSellPrice: 0,
    accentColor: '#66A85B',
    description: '已装盘热菜，直接拖给窗口中点单的顾客！',
    recipeId: 'stir_fry_greens',
  },
  dish_egg_greens: {
    id: 'dish_egg_greens',
    name: '鲜蛋炒青菜',
    enName: 'EGG GREENS',
    category: 'dish',
    shape: [
      [1, 1, 1],
      [1, 1, 1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    baseBuyPrice: 0,
    baseSellPrice: 0,
    accentColor: '#E8C566',
    description: '早饭档人气滑蛋青菜，出锅快、鲜香扑鼻！',
    recipeId: 'egg_greens',
  },
  dish_shroom: {
    id: 'dish_shroom',
    name: '香煎星菇',
    enName: 'SHROOM',
    category: 'dish',
    shape: [
      [1, 1, 1],
      [1, 1, 1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    baseBuyPrice: 0,
    baseSellPrice: 0,
    accentColor: '#5BA3C9',
    description: '焦香多汁的香煎星菇，拖给窗口顾客交付！',
    recipeId: 'pan_shroom',
  },
  dish_pepper_shroom: {
    id: 'dish_pepper_shroom',
    name: '黑椒煎星菇',
    enName: 'PEPPER SHROOM',
    category: 'dish',
    shape: [
      [1, 1, 1],
      [1, 1, 1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    baseBuyPrice: 0,
    baseSellPrice: 0,
    accentColor: '#A978C9',
    description: '夜宵档头牌下酒菜，猛火黑椒香气四溢！',
    recipeId: 'pepper_shroom',
  },
  dish_shroom_greens: {
    id: 'dish_shroom_greens',
    name: '星菇炒青菜',
    enName: 'MIX FRY',
    category: 'dish',
    shape: [
      [1, 1, 1],
      [1, 1, 1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    baseBuyPrice: 0,
    baseSellPrice: 0,
    accentColor: '#63B8A6',
    description: '双鲜合炒，中饭档招牌套餐！',
    recipeId: 'shroom_greens',
  },
  dish_tomato_shroom: {
    id: 'dish_tomato_shroom',
    name: '茄汁鲜菇',
    enName: 'TOMATO',
    category: 'dish',
    shape: [
      [1, 1, 1],
      [1, 1, 1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    baseBuyPrice: 0,
    baseSellPrice: 0,
    accentColor: '#D9635B',
    description: '酸甜鲜香，中/晚饭档外勤干员最爱！',
    recipeId: 'tomato_shroom',
  },
  dish_steak: {
    id: 'dish_steak',
    name: '黑椒肉排',
    enName: 'STEAK',
    category: 'dish',
    shape: [
      [1, 1, 1],
      [1, 1, 1],
    ],
    prepReq: 'none',
    defaultCount: 1,
    baseBuyPrice: 0,
    baseSellPrice: 0,
    accentColor: '#E59F47',
    description: '晚饭与夜宵档高溢价招牌主菜，直接拖给顾客！',
    recipeId: 'seared_steak',
  },
};

export const RECIPES: RecipeDef[] = [
  {
    id: 'stir_fry_greens',
    dishDefId: 'dish_greens',
    name: '清炒青菜',
    enName: 'STIR-FRY GREENS',
    unlockDay: 1,
    basePay: 18,
    reputationReward: 5,
    cookDuration: 9.2,
    requirements: [{ defId: 'greens', prep: 'wash' }],
    description: '热锅倒油 → 水槽洗青菜 → 下锅快炒装盘',
    shiftAffinity: ['breakfast', 'lunch'],
  },
  {
    id: 'egg_greens',
    dishDefId: 'dish_egg_greens',
    name: '鲜蛋炒青菜',
    enName: 'EGG & GREENS',
    unlockDay: 1,
    basePay: 28,
    reputationReward: 7,
    cookDuration: 9.0,
    requirements: [
      { defId: 'greens', prep: 'wash' },
      { defId: 'egg', prep: 'none' },
    ],
    description: '热锅倒油 → 洗青菜 + 鲜蛋(免处理)同炒 → 早饭招牌快手菜',
    shiftAffinity: ['breakfast', 'late_night'],
  },
  {
    id: 'pan_shroom',
    dishDefId: 'dish_shroom',
    name: '香煎星菇',
    enName: 'PAN SHROOM',
    unlockDay: 1,
    basePay: 22,
    reputationReward: 6,
    cookDuration: 9.8,
    requirements: [{ defId: 'shroom', prep: 'chop' }],
    description: '热锅倒油 → 砧板切星菇 → 煎香装盘上菜',
    shiftAffinity: ['breakfast', 'lunch', 'late_night'],
  },
  {
    id: 'pepper_shroom',
    dishDefId: 'dish_pepper_shroom',
    name: '黑椒煎星菇',
    enName: 'PEPPER SHROOM',
    unlockDay: 2,
    basePay: 38,
    reputationReward: 10,
    cookDuration: 10.2,
    requirements: [
      { defId: 'shroom', prep: 'chop' },
      { defId: 'spice', prep: 'none' },
    ],
    description: '热锅倒油 → 切星菇 + 撒星尘黑椒 → 夜宵人气重口菜',
    shiftAffinity: ['late_night'],
  },
  {
    id: 'shroom_greens',
    dishDefId: 'dish_shroom_greens',
    name: '星菇炒青菜',
    enName: 'SHROOM GREENS',
    unlockDay: 2,
    basePay: 34,
    reputationReward: 9,
    cookDuration: 10.8,
    requirements: [
      { defId: 'greens', prep: 'wash' },
      { defId: 'shroom', prep: 'chop' },
    ],
    description: '热锅倒油 → 洗青菜 + 切星菇同炒 → 中饭档主力双拼',
    shiftAffinity: ['lunch', 'dinner'],
  },
  {
    id: 'tomato_shroom',
    dishDefId: 'dish_tomato_shroom',
    name: '茄汁鲜菇',
    enName: 'TOMATO SHROOM',
    unlockDay: 3,
    basePay: 42,
    reputationReward: 12,
    cookDuration: 11.2,
    requirements: [
      { defId: 'tomato', prep: 'wash' },
      { defId: 'shroom', prep: 'chop' },
    ],
    description: '热锅倒油 → 洗番茄 + 切星菇同炒 → 中/晚饭酸甜硬菜',
    shiftAffinity: ['lunch', 'dinner'],
  },
  {
    id: 'seared_steak',
    dishDefId: 'dish_steak',
    name: '黑椒肉排',
    enName: 'SEARED STEAK',
    unlockDay: 3,
    basePay: 66,
    reputationReward: 16,
    cookDuration: 12.0,
    requirements: [
      { defId: 'steak', prep: 'chop' },
      { defId: 'spice', prep: 'none' },
    ],
    description: '热锅倒油 → 砧板切肉排 + 撒黑椒煎制 → 晚饭/夜宵高价主菜',
    shiftAffinity: ['dinner', 'late_night'],
  },
];

export const RECIPE_BY_ID: Record<string, RecipeDef> = Object.fromEntries(
  RECIPES.map((r) => [r.id, r])
);

export function isRecipeUnlockedForShift(
  recipe: RecipeDef,
  day: number,
  shiftId: MealShiftId
): boolean {
  if (recipe.unlockDay <= day) return true;
  const shift = MEAL_SHIFTS[shiftId];
  return shift.signatureRecipeIds.includes(recipe.id);
}

export const HYDRO_MODULES: Record<string, HydroModuleDef> = {
  crop_greens: {
    id: 'crop_greens',
    name: '青菜水培槽',
    enName: 'GREENS POD',
    category: 'crop',
    shape: [[1, 1]],
    cost: 16,
    unlockRepLevel: 1,
    accentColor: '#66A85B',
    description: '每日产出多根独立水培青菜。水质与光照决定收获品质（最高 S 珍品）。',
    producesDefId: 'greens',
    baseYield: 3,
  },
  crop_shroom: {
    id: 'crop_shroom',
    name: '星菇菌床',
    enName: 'SHROOM BED',
    category: 'crop',
    shape: [[1]],
    cost: 22,
    unlockRepLevel: 1,
    accentColor: '#5BA3C9',
    description: '每日产出荧光星菇。高水质+营养泵可产出高溢价 A/S 级星菇。',
    producesDefId: 'shroom',
    baseYield: 2,
  },
  crop_tomato: {
    id: 'crop_tomato',
    name: '霜玉番茄架',
    enName: 'TOMATO RACK',
    category: 'crop',
    shape: [[1]],
    cost: 28,
    unlockRepLevel: 2,
    accentColor: '#D9635B',
    description: '每日产出霜玉番茄（1×1 极省菜篮空间）。净水+生态灯极易出精品。',
    producesDefId: 'tomato',
    baseYield: 3,
  },
  crop_steak: {
    id: 'crop_steak',
    name: '蛋白肉排皿',
    enName: 'SYN-MEAT VAT',
    category: 'crop',
    shape: [
      [1, 1],
      [1, 1],
    ],
    cost: 60,
    unlockRepLevel: 3,
    accentColor: '#D47B4A',
    description: '2×2 精密蛋白培养皿，每日产出高价嫩肉排。',
    producesDefId: 'steak',
    baseYield: 2,
  },
  dev_purifier: {
    id: 'dev_purifier',
    name: '净水滤芯塔',
    enName: 'PURIFIER',
    category: 'device',
    shape: [
      [1],
      [1],
    ],
    cost: 42,
    unlockRepLevel: 1,
    accentColor: '#4BA8C7',
    description: '向周围正交邻格辐射【水质 +42】，并给相连的【水路管】加压供水！',
    deviceType: 'purifier',
  },
  dev_pipe: {
    id: 'dev_pipe',
    name: '循环水路管',
    enName: 'HYDRO PIPE',
    category: 'device',
    shape: [[1]],
    cost: 15,
    unlockRepLevel: 1,
    accentColor: '#7CC7D9',
    description: '接入净水塔水网后自动通水，向周围正交格提供【水质 +30】！',
    deviceType: 'pipe',
  },
  dev_lamp: {
    id: 'dev_lamp',
    name: '全光谱生态灯',
    enName: 'GROW LAMP',
    category: 'device',
    shape: [[1, 1]],
    cost: 48,
    unlockRepLevel: 2,
    accentColor: '#E5B94C',
    description: '向周围 3×3 范围格提供【光照 +45】，大幅提升精品/珍品率！',
    deviceType: 'lamp',
  },
  dev_pump: {
    id: 'dev_pump',
    name: '营养液输送泵',
    enName: 'NUTRIENT PUMP',
    category: 'device',
    shape: [[1]],
    cost: 45,
    unlockRepLevel: 2,
    accentColor: '#A978C9',
    description: '向十字 2 格注入【肥力 +45】，肥力 ≥70 时作物额外增产 +1！',
    deviceType: 'pump',
  },
};

export interface ReputationTier {
  level: number;
  minRep: number;
  title: string;
  supplierName: string;
  perk: string;
  stipendBonus: number;
}

export const REPUTATION_TIERS: ReputationTier[] = [
  {
    level: 1,
    minRep: 0,
    title: 'Lv.1 聚缘见习小灶',
    supplierName: '聚缘基础配给站',
    perk: '基础水培、菜篮与净水管道权限；每日达标固定补贴 38 贝',
    stipendBonus: 38,
  },
  {
    level: 2,
    minRep: 30,
    title: 'Lv.2 雾港口碑食坊',
    supplierName: '绿洲水培技术社',
    perk: '解锁生态灯、营养泵、霜玉番茄架；每日固定补贴 62 贝',
    stipendBonus: 62,
  },
  {
    level: 3,
    minRep: 85,
    title: 'Lv.3 塔卫二认证生态灶',
    supplierName: '终末地农科商行',
    perk: '解锁肉排培养皿、星尘黑椒与高价订单；每日补贴 95 贝',
    stipendBonus: 95,
  },
  {
    level: 4,
    minRep: 160,
    title: 'Lv.4 聚缘庄首席私厨',
    supplierName: '帝江号特供协议商',
    perk: '市场精品收购价永久 +20%，每日固定补贴 140 贝',
    stipendBonus: 140,
  },
];

export function getReputationTier(rep: number): ReputationTier {
  let tier = REPUTATION_TIERS[0];
  for (const t of REPUTATION_TIERS) {
    if (rep >= t.minRep) tier = t;
  }
  return tier;
}

export const CUSTOMER_POOL: Array<{
  name: string;
  role: string;
  avatarId: 'scout' | 'botanist' | 'courier' | 'inspector' | 'engineer';
}> = [
  { name: '阿川', role: '摆渡人', avatarId: 'scout' },
  { name: '林穗', role: '植保员', avatarId: 'botanist' },
  { name: '小六', role: '报童', avatarId: 'courier' },
  { name: '老周', role: '修船匠', avatarId: 'engineer' },
  { name: '周砚', role: '品控督察', avatarId: 'inspector' },
];

export function createFilledPlateStack(plateCount = 6): GridItemInstance {
  const contents: GridItemInstance[] = [];
  const capped = Math.min(6, Math.max(0, plateCount));
  for (let row = 0; row < capped; row++) {
    contents.push({
      uid: nextUid('plt'),
      defId: 'plate',
      x: 0,
      y: row,
      rotation: 0,
      quality: 'B',
      count: 1,
    });
  }
  return {
    uid: nextUid('pstk'),
    defId: 'plate_stack',
    x: 0,
    y: 0,
    rotation: 0,
    quality: 'B',
    count: 1,
    contents,
  };
}

export function createGreensBundle(qualities: QualityTier[] = ['A', 'B', 'B', 'C', 'C']): GridItemInstance {
  const contents: GridItemInstance[] = [];
  const capped = qualities.slice(0, 6);
  for (let row = 0; row < capped.length; row++) {
    contents.push({
      uid: nextUid('grn'),
      defId: 'greens',
      x: 0,
      y: row,
      rotation: 0,
      quality: capped[row],
      count: 1,
    });
  }
  return {
    uid: nextUid('gbdl'),
    defId: 'greens_bundle',
    x: 0,
    y: 0,
    rotation: 0,
    quality: capped[0] ?? 'B',
    count: 1,
    contents,
  };
}

export function createInitialStorage(): GridItemInstance[] {
  const stack1 = { ...createFilledPlateStack(6), x: 2, y: 0 };
  const stack2 = { ...createFilledPlateStack(4), x: 2, y: 2 };
  const greensBundle = { ...createGreensBundle(['A', 'B', 'B', 'C', 'C']), x: 5, y: 0 };
  return [
    { uid: nextUid('oil'), defId: 'oil', x: 0, y: 0, rotation: 0, quality: 'B', count: 1, capacity: 600 },
    { uid: nextUid('oil'), defId: 'oil', x: 1, y: 0, rotation: 0, quality: 'C', count: 1, capacity: 600 },
    stack1,
    stack2,
    // Bundled 2x2 stack of 5 slender greens (like plate_stack!)
    greensBundle,
    // Individual 1x1 fresh morning eggs
    { uid: nextUid('egg'), defId: 'egg', x: 5, y: 3, rotation: 0, quality: 'B', count: 1 },
    { uid: nextUid('egg'), defId: 'egg', x: 6, y: 3, rotation: 0, quality: 'A', count: 1 },
    { uid: nextUid('egg'), defId: 'egg', x: 7, y: 3, rotation: 0, quality: 'B', count: 1 },
    // Individual 1x1 star-shrooms
    { uid: nextUid('shr'), defId: 'shroom', x: 8, y: 0, rotation: 0, quality: 'A', count: 1 },
    { uid: nextUid('shr'), defId: 'shroom', x: 9, y: 0, rotation: 0, quality: 'B', count: 1 },
    { uid: nextUid('shr'), defId: 'shroom', x: 10, y: 0, rotation: 0, quality: 'B', count: 1 },
    { uid: nextUid('shr'), defId: 'shroom', x: 8, y: 1, rotation: 0, quality: 'B', count: 1 },
    { uid: nextUid('shr'), defId: 'shroom', x: 9, y: 1, rotation: 0, quality: 'C', count: 1 },
    { uid: nextUid('shr'), defId: 'shroom', x: 10, y: 1, rotation: 0, quality: 'C', count: 1 },
    // Spare empty 3x3 Veg Basket (5x5 inside!)
    { uid: nextUid('bsk'), defId: 'basket', x: 12, y: 0, rotation: 0, quality: 'B', count: 1, contents: [] },
    // Physical 4x3 Hydroponic Pod item sitting right inside the Warehouse! (Double-click to open!)
    { uid: nextUid('hpod'), defId: 'hydro_pod', x: 18, y: 0, rotation: 0, quality: 'A', count: 1 },
  ];
}

// Compact 12x7 cooking counter layout (authentic stovetop tension!)
export function createInitialWorkbench(): GridItemInstance[] {
  return [
    {
      uid: nextUid('wok'),
      defId: 'wok',
      x: 4,
      y: 1,
      rotation: 0,
      quality: 'B',
      count: 1,
      wok: createIdleWokData(),
    },
    {
      uid: nextUid('wok'),
      defId: 'wok',
      x: 4,
      y: 4,
      rotation: 0,
      quality: 'B',
      count: 1,
      wok: createIdleWokData(),
    },
    {
      uid: nextUid('bsk'),
      defId: 'basket',
      x: 0,
      y: 2,
      rotation: 0,
      quality: 'B',
      count: 1,
      contents: [
        { uid: nextUid('grn'), defId: 'greens', x: 0, y: 0, rotation: 0, quality: 'B', count: 1 },
        { uid: nextUid('grn'), defId: 'greens', x: 0, y: 1, rotation: 0, quality: 'A', count: 1 },
        { uid: nextUid('grn'), defId: 'greens', x: 2, y: 0, rotation: 0, quality: 'B', count: 1 },
        { uid: nextUid('egg'), defId: 'egg', x: 2, y: 1, rotation: 0, quality: 'B', count: 1 },
        { uid: nextUid('egg'), defId: 'egg', x: 3, y: 1, rotation: 0, quality: 'A', count: 1 },
        { uid: nextUid('shr'), defId: 'shroom', x: 0, y: 3, rotation: 0, quality: 'B', count: 1 },
        { uid: nextUid('shr'), defId: 'shroom', x: 1, y: 3, rotation: 0, quality: 'A', count: 1 },
      ],
    },
  ];
}

export function createInitialHydroItems(): HydroPlacedItem[] {
  return [
    { uid: nextUid('hy'), moduleId: 'dev_purifier', x: 1, y: 1, rotation: 0 },
    { uid: nextUid('hy'), moduleId: 'dev_pipe', x: 2, y: 1, rotation: 0 },
    { uid: nextUid('hy'), moduleId: 'crop_greens', x: 2, y: 0, rotation: 0, readyToHarvest: false },
    { uid: nextUid('hy'), moduleId: 'crop_shroom', x: 3, y: 1, rotation: 0, readyToHarvest: false },
    { uid: nextUid('hy'), moduleId: 'crop_greens', x: 2, y: 2, rotation: 0, readyToHarvest: false },
  ];
}

export function generateDailyMarketTrends(day: number): MarketTrend[] {
  const tradable = [
    'greens',
    'egg',
    'shroom',
    'tomato',
    'steak',
    'oil',
    'plate_stack',
    'plate',
    'spice',
    'basket',
  ];
  const seed = day * 37 + 19;
  return tradable.map((defId, idx) => {
    const roll = ((seed * (idx + 3) * 13) % 100) / 100;
    let multiplier = 1.0;
    let tag = '行情平稳';
    let direction: 'up' | 'down' | 'flat' = 'flat';
    if (roll > 0.7) {
      multiplier = Number((1.24 + (roll - 0.7) * 0.9).toFixed(2));
      tag = '货源偏紧';
      direction = 'up';
    } else if (roll < 0.28) {
      multiplier = Number((0.76 + roll * 0.45).toFixed(2));
      tag = '批发特惠';
      direction = 'down';
    } else {
      multiplier = Number((0.94 + (roll - 0.28) * 0.35).toFixed(2));
    }
    return { defId, multiplier, tag, direction };
  });
}

export function matchWokRecipe(
  ingredientDefIds: string[],
  day: number,
  shiftId: MealShiftId
): RecipeDef | null {
  if (ingredientDefIds.length === 0) return null;
  const counts: Record<string, number> = {};
  for (const id of ingredientDefIds) counts[id] = (counts[id] ?? 0) + 1;

  for (const recipe of RECIPES) {
    if (!isRecipeUnlockedForShift(recipe, day, shiftId)) continue;
    if (recipe.requirements.length !== ingredientDefIds.length) continue;
    const reqCounts: Record<string, number> = {};
    for (const r of recipe.requirements) reqCounts[r.defId] = (reqCounts[r.defId] ?? 0) + 1;
    const keys = Object.keys(reqCounts);
    if (keys.length === Object.keys(counts).length && keys.every((k) => counts[k] === reqCounts[k])) {
      return recipe;
    }
  }
  return null;
}

export function canAcceptIngredientInWok(
  currentIds: string[],
  nextDefId: string,
  day: number,
  shiftId: MealShiftId
): boolean {
  const candidate = [...currentIds, nextDefId];
  const candCounts: Record<string, number> = {};
  for (const id of candidate) candCounts[id] = (candCounts[id] ?? 0) + 1;

  return RECIPES.some((recipe) => {
    if (!isRecipeUnlockedForShift(recipe, day, shiftId)) return false;
    const reqCounts: Record<string, number> = {};
    for (const r of recipe.requirements) reqCounts[r.defId] = (reqCounts[r.defId] ?? 0) + 1;
    return Object.entries(candCounts).every(([k, v]) => (reqCounts[k] ?? 0) >= v);
  });
}

// Generate 4 Deep-Space-Pawnshop style one-by-one visiting merchants/technicians for After-Hours!
export function generateDailyVisitors(
  day: number,
  shiftId: MealShiftId,
  repLevel: number,
  upgrades: UpgradeState,
  marketTrends: MarketTrend[],
  sleepDiscountMult: number
): VisitorEncounter[] {
  const shift = MEAL_SHIFTS[shiftId];
  const trendMap = Object.fromEntries(marketTrends.map((t) => [t.defId, t]));

  const calcItemPrice = (defId: string, quality: QualityTier = 'C', extraMult = 1): number => {
    const base = ITEM_DEFS[defId]?.baseBuyPrice ?? 14;
    const mMult = trendMap[defId]?.multiplier ?? 1;
    const sMult = shift.vendorDiscountMap[defId] ?? 1;
    const qMult = quality === 'S' ? 1.55 : quality === 'A' ? 1.25 : quality === 'B' ? 1.08 : 1.0;
    return Math.max(3, Math.round(base * mMult * sMult * sleepDiscountMult * qMult * extraMult));
  };

  const makeItemOffer = (
    defId: string,
    quality: QualityTier = 'C',
    extraMult = 1
  ): VisitorOffer => {
    const def = ITEM_DEFS[defId];
    return {
      uid: nextUid('vo'),
      kind: 'item',
      defId,
      quality,
      label: def?.name ?? defId,
      subLabel:
        def?.category === 'ingredient'
          ? `${quality}级鲜材`
          : def?.maxCapacity
          ? `${def.maxCapacity}${def.capacityUnit}`
          : def?.id === 'plate_stack'
          ? '满6盘'
          : def?.id === 'greens_bundle'
          ? '捆扎4根'
          : def?.id === 'basket'
          ? '3×3→5×5'
          : '厨具',
      price: calcItemPrice(defId, quality, extraMult),
    };
  };

  const makeHydroOffer = (moduleId: string, extraMult = 1): VisitorOffer => {
    const mod = HYDRO_MODULES[moduleId];
    const dinnerDeviceDisc = shiftId === 'dinner' && mod.category === 'device' ? 0.85 : 1.0;
    return {
      uid: nextUid('vhy'),
      kind: 'hydro',
      hydroModuleId: moduleId,
      label: mod.name,
      subLabel: mod.category === 'crop' ? '培育苗床' : '生态设备',
      price: Math.max(8, Math.round(mod.cost * dinnerDeviceDisc * sleepDiscountMult * extraMult)),
    };
  };

  // 1. Shift-Signature Ingredient Merchant
  let v1: VisitorEncounter;
  if (shiftId === 'breakfast') {
    v1 = {
      uid: nextUid('vis'),
      name: '老陈',
      role: '晨露早市菜农',
      avatarId: 'courier',
      greeting: '天刚亮摘的露水青菜和土鸡蛋，早市头一拨最便宜，挑点放仓库吧？',
      haggleUsed: false,
      offers: [
        makeItemOffer('greens_bundle', 'B', 0.92),
        makeItemOffer('egg', 'A', 0.9),
        makeItemOffer('egg', 'B', 0.85),
        makeItemOffer('greens', 'A', 0.92),
      ],
    };
  } else if (shiftId === 'lunch') {
    v1 = {
      uid: nextUid('vis'),
      name: '老周',
      role: '聚缘午市补给官',
      avatarId: 'engineer',
      greeting: '午市后勤车顺路卸货——霜玉番茄、星菇和菜籽油都按配给价给你留着。',
      haggleUsed: false,
      offers: [
        makeItemOffer('tomato', 'B', 0.9),
        makeItemOffer('shroom', 'B', 0.92),
        makeItemOffer('oil', 'B', 0.88),
        makeItemOffer('greens', 'B', 0.95),
      ],
    };
  } else if (shiftId === 'dinner') {
    v1 = {
      uid: nextUid('vis'),
      name: '林穗',
      role: '农科品控鲜材商',
      avatarId: 'botanist',
      greeting: '晚饭档讲究品控！我挑了一批高阶嫩肉排与霜玉番茄，品质保准过检。',
      haggleUsed: false,
      offers: [
        makeItemOffer('steak', 'B', 0.92),
        makeItemOffer('tomato', 'A', 0.95),
        makeItemOffer('shroom', 'A', 0.95),
        makeItemOffer('spice', 'B', 0.92),
      ],
    };
  } else {
    v1 = {
      uid: nextUid('vis'),
      name: '灰鸦',
      role: '雾港深夜黑市客',
      avatarId: 'inspector',
      greeting: '嘘……别问货从哪条船下来的。星尘黑椒、走私肉排和荧光星菇，看上直接拖走。',
      haggleUsed: false,
      offers: [
        makeItemOffer('spice', 'A', 0.85),
        makeItemOffer('steak', 'A', 0.88),
        makeItemOffer('shroom', 'A', 0.88),
        makeItemOffer('egg', 'A', 0.9),
      ],
    };
  }

  // 2. Galley Supplies & Hardware Peddler (Oil, Plates, Basket + 1 available Kitchen Upgrade!)
  const allUpgrades: Array<{ key: keyof UpgradeState; label: string; subLabel: string; cost: number }> = [
    { key: 'workbenchExpanded', label: `扩建桌面 ${WORKBENCH_EXPANDED_WIDTH}×${WORKBENCH_EXPANDED_HEIGHT}`, subLabel: '灶台扩容', cost: 95 },
    { key: 'wok2Unlocked', label: '加装 3 号平底锅', subLabel: '三锅齐炒', cost: 110 },
    { key: 'fastWash', label: '高压冲洗水槽', subLabel: '洗菜提速', cost: 80 },
    { key: 'fastChop', label: '激光辅助砧板', subLabel: '切配提速', cost: 80 },
    { key: 'farmExpanded', label: '扩容培育舱 6×5', subLabel: '多一行苗床', cost: 95 },
  ];
  const upgradePool = allUpgrades.filter((u) => !upgrades[u.key]);

  const v2Offers: VisitorOffer[] = [
    makeItemOffer('oil', 'B'),
    makeItemOffer('plate_stack', 'B'),
    makeItemOffer('basket', 'B'),
  ];
  if (upgradePool.length > 0) {
    const pickedUpg = upgradePool[(day - 1) % upgradePool.length];
    v2Offers.push({
      uid: nextUid('vup'),
      kind: 'upgrade',
      upgradeKey: pickedUpg.key,
      label: pickedUpg.label,
      subLabel: pickedUpg.subLabel,
      price: Math.round(pickedUpg.cost * sleepDiscountMult),
    });
  } else {
    v2Offers.push(makeItemOffer('shroom', 'B'));
  }

  const v2: VisitorEncounter = {
    uid: nextUid('vis'),
    name: '阿川',
    role: '雾港厨具杂货贩',
    avatarId: 'scout',
    greeting: '锅顺手吗？菜籽油、餐盘堆和菜篮我都扛来了，还带了张后厨改造图纸！',
    haggleUsed: false,
    offers: v2Offers,
  };

  // 3. Hydroponic Cultivation Technician (Brings physical Hydroponic Pods & Devices for your bottom 培育舱!)
  const hydroOffers: VisitorOffer[] = [
    makeHydroOffer('crop_greens'),
    makeHydroOffer('crop_shroom'),
    makeHydroOffer('dev_pipe'),
    repLevel >= 2 ? makeHydroOffer(day % 2 === 0 ? 'dev_lamp' : 'dev_pump') : makeHydroOffer('dev_purifier'),
  ];
  if (repLevel >= 2 && day % 2 === 1) {
    hydroOffers[0] = makeHydroOffer('crop_tomato');
  }
  if (repLevel >= 3) {
    hydroOffers[1] = makeHydroOffer('crop_steak');
  }

  const v3: VisitorEncounter = {
    uid: nextUid('vis'),
    name: '苏棠',
    role: '聚缘水培技师',
    avatarId: 'botanist',
    greeting: '来看看今天的生态培育件！买下直接拖进下方「培育舱」接上净水管，明天就出精品菜。',
    haggleUsed: false,
    offers: hydroOffers,
  };

  // 4. Wandering Rare Collector / Bargain Peddler
  const rareDefPool =
    shiftId === 'breakfast'
      ? (['egg', 'greens', 'shroom'] as const)
      : shiftId === 'lunch'
      ? (['tomato', 'shroom', 'greens'] as const)
      : (['steak', 'tomato', 'shroom'] as const);
  const rareDef = rareDefPool[day % rareDefPool.length];

  const v4: VisitorEncounter = {
    uid: nextUid('vis'),
    name: '小六',
    role: '港湾跑腿奇货客',
    avatarId: day % 2 === 0 ? 'courier' : 'inspector',
    greeting: '嘿老板，今天收官前淘到几件稀罕 S/A 级好货，手慢无，要不要捎走？',
    haggleUsed: false,
    offers: [
      makeItemOffer(rareDef, 'S', 0.92),
      makeItemOffer('shroom', 'A', 0.9),
      repLevel >= 2 ? makeHydroOffer('dev_lamp', 0.9) : makeItemOffer('tomato', 'A', 0.92),
    ],
  };

  return [v1, v2, v3, v4];
}
