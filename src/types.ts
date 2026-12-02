export type QualityTier = 'C' | 'B' | 'A' | 'S';

export type MealShiftId = 'breakfast' | 'lunch' | 'dinner' | 'late_night';

export type SleepOptionId = 'early' | 'normal' | 'late';

export interface MealShiftDef {
  id: MealShiftId;
  name: string;
  enName: string;
  timeRange: string;
  icon: string;
  playstyleTag: string;
  accentColor: string;
  eventTitle: string;
  eventDesc: string;
  prepHint: string;
  vendorHint: string;
  vendorClerkName: string;
  vendorAvatarId: 'scout' | 'botanist' | 'courier' | 'inspector' | 'engineer';
  signatureRecipeIds: string[];
  featuredRecipeIds: string[];
  // Gameplay tuning multipliers
  patienceMult: number;
  spawnIntervalMult: number;
  cookSpeedMult: number;
  basePayMult: number;
  speedTipMult: number;
  qualityTipMult: number;
  comboTipMult: number;
  stipendMult: number;
  repMult: number;
  missRepPenalty: number;
  inspectorBias: number; // 0..1 extra chance for picky quality customers
  // Shift-specific vendor discounts / early unlocks
  vendorDiscountMap: Record<string, number>; // e.g. { greens: 0.7 }
  vendorEarlyUnlockIds: string[]; // items purchasable in this shift regardless of rep level
  vendorExclusiveIds: string[]; // highlighted as shift-special goods
}

export interface SleepOptionDef {
  id: SleepOptionId;
  timeLabel: string;
  name: string;
  desc: string;
  buffText: string;
  constraintText: string;
  prepSpeedMult: number; // wash & chop speed multiplier next day
  vendorDiscountMult: number; // global vendor price multiplier next day
  hydroBonusCrop: boolean; // extra +1 yield on a random crop next day
  blocksBreakfastTomorrow: boolean;
  minAllowedAfterShifts: MealShiftId[]; // shifts after which this bedtime is reachable
}

export type ItemCategory =
  | 'ingredient'
  | 'consumable'
  | 'plate'
  | 'wok'
  | 'container'
  | 'dish'
  | 'waste';

export type PrepRequirement = 'none' | 'wash' | 'chop';

export type ShapeMatrix = number[][];

export interface ItemDef {
  id: string;
  name: string;
  enName: string;
  category: ItemCategory;
  shape: ShapeMatrix;
  prepReq: PrepRequirement;
  // Capacity-based consumables (e.g. Rapeseed Oil 600ml, 100ml per pour)
  maxCapacity?: number;
  capacityUnit?: string;
  useCost?: number;
  // Stackable plate stacks
  stackable?: boolean;
  defaultCount?: number;
  maxStack?: number;
  // Nested containers (e.g. Veg Basket 3x3 -> 5x5, Plate Stack 2x2 -> 2x6)
  containerWidth?: number;
  containerHeight?: number;
  allowedCategories?: ItemCategory[];
  allowedDefIds?: string[];
  baseBuyPrice: number;
  baseSellPrice: number;
  accentColor: string;
  description: string;
  recipeId?: string;
}

export interface WokIngredientEntry {
  defId: string;
  quality: QualityTier;
}

export type WokPhase = 'empty' | 'oiling' | 'cooking' | 'burnt';

export interface WokRuntimeData {
  phase: WokPhase;
  oilTemp: number; // 0..100, optimal 45..82
  perfectOilEntry: boolean;
  ingredients: WokIngredientEntry[];
  matchedRecipeId: string | null;
  cookProgress: number; // 0..100, optimal 62..86, burnt at 100
}

export interface GridItemInstance {
  uid: string;
  defId: string;
  x: number;
  y: number;
  rotation: 0 | 1 | 2 | 3;
  quality: QualityTier;
  count: number;
  capacity?: number;
  washed?: boolean;
  chopped?: boolean;
  dishPerfect?: boolean;
  wok?: WokRuntimeData;
  contents?: GridItemInstance[];
}

export interface OpenContainerWindow {
  containerUid: string;
  x: number;
  y: number;
}

export interface RecipeIngredientReq {
  defId: string;
  prep: PrepRequirement;
}

export interface RecipeDef {
  id: string;
  dishDefId: string;
  name: string;
  enName: string;
  unlockDay: number;
  basePay: number;
  reputationReward: number;
  cookDuration: number;
  requirements: RecipeIngredientReq[];
  description: string;
  shiftAffinity?: MealShiftId[];
}

export interface StationSlotState {
  item: GridItemInstance | null;
  progress: number;
  done: boolean;
}

export interface CustomerOrder {
  uid: string;
  customerName: string;
  customerRole: string;
  avatarId: 'scout' | 'botanist' | 'courier' | 'inspector' | 'engineer';
  recipeId: string;
  minQuality?: QualityTier;
  patienceSec: number;
  maxPatienceSec: number;
  slotIndex: number;
  servedFeedback?: {
    text: string;
    earned: number;
    rep: number;
    grade: 'PERFECT' | 'GOOD' | 'OK';
  };
}

// --- Hydroponic Farm (After-Hours Spatial Management) ---

export type HydroCategory = 'crop' | 'device';

export interface HydroModuleDef {
  id: string;
  name: string;
  enName: string;
  category: HydroCategory;
  shape: ShapeMatrix;
  cost: number;
  unlockRepLevel: number;
  accentColor: string;
  description: string;
  producesDefId?: string;
  baseYield?: number;
  deviceType?: 'purifier' | 'lamp' | 'pump' | 'pipe';
}

export interface HydroPlacedItem {
  uid: string;
  moduleId: string;
  x: number;
  y: number;
  rotation: 0 | 1 | 2 | 3;
  readyToHarvest?: boolean;
}

export interface HydroCellMetrics {
  water: number;
  light: number;
  nutrient: number;
  score: number;
  predictedQuality: QualityTier;
  bonusYield: boolean;
  pipePowered: boolean;
}

export interface MarketTrend {
  defId: string;
  multiplier: number;
  tag: string;
  direction: 'up' | 'down' | 'flat';
}

export interface UpgradeState {
  workbenchExpanded: boolean; // 12x7 -> 14x8
  wok2Unlocked: boolean;
  fastWash: boolean;
  fastChop: boolean;
  farmExpanded: boolean; // 6x4 -> 6x5
}

export interface VisitorOffer {
  uid: string;
  kind: 'item' | 'hydro' | 'upgrade';
  defId?: string;
  quality?: QualityTier;
  hydroModuleId?: string;
  upgradeKey?: keyof UpgradeState;
  label: string;
  subLabel: string;
  price: number;
  sold?: boolean;
}

export interface VisitorEncounter {
  uid: string;
  name: string;
  role: string;
  avatarId: 'scout' | 'botanist' | 'courier' | 'inspector' | 'engineer';
  greeting: string;
  haggleUsed: boolean;
  haggleResult?: 'success' | 'fail';
  offers: VisitorOffer[];
}

export interface DaySummary {
  day: number;
  shiftId: MealShiftId;
  ordersServed: number;
  ordersMissed: number;
  perfectCount: number;
  targetOrders: number;
  fixedStipend: number;
  dishRevenue: number;
  tipsRevenue: number;
  eventBonusRevenue: number;
  rentPaid: number;
  repGained: number;
  netCashDelta: number;
}

export type GamePhase = 'PREP' | 'SERVICE' | 'SUMMARY' | 'AFTER_HOURS';

export interface SelectionState {
  boardId: string;
  uids: string[];
}

export interface ContextMenuState {
  x: number;
  y: number;
  kind: 'item' | 'grid';
  boardId: string;
  item?: GridItemInstance;
}

export interface EquippedToolState {
  boardId: string;
  itemUid: string;
  defId: string;
}

export interface HoverInspectInfo {
  kind: 'item' | 'hydro' | 'offer';
  boardId?: string;
  item?: GridItemInstance;
  hydroItem?: HydroPlacedItem;
  hydroEval?: { quality: QualityTier; yieldCount: number; water: number; light: number; nutrient: number };
  offer?: VisitorOffer;
  clientX: number;
  clientY: number;
}

export interface MarqueeRect {
  boardId: string;
  startX: number;
  startY: number;
  curX: number;
  curY: number;
}

export interface GroupDragEntry {
  item: GridItemInstance;
  relX: number;
  relY: number;
}

export interface DragPayload {
  source:
    | 'storage'
    | 'workbench'
    | 'container'
    | 'vendor'
    | 'wash'
    | 'chop'
    | 'wok_ready'
    | 'hydro_palette'
    | 'hydro_grid';
  sourceContainerUid?: string;
  vendorBuyPrice?: number;
  vendorOfferUid?: string;
  vendorQuality?: QualityTier;
  item?: GridItemInstance;
  groupEntries?: GroupDragEntry[];
  groupWidth?: number;
  groupHeight?: number;
  sourceWokUid?: string;
  hydroModuleId?: string;
  hydroUid?: string;
  rotation: 0 | 1 | 2 | 3;
  pointerX: number;
  pointerY: number;
}
