"use strict";
/* 奥数法师 · 规则引擎。不碰页面，状态全是普通数据，可以整体复制（界面预览和模拟对局都靠 clone）。 */

// ── 数字：每一位带数位状态。f 游离，s 固化，c 铭刻 ──
function mageNum(text, kind = "foe") {
  let source = String(text);
  const carved = source.endsWith("!");
  if (carved) source = source.slice(0, -1);
  const d = [], k = [];
  for (let i = 0; i < source.length; i += 1) {
    if (source[i] === "[") { d.push(Number(source[i + 1])); k.push("f"); i += 2; }
    // 圆括号 = 明说这一位是固化位（能被解锁），用在牌面的十位上："(2)[4]"
    else if (source[i] === "(") { d.push(Number(source[i + 1])); k.push("u"); i += 2; }
    else { d.push(Number(source[i])); k.push(carved ? "c" : "s"); }
  }
  // 玩家牌面：不带括号的十位（及更高位）一律铭刻
  if (kind === "card") for (let i = 0; i < k.length - 1; i += 1) if (k[i] === "s") k[i] = "c";
  return { d, k: k.map(ink => (ink === "u" ? "s" : ink)) };
}
const mageVal = num => num.d.reduce((sum, digit) => sum * 10 + digit, 0);
function mageSetVal(num, value, extra = "c") {
  const digits = String(Math.max(0, Math.round(value))).split("").map(Number);
  const inks = digits.map((_, i) => num.k[num.k.length - (digits.length - i)] ?? extra);
  num.d = digits;
  num.k = inks;
  return num;
}
// 近战敌人每回合朝你走几格（不写就是 2）
const mageMeleeSpeed = spec => spec.speed ?? 2;
// 近战敌人的手长：离你几格以内打得到（不写就是 1，手长的是 2）
const mageMeleeReach = spec => spec.reach ?? 1;
// 魔力运转 ＋－× 的得数，一定拆成 [十位, 个位] 两个数
// 解锁规则：从个位往高位数，每解锁一次，打开最低的一个还锁着的固化位（已经是游离的跳过，铭刻位永远解不开）。
// inks 是一个数每一位的墨，onesFirst = 个位排在最前（敌人生命），否则按书写顺序（牌和意图）；level = 一共解锁了几次。
function mageOpenInk(inks, at, level, onesFirst) {
  const ink = inks[at] ?? "s";
  if (ink !== "s" || level <= 0) return ink;
  let below = 0;
  if (onesFirst) { for (let i = 0; i < at; i += 1) if ((inks[i] ?? "s") === "s") below += 1; }
  else for (let i = at + 1; i < inks.length; i += 1) if (inks[i] === "s") below += 1;
  return below < level ? "f" : "s";
}
// 数位记号统一成存附魔用的键（p:hp 和 p:hp:0 是同一位）
// 这几张牌只收一位数的符石（魔力运转也是）
const mageSmallOnly = new Set(["meld", "splice"]);
// v0.35：这些魔力运转拿来算的数可以是符石，也可以是任意能编辑的数字（汇聚只算符石）
const mageAnyOps = def => def.type === "glyph" && ["add", "sub", "mul", "div", "eq", "comp", "sq"].includes(def.p.op);
// 模拟对照用：any 现在的规则；old 第一个数必须是符石、第二个数只有 ＋－× 能选数字（v0.34）；tok 只能选符石
let mageOpsRule = "any";
function mageOpsAllowed(def, ops) {
  if (mageOpsRule === "any") return true;
  const refs = ops.filter(item => item.ref != null).length;
  if (mageOpsRule === "tok") return refs === 0;
  return refs === 0 || (refs === 1 && ops[0].ref == null && ["add", "sub", "mul"].includes(def.p.op));
}
// 模拟专用（opts.removal 含 "event"）：每个奇遇末尾多出来的这个选项
const mageSimEventRemove = { label: "割舍一张牌", sim: true, fx: [["hp", -6], ["pick", "remove"]] };
// 随机给的魔力运转从这里挑（即兴运转、运转储备、运转之书、连环运转）
const mageGlyphPool = () => Object.keys(mageCards).filter(key => mageCards[key].type === "glyph" && !mageCards[key].off);
const mageStatName = stat => ({ hp: "你的生命", max: "你的生命上限", gold: "你的金币" })[stat] ?? stat;
const mageMarkKey = ref => { const text = String(ref); return /^p:[a-z]+$/.test(text) ? text + ":0" : text; };
const mageGlyphResult = (op, x, y) => op === "add" ? x + y : op === "sub" ? Math.abs(x - y) : x * y;
// ＋－× 的得数按实际位数拆开（v0.31）：3 ＋ 4 只出一个 7，4 ＋ 6 才出 1 和 0。返回一个或两个数
function magePairOf(op, x, y) {
  const result = mageGlyphResult(op, x, y);
  return result < 10 ? [result] : [Math.floor(result / 10), result % 10];
}

const mageDefCache = {};
const mageEffectListeners = new WeakMap();
function mageDef(card) {
  const cacheKey = card.key + (card.up ? "+" : "");
  if (mageDefCache[cacheKey]) return mageDefCache[cacheKey];
  const base = mageCards[card.key];
  const def = { ...base, key: card.key, n: { ...base.n }, p: { ...base.p } };
  if (card.up && base.up) {
    const { n, p, ...rest } = base.up;
    Object.assign(def, rest);
    Object.assign(def.n, n);
    Object.assign(def.p, p);
  }
  delete def.up;
  return (mageDefCache[cacheKey] = def);
}

class MageRun {
  constructor(seed = Math.floor(Math.random() * 2147483647)) {
    this.seed = seed | 0;
    this.maxHealth = 75;
    this.health = 75;
    this.gold = 20;
    this.nextId = 1;
    this.deck = mageStarterDeck.map(key => ({ id: this.nextId++, key, up: false }));
    // 符石流转（试验规则）：这一局用不用，开局时定下来
    this.flow = Boolean(mageFlow);
    this.reserve = [...(this.flow ? mageFlowReserve : mageStarterReserve)];
    this.at = 0;   // 你站的格子：地面 1 左边那一格。奥数法师不会动；以后会位移的角色改这个值
    this.relics = [...mageStartRelics];
    this.relicUsed = {};
    this.floor = -1;
    this.path = [];
    this.status = "map";
    this.room = null;
    this.message = "";
    this.notes = [];
    this.stats = { casts: 0, swaps: 0, turns: 0, glyphs: 0, pairs: 0, tens: 0, overflow: 0, hurt: 0, fights: [] };
    // 路线（v0.37）：开局时定下来存进这一局（存档里带着），层起点由路线推出（首领站结束一层）。模拟换路线时 mageSimRun 改这两项
    this.route = mageRoute;
    this.actStarts = mageActStartsOf(this.route);
    this.enter("gate");
  }

  // ── 随机 ──
  rand() {
    this.seed = (this.seed + 0x6D2B79F5) | 0;
    let t = this.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  pick(list) { return list[Math.floor(this.rand() * list.length)]; }
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.rand() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  note(text) { this.notes.push(text); }

  clone() {
    const copy = Object.create(MageRun.prototype);
    for (const key of Object.keys(this)) {
      const value = this[key];
      copy[key] = value && typeof value === "object" && !MageRun.shared.has(key) ? JSON.parse(JSON.stringify(value)) : value;
    }
    copy.notes = [];
    copy.stats = { ...this.stats, fights: [] };
    // 复制品（界面预览、机器人推演）：牌组这些是和真身共用的，复制品不许往里写（见 fresh 里的魔刃淬炼）
    copy.ghost = true;
    return copy;
  }

  // ── 路线 ──
  // 这一局的路线 run.route 和层起点 run.actStarts（开局存下，v0.37）。没存的老存档在 restore 里补（第 0 站的改走新路线，别的走 v0.36 路线）。
  // 模拟换路线（opts.route）也是改这两项；run.sim 只管奖励、额外删牌这些（mage-bot.js 的 mageSimRules）。
  // 层边界一律按 actStarts：敌人倍率、奖励概率、进 10 每层的开局累计值、圣所删牌、首领判断……都走 actOf，不写死每层几站
  routeList() { return this.route ?? mageRouteV036; }
  // 每层从第几站开始（0 起算），最后多一项 = 路线总长
  actStartList() { return this.actStarts ?? mageActStartsOf(this.routeList()); }
  actOf(floor = this.floor) { return mageActOf(floor, this.actStartList()); }
  // 第 act 层从第几站开始（act = 层数时是路线总长）
  actStart(act) { return this.actStartList()[act] ?? this.routeList().length; }
  // 路线上写 "fight" 的站（正式路线每层两个，模拟加站也用）：到了才抽是哪一场。
  // 从本层路线上的普通遭遇里抽（不算开场那一站、精英、首领），按优先级挑（复核 v0.37）：
  //   ① 这一层没进过、本层后面的站也不会出现的 → ② 没进过、但不是后面某站唯一选项的（只占掉后面一站的一个选项）→ ③ 没进过的 → ④ 都进过了才重复。
  // 不然“战斗”站抽中后面只有它一个选项的站（二层熔炉间、三层裂隙边缘），到那站只能重打。每次只掷一次骰（pick），和以前一样
  drawFight(act = this.actOf(this.floor + 1)) {
    const from = this.actStart(act), end = this.actStart(act + 1);
    const pool = [...new Set(this.routeList().slice(from + 1, end).flat())]
      .filter(room => mageEncounters[room] && !mageEncounters[room].elite && !mageEncounters[room].boss);
    const met = this.path.slice(from);
    const later = this.routeList().slice(Math.max(from, this.floor + 2), end);
    const fresh = pool.filter(room => !met.includes(room));
    const unseen = fresh.filter(room => !later.some(stop => stop.includes(room)));
    const spare = fresh.filter(room => !later.some(stop => stop.every(other => other === room)));
    return this.pick(unseen.length ? unseen : spare.length ? spare : fresh.length ? fresh : pool.length ? pool : ["gate"]);
  }
  enter(room) {
    if (this.status !== "map" || !this.routeList()[this.floor + 1]?.includes(room)) return false;
    if (room === "fight") room = this.drawFight();
    this.floor += 1;
    this.path.push(room);
    this.room = room;
    this.message = "";
    if (mageEncounters[room]) this.startBattle();
    else {
      this.status = room;
      if (room === "shop") {
        this.stock = this.rollCards(5, "shop").map(card => ({ ...card, price: Math.round((magePrices[mageCardTier(card.key)] + Math.floor(this.rand() * 3) - 1) * (card.up ? mageUpMarkup : 1)), sold: false }));
        this.removed = false;
        this.wares = this.rollRelics(2, "common", "shop").map(key => ({ key, price: mageRelicPrices[mageRelics[key].tier] + Math.floor(this.rand() * 5) - 2, sold: false }));
        this.charms = this.rollEnchants(2, "shop").map(key => ({ key, price: mageEnchantPrices[mageEnchants[key].tier] + Math.floor(this.rand() * 3) - 1, sold: false }));
        // 符石的合成 / 删除服务（v0.37）：每家店各一次
        this.composed = false;
        this.trimmed = false;
      }
      if (room === "event") this.event = this.rollEvent();
      // 圣所（v0.37）：移除一张牌 / 打磨符石 / 删一颗符石 / 什么都不做，见 shrineWhy。used：这一站选了哪一项
      if (room === "shrine") this.shrine = { used: null };
    }
    return true;
  }

  // ── 遗物 ──
  has(key) { return this.relics.includes(key); }
  rv(key) { return this.relicVal?.[key] ?? mageRelics[key].v; }
  // table：按 mageRelicOdds 里的评级概率抽（精英掉落、商店）；不给就在这个池子里平均抽（首领遗物）
  rollRelics(count, pool, table) {
    const left = Object.keys(mageRelics).filter(key => mageRelics[key].pool === pool && !this.has(key));
    const out = [];
    while (out.length < count && left.length) {
      let options = left;
      if (table) {
        let roll = this.rand() * 100, tier = "common";
        for (const [name, weight] of Object.entries(mageRelicOdds[table])) { if (roll < weight) { tier = name; break; } roll -= weight; }
        // 这个评级的已经拿光了，就从剩下的里随便抽
        const same = left.filter(key => mageRelics[key].tier === tier);
        if (same.length) options = same;
      }
      const key = this.pick(options);
      out.push(key);
      left.splice(left.indexOf(key), 1);
    }
    return out;
  }
  // 移除一张牌的价格：每移除过一次涨一档
  removePrice() { return magePrices.remove + mageRemoveStep * (this.removals ?? 0); }
  gainRelic(key) {
    if (!mageRelics[key] || this.has(key)) return false;
    this.relics = [...this.relics, key];
    return true;
  }
  buyRelic(index) {
    const item = this.wares?.[index];
    if (this.status !== "shop" || !item || item.sold || this.gold < item.price) return false;
    this.gold -= item.price;
    item.sold = true;
    return this.gainRelic(item.key);
  }
  // ── 附魔 ──
  // 按 mageEnchantOdds 里的评级概率抽几种不重复的附魔；只在奇遇里出的（only）不进这个池子
  rollEnchants(count, table) {
    const left = Object.keys(mageEnchants).filter(key => !mageEnchants[key].only);
    const out = [];
    while (out.length < count && left.length) {
      let roll = this.rand() * 100, tier = "common";
      for (const [name, weight] of Object.entries(mageEnchantOdds[table])) { if (roll < weight) { tier = name; break; } roll -= weight; }
      const same = left.filter(key => mageEnchants[key].tier === tier);
      const key = this.pick(same.length ? same : left);
      out.push(key);
      left.splice(left.indexOf(key), 1);
    }
    return out;
  }
  // 把一种附魔刻到储备里第 index 颗符石上，顶掉原来的。reserve 和复制品共用，所以整个换一份新的
  enchant(key, index) {
    if (!mageEnchants[key] || !(index >= 0 && index < this.reserve.length)) return false;
    this.reserve = this.reserve.map((stone, i) => (i === index ? { v: mageStoneV(stone), e: key } : stone));
    return true;
  }
  // 商店的附魔服务
  buyCharm(index, stone) {
    const item = this.charms?.[index];
    if (this.status !== "shop" || !item || item.sold || this.gold < item.price || !this.enchant(item.key, stone)) return false;
    this.gold -= item.price;
    item.sold = true;
    return true;
  }
  // 打赢精英送的那一次附魔：挑一颗符石刻上去；stone 传 null = 不要
  placeGift(stone) {
    if (this.status !== "reward" || !this.gift) return false;
    if (stone != null && !this.enchant(this.gift, stone)) return false;
    this.gift = null;
    return true;
  }
  // 奇遇给的附魔
  eventEnchant(stone) {
    const event = this.event;
    if (this.status !== "event" || event?.pick !== "enchant" || !this.enchant(event.charm, stone)) return false;
    event.log = [...event.log, "符石 " + mageStoneV(this.reserve[stone]) + " 刻上了“" + mageEnchants[event.charm].name + "”。"];
    event.pick = null;
    event.done = true;
    return true;
  }

  // ── 符石编辑（v0.37）：合成、删除、打磨。数值都在 mageStoneEdit。reserve 和复制品共用，所以每次都整个换一份新的；不重新排序 ──
  stoneAt(index) { return Number.isInteger(index) && index >= 0 && index < this.reserve.length; }
  // 储备还能不能再少一颗（合成、删除都会少一颗）
  canShrink() { return this.reserve.length > mageStoneEdit.min; }
  // 商店服务的价格：合成按在商店合成过几次涨，删除按删过几颗涨（和删牌分开）
  composePrice() { return mageStoneEdit.compose + mageStoneEdit.composeStep * (this.composes ?? 0); }
  trimPrice() { return mageStoneEdit.trim + mageStoneEdit.trimStep * (this.trims ?? 0); }
  // 第 a、b 颗合成的得数：op "add" 只在和 ≤ 9 时能用，"sub" 是大减小。合不了返回 null
  composeValue(a, b, op) {
    if (a === b || !this.stoneAt(a) || !this.stoneAt(b)) return null;
    const x = mageStoneV(this.reserve[a]), y = mageStoneV(this.reserve[b]);
    if (op === "add") return x + y <= 9 ? x + y : null;
    return op === "sub" ? Math.abs(x - y) : null;
  }
  // 合成：新符石放在 a 的位置，b 拿走。只有一颗有附魔就留它的；两颗都有时 keep 给 a 或 b，留那一颗的附魔
  composeStones(a, b, op, keep = null) {
    const value = this.composeValue(a, b, op);
    if (value == null || !this.canShrink()) return false;
    const [ea, eb] = [mageStoneE(this.reserve[a]), mageStoneE(this.reserve[b])];
    if (ea && eb && keep !== a && keep !== b) return false;
    const e = ea && eb ? (keep === b ? eb : ea) : ea ?? eb;
    const made = e ? { v: value, e } : value;
    this.reserve = this.reserve.flatMap((stone, i) => (i === a ? [made] : i === b ? [] : [stone]));
    return true;
  }
  // 商店的合成服务
  buyCompose(a, b, op, keep = null) {
    const price = this.composePrice();
    if (this.status !== "shop" || this.composed || this.gold < price || !this.composeStones(a, b, op, keep)) return false;
    this.gold -= price;
    this.composes = (this.composes ?? 0) + 1;
    this.composed = true;
    return true;
  }
  // 商店的删除服务
  buyTrim(index) {
    const price = this.trimPrice();
    if (this.status !== "shop" || this.trimmed || this.gold < price || !this.canShrink() || !this.stoneAt(index)) return false;
    this.reserve = this.reserve.filter((_, i) => i !== index);
    this.gold -= price;
    this.trims = (this.trims ?? 0) + 1;
    this.trimmed = true;
    return true;
  }
  // 奇遇给的合成（炼金坩埚）
  eventCompose(a, b, op, keep = null) {
    const event = this.event;
    if (this.status !== "event" || event?.pick !== "compose") return false;
    const [x, y, value] = [a, b].map(i => (this.stoneAt(i) ? mageStoneV(this.reserve[i]) : null)).concat(this.composeValue(a, b, op));
    if (!this.composeStones(a, b, op, keep)) return false;
    event.log = [...event.log, "符石 " + x + " 和 " + y + " 熔成了一颗 " + value + "。"];
    event.pick = null;
    event.done = true;
    return true;
  }
  /* 打磨：一颗符石 ±1~mageStoneEdit.polish，结果在 0~9，附魔留着。可复用的流程（精英奖励在用，圣所之类的新入口照着接）：
     startPolish(颗数, 来源) 开一轮 → polishStone(第几颗, 变化) 每次磨一颗，同一轮不能磨同一颗 → 磨够了自动结束，或 endPolish() 提前收手。
     this.polish = { left 还能磨几颗, done 这一轮磨过的位置, from 来源 }；不为空时界面显示打磨的弹窗。claim / leave 会把没磨完的作废 */
  startPolish(count, from = null) {
    if (!(count > 0) || !this.reserve.length) return false;
    this.polish = { left: Math.min(count, this.reserve.length), done: [], from };
    return true;
  }
  // 这颗符石这一轮能怎么磨：可用的变化量（−3~+3，去掉 0 和磨出 0~9 以外的）
  polishDeltas(index) {
    if (!this.polish || this.polish.left <= 0 || this.polish.done.includes(index) || !this.stoneAt(index)) return [];
    const value = mageStoneV(this.reserve[index]), step = mageStoneEdit.polish, out = [];
    for (let delta = -step; delta <= step; delta += 1) if (delta && value + delta >= 0 && value + delta <= 9) out.push(delta);
    return out;
  }
  polishStone(index, delta) {
    if (!this.polishDeltas(index).includes(delta)) return false;
    const stone = this.reserve[index], value = mageStoneV(stone) + delta, e = mageStoneE(stone);
    this.reserve = this.reserve.map((item, i) => (i === index ? (e ? { v: value, e } : value) : item));
    const left = this.polish.left - 1;
    this.polish = left > 0 ? { ...this.polish, left, done: [...this.polish.done, index] } : null;
    return true;
  }
  endPolish() {
    if (!this.polish) return false;
    this.polish = null;
    return true;
  }
  // 精英奖励的二选一：不要附魔，改成打磨 mageStoneEdit.elitePolish 颗
  giftPolish() {
    // 先开打磨、开成了再放弃附魔（储备是空的就开不成，附魔留着）
    if (this.status !== "reward" || !this.gift || this.polish || !this.startPolish(mageStoneEdit.elitePolish, "elite")) return false;
    this.gift = null;
    return true;
  }

  // 打倒首领后三选一
  takeBoon(index) {
    if (this.status !== "boon") return false;
    if (index != null) {
      const key = this.boons?.[index];
      if (!key) return false;
      this.gainRelic(key);
    }
    this.boons = [];
    this.status = "reward";
    return true;
  }

  // ── 奇遇 ──
  rollEvent() {
    const act = this.actOf();
    const seen = this.seen ?? [];
    const open = Object.keys(mageEvents).filter(key => (mageEvents[key].from ?? 0) <= act);
    const fresh = open.filter(key => !seen.includes(key));
    const key = this.pick(fresh.length ? fresh : open);
    this.seen = [...seen, key];
    return { key, log: [], tries: 0, pick: null, done: false, loot: null };
  }
  eventNum(value) { return Array.isArray(value) ? value[Math.min(value.length - 1, this.actOf())] : value; }
  // 这个奇遇的选项。模拟开了 opts.removal 里的 "event"：每个奇遇末尾多一个"失去一点生命，移除一张牌"
  eventDefs() {
    const list = mageEvents[this.event.key].options;
    return this.sim?.removal?.includes("event") ? [...list, mageSimEventRemove] : list;
  }
  // 十位和个位对调：37 → 73，128 → 182，7（07）→ 70
  flipOf(value) {
    const tail = value % 100;
    return value - tail + (tail % 10) * 10 + Math.floor(tail / 10);
  }
  // 不高于 value 的最近双连（和战斗里"双连"的判定用同一个函数）
  rollTier(tier) {
    const left = Object.keys(mageRelics).filter(key => mageRelics[key].pool === "common" && !this.has(key));
    const same = left.filter(key => mageRelics[key].tier === tier);
    return same.length ? this.pick(same) : left.length ? this.pick(left) : null;
  }
  // 一条效果：按现在的数算好的说明，以及现在付不付得起
  eventOp([kind, a, b, c]) {
    const n = this.eventNum(a);
    switch (kind) {
      case "hp": return { ok: this.health > -n, text: "失去 " + -n + " 点生命" };
      case "heal": return { ok: true, text: "回复 " + n + " 点生命" };
      case "max": return n > 0 ? { ok: true, text: "生命上限 +" + n } : { ok: this.maxHealth + n >= 30, text: "生命上限 −" + -n };
      case "gold": return n > 0 ? { ok: true, text: "获得 " + n + " 金币" } : { ok: this.gold >= -n, text: "付 " + -n + " 金币" };
      case "allgold": return { ok: this.gold >= n, text: "交出全部金币（现在 " + this.gold + "，至少要有 " + n + "）" };
      case "flip": {
        const now = a === "hp" ? this.health : this.gold;
        const raw = this.flipOf(now);
        const next = a === "hp" ? Math.min(this.maxHealth, raw) : raw;
        return { ok: next !== now, text: (a === "hp" ? "生命" : "金币") + "的十位和个位对调：" + now + " → " + next + (raw > next ? "（" + raw + " 超过上限）" : "") };
      }
      case "relic": return { ok: true, text: "获得一件" + mageRelicTierName[a] + "遗物" };
      case "card": return { ok: true, text: "获得一张" + (b ? "已升级的" : "") + "随机" + mageRarityName[a] + "牌" };
      case "upgrade": return { ok: this.deck.some(card => this.canUpgrade(card)), text: "随机升级 " + n + " 张牌" };
      case "enchant": return { ok: this.reserve.length > 0, text: (a ? "得到附魔“" + mageEnchants[a].name + "”" : "得到一种随机附魔") + "，挑一颗符石刻上去" };
      case "compose": return { ok: this.canShrink(), text: this.canShrink() ? "挑两颗符石合成一颗（＋ 或 －）" : "挑两颗符石合成一颗（储备只剩 " + this.reserve.length + " 颗，不能再少）" };
      case "pick": return { ok: a === "upgrade" ? this.deck.some(card => this.canUpgrade(card)) : a !== "remove" || this.deck.length > 5,
        text: { upgrade: "选一张牌升级", remove: "选一张牌移除", copy: "选一张牌，复制一份加入牌组" }[a] };
      case "bet": return { ok: this.gold >= n, text: "押 " + n + " 金币，掷一个 1~9 的骰子：掷出的数比你生命的个位（现在是 " + this.health % 10 + "）大，就拿回 " +
        this.eventNum(b) + " 金币。九面里 " + (9 - this.health % 10) + " 面赢" };
      case "curse": return { ok: true, text: "牌组里加入诅咒牌“" + mageCards[a].name + "”" };
      case "uncurse": {
        const count = this.deck.filter(card => mageCards[card.key].type === "curse").length;
        return { ok: count > 0, text: "移除牌组里所有的诅咒牌（现在有 " + count + " 张）" };
      }
      case "halfgold": { const pay = Math.floor(this.gold / 2); return { ok: true, text: "交出一半金币：" + this.gold + " → " + (this.gold - pay) }; }
      case "fight": {
        const foe = mageEncounters[this.eventNum(a)];
        return { ok: true, text: "和" + foe.name + "打一场" + (foe.elite ? "精英战。赢了得 " + foe.gold + " 金币、一件遗物，再挑一张牌" : "。赢了得 " + foe.gold + " 金币，再挑一张牌") };
      }
      case "sneak": {
        const foe = mageEncounters[this.eventNum(c)];
        return { ok: true, text: "拿走 " + n + " 金币。有 " + Math.min(100, b * (this.event.tries + 1)) + "% 的机会吵醒它，那就得和" + foe.name +
          "打一场精英战（赢了照样有 " + foe.gold + " 金币和一件遗物）。每撬一次，吵醒的机会 +" + b + "%" };
      }
      case "eat": {
        const scale = this.eventNum(mageEaterScale);
        return { ok: this.gold >= mageEaterMin, text: "打一场：吞金兽的生命是你现在金币的 " + scale + " 倍（" + this.gold + " 金币 → " + Math.round(this.gold * scale) +
          " 点生命）。赢了金币翻倍（+" + this.gold + "），再挑一张牌。至少要有 " + mageEaterMin + " 金币" };
      }
      case "grab": return { ok: this.health > b, text: "拿走 " + n + " 金币。有 " + Math.min(100, c * (this.event.tries + 1)) + "% 的机会被咬：失去 " + b +
        " 点生命，这一把落空，箱子合上。每抓一次，被咬的机会 +" + c + "%" };
    }
    return { ok: false, text: "" };
  }
  eventOptions() {
    return this.eventDefs().map(option => {
      const parts = option.fx.map(op => this.eventOp(op));
      const seven = option.need === "seven";
      return { label: option.label, ok: (!seven || this.gold % 10 === 7) && parts.every(part => part.ok),
        text: (seven ? "需要金币的个位是 7（现在是 " + this.gold % 10 + "）。" : "") + parts.map(part => part.text).join("，") + "。" };
    });
  }
  chooseEvent(index) {
    const event = this.event;
    if (this.status !== "event" || event.done || event.pick) return false;
    const option = this.eventDefs()[index];
    if (!option || !this.eventOptions()[index].ok) return false;
    const log = [];
    let open = Boolean(option.again), fight = null;
    for (const [kind, a, b, c] of option.fx) {
      const n = this.eventNum(a);
      switch (kind) {
        case "hp": this.health += n; log.push("你失去了 " + -n + " 点生命。"); break;
        case "heal": {
          const before = this.health;
          this.health = Math.min(this.maxHealth, this.health + n);
          log.push("你回复了 " + (this.health - before) + " 点生命。");
          break;
        }
        case "max":
          this.maxHealth += n;
          this.health = Math.min(this.health, this.maxHealth);
          log.push("生命上限变成 " + this.maxHealth + "。");
          break;
        case "gold": this.gold += n; log.push(n > 0 ? "你得到 " + n + " 金币。" : "你付了 " + -n + " 金币。"); break;
        case "allgold": log.push("你交出了 " + this.gold + " 金币。"); this.gold = 0; break;
        case "flip": {
          const field = a === "hp" ? "health" : "gold";
          const before = this[field];
          this[field] = a === "hp" ? Math.min(this.maxHealth, this.flipOf(before)) : this.flipOf(before);
          log.push((a === "hp" ? "生命" : "金币") + "从 " + before + " 变成 " + this[field] + "。");
          break;
        }
        case "relic": {
          const key = this.rollTier(a);
          if (key) {
            this.gainRelic(key);
            event.loot = key;
            log.push("你得到" + mageRelicTierName[mageRelicTier(key)] + "遗物“" + mageRelics[key].name + "”：" + mageRelicText(key));
          } else {
            this.gold += 20;
            log.push("已经没有你没见过的遗物了，你得到 20 金币。");
          }
          break;
        }
        case "card": {
          const key = this.pick(Object.keys(mageCards).filter(name => mageCards[name].rarity === a && !mageCardOff(name)));
          const up = Boolean(b) && Boolean(mageCards[key].up);
          this.deck.push({ id: this.nextId++, key, up });
          log.push("你得到“" + mageCards[key].name + (up ? "+" : "") + "”。");
          break;
        }
        case "upgrade": {
          const chosen = this.shuffle(this.deck.filter(card => this.canUpgrade(card))).slice(0, n);
          for (const card of chosen) card.up = true;
          log.push("升级了：" + chosen.map(card => "“" + mageCards[card.key].name + "”").join("、") + "。");
          break;
        }
        case "pick": event.pick = a; break;
        case "compose": event.pick = "compose"; break;
        case "enchant":
          event.charm = a ?? this.rollEnchants(1, "shop")[0];
          event.pick = "enchant";
          log.push("附魔“" + mageEnchants[event.charm].name + "”：" + mageEnchants[event.charm].text);
          break;
        case "bet": {
          const prize = this.eventNum(b);
          const roll = 1 + Math.floor(this.rand() * 9);
          const won = roll > this.health % 10;
          this.gold += won ? prize - n : -n;
          log.push("骰子掷出 " + roll + "，你生命的个位是 " + this.health % 10 + "。" + (won ? "你赢了，拿回 " + prize + " 金币。" : "你输掉了 " + n + " 金币。"));
          break;
        }
        case "curse":
          this.deck.push({ id: this.nextId++, key: a, up: false });
          event.curse = a;
          log.push("诅咒牌“" + mageCards[a].name + "”进了你的牌组。");
          break;
        case "uncurse": {
          const gone = this.deck.filter(card => mageCards[card.key].type === "curse");
          for (const card of gone) this.deck.splice(this.deck.indexOf(card), 1);
          log.push("解掉了 " + gone.length + " 张诅咒牌：" + gone.map(card => "“" + mageCards[card.key].name + "”").join("、") + "。");
          break;
        }
        case "halfgold": {
          const pay = Math.floor(this.gold / 2);
          this.gold -= pay;
          log.push(pay ? "你交了 " + pay + " 金币。他们在账本上画了个勾，让开了路。" : "他们翻了翻你的空钱袋，骂骂咧咧地让开了路。");
          break;
        }
        case "fight": fight = { room: n }; break;
        case "sneak": {
          const risk = b * (event.tries + 1);
          event.tries += 1;
          if (this.rand() * 100 < risk) fight = { room: this.eventNum(c) };
          else { this.gold += n; log.push("你撬下一颗宝石，值 " + n + " 金币。它没有动。"); }
          break;
        }
        case "eat": fight = { room: n, eat: this.gold }; break;
        case "grab": {
          const risk = c * (event.tries + 1);
          event.tries += 1;
          if (this.rand() * 100 < risk) {
            this.health -= b;
            open = false;
            log.push("箱子咬了你一口，你失去 " + b + " 点生命。箱盖合上了。");
          } else {
            this.gold += n;
            log.push("你抓出 " + n + " 金币。");
          }
          break;
        }
      }
    }
    event.log = [...event.log, ...log];
    event.choice = option.label;
    event.done = Boolean(fight) || (!open && !event.pick);
    if (fight) this.eventFight(fight);
    return true;
  }
  // 奇遇里打起来：这一站从"奇遇"变成一场战斗，打赢了走正常的战利品流程
  eventFight({ room, eat }) {
    this.room = room;
    this.startBattle();
    if (eat) {
      // 吞金兽：生命 = 吞下去的金币 × 这一层的倍率，个位是游离位；赢了把这笔钱加倍拿回来
      const life = Math.round(eat * this.eventNum(mageEaterScale));
      const hp = mageNum(String(life).slice(0, -1) + "[" + String(life).slice(-1) + "]", "foe");
      const foe = this.foes[0];
      foe.hp = foe.maxHp = life;
      foe.hpInk = [...hp.k].reverse();
      this.bounty = eat;
    }
  }
  // 奇遇里答应的"挑一张牌"
  eventPick(id) {
    const event = this.event;
    const index = this.deck.findIndex(card => card.id === id);
    if (this.status !== "event" || !event?.pick || index < 0) return false;
    const card = this.deck[index];
    const name = "“" + mageCards[card.key].name + (card.up ? "+" : "") + "”";
    if (event.pick === "upgrade") {
      if (!this.canUpgrade(card)) return false;
      card.up = true;
      event.log = [...event.log, "升级了" + name + "。"];
    } else if (event.pick === "remove") {
      if (this.deck.length <= 5) return false;
      this.deck.splice(index, 1);
      event.log = [...event.log, "移除了" + name + "。"];
    } else {
      this.deck.push({ id: this.nextId++, key: card.key, up: card.up });
      event.log = [...event.log, "多了一张" + name + "。"];
    }
    event.pick = null;
    event.done = true;
    return true;
  }

  rollCards(count, table) {
    // 模拟的 opts.route = "fast"：二、三层普通战的稀有度概率另给（sim.odds.normal[层]）
    const odds = this.sim?.odds?.[table]?.[this.actOf()] ?? mageRewardOdds[table];
    const lean = this.lean();
    const glyphShare = this.deck.filter(card => mageCards[card.key]?.type === "glyph").length / Math.max(1, this.deck.length);
    const glyphTilt = glyphShare < mageGlyphDrop.low ? mageGlyphDrop.up : glyphShare > mageGlyphDrop.high ? mageGlyphDrop.down : 1;
    const out = [];
    while (out.length < count) {
      let roll = this.rand() * 100;
      let rarity = "common";
      for (const [name, weight] of Object.entries(odds)) { if (roll < weight) { rarity = name; break; } roll -= weight; }
      const options = Object.keys(mageCards).filter(key => mageCardTier(key) === rarity && !out.includes(key));
      if (!options.length) continue;
      // 同一稀有度里按牌组倾向加权挑一张
      // 魔力运转的掉率跟着牌组里的比例走：太少就多给，太多就少给
      const weights = options.map(key => this.affinityOf(key, lean) * (mageCards[key].type === "glyph" ? glyphTilt : 1));
      let spot = this.rand() * weights.reduce((sum, weight) => sum + weight, 0);
      let chosen = options.length - 1;
      for (let i = 0; i < options.length; i += 1) { spot -= weights[i]; if (spot < 0) { chosen = i; break; } }
      out.push(options[chosen]);
    }
    // 越往上层，奖励里直接出现升级牌的机会越大（稀有牌除外）
    const chance = mageUpChance[this.actOf()] ?? 0;
    return out.map(key => ({ key, up: chance > 0 && mageCards[key].rarity !== "rare" && Boolean(mageCards[key].up) && this.rand() < chance }));
  }

  // 牌组倾向：各体系在牌组里有几张（初始牌不算）
  lean() {
    const counts = {};
    for (const card of this.deck) {
      const def = mageCards[card.key];
      if (def.rarity !== "basic" && def.sys) counts[def.sys] = (counts[def.sys] ?? 0) + 1;
    }
    return counts;
  }
  affinityOf(key, counts = this.lean()) {
    return 1 + Math.min(mageAffinity.max, mageAffinity.per * (counts[mageCards[key].sys] ?? 0));
  }

  // swapOut（模拟专用，opts.route = "fast"）：精英 / 首领的牌奖励，拿牌时顺手移除这张初始牌
  claim(index, swapOut = null) {
    if (this.status !== "reward") return false;
    if (index != null) {
      const card = this.rewards[index];
      if (!card) return false;
      if (swapOut != null && !(this.simOffers?.includes("replace") && this.dropCard(swapOut, true))) return false;
      this.deck.push({ id: this.nextId++, key: card.key, up: card.up });
    }
    this.rewards = [];
    this.loot = null;
    this.gift = null;
    this.polish = null;   // 没磨完的打磨作废
    this.cut = null;      // 首领奖励的移除没用就作废
    if (this.sim) this.simOffers = [];
    this.status = "map";
    return true;
  }
  // 首领奖励的“移除一张牌”（v0.37）：打倒前两层的首领时给一次（this.cut = "boss"），挑牌之前用 cutCard，或 skipCut 不要。
  // 模拟里 opts.bossRemove = false 时不给（run.sim.bossRemove）
  cutCard(id) {
    if (this.status !== "reward" || this.cut !== "boss" || !this.dropCard(id)) return false;
    this.cut = null;
    return true;
  }
  skipCut() {
    if (this.status !== "reward" || !this.cut) return false;
    this.cut = null;
    return true;
  }
  // ── 模拟专用的额外删牌（opts.removal / opts.route，见 mage-bot.js 的 mageSimRun）──
  // 开局牌组里的那几张（编号就是 1~12）。升级过的也算
  isStarter(card) { return card.id <= mageStarterDeck.length; }
  // 免费移除一张：牌组至少留 5 张；starter = true 时只能移除初始牌
  dropCard(id, starter = false) {
    const index = this.deck.findIndex(card => card.id === id);
    if (index < 0 || this.deck.length <= 5 || (starter && !this.isStarter(this.deck[index]))) return false;
    this.deck.splice(index, 1);
    return true;
  }
  // 精英奖励页上多给的一次移除（channel："elite"；首领的那次 v0.37 起是正式规则，见 cutCard），领奖之前用
  rewardRemove(id, channel) {
    if (this.status !== "reward" || channel === "replace" || !this.simOffers?.includes(channel) || !this.dropCard(id)) return false;
    this.simOffers = this.simOffers.filter(item => item !== channel);
    return true;
  }
  // 休息处的第三个选项（opts.removal 含 "rest"）：移除一张牌，和回血、升级三选一
  restRemove(id) {
    if (this.status !== "rest" || !this.sim?.removal?.includes("rest") || !this.dropCard(id)) return false;
    return this.leave();
  }
  // ── 圣所（v0.37，站点 "shrine"）：四选一——移除一张牌 / 打磨 mageShrine.polish 颗符石 / 免费删 1 颗符石 / 什么都不做（leave）──
  // 删牌总量：每层在圣所最多移除一张（这一层已经在圣所移除过，后面的圣所这一项就灰掉），加上首领奖励的一次，每层额外最多 2 次。
  // 这一项做不了的原因（"" = 能做）：kind = "remove" | "polish" | "trim"
  shrineWhy(kind) {
    if (this.status !== "shrine") return "不在圣所";
    if (this.shrine?.used) return "已经选过了";
    if (kind === "remove") return (this.shrineCuts ?? []).includes(this.actOf()) ? "这一层已经在圣所移除过一张牌" : this.deck.length <= 5 ? "牌组只剩 " + this.deck.length + " 张" : "";
    if (kind === "trim") return this.canShrink() ? "" : "储备只剩 " + this.reserve.length + " 颗，不能再少";
    if (kind === "polish") return this.reserve.length ? "" : "没有符石";
    return "未知的选项";
  }
  shrineRemove(id) {
    if (this.shrineWhy("remove") || !this.dropCard(id)) return false;
    this.shrineCuts = [...(this.shrineCuts ?? []), this.actOf()];
    this.shrine = { ...this.shrine, used: "remove" };
    return this.leave();
  }
  // 打磨：开一轮（startPolish），磨完或收手后点“继续上路”（leave）
  shrinePolish() {
    if (this.shrineWhy("polish") || this.polish || !this.startPolish(mageShrine.polish, "shrine")) return false;
    this.shrine = { ...this.shrine, used: "polish" };
    return true;
  }
  // 删一颗符石：免费，不涨商店删除服务的价（trims 不变）；受储备下限 mageStoneEdit.min 限制
  shrineTrim(index) {
    if (this.shrineWhy("trim") || !this.stoneAt(index)) return false;
    this.reserve = this.reserve.filter((_, i) => i !== index);
    this.shrine = { ...this.shrine, used: "trim" };
    return this.leave();
  }
  buy(index) {
    const item = this.stock?.[index];
    if (this.status !== "shop" || !item || item.sold || this.gold < item.price) return false;
    this.gold -= item.price;
    item.sold = true;
    this.deck.push({ id: this.nextId++, key: item.key, up: item.up });
    return true;
  }
  removeCard(id) {
    if (this.status !== "shop" || this.removed || this.gold < this.removePrice() || this.deck.length <= 5) return false;
    const index = this.deck.findIndex(card => card.id === id);
    if (index < 0) return false;
    this.deck.splice(index, 1);
    this.gold -= this.removePrice();
    this.removals = (this.removals ?? 0) + 1;
    this.removed = true;
    return true;
  }
  heal() {
    if (this.status !== "rest") return false;
    this.health = Math.min(this.maxHealth, this.health + mageRestHeal);
    return this.leave();
  }
  canUpgrade(card) { return !card.up && Boolean(mageCards[card.key].up); }
  upgrade(id) {
    const card = this.deck.find(item => item.id === id);
    if (this.status !== "rest" || !card || !this.canUpgrade(card)) return false;
    card.up = true;
    return this.leave();
  }
  leave() {
    if (!["rest", "shop", "event", "shrine"].includes(this.status)) return false;
    // 奇遇里答应了要挑一张牌，挑完才能走；被拦住的事件（stay）要先选一个
    if (this.status === "event" && (this.event.pick || (mageEvents[this.event.key].stay && !this.event.done))) return false;
    this.polish = null;   // 没磨完的打磨作废
    this.status = "map";
    return true;
  }

  // ── 战斗开始 ──
  startBattle() {
    const encounter = mageEncounters[this.room];
    // 上一场的回合到此为止：开场布置（摸符石、遗物）不算进 10，startTurn 会换一个新的 turn
    if (this.turn) this.turn.ended = true;
    this.status = "battle";
    this.tiles = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    this.foes = encounter.foes.map((spec, id) => this.makeFoe(spec, id));
    this.round = 0;
    this.maxMana = 3;
    this.mana = 3;
    this.block = 0;
    this.npMax = 2;
    this.np = 2;
    this.barUsed = false;   // 法力 / 奥能栏：每场战斗只能换进去一个符石
    // 进 10 的累计值：每场战斗重新算。成长（v0.33）：每打倒过一个首领，开局就先有 mageCarryStart
    this.carry = mageCarryStart * this.actOf();
    this.tenReady = false;  // 整十律攒着的那一次翻倍
    this.hitMult = 1;
    this.amp = 0;
    this.ampTurn = 0;
    this.sealNext = 0;
    this.sealed = 0;
    this.drain = 0;
    this.powers = {};
    this.powerList = [];
    this.traps = [];
    this.tokens = [];
    this.relicVal = {};
    // marks：这场战斗里落在数位上的附魔（键是数位的记号）；burn：你身上的燃烧
    this.marks = {};
    this.burn = 0;
    // 矮人熔炉这场用过没有
    this.forged = false;
    // v0.35：空间置换打开的地面格、现实编辑 / 解除束缚解锁的自己的属性、上回合打了几张魔力运转、能量转换攒着的法力 / 奥能
    this.openTiles = [];
    this.statOpen = {};
    this.lastGlyphs = 0;
    this.manaSpent = 0;
    this.npSpent = 0;
    // 成长：每场战斗开始时永久 +1（最高 9）
    if (this.reserve.some(stone => mageStoneE(stone) === "grow" && mageStoneV(stone) < 9)) {
      this.reserve = this.reserve.map(stone => (mageStoneE(stone) === "grow" && mageStoneV(stone) < 9 ? { v: mageStoneV(stone) + 1, e: "grow" } : stone));
    }
    this.bag = this.shuffle([...this.reserve]);
    // 先机：这几颗放到最先摸的位置（从袋子末尾摸）
    this.bag = [...this.bag.filter(stone => mageStoneE(stone) !== "prime"), ...this.bag.filter(stone => mageStoneE(stone) === "prime")];
    // 归返：被牌用掉、下回合要回来的符石
    this.recalls = [];
    for (let i = 0; i < mageStartTokens; i += 1) this.drawToken();
    // 遗物：开场生效的那些
    if (this.has("pouch")) for (let i = 0; i < mageRelics.pouch.v; i += 1) this.drawToken();
    if (this.has("stone") && this.tokens.length) this.tokens.reduce((low, token) => (token.v < low.v ? token : low)).v = 9;
    if (this.has("prism") && this.tokens.length) this.gainToken(Math.max(...this.tokens.map(token => token.v)));
    if (this.has("sword")) this.amp += mageRelics.sword.v;
    if (this.has("heart")) this.maxMana += 1;
    if (this.has("hourglass")) this.npMax += 1;
    this.hand = [];
    this.discard = [];
    this.exhaust = [];
    // gain：魔刃淬炼这局攒下的伤害（v0.35），每场开打就带着
    const cards = this.shuffle(this.deck.map(card => this.resetCard({ id: card.id, key: card.key, up: card.up, perm: card.gain ?? 0 })));
    this.drawPile = [...cards.filter(card => !mageDef(card).innate), ...cards.filter(card => mageDef(card).innate)];
    this.battleStart = { health: this.health };
    this.notes = [];
    this.startTurn();
  }

  makeFoe(spec, id) {
    const hp = mageNum(spec.hp, "foe");
    // 每层的生命倍率（调难度用的总旋钮，平时是 1）
    const tune = mageActTune[this.actOf()] ?? 1;
    const life = Math.round(mageVal(hp) * tune * mageTest.hp);   // mageTest：测试用的极端难度
    const foe = { id, name: spec.name, skin: spec.skin, hp: life, maxHp: life, hpInk: [...hp.k].reverse(),
      pos: spec.path[0], bonus: 0, block: 0, scar: 0, burn: 0, peek: 0, num: null, tr: {} };
    for (const [name, value] of Object.entries(spec.traits ?? {})) {
      if (typeof value === "string") {
        const num = mageNum(value, "foe");
        foe.tr[name] = { v: mageVal(num), k: num.k[0], base: mageVal(num) };
      } else foe.tr[name] = name === "rebirth" ? Math.round(value * tune) : value;
    }
    return foe;
  }
  spec(foe) { return mageEncounters[this.room].foes[foe.id]; }
  act(foe) {
    const spec = this.spec(foe);
    const acts = foe.tr.reborn && spec.acts2 ? spec.acts2 : spec.acts;
    return acts[(this.round - 1) % acts.length];
  }
  // 重生：第一次被打倒时满血站起来，换一套行动
  rise(foe) {
    foe.hp = foe.maxHp = foe.tr.rebirth;
    delete foe.tr.rebirth;
    foe.tr.reborn = 1;
    foe.block = 0;
    foe.scar = 0;
    this.setIntent(foe);
    this.note(foe.name + "重生了。");
  }
  fall() {
    if (this.has("phoenix") && !this.relicUsed.phoenix) {
      this.relicUsed.phoenix = true;
      this.health = Math.ceil(this.maxHealth / 2);
      this.note("凤凰之羽燃尽，你带着 " + this.health + " 点生命站了起来。");
      return false;
    }
    this.status = "loss";
    this.message = "生命耗尽。";
    this.recordFight(false);
    return true;
  }

  resetCard(card) {
    const def = mageDef(card);
    card.n = {};
    if (def.cost !== undefined) card.n.cost = mageNum(def.cost, "cost");
    for (const [field, text] of Object.entries(def.n)) card.n[field] = mageNum(text, "card");
    if (card.perm) mageSetVal(card.n.power, mageVal(card.n.power) + card.perm);
    card.loose = false;
    card.lock = false;
    card.mult = 1;
    card.twice = 0;
    card.all = false;
    card.freshUsed = false;
    card.surge = null;
    card.boost = null;
    card.temp = null;
    card.freshRound = null;
    card.freshCount = 0;
    // v0.35：held 余辉结界给的保留；plus 分裂咒加的次数；lockAll 分裂咒锁住全部数字；keepAt 解除束缚给每个数解锁了几位；cut 流星雨降的费用
    card.held = false;
    card.plus = 0;
    card.lockAll = false;
    card.keepAt = null;
    card.cut = 0;
    card.reso = null;   // 魔力共鸣这回合加了多少（v0.37，回合结束减回去）
    card.fed = 0;   // 饥渴之刃（v0.37）：本场被替换了几次 = 多打几次
    card.backRound = null;   // 回旋飞刃（v0.37）：哪一回合回过手（每回合最多一次）
    return card;
  }
  // 魔力共鸣（v0.37）只管本回合：回合结束时把它加的数减回去，手里、弃牌堆、抽牌堆、消耗堆的牌都算（打出去的也还原）。
  // 这回合里被替换或运转改成别的值的数，reso 已经清掉了（加成随旧值一起没了），不动
  fadeResonance() {
    for (const card of [...this.hand, ...this.discard, ...this.drawPile, ...(this.exhaust ?? [])]) {
      if (!card?.reso) continue;
      for (const [field, add] of Object.entries(card.reso)) {
        const num = card.n?.[field];
        if (num && add) mageSetVal(num, Math.max(0, mageVal(num) - add));
      }
      card.reso = null;
    }
  }
  // 一场战斗里，牌面上被改过的数字一直保留（换符石、魔力运转、别的牌改的都算）：打出、弃掉、洗回抽牌堆都不变回来，下一场战斗才恢复。
  // 所以打出或回合结束时只清“这一回合”的临时状态。裂解的 ÷n / ×n（mult）和它锁住的伤害位（lock）跟着数字一起留整场。
  settle(card) {
    this.closeTens(card);
    card.boost = null;   // 进 10 加成跟到这张牌离手为止
    // 进位术、十全术式改的数只管这一回合：离手或回合结束时变回原来的数
    if (card.temp) { card.n[card.temp.field] = card.temp.num; card.temp = null; }
    card.loose = false;
    card.twice = 0;
    card.all = false;
    card.freshUsed = false;
    return card;
  }

  // ── 魔力潮涌（v0.28）──
  // 这回合是不是潮涌回合：有敌人的审判这回合就要落下，或者战斗拖进了魔力风暴
  stormOn() { return this.round >= (mageEncounters[this.room]?.boss ? mageStorm.boss : mageStorm.normal); }
  surging() { return mageSurge && (this.stormOn() || this.alive().some(foe => foe.tr.count && foe.tr.count.v <= 1)); }
  // 潮涌：一张手牌的伤害和护盾数字多出一个能换的十位。一位数前面多一个 0；本来就有十位的，十位变成游离位。
  // 这个十位只跟到这张牌离开你的手（打出或弃掉，见 settle）；保留在手里的牌会一直带着
  openTens(card) {
    const done = card.surge ?? {};
    for (const field of ["power", "block"]) {
      const num = card.n?.[field];
      if (done[field] || !num || (field === "power" && card.lock)) continue;
      if (num.d.length === 1) {
        num.d.unshift(0);
        num.k.unshift("f");
        this.shiftMarks("c:" + card.id + ":" + field + ":-1", 1);
        done[field] = { added: true };
      } else {
        const index = num.d.length - 2;
        if (num.k[index] !== "f") { done[field] = { index, ink: num.k[index], digit: num.d[index] }; num.k[index] = "f"; }
      }
    }
    card.surge = Object.keys(done).length ? done : null;
  }
  // keepUsed：只收回还没动过的十位，已经换进数字的留着
  closeTens(card, keepUsed = false) {
    if (!card.surge) return;
    for (const [field, info] of Object.entries(card.surge)) {
      if (keepUsed && info.used) continue;
      delete card.surge[field];
      const num = card.n?.[field];
      if (!num) continue;
      const prefix = "c:" + card.id + ":" + field + ":";
      if (info.added && num.d.length > 1) {
        num.d.shift();
        num.k.shift();
        // 数位上的附魔跟着往前挪一位，十位上的那个没了
        if (this.marks) {
          delete this.marks[prefix + 0];
          for (let index = 1; index <= num.d.length; index += 1) if (this.marks[prefix + index]) { this.marks[prefix + (index - 1)] = this.marks[prefix + index]; delete this.marks[prefix + index]; }
        }
      } else if (!info.added && num.d[info.index] !== undefined) {
        num.k[info.index] = info.ink;
        num.d[info.index] = info.digit;
        if (this.marks) delete this.marks[prefix + info.index];
      }
    }
    if (!Object.keys(card.surge).length) card.surge = null;
  }

  // ── 进 10（v0.31 起；v0.36 改成“新 0”总规则，见 mage-data.js 的 mageCarryStep 上面）──
  // 每进 10 一次，这场战斗就攒下 10 点成长（this.carry，跨回合保留到战斗结束）。
  // 按钮（useCarry）：把还没分的累计值按 10 点一份，逐份随机分给此刻手牌上可编辑的伤害 / 护盾数值，只管这一回合。
  // 加成记在 card.boost 上，和牌面上能换的基础数字分开。按过之后这回合再进 10，由玩家再按一次按钮来分。
  // 谁算进 10 由 noteZero / zeroHit / glyphZeros 决定，这里只管计数和“每当进 10”的顺带效果
  carryEvent() {
    if (this.status !== "battle" || !this.turn) return false;
    this.turn.zeros = (this.turn.zeros ?? 0) + 1;   // ?? 0：旧存档里没有这些数
    this.stats.zeros = (this.stats.zeros ?? 0) + 1;
    // mageCarryCombo：同一回合第 2 次起每次多攒这么多（默认 0，试验用）
    const gain = mageCarryStep + (this.turn.zeros > 1 ? mageCarryCombo : 0);
    this.carry = (this.carry ?? 0) + gain;
    this.note("零能爆发！本场累计 " + Math.floor(this.carry / mageCarryStep) + " 层零能" + (this.turn.carryDealt ? "，新增的 " + Math.floor(gain / mageCarryStep) + " 层可以再按零能涌动分出去。" : "。"));
    // “每当进 10”的牌。抽牌和回奥能的两张每回合只在第一次进 10 时触发
    // 认“角色特性”的遗物（黄铜星盘、回响指环、贤者冠冕）：每回合第一次
    this.traitEvent();
    // 十之法则：每回合第一次进 10，法力 +1
    if (this.powers.tenlaw && this.turn.zeros === 1) { this.fire("tenlaw"); this.note("十之法则：法力 +" + this.powers.tenlaw + "。"); this.setBar("mana", this.mana + this.powers.tenlaw); }
    // 整十律：下一张攻击牌伤害翻倍（攒着不叠加，用掉为止，可以留到下回合）
    if (this.powers.tenfold && !this.tenReady) { this.tenReady = true; this.note("整十律：你的下一张攻击牌伤害翻倍。"); }
    if (this.powers.zeroecho && !this.turn.echoed) { this.turn.echoed = true; this.fire("zeroecho"); this.draw(this.powers.zeroecho); }
    // 升级的零点回响：每次进 10 都回奥能（v0.35）
    if (this.powers.zeroNp) { this.note("零点回响：奥能 +" + this.powers.zeroNp + "。"); this.setBar("np", this.np + this.powers.zeroNp); }
    if (this.powers.nullsap && !this.turn.sapped) { this.turn.sapped = true; this.fire("nullsap"); this.setBar("np", this.np + this.powers.nullsap); }
    if (this.powers.hush) { this.fire("hush"); this.block += this.powers.hush; }
    if (this.powers.pulse) { this.fire("pulse"); for (const foe of this.alive()) this.hit(foe, this.powers.pulse, false, "pulse"); }
    return true;
  }
  // ── 新 0 的判定（v0.36）──
  // 只在你自己的回合里算：敌人的回合（endTurn 里的荆棘、伏印、燃烧……）、回合开始的布置都不算
  zeroLive() { return this.status === "battle" && Boolean(this.turn) && !this.turn.ended; }
  // 这个数字这回合已经进过 10 了（同一个数字每回合最多一次，mageCarryOncePerDigit）
  carried(key) { return mageCarryOncePerDigit && key != null && (this.turn?.carriedKeys ?? []).includes(key); }
  // 记一次进 10。key 是这个数字的身份（见 zeroInfo），null = 不用记（溢出的新符石）；text：进 10 之前先写的那句战报
  zeroHit(key, text) {
    if (!this.zeroLive()) return false;
    // 魔力运转正在往数字里写（glyph，v0.37）：写的途中顺带冒出来的新 0 先排队，等运转自己的进 10 记完再算
    if (this.zeroQueue) { this.zeroQueue.push([key, text]); return true; }
    if (this.carried(key)) return false;
    const keys = (this.turn.carriedKeys ??= []);
    if (key != null && !keys.includes(key)) keys.push(key);
    if (text) this.note(text);
    return this.carryEvent();
  }
  // 一个数字从 before 变成 after：改之前它能编辑（editable），个位原来不是 0、现在是 0，就进 10。打成负数的生命不算
  noteZero(key, before, after, editable, text) {
    if (!editable || !(after >= 0) || before % 10 === 0 || after % 10 !== 0) return false;
    return this.zeroHit(key, text);
  }
  /* 一个数位属于哪个数、是不是那个数的个位（进 10 判定和界面标红用）。ref 用 spot 的记号，符石用 k:符石。返回
     { key: 这个数的身份, ones: ref 是不是它的个位, value: 它现在的个位, editable: 它的个位现在能不能编辑 }。key 的写法：
     c:牌:字段 / a:敌人（意图）/ h:敌人（生命）/ t:敌人:特性 / g:格子 / r:遗物 / p:mana|np|hp|max|gold / k:符石 */
  zeroInfo(ref) {
    const [kind, a, b, c] = String(ref).split(":");
    if (kind === "c") {
      const card = this.hand.find(item => item.id === Number(a)), num = card?.n[b];
      if (!num) return null;
      const last = num.d.length - 1;
      return { key: "c:" + a + ":" + b, ones: c == null || Number(c) === last, value: num.d[last], editable: this.cardInk(card, b, last) === "f" };
    }
    if (kind === "a") {
      const foe = this.foe(Number(a));
      if (!foe?.num) return null;
      const last = foe.num.d.length - 1;
      return { key: "a:" + a, ones: b == null || Number(b) === last, value: foe.num.d[last], editable: this.intentInk(foe, last) === "f" };
    }
    if (kind === "h") {
      const foe = this.foe(Number(a));
      return foe ? { key: "h:" + a, ones: !Number(b ?? 0), value: foe.hp % 10, editable: this.hpInk(foe, 0) === "f" } : null;
    }
    if (kind === "t") {
      const trait = this.foe(Number(a))?.tr[b];
      return trait && typeof trait === "object" ? { key: "t:" + a + ":" + b, ones: true, value: trait.v % 10, editable: trait.k === "f" } : null;
    }
    if (kind === "g") return this.tiles?.[Number(a)] != null ? { key: "g:" + a, ones: true, value: this.tiles[Number(a)] % 10, editable: this.tileOpen(Number(a)) } : null;
    if (kind === "r") return this.has(a) ? { key: "r:" + a, ones: true, value: this.rv(a) % 10, editable: Boolean(this.powers?.artifice && mageRelics[a]?.tune) } : null;
    if (kind === "k") {
      const token = this.tokens?.find(item => item.id === Number(a));
      return token ? { key: "k:" + a, ones: true, value: token.v % 10, editable: true } : null;
    }
    if (kind === "p") {
      if (a === "mana" || a === "np") return { key: "p:" + a, ones: true, value: this[a] % 10, editable: Boolean(this.spot("p:" + a)) };
      const field = { hp: "health", max: "maxHealth", gold: "gold" }[a];
      return field ? { key: "p:" + a, ones: !Number(b ?? 0), value: this[field] % 10, editable: this.statLevel(a) > 0 } : null;
    }
    return null;
  }
  // 界面用：这个数位（spot 的记号，符石传 k:符石）是不是这回合已经进过 10 的那个个位（标红）
  carriedAt(ref) {
    const info = this.status === "battle" ? this.zeroInfo(ref) : null;
    return Boolean(info?.ones && (this.turn?.carriedKeys ?? []).includes(info.key));
  }
  // 法力 / 奥能改成 value（花掉、回复都走这里）：改之前能编辑（能量解构、升级的法力燃烧在手里……），个位新变成 0 就进 10
  setBar(which, value) {
    const before = this[which], open = Boolean(this.spot("p:" + which));
    this[which] = Math.max(0, value);
    this.noteZero("p:" + which, before, this[which], open, (which === "mana" ? "法力" : "奥能") + "变成了 " + this[which] + "。");
  }
  // 你的生命 / 生命上限 / 金币被牌或遗物的效果改了（before 是改之前的值）：这一位解锁着、个位新变成 0，就进 10
  selfZero(name, before) {
    const field = { hp: "health", max: "maxHealth", gold: "gold" }[name];
    this.noteZero("p:" + name, before, this[field], this.statLevel(name) > 0, mageStatName(name) + "变成了 " + this[field] + "。");
  }
  // 一张牌的一个数被效果改了（进位术、魔力共鸣、魔刃淬炼、共振飞弹……）：改之前个位能编辑、个位新变成 0，就进 10
  // open：改之前个位能不能编辑（不给就现在查，适合不改墨的改法）
  cardZero(card, field, before, open = null) {
    const num = card.n[field];
    if (!num) return false;
    const editable = open ?? this.cardInk(card, field, num.d.length - 1) === "f";
    return this.noteZero("c:" + card.id + ":" + field, before, mageVal(num), editable);
  }
  // 记一笔：这个能力这回合触发了几次（界面上的能力标签会写出来）
  fire(key) {
    if (!this.turn) return;
    this.turn.fired ??= {};
    this.turn.fired[key] = (this.turn.fired[key] ?? 0) + 1;
  }
  // 此刻能接进 10 加成的数值：手牌上可编辑（至少有一位能换）的伤害和护盾
  carryTargets() {
    const out = [];
    for (const card of this.hand) {
      if (mageDef(card).unplayable) continue;
      for (const field of ["power", "block"]) {
        const num = card.n?.[field];
        if (num && num.d.some((_, index) => this.cardInk(card, field, index) === "f")) out.push({ card, field });
      }
    }
    return out;
  }
  // 发 shares 份，每份随机落到一个合格的数值上（一张牌可以接到好几份）。返回一句说明，没有目标返回空串
  dealCarry(shares, distribution) {
    const targets = this.carryTargets();
    if (!targets.length) return "";
    const got = new Map();
    const give = pick => {
      pick.card.boost ??= {};
      pick.card.boost[pick.field] = (pick.card.boost[pick.field] ?? 0) + mageCarryStep;
      distribution?.push({ id: pick.card.id, field: pick.field, total: pick.card.boost[pick.field] });
      const key = pick.card.id + ":" + pick.field;
      got.set(key, { card: pick.card, field: pick.field, sum: (got.get(key)?.sum ?? 0) + mageCarryStep });
    };
    // 聚焦：这回合分出来的加成，一半（向上取整）或者全部先给选中的那张牌，剩下的照常随机
    let left = shares;
    const aim = this.turn.aim, mine = aim ? targets.find(item => item.card.id === aim.id) : null;
    if (mine) {
      const count = aim.all ? shares : Math.ceil(shares / 2);
      for (let i = 0; i < count; i += 1) give(mine);
      left -= count;
    }
    for (let i = 0; i < left; i += 1) give(targets[Math.floor(this.rand() * targets.length)]);
    // 拿到加成的每张牌都算“数字变大了”（共振飞弹）
    for (const card of new Set([...got.values()].map(item => item.card))) this.grew(card, 0, 1);
    return [...got.values()].map(item => mageDef(item.card).name + "的" + mageFields[item.field] + " +" + item.sum).join("，");
  }
  // 这回合还没分出去的能量：每回合开始时等于累计值，分掉多少少多少，这回合再进 10 就再多出一份
  carryLeft() { return this.status === "battle" && this.turn ? Math.max(0, (this.carry ?? 0) - (this.turn.carryDealt ?? 0)) : 0; }
  canCarry() { return this.carryLeft() >= mageCarryStep && this.carryTargets().length > 0; }
  // 按下进 10 按钮：不花任何东西，一回合可以按很多次，但每回合能分的总量就是累计值——每按一次把还没分的全部分掉。
  // 手里没有合格的牌时按不下去，留着等摸到牌再按
  useCarry(distribution) {
    if (!this.canCarry()) return false;
    this.notes = [];
    const left = this.carryLeft();
    const text = this.dealCarry(Math.floor(left / mageCarryStep), distribution);
    this.turn.carryDealt = (this.turn.carryDealt ?? 0) + Math.floor(left / mageCarryStep) * mageCarryStep;
    this.message = "零能涌动：" + text + "。只管这一回合；本场累计 " + Math.floor(this.carry / mageCarryStep) + " 层零能，下回合还能再分。";
    return true;
  }
  // 魔力潮涌里开出来的十位被动过没有：动过的记成 used（留在这张牌上）。潮涌关着（mageSurge）时没有十位可查
  syncTens() {
    if (this.status !== "battle" || !this.turn) return;
    for (const card of this.hand) {
      for (const [field, info] of Object.entries(card.surge ?? {})) {
        const num = card.n?.[field];
        if (info.used || !num) continue;
        const now = info.added ? num.d[0] : num.d[info.index];
        if (now !== (info.added ? 0 : info.digit)) info.used = true;
      }
    }
    if (!this.turn.surge) for (const card of this.hand) this.closeTens(card, true);
  }

  // ── 查询 ──
  alive() { return this.foes.filter(foe => foe.hp > 0); }
  foe(id) { return this.foes.find(foe => foe.id === id && foe.hp > 0); }
  nearest() {
    let best = null;
    for (const foe of this.foes) if (foe.hp > 0 && (!best || foe.pos < best.pos)) best = foe;
    return best;
  }
  indexesOf(label) {
    const out = [];
    this.tiles.forEach((value, index) => { if (value === label) out.push(index); });
    return out;
  }
  span(from, to) {
    const a = this.indexesOf(from), b = this.indexesOf(to);
    if (!a.length || !b.length) return [];
    const low = Math.min(...a, ...b), high = Math.max(...a, ...b);
    const out = [];
    for (let i = low; i <= high; i += 1) out.push(i);
    return out;
  }
  rangeOf(card) {
    if (card.n.target) {
      // v0.35：落点的每一位都是一个落点（陨石术 [3][4][5]）
      const spots = [...new Set(card.n.target.d.flatMap(label => this.indexesOf(label)))].sort((a, b) => a - b);
      // 升级过的陨石术：落点左右相邻的格子也算
      if (!mageDef(card).p.splash) return spots;
      return [...new Set(spots.flatMap(pos => [pos - 1, pos, pos + 1]))].filter(pos => pos >= 0 && pos <= 9);
    }
    if (card.n.from) return this.span(mageVal(card.n.from), mageVal(card.n.to));
    return [];
  }
  costOf(card) {
    const def = mageDef(card);
    let cost;
    if (def.costTens) {
      const num = card.n[def.costTens];
      cost = num.d.length > 1 ? num.d[num.d.length - 2] : 0;
    } else cost = mageVal(card.n.cost);
    if (card.key === "grand") cost = Math.max(0, cost - this.turn.glyphs);
    // 灵光一现：这回合进过 10 就不花法力
    if (card.key === "eureka" && this.turn?.zeros > 0) cost = 0;
    // 流星雨：每打出一次，这场战斗里费用 −1
    if (card.cut) cost = Math.max(0, cost - card.cut);
    return cost;
  }
  // plus：分裂咒加上的次数（v0.35）；fed：饥渴之刃被替换攒下的次数（v0.37）
  timesOf(card) { return (card.n.hits ? mageVal(card.n.hits) : 1) * card.mult + (card.plus ?? 0) + (card.fed ?? 0); }
  // 失衡：生命的个位不大于那个数时，这回合不行动
  stunned(foe) { return foe.tr.tilt != null && foe.hp > 0 && foe.hp % 10 <= foe.tr.tilt; }
  // 倒下之后还会站起来的：重生；不死（生命没被打到 mageUndyingFloor 或更低）
  rises(foe) { return Boolean(foe.tr.rebirth) || (Boolean(foe.tr.undying) && foe.hp > mageUndyingFloor); }
  // 法力 / 奥能现在能不能编辑：奥术源泉整场开着；能量解构、升级的法力燃烧只开这一回合
  // 升级的法力燃烧在手里时，法力也能编辑（v0.35）
  barOpen(which) {
    return Boolean(this.powers.wellspring || (which === "mana" ? this.turn?.manaOpen || this.hand?.some(card => mageDef(card).p.hold) : this.turn?.npOpen));
  }
  // 进位术、十全术式改哪个数：有伤害改伤害（被裂解锁住的不算），没有就改护盾
  numField(card) { return card.n.power && !card.lock ? "power" : card.n.block ? "block" : null; }
  // 要选一张手牌的牌：other 这张能不能选
  cardFits(card, other) {
    if (other === card) return false;
    switch (card.key) {
      case "carryup": {
        const field = this.numField(other);
        if (!field) return false;
        const num = other.n[field];
        return mageVal(num) % 10 !== 0 && this.cardInk(other, field, num.d.length - 1) === "f";
      }
      // 被分裂咒锁住全部数字的牌（lockAll）不能选
      case "tenform": return Boolean(this.numField(other)) && !other.lockAll;
      case "aimcarry": return this.carryTargets().some(item => item.card === other);
      default: return true;
    }
  }
  // 要选一张手里攻击牌的牌（need: atk——分裂咒、柴薪）：other 这张能不能选。柴薪要对调整个伤害，锁死的伤害（自己的或对方的）换不了
  atkFits(card, other) {
    if (!other || other === card || mageDef(other).type !== "attack" || !other.n?.power) return false;
    return card.key !== "kindle" || (!other.lock && !other.lockAll && !card.lock && !card.lockAll);
  }
  // 饥渴之刃（v0.37）：它的数字被替换一次（拿符石换、对调、柴薪），本场多打一次
  thirsty(card) {
    if (card?.key !== "thirst") return;
    card.fed = (card.fed ?? 0) + 1;
    this.note("饥渴之刃被替换，本场多打一次（共多 " + card.fed + " 次）。");
  }
  // 柴薪（v0.37）：两张攻击牌对调整个伤害数字（数位、墨色、数位上的附魔、魔力共鸣这回合加的、进位术那种只管本回合的原数都跟着数字走）。
  // 对调是替换：接手的牌触发新数，不算进 10
  kindleTrade(card, other) {
    const mine = card.n.power, theirs = other.n.power, before = mageVal(theirs);
    card.n.power = theirs;
    other.n.power = mine;
    // 附魔跟着数字走
    if (this.marks) {
      const pa = "c:" + card.id + ":power:", pb = "c:" + other.id + ":power:", ma = {}, mb = {};
      for (const key of Object.keys(this.marks)) {
        if (key.startsWith(pa)) { ma[key.slice(pa.length)] = this.marks[key]; delete this.marks[key]; }
        else if (key.startsWith(pb)) { mb[key.slice(pb.length)] = this.marks[key]; delete this.marks[key]; }
      }
      for (const [index, mark] of Object.entries(ma)) this.marks[pb + index] = mark;
      for (const [index, mark] of Object.entries(mb)) this.marks[pa + index] = mark;
    }
    // 魔力共鸣加的数跟着数字走（回合结束从拿着它的那张牌上减回去）
    const ra = card.reso?.power, rb = other.reso?.power;
    for (const [owner, add] of [[card, rb], [other, ra]]) {
      if (owner.reso) delete owner.reso.power;
      if (add) (owner.reso ??= {}).power = add;
    }
    // 进位术 / 十全术式（本回合）记下的原数也跟着数字走
    const ta = card.temp?.field === "power" ? card.temp : null, tb = other.temp?.field === "power" ? other.temp : null;
    if (ta) card.temp = null;
    if (tb) other.temp = null;
    if (tb && !card.temp) card.temp = tb;
    if (ta && !other.temp) other.temp = ta;
    this.note("柴薪：" + mageDef(other).name + "的伤害 " + before + " → " + mageVal(other.n.power) + "，柴薪的伤害变成 " + before + "。");
    this.stats.swaps += 1;
    this.replaced();
    this.grew(other, before, mageVal(other.n.power));
    this.fresh(other);
    this.thirsty(other);
  }
  // 回旋飞刃（v0.37）：打出一张攻击牌后，在等的回旋飞刃从弃牌堆回到手里；这张要是回旋飞刃（这回合还没回过手），就等下一张攻击牌。
  // 只管这一回合（记在 turn.boomer 上，换回合就没了）；每张每回合最多回一次（backRound）
  boomerangs(card) {
    const back = [];
    for (const id of this.turn.boomer ?? []) {
      const got = this.discard.find(item => item.id === id);
      if (!got || got === card || this.hand.length >= 10) continue;
      this.discard = this.discard.filter(item => item !== got);
      got.backRound = this.round;
      this.hand.push(got);
      mageEffectListeners.get(this)?.({ kind: "draw", id: got.id });
      back.push(mageDef(got).name);
    }
    this.turn.boomer = card.key === "boomerang" && card.backRound !== this.round && this.discard.includes(card) ? [card.id] : [];
    if (back.length) this.message += " " + back.join("、") + "回到了手里。";
  }
  // 要从一堆牌里选一张的牌（need: pile）：能选哪些。回溯不能捞回溯
  pileList(card) {
    const p = mageDef(card).p;
    const pile = p.pile === "draw" ? this.drawPile : this.discard;
    return pile.filter(other => (!p.only || mageDef(other).type === p.only) && !(card.key === "retrieve" && other.key === "retrieve"));
  }
  // 把弃牌堆里的一张牌洗进抽牌堆（位置随机）
  bury(card) {
    if (!card || !this.discard.includes(card)) return;
    this.discard = this.discard.filter(item => item !== card);
    this.drawPile.splice(Math.floor(this.rand() * (this.drawPile.length + 1)), 0, card);
    this.note(mageDef(card).name + "洗进了抽牌堆。");
  }
  // 一张手牌的伤害或护盾变大了（换数字、进 10 加成、别的牌加的）：手里的共振飞弹跟着涨，涨的数留到这场战斗结束
  grew(card, before, after) {
    if (!(after > before) || !this.hand.includes(card)) return;
    for (const other of this.hand) {
      if (other === card || other.key !== "resonant") continue;
      const add = mageDef(other).p.grow, was = mageVal(other.n.power);
      mageSetVal(other.n.power, was + add);
      this.fire("resonant");
      this.note("共振飞弹的伤害 +" + add + "。");
      this.cardZero(other, "power", was);
    }
  }
  seat() { return this.at ?? 0; }
  // 近战（spec.melee）：离你不超过“手长”（spec.reach，不写就是 1 格）才打得到你；远程在哪儿都打得到
  reach(foe) { return this.gap(foe) === 0; }
  // 近战还差几格才够得着（0 = 已经够得着）
  gap(foe) {
    const spec = this.spec(foe);
    return spec.melee ? Math.max(0, Math.abs(foe.pos - this.seat()) - mageMeleeReach(spec)) : 0;
  }
  attackOf(foe) {
    if (foe.hp <= 0 || this.stunned(foe) || !this.reach(foe)) return 0;
    return this.shownAttack(foe);
  }
  // 头上显示的攻击意图（每段的数，不管够不够得着、失衡没有；不攻击是 0）。反噬之矢按这个算（v0.37）
  shownAttack(foe) {
    if (!foe || foe.hp <= 0) return 0;
    const act = this.act(foe);
    if (act.a) return mageVal(foe.num);
    if (act.stomp !== undefined) return this.tiles[foe.pos] + act.stomp + foe.bonus;
    return 0;
  }
  doomOf(foe) { return foe.tr.count && foe.tr.count.v <= 1 ? foe.tr.doom : 0; }
  incoming() {
    return this.alive().reduce((sum, foe) => sum + this.foeDamage(this.attackOf(foe)) * (this.act(foe).x ?? 1) + this.foeDamage(this.doomOf(foe)), 0);
  }
  // 敌人的一次攻击实际打多少：测试难度（mageTest.atk）在这里乘，意图上写的数字不变
  foeDamage(amount) { return Math.round(amount * mageTest.atk); }
  // 符石栏里占位置的符石有几个（轻盈的不算）
  // 符石栏占了几格：两位数的符石占 2 格，轻盈的不占
  load() { return this.tokens.reduce((count, token) => count + (token.e === "light" ? 0 : token.v > 9 ? 2 : 1), 0); }

  // 解锁次数：牌 = 溶解术（本回合）+ 解除束缚；意图 = 识破招式（本回合）+ 支配意志；生命 = 洞察弱点（本回合 / 整场）+ 命运之书
  cardInk(card, field, index) {
    if ((field === "power" && card.lock) || card.lockAll) return "c";
    return mageOpenInk(card.n[field].k, index, Number(card.loose || 0) + (this.powers.unbound ?? 0) + (card.keepAt?.[field] ?? 0), false);
  }
  // pryKeep：解除束缚给它的意图解锁的位（整场战斗，v0.35）
  intentInk(foe, index) {
    return mageOpenInk(foe.num.k, index, (this.powers.usurp ?? 0) + (foe.pry ?? 0) + (foe.pryKeep ?? 0), false);
  }
  // 自己的一项属性解锁到第几位：本回合的（旧牌）+ 这场战斗的（现实编辑、解除束缚）
  statLevel(name) { return Number(this.turn?.[name] || 0) + Number(this.statOpen?.[name] || 0); }
  // 地面第 index 格现在能不能编辑：打出星界地图后全部能；数字被效果改过的格子（空间置换、地震术……）这场战斗里能
  tileOpen(index) { return Boolean(this.powers.atlas) || (this.openTiles ?? []).includes(index); }
  // 这几格地面这场战斗里能编辑（只收 1~9 号格；0 号是你站的格子）
  openTile(...indexes) { this.openTiles = [...new Set([...(this.openTiles ?? []), ...indexes.filter(index => index >= 1 && index <= 9)])]; }
  // 改一格地面数字（v0.37）：所有改地面数字的效果都走这里——替换、对调、魔力运转、地震术、燃烧……
  // 数字真的变了，这格本场就能编辑（用户：“地面数字被修改了，就可以被编辑了”）。返回变没变
  setTile(index, value) {
    if (this.tiles[index] === value) return false;
    this.tiles[index] = value;
    this.openTile(index);
    return true;
  }
  hpInk(foe, place) {
    return mageOpenInk(foe.hpInk, place, (this.powers.ledger ?? 0) + (foe.peek ?? 0) + (foe.peekTurn ?? 0), true);
  }
  // 自己身上已经解锁的数位：p:hp（个位）、p:hp:1（十位）……
  selfRefs() {
    const refs = [];
    for (const [name, field] of [["hp", "health"], ["max", "maxHealth"], ["gold", "gold"]]) {
      const level = this.statLevel(name);
      for (let place = 0; place < level; place += 1) if (place === 0 || this[field] >= 10 ** place) refs.push(place ? "p:" + name + ":" + place : "p:" + name);
    }
    return refs;
  }

  // 一个可以被替换的数位。记号：c:牌:字段:位 / a:敌人:位 / h:敌人:从个位数起第几位 / t:敌人:特性 / s:敌人 / g:格子 / p:hp|max|gold
  spot(text) {
    const [kind, a, b, c] = String(text).split(":");
    if (kind === "c") {
      const card = this.hand.find(item => item.id === Number(a));
      const num = card?.n[b];
      const index = Number(c);
      if (!num || num.d[index] === undefined) return null;
      // 替换、运转改掉了魔力共鸣加出来的那几位：加成随旧值一起没了，回合结束时不再减（见 fadeResonance）。
      // 只看共鸣碰过的位（15 ＋ 2 → 17 只碰个位：十位换成 3 → 37，回合结束照样减回 35；9 ＋ 2 → 11 两位都碰过）
      const unreso = () => {
        const add = card.reso?.[b];
        if (!add) return;
        const was = num.d.length ? mageVal(num) - add : -1, old = String(was).padStart(num.d.length, "0");
        if (was < 0 || old.length !== num.d.length || Number(old[index]) !== num.d[index]) delete card.reso[b];
      };
      return { zone: "hand", free: "freeHand", card, ink: this.cardInk(card, b, index), value: num.d[index],
        set: value => { if (num.d[index] !== value) unreso(); num.d[index] = value; },
        // 两位数的符石：占两位，这个数多出一位（一个数最多三位；位置类的数字不收两位数）。返回多出来几位
        room: num.d.length < 3 && !card.surge?.[b] && !["from", "to", "target", "hits", "draw", "gold", "mana", "amp", "scar", "mult", "add"].includes(b),
        wide: value => {
          unreso();
          const digits = String(value).split("").map(Number), ink = num.k[index];
          num.d.splice(index, 1, ...digits);
          num.k.splice(index, 1, ...digits.map(() => ink));
          return digits.length - 1;
        },
        whole: () => mageVal(num), name: mageDef(card).name + "的" + mageFields[b] };
    }
    const foe = "ahts".includes(kind) ? this.foe(Number(a)) : null;
    if (kind === "a") {
      const index = Number(b);
      if (!foe?.num || foe.num.d[index] === undefined) return null;
      return { zone: "foe", free: "freeFoe", foe, ink: this.intentInk(foe, index), value: foe.num.d[index],
        set: value => { foe.num.d[index] = value; }, whole: () => mageVal(foe.num), name: foe.name + "的意图" };
    }
    if (kind === "h") {
      const place = Number(b);
      const unit = 10 ** place;
      if (!foe || foe.hp < unit) return null;
      const value = Math.floor(foe.hp / unit) % 10;
      return { zone: "foe", foe, ink: this.hpInk(foe, place), value,
        set: next => { foe.hp += (next - value) * unit; }, whole: () => foe.hp, name: foe.name + "的生命" };
    }
    if (kind === "t") {
      const trait = foe?.tr[b];
      if (!trait || typeof trait !== "object") return null;
      return { zone: "foe", foe, ink: trait.k, value: trait.v, set: value => { trait.v = value; }, whole: () => trait.v, name: foe.name + "的特性" };
    }
    if (kind === "s") {
      if (!foe || foe.scar <= 0) return null;
      return { zone: "foe", foe, ink: "s", value: foe.scar, set: value => { foe.scar = value; }, whole: () => foe.scar, name: foe.name + "的腐蚀" };
    }
    if (kind === "g") {
      const index = Number(a);
      if (!(index >= 1 && index <= 9) || !this.tileOpen(index)) return null;
      return { zone: "tile", free: "freeTile", ink: "f", value: this.tiles[index], set: value => { this.setTile(index, value); }, whole: () => this.tiles[index], name: "地面数字" };
    }
    if (kind === "r") {
      // 遗物上的数字：只换个位，平时是固化位，有“神器调律”才是游离位；只改这场战斗
      const relic = mageRelics[a];
      if (!relic?.tune || !this.has(a)) return null;
      const whole = this.rv(a);
      const value = whole % 10;
      return { zone: "relic", ink: this.powers.artifice ? "f" : "s", value, set: next => { (this.relicVal ??= {})[a] = whole - value + next; },
        whole: () => this.rv(a), name: relic.name };
    }
    if (kind === "p" && (a === "mana" || a === "np")) {
      // 法力 / 奥能的当前值：打出“奥术源泉”之后才是可以换的数字（和星界地图开放地面是一回事，v0.31）。照常花奥能，只收一位数
      if (!this.barOpen(a) || this[a] > 9) return null;
      return { zone: "bar", bar: true, free: "freeBar", ink: "f", value: this[a], set: next => { this[a] = next; },
        whole: () => this[a], name: a === "mana" ? "你的法力" : "你的奥能" };
    }
    if (kind === "p") {
      const field = { hp: "health", max: "maxHealth", gold: "gold" }[a];
      if (!field) return null;
      // b = 从个位数起第几位（不写就是个位）；解锁了几次就开放到第几位
      const place = Number(b ?? 0), unit = 10 ** place;
      if (!(place >= 0) || (place > 0 && this[field] < unit)) return null;
      const value = Math.floor(this[field] / unit) % 10;
      return { zone: "self", ink: place < this.statLevel(a) ? "f" : "c", value, guard: next => this[field] + (next - value) * unit >= 1,
        set: next => { this[field] += (next - value) * unit; this.health = Math.min(this.health, this.maxHealth); },
        whole: () => this[field], name: { hp: "你的生命", max: "你的生命上限", gold: "你的金币" }[a] };
    }
    return null;
  }

  canSwap(tokenId, text) {
    if (this.status !== "battle") return false;
    const token = this.tokens.find(item => item.id === tokenId);
    const spot = this.spot(text);
    if (!token || !spot) return false;
    const mark = this.markAt(text);
    // 钥匙：每回合一次，可以换进手牌或敌人意图上的固化位
    const keyed = spot.ink === "s" && token.e === "key" && token.eu !== this.round && (spot.zone === "hand" || String(text)[0] === "a");
    if (spot.ink !== "f" && !keyed) return false;
    // 两位数的符石只能换进手牌上的数字；数字一样、附魔也一样的换了等于没换
    if (token.v > 9 ? !(spot.wide && spot.room) : spot.value === token.v && this.carryOf(token) === (mark?.k ?? null)) return false;
    if (spot.guard && !spot.guard(token.v)) return false;
    return this.flexFree(token, mark) || Boolean(spot.free && this.turn[spot.free]) || this.turn.freeAny || this.np >= 1;
  }
  // 数位上的附魔（这场战斗里）
  markAt(ref) { return this.marks?.[mageMarkKey(ref)] ?? null; }
  // 会跟着数字走的附魔（钥匙、镜像留在符石上）
  carryOf(token) { return token.e && !mageEnchants[token.e]?.stay ? token.e : null; }
  // 灵活：这回合还没用过，这次交换就免费
  flexFree(token, mark) { return (token.e === "flex" && token.eu !== this.round) || (mark?.k === "flex" && mark.u !== this.round); }
  // 一个数多出几位之后，它后面那些数位上的附魔跟着往后挪
  shiftMarks(key, shift) {
    const parts = key.split(":"), at = Number(parts[3]), prefix = parts.slice(0, 3).join(":") + ":";
    const index = name => Number(name.slice(prefix.length));
    const moved = Object.keys(this.marks).filter(name => name.startsWith(prefix) && index(name) > at).sort((a, b) => index(b) - index(a));
    for (const name of moved) { this.marks[prefix + (index(name) + shift)] = this.marks[name]; delete this.marks[name]; }
  }

  // ── 替换：一个符石和一个游离位互换 ──
  swap(tokenId, text) {
    if (!this.canSwap(tokenId, text)) return false;
    const token = this.tokens.find(item => item.id === tokenId);
    const spot = this.spot(text);
    const key = mageMarkKey(text), mark = this.markAt(text);
    this.marks ??= {};
    this.notes = [];
    const before = spot.whole();
    const old = spot.value;
    const flex = this.flexFree(token, mark);
    const keyed = spot.ink === "s";
    const mirror = token.e === "mirror";
    const carry = spot.bar ? null : this.carryOf(token);   // 换进法力 / 奥能栏时，附魔留在符石上
    const sent = token.v;
    const shift = token.v > 9 ? spot.wide(token.v) : (spot.set(token.v), 0);
    if (shift) this.shiftMarks(key, shift);
    // 附魔跟着数字走：符石上的到数位上，数位上原来的回到符石上
    if (carry) this.marks[key] = { k: carry, u: token.eu };
    else delete this.marks[key];
    this.note(spot.name + " " + old + " → " + token.v + (mirror ? "，镜像：符石还是 " + token.v + "。" : "，取回符石 " + old + "。") +
      (carry ? "“" + mageEnchants[carry].name + "”跟着过去了。" : ""));
    if (mirror) token.e = null;   // 镜像每场战斗一次，用完这场就没有了
    else {
      // 进过 10 的那个数换出去了：符石栏里这颗现在是换回来的数，不再标红（符石不会原地再变成新 0，去掉不影响“每回合一次”）
      if (this.turn?.carriedKeys) this.turn.carriedKeys = this.turn.carriedKeys.filter(name => name !== "k:" + token.id);
      token.v = old;
      if (carry || !token.e) { token.e = mark?.k ?? null; token.eu = mark?.u; }
    }
    if (keyed) token.eu = this.round;
    if (flex) {
      if (token.e === "flex") token.eu = this.round;
      if (this.marks[key]?.k === "flex") this.marks[key].u = this.round;
    } else if (spot.free && this.turn[spot.free]) this.turn[spot.free] = false;
    else if (this.turn.freeAny) this.turn.freeAny = false;
    else this.spendNp(1, true);   // 把 0 换进奥能栏时，已经没有奥能可扣了（spendNp 只扣有的）。替换付的奥能花到 0 不算进 10（quiet）
    this.stats.swaps += 1;
    this.replaced();
    if (spot.card && ["power", "block"].includes(String(text).split(":")[2])) this.grew(spot.card, before, spot.whole());
    if (spot.card) this.fresh(spot.card);
    if (spot.card) this.thirsty(spot.card);
    this.provoke(spot.foe);
    // 替换本身永远不算进 10（v0.36：换完那一位是 0 也不算）。下面雷击、魔术技巧顺带的伤害是另一个效果，照伤害的规则算
    // 雷击：换到敌人身上，电它一下
    if (carry === "shock" && spot.foe && spot.foe.hp > 0 && sent > 0) { this.note("雷击：" + spot.foe.name + "受到 " + sent + " 点伤害。"); this.hit(spot.foe, sent, false, "shock"); }
    // 魔术技巧（v0.35）：把符石换到敌人身上，对一名随机敌人造成等于这个符石的伤害
    if (this.powers.deft && spot.foe && sent > 0) {
      this.fire("deft");
      for (let i = 0; i < this.powers.deft; i += 1) { const foe = this.alive().length ? this.pick(this.alive()) : null; if (foe) { this.note("魔术技巧：" + foe.name + "受到 " + sent + " 点伤害。"); this.hit(foe, sent); } }
    }
    // 支配意志（v0.35）：每回合第一次替换敌人的意图，奥能 +1
    if (this.powers.usurp && String(text)[0] === "a" && !this.turn.usurped) { this.turn.usurped = true; this.fire("usurp"); this.note("支配意志：奥能 +1。"); this.setBar("np", this.np + 1); }
    this.syncTens();
    this.message = this.notes.join(" ");
    this.checkVictory();
    return true;
  }
  // 触怒：动它身上的数字会激怒它（替换和魔力运转都算）
  provoke(foe) {
    if (!foe?.tr.enrage || foe.hp <= 0) return;
    foe.bonus += foe.tr.enrage;
    if (this.act(foe).a && foe.num) mageSetVal(foe.num, mageVal(foe.num) + foe.tr.enrage, "s");
    this.note(foe.name + "被激怒，攻击 +" + foe.tr.enrage + "。");
  }
  // 魔力运转 ＋－× 的第二个数能选谁：和“换符石”同一个范围——所有游离位（手牌、敌人、地面、遗物、自己），打出的那张牌自己除外
  aimRefs(except = null) {
    const refs = [];
    for (const card of this.hand) {
      if (card === except) continue;
      for (const [field, num] of Object.entries(card.n)) num.d.forEach((_, index) => { if (this.cardInk(card, field, index) === "f") refs.push("c:" + card.id + ":" + field + ":" + index); });
    }
    for (let index = 1; index <= 9; index += 1) if (this.tileOpen(index)) refs.push("g:" + index);
    for (const ref of ["p:mana", "p:np"]) if (this.spot(ref)) refs.push(ref);
    if (this.powers.artifice) for (const key of this.relics ?? []) if (mageRelics[key]?.tune) refs.push("r:" + key);
    refs.push(...this.selfRefs());
    for (const foe of this.alive()) {
      if (foe.num) foe.num.d.forEach((_, index) => { if (this.intentInk(foe, index) === "f") refs.push("a:" + foe.id + ":" + index); });
      for (let place = 0; place < 3; place += 1) if (foe.hp >= 10 ** place && this.hpInk(foe, place) === "f") refs.push("h:" + foe.id + ":" + place);
      for (const [name, trait] of Object.entries(foe.tr)) if (trait && typeof trait === "object" && trait.k === "f") refs.push("t:" + foe.id + ":" + name);
    }
    return refs;
  }
  // 两个得数里哪个填回那个位置（0 十位 / 1 个位）。玩家没指定时：敌人的数字和费用拿小的，自己的其它数字拿大的；自己的生命不能被填成 0
  glyphGive(ref, spot, pair, want = null) {
    // 得数只有一位：直接填回那个位置，没得选
    if (pair.length === 1) return !spot.guard || spot.guard(pair[0]) ? 0 : null;
    const small = pair[0] <= pair[1] ? 0 : 1;
    const low = spot.zone === "foe" || String(ref).split(":")[2] === "cost";
    const give = want ?? (low ? small : 1 - small);
    if (!spot.guard || spot.guard(pair[give])) return give;
    return spot.guard(pair[1 - give]) ? 1 - give : null;
  }
  replaced() { if (this.powers.inkwall) { this.fire("inkwall"); this.block += this.powers.inkwall; } }
  // 整理符石栏：从小到大排好。只在玩家点“整理”时做，平时符石按拿到的先后摆着
  sortTokens() { this.tokens.sort((a, b) => a.v - b.v); return true; }

  swapTiles(first, second, free = false) {
    if (this.status !== "battle" || first === second || !(first >= 1 && second >= 1 && first <= 9 && second <= 9)) return false;
    if (this.tiles[first] === this.tiles[second]) return false;
    if (!free) {
      // 地面默认不能动（v0.32）：要先打出星界地图。写着“对调两个地面数字”的牌走 free，不受这条限制
      if (!this.powers.atlas || this.np < 1) return false;
      this.spendNp(1, true);   // 对调也是替换：付的奥能花到 0 不算进 10
      this.stats.swaps += 1;
      this.notes = [];
    }
    const [one, two] = [this.tiles[first], this.tiles[second]];
    this.setTile(first, two);   // 改过的两格本场能编辑（setTile）
    this.setTile(second, one);
    this.note("地面数字 " + this.tiles[second] + " 和 " + this.tiles[first] + " 已对调。");
    this.replaced();
    if (!free) this.message = this.notes.join(" ");
    return true;
  }

  // ── 符石 ──
  // ench：附魔槽里的附魔（mageEnchants 的键），没有就是空槽
  gainToken(value, ench = null) {
    if (ench !== "light" && this.load() + (value > 9 ? 2 : 1) > mageTokenCap) {
      this.stats.overflow += 1;
      this.note("符石 " + value + " 溢出了。");
      // 溢流圣杯：两位数的符石溢出也只按 9 算，不然故意撑爆一个 81 太赚
      if (this.has("cup") && value > 0 && this.alive().length) this.hit(this.pick(this.alive()), Math.min(value, 9) * this.rv("cup"));
      return false;
    }
    this.tokens.push({ id: this.nextId++, v: value, e: ench });
    return true;
  }
  drawToken() {
    // 符石流转：袋子摸空了就把全部储备洗回去接着摸
    if (!this.bag.length && this.flow) this.bag = this.shuffle([...this.reserve]);
    if (!this.bag.length) return false;
    const stone = this.bag.pop();
    const got = this.gainToken(mageStoneV(stone), mageStoneE(stone));
    // 双生：摸到它时再创造一个一样的（没有附魔）
    if (mageStoneE(stone) === "twin") this.gainToken(mageStoneV(stone));
    return got;
  }
  // 符石流转：回合开始时，上回合没用完的符石放掉，重新摸一把
  redrawTokens() {
    const left = this.tokens.length;
    this.tokens = [];
    for (let i = 0; i < mageFlowDraw; i += 1) this.drawToken();
    this.note((left ? "放掉 " + left + " 个没用完的符石，" : "") + "从符石袋摸了 " + this.tokens.length + " 个符石。");
  }
  randomToken() { return this.gainToken(1 + Math.floor(this.rand() * 9)); }
  // spent：被一张牌用掉（魔力运转传 false，它的符石是拿去算，不算“用掉”）
  useToken(token, spent = true) {
    this.tokens = this.tokens.filter(item => item !== token);
    if (spent && token.e === "volatile" && token.v > 0) {
      const foe = this.nearest();
      if (foe) { this.note("爆裂符石 " + token.v + " 炸开了。"); this.hit(foe, token.v, false, "blast"); }
    }
    if (spent && token.e === "swift") this.draw(1);
    // 归返：下回合开始时回到符石栏（两位数的不回来）
    if (spent && token.e === "recall" && token.v <= 9) (this.recalls ??= []).push(token.v);
  }
  // ── 花法力 / 奥能（v0.35）：不灭余烬看奥能，能量转换两样都看 ──
  // v0.36：奥能 / 法力能编辑时花到 0 也是“新 0”，算进 10（setBar 里判）。
  // quiet：替换（swap / swapTiles）付的奥能——替换永远不算进 10，连它的费用一起，直接扣不判新 0
  spendNp(count, quiet = false) {
    const paid = Math.max(0, Math.min(count, this.np));
    if (paid && quiet) this.np -= paid;
    else if (paid) this.setBar("np", this.np - paid);
    for (let i = 0; i < paid; i += 1) {
      if (this.powers.ember) {
        this.fire("ember");
        const foe = this.nearest();
        if (foe) this.hit(foe, this.powers.ember);
      }
      if (this.powers.convert && (this.npSpent = (this.npSpent ?? 0) + 1) % 3 === 0) {
        this.fire("convert");
        this.note("能量转换：法力 +" + this.powers.convert + "。");
        this.setBar("mana", this.mana + this.powers.convert);
      }
    }
    return paid;
  }
  spendMana(count) {
    const paid = Math.max(0, Math.min(count, this.mana));
    if (paid) this.setBar("mana", this.mana - paid);
    if (this.powers.convert) for (let i = 0; i < paid; i += 1) {
      if ((this.manaSpent = (this.manaSpent ?? 0) + 1) % 3 !== 0) continue;
      this.fire("convert");
      this.note("能量转换：奥能 +" + this.powers.convert + "。");
      this.setBar("np", this.np + this.powers.convert);
    }
    return paid;
  }
  // 一张随机的魔力运转（这场战斗里有效，战斗结束就没了）
  makeGlyph(up = false) {
    return this.resetCard({ id: this.nextId++, key: this.pick(mageGlyphPool()), up: Boolean(up), perm: 0 });
  }
  giveCard(card) {
    if (this.hand.length >= 10) { this.note("手牌满了，" + mageDef(card).name + "放不下。"); return false; }
    this.hand.push(card);
    if (this.turn?.surge) this.openTens(card);
    mageEffectListeners.get(this)?.({ kind: "draw", id: card.id });
    return true;
  }

  draw(count = 1) {
    for (let i = 0; i < count; i += 1) {
      if (this.hand.length >= 10) return;
      if (!this.drawPile.length) {
        if (!this.discard.length) return;
        this.drawPile = this.shuffle(this.discard);
        this.discard = [];
      }
      const card = this.drawPile.pop();
      this.hand.push(card);
      if (this.turn?.surge) this.openTens(card);
      mageEffectListeners.get(this)?.({ kind: "draw", id: card.id });
    }
  }

  // ── 伤害 ──
  hit(foe, amount, attack = false, source) {
    if (foe.hp <= 0) return 0;
    let damage = amount + (attack ? this.amp + this.ampTurn + foe.scar : 0);
    if (damage <= 0) return 0;
    // 整十律：这张攻击牌的伤害翻倍（hitMult 只在那张牌结算期间是 2）
    if (attack && this.hitMult > 1) damage *= this.hitMult;
    if (attack && this.has("seven") && damage % 10 === this.rv("seven")) {
      damage *= 2;
      this.note("幸运七！伤害翻倍。");
    }
    if (foe.tr.parity && damage % 2 === 1) {
      this.note(foe.name + "挡下了 " + damage + " 点奇数伤害。");
      mageEffectListeners.get(this)?.({ kind: "hit", id: foe.id, pos: foe.pos, blocked: true, source, damage: 0 });
      return 0;
    }
    if (foe.tr.weak && damage % 10 === foe.tr.weak.v) {
      damage *= 2;
      this.stats.weak = (this.stats.weak ?? 0) + 1;
      this.note("命中" + foe.name + "的破绽，伤害翻倍。");
    }
    if (foe.tr.shell) damage = Math.max(0, damage - foe.tr.shell.v);
    const soaked = Math.min(foe.block, damage);
    foe.block -= soaked;
    damage -= soaked;
    // 打死时生命可以是负数（打多了多少一目了然）。v0.36：伤害让它生命的个位新变成 0（正好打到 0、打到整十），
    // 而且个位能编辑（虚线，或者本回合解锁了），就进 10；打成负数的不算。敌人回合里的伤害（荆棘、伏印）不算（zeroLive）
    // 传导：它只承受一半（向上取整），另一半传给离它最近的另一个敌人；只剩它自己时全额。传过去的那一半不会再传回来
    let passed = 0, mate = null;
    if (foe.tr.link && !this.linking && damage > 1) {
      mate = this.alive().filter(other => other !== foe).sort((a, b) => Math.abs(a.pos - foe.pos) - Math.abs(b.pos - foe.pos))[0] ?? null;
      if (mate) { passed = Math.floor(damage / 2); damage -= passed; }
    }
    // 处决（旧）：伤害不超过它剩余的生命
    if (this.capHit) damage = Math.min(damage, foe.hp);
    // 处决（v0.35）：最多打到下一个整十（37 → 30，30 → 20）。正好停在整十、个位又能编辑：进 10（走下面的 noteZero）
    const tenCap = this.capTen ? ((foe.hp - 1) % 10) + 1 : null;
    if (tenCap != null) damage = Math.min(damage, tenCap);
    const was = foe.hp, open = this.hpInk(foe, 0) === "f";
    foe.hp -= damage;
    mageEffectListeners.get(this)?.({ kind: "hit", id: foe.id, pos: foe.pos, blocked: !damage, source, damage, defeated: foe.hp <= 0 && !this.rises(foe) });
    if (foe.hp <= 0 && !this.rises(foe) && this.has("fang")) {
      const life = this.health;
      this.health = Math.min(this.maxHealth, this.health + this.rv("fang"));
      this.selfZero("hp", life);
    }
    if (damage > 0) this.noteZero("h:" + foe.id, was, foe.hp, open, foe.hp ? foe.name + "的生命打到了 " + foe.hp + "。" : "正好把" + foe.name + "的生命打到 0。");
    if (passed) {
      this.note("传导：" + foe.name + "把 " + passed + " 点伤害传给了" + mate.name + "。");
      this.linking = true;
      this.hit(mate, passed);
      this.linking = false;
    }
    // 荆棘：用攻击牌打它，自己也挨一下（护盾能挡）
    if (attack && foe.tr.thorn?.v > 0) {
      const lost = this.strike(foe.tr.thorn.v);
      this.stats.hurt += lost;
      if (lost) this.note(foe.name + "的荆棘反伤 " + lost + " 点。");
    }
    return damage;
  }
  addScar(foe, amount) { foe.scar = Math.min(9, foe.scar + amount); }

  // 角色特性触发了（奥数法师的特性 = 进 10）：认“角色特性”的遗物在这里生效，每回合只管第一次。别的角色以后在自己的特性里调这个
  traitEvent() {
    if (this.turn.traitDone) return;
    this.turn.traitDone = true;
    if (this.has("astrolabe")) { this.block += this.rv("astrolabe"); this.note("黄铜星盘：护盾 +" + this.rv("astrolabe") + "。"); }
    if (this.has("crown")) { this.note("贤者冠冕：法力 +1，抽 1 张牌。"); this.setBar("mana", this.mana + 1); this.draw(1); }
    if (this.has("rings")) { this.note("回响指环：所有敌人受到 " + this.rv("rings") + " 点伤害。"); for (const foe of this.alive()) this.hit(foe, this.rv("rings")); }
  }

  // ── 新数 ──
  fresh(card) {
    const def = mageDef(card);
    if (!def.fresh) return;
    // v0.32：这回合这张牌只要被编辑过（任何办法改了它的任意一个数字），新数就触发；同一张牌每回合一次。
    // freshRound 记着是哪个回合触发的，牌面靠它换边框；freshCount 是这场战斗一共触发了几次
    if (card.freshRound === this.round) return;
    card.freshRound = this.round;
    card.freshCount = (card.freshCount ?? 0) + 1;
    const times = 1 + (this.powers.reprise ?? 0);
    for (let i = 0; i < times; i += 1) {
      switch (card.key) {
        case "flash": this.draw(def.p.draw); break;
        case "ripple": this.block += def.p.bonus; if (def.p.fdraw) this.draw(def.p.fdraw); break;
        case "recite": card.twice += 1; break;
        case "hone": {
          card.perm += def.p.bonus;
          const was = mageVal(card.n.power);
          mageSetVal(card.n.power, was + def.p.bonus);
          this.cardZero(card, "power", was);
          // 这局游戏永久（v0.35）：记在牌组里的那张牌上，下一场开打还带着。
          // 复制品（预览、机器人推演）不写：牌组是和真身共用的，写了就会把预览算的伤害永久加到真牌上
          const owned = this.ghost ? null : this.deck.find(item => item.id === card.id);
          if (owned) owned.gain = (owned.gain ?? 0) + def.p.bonus;
          break;
        }
        case "backflow": this.setBar("np", Math.min(this.npMax, this.np + 1)); if (def.p.fdraw) this.draw(def.p.fdraw); break;
        case "skyfall": card.all = true; break;
      }
    }
    this.note(def.name + "触发新数。");
  }

  // ── 魔力运转 ──
  // 得数合成一个数（不拆成十位、个位）的情况，返回是哪一种在起作用：粘性的加法总是合成；有“进位法则”的倍增和激化、
  // 或者“矮人熔炉”这场还没用过的倍增和激化，得数达到 10 就合成（v0.35 起和牌面一致：加法不算）。ops：拿来算的数
  glyphWhole(op, ops) {
    const marks = ops.map(item => (item.token ? item.token.e : this.markAt(item.ref)?.k) ?? null);
    if (op === "add" && marks.includes("sticky")) return "sticky";
    if (!["mul", "sq"].includes(op) || !ops.length) return null;
    const x = ops[0].v, y = op === "sq" ? ops[0].v : ops[1]?.v;
    if (y == null || x * y < 10) return null;
    if (this.powers.carry) return "carry";
    return this.has("forge") && !this.forged ? "forge" : null;
  }
  // 打出时选中的数：符石或能编辑的数字（v0.35）。sel.ops = [{ tok: id } | { ref }]，旧写法 tok + ref 也认。
  // allowTok：能不能选符石（魔力灌注只能选数字）。返回 [{ token, v } | { ref, v }]，选得不对返回 null
  opsOf(card, sel, allowTok = true) {
    const raw = sel.ops ?? [...(sel.tok ?? []).map(id => ({ tok: id })), ...(sel.ref != null ? [{ ref: sel.ref }] : [])];
    const refs = new Set(this.aimRefs(card)), seen = new Set(), out = [];
    for (const item of raw) {
      if (item?.tok != null) {
        const token = this.tokens.find(entry => entry.id === item.tok);
        if (!allowTok || !token || token.v > 9 || seen.has(token)) return null;
        seen.add(token);
        out.push({ token, v: token.v });
      } else if (item?.ref != null && refs.has(String(item.ref)) && !seen.has(String(item.ref))) {
        seen.add(String(item.ref));
        out.push({ ref: String(item.ref), v: this.spot(String(item.ref)).value });
      } else return null;
    }
    return out;
  }
  // 一个能编辑的数字是不是“越小越好”（默认摆法用）：敌人身上的、费用、自伤、诅咒的数
  glyphLow(ref) {
    const [kind, , field] = String(ref).split(":");
    return "ahts".includes(kind) || ["cost", "self", "curse"].includes(field);
  }
  /* 一种摆法会进几次 10（v0.37 按位置判，用户：“创造出新的 0”；0 写回 0 不是新的，不然“附加 0＋0”每回合白拿两次）：
     · 写回去的数字：能编辑、原来个位不是 0、写上去的个位是 0，算一次（0 符石 × 数字 5 → 1 次；数字 0 ＋ 数字 5 摆成“5、0”1 次、
       “0、5”0 次；数字 0 × 数字 0 → 0 次；两个数字 5 － 5 → 2 次；补全数字 0 留 0 → 0 次）；
     · 新造出来的符石：个位是 0 就算一次（激化数字 0 → 新符石 0、复刻 0、0 符石 × 5 符石 → 新符石 0、补全数字 0 留 1 → 新符石 0；溢出了也算）。
     同一个数字这回合已经进过 10 的不再算。“原来”= 写之前（这里在写之前调用）。glyph() 按同样的数位写、写完全部才记进 10，所以这里的次数就是实际次数。
     返回 { refs: 要记进 10 的数字（zeroInfo 的 key）, toks: 第几个新符石, n: 一共几次 } */
  glyphZeros(option) {
    const out = { refs: [], toks: [], n: 0 };
    if (!this.zeroLive()) return out;
    for (const entry of option.set) {
      if (entry.v % 10 !== 0) continue;
      const info = this.zeroInfo(entry.ref);
      if (info?.ones && info.editable && info.value !== 0 && !this.carried(info.key) && !out.refs.includes(info.key)) out.refs.push(info.key);
    }
    option.extra.forEach((value, index) => { if (value % 10 === 0) out.toks.push(index); });
    out.n = out.refs.length + out.toks.length;
    return out;
  }
  /* 一次魔力运转的所有摆法（v0.35）。返回 { result, carry, why, list, pick }：
     list 是能选的摆法，每个 { set: [{ ref, v, wide }], extra: [变成符石的数], zeros: 会进几次 10, zero: glyphZeros 的结果 }——
     set 是写回能编辑数字的值；pick 是默认的那一个；carry = 默认摆法会进几次 10（v0.36 起是次数，0 = 不进）。
     规则：拿去算的符石用掉；能编辑的数字每个拿一位，不够就在前面补 0，其余的变成符石（÷ 分不到东西的那几份不算）。
     复刻：原来的数不动，复制品变成符石。得数合成一个数（粘性 / 进位法则 / 矮人熔炉）：整个变成符石，能编辑的数字变成 0。
     升级的倍增（free）：得数也可以整个放进其中一个位置（符石，或能多出一位的手牌数字），另一个位置变成 0。 */
  glyphOptions(def, ops) {
    const op = def.p.op, x = ops[0]?.v, y = ops[1]?.v;
    if (x == null) return null;
    const fields = ops.filter(item => item.ref);
    const scored = option => { option.zero = this.glyphZeros(option); option.zeros = option.zero.n; return option; };
    let digits, result = null, keepZero = true;
    // 复刻：复制品是新符石（复刻 0 → 新符石 0，进 10，v0.37）
    if (op === "eq") { const option = scored({ set: [], extra: [x] }); return { result: null, carry: option.zeros, why: null, list: [option], pick: 0 }; }
    if (op === "div") {
      if (!(y >= 1)) return null;
      digits = [];
      for (let i = 0; i < y; i += 1) digits.push(Math.floor(x / y) + (i < x % y ? 1 : 0));
      keepZero = false;
    } else if (op === "zero") { result = 0; digits = [0]; }
    else if (op === "comp") { result = 10 - x; digits = result === 10 ? [1, 0] : [result]; }
    else if (op === "sq") { result = x * x; digits = [Math.floor(result / 10), result % 10]; }
    else {
      if (y == null) return null;
      result = mageGlyphResult(op, x, y);
      digits = magePairOf(op, x, y);
    }
    const valid = option => option.set.every(entry => {
      const spot = this.spot(entry.ref);
      return Boolean(spot) && (entry.wide ? Boolean(spot.wide && spot.room) : !spot.guard || spot.guard(entry.v));
    });
    const why = this.glyphWhole(op, ops);
    if (why) {
      const option = { set: fields.map(item => ({ ref: item.ref, v: 0 })), extra: [result] };
      return valid(option) ? { result, carry: scored(option).zeros, why, list: [option], pick: 0 } : null;
    }
    const pool = [...digits];
    while (pool.length < fields.length) pool.unshift(0);
    const list = [], seen = new Set();
    const add = option => {
      // 去重要带上位置：升级倍增“积放进 A、B 变 0”和“积放进 B、A 变 0”是两种摆法
      const key = option.set.map(entry => entry.ref + "=" + entry.v + (entry.wide ? "w" : "")).join(",") + "|" + [...option.extra].sort((a, b) => a - b).join(",");
      if (!seen.has(key) && valid(option)) { seen.add(key); list.push(option); }
    };
    const choose = chosen => {
      if (chosen.length === fields.length) {
        const extra = pool.filter((value, index) => !chosen.includes(index) && (keepZero || value > 0));
        return add({ set: fields.map((item, k) => ({ ref: item.ref, v: pool[chosen[k]] })), extra });
      }
      for (let index = 0; index < pool.length; index += 1) if (!chosen.includes(index)) choose([...chosen, index]);
    };
    choose([]);
    if (def.p.free && result >= 10 && ops.length === 2) ops.forEach((target, index) => {
      const other = ops[1 - index], set = [], extra = [];
      if (target.ref) set.push({ ref: target.ref, v: result, wide: true }); else extra.push(result);
      if (other.ref) set.push({ ref: other.ref, v: 0 }); else extra.push(0);
      add({ set, extra });
    });
    if (!list.length) return null;
    list.forEach(scored);
    // 默认摆法：敌人的数字和费用拿小的，自己的拿大的；一样好时选进 10 次数多的
    const score = option => option.set.reduce((sum, entry) => sum + (this.glyphLow(entry.ref) ? -entry.v : entry.v), 0);
    let pick = 0;
    list.forEach((option, index) => {
      const gap = score(option) - score(list[pick]);
      if (gap > 0 || (gap === 0 && option.zeros > list[pick].zeros)) pick = index;
    });
    return { result, carry: list[pick].zeros, why: null, list, pick };
  }
  glyph(card, def, pick) {
    const op = def.p.op;
    // zero：这次运转会进几次 10（glyphZeros 的结果，写数字之前就定好：那时候的“能不能编辑、原来是不是 0”才算数）
    // written：真的写上了的数字（zeroInfo 的 key）；queued：写数字途中顺带冒出来的新 0（见 zeroHit 的 zeroQueue）
    let enchants = [], extra = [], set = [], zero = { refs: [], toks: [], n: 0 }, queued = [];
    // outcome：这次运转的得数（运算出来的那个整数：4 ＋ 6 → 10，7 × 8 → 56，复刻 → 原数，分流 → 商），运转之矢用（v0.37）
    let outcome = 0;
    const written = new Set();
    if (op === "sum") {
      // Σ：所有一位数的符石加成一个。新符石个位是 0 就进 10（v0.37：新造出来的符石都算，几个 0 符石加成 0 也算）
      const used = this.tokens.filter(token => token.v <= 9);
      enchants = used.map(token => token.e).filter(Boolean);
      for (const token of used) this.useToken(token, false);
      const result = used.reduce((sum, token) => sum + token.v, 0);
      if (result % 10 === 0 && this.zeroLive()) zero = { refs: [], toks: [0], n: 1 };
      extra = [result];
      outcome = result;
      this.note(used.map(token => token.v).join(" ＋ ") + " ＝ " + result + "。");
    } else {
      // 停用的旧运转（归零）只吃符石，没有 ops
      const ops = pick.ops ?? pick.toks.map(token => ({ token, v: token.v })), plan = this.glyphOptions(def, ops);
      if (!plan) return;
      outcome = plan.result ?? (op === "eq" ? ops[0].v : op === "div" ? Math.floor(ops[0].v / ops[1].v) : 0);
      const option = plan.list[pick.give] ?? plan.list[plan.pick];
      zero = option.zero;
      if (plan.why === "forge") this.forged = true;
      // 统计：拿场上数字算的次数（opsRef：至少一个；opsRef2：两个都是数字）
      const fields = ops.filter(item => item.ref).length;
      if (fields) this.stats.opsRef = (this.stats.opsRef ?? 0) + 1;
      if (fields > 1) this.stats.opsRef2 = (this.stats.opsRef2 ?? 0) + 1;
      // 参加运算的数带着的附魔（复刻是复制，原来的数留着自己的附魔）。算完随机落到得数上
      enchants = op === "eq" ? [] : ops.map(item => (item.token ? item.token.e : this.markAt(item.ref)?.k)).filter(Boolean);
      if (op !== "eq") for (const item of ops) if (item.token) this.useToken(item.token, false);
      const sign = { add: " ＋ ", sub: " － ", mul: " × ", div: " ÷ " }[op];
      const shown = op === "sub" ? [Math.max(ops[0].v, ops[1].v), Math.min(ops[0].v, ops[1].v)] : ops.map(item => item.v);
      const head = op === "eq" ? "复制 " + shown[0] : op === "zero" ? shown[0] + " → 0" : op === "comp" ? "10 － " + shown[0] + " ＝ " + plan.result
        : op === "sq" ? shown[0] + " 的平方 ＝ " + plan.result : shown.join(sign) + (op === "div" ? "" : " ＝ " + plan.result);
      const parts = [];
      // 写的先后（v0.37）：先写不加长的，再写多出一位的（同一个数上两位都改时，位置不会错）；敌人的生命排在不加长的最后、
      // 从个位往高位写——敌人只会在它最后一位写完时倒下，它身上别的数都写得上。写的途中顺带的进 10 先排队（zeroQueue），
      // 湮灭脉冲、回响指环就不会在写到一半时打倒敌人。这样每一位都写得上，弹窗里标的进 10 次数就是实际次数
      const rank = entry => (entry.wide ? 2 : String(entry.ref)[0] === "h" ? 1 : 0);
      const place = entry => (String(entry.ref)[0] === "h" ? Number(String(entry.ref).split(":")[2] ?? 0) : 0);
      this.zeroQueue = [];
      try {
        for (const entry of [...option.set].sort((a, b) => rank(a) - rank(b) || place(a) - place(b))) {
          const spot = this.spot(entry.ref);
          if (!spot) continue;   // 照上面的先后不会发生；万一没写上，这个数不算进 10（见下面的 written）
          written.add(this.zeroInfo(entry.ref)?.key);
          const key = mageMarkKey(entry.ref), old = spot.value, before = spot.whole();
          this.marks ??= {};
          delete this.marks[key];
          if (entry.wide) { const shift = spot.wide(entry.v); if (shift) this.shiftMarks(key, shift); } else spot.set(entry.v);
          parts.push(spot.name + " " + old + " → " + entry.v);
          if (spot.card && ["power", "block"].includes(String(entry.ref).split(":")[2])) this.grew(spot.card, before, spot.whole());
          if (spot.card) this.fresh(spot.card);
          this.provoke(spot.foe);
          this.replaced();
          set.push(entry);
        }
      } finally {
        queued = this.zeroQueue ?? [];
        delete this.zeroQueue;
      }
      extra = option.extra;
      this.note(head + (plan.why ? "（" + { sticky: "粘性", carry: "进位法则", forge: "矮人熔炉" }[plan.why] + "：合成一个数）" : "") + "：" +
        [...parts, ...(extra.length ? ["得到符石 " + extra.join("、")] : [])].join("，") + "。");
    }
    // 附魔随机落到得数上：每个得数（新符石，或者被改写的那个数位）最多接一个，不够分的消失
    const places = [...extra.map((_, index) => index), ...set.map((_, index) => -1 - index)];
    const landed = {};
    for (const ench of this.shuffle(enchants)) {
      if (!places.length) break;
      const place = places.splice(Math.floor(this.rand() * places.length), 1)[0];
      if (place < 0) (this.marks ??= {})[mageMarkKey(set[-1 - place].ref)] = { k: ench };
      else landed[place] = ench;
    }
    // 复刻：原来的符石留着自己的附魔，复制出来的那个也带一份一样的（v0.32）
    if (op === "eq" && pick.ops?.[0]?.token?.e) landed[0] = pick.ops[0].token.e;
    else if (op === "eq" && pick.ops?.[0]?.ref) { const mark = this.markAt(pick.ops[0].ref)?.k; if (mark) landed[0] = mark; }
    // 新符石的编号（溢出的是 null）：进 10 记在这个符石上
    const made = extra.map((value, index) => (this.gainToken(value, landed[index] ?? null) ? this.tokens[this.tokens.length - 1].id : null));
    // 共鸣：带着它的数每参加一次魔力运转，抽 1 张牌
    for (const ench of enchants) if (ench === "chime") this.draw(1);
    this.turn.glyphs += 1;
    this.turn.glyphValue = outcome;   // 运转之矢：本回合上一个运转的得数
    this.stats.glyphs += 1;
    // 进 10：写上了的新 0，和个位是 0 的新符石（溢出了也算：它是造出来了，只是放不下）。own：这次运转自己进了几次（返回给调用的人）
    let own = 0;
    for (const key of zero.refs) if (written.has(key) && this.zeroHit(key)) own += 1;
    for (const index of zero.toks) if (this.zeroHit(made[index] != null ? "k:" + made[index] : null)) own += 1;
    // 再补上写数字途中顺带冒出来的（共振飞弹涨到整十、魔刃淬炼……）
    for (const [key, text] of queued) this.zeroHit(key, text);
    if (this.has("abacus")) for (const foe of this.alive()) this.hit(foe, this.rv("abacus"));
    if (this.powers.mastery) {
      this.fire("mastery");
      this.draw(this.powers.mastery);
      this.block += 2 * this.powers.mastery;
    }
    return own;
  }
  // 魔力灌注（v0.35）：两个能编辑的数字对调。数字一样的、或者会把自己的生命变成 0 的不行
  exchangeOk(a, b) {
    const one = this.spot(a), two = this.spot(b);
    return Boolean(one && two && one.value !== two.value && (!one.guard || one.guard(two.value)) && (!two.guard || two.guard(one.value)));
  }
  exchange(a, b) {
    const x = this.spot(a).value, y = this.spot(b).value;
    this.marks ??= {};
    const markA = this.marks[mageMarkKey(a)], markB = this.marks[mageMarkKey(b)];
    const parts = [], fed = new Set();
    // 附魔跟着数字走
    for (const [ref, value, mark] of [[a, y, markB], [b, x, markA]]) {
      const spot = this.spot(ref);
      if (!spot) continue;
      const before = spot.whole(), old = spot.value;
      spot.set(value);
      if (mark) this.marks[mageMarkKey(ref)] = mark; else delete this.marks[mageMarkKey(ref)];
      parts.push(spot.name + " " + old + " → " + value);
      if (spot.card && ["power", "block"].includes(String(ref).split(":")[2])) this.grew(spot.card, before, spot.whole());
      if (spot.card) this.fresh(spot.card);
      // 饥渴之刃：一次对调只算它被替换一次（两个数位都在它身上也是一次）
      if (spot.card && !fed.has(spot.card)) { fed.add(spot.card); this.thirsty(spot.card); }
      this.provoke(spot.foe);
      this.replaced();
    }
    this.stats.swaps += 1;
    this.note("对调：" + parts.join("，") + "。");
  }
  // 解除束缚能选的数（v0.35）：还有锁着（固化、能解锁）的位的数——手牌上的数、敌人的意图和生命、你的生命 / 生命上限 / 金币
  lockList(card) {
    const out = [];
    for (const other of this.hand) {
      if (other === card) continue;
      for (const [field, num] of Object.entries(other.n)) if (num.d.some((_, index) => this.cardInk(other, field, index) === "s")) out.push("c:" + other.id + ":" + field);
    }
    for (const foe of this.alive()) {
      if (foe.num?.d.some((_, index) => this.intentInk(foe, index) === "s")) out.push("a:" + foe.id);
      for (let place = 0; place < 3; place += 1) if (foe.hp >= 10 ** place && this.hpInk(foe, place) === "s") { out.push("h:" + foe.id); break; }
    }
    for (const [name, field] of [["hp", "health"], ["max", "maxHealth"], ["gold", "gold"]]) if (String(this[field]).length > this.statLevel(name)) out.push("p:" + name);
    return out;
  }
  // 一个能被解除束缚选中的数叫什么（界面用）
  lockName(target) {
    const [kind, a, b] = String(target).split(":");
    if (kind === "c") { const card = this.hand.find(item => item.id === Number(a)); return card ? mageDef(card).name + "的" + mageFields[b] + " " + mageVal(card.n[b]) : "?"; }
    if (kind === "a" || kind === "h") { const foe = this.foe(Number(a)); return foe ? foe.name + (kind === "a" ? "的意图 " + mageVal(foe.num) : "的生命 " + foe.hp) : "?"; }
    return { hp: "你的生命 " + this.health, max: "你的生命上限 " + this.maxHealth, gold: "你的金币 " + this.gold }[a] ?? "?";
  }
  unlock(target) {
    const [kind, a, b] = String(target).split(":");
    if (kind === "c") { const card = this.hand.find(item => item.id === Number(a)); if (card) (card.keepAt ??= {})[b] = (card.keepAt[b] ?? 0) + 1; }
    else if (kind === "a") { const foe = this.foe(Number(a)); if (foe) foe.pryKeep = (foe.pryKeep ?? 0) + 1; }
    else if (kind === "h") { const foe = this.foe(Number(a)); if (foe) foe.peek = (foe.peek ?? 0) + 1; }
    else if (kind === "p") this.statOpen[a] = (this.statOpen[a] ?? 0) + 1;
    this.note("解除束缚：" + this.lockName(target) + "，这场战斗里多解锁一位。");
  }

  // 两位都是游离的数（灌注的目标）
  num2List(except) {
    const out = [];
    for (const card of this.hand) {
      if (card === except) continue;
      for (const [field, num] of Object.entries(card.n)) {
        if (num.d.length === 2 && this.cardInk(card, field, 0) === "f" && this.cardInk(card, field, 1) === "f") out.push("c:" + card.id + ":" + field);
      }
    }
    for (const foe of this.alive()) {
      if (foe.num?.d.length === 2 && this.intentInk(foe, 0) === "f" && this.intentInk(foe, 1) === "f") out.push("a:" + foe.id);
    }
    return out;
  }

  needs(card) { return mageDef(card).need ?? []; }
  canPlay(card) {
    if (this.status !== "battle" || mageDef(card).unplayable || this.costOf(card) > this.mana) return false;
    const need = this.needs(card);
    // 魔力运转（v0.35）：拿来算的数可以是一位数的符石，也可以是场上能编辑的数字
    const small = this.tokens.filter(token => token.v <= 9).length;
    const usable = mageAnyOps(mageDef(card)) && mageOpsRule !== "tok" && (mageOpsRule === "any" || small) ? small + this.aimRefs(card).length
      : mageDef(card).type === "glyph" || mageSmallOnly.has(card.key) ? small : mageBigOnly.has(card.key) ? this.tokens.length - small : this.tokens.length;
    if (need.filter(kind => kind === "tok").length > usable) return false;
    if (need.includes("dig") && this.aimRefs(card).length < 2) return false;
    if (need.includes("lock") && !this.lockList(card).length) return false;
    if (card.key === "ponder" && this.np < 1) return false;
    // Σ 至少要两个一位数的符石
    if (mageDef(card).p.op === "sum" && usable < 2) return false;
    if (need.includes("foe") && !this.alive().length) return false;
    if (need.includes("card") && !this.hand.some(other => this.cardFits(card, other))) return false;
    if (need.includes("pile") && !mageDef(card).p.opt && !this.pileList(card).length) return false;
    if (mageDef(card).costAll && this.mana < 1) return false;
    // 柴薪（p.atkOpt）：手里没有能对调的攻击牌也能打，只打伤害
    if (need.includes("atk") && !mageDef(card).p.atkOpt && !this.hand.some(other => this.atkFits(card, other))) return false;
    if (need.includes("num2") && !this.num2List(card).length) return false;
    if (need.includes("conv") && this.mana + this.np < 1) return false;
    if (card.key === "encore" && !this.turn.last) return false;
    return true;
  }

  pickSel(card, def, sel) {
    const need = def.need ?? [];
    const pick = { toks: [], foe: null, card: null, tiles: [], num: null };
    const wantTok = need.filter(kind => kind === "tok").length;
    if (mageAnyOps(def) || need.includes("dig")) {
      // v0.35：魔力运转拿来算的数（符石或能编辑的数字）、魔力灌注对调的两个数字。give：选哪一种摆法（glyphOptions 的下标，不给就用默认）
      const dig = need.includes("dig");
      const ops = this.opsOf(card, sel, !dig);
      if (!ops || ops.length !== (dig ? need.filter(kind => kind === "dig").length : wantTok)) return null;
      if (!dig && !mageOpsAllowed(def, ops)) return null;
      pick.ops = ops;
      pick.toks = ops.filter(item => item.token).map(item => item.token);
      if (dig) { if (!this.exchangeOk(ops[0].ref, ops[1].ref)) return null; }
      else {
        const plan = this.glyphOptions(def, ops);
        if (!plan) return null;
        pick.give = Number.isInteger(sel.give) && plan.list[sel.give] ? sel.give : plan.pick;
      }
    } else {
      const ids = sel.tok ?? [];
      if (ids.length !== wantTok || new Set(ids).size !== ids.length) return null;
      for (const id of ids) {
        const token = this.tokens.find(item => item.id === id);
        if (!token) return null;
        pick.toks.push(token);
      }
      // 两位数的符石不能再熔铸、拼接
      if ((def.type === "glyph" || mageSmallOnly.has(card.key)) && pick.toks.some(token => token.v > 9)) return null;
      // 星陨连矢只收两位数的符石（v0.37）
      if (mageBigOnly.has(card.key) && pick.toks.some(token => token.v <= 9)) return null;
      if (card.key === "splice" && pick.toks[0].v < 1) return null;
    }
    if (need.includes("lock")) {
      if (!this.lockList(card).includes(sel.lock)) return null;
      pick.lock = sel.lock;
    }
    if (need.includes("foe") && !(pick.foe = this.foe(sel.foe))) return null;
    if (need.includes("card") && !(pick.card = this.hand.find(other => other.id === sel.card && this.cardFits(card, other)))) return null;
    if (need.includes("pile")) {
      // 那堆牌里没得选、而这张牌允许空着打（p.opt）时可以不选；有得选就一定要选一张
      const list = this.pileList(card);
      pick.pile = list.find(other => other.id === sel.pile) ?? null;
      if (!pick.pile && (list.length || !def.p.opt)) return null;
    }
    if (def.costAll && this.mana < 1) return null;
    if (need.includes("atk")) {
      // 有能选的攻击牌就一定要选一张；柴薪（p.atkOpt）手里没得选时可以空着打
      const fits = this.hand.filter(other => this.atkFits(card, other));
      pick.card = fits.find(other => other.id === sel.card) ?? null;
      if (!pick.card && (fits.length || !def.p.atkOpt)) return null;
    }
    if (need.includes("tile")) {
      const [a, b] = sel.tiles ?? [];
      if (!(a >= 1 && b >= 1 && a <= 9 && b <= 9 && a !== b)) return null;
      pick.tiles = [a, b];
    }
    if (need.includes("stat")) {
      // 现实编辑（v0.35）还能选生命上限
      if (!(card.key === "realedit" ? ["hp", "max", "gold"] : ["hp", "gold"]).includes(sel.stat)) return null;
      pick.stat = sel.stat;
    }
    if (need.includes("conv")) {
      // 能量转换：从哪一种换出去、换几点。费用已经算过，换出去的不能超过手里有的
      const from = sel.conv?.from, count = Number(sel.conv?.n);
      if ((from !== "mana" && from !== "np") || !(count >= 1) || count > this[from] - (from === "mana" ? this.costOf(card) : 0)) return null;
      pick.conv = { from, n: Math.floor(count) };
    }
    if (need.includes("num2")) {
      if (!this.num2List(card).includes(sel.num)) return null;
      pick.num = sel.num;
    }
    if (card.key === "split" && pick.toks[0].v < 1) return null;
    return pick;
  }

  // ── 打出一张牌 ──
  play(id, sel = {}) {
    if (this.status !== "battle") return false;
    const card = this.hand.find(item => item.id === id);
    if (!card) return false;
    const def = mageDef(card);
    const cost = this.costOf(card);
    if (def.unplayable || cost > this.mana) return false;
    const pick = this.pickSel(card, def, sel);
    if (!pick) return false;
    this.notes = [];
    this.spendMana(cost);
    // 法力燃烧：费用是“全部法力”。升级版在手里时法力就能编辑（v0.35）；打出后这回合法力也一直能编辑。
    // v0.36：法力能编辑时花到 0 就进 10，不管是哪张牌花的（spendMana → setBar），这里不再单独判
    if (def.costAll) {
      if (def.p.hold || def.p.open) this.turn.manaOpen = true;
      pick.spent = this.mana;
      this.spendMana(this.mana);
      this.mana = 0;
    }
    this.hand = this.hand.filter(item => item !== card);
    const before = { hp: this.foes.map(foe => foe.hp), guard: this.foes.map(foe => foe.block), block: this.block };
    // 锋利 / 坚固：落在这张牌伤害 / 护盾数位上的附魔，每个 +2
    const honed = (field, ench) => (card.n[field]?.d ?? []).reduce((sum, _, index) =>
      sum + (this.marks?.["c:" + card.id + ":" + field + ":" + index]?.k === ench ? mageEnchants[ench].v : 0), 0);
    // 进 10 加成（card.boost）：这回合分到这张牌上的 +10、+20……多段攻击每一段都吃到
    pick.power = card.n.power ? mageVal(card.n.power) + honed("power", "keen") + (card.boost?.power ?? 0) : 0;
    pick.extraBlock = honed("block", "sturdy") + (card.boost?.block ?? 0);
    let repeats = 1 + card.twice;
    if (def.type === "attack" && this.turn.doubleNext) {
      repeats += 1;
      this.turn.doubleNext = false;
    }
    if (def.type === "attack" && this.turn.echo) {
      repeats += 1;
      this.turn.echo = false;
    }
    // 连锁反应：每回合打出的第三张攻击 / 技能牌多结算一次（魔力运转和能力牌不计数）
    const spell = def.type === "attack" || def.type === "skill";
    if (spell) this.turn.plays = (this.turn.plays ?? 0) + 1;
    if (this.powers.cascade && spell && this.turn.plays === 3) {
      repeats += 1;
      this.fire("cascade");
      this.note("连锁反应：这张牌结算两次。");
    }
    // 回响咒要用的：上一张攻击 / 技能牌打出时的样子（只记不用选符石、手牌、地面的牌）
    if (spell && card.key !== "encore" && !(def.need ?? []).some(kind => kind !== "foe")) {
      this.turn.last = { card: JSON.parse(JSON.stringify(card)), power: pick.power, extraBlock: pick.extraBlock, foe: pick.foe?.id ?? null };
    }
    // 整十律：攒着的翻倍用在这张攻击牌上
    if (def.type === "attack" && this.tenReady) {
      this.tenReady = false;
      this.hitMult = 2;
      this.fire("tenfold");
      this.note("整十律：伤害翻倍。");
    }
    for (let pass = 0; pass < repeats; pass += 1) this.resolve(card, def, pick, pass);
    this.hitMult = 1;
    // 流星雨（v0.35）：每打出一次，这场战斗里费用 −1
    if (def.p.cut) card.cut = (card.cut ?? 0) + def.p.cut;
    // 三相咏唱（v0.35）：这回合打出过三种不同类型的牌，第一次凑齐时给奖励
    (this.turn.types ??= {})[def.type] = 1;
    if (this.powers.triad && !this.turn.triad && Object.keys(this.turn.types).length >= 3) {
      this.turn.triad = true;
      this.fire("triad");
      this.setBar("mana", this.mana + 1);
      this.draw(1 + this.powers.triad);
      this.note("三相咏唱：法力 +1，抽 " + (1 + this.powers.triad) + " 张牌。");
    }
    // 汲取：落在攻击牌伤害数位上的，每个回复 2 点生命
    const sip = def.type === "attack" ? honed("power", "leech") : 0;
    if (sip && this.health > 0) {
      const life = this.health;
      this.health = Math.min(this.maxHealth, this.health + sip);
      this.note("汲取：回复 " + sip + " 点生命。");
      this.selfZero("hp", life);
    }

    const dealt = this.foes.reduce((sum, foe, index) => sum + before.hp[index] - foe.hp, 0);
    const kills = this.foes.filter((foe, index) => before.hp[index] > 0 && foe.hp <= 0).length;
    const summary = [];
    // 打死的敌人生命可以是负数：把打到了多少写出来
    const ends = this.foes.filter((foe, index) => before.hp[index] > 0 && foe.hp <= 0).map(foe => foe.hp);
    if (dealt > 0) summary.push("造成 " + dealt + " 点伤害" + (kills ? "，击破 " + kills + " 名敌人（生命打到 " + ends.join("、") + "）" : ""));
    if (this.block > before.block) summary.push("护盾 +" + (this.block - before.block));
    this.message = def.name + (summary.length ? "：" + summary.join("，") + "。" : "。") + (this.notes.length ? " " + this.notes.join(" ") : "");

    // 序章：下一张攻击 / 技能牌打出后回到手里（牌面的数字原样带回来），消耗牌不回
    if (this.turn.rebound && spell && card.key !== "overture" && !def.exhaust && this.hand.length < 10) {
      this.turn.rebound = false;
      card.twice = 0;
      this.hand.push(card);
      this.message += " " + def.name + "回到了手里。";
    } else {
      if (def.type !== "power") (def.exhaust ? this.exhaust : this.discard).push(card);
      this.settle(card);
    }
    if (def.type === "attack") this.boomerangs(card);
    this.syncTens();
    this.stats.casts += 1;
    if (!this.checkVictory() && this.health <= 0) this.fall();
    return true;
  }

  resolve(card, def, pick, pass) {
    const p = def.p;
    const power = pick.power;
    const times = this.timesOf(card);
    const block = card.n.block ? mageVal(card.n.block) + (pick.extraBlock ?? 0) : 0;
    const near = (count = times, value = power) => {
      for (let i = 0; i < count; i += 1) {
        const foe = this.nearest();
        if (!foe) return;
        this.hit(foe, value, true);
      }
    };
    const zone = () => {
      const range = this.rangeOf(card);
      for (const foe of this.alive()) if (range.includes(foe.pos)) for (let i = 0; i < times; i += 1) this.hit(foe, power, true);
    };
    const all = (value = power) => { for (const foe of this.alive()) for (let i = 0; i < times; i += 1) this.hit(foe, value, true); };

    switch (card.key) {
      case "needle": case "flash": case "chain": case "hone": case "finale": case "resonant": near(); break;
      case "ward": case "ripple": case "backflow": case "bulwark": case "emperor": this.block += block; if (p.draw) this.draw(p.draw); break;
      // ── v0.37 新攻击牌 ──
      // 饥渴之刃：多打的次数（fed）在 timesOf 里；回旋飞刃：回手在 play 的 boomerangs 里
      case "thirst": case "boomerang": near(); break;
      // 星陨连矢：用掉一个两位数符石，十位是次数、个位是每次伤害（50 = 5 次 0 伤害）。结算两次时第二次用同一个数
      case "starvolley":
        if (pass === 0) { pick.value = pick.toks[0].v; this.useToken(pick.toks[0]); }
        near(times * Math.floor(pick.value / 10), pick.value % 10);
        break;
      // 运转之矢：本回合上一个运转的得数（没打过运转是 0）
      case "glypharrow": near(times, this.turn.glyphValue ?? 0); break;
      // 断罪之镰：打完它生命个位是 0（还活着）就再打 more 次；再打的那几下不再看个位
      case "doomscythe": {
        const foe = pick.foe;
        for (let i = 0; i < times; i += 1) this.hit(foe, power, true);
        if (foe.hp > 0 && foe.hp % 10 === 0) {
          this.note("断罪之镰：" + foe.name + "的生命个位是 0，再打 " + (p.more ?? 2) + " 次。");
          for (let i = 0; i < (p.more ?? 2); i += 1) this.hit(foe, power, true);
        }
        break;
      }
      // 柴薪：先打，再和选中的攻击牌对调整个伤害数字（只在第一次结算时对调，不然结算两次会换回去）
      case "kindle":
        near();
        if (pass === 0 && pick.card && this.hand.includes(pick.card) && this.atkFits(card, pick.card)) this.kindleTrade(card, pick.card);
        break;
      // 缴械斩：这张牌伤害的个位和它意图的个位对调（替换，不算进 10；意图个位锁着也行，铭刻的不行），再按对调后的伤害打
      case "disarm": {
        const foe = pick.foe;
        if (pass === 0) {
          const num = card.n.power, last = num.d.length - 1, intent = foe.num, at = intent ? intent.d.length - 1 : -1;
          if (!intent) this.note(foe.name + "没有意图数字，对调不了。");
          else if (intent.k[at] === "c" || this.cardInk(card, "power", last) === "c") this.note("铭刻的数字对调不了。");
          else {
            const mine = num.d[last], theirs = intent.d[at];
            num.d[last] = theirs;
            intent.d[at] = mine;
            if (card.reso) delete card.reso.power;   // 魔力共鸣这回合加的数随旧值一起没了
            // 附魔跟着数字走
            this.marks ??= {};
            const keyCard = "c:" + card.id + ":power:" + last, keyFoe = "a:" + foe.id + ":" + at;
            const markCard = this.marks[keyCard], markFoe = this.marks[keyFoe];
            if (markFoe) this.marks[keyCard] = markFoe; else delete this.marks[keyCard];
            if (markCard) this.marks[keyFoe] = markCard; else delete this.marks[keyFoe];
            pick.power += theirs - mine;
            this.note("缴械：伤害 " + mine + " ↔ " + foe.name + "的意图个位 " + theirs + "。");
            this.stats.swaps += 1;
            this.replaced();
            this.provoke(foe);
            // 支配意志：每回合第一次替换敌人的意图，奥能 +1（和拿符石换意图一样）
            if (this.powers.usurp && !this.turn.usurped) { this.turn.usurped = true; this.fire("usurp"); this.note("支配意志：奥能 +1。"); this.setBar("np", this.np + 1); }
          }
        }
        for (let i = 0; i < times; i += 1) this.hit(foe, pick.power, true);
        break;
      }
      // 反噬之矢：按它头上显示的攻击意图算（shownAttack：够不着、失衡也照算；不攻击是 0）的 mult 倍
      case "backlash": {
        const value = this.shownAttack(pick.foe) * (card.n.mult ? mageVal(card.n.mult) : 2);
        for (let i = 0; i < times; i += 1) this.hit(pick.foe, value, true);
        break;
      }
      // ── v0.33 ──
      // 临时权限：peekTurn（生命）和 pry（意图）都只管这一回合，startTurn 里清掉。先解锁再打，所以这一下正好打到 0 也算进 10
      case "analyze":
        for (const foe of this.alive()) foe.peekTurn = (foe.peekTurn ?? 0) + 1 + (this.turn.zeros > 0 ? 1 : 0);
        this.draw(p.draw);
        break;
      case "feint": pick.foe.pry = (pick.foe.pry ?? 0) + 1; this.hit(pick.foe, power, true); break;
      case "glimpse": pick.foe.peekTurn = (pick.foe.peekTurn ?? 0) + 1; this.draw(p.draw); break;
      // 彻底看穿（v0.35）：改成技能，不造成伤害
      case "expose": pick.foe.peekTurn = 9; pick.foe.pry = 9; if (power) this.hit(pick.foe, power, true); break;
      case "unbindmana": this.turn.manaOpen = true; this.turn.npOpen = true; this.draw(p.draw); break;
      // 处决（v0.35）：最多打到下一个整十；正好停在整十、生命个位能编辑就进 10（见 hit）
      case "execute": this.capTen = true; all(); this.capTen = false; break;
      // 法力燃烧：花到 0 的进 10 在付费用时就判了（spendMana）
      case "manaburn": near(times * (pick.spent ?? 0)); break;
      case "carryup": case "tenform": {
        const target = pick.card, field = this.numField(target);
        if (!field || !this.hand.includes(target)) break;
        const num = target.n[field], was = mageVal(num), open = this.cardInk(target, field, num.d.length - 1) === "f";
        if (card.key === "carryup" && was % 10 === 0) break;
        const keep = card.key === "tenform" && p.stay;
        // 只管这一回合的：记下原来的数，离手或回合结束时变回去（settle）
        // 本场的十全术式把数改成了别的值：魔力共鸣这回合加的数随旧值一起没了（v0.37）
        if (keep) { if (target.temp?.field === field) target.temp = null; if (target.reso) delete target.reso[field]; }
        else if (!target.temp) target.temp = { field, num: JSON.parse(JSON.stringify(num)) };
        if (card.key === "carryup") mageSetVal(num, was + 10 - was % 10);
        else { num.d = [1, 0]; num.k = ["f", "f"]; }
        this.note(mageDef(target).name + "的" + mageFields[field] + " " + was + " → " + mageVal(num) + "。");
        // 一个 0 新出现在能编辑的个位上（改之前个位能编辑、原来不是 0）：进 10
        this.cardZero(target, field, was, open);
        this.grew(target, was, mageVal(num));
        this.fresh(target);
        break;
      }
      case "surgehit": if (this.turn.zeros > 0) all(); else near(); break;
      case "loopward": this.block += block * (this.turn.zeros > 0 ? 2 : 1); break;
      case "eureka": this.draw(p.draw); if (p.mana) this.setBar("mana", this.mana + p.mana); break;
      case "aimcarry": this.turn.aim = { id: pick.card.id, all: Boolean(p.all) }; break;
      case "bastion": this.block += Math.floor((this.carry ?? 0) / 2); if (p.draw) this.draw(p.draw); break;
      case "reckon": all(this.carry ?? 0); break;
      case "retrieve": case "seek": {
        const pile = card.key === "seek" ? "drawPile" : "discard";
        if (pick.pile && this[pile].includes(pick.pile) && this.hand.length < 10) {
          this[pile] = this[pile].filter(item => item !== pick.pile);
          this.hand.push(pick.pile);
          mageEffectListeners.get(this)?.({ kind: "draw", id: pick.pile.id });
          this.note(mageDef(pick.pile).name + "回到了手里。");
        }
        for (let i = 0; i < (p.tokens ?? 0); i += 1) this.randomToken();
        break;
      }
      case "gleanbolt": near(); this.bury(pick.pile); break;
      case "review": this.bury(pick.pile); this.draw(p.draw); break;
      case "selfdestruct": {
        // 先炸自己（护盾可以挡），自己倒下了就没有后面那一下
        const life = this.health, lost = this.strike(mageVal(card.n.self));
        this.note(lost ? "自爆术：你失去 " + lost + " 点生命。" : "自爆术：护盾把爆炸全挡下了。");
        this.selfZero("hp", life);
        if (this.health > 0) all();
        break;
      }
      case "voidblade": near(); break;
      case "blank": this.draw(mageVal(card.n.draw)); break;
      case "sagestone": this.setBar("mana", this.mana + mageVal(card.n.mana)); break;
      case "foolgold": {
        const coins = mageVal(card.n.gold), purse = this.gold;
        this.gold += coins;
        this.note(coins ? "愚者的金币：你得到 " + coins + " 枚金币。" : "愚者的金币：什么也没有变出来。");
        this.selfZero("gold", purse);
        break;
      }
      case "pact": {
        const life = this.health, lost = this.strike(mageVal(card.n.self));
        this.note(lost ? "魔鬼契约：你失去 " + lost + " 点生命。" : "魔鬼契约：护盾替你付了代价。");
        this.selfZero("hp", life);
        if (this.health > 0) { this.setBar("mana", this.mana + mageVal(card.n.mana)); this.draw(p.draw); }
        break;
      }
      case "hypnosis": {
        const foe = pick.foe;
        if (!foe.num || !this.act(foe).a || foe.num.k.includes("c")) { this.note(foe.name + "不受催眠。"); break; }
        const was = mageVal(foe.num), open = this.intentInk(foe, foe.num.d.length - 1) === "f";
        foe.num.d = String(mageVal(card.n.spell)).split("").map(Number);
        foe.num.k = foe.num.d.map(() => "s");
        this.note(foe.name + "被催眠了：这回合的攻击变成 " + mageVal(foe.num) + " 点。");
        this.noteZero("a:" + foe.id, was, mageVal(foe.num), open);
        break;
      }
      case "sweep": case "trail": case "echo": case "recite": case "attune": case "meteor": zone(); break;
      case "embers": near(times * (1 + (this.turn.zeros ?? 0))); break;
      case "plus": case "minus": case "times": case "divide": case "equal": case "comp": case "square": case "sum": case "erase":
        this.glyph(card, def, pick);
        if (p.draw) this.draw(p.draw);
        if (p.block) this.block += p.block;
        break;
      case "steal": {
        const attack = this.attackOf(pick.foe);
        for (let i = 0; i < times; i += 1) this.hit(pick.foe, power, true);
        // 法术造出了一个 0 符石：新 0，进 10（溢出了也算）
        const got = this.gainToken(attack % 10);
        if (attack % 10 === 0) this.zeroHit(got ? "k:" + this.tokens[this.tokens.length - 1].id : null);
        if (p.draw) this.draw(p.draw);
        break;
      }
      case "seal": for (const pos of this.rangeOf(card)) this.traps.push({ pos, dmg: power, uses: p.uses ?? 1 }); break;
      case "refill": this.setBar("np", this.np + mageVal(card.n.refill)); break;   // 冥想：可以超过上限
      // ── 咏唱：牌和牌之间的配合（v0.28）──
      case "overture": this.turn.rebound = true; if (p.draw) this.draw(p.draw); break;
      case "twincast": this.turn.doubleNext = true; if (p.draw) this.draw(p.draw); break;
      case "encore": {
        // 把上一张攻击 / 技能牌按打出时的样子再结算一次；原来选的敌人倒下了就改打最近的
        const last = this.turn.last;
        if (!last) break;
        const again = JSON.parse(JSON.stringify(last.card));
        const target = last.foe == null ? null : this.foe(last.foe) ?? this.nearest();
        if (last.foe != null && !target) break;
        this.note("回响咒：" + mageDef(again).name + "再结算一次。");
        this.resolve(again, mageDef(again), { toks: [], foe: target, card: null, tiles: [], num: null, power: last.power, extraBlock: last.extraBlock }, 0);
        break;
      }
      case "transcribe": {
        // 摹写：手里一张牌原样抄一份（改过的数字、潮涌的十位都带着），只在这场战斗里
        if (this.hand.length >= 10) { this.note("手牌满了，抄不下。"); break; }
        const copy = JSON.parse(JSON.stringify(pick.card));
        copy.id = this.nextId++;
        this.hand.push(copy);
        if (p.draw) this.draw(p.draw);
        break;
      }
      // 能量转换 v0.35 起是能力（走 addPower）；沉思：拿 1 点奥能换 1 点法力
      case "ponder":
        if (this.spendNp(1)) { this.note("沉思：法力 +1。"); this.setBar("mana", this.mana + 1); }
        if (p.draw) this.draw(p.draw);
        break;
      // ── v0.35 新牌：随机给魔力运转（这场战斗有效）──
      case "improv": this.giveCard(this.makeGlyph(p.up)); break;
      case "stockpile":
        for (let i = 0; i < (p.add ?? 2); i += 1) this.drawPile.splice(Math.floor(this.rand() * (this.drawPile.length + 1)), 0, this.makeGlyph());
        this.note("运转储备：" + (p.add ?? 2) + " 张随机魔力运转洗进了抽牌堆。");
        if (p.draw) this.draw(p.draw);
        break;
      case "glyphchain": for (let i = 0; i < Math.min(p.cap ?? 3, this.turn.glyphs); i += 1) this.giveCard(this.makeGlyph()); break;
      case "realedit":
        this.statOpen[pick.stat] = (this.statOpen[pick.stat] ?? 0) + (p.lv ?? 1);
        this.note("现实编辑：" + mageStatName(pick.stat) + "这场战斗里多解锁 " + (p.lv ?? 1) + " 位。");
        this.addPower(card, def);
        break;
      case "unbound": this.unlock(pick.lock); break;
      case "spark":
        this.setBar("np", Math.min(Math.max(this.np, this.npMax), this.np + mageVal(card.n.refill)));
        if (p.draw) this.draw(p.draw);
        break;
      case "condense": near(); for (let i = 0; i < (p.tokens ?? 1); i += 1) this.randomToken(); break;
      // 奥术箭 / 奥术屏障（v0.35）：倍率是牌面上的数字，升级后能换
      case "bolt":
        if (pass === 0) { pick.value = pick.toks[0].v; this.useToken(pick.toks[0]); }
        near(times, pick.value * (card.n.mult ? mageVal(card.n.mult) : p.mult ?? 2));
        break;
      case "scroll": this.block += block; this.draw(p.draw); break;
      case "numshield": { const value = pick.toks[0].v; this.useToken(pick.toks[0]); this.block += value * (card.n.mult ? mageVal(card.n.mult) : p.mult ?? 2); break; }
      case "siphon": for (let i = 0; i < p.tokens; i += 1) this.drawToken(); this.draw(p.draw); break;
      // 空间置换（v0.35）：对调的这两格这场战斗里可以编辑（对调走 setTile；数字一样没换成，牌面写了这两格也照样打开）
      case "shift":
        this.swapTiles(pick.tiles[0], pick.tiles[1], true);
        this.openTile(...pick.tiles);
        this.draw(p.draw);
        if (p.block) this.block += p.block;
        break;
      case "unink": pick.card.loose = 9; this.draw(p.draw); break;   // 整张牌的数字全部解锁（v0.32）
      case "peek": { const slot = p.stay ? "peek" : "peekTurn"; pick.foe[slot] = (pick.foe[slot] ?? 0) + 1; this.hit(pick.foe, power, true); break; }
      // 识破招式（v0.35）：所有敌人
      case "pry":
        if (pick.foe) pick.foe.pry = (pick.foe.pry ?? 0) + (p.lv ?? 1);
        else for (const foe of this.alive()) foe.pry = (foe.pry ?? 0) + (p.lv ?? 1);
        this.block += block;
        break;
      case "raze": {
        // 先打，再把它生命的个位抹成 0（不到 10 就直接没了）；个位是铭刻的抹不掉
        const foe = this.nearest();
        near();
        if (!foe || foe.hp <= 0) break;
        if ((foe.hpInk[0] ?? "s") === "c") this.note(foe.name + "的生命是铭刻，抹不掉。");
        else if (foe.hp % 10) {
          const cut = foe.hp % 10, was = foe.hp, open = this.hpInk(foe, 0) === "f";
          this.note(foe.name + "的生命 " + foe.hp + " → " + (foe.hp - cut) + "。");
          foe.hp -= cut;
          mageEffectListeners.get(this)?.({ kind: "hit", id: foe.id, pos: foe.pos, source: "erase", damage: cut, defeated: foe.hp <= 0 && !this.rises(foe) });
          if (p.guard) this.block += cut;
          // 法术把它生命的个位抹成了 0：这个个位能编辑才算进 10（总规则）
          this.noteZero("h:" + foe.id, was, foe.hp, open);
        }
        break;
      }
      // 地震术（v0.37）：打乱 1~9 号格，打乱的格子本场都能编辑（数字改了的走 setTile，没挪动的也一起打开）
      case "quake": {
        const ground = [...this.tiles];
        for (let i = 9; i > 1; i -= 1) { const j = 1 + Math.floor(this.rand() * i); [ground[i], ground[j]] = [ground[j], ground[i]]; }
        for (let i = 1; i <= 9; i += 1) this.setTile(i, ground[i]);
        this.openTile(1, 2, 3, 4, 5, 6, 7, 8, 9);
        this.note("地面数字被打乱了，本场都能编辑。");
        for (const foe of this.alive()) this.hit(foe, this.tiles[foe.pos] + (p.plus ?? 0), true);
        if (p.draw) this.draw(p.draw);
        break;
      }
      // 魔箭齐射：升级版把上回合打的魔力运转也算上（v0.35）
      case "volley": near(times * ((p.base ?? 1) + this.turn.glyphs + (p.two ? this.lastGlyphs ?? 0 : 0))); break;
      // 余辉结界（v0.35）：从抽牌堆抽魔力运转（抽牌堆没有就看弃牌堆），它们这场战斗里保留
      case "afterglow": {
        this.block += block;
        for (let i = 0; i < (p.glyphs ?? 0); i += 1) {
          const pile = ["drawPile", "discard"].find(name => this[name].some(item => mageDef(item).type === "glyph"));
          if (!pile || this.hand.length >= 10) break;
          const list = this[pile].filter(item => mageDef(item).type === "glyph");
          const got = pile === "drawPile" ? list[list.length - 1] : this.pick(list);
          this[pile] = this[pile].filter(item => item !== got);
          got.held = true;
          this.giveCard(got);
          this.note(mageDef(got).name + "到了手里，这场战斗里保留。");
        }
        if (p.per) this.block += p.per * this.turn.glyphs;
        if (p.draw) this.draw(p.draw);
        break;
      }
      case "ley": for (const foe of this.alive()) this.hit(foe, this.tiles[foe.pos] * p.mult + (p.plus ?? 0), true); break;
      // 分裂咒（v0.35）：不再减伤害，改成多打 n 次；代价是那张牌的所有数字这场战斗都不能再改
      case "split": {
        const n = Math.min(p.cap, pick.toks[0].v);
        this.useToken(pick.toks[0]);
        pick.card.plus = (pick.card.plus ?? 0) + n;
        pick.card.lockAll = true;
        this.note(mageDef(pick.card).name + "多造成 " + n + " 次伤害，它的数字这场战斗不能再改。");
        break;
      }
      case "reality": this.turn[pick.stat] = Number(this.turn[pick.stat] || 0) + 1; break;
      case "mold": this.turn.max = Number(this.turn.max || 0) + 1; break;
      // 魔力共鸣（v0.37 只管本回合）：加的数记在牌上（card.reso），回合结束时减回去（fadeResonance）。
      // 这回合里那个数又被替换或运转改成别的值，加成就随旧值一起没了（spot 的 set / wide 里清掉 reso）
      case "resonate": {
        const add = card.n.add ? mageVal(card.n.add) : p.add ?? 2;
        for (const other of this.hand) {
          let touched = false;
          for (const field of ["power", "block"]) {
            if (!other.n[field] || (field === "power" && other.lock) || other.lockAll) continue;
            // 加完个位新变成 0（8 ＋ 2）、个位能编辑：这是算出来的新 0，进 10（不是替换）
            const was = mageVal(other.n[field]), open = this.cardInk(other, field, other.n[field].d.length - 1) === "f";
            mageSetVal(other.n[field], was + add);
            (other.reso ??= {})[field] = (other.reso[field] ?? 0) + add;
            // 这回合进位术、十全术式改过的数，离手时要变回原来的数（settle）：原来的数也一起加上，减的时候才对得上
            if (other.temp?.field === field) mageSetVal(other.temp.num, mageVal(other.temp.num) + add);
            this.cardZero(other, field, was, open);
            touched = true;
          }
          // 共鸣算替换（符文壁垒一直这么算）：碰到的饥渴之刃也多打一次（v0.37，提案里共鸣就是它的配合牌）
          if (touched) { this.grew(other, 0, 1); this.fresh(other); this.thirsty(other); }
        }
        this.replaced();
        break;
      }
      case "infuse": {
        // 魔力灌注（v0.35）：两个能编辑的数字对调
        if (pick.ops) { this.exchange(pick.ops[0].ref, pick.ops[1].ref); break; }
        const [a, b] = pick.toks;
        const target = pick.num.startsWith("c:") ? this.spot(pick.num + ":0") : this.spot(pick.num + ":0");
        const second = this.spot(pick.num + ":1");
        const before = target.whole();
        const values = [a.v, b.v];
        this.useToken(a);
        this.useToken(b);
        target.set(values[0]);
        second.set(values[1]);
        this.replaced();
        if (target.card && ["power", "block"].includes(pick.num.split(":")[2])) this.grew(target.card, before, target.whole());
        if (target.card) this.fresh(target.card);
        break;
      }
      case "meld": case "splice": {
        // 熔铸：两个符石相加，合成一个；符文拼接：先选的做十位，拼成一个两位数。两个符石上的附魔随机留下一个
        const [a, b] = pick.toks;
        const value = card.key === "meld" ? a.v + b.v : a.v * 10 + b.v;
        const kept = this.shuffle([a.e, b.e].filter(Boolean))[0] ?? null;
        this.useToken(a, false);
        this.useToken(b, false);
        this.note(card.key === "meld" ? a.v + " ＋ " + b.v + " 熔成了 " + value + "。" : a.v + " 和 " + b.v + " 拼成了 " + value + "。");
        const got = this.gainToken(value, kept);
        // 合成出一个个位是 0 的新符石：新 0，进 10（v0.37：新造出来的符石都算，4 ＋ 6 → 10、3 和 0 → 30、0 ＋ 0 → 0 都算）
        if (value % 10 === 0) this.zeroHit(got ? "k:" + this.tokens[this.tokens.length - 1].id : null);
        break;
      }
      case "allin": {
        const values = this.tokens.map(token => token.v);
        for (const token of [...this.tokens]) this.useToken(token);
        for (const value of values) all(value);
        // v0.35：敌人身上每个能编辑的数字（意图、生命、特性）复制成一个符石
        if (pass === 0) {
          const copies = [];
          for (const ref of this.aimRefs(card)) if ("ahts".includes(ref[0])) copies.push(this.spot(ref).value);
          for (const value of copies) this.gainToken(value);
          if (copies.length) this.note("魔力倾泻：复制了 " + copies.join("、") + "。");
        }
        break;
      }
      case "skyfall": if (card.all) all(); else near(); break;
      case "grand": all(); break;
      case "decimal":
        for (const foe of this.alive()) {
          if (!foe.num || !this.act(foe).a || foe.num.k.includes("c")) continue;
          // ÷10 算出来的个位新变成 0（5 → 0、105 → 10），意图的个位能编辑：进 10
          const was = mageVal(foe.num), open = this.intentInk(foe, foe.num.d.length - 1) === "f";
          foe.num.d.pop();
          foe.num.k.pop();
          if (!foe.num.d.length) { foe.num.d = [0]; foe.num.k = ["s"]; }
          this.noteZero("a:" + foe.id, was, mageVal(foe.num), open);
        }
        break;
      // 逆转术是把生命的十位和个位对调，和替换一样不算进 10（3 → 30 的那个 0 是原来就有的十位）
      case "invert": {
        const foe = pick.foe;
        if (foe.hpInk.includes("c")) { this.note(foe.name + "的生命是铭刻，无效。"); break; }
        const tens = Math.floor(foe.hp / 10) % 10, ones = foe.hp % 10;
        foe.hp += (ones - tens) * 10 + (tens - ones);
        break;
      }
      default: if (def.type === "power") this.addPower(card, def);
    }
  }

  addPower(card, def) {
    this.powerList.push({ key: card.key, up: card.up });
    switch (card.key) {
      case "sea": this.npMax += def.p.v ?? 1; this.setBar("np", this.np + (def.p.v ?? 1)); break;
      case "zeroecho": this.powers.zeroecho = (this.powers.zeroecho ?? 0) + 1; if (def.p.np) this.powers.zeroNp = (this.powers.zeroNp ?? 0) + def.p.np; break;
      case "atlas":
        if (!this.powers.atlas || (def.p.free && this.powers.atlas < 2)) this.turn.freeTile = Boolean(def.p.free);
        this.powers.atlas = Math.max(this.powers.atlas ?? 0, def.p.free ? 2 : 1);
        break;
      case "wellspring":
        if (!this.powers.wellspring || (def.p.free && this.powers.wellspring < 2)) this.turn.freeBar = Boolean(def.p.free);
        this.powers.wellspring = Math.max(this.powers.wellspring ?? 0, def.p.free ? 2 : 1);
        break;
      // 支配意志、魔术技巧（v0.35）不再给免费替换，效果在 swap 里
      case "usurp": this.powers.usurp = (this.powers.usurp ?? 0) + 1; break;
      case "deft": this.powers.deft = (this.powers.deft ?? 0) + 1; break;
      default: this.powers[card.key] = (this.powers[card.key] ?? 0) + (def.p.v ?? 1);
    }
  }

  // ── 回合 ──
  setIntent(foe) {
    const act = this.act(foe);
    const text = act.a ?? act.g ?? act.grow ?? act.curse;
    foe.num = text ? mageNum(text, "foe") : null;
    if (act.a && foe.bonus) mageSetVal(foe.num, mageVal(foe.num) + foe.bonus, "s");
  }

  startTurn() {
    this.round += 1;
    this.mana = Math.max(0, this.maxMana - (this.drain ?? 0));
    this.drain = 0;
    this.block = 0;
    this.sealed = this.sealNext;
    this.np = Math.max(0, this.npMax - this.sealNext);
    this.sealNext = 0;
    this.ampTurn = 0;
    // 上回合打了几张魔力运转（升级的魔箭齐射用）；每场第一回合是 0
    this.lastGlyphs = this.round > 1 ? this.turn?.glyphs ?? 0 : 0;
    this.turn = { glyphs: 0, freeHand: false, freeFoe: false,
      freeTile: this.powers.atlas === 2, freeBar: this.powers.wellspring === 2, doubleNext: false, hp: 0, max: 0, gold: 0,
      freeAny: this.has("quill"), echo: this.has("echo"),
      // plays：这回合打出了几张攻击 / 技能牌；types：打出过哪几类；last：上一张攻击 / 技能牌（回响咒用）；rebound：序章生效中
      plays: 0, types: {}, last: null, rebound: false, triad: false, surge: false,
      // zeros：这回合进 10 了几次；carryDealt：这回合已经用按钮分出去多少
      // manaOpen / npOpen：这回合法力 / 奥能能不能编辑（能量解构、升级的法力燃烧）；aim：聚焦选中的牌；traitDone：角色特性遗物这回合用过了
      // carriedKeys（v0.36）：这回合已经进过 10 的数字（zeroInfo 的 key），同一个数字每回合只算一次，界面标红；
      // ended：不是你出牌的时候（已经按了结束回合，或者还在回合开始的布置里）。先写 true，布置完（startTurn 最后一行）才放开，
      // 这样回合开始摸符石溢出、溢流圣杯打出来的整十之类都不算进 10
      zeros: 0, carryDealt: 0, manaOpen: false, npOpen: false, aim: null, traitDone: false, carriedKeys: [], ended: true };
    // 留在手里的牌：进 10 加成只管上一回合，清掉；潮涌里开了没用的十位也收回
    for (const card of this.hand) { card.boost = null; this.closeTens(card, true); }
    // 魔力风暴：战斗拖久了，敌人每回合攻击都再涨一截
    if (this.stormOn()) {
      for (const foe of this.alive()) foe.bonus += mageStorm.atk;
      this.note("魔力风暴：所有敌人的攻击 +" + mageStorm.atk + "。");
    }
    this.turn.surge = this.surging();
    if (this.turn.surge) this.note("魔力潮涌：你手牌上的伤害和护盾数字多出一个十位，拿符石去换！");
    if (this.has("scale")) this.block += this.rv("scale");
    if (this.has("belt") && this.round === 1) this.block += mageRelics.belt.v;
    if (this.has("watch") && this.round === 1) this.mana += 1;
    if (this.flow && this.round > 1) this.redrawTokens();
    if (this.has("well")) this.randomToken();
    if (this.has("pouch") && !this.tokens.length) this.gainToken(4 + Math.floor(this.rand() * 3));
    for (const value of this.recalls ?? []) { this.note("归返：符石 " + value + " 回来了。"); this.gainToken(value, "recall"); }
    this.recalls = [];
    for (const foe of this.alive()) {
      // 寒霜：上回合意图上带着寒霜的那一位，新意图的同一位（从个位数起）还是那个数
      const frozen = [];
      if (foe.num) foe.num.d.forEach((digit, index) => { if (this.marks?.["a:" + foe.id + ":" + index]?.k === "frost") frozen.push([foe.num.d.length - 1 - index, digit]); });
      this.setIntent(foe);
      if (foe.num) for (const [place, digit] of frozen) {
        const index = foe.num.d.length - 1 - place;
        if (index >= 0 && foe.num.k[index] !== "c") { foe.num.d[index] = digit; this.note(foe.name + "的意图被寒霜冻住一位：" + digit + "。"); }
      }
      foe.peekTurn = 0;
      foe.pry = 0;
    }
    // 意图每回合重写，上面的附魔跟着没了
    for (const key of Object.keys(this.marks ?? {})) if (key[0] === "a") delete this.marks[key];
    for (let i = 0; i < (this.powers.spring ?? 0); i += 1) this.randomToken();
    this.draw(5 + (this.has("hourglass") ? 1 : 0) + (this.has("watch") && this.round === 1 ? mageRelics.watch.v : 0));
    // 运转之书（v0.35）：每回合开始时给一张随机魔力运转
    for (let i = 0; i < (this.powers.glyphbook ?? 0); i += 1) { this.fire("glyphbook"); this.giveCard(this.makeGlyph()); }
    // 潮涌：保留在手里的牌也一起多出十位（新抽的牌在 draw 里处理）
    if (this.turn.surge) for (const card of this.hand) this.openTens(card);
    // 布置完了，从这里起是你的回合：之后的新 0 才算进 10
    this.turn.ended = false;
  }

  moves() {
    const foes = this.alive();
    const occupied = new Set(foes.map(foe => foe.pos));
    return foes.map(foe => {
      const spec = this.spec(foe);
      if (spec.melee) {
        // 近战：每回合朝你走 speed 格，一直走到你面前那格才停（手长的也一样，只是路上就能打到）。
        // 可以越过别的敌人，但不能和别人站同一格——目标格被占就停在它后面最近的空格
        const seat = this.seat();
        const dir = foe.pos > seat ? -1 : 1;
        const steps = Math.min(mageMeleeSpeed(spec), Math.max(0, Math.abs(foe.pos - seat) - 1));
        let next = foe.pos + dir * steps;
        while (next !== foe.pos && occupied.has(next)) next -= dir;
        occupied.delete(foe.pos);
        occupied.add(next);
        return { foe, next };
      }
      const path = spec.path;
      const next = path[this.round % path.length];
      if (next === foe.pos || occupied.has(next)) return { foe, next: foe.pos };
      occupied.delete(foe.pos);
      occupied.add(next);
      return { foe, next };
    });
  }

  strike(amount) {
    const lost = Math.max(0, amount - this.block);
    this.block = Math.max(0, this.block - amount);
    this.health = Math.max(0, this.health - lost);
    return lost;
  }

  endTurn() {
    if (this.status !== "battle") return false;
    this.notes = [];
    // 从这里起是敌人的回合：荆棘、伏印、燃烧这些都不再算进 10（zeroLive）。startTurn 换一个新的 turn
    this.turn.ended = true;
    // 统计：这回合进 10 了几次（0 / 1 / 2 / 3 次以上各有多少回合），首领战另记一份
    const zeroSlot = Math.min(3, this.turn.zeros ?? 0);
    (this.stats.zeroHist ??= [0, 0, 0, 0])[zeroSlot] += 1;
    if (mageEncounters[this.room]?.boss) (this.stats.zeroHistBoss ??= [0, 0, 0, 0])[zeroSlot] += 1;
    // 护佑：还在符石栏里的，每个给等于它一半的护盾（向上取整）
    const shelter = this.tokens.reduce((sum, token) => sum + (token.e === "aegis" ? Math.ceil(token.v / 2) : 0), 0);
    if (shelter) { this.block += shelter; this.note("护佑：护盾 +" + shelter + "。"); }
    for (const foe of this.alive()) foe.scar = Math.floor(foe.scar / 2);
    // 诅咒牌：回合结束时还在手里就发作，用的是牌面上现在的数（换成 0 就不发作）
    for (const card of this.hand) {
      const def = mageDef(card);
      if (!def.hex) continue;
      const amount = card.n.curse ? mageVal(card.n.curse) : 0;
      if (def.hex === "burn" && amount) {
        this.health = Math.max(0, this.health - amount);
        this.note(def.name + "发作，你失去 " + amount + " 点生命。");
      } else if (def.hex === "debt" && amount && this.gold) {
        const paid = Math.min(this.gold, amount);
        this.gold -= paid;
        this.note(def.name + "发作，你失去 " + paid + " 枚金币。");
      } else if (def.hex === "moth" && amount && this.tokens.length) {
        const gone = this.tokens.filter(token => token.e !== "anchor").sort((a, b) => b.v - a.v).slice(0, amount);
        if (!gone.length) continue;
        this.tokens = this.tokens.filter(token => !gone.includes(token));
        this.note(def.name + "发作，你失去符石 " + gone.map(token => token.v).join("、") + "。");
      } else if (def.hex === "drain") {
        this.drain = (this.drain ?? 0) + def.p.drain;
        this.note(def.name + "还在手里，下回合少 " + def.p.drain + " 点法力。");
      }
    }
    if (this.health <= 0 && this.fall()) return true;
    const effect = mageEffectListeners.get(this);
    const kept = [];
    for (const card of this.hand) {
      if (mageDef(card).retain || card.held) kept.push(card);
      else {
        this.discard.push(card);
        effect?.({ kind: "discard", id: card.id });
      }
      this.settle(card);
    }
    this.hand = kept;
    // 魔力共鸣只管本回合：加的数减回去（进位术、十全术式的临时数在上面 settle 里已经变回来了）
    this.fadeResonance();

    // 敌人的回合开始：它们身上燃烧的数字清零并点着它们，然后结算燃烧
    this.ignite("foe");
    for (const foe of this.alive()) {
      if (!(foe.burn > 0)) continue;
      foe.hp = Math.max(0, foe.hp - foe.burn);
      this.note(foe.name + "被烧掉 " + foe.burn + " 点生命。");
      effect?.({ kind: "hit", id: foe.id, pos: foe.pos, source: "burn", damage: foe.burn, defeated: foe.hp <= 0 && !this.rises(foe) });
      foe.burn = mageBurnDecay(foe.burn);
    }
    if (this.checkVictory()) return true;

    // 敌方行动
    let hurt = 0;
    for (const foe of this.alive()) {
      foe.block = 0;
      const act = this.act(foe);
      const actor = { id: foe.id, skin: foe.skin, pos: foe.pos };
      if (this.stunned(foe)) {
        this.note(foe.name + "失去了平衡，这回合没有行动。");
        effect?.({ ...actor, kind: "stun" });
      }
      else if ((act.a || act.stomp !== undefined) && !this.reach(foe)) {
        // 近战还没走到面前：这回合的攻击落空，只是赶路
        this.note(foe.name + "还够不着你。");
        effect?.({ ...actor, kind: "charge" });
      }
      else if (act.a || act.stomp !== undefined) {
        const attack = this.attackOf(foe);
        const strikes = [];
        for (let i = 0; i < (act.x ?? 1); i += 1) {
          const lost = this.strike(this.foeDamage(attack));
          hurt += lost;
          if (effect) strikes.push(lost);
        }
        effect?.({ ...actor, kind: act.stomp === undefined ? "strike" : "stomp", strikes });
        if (this.has("thorns")) this.hit(foe, this.rv("thorns") * (act.x ?? 1), false, "thorns");
      } else if (act.g) {
        foe.block += mageVal(foe.num);
        effect?.({ ...actor, kind: "guard" });
      } else if (act.seal) {
        this.sealNext += act.seal;
        effect?.({ ...actor, kind: "seal" });
      } else if (act.grow) {
        foe.bonus += mageVal(foe.num);
        effect?.({ ...actor, kind: "grow" });
      } else if (act.rob) {
        // 掠夺：拿走你最大的符石，它的攻击永久加上这个数的一半（向上取整）
        const top = this.tokens.reduce((best, token) => (token.e !== "anchor" && (!best || token.v > best.v) ? token : best), null);
        if (top) {
          this.tokens = this.tokens.filter(token => token !== top);
          foe.bonus += mageRobGain(top.v);
          this.note(foe.name + "夺走了符石 " + top.v + "，攻击 +" + mageRobGain(top.v) + "。");
        } else this.note(foe.name + "什么也没夺到。");
        effect?.({ ...actor, kind: "rob" });
      } else if (act.curse) {
        // 下咒：把意图上那个数这么多张诅咒牌洗进抽牌堆。只在这场战斗里有效（不进牌组）；数被换成 0 就落空
        const count = mageVal(foe.num);
        for (let i = 0; i < count; i += 1) {
          const card = this.resetCard({ id: this.nextId++, key: act.card, up: false, perm: 0 });
          this.drawPile.splice(Math.floor(this.rand() * (this.drawPile.length + 1)), 0, card);
        }
        this.note(count ? foe.name + "下咒：" + count + " 张“" + mageCards[act.card].name + "”洗进了你的抽牌堆。" : foe.name + "的咒语落空了。");
        effect?.({ ...actor, kind: "curse" });
      } else if (act.wait) effect?.({ ...actor, kind: "charge" });
      if (foe.tr.regen && foe.hp < foe.maxHp) foe.hp = Math.min(foe.maxHp, foe.hp + foe.tr.regen.v);
      if (foe.tr.grow) foe.bonus += foe.tr.grow.v;
      if (foe.tr.count) {
        foe.tr.count.v -= 1;
        if (foe.tr.count.v <= 0) {
          const lost = this.strike(this.foeDamage(foe.tr.doom));
          hurt += lost;
          effect?.({ ...actor, kind: "doom", strikes: [lost] });
          foe.tr.count.v = foe.tr.count.base;
          this.note(foe.name + "的审判落下。");
        }
      }
      if (this.health <= 0) break;
    }
    this.stats.turns += 1;
    this.stats.hurt += hurt;
    if (this.health <= 0 && this.fall()) return true;

    // 移动和伏印
    const arrivals = [];
    for (const { foe, next } of this.moves()) {
      if (next !== foe.pos) {
        arrivals.push(foe);
        effect?.({ kind: "move", id: foe.id, skin: foe.skin, pos: foe.pos, next });
      }
      foe.pos = next;
    }
    let sprung = 0;
    for (const foe of arrivals) {
      for (const trap of this.traps.filter(item => item.pos === foe.pos)) {
        this.hit(foe, trap.dmg, false, "blast");
        // 升级过的爆裂符文能触发两次
        trap.uses = (trap.uses ?? 1) - 1;
        if (trap.uses <= 0) this.traps = this.traps.filter(item => item !== trap);
        sprung += 1;
      }
    }
    if (this.checkVictory()) return true;
    // 你的回合开始：你手里燃烧的数字清零并点着你，然后结算燃烧（无视护盾）
    this.ignite("self");
    if (this.burn > 0) {
      this.health = Math.max(0, this.health - this.burn);
      this.note("你被烧掉 " + this.burn + " 点生命。");
      this.burn = mageBurnDecay(this.burn);
      if (this.health <= 0 && this.fall()) return true;
    }
    this.startTurn();
    const extra = this.notes.join(" ");
    this.message = "敌方行动结束，受到 " + hurt + " 点伤害。" + (sprung ? " " + sprung + " 枚爆裂符文触发。" : "") + (extra ? " " + extra : "") +
      (this.sealed ? " 被沉默：本回合奥能 −" + this.sealed + "。" : "");
    return true;
  }

  // 燃烧附魔：持有者的回合开始时，带着它的数字变成 0，持有者获得等于原数的燃烧。
  // side = "self"：符石栏、你的牌（不管在手里还是牌堆里）、你的属性和遗物；"foe"：敌人的意图、生命、特性。地面数字只清零，没人挨烧
  ignite(side) {
    if (side === "self") for (const token of this.tokens) {
      if (token.e !== "burn" || token.v <= 0) continue;
      this.burn = (this.burn ?? 0) + token.v;
      this.note("燃烧的符石 " + token.v + " 烧成了 0，你获得 " + token.v + " 点燃烧。");
      token.v = 0;
    }
    for (const [key, mark] of Object.entries(this.marks ?? {})) {
      if (mark.k !== "burn") continue;
      const kind = key[0];
      if ((side === "self") !== "cprg".includes(kind)) continue;
      let value, zero, foe = null, name;
      if (kind === "c") {
        // 牌上的数字：牌不在手里也照样烧
        const [, id, field, index] = key.split(":");
        const card = [...this.hand, ...this.drawPile, ...this.discard].find(item => item.id === Number(id));
        const num = card?.n[field];
        if (!num || num.d[index] === undefined) continue;
        value = num.d[index];
        zero = () => { num.d[index] = 0; };
        name = mageDef(card).name;
      } else {
        const spot = this.spot(key);
        if (!spot) continue;
        if (spot.guard && !spot.guard(0)) continue;
        value = spot.value;
        zero = () => spot.set(0);
        foe = spot.foe ?? null;
        name = spot.name;
      }
      if (value <= 0) continue;
      zero();
      if (kind === "g") { this.note("燃烧的地面数字 " + value + " 烧成了 0。"); continue; }
      if (foe) foe.burn = (foe.burn ?? 0) + value; else this.burn = (this.burn ?? 0) + value;
      this.note(name + "上燃烧的 " + value + " 烧成了 0，" + (foe ? foe.name : "你") + "获得 " + value + " 点燃烧。");
    }
  }

  recordFight(won) {
    this.stats.fights.push({ room: this.room, floor: this.floor, won, turns: this.round, lost: this.battleStart.health - this.health, carry: this.carry ?? 0 });
  }

  checkVictory() {
    if (this.status !== "battle") return false;
    for (const foe of this.foes) {
      if (foe.hp > 0) continue;
      if (foe.tr.rebirth) {
        this.rise(foe);
        mageEffectListeners.get(this)?.({ kind: "rebirth", id: foe.id, skin: foe.skin, pos: foe.pos });
      } else if (foe.tr.undying) {
        // 不死：没被打到 mageUndyingFloor 或更低，就以最大生命的一部分站起来，只有一次
        if (foe.hp > mageUndyingFloor) {
          foe.hp = Math.max(1, Math.round(foe.maxHp / mageUndyingPart));
          foe.block = 0;
          foe.scar = 0;
          mageEffectListeners.get(this)?.({ kind: "rebirth", id: foe.id, skin: foe.skin, pos: foe.pos });
          this.note(foe.name + "又站了起来（生命 " + foe.hp + "）。打到 " + mageUndyingFloor + " 或更低它才起不来。");
          if (this.message && !this.message.includes("又站了起来")) this.message += " " + foe.name + "又站了起来（生命 " + foe.hp + "）。";
        }
        delete foe.tr.undying;
      }
    }
    if (this.alive().length) return false;
    const encounter = mageEncounters[this.room];
    // spoils：这一场一共拿了多少金币（吞金兽的赏金算在里面），战利品页上显示
    // 镀金：还在符石栏里的镀金符石，每颗换成等于它的金币
    const gilt = this.tokens.reduce((sum, token) => sum + (token.e === "gilded" ? token.v : 0), 0);
    this.spoils = encounter.gold + (this.bounty ?? 0) + gilt;
    this.bounty = 0;
    this.gold += this.spoils;
    this.recordFight(true);
    const last = this.floor >= this.routeList().length - 1;
    this.status = encounter.boss && last ? "win" : "reward";
    const table = encounter.boss ? "boss" : encounter.elite ? "elite" : "normal";
    // 模拟的 opts.route = "fast"：二、三层普通战 4 选 1（sim.size.normal[层]）
    if (this.status === "reward") this.rewards = this.rollCards(this.sim?.size?.[table]?.[this.actOf()] ?? 3, table);
    // 模拟专用：精英 / 首领奖励页上额外的移除（"replace" 拿牌时换掉一张初始牌，"elite" 精英多一次移除；首领的那次是下面的正式规则）
    if (this.sim) this.simOffers = this.status === "win" || table === "normal" ? [] :
      [...(this.sim.replace ? ["replace"] : []), ...(table === "elite" && this.sim.removal?.includes("elite") ? ["elite"] : [])];
    // 首领奖励多一次“移除一张牌”（v0.37）：通关那一场没有
    this.cut = encounter.boss && !last && this.sim?.bossRemove !== false ? "boss" : null;
    // 精英掉一件遗物
    this.loot = null;
    this.gift = null;
    if (encounter.elite) {
      this.loot = this.rollRelics(1, "common", "elite")[0] ?? null;
      if (this.loot) this.gainRelic(this.loot);
      // 精英另送一次附魔，在战利品页上挑一颗符石刻上去
      this.gift = this.rollEnchants(1, "elite")[0] ?? null;
    }
    // 打倒一层的首领：生命回满，先从三件首领遗物里挑一件，再挑稀有牌
    if (encounter.boss && !last) {
      this.health = this.maxHealth;
      this.boons = this.rollRelics(3, "boss");
      if (this.boons.length) this.status = "boon";
    }
    return true;
  }

  // 界面用：打出这张牌会发生什么（在复制品上真的打一遍）。
  // carries：这一下会进几次 10（v0.36，连同它顺带引发的，比如湮灭脉冲打出来的整十）；zeroKeys：会进 10 的那些数字（zeroInfo 的 key）
  preview(id, sel = {}) {
    const card = this.hand.find(item => item.id === id);
    if (!card || this.status !== "battle") return null;
    const range = this.rangeOf(card);
    const ghost = this.clone();
    if (!ghost.play(id, sel)) return { ok: false, range, foes: [], carries: 0, zeroKeys: [] };
    const known = this.turn?.carriedKeys ?? [];
    return { ok: true, range, block: ghost.block - this.block,
      carries: (ghost.turn?.zeros ?? 0) - (this.turn?.zeros ?? 0), zeroKeys: (ghost.turn?.carriedKeys ?? []).filter(key => !known.includes(key)),
      foes: this.foes.map((foe, index) => ({ id: foe.id, before: foe.hp, after: ghost.foes[index].hp })).filter(item => item.before !== item.after) };
  }

  static restore(data) {
    if (!data || data.version !== MageRun.version || !data.run?.deck?.length) return null;
    const run = Object.assign(Object.create(MageRun.prototype), data.run);
    // 路线（v0.37）：存档里没有路线（v0.37 正式路线改之前的存档）= 走 v0.36 的老路线；
    // 例外：还停在第 0 站（floor ≤ 0，开场那一战，两条路线这一站一样）的改走新路线。层起点没存或对不上路线就按路线重算
    if (!Array.isArray(run.route) || !run.route.length) run.route = run.floor <= 0 ? mageRoute : mageRouteV036;
    if (!Array.isArray(run.actStarts) || run.actStarts[run.actStarts.length - 1] !== run.route.length) run.actStarts = mageActStartsOf(run.route);
    // 遗物之前的存档：补上开局遗物
    run.relics ??= [...mageStartRelics];
    run.relicUsed ??= {};
    // 点金术 / 篡改命运合并成了现实修正：旧存档里的这两张牌直接换过去
    for (const list of Object.values(run)) if (Array.isArray(list)) for (const card of list) if (card?.key === "midas" || card?.key === "fate") card.key = "reality";
    // 析离、两极（v0.21 加过、v0.23 删了）：旧存档里的换成同档的补全、激化
    for (const list of Object.values(run)) if (Array.isArray(list)) for (const card of list) { if (card?.key === "mod") card.key = "comp"; if (card?.key === "pm") card.key = "square"; }
    // v0.33 删掉的牌（双连、充盈虚空、腐蚀、增幅）：旧存档里的换成 mageCardGone 指定的那张，改过的数字不带过去
    const swapGone = item => {
      if (item && typeof item === "object" && mageCardGone[item.key]) {
        item.key = mageCardGone[item.key];
        if (item.n) run.resetCard(item);
      }
    };
    // 已经打出去的能力（删掉的那几张）直接作废，不换成别的
    if (run.powers) for (const key of Object.keys(mageCardGone)) delete run.powers[key];
    if (Array.isArray(run.powerList)) run.powerList = run.powerList.filter(item => !mageCardGone[item.key]);
    for (const list of Object.values(run)) if (Array.isArray(list)) for (const item of list) swapGone(item);
    if (run.turn?.last?.card) swapGone(run.turn.last.card);
    // 删掉的特性“迷镜”：存档里正在打的敌人换成失衡
    for (const foe of run.foes ?? []) if (foe.tr?.mirror) { delete foe.tr.mirror; foe.tr.tilt = 2; }
    // 改名（零能者）：旧存档会保留已经显示过的战报与奇遇日志，里面的旧叫法换成新叫法。只改字符串，先长后短
    const rename = text => typeof text === "string" ? text
      .replace(/进 10 分配/g, "零能涌动")
      .replace(/奥数法师/g, "零能者")
      .replace(/进 10/g, "零能爆发") : text;
    run.message = rename(run.message);
    if (Array.isArray(run.event?.log)) run.event.log = run.event.log.map(rename);
    if (Array.isArray(run.notes)) run.notes = run.notes.map(rename);
    // 存档里的敌人名字跟着数据走（改过名的敌人，读档后显示新名字）
    const specs = mageEncounters[run.room]?.foes;
    if (run.status === "battle" && specs) for (const foe of run.foes ?? []) foe.name = specs[foe.id]?.name ?? foe.name;
    return run;
  }
  save() { return { version: MageRun.version, run: JSON.parse(JSON.stringify(this)) }; }
}
MageRun.version = 1;
MageRun.shared = new Set(["deck", "reserve", "path", "rewards", "stock", "relics", "wares", "boons", "sim", "route", "actStarts"]);
