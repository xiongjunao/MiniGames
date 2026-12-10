"use strict";
/* 奥数法师 · 数据：卡牌、敌人、路线。规则在 mage-combat.js。
   数字记号：[d] 游离位（可直接替换）；裸数字是固化位（要权限才能改）；结尾 ! 表示整个数是铭刻（永远不能改）。
   玩家牌面上不带括号的十位一律铭刻。 */

// v0.33：双连 / 成对这套机制整个删掉了（牌、遗物、敌人的“迷镜”、奇遇“孪生雕像”）。
const mageFields = { self: "自伤", cost: "费用", power: "伤害", block: "护盾", from: "起点", to: "终点", target: "落点", hits: "次数", amp: "增幅", draw: "抽牌数", gold: "金币", mana: "法力", spell: "攻击", refill: "奥能", scar: "腐蚀", curse: "诅咒", mult: "倍率", add: "加值" };
const mageRarityName = { basic: "初始", common: "普通", uncommon: "罕见", rare: "稀有", curse: "诅咒" };
const mageTypeName = { attack: "攻击", skill: "技能", glyph: "运转", power: "能力", curse: "诅咒" };

/* text 里：{power} 这类是牌面上的数字；<draw> 这类是固定参数；*新数* 是关键词。
   need：打出前要选的东西。tok=一个符石，foe=一名敌人，card=一张手牌，atk=一张手里的攻击牌，tile=一个地面格，num2=一个两位都是游离的数，stat=自己的一项属性（生命 / 金币）。
   解锁：所有“解锁”的牌都是同一条规则——从个位开始，每解锁一次，打开最低的一个还锁着的固化位；再打一张就轮到更高的一位（见 mage-combat.js 的 mageOpenInk）。 */
const mageCards = {
  /* ── 诅咒 ──
     稀有度是 curse，所以不会出现在战利品和商店里，只从奇遇来；去掉的办法是商店或奇遇里的"移除一张牌"、女巫的解咒。
     unplayable：不能打出。hex：回合结束时还在手里就发作（见 mage-combat.js 的 endTurn）。
     牌面上的数字（{curse}）是游离位，和别的数字一样能用符石替换——换成 0 这回合就不发作。 */
  fog: { name: "杂念", type: "curse", rarity: "curse", cost: "0", unplayable: true,
    text: "不能打出。" },
  brand: { name: "灼痕", type: "curse", rarity: "curse", cost: "0", unplayable: true, hex: "burn", n: { curse: "[4]" },
    text: "不能打出。回合结束时在手里：失去 {curse} 点生命。" },
  debt: { name: "魔鬼的借据", type: "curse", rarity: "curse", cost: "0", unplayable: true, hex: "debt", n: { curse: "[2]" },
    text: "不能打出。回合结束时在手里：失去 {curse} 枚金币。" },
  moth: { name: "蛀蚀", type: "curse", rarity: "curse", cost: "0", unplayable: true, hex: "moth", n: { curse: "[1]" },
    text: "不能打出。回合结束时在手里：失去最大的 {curse} 个符石。" },
  shackle: { name: "枷锁", type: "curse", rarity: "curse", cost: "[2]", hex: "drain", exhaust: true, p: { drain: 1 },
    text: "打出无效果，*消耗*。回合结束时在手里：下回合法力 −<drain>。" },

  /* 牌面数字的写法：[4] 游离位（虚线，随便换）；(2) 固化位（实线，要先解锁：溶解术 / 解除束缚）；
     两位数里不带括号的十位是铭刻位（永远换不了）；单独一位不带括号的也是固化位。
     v0.25 的分档：没有额外条件的大数字，十位给固化位；自带翻倍条件的（新数 / 充盈），十位给铭刻位；升级常常是"把一位变成游离位"。 */
  // ── 初始 ──
  needle: { name: "魔法飞弹", type: "attack", rarity: "basic", shared: true, art: "needle", cost: "[1]", n: { power: "[4]" },
    text: "对最近的敌人造成 {power} 点伤害。",
    up: { n: { hits: "2" }, text: "对最近的敌人造成 {hits} 次伤害，每次 {power} 点。" } },
  ward: { name: "法力护盾", type: "skill", rarity: "basic", shared: true, art: "ward", cost: "[1]", n: { block: "[3]" },
    text: "获得 {block} 点护盾。", up: { n: { block: "[4]" }, p: { draw: 1 }, text: "获得 {block} 点护盾。抽 <draw> 张法术牌。" } },
  sweep: { name: "奥术射线", type: "attack", rarity: "basic", shared: true, art: "sweep", cost: "[2]", n: { from: "[1]", to: "[3]", power: "[5]" },
    text: "{from}~{to} 沿途每个敌人受到 {power} 点伤害。", up: { n: { to: "[5]", power: "[6]" } } },
  /* 魔力运转（v0.35）：汇聚以外的运转，拿来算的数可以是符石，也可以是任意一个能编辑的数字（和换符石同一个范围：手牌、敌人的意图/生命/特性、
     开放的地面……打出的这张牌自己除外）。need 里有几个 tok 就选几个数。得数“放回原位”：能编辑的数字每个拿一位（两个都是能编辑的数字时，
     不够两位就在前面补 0），多出来的变成符石；拿去算的符石用掉了。谁放哪由玩家在弹窗里选（见 mage-combat.js 的 glyphOptions）。 */
  plus: { name: "魔力运转：附加", sym: "＋", type: "glyph", rarity: "basic", sys: "运", cost: "0", need: ["tok", "tok"], p: { op: "add", draw: 1, block: 0, aim: true },
    text: "两个数相加，得数*放回原位*。抽 <draw> 张法术牌。",
    up: { p: { block: 3 }, text: "两个数相加，得数*放回原位*。抽 <draw> 张法术牌。获得 <block> 点护盾。" } },
  minus: { name: "魔力运转：削减", sym: "－", type: "glyph", rarity: "basic", sys: "运", cost: "0", need: ["tok", "tok"], p: { op: "sub", draw: 1, block: 0, aim: true },
    text: "两个数相减，差*放回原位*。抽 <draw> 张法术牌。",
    up: { p: { block: 3 }, text: "两个数相减，差*放回原位*。抽 <draw> 张法术牌。获得 <block> 点护盾。" } },
  steal: { name: "法术窃取", type: "attack", rarity: "basic", sys: "运", cost: "[1]", n: { power: "[4]" }, need: ["foe"],
    text: "选一名敌人：造成 {power} 点伤害，创造等于它攻击个位的符石（不攻击为 0）。",
    up: { p: { draw: 1 }, text: "选一名敌人：造成 {power} 点伤害，创造等于它攻击个位的符石（不攻击为 0）。抽 <draw> 张法术牌。" } },

  // ── 普通 ──
  echo: { off: true, name: "回响射线", type: "attack", rarity: "common", neutral: true, art: "echo", cost: "[2]", n: { from: "[2]", to: "[4]", hits: "2", power: "[5]" },
    text: "{from}~{to} 沿途敌人各受 {hits} 次伤害，每次 {power} 点。", up: { n: { power: "[6]" } } },
  seal: { off: true, name: "爆裂符文", type: "skill", rarity: "common", neutral: true, art: "seal", cost: "[2]", n: { target: "[1]", power: "(1)[8]" }, p: { uses: 1 },
    text: "在落点 {target} 刻下符文，下一个踏入的敌人受到 {power} 点伤害。",
    up: { p: { uses: 2 }, text: "在落点 {target} 刻下符文，踏入的敌人受到 {power} 点伤害。可以触发 <uses> 次。" } },
  refill: { name: "冥想", type: "skill", rarity: "basic", neutral: true, art: "refill", cost: "0", n: { refill: "1" },
    text: "获得 {refill} 点奥能，可以超过上限。", up: { n: { refill: "2" } } },
  flash: { name: "瞬发飞弹", type: "attack", rarity: "common", sys: "新", cost: "0", n: { power: "[4]" }, p: { draw: 1 }, fresh: true,
    text: "对最近的敌人造成 {power} 点伤害。*新数*：抽 <draw> 张法术牌。", up: { p: { draw: 2 } } },
  trail: { off: true, name: "灼热射线", type: "attack", rarity: "common", neutral: true, cost: "[1]", n: { from: "[2]", to: "[4]", power: "[6]" },
    text: "{from}~{to} 沿途每个敌人受到 {power} 点伤害。", up: { n: { power: "[8]" } } },
  chain: { name: "奥术弹幕", type: "attack", rarity: "common", neutral: true, cost: "[2]", n: { hits: "3", power: "[5]" },
    text: "对最近的敌人造成 {hits} 次伤害，每次 {power} 点。", up: { n: { hits: "[3]" } } },
  // 陨石术（v0.35）：落点的每一位都是一个落点，[3][4][5] = 落在 3、4、5 三种地面数字上
  meteor: { name: "陨石术", type: "attack", rarity: "common", neutral: true, cost: "[2]", n: { target: "[3][4][5]", power: "(2)[4]" },
    text: "对*落点* {target} 上的敌人各造成 {power} 点伤害。", up: { n: { target: "[2][3][4][5][6]" } } },
  condense: { name: "魔力结晶", type: "attack", rarity: "common", sys: "运", cost: "0", n: { power: "[3]" }, p: { tokens: 1 },
    text: "对最近的敌人造成 {power} 点伤害。创造 <tokens> 个随机符石。", up: { p: { tokens: 2 } } },
  bolt: { name: "奥术箭", type: "attack", rarity: "common", sys: "运", cost: "0", need: ["tok"], n: { mult: "2" },
    text: "用掉 1 个符石：对最近的敌人造成它 {mult} 倍的伤害。", up: { n: { mult: "[2]" } } },
  ripple: { name: "涟漪屏障", type: "skill", rarity: "common", sys: "新", cost: "[2]", n: { block: "1[4]" }, p: { bonus: 6, fdraw: 0 }, fresh: true,
    text: "获得 {block} 点护盾。*新数*：立刻获得 <bonus> 点护盾。",
    up: { p: { fdraw: 1 }, text: "获得 {block} 点护盾。*新数*：立刻获得 <bonus> 点护盾并抽 <fdraw> 张法术牌。" } },
  scroll: { off: true, name: "守护卷轴", type: "skill", rarity: "common", neutral: true, cost: "[1]", n: { block: "[6]" }, p: { draw: 1 },
    text: "获得 {block} 点护盾。抽 <draw> 张法术牌。", up: { n: { block: "[8]" } } },
  numshield: { name: "奥术屏障", type: "skill", rarity: "common", sys: "运", cost: "0", need: ["tok"], n: { mult: "2" },
    text: "用掉 1 个符石：获得它 {mult} 倍的护盾。", up: { n: { mult: "[2]" } } },
  siphon: { name: "法力汲取", type: "skill", rarity: "common", sys: "运", cost: "[1]", p: { tokens: 2, draw: 1 },
    text: "摸取 <tokens> 个符石。抽 <draw> 张法术牌。", up: { cost: "0" } },
  shift: { name: "空间置换", type: "skill", rarity: "common", neutral: true, cost: "0", need: ["tile", "tile"], p: { draw: 1, block: 0 },
    text: "对调两个地面数字，不耗奥能，这两格*本场**能编辑*。抽 <draw> 张法术牌。",
    up: { p: { block: 4 }, text: "对调两个地面数字，不耗奥能，这两格*本场**能编辑*。抽 <draw> 张法术牌。获得 <block> 点护盾。" } },
  /* 算式分三档（v0.21）：普通 ＋－（初始牌，也会出现在普通牌奖励里）；罕见 × ÷ ＝ 补；稀有 方 Σ。（余、± 做过又删了：太费脑子）
     × 从普通挪到了罕见，位置留在这里是为了不打乱牌的顺序。 */
  // v0.35：× 升成稀有。升级（free）：得数可以整个放进一个位置，另一个位置变成 0
  times: { name: "魔力运转：倍增", sym: "×", type: "glyph", rarity: "rare", sys: "运", cost: "0", need: ["tok", "tok"], p: { op: "mul", draw: 0, aim: true, free: 0 },
    text: "两个数相乘，得数*放回原位*。",
    up: { p: { free: 1 }, text: "两个数相乘，得数*放回原位*。也可整个放进一处，另一处变 0（7 × 8 → 56、0）。" } },
  unink: { name: "溶解术", type: "skill", rarity: "common", sys: "权", cost: "0", need: ["card"], p: { draw: 0 },
    text: "选一张手牌：本回合*解锁*它的所有数字。",
    up: { p: { draw: 1 }, text: "选一张手牌：本回合*解锁*它的所有数字。抽 <draw> 张法术牌。" } },
  peek: { name: "洞察弱点", type: "skill", rarity: "common", sys: "权", cost: "[1]", n: { power: "[4]" }, need: ["foe"], p: { stay: 0 },
    text: "选一名敌人：本回合*解锁*它生命的一位。造成 {power} 点伤害。",
    up: { p: { stay: 1 }, text: "选一名敌人：*本场**解锁*它生命的一位。造成 {power} 点伤害。" } },
  // 识破招式（v0.35）：所有敌人，解锁意图“最近的一位”（解锁规则本来就是这样：个位已经能换，就轮到十位）
  pry: { name: "识破招式", type: "skill", rarity: "common", sys: "权", cost: "[1]", n: { block: "[4]" }, p: { lv: 1 },
    text: "本回合*解锁*所有敌人意图的一位。获得 {block} 点护盾。",
    up: { p: { lv: 2 }, text: "本回合*解锁*所有敌人意图的两位。获得 {block} 点护盾。" } },
  // v0.37：由运转之矢（glypharrow）顶替，停用（数据留着，旧存档里的还能用）
  volley: { off: true, name: "魔箭齐射", type: "attack", rarity: "common", sys: "运", cost: "[1]", n: { power: "[3]" }, p: { base: 1, two: 0 },
    text: "对最近的敌人造成 {power} 点伤害。本回合每打出过一张魔力运转，多打一次。",
    up: { p: { two: 1 }, text: "对最近的敌人造成 {power} 点伤害。本回合和上回合每打出过一张魔力运转，多打一次。" } },
  afterglow: { name: "余辉结界", type: "skill", rarity: "common", sys: "运", cost: "[1]", n: { block: "[4]" }, p: { glyphs: 1 },
    text: "获得 {block} 点护盾。从抽牌堆抽 <glyphs> 张魔力运转，*本场**保留*。",
    up: { p: { glyphs: 2 } } },

  // ── 罕见 ──
  recite: { name: "重复施法", type: "attack", rarity: "uncommon", sys: "新", cost: "[2]", n: { from: "[2]", to: "[4]", power: "1[2]" }, fresh: true, freshOnce: true,
    text: "{from}~{to} 沿途每个敌人受到 {power} 点伤害。*新数*：本回合多结算一次。",
    // v0.32：新数统一成“同一张牌每回合一次”，原来的升级（不限次数）换成费用 −1
    up: { cost: "[1]" } },
  // 魔刃淬炼（v0.35）：涨的伤害记在牌组里的这张牌上（deck 里的 gain），整局都在
  hone: { name: "魔刃淬炼", type: "attack", rarity: "uncommon", sys: "新", cost: "[1]", n: { power: "[6]" }, p: { bonus: 1 }, fresh: true,
    text: "对最近的敌人造成 {power} 点伤害。*新数*：这张牌整局伤害 +<bonus>。",
    up: { retain: true, text: "*保留*。对最近的敌人造成 {power} 点伤害。*新数*：这张牌整局伤害 +<bonus>。" } },
  ley: { name: "地脉爆发", type: "attack", rarity: "uncommon", neutral: true, cost: "2", p: { mult: 2, plus: 0 },
    text: "每个敌人受到脚下地面数字 ×<mult> 的伤害。", up: { p: { mult: 3 } } },
  split: { name: "分裂咒", type: "skill", rarity: "uncommon", sys: "运", cost: "1", need: ["tok", "atk"], p: { cap: 5 },
    text: "用掉 1 个符石 n（至多 <cap>）：一张攻击手牌*本场*多打 n 次，数字锁死。", up: { cost: "0" } },
  spark: { name: "灵感迸发", type: "skill", rarity: "uncommon", neutral: true, cost: "0", n: { refill: "1" }, p: { draw: 1 }, exhaust: true,
    text: "恢复 {refill} 点奥能（不超上限）。抽 <draw> 张法术牌。*消耗*。",
    up: { retain: true, text: "*保留*。恢复 {refill} 点奥能（不超上限）。抽 <draw> 张法术牌。*消耗*。" } },
  backflow: { name: "法力回流", type: "skill", rarity: "uncommon", sys: "新", cost: "[2]", n: { block: "1[0]" }, p: { fdraw: 0 }, fresh: true, freshOnce: true,
    text: "获得 {block} 点护盾。*新数*：恢复 1 点奥能。",
    up: { p: { fdraw: 1 }, text: "获得 {block} 点护盾。*新数*：恢复 1 点奥能并抽 <fdraw> 张法术牌。" } },
  // 现实修正 = 原来的点金术 + 篡改命运。need stat：打出前指定自己的一项属性（生命 / 金币）。同一回合对同一项再打一张，就轮到十位。
  reality: { off: true, name: "现实修正", type: "skill", rarity: "uncommon", sys: "权", cost: "[1]", need: ["stat"], exhaust: true,
    text: "指定你的生命或金币：本回合*解锁*它的一位。*消耗*。", up: { cost: "0" } },
  quake: { name: "地震术", type: "attack", rarity: "uncommon", neutral: true, cost: "1", p: { plus: 0 }, blind: true,
    // v0.37：打乱的地面格本场都能编辑（用户：地面数字被修改了，就可以被编辑了）
    text: "打乱地面，*本场**能编辑*。敌人各受脚下数字的伤害。",
    up: { p: { draw: 1 }, text: "打乱地面，*本场**能编辑*。敌人各受脚下数字的伤害。抽 <draw> 张法术牌。" } },
  raze: { name: "归零斩", type: "attack", rarity: "uncommon", sys: "权", cost: "[1]", n: { power: "[5]" }, p: { guard: 0 },
    text: "对最近的敌人造成 {power} 点伤害，再把它生命个位抹成 0（*铭刻*无效）。",
    up: { p: { guard: 1 }, text: "对最近的敌人造成 {power} 点伤害，再把它生命个位抹成 0（*铭刻*无效），抹掉多少得多少护盾。" } },
  // 分流（v0.35 第 2 版）：1 费，升级 0 费，都消耗（用户：拿敌人意图当被除数太强）
  divide: { name: "魔力运转：分流", sym: "÷", type: "glyph", rarity: "uncommon", sys: "运", cost: "1", need: ["tok", "tok"], p: { op: "div", draw: 1 }, exhaust: true,
    text: "两个数相除，平分*放回原位*（8 ÷ 3 → 3、3、2）。抽 <draw> 张法术牌。*消耗*。",
    up: { cost: "0" } },
  equal: { name: "魔力运转：复刻", sym: "＝", type: "glyph", rarity: "uncommon", sys: "运", cost: "0", need: ["tok"], p: { op: "eq", draw: 0 },
    text: "复制一个符石或*能编辑*的数字，复制品是新符石。",
    up: { p: { draw: 1 }, text: "复制一个符石或*能编辑*的数字，复制品是新符石。抽 <draw> 张法术牌。" } },
  comp: { name: "魔力运转：补全", sym: "补", type: "glyph", rarity: "rare", sys: "运", cost: "0", need: ["tok"], p: { op: "comp", draw: 1, block: 0 },
    text: "把一个数变成 10 减它，*放回原位*。抽 <draw> 张法术牌。",
    up: { p: { block: 3 }, text: "把一个数变成 10 减它，*放回原位*。抽 <draw> 张法术牌。获得 <block> 点护盾。" } },
  usurp: { name: "支配意志", type: "power", rarity: "uncommon", sys: "权", cost: "2",
    text: "*解锁*所有敌人意图的一位。每回合首次*替换*意图时，获得 1 点奥能。", up: { cost: "1" } },
  ledger: { name: "命运之书", type: "power", rarity: "uncommon", sys: "权", cost: "1",
    text: "*解锁*所有敌人生命的一位。", up: { innate: true, text: "*固有*。*解锁*所有敌人生命的一位。" } },
  // 奥术源泉（v0.31）：法力和奥能的当前值本来不能动，打出它才变成可以换、可以拿去算的数字——和星界地图开放地面是一回事。
  // 开放后资源归零（3 － 法力 3 ＝ 0）也能进 10
  wellspring: { off: true, name: "奥术源泉", type: "power", rarity: "rare", sys: "权", cost: "1", p: { free: 0 },
    text: "你可以用符石交换法力和奥能的当前值（只收一位数）。魔力运转也可以拿它们来算。",
    up: { p: { free: 1 }, text: "你可以用符石交换法力和奥能的当前值（只收一位数），每回合第一次不消耗奥能。魔力运转也可以拿它们来算。" } },
  // 地面默认不能动（v0.32）：星界地图升成稀有，打出后才能拿符石换地面数字、对调两个地面数字
  atlas: { name: "星界地图", type: "power", rarity: "rare", sys: "权", cost: "1", p: { free: 0 },
    text: "可以用符石*替换*地面数字，或花 1 点奥能对调两格。",
    up: { p: { free: 1 }, text: "可以用符石*替换*地面数字（每回合首次不耗奥能），或花 1 点奥能对调两格。" } },
  spring: { name: "魔力之泉", type: "power", rarity: "uncommon", sys: "运", cost: "1",
    text: "每回合开始时创造 1 个随机符石。", up: { innate: true, text: "*固有*。每回合开始时创造 1 个随机符石。" } },
  // 不灭余烬（v0.35）：改成看奥能，中立
  ember: { name: "不灭余烬", type: "power", rarity: "uncommon", neutral: true, cost: "1", p: { v: 3 },
    text: "每当你花掉 1 点奥能，对最近的敌人造成 <v> 点伤害。",
    up: { innate: true, text: "*固有*。每当你花掉 1 点奥能，对最近的敌人造成 <v> 点伤害。" } },
  inkwall: { name: "符文壁垒", type: "power", rarity: "uncommon", sys: "新", cost: "1", p: { v: 2 },
    text: "每当你*替换*，获得 <v> 点护盾。", up: { innate: true, text: "*固有*。每当你*替换*，获得 <v> 点护盾。" } },
  // 魔术技巧（v0.35，原来的魔术戏法）：把符石换到敌人身上时，顺手打一名随机敌人
  deft: { name: "魔术技巧", type: "power", rarity: "uncommon", sys: "新", cost: "2",
    text: "每当你把符石换到敌人身上，对随机敌人造成等于它的伤害。", up: { cost: "1" } },
  /* 两位数的符石（熔铸 / 符文拼接 / 进位法则 / 矮人熔炉 / 粘性）：占 2 格符石栏；只能换进手牌上的数字（那个数多出一位，最多三位），
     或者被“用掉符石”的牌整个用掉；不能再参加魔力运转。 */
  meld: { off: true, name: "熔铸", type: "skill", rarity: "uncommon", sys: "运", cost: "1", need: ["tok", "tok"],
    text: "选两个一位数的符石：把它们加起来，合成一个符石（最高 18）。得数达到 10 就是*两位数*的符石。", up: { cost: "0" } },
  tenlaw: { name: "十之法则", type: "power", rarity: "uncommon", sys: "运", cost: "1",
    text: "每回合首次*零能爆发*时，获得 1 点法力。", up: { cost: "0" } },
  resonate: { name: "魔力共鸣", type: "skill", rarity: "uncommon", sys: "新", cost: "1", n: { add: "[2]" }, exhaust: true,
    text: "本回合所有手牌的伤害和护盾 +{add}，触发*新数*。*消耗*。", up: { cost: "0" } },

  // ── 稀有 ──
  finale: { name: "终焉一击", type: "attack", rarity: "rare", sys: "运", costTens: "power", n: { power: "[1][0]" },
    text: "对最近的敌人造成 {power} 点伤害。费用等于伤害的十位。",
    up: { retain: true, text: "*保留*。对最近的敌人造成 {power} 点伤害。费用等于伤害的十位。" } },
  bulwark: { name: "不破壁垒", type: "skill", rarity: "rare", sys: "运", costTens: "block", n: { block: "[1][0]" }, exhaust: true,
    text: "获得 {block} 点护盾。费用等于护盾的十位。*消耗*。",
    up: { exhaust: false, text: "获得 {block} 点护盾。费用等于护盾的十位。" } },
  // 魔力灌注（v0.35）：need "dig" = 一个能编辑的数字（不能选符石）。两个数字对调，算替换，不花奥能
  infuse: { name: "魔力灌注", type: "skill", rarity: "rare", sys: "运", cost: "1", need: ["dig", "dig"],
    text: "对调两个*能编辑*的数字，不耗奥能，算作*替换*。", up: { cost: "0" } },
  allin: { name: "魔力倾泻", type: "attack", rarity: "rare", sys: "运", cost: "2", exhaust: true,
    text: "用掉所有符石，每个对所有敌人造成等量伤害。敌人的*能编辑*数字各复制成符石。*消耗*。", up: { cost: "1" } },
  skyfall: { name: "流星雨", type: "attack", rarity: "rare", sys: "新", cost: "3", n: { power: "3[0]" }, fresh: true, p: { cut: 1 },
    text: "对最近的敌人造成 {power} 点伤害。*新数*：改为所有敌人。打出后*本场*费用 −1。", up: { n: { power: "[3][0]" } } },
  decimal: { name: "缩小术", type: "skill", rarity: "rare", neutral: true, cost: "2", exhaust: true,
    text: "本回合所有敌人的攻击 ÷10（向下取整）。*消耗*。", up: { cost: "1" } },
  invert: { name: "逆转术", type: "skill", rarity: "rare", sys: "权", cost: "2", need: ["foe"], exhaust: true,
    text: "选一名敌人：对调它生命的十位和个位（*铭刻*无效）。*消耗*。", up: { cost: "1" } },
  mold: { off: true, name: "重塑生命", type: "skill", rarity: "rare", sys: "权", cost: "1", exhaust: true,
    text: "本回合*解锁*你生命上限的一位。*消耗*。",
    up: { retain: true, text: "*保留*。本回合*解锁*你生命上限的一位。*消耗*。" } },
  // 现实编辑（v0.35）：重塑生命 + 现实修正合成一张能力。打出时选一项，这场战斗里都解锁着
  realedit: { name: "现实编辑", type: "power", rarity: "rare", sys: "权", cost: "2", need: ["stat"], p: { lv: 1 },
    text: "选你的生命、生命上限或金币：*本场**解锁*它的一位。",
    up: { p: { lv: 2 }, text: "选你的生命、生命上限或金币：*本场**解锁*它的两位。" } },
  // 解除束缚（v0.35）：need "lock" = 选一个还有锁着的位的数（手牌上的数、敌人的意图或生命、你的属性），这场战斗里解锁它的一位
  unbound: { name: "解除束缚", type: "skill", rarity: "rare", sys: "权", cost: "2", need: ["lock"], exhaust: true,
    text: "选一个数：*本场**解锁*它的一位。*消耗*。", up: { exhaust: false, text: "选一个数：*本场**解锁*它的一位。" } },
  artifice: { name: "神器调律", type: "power", rarity: "rare", sys: "权", cost: "2",
    text: "你可以*替换*遗物上的数字，改动只管*本场*。", up: { cost: "1" } },
  sea: { name: "魔力之海", type: "power", rarity: "rare", neutral: true, cost: "2", p: { v: 1 },
    text: "奥能上限 +<v>。", up: { p: { v: 2 } } },
  reprise: { name: "法术回响", type: "power", rarity: "rare", sys: "新", cost: "2",
    text: "你的*新数*效果额外触发一次。", up: { cost: "1" } },
  mastery: { name: "运转精通", type: "power", rarity: "rare", sys: "运", cost: "2",
    text: "每打出一张魔力运转，抽 1 张法术牌，获得 2 点护盾。", up: { cost: "1" } },
  // v0.35：激化降到罕见
  square: { name: "魔力运转：激化", sym: "方", type: "glyph", rarity: "uncommon", sys: "运", cost: "0", need: ["tok"], p: { op: "sq", draw: 0 },
    text: "一个数自己乘自己，得数*放回原位*。",
    up: { p: { draw: 1 }, text: "一个数自己乘自己，得数*放回原位*。抽 <draw> 张法术牌。" } },
  sum: { name: "魔力运转：汇聚", sym: "Σ", type: "glyph", rarity: "rare", sys: "运", cost: "[1]", exhaust: true, p: { op: "sum", draw: 0 },
    text: "所有一位数符石加成一个符石。*消耗*。", up: { exhaust: false, text: "所有一位数符石加成一个符石。" } },
  splice: { name: "符文拼接", type: "skill", rarity: "rare", sys: "运", cost: "1", need: ["tok", "tok"], exhaust: true,
    text: "两个符石拼成一个*两位数*符石，先选的做十位。*消耗*。", up: { cost: "0" } },
  carry: { name: "进位法则", type: "power", rarity: "rare", sys: "运", cost: "3",
    text: "你的倍增和激化，得数改为合成一个*两位数*符石。",
    up: { innate: true, text: "*固有*。你的倍增和激化，得数改为合成一个*两位数*符石。" } },
  // 能量转换（v0.35）：改成能力，花掉的法力和奥能每攒够 3 点换 1 点对面的
  convert: { name: "能量转换", type: "power", rarity: "rare", neutral: true, cost: "1",
    text: "每花 3 点奥能，获得 1 点法力；每花 3 点法力，获得 1 点奥能。", up: { cost: "0" } },
  /* 咏唱（v0.28）：牌和牌之间的配合，看的是“这回合打出牌的先后和种类”。v0.35 起算中立牌，不再是一个体系 */
  overture: { name: "序章", type: "skill", rarity: "common", neutral: true, cost: "0", p: { draw: 0 },
    text: "本回合下一张攻击或技能牌打出后回到手里。",
    up: { p: { draw: 1 }, text: "本回合下一张攻击或技能牌打出后回到手里。抽 <draw> 张法术牌。" } },
  twincast: { name: "双重咏唱", type: "skill", rarity: "uncommon", neutral: true, cost: "1", p: { draw: 0 },
    text: "本回合下一张攻击牌结算两次。", up: { cost: "0" } },
  encore: { name: "回响咒", type: "skill", rarity: "uncommon", neutral: true, cost: "1",
    text: "本回合上一张攻击或技能牌再结算一次（只认不用选或只选敌人的牌）。", up: { cost: "0" } },
  cascade: { name: "连锁反应", type: "power", rarity: "uncommon", neutral: true, cost: "1",
    text: "每回合第三张攻击或技能牌结算两次。", up: { innate: true, text: "*固有*。每回合第三张攻击或技能牌结算两次。" } },
  triad: { name: "三相咏唱", type: "power", rarity: "uncommon", neutral: true, cost: "1",
    text: "每回合首次打齐三种类型的牌时，获得 1 点法力，抽 2 张法术牌。", up: { cost: "0" } },
  transcribe: { name: "摹写", type: "skill", rarity: "rare", neutral: true, cost: "1", need: ["card"], exhaust: true, p: { draw: 0 },
    text: "完全复制一张手牌。*消耗*。", up: { cost: "0" } },
  /* 进 10 牌（v0.31，由 v0.30 的六张归零牌改写）：全局规则只管攒累计值和分配，这一组牌决定进 10 那一下还顺带发生什么。
     带抽牌、回奥能的两张每回合只在第一次进 10 时触发。抹除能 0 费白拿一次进 10，首测先移出牌池（off）。 */
  erase: { off: true, name: "魔力运转：抹除", sym: "零", type: "glyph", rarity: "common", sys: "进", cost: "0", need: ["tok"], p: { op: "zero", draw: 0, block: 0 },
    text: "把一个符石变成 0，算一次*零能爆发*。", up: { p: { block: 3 }, text: "把一个符石变成 0，算一次*零能爆发*。获得 <block> 点护盾。" } },
  embers: { name: "余烬连射", type: "attack", rarity: "common", sys: "进", cost: "[1]", n: { power: "[3]" },
    text: "对最近的敌人造成 {power} 点伤害。本回合每*零能爆发*一次，多打一次。", up: { n: { power: "[5]" } } },
  // v0.35 评测：进 10 牌组挨打最多（每回合 4.0 点，别的 2.3–2.9），护盾 4/6 → 5/7
  hush: { name: "寂静护壁", type: "power", rarity: "common", sys: "进", cost: "1", p: { v: 5 },
    text: "每当*零能爆发*，获得 <v> 点护盾。", up: { p: { v: 7 } } },
  zeroecho: { name: "零点回响", type: "power", rarity: "uncommon", sys: "进", cost: "1", p: { np: 0 },
    text: "每回合首次*零能爆发*时，抽 1 张法术牌。",
    up: { p: { np: 1 }, text: "每回合首次*零能爆发*时，抽 1 张法术牌。每次*零能爆发*，获得 <np> 点奥能。" } },
  nullsap: { off: true, name: "空无汲取", type: "power", rarity: "uncommon", sys: "进", cost: "1",
    text: "每回合第一次*零能爆发*时，获得 1 点奥能。", up: { cost: "0" } },
  pulse: { name: "湮灭脉冲", type: "power", rarity: "uncommon", sys: "进", cost: "1", p: { v: 3 },
    text: "每当*零能爆发*，对所有敌人造成 <v> 点伤害。", up: { p: { v: 5 } } },
  /* “摆明了要换数字”的牌（v0.24，你给的两张）：原样打出去要么打不出、要么没用、要么害死自己，要靠换数字才成立。
     都带保留，可以攒几个回合慢慢改；牌上的数字改了留整场战斗。 */
  selfdestruct: { name: "自爆术", type: "attack", rarity: "rare", neutral: true, cost: "[9]", retain: true, n: { self: "[9][9][9][9][9]", power: "[9][9]" },
    text: "*保留*。对自己造成 {self} 点伤害，再对所有敌人造成 {power} 点伤害。",
    up: { n: { self: "[9][9][9][9]" } } },
  emperor: { name: "国王的新衣", type: "skill", rarity: "rare", neutral: true, cost: "0", retain: true, exhaust: true, n: { block: "[0][0][0]" },
    text: "*保留*。获得 {block} 点护盾。*消耗*。", up: { innate: true, text: "*固有*。*保留*。获得 {block} 点护盾。*消耗*。" } },
  // 一眼就知道"必须换数字"的牌：0 开头的要换大，9 开头的要换小
  blank: { name: "空白卷轴", type: "skill", rarity: "uncommon", neutral: true, cost: "0", n: { draw: "[0]" },
    text: "抽 {draw} 张法术牌。", up: { retain: true, text: "*保留*。抽 {draw} 张法术牌。" } },
  voidblade: { name: "虚无之刃", type: "attack", rarity: "uncommon", neutral: true, cost: "0", n: { hits: "[0]", power: "[0]" },
    text: "对最近的敌人造成 {hits} 次伤害，每次 {power} 点。",
    up: { retain: true, text: "*保留*。对最近的敌人造成 {hits} 次伤害，每次 {power} 点。" } },
  hypnosis: { off: true, name: "催眠术", type: "skill", rarity: "uncommon", neutral: true, cost: "[1]", need: ["foe"], n: { spell: "[9][9]" },
    text: "选一名敌人：它这回合的攻击改成 {spell} 点。攻击是铭刻位的敌人不受影响。", up: { cost: "0" } },
  foolgold: { name: "愚者的金币", type: "skill", rarity: "rare", neutral: true, cost: "0", retain: true, exhaust: true, n: { gold: "[0]" },
    text: "*保留*。获得 {gold} 枚金币。*消耗*。", up: { innate: true, text: "*固有*。*保留*。获得 {gold} 枚金币。*消耗*。" } },
  pact: { name: "魔鬼契约", type: "skill", rarity: "rare", neutral: true, cost: "0", n: { self: "[9][9]", mana: "[3]" }, p: { draw: 2 },
    text: "对自己造成 {self} 点伤害，再获得 {mana} 点法力。抽 <draw> 张法术牌。", up: { p: { draw: 3 } } },
  sagestone: { name: "贤者之石", type: "skill", rarity: "rare", neutral: true, cost: "[6]", retain: true, exhaust: true, n: { mana: "[6]" },
    text: "*保留*。获得 {mana} 点法力。*消耗*。", up: { exhaust: false, text: "*保留*。获得 {mana} 点法力。" } },
  grand: { name: "宏大运转", type: "attack", rarity: "rare", sys: "运", cost: "3", n: { power: "1[5]" },
    text: "对所有敌人造成 {power} 点伤害。本回合每打出过一张魔力运转，费用 −1。", up: { n: { power: "[1][5]" } } },
  /* v0.35 新牌：随机给魔力运转。给出来的运转只在这场战斗里有（战斗结束就没了），从所有没停用的魔力运转里随机挑 */
  improv: { name: "即兴运转", type: "skill", rarity: "common", sys: "运", cost: "0", exhaust: true, p: { up: 0 },
    text: "把一张随机魔力运转放进手里，*本场*有效。*消耗*。",
    up: { p: { up: 1 }, text: "把一张随机魔力运转（已升级）放进手里，*本场*有效。*消耗*。" } },
  stockpile: { name: "运转储备", type: "skill", rarity: "common", sys: "运", cost: "[1]", p: { add: 2, draw: 1 },
    text: "把 <add> 张随机魔力运转洗进抽牌堆，*本场*有效。抽 <draw> 张法术牌。", up: { p: { draw: 2 } } },
  glyphbook: { name: "运转之书", type: "power", rarity: "uncommon", sys: "运", cost: "1",
    text: "每回合开始时，把一张随机魔力运转放进手里。", up: { innate: true, text: "*固有*。每回合开始时，把一张随机魔力运转放进手里。" } },
  glyphchain: { name: "连环运转", type: "skill", rarity: "rare", sys: "运", cost: "1", exhaust: true, p: { cap: 3 },
    text: "本回合打出过几张魔力运转，就放几张随机的进手里（至多 <cap>）。*消耗*。", up: { cost: "0" } },
  // 沉思（v0.35）：拿奥能换法力
  ponder: { name: "沉思", type: "skill", rarity: "common", neutral: true, cost: "0", p: { draw: 0 },
    text: "花 1 点奥能：获得 1 点法力。", up: { p: { draw: 1 }, text: "花 1 点奥能：获得 1 点法力。抽 <draw> 张法术牌。" } },

  /* ── v0.33：权限（临时解锁）、造 0、进 10 系列、兑现、找牌 ──
     总规则（v0.37）：效果让能编辑的数字（符石，或虚线 / 已解锁的数位）的个位新变成 0 就是进 10，按位置判：写回的数字原来个位不是 0、现在是 0 才算；新造出的 0 符石照旧算；
     替换、锁着的数字不算；同一个数字每回合只算一次（mageCarryOncePerDigit）。没有牌写“算一次进 10”。
     need 里的 "pile"：打出前从一堆牌里选一张（p.pile：discard 弃牌堆 / draw 抽牌堆；p.only：只能选这一类；p.opt：那堆是空的也能打，只是没得选）。 */
  // 临时权限
  analyze: { name: "生命解析", type: "skill", rarity: "common", sys: "权", cost: "[1]", p: { draw: 1 },
    text: "本回合*解锁*所有敌人生命的一位（*已爆发*：两位）。抽 <draw> 张法术牌。", up: { cost: "0" } },
  feint: { name: "破招", type: "attack", rarity: "common", sys: "权", cost: "[1]", n: { power: "[6]" }, need: ["foe"],
    text: "选一名敌人：造成 {power} 点伤害，本回合*解锁*它意图的一位。", up: { n: { power: "[8]" } } },
  glimpse: { name: "窥破", type: "skill", rarity: "common", sys: "权", cost: "0", need: ["foe"], exhaust: true, p: { draw: 1 },
    text: "选一名敌人：本回合*解锁*它生命的一位。抽 <draw> 张法术牌。*消耗*。", up: { p: { draw: 2 } } },
  expose: { name: "彻底看穿", type: "skill", rarity: "uncommon", sys: "权", cost: "[1]", need: ["foe"],
    text: "选一名敌人：本回合*解锁*它生命和意图的所有数位。", up: { cost: "[0]" } },
  unbindmana: { name: "能量解构", type: "skill", rarity: "uncommon", sys: "权", cost: "1", exhaust: true, p: { draw: 1 },
    text: "本回合你的法力和奥能*能编辑*。抽 <draw> 张法术牌。*消耗*。",
    up: { exhaust: false, text: "本回合你的法力和奥能*能编辑*。抽 <draw> 张法术牌。" } },
  // 处决（v0.35）：伤害最多打到下一个整十（37 → 30），所以个位能编辑时一定进 10
  // v0.35 评测：伤害封顶到整十以后，2 费太贵（早拿到它的局胜率 69%，平均 85%），费用 [2] → [1]，升级 [1] → [0]
  execute: { name: "处决", type: "attack", rarity: "uncommon", sys: "进", cost: "[1]", n: { power: "[8]" },
    text: "对所有敌人造成 {power} 点伤害，但最多打到下一个整十（37 → 30）。", up: { cost: "[0]" } },
  // costAll：费用是“全部法力”，至少要有 1 点。升级（hold）：在手里时法力就能编辑，先把法力换大再烧
  manaburn: { name: "法力燃烧", type: "attack", rarity: "uncommon", sys: "进", cost: "0", costAll: true, n: { power: "[7]" }, p: { hold: 0 },
    text: "花光所有法力，每点对最近的敌人造成 {power} 点伤害。",
    up: { p: { hold: 1 }, text: "在手里时法力*能编辑*。花光所有法力，每点对最近的敌人造成 {power} 点伤害。" } },
  carryup: { name: "进位术", type: "skill", rarity: "uncommon", sys: "进", cost: "[2]", need: ["card"], exhaust: true,
    text: "选一张手牌：本回合它的伤害（没有就改护盾）进到下一个整十。*消耗*。", up: { cost: "[1]" } },
  tenform: { name: "十全术式", type: "skill", rarity: "rare", sys: "进", cost: "3", need: ["card"], p: { stay: 0 },
    text: "选一张手牌：本回合它的伤害（没有就改护盾）变成 [1][0]。",
    up: { p: { stay: 1 }, text: "选一张手牌：*本场*它的伤害（没有就改护盾）变成 [1][0]。" } },
  // 进 10 系列：这回合进过 10 之后变强，或者别的牌数字变大时跟着涨
  surgehit: { name: "乘势冲击", type: "attack", rarity: "common", sys: "进", cost: "[1]", n: { power: "[7]" },
    text: "对最近的敌人造成 {power} 点伤害。*已爆发*：改为所有敌人。", up: { n: { power: "[9]" } } },
  loopward: { name: "回环结界", type: "skill", rarity: "common", sys: "进", cost: "[1]", n: { block: "[5]" },
    text: "获得 {block} 点护盾。*已爆发*：护盾翻倍。", up: { n: { block: "[7]" } } },
  eureka: { name: "灵光一现", type: "skill", rarity: "uncommon", sys: "进", cost: "2", p: { draw: 2, mana: 0 },
    text: "抽 <draw> 张法术牌。*已爆发*：费用 0。",
    up: { p: { mana: 1 }, text: "抽 <draw> 张法术牌。回复 <mana> 点法力。*已爆发*：费用 0。" } },
  resonant: { name: "共振飞弹", type: "attack", rarity: "uncommon", sys: "进", cost: "[2]", retain: true, n: { power: "[5]" }, p: { grow: 2 },
    text: "*保留*。对最近的敌人造成 {power} 点伤害。别的手牌伤害或护盾每涨一次，它伤害 +<grow>。", up: { p: { grow: 3 } } },
  // 兑现
  aimcarry: { name: "聚焦", type: "skill", rarity: "common", sys: "进", cost: "0", need: ["card"], p: { all: 0 },
    text: "选一张手牌：本回合*零能涌动*的加成至少一半给它。",
    up: { p: { all: 1 }, text: "选一张手牌：本回合*零能涌动*的加成全部给它。" } },
  bastion: { name: "蓄能壁垒", type: "skill", rarity: "uncommon", sys: "进", cost: "[1]", exhaust: true, p: { draw: 0 },
    text: "获得等于本场累计*零能值*一半的护盾。*消耗*。", up: { retain: true, text: "*保留*。获得等于本场累计*零能值*一半的护盾。*消耗*。" } },
  reckon: { name: "清算", type: "attack", rarity: "rare", sys: "进", cost: "2", exhaust: true,
    text: "对所有敌人造成等于本场累计*零能值*的伤害。*消耗*。", up: { exhaust: false, text: "对所有敌人造成等于本场累计*零能值*的伤害。" } },
  tenfold: { name: "整十律", type: "power", rarity: "rare", sys: "进", cost: "2",
    text: "每当*零能爆发*，下一张攻击牌伤害翻倍（不叠加）。", up: { cost: "1" } },
  // 找牌：回溯不能选别的回溯（两张互相捞会没完没了）
  retrieve: { name: "回溯", type: "skill", rarity: "common", cost: "0", need: ["pile"], exhaust: true, p: { pile: "discard" },
    text: "从弃牌堆选一张牌放进手里（回溯除外）。*消耗*。", up: { exhaust: false, text: "从弃牌堆选一张牌放进手里（回溯除外）。" } },
  seek: { name: "检索", type: "skill", rarity: "common", sys: "运", cost: "[1]", need: ["pile"], p: { pile: "draw", only: "glyph", tokens: 1 },
    text: "从抽牌堆选一张魔力运转放进手里。创造 <tokens> 个随机符石。", up: { cost: "0" } },
  gleanbolt: { name: "拾遗箭", type: "attack", rarity: "common", cost: "[1]", n: { power: "[6]" }, need: ["pile"], p: { pile: "discard", opt: 1 },
    text: "对最近的敌人造成 {power} 点伤害。选弃牌堆的一张牌洗回抽牌堆。", up: { n: { power: "[8]" } } },
  review: { name: "温故", type: "skill", rarity: "common", cost: "[1]", need: ["pile"], p: { pile: "discard", opt: 1, draw: 2 },
    text: "选弃牌堆的一张牌洗回抽牌堆。抽 <draw> 张法术牌。", up: { p: { draw: 3 } } },

  /* ── v0.37 新攻击牌（用户拍板）──
     art：借用一张现有牌的插图（界面 mageCardFace 里认；美术脚本没动）。结算在 mage-combat.js 的 resolve。 */
  // 星陨连矢：need tok 只收两位数的符石（mageBigOnly）。50 = 5 次 0 伤害
  starvolley: { name: "星陨连矢", type: "attack", rarity: "uncommon", sys: "运", art: "skyfall", cost: "1", need: ["tok"],
    text: "用掉 1 个*两位数*符石：十位是次数，个位是每次伤害。", up: { cost: "0" } },
  // 运转之矢：顶替魔箭齐射。得数 = 运算出来的那个整数（4 ＋ 6 → 10，7 × 8 → 56，复刻 → 原数，分流 → 商）；本回合没打过运转就是 0
  glypharrow: { name: "运转之矢", type: "attack", rarity: "common", sys: "运", art: "volley", cost: "[1]",
    text: "对最近的敌人造成伤害，等于本回合上个运转的得数。", up: { cost: "[0]" } },
  doomscythe: { name: "断罪之镰", type: "attack", rarity: "uncommon", sys: "进", art: "finale", cost: "[1]", n: { power: "[5]" }, need: ["foe"], p: { more: 2 },
    text: "选一名敌人：造成 {power} 点伤害。它生命个位是 0 就再打 <more> 次。", up: { p: { more: 3 } } },
  // 柴薪（用户定名）：need atk 可以空着（p.atkOpt，手里没有能对调的攻击牌就只打伤害）。对调整个伤害数字，算替换：接手的牌触发新数，不算进 10
  kindle: { name: "柴薪", type: "attack", rarity: "uncommon", sys: "新", art: "selfdestruct", cost: "[2]", n: { power: "[9]" }, need: ["atk"], p: { atkOpt: 1 },
    text: "对最近的敌人造成 {power} 点伤害，再和一张手牌对调伤害。", up: { cost: "[1]" } },
  // 饥渴之刃：它的数字每被替换一次（拿符石换、对调、柴薪、魔力共鸣），本场多打一次（card.fed，留整场）
  thirst: { name: "饥渴之刃", type: "attack", rarity: "uncommon", sys: "新", art: "hone", cost: "[1]", retain: true, n: { power: "[3]" },
    text: "*保留*。对最近的敌人造成 {power} 点伤害。被*替换*几次，多打几次。", up: { cost: "[0]" } },
  // 缴械斩：伤害的个位和意图的个位对调（替换，不算进 10），再打。意图个位锁着也能对调，铭刻的不行
  disarm: { name: "缴械斩", type: "attack", rarity: "uncommon", sys: "权", art: "voidblade", cost: "[1]", n: { power: "[0]" }, need: ["foe"],
    text: "选一名敌人：伤害 {power} 和它意图个位对调，再造成伤害。", up: { cost: "[0]" } },
  // 反噬之矢：按头上显示的攻击意图算（引擎 shownAttack：够不着、失衡也照算，不攻击是 0）
  backlash: { name: "反噬之矢", type: "attack", rarity: "common", neutral: true, art: "bolt", cost: "[1]", n: { mult: "2" }, need: ["foe"],
    text: "选一名敌人：造成它攻击意图 {mult} 倍的伤害。", up: { n: { mult: "[2]" } } },
  // 回旋飞刃：本回合下一张攻击牌打出后回到手里（turn.boomer），每张每回合最多回一次（card.backRound）
  boomerang: { name: "回旋飞刃", type: "attack", rarity: "rare", neutral: true, art: "chain", cost: "[1]", n: { power: "[3]" },
    text: "对最近的敌人造成 {power} 点伤害。本回合再打出攻击后，它回手。", up: { cost: "[0]" } }
};
// 只收两位数符石的牌（星陨连矢，v0.37）
const mageBigOnly = new Set(["starvolley"]);

// 一张牌除了 sys 之外还沾哪些体系（统计和图鉴用，一张牌可以属于好几个；sys 是主体系，决定牌组倾向）。
// 能 = 能量（法力 / 奥能）、找 = 找牌过牌、地 = 地面数字和站位
const mageCardAlso = {
  plus: "进", minus: "进", times: "进", sum: "进", steal: "进", raze: "进", comp: "进",
  refill: "能", convert: "能进", spark: "能", sea: "能", sagestone: "能", pact: "能", backflow: "能", nullsap: "能", tenlaw: "进能", wellspring: "能进",
  unbindmana: "能进", manaburn: "能权", eureka: "找能", analyze: "进", execute: "权", carryup: "新", tenform: "新权", resonant: "新",
  peek: "进", ledger: "进", blank: "找", zeroecho: "找", siphon: "找", seek: "找", retrieve: "找", gleanbolt: "找", review: "找", triad: "能",
  mastery: "找", infuse: "新", transcribe: "新", ember: "能", ponder: "能", realedit: "", improv: "找", stockpile: "找", glyphbook: "", glyphchain: "",
  sweep: "地", meteor: "地", seal: "地", shift: "地", ley: "地", quake: "地", atlas: "地",
  // v0.37 新攻击牌：断罪之镰要把敌人生命个位凑成 0，解锁生命的牌能帮它对准
  doomscythe: "权"
};

// 一张牌在奖励和商店里算哪一档：初始的 ＋－ 算普通（算式的普通档），其余就是它的稀有度
// 停用的牌不进任何牌池，图鉴里也不列：off 是被判定为"没特点"而撤下的（定义留着，旧存档里的还能用）
const mageCardOff = key => Boolean(mageCards[key].off);
// v0.33 删掉的牌：旧存档里遇到，换成这张（见 mage-combat.js 的 restore）
const mageCardGone = { twin: "surgehit", mirror: "loopward", attune: "sweep", doubleshade: "feint", duality: "tenfold", gemini: "reckon", symmetry: "tenfold",
  voidstrike: "surgehit", tide: "seek", zero: "eureka", drywell: "spring", burst: "tenfold", gather: "loopward", reservoir: "loopward",
  etch: "feint", corrode: "execute", focus: "aimcarry", flow: "tenlaw", ascend: "tenfold" };
const mageCardTier = key => (mageCardOff(key) ? null : mageCards[key].rarity === "basic" && mageCards[key].type === "glyph" ? "common" : mageCards[key].rarity);
const mageStarterDeck =["needle", "needle", "needle", "ward", "ward", "ward", "sweep", "plus", "plus", "minus", "steal", "refill"];
const mageStarterReserve = [4, 4, 4, 5, 5, 5, 6, 6, 6];
/* 符石附魔：每个符石有一个附魔槽。三条底层规则：
   1. 附魔永久刻在储备里的那颗石头上（一颗一个槽，新的会顶掉旧的）。储备里没附魔的石头就是一个数字，带附魔的写成 { v, e }。
   2. 战斗里附魔跟着数字走：符石是 { id, v, e }；拿它去换一个数位，附魔就跟着这个数到那个数位上（记在 run.marks 里），
      换回来的数带着那个数位上原有的附魔。数位上的附魔只管这一场战斗，下一场石头还是从储备里原样抽出来。
   3. 带附魔的数字参加魔力运转（＋－×÷）：附魔随机落到一个得数上。两个数都带附魔就各落一个；得数不够分，多出来的那个附魔消失。
      ＝ 是复制：原来的符石留着附魔，复制品是空槽。
   tier：评级 common 普通 / uncommon 罕见 / rare 稀有，决定出现概率和价格（mageEnchantOdds、mageEnchantPrices）。
   only: "event" = 商店和精英都不出，只能从指定的奇遇拿。stay: true = 这个附魔留在符石上，不跟着数字走。
   来源：商店的附魔服务（每家两种）、打赢精英送一次、奇遇“符文工匠”“流脂古树”。效果在 mage-combat.js 里按键判断。 */
const mageEnchants = {
  flex: { name: "灵活", tier: "common", text: "每回合和这个数字的第一次交换不消耗奥能。" },
  keen: { name: "锋利", tier: "common", v: 2, text: "这个数字在一张牌的伤害数位上时，那张牌的伤害 +2。" },
  sturdy: { name: "坚固", tier: "common", v: 2, text: "这个数字在一张牌的护盾数位上时，那张牌的护盾 +2。" },
  light: { name: "轻盈", tier: "common", stay: true, text: "这个符石不占符石栏的位置，不算进容量。这个附魔留在符石上。" },
  volatile: { name: "爆裂", tier: "common", text: "这个符石被一张牌用掉时（魔力运转不算），对最近的敌人造成等于它的伤害。" },
  swift: { name: "迅捷", tier: "common", text: "这个符石被一张牌用掉时（魔力运转不算），抽 1 张牌。" },
  prime: { name: "先机", tier: "common", stay: true, text: "每场战斗开始时，这颗符石一定在你最先摸到的符石里。这个附魔留在符石上。" },
  anchor: { name: "锚定", tier: "common", stay: true, text: "敌人夺不走这个符石，诅咒也吃不掉它。这个附魔留在符石上。" },
  burn: { name: "燃烧", tier: "uncommon", text: "持有者的回合开始时，这个数字变成 0，持有者获得等于原数的燃烧。换到敌人身上就烧敌人，留在自己手里就烧自己。" },
  frost: { name: "寒霜", tier: "uncommon", text: "这个数字在敌人的意图上时：下回合它新意图的同一位还是这个数。只管一回合。" },
  chime: { name: "共鸣", tier: "uncommon", text: "这个数字每参加一次魔力运转，抽 1 张牌。" },
  gilded: { name: "镀金", tier: "uncommon", text: "战斗胜利时这个符石还在符石栏里，获得等于它的金币。" },
  grow: { name: "成长", tier: "uncommon", text: "每场战斗开始时，这颗符石的数字永久 +1，最高到 9。" },
  shock: { name: "雷击", tier: "uncommon", text: "把这个数字换到敌人身上（意图、生命、特性）时，对那个敌人造成等于这个数字的伤害。" },
  leech: { name: "汲取", tier: "uncommon", v: 2, text: "这个数字在一张攻击牌的伤害数位上时，那张牌每次打出，你回复 2 点生命。" },
  aegis: { name: "护佑", tier: "uncommon", stay: true, text: "你的回合结束时这个符石还在符石栏里，获得等于它一半的护盾（向上取整）。这个附魔留在符石上。" },
  twin: { name: "双生", tier: "rare", stay: true, text: "从符石袋里摸到这颗符石时，再创造一个和它一样的符石（没有附魔）。这个附魔留在符石上。" },
  recall: { name: "归返", tier: "rare", stay: true, text: "这个符石被一张牌用掉后（魔力运转不算），下回合开始时回到符石栏。两位数的符石不会回来。这个附魔留在符石上。" },
  key: { name: "钥匙", tier: "rare", stay: true, text: "每回合一次，这个符石可以换进手牌或敌人意图上的固化位（实线数字）。这个附魔留在符石上。" },
  mirror: { name: "镜像", tier: "rare", stay: true, text: "每场战斗一次：交换时对方变成这个数，这个符石自己不变。这个附魔留在符石上。" },
  sticky: { name: "粘性", tier: "rare", only: "event", text: "用这个符石去加场上的虚线数字时，得数也合成一个符石，那个位置变成 0（9 ＋ 敌人意图的 8 → 符石 17，意图变 0）。" }
};
const mageEnchantOdds = { shop: { common: 60, uncommon: 30, rare: 10 }, elite: { common: 50, uncommon: 35, rare: 15 } };
const mageEnchantPrices = { common: 9, uncommon: 14, rare: 22 };
// 燃烧（状态）：回合开始时受到这么多伤害（无视护盾），然后减半（向下取整）
const mageBurnDecay = value => Math.floor(value / 2);
const mageStoneV = stone => typeof stone === "number" ? stone : stone.v;
const mageStoneE = stone => typeof stone === "number" ? null : stone.e ?? null;
const mageStartTokens = 5;
/* 试验规则“符石流转”（v0.27）：符石不再整场保留。每回合开始时，没用完的符石放掉，从符石袋重新摸 mageFlowDraw 个；
   袋子摸空了就把全部储备洗回去。袋子是 1~9 各一颗，所以每回合手气不一样。
   mageFlow 是“新开的一局用不用这条规则”的默认值；每一局自己记在 run.flow 里，中途不会变。改成 false 就回到原版。 */
let mageFlow = false;
const mageFlowDraw = 5;
/* 魔力潮涌和魔力风暴（v0.28）。潮涌：敌人的审判落下前的那个回合，你手牌上的伤害和护盾数字多出一个能换的十位。
   风暴：战斗拖到第 normal 回合（首领战第 boss 回合）起，每回合都潮涌，同时所有敌人的攻击每回合 +atk。用来保证战斗不拖。 */
const mageStorm = { normal: 7, boss: 13, atk: 3 };
// 魔力潮涌（整手牌开十位）是进 10 的早期尝试，v0.31 起关掉，以进 10 按钮为准；改成 true 可以找回来。
// 关掉后魔力风暴只剩“敌人攻击每回合 +atk”这一层催促
const mageSurge = false;
/* 进 10（v0.36 总规则，v0.37 改成按位置判；所有角色通用，只看数字）：一个效果让“能编辑的数字”的个位新变成 0（原来不是 0，现在是 0），
   就进 10 一次，这场战斗的累计值 +mageCarryStep。能编辑 = 符石，或者当时是游离位 / 已解锁的数位。
   算：魔力运转（所有运转，连同粘性 / 进位法则 / 矮人熔炉合成一个数、符文拼接）——用户：“创造出新的 0”，按位置判：
     写回去的每个数字，能编辑、原来个位不是 0、现在是 0，各算一次（0 符石 × 数字 5 → 1 次；数字 0 ＋ 数字 5 摆成“5、0”1 次、摆成“0、5”0 次；
     数字 0 × 数字 0 → 0 次；两个数字 5 － 5 → 2 次）——0 写回 0 不是新的（不然“附加 0＋0”每回合白拿两次）；
     新造出来的符石个位是 0，各算一次（激化 0、复刻 0、0 符石 × 5 符石、补全数字 0 时数字留 1 剩下的那个 0、汇聚得数个位 0，溢出了也算）；
   伤害把生命个位打成新 0（23 → 20、7 → 0；20 → 0 个位本来就是 0，不算）、处决、归零斩、法术窃取偷到 0、进位术、十全术式、
   魔力共鸣加出整十（8 ＋ 2）、能编辑时把法力 / 奥能花到 0……
   不算：替换（拿符石换、对调、魔力灌注、逆转术，连替换付的奥能花到 0 也不算）；锁着的数字；写回去还是 0 的那个 0（原来个位就是 0）；
   敌人的回合、回合开始的布置。
   判定在 mage-combat.js 的 noteZero / glyphZeros，计数和顺带效果在 carryEvent。 */
const mageCarryStep = 10;
// 同一个数字（手牌上的一个数、敌人的意图 / 生命、你的法力、一个地面格、一个符石……）每回合最多进 10 一次；进过的这回合在界面上标红，下回合恢复。
// 改成 false 就不限次数（只用来做模拟对照）
let mageCarryOncePerDigit = true;
// 成长（v0.33 方案甲）：每打倒一个首领，之后每场战斗开始时累计值就先有这么多（第二层 10，第三层 20）
const mageCarryStart = 10;
// 魔力运转的掉率（v0.33）：牌组里魔力运转不到 low 这个比例时，奖励和商店里魔力运转的权重 ×up；超过 high 时 ×down
const mageGlyphDrop = { low: 0.2, high: 0.35, up: 1.5, down: 0.5 };
// 不死：被击败时生命高于这个数才会复活（打到这个数或更低就不复活）；复活时的生命 = 最大生命 ÷ mageUndyingPart
const mageUndyingFloor = -10;
const mageUndyingPart = 5;
// 同一回合第 2 次起，每次进 10 额外多攒多少。默认 0（每次固定 +10）；想试“连凑有奖励”就改这个数，或者模拟时传 opts.combo
let mageCarryCombo = 0;
// 测试用的极端难度：敌人攻击 / 生命的倍率。只为了在“太容易、测不出数值”的时候拉开差距，不是正式难度。
// 游戏页面地址后面加 ?test=atk、?test=hp、?test=both 可以手动试；模拟传 opts.atk / opts.hp
const mageTest = { atk: 1, hp: 1 };
if (typeof location !== "undefined") {
  const mode = new URLSearchParams(location.search).get("test");
  if (mode === "atk" || mode === "both") mageTest.atk = 2;
  if (mode === "hp" || mode === "both") mageTest.hp = 2;
}
const mageFlowReserve = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const mageTokenCap = 9;

/* 敌人。path 是每回合站的格子（1~9），acts 是意图循环：
   {a:"[6]"} 攻击；{a:"[4]",x:2} 连击；{wait:"蓄力"} 不行动；{g:"[8]"} 给自己护盾；
   {seal:1} 沉默（你下回合奥能 −1）；{grow:"[3]"} 强化（攻击永久 +N）；{stomp:3} 践踏（攻击 = 脚下地面数字 + 3）。
   traits：shell 石肤（每次受伤 −N）；parity 偶数结界（奇数伤害无效）；tilt 失衡（生命个位不大于 N 时不行动，N 写普通数字，不能换）；
   undying 不死（第一次被击败时生命高于 −10 就以最大生命的 1/5 复活）；link 传导（受伤只吃一半，另一半给最近的另一个敌人）；
   grow 狂暴（每回合结束攻击 +N）；count / doom 审判倒计时。
   第二、三层新增 —— 意图 {rob:1} 掠夺（拿走你最大的符石，攻击永久加上它）；
   traits：thorn 荆棘（攻击牌打它，自己受 N 点伤害）；regen 再生（每回合回 N 点生命）；weak 破绽（伤害个位等于 N 时翻倍）；
   enrage 触怒（替换它身上的数字，它攻击 +N，写普通数字）；rebirth 重生（第一次倒下时以这么多生命站起来，改用 acts2）。 */
const mageTraitText = {
  shell: "石肤：每次受到伤害时减少这个数。这个数是游离位，可以换小。",
  melee: "近战：离你不超过 <reach> 格才打得到你，够不着的回合攻击落空。每回合朝你走 <speed> 格，一直走到你面前；前面那格被别的敌人占着，就排在后面等。手长的近战排在第二位也打得到。",
  parity: "偶数结界：奇数点的伤害对它无效。",
  tilt: "失衡：轮到它行动时，如果它生命的个位不大于 <v>，它这回合不行动。",
  undying: "不死：第一次被击败时，如果生命没有被打到 −10 或更低，它会以最大生命的五分之一复活。打得够狠就不会复活。",
  link: "传导：它每次受到伤害只承受一半（向上取整），另一半传给离它最近的另一个敌人。只剩它自己时全额承受。",
  grow: "狂暴：每个回合结束时，它的攻击永久增加这个数。可以换小。",
  count: "审判：每回合 −1，数到 0 时造成大量伤害，然后重新计数。可以换一个大数字进去拖延。" + (mageSurge ? "它落下前的那个回合会引发魔力潮涌：你手牌上的伤害和护盾数字多出一个能换的十位。" : ""),
  stomp: "践踏：攻击等于它脚下的地面数字（有的还会再加一点）。它站在数字小的格子上时打得轻。",
  hpFloat: "生命的个位是游离位，可以直接替换。",
  thorn: "荆棘：你每次用攻击牌打中它，自己受到这么多伤害（护盾可以挡）。这个数是游离位，可以换小。",
  regen: "再生：它每回合行动之后回复这么多生命。这个数是游离位，可以换小。",
  weak: "破绽：打在它身上的一次伤害，个位等于这个数时翻倍。这个数是游离位，可以换成你打得出的数。",
  enrage: "触怒：你每替换它身上的一个数字（意图、生命、特性），它的攻击永久增加这么多。",
  rebirth: "重生：第一次被打倒时，它会以这么多生命重新站起来，并换一套行动。多出来的伤害不会带过去。",
  reborn: "已经重生过一次，这次打倒就是真的倒下。",
  hex: "张数是游离位：拿符石把它换成 0，这次下咒就落空；换大了它就多塞几张。",
  rob: "掠夺：夺走你最大的一个符石，它的攻击永久加上这个数的一半（向上取整）。先把大数字用掉，它就夺不到多少；只剩 0 的话它等于白忙。"
};

const mageEncounters = {
  gate: { name: "回廊入口", gold: 16, foes: [
    { name: "渡鸦", skin: "bird", hp: "14", path: [6, 5, 6], acts: [{ a: "[6]" }, { a: "[5]" }] },
    { name: "史莱姆", skin: "ink", hp: "1[7]", melee: true, speed: 2, path: [3], acts: [{ a: "[7]" }, { a: "[8]" }] }
  ] },
  desk: { name: "抄写室", gold: 18, foes: [
    { name: "书库卫兵", skin: "shell", hp: "24", melee: true, speed: 2, path: [3], acts: [{ a: "[8]" }, { a: "1[0]" }], traits: { shell: "[3]" } },
    { name: "渡鸦", skin: "bird", hp: "15", path: [7, 6, 7], acts: [{ a: "[5]" }, { a: "[6]" }] }
  ] },
  trail: { name: "石板小径", gold: 18, foes: [
    { name: "史莱姆", skin: "ink", hp: "1[8]", melee: true, speed: 2, path: [2], acts: [{ a: "[6]" }, { a: "[8]" }] },
    // v0.32：这里原来是石蹄兽（践踏）。地面默认不能改之后，第一层不再出现践踏怪
    { name: "书页精", skin: "bird", hp: "20", path: [7, 9, 8, 6], acts: [{ a: "[3]", x: 2 }, { a: "[4]", x: 2 }] }
  ] },
  pool: { name: "喷泉庭院", gold: 20, foes: [
    { name: "沉默妖精", skin: "bird", hp: "22", path: [3, 2, 3], acts: [{ a: "[6]" }, { seal: 1 }, { a: "[8]" }] },
    { name: "蓄能软泥", skin: "ink", hp: "36", path: [7, 8, 6], acts: [{ wait: "蓄力" }, { a: "[2]2" }, { a: "[6]" }] }
  ] },
  hall: { name: "镜厅", gold: 20, foes: [
    { name: "持盾卫兵", skin: "shell", hp: "24", melee: true, speed: 2, path: [3], acts: [{ g: "[9]" }, { a: "[8]" }, { a: "[6]" }] },
    { name: "镜像傀儡", skin: "boss", hp: "40", path: [6, 5, 6, 7], acts: [{ a: "1[1]" }, { a: "[7]" }], traits: { tilt: 2 } }
  ] },
  vine: { name: "藤蔓温室", gold: 22, foes: [
    { name: "渡鸦", skin: "bird", hp: "16", path: [1, 2, 1], acts: [{ a: "[6]" }, { a: "[5]" }] },
    { name: "魔藤", skin: "ink", hp: "44", path: [6, 6], acts: [{ a: "[5]" }], traits: { grow: "[3]" } }
  ] },
  parity: { name: "结界之门", gold: 22, foes: [
    { name: "结界卫士", skin: "shell", hp: "28", melee: true, speed: 2, path: [3], acts: [{ a: "[8]" }, { a: "[9]" }], traits: { parity: 1 } },
    { name: "沉默妖精", skin: "bird", hp: "20", path: [8, 7, 8], acts: [{ seal: 1 }, { a: "[8]" }] },
    { name: "史莱姆", skin: "ink", hp: "1[6]", melee: true, speed: 2, path: [5], acts: [{ a: "[6]" }, { a: "[7]" }] }
  ] },
  swarm: { name: "书架窄桥", gold: 24, foes: [
    { name: "渡鸦", skin: "bird", hp: "15", path: [1, 2, 1], acts: [{ a: "[6]" }, { a: "[5]" }] },
    { name: "书页精", skin: "bird", hp: "13", path: [4, 3, 4], acts: [{ a: "[2]", x: 2 }, { a: "[3]", x: 2 }] },
    { name: "暗影", skin: "ink", hp: "2[2]", path: [8, 7, 8], acts: [{ wait: "蓄力" }, { a: "1[2]" }] }
  ] },
  maze: { name: "迷宫书库", gold: 26, foes: [
    { name: "镜像傀儡", skin: "boss", hp: "36", path: [3, 4, 3, 2], acts: [{ a: "[9]" }, { a: "[7]" }], traits: { tilt: 2 } },
    // v0.32：地面默认不能改了，践踏怪挪到第二层（药剂库），这里换成蓄力的暗影
    { name: "暗影", skin: "ink", hp: "30", path: [8, 6, 9, 7], acts: [{ wait: "蓄力" }, { a: "1[3]" }] }
  ] },
  elite1: { name: "魔像监工", gold: 40, elite: true, foes: [
    { name: "渡鸦哨兵", skin: "bird", hp: "12", path: [1, 2, 1], acts: [{ a: "[5]" }, { a: "[6]" }] },
    { name: "魔像监工", skin: "boss", hp: "76", path: [5, 4, 6], acts: [{ a: "1[1]" }, { g: "1[2]" }, { wait: "蓄力" }, { a: "[2][2]" }] },
    { name: "尖刺史莱姆", skin: "ink", hp: "1[2]", path: [9, 8, 9], acts: [{ a: "[4]" }, { a: "[7]" }] }
  ] },
  elite2: { name: "奇偶审判官", gold: 42, elite: true, foes: [
    { name: "奇偶审判官", skin: "boss", hp: "68", path: [4, 5, 3], acts: [{ a: "1[2]" }, { seal: 1 }, { a: "[6]", x: 2 }], traits: { parity: 1 } },
    { name: "魔藤", skin: "ink", hp: "22", path: [8, 8], acts: [{ a: "[4]" }], traits: { grow: "[2]" } }
  ] },
  boss: { name: "回廊守门人", gold: 50, boss: true, foes: [
    { name: "门廊卫兵", skin: "shell", hp: "24", path: [1, 2, 3], acts: [{ a: "[6]" }, { a: "[8]" }], traits: { shell: "[2]" } },
    { name: "回廊守门人", skin: "boss", hp: "200!", path: [9, 7, 5, 8],
      acts: [{ a: "1[1]" }, { a: "[5]", x: 2 }, { g: "1[5]" }, { grow: "[3]" }, { a: "1[7]" }], traits: { count: "[6]", doom: 40 } }
  ] },

  // ── 第二层 · 炼金地窖：荆棘、再生、掠夺、触怒 ──
  cellar: { name: "地窖入口", gold: 24, foes: [
    { name: "石像鬼", skin: "shell", hp: "44", melee: true, speed: 2, path: [3], acts: [{ a: "[8]" }, { a: "1[0]" }], traits: { tilt: 2 } },
    { name: "小魔怪", skin: "bird", hp: "29", path: [7, 8, 7], acts: [{ a: "[3]", x: 2 }, { a: "[6]" }] }
  ] },
  still: { name: "蒸馏室", gold: 26, foes: [
    { name: "荆棘魔像", skin: "shell", hp: "55", melee: true, speed: 1, reach: 2, path: [3], acts: [{ g: "[8]" }, { a: "[9]" }, { a: "1[3]" }], traits: { thorn: "[2]" } },
    { name: "炼金学徒", skin: "bird", hp: "31", path: [8, 7, 8], acts: [{ seal: 1 }, { a: "[7]" }, { a: "[5]" }] }
  ] },
  den: { name: "地精巢穴", gold: 26, foes: [
    { name: "地精窃贼", skin: "bird", hp: "31", path: [3, 2, 3], acts: [{ a: "[5]" }, { rob: 1 }, { a: "[7]" }] },
    { name: "地精打手", skin: "shell", hp: "44", melee: true, speed: 3, path: [4], acts: [{ a: "1[1]" }, { a: "[8]" }] },
    { name: "地精窃贼", skin: "bird", hp: "2[9]", path: [9, 8, 9], acts: [{ a: "[6]" }, { a: "[5]" }, { rob: 1 }] }
  ] },
  vault: { name: "药剂库", gold: 28, foes: [
    { name: "巨魔", skin: "boss", hp: "70", melee: true, speed: 1, reach: 2, path: [3], acts: [{ a: "1[4]" }, { a: "[9]" }, { a: "1[2]" }], traits: { regen: "[4]" } },
    { name: "石蹄兽", skin: "shell", hp: "38", path: [8, 6, 9, 7], acts: [{ stomp: 1 }] }
  ] },
  kennel: { name: "座狼兽栏", gold: 28, foes: [
    { name: "座狼", skin: "ink", hp: "36", melee: true, speed: 3, path: [3], acts: [{ a: "[6]", x: 2 }, { a: "1[1]" }], traits: { link: 1 } },
    { name: "驯兽师", skin: "bird", hp: "34", path: [5, 5], acts: [{ grow: "[2]" }, { a: "[6]" }, { seal: 1 }] },
    { name: "座狼", skin: "ink", hp: "3[5]", melee: true, speed: 3, path: [7], acts: [{ a: "1[1]" }, { a: "[6]", x: 2 }], traits: { link: 1 } }
  ] },
  forge: { name: "熔炉间", gold: 30, foes: [
    { name: "铁甲卫士", skin: "shell", hp: "52", melee: true, speed: 1, path: [2], acts: [{ g: "[9]" }, { a: "1[0]" }, { a: "1[2]" }], traits: { shell: "[2]" } },
    { name: "火蜥蜴", skin: "ink", hp: "55", path: [7, 7], acts: [{ a: "[5]" }], traits: { grow: "[2]" } }
  ] },
  gallery: { name: "肖像长廊", gold: 30, foes: [
    { name: "石像鬼", skin: "shell", hp: "42", melee: true, speed: 2, path: [3], acts: [{ a: "[8]" }, { a: "1[0]" }], traits: { tilt: 2 } },
    { name: "画中女妖", skin: "boss", hp: "75", path: [6, 7, 6, 5], acts: [{ a: "1[2]" }, { a: "[5]", x: 2 }], traits: { tilt: 2, enrage: 2 } }
  ] },
  crypt: { name: "骸骨甬道", gold: 32, foes: [
    { name: "骷髅兵", skin: "shell", hp: "34", melee: true, speed: 2, reach: 2, path: [3], acts: [{ a: "[9]" }, { a: "1[1]" }], traits: { undying: 1 } },
    { name: "死灵法师", skin: "bird", hp: "49", path: [8, 9, 8], acts: [{ grow: "[2]" }, { a: "[9]" }, { seal: 1 }, { a: "[9]" }] },
    { name: "骷髅兵", skin: "shell", hp: "3[1]", melee: true, speed: 2, reach: 2, path: [6], acts: [{ a: "1[1]" }, { a: "[9]" }], traits: { undying: 1 } }
  ] },
  alchemist: { name: "炼金术士", gold: 55, elite: true, foes: [
    { name: "魔仆", skin: "ink", hp: "26", path: [2, 1, 2], acts: [{ a: "[5]" }, { a: "[4]" }] },
    { name: "炼金术士", skin: "boss", hp: "143", path: [5, 6, 4], acts: [{ a: "1[2]" }, { rob: 1 }, { a: "[6]", x: 2 }, { curse: "[2]", card: "brand" }], traits: { regen: "[5]" } },
    { name: "魔仆", skin: "ink", hp: "2[9]", path: [9, 8, 9], acts: [{ a: "[4]" }, { a: "[6]" }] }
  ] },
  knight: { name: "荆棘骑士", gold: 55, elite: true, foes: [
    { name: "荆棘骑士", skin: "boss", hp: "135", path: [4, 5, 3], acts: [{ a: "1[4]" }, { wait: "举剑" }, { a: "2[2]" }, { g: "1[2]" }], traits: { thorn: "[3]", shell: "[2]" } },
    { name: "扈从", skin: "bird", hp: "30", path: [8, 7, 8], acts: [{ curse: "[1]", card: "shackle" }, { a: "[8]" }, { a: "[6]" }] }
  ] },
  boss2: { name: "石心巨像", gold: 60, boss: true, foes: [
    { name: "熔炉小鬼", skin: "ink", hp: "34", path: [1, 2, 1], acts: [{ a: "[6]" }], traits: { grow: "[2]" } },
    { name: "石心巨像", skin: "boss", hp: "286!", path: [8, 6, 9, 7],
      acts: [{ a: "1[4]" }, { a: "[7]", x: 2 }, { rob: 1 }, { g: "1[8]" }, { a: "2[0]" }], traits: { shell: "[3]", count: "[5]", doom: 50 } }
  ] },

  // ── 第三层 · 观星台：破绽、重生，和前面机制的组合 ──
  stairs: { name: "旋梯", gold: 32, foes: [
    { name: "星界猎犬", skin: "ink", hp: "79", melee: true, speed: 3, path: [4], acts: [{ a: "[7]", x: 2 }, { a: "1[4]" }] },
    { name: "占星学徒", skin: "bird", hp: "65", path: [7, 8, 7], acts: [{ seal: 1 }, { a: "1[0]" }, { rob: 1 }, { a: "[8]" }] }
  ] },
  orrery: { name: "星象仪室", gold: 34, foes: [
    { name: "小魔怪", skin: "bird", hp: "47", path: [6, 7, 6], acts: [{ a: "[4]", x: 2 }, { a: "[8]" }] },
    { name: "星辰魔像", skin: "shell", hp: "155", melee: true, speed: 2, path: [3], acts: [{ g: "1[2]" }, { a: "1[4]" }, { a: "1[8]" }], traits: { shell: "[3]", weak: "[7]" } }
  ] },
  archive: { name: "禁书室", gold: 34, foes: [
    { name: "咒文书", skin: "bird", hp: "61", path: [4, 5, 4], acts: [{ a: "[9]" }, { seal: 1 }], traits: { parity: 1 } },
    { name: "禁书守卫", skin: "shell", hp: "101", melee: true, speed: 2, path: [3], acts: [{ a: "1[5]" }, { a: "1[1]" }], traits: { thorn: "[3]" } },
    { name: "咒文书", skin: "bird", hp: "5[9]", path: [9, 8, 9], acts: [{ a: "[7]" }, { a: "[9]" }, { seal: 1 }], traits: { parity: 1 } }
  ] },
  aerie: { name: "狮鹫巢", gold: 36, foes: [
    { name: "鹰身女妖", skin: "bird", hp: "54", path: [2, 1, 2], acts: [{ a: "[8]" }, { rob: 1 }, { a: "[7]" }] },
    { name: "狮鹫", skin: "boss", hp: "137", path: [6, 4, 7, 5], acts: [{ a: "[5]", x: 3 }, { wait: "盘旋" }, { a: "1[8]" }] }
  ] },
  prism: { name: "棱镜厅", gold: 36, foes: [
    { name: "棱镜体", skin: "ink", hp: "86", path: [3, 3], acts: [{ a: "[8]" }, { g: "1[0]" }, { a: "[9]" }], traits: { regen: "[5]", weak: "[3]" } },
    { name: "镜像魔", skin: "boss", hp: "140", path: [7, 6, 7, 8], acts: [{ a: "1[7]" }, { a: "1[1]" }], traits: { tilt: 2, enrage: 3 } }
  ] },
  rift: { name: "裂隙边缘", gold: 38, foes: [
    { name: "虚空行者", skin: "ink", hp: "97", path: [3, 4, 3], acts: [{ a: "[8]" }], traits: { grow: "[2]", weak: "[4]" } },
    { name: "虚空行者", skin: "ink", hp: "9[9]", path: [7, 6, 7], acts: [{ a: "[7]" }], traits: { grow: "[2]", weak: "[6]" } }
  ] },
  bridge: { name: "星桥", gold: 38, foes: [
    { name: "占星学徒", skin: "bird", hp: "65", path: [2, 3, 2], acts: [{ a: "[9]" }, { seal: 1 }, { a: "[8]" }] },
    { name: "流星巨人", skin: "shell", hp: "166", path: [9, 7, 8, 6], acts: [{ stomp: 3 }], traits: { count: "[4]", doom: 26 } }
  ] },
  summit: { name: "塔顶回廊", gold: 40, foes: [
    { name: "棱镜体", skin: "ink", hp: "72", path: [2, 2], acts: [{ g: "[9]" }, { a: "1[0]" }], traits: { regen: "[4]", weak: "[5]" } },
    { name: "水晶凝视者", skin: "boss", hp: "180", path: [6, 7, 5], acts: [{ a: "1[3]" }, { rob: 1 }, { a: "[8]", x: 2 }], traits: { count: "[5]", doom: 28 } }
  ] },
  lich: { name: "巫妖", gold: 70, elite: true, foes: [
    { name: "骷髅卫士", skin: "shell", hp: "68", path: [2, 3, 2], acts: [{ a: "[9]" }, { a: "[7]" }], traits: { thorn: "[2]" } },
    { name: "巫妖", skin: "boss", hp: "270", path: [6, 5, 7], acts: [{ a: "1[6]" }, { curse: "[2]", card: "fog" }, { a: "[8]", x: 2 }, { rob: 1 }], traits: { enrage: 3, count: "[5]", doom: 34 } }
  ] },
  drake: { name: "幼龙", gold: 70, elite: true, foes: [
    { name: "幼龙", skin: "boss", hp: "306", path: [5, 6, 4], acts: [{ curse: "[2]", card: "brand" }, { a: "2[8]" }, { a: "1[0]", x: 2 }, { g: "1[8]" }, { grow: "[3]" }], traits: { shell: "[3]", weak: "[6]" } }
  ] },
  boss3: { name: "星穹大法师", gold: 0, boss: true, foes: [
    { name: "星界使魔", skin: "bird", hp: "72", path: [1, 2, 3], acts: [{ rob: 1 }, { a: "[8]" }, { a: "[9]" }] },
    { name: "星穹大法师", skin: "boss", hp: "324!", path: [9, 7, 5, 8],
      acts: [{ a: "1[6]" }, { a: "[6]", x: 3 }, { g: "2[0]" }, { a: "2[2]" }],
      acts2: [{ a: "1[9]" }, { a: "[8]", x: 3 }, { grow: "[3]" }, { a: "2[6]" }],
      traits: { weak: "[8]", count: "[6]", doom: 60, rebirth: 360 } }
  ] }
};

// 三层。每层几站看路线：层边界由路线推出——站里有首领遭遇的那一站结束一层（mageActStartsOf），不写死站数（v0.37）。
const mageActs = [{ name: "藏书回廊" }, { name: "炼金地窖" }, { name: "观星台" }];
// 每层敌人生命的总倍率（调难度的总旋钮）。现在的数值已经直接写在遭遇里了，所以都是 1。
const mageActTune = [1, 1, 1];
// 一条路线每层从第几站开始（0 起算），最后多一项 = 路线总长。首领站（站里有 boss 遭遇）的下一站开始新的一层
function mageActStartsOf(route) {
  const starts = [0];
  route.forEach((stop, index) => { if (index < route.length - 1 && stop.some(room => mageEncounters[room]?.boss)) starts.push(index + 1); });
  starts.push(route.length);
  return starts;
}
// 第 floor 站在第几层（0 起算）。starts 是 mageActStartsOf 的结果，必须给（没有默认值：老存档走 v0.36 路线，按正式路线猜会静默算错层）。
// 引擎和界面用 run.actOf()
const mageActOf = (floor, starts) => {
  if (!Array.isArray(starts)) throw new Error("mageActOf 要给层起点 starts（用 run.actOf() 或 mageActStartsOf(路线)）");
  let act = 0;
  while (act < Math.min(mageActs.length, starts.length - 1) - 1 && floor >= starts[act + 1]) act += 1;
  return act;
};
// 掠夺：夺走符石 n，攻击永久增加多少
// 两位数的符石被夺走也只按 9 算
const mageRobGain = value => Math.ceil(Math.min(value, 9) / 2);
// 奖励和商店里的牌直接是升级版的概率，按层（稀有牌除外）
const mageUpChance = [0, .25, .5];
// v0.36 的路线：每层 10 站——开场战、两段普通战（第二段可以走奇遇）、商店/休息、普通战、精英或普通、休息/商店、精英或普通（或奇遇）、休息、首领。
// v0.37 起它只是底子（正式路线 = 它每层插站，见下面 mageRoute）；没存路线、已经走过第 0 站的老存档照旧走它（MageRun.restore）。别删
const mageRouteV036 = [
  ["gate"], ["desk", "trail"], ["pool", "hall", "event"], ["shop", "rest"], ["vine", "parity"], ["elite1", "swarm"], ["rest", "shop"], ["elite2", "maze", "event"], ["rest"], ["boss"],
  ["cellar"], ["still", "den"], ["vault", "kennel", "event"], ["shop", "rest"], ["forge"], ["alchemist", "gallery"], ["rest", "shop"], ["knight", "crypt", "event"], ["rest"], ["boss2"],
  ["stairs"], ["orrery", "archive"], ["aerie", "prism", "event"], ["shop", "rest"], ["rift"], ["lich", "bridge"], ["rest", "shop"], ["drake", "summit", "event"], ["rest"], ["boss3"]
];
/* 路线插站（v0.37，正式路线和模拟的 opts.route 对象形式共用）：在 base 每层的基础上多插几站。返回 { route, sizes }（sizes：插完每层几站）
   spec = { fights, shrines, events }：每项是数字（每层都加这么多）或数组（按层分别加），不写就是 0。
     fights 普通战，路线上写 "fight"，到了才抽是哪一场（引擎 drawFight：本层路线上的普通遭遇，尽量不和这一层进过的、后面站里的重复）
     shrines 圣所 "shrine"          events 奇遇 "event"
   插在哪：开场那一站之后、首领前的休息处之前（没有休息处就是首领之前）。这一层原来第 1 ~ restAt 站各自前面是一个空档，
   k 个新站依次落在第 round((i+1)×restAt/(k+1)) 个空档，均匀铺开（v0.36 路线 restAt = 8：k = 3 → 第 2、4、6 站前）。
   新站之间的先后：每类按自己的个数均匀排开（第 j 个在 (j+0.5)/个数 处），再合起来排序，同一位置时普通战、奇遇、圣所，所以 2 战 + 1 圣所 是“战、圣所、战”。
   base 的层边界按它自己的首领站分（mageActStartsOf） */
function mageRouteInsert(base, spec) {
  const kinds = [["fights", "fight"], ["events", "event"], ["shrines", "shrine"]];
  for (const key of Object.keys(spec)) if (!kinds.some(([name]) => name === key)) throw new Error("路线插站不认识：" + key);
  const countOf = (value, act) => {
    const n = Array.isArray(value) ? value[act] ?? 0 : value ?? 0;
    if (!(Number.isInteger(n) && n >= 0)) throw new Error("路线插站的站数要是 0 以上的整数：" + JSON.stringify(value));
    return n;
  };
  const starts = mageActStartsOf(base), route = [], sizes = [];
  for (let act = 0; act < starts.length - 1; act += 1) {
    const part = base.slice(starts[act], starts[act + 1]);
    // 首领前的休息处（没有就是首领）：新站都插在它前面；空档 = 原路线第 1 ~ restAt 站各自的前面
    const restAt = part.length >= 2 && part[part.length - 2].includes("rest") ? part.length - 2 : part.length - 1;
    const items = [];
    kinds.forEach(([name, station], order) => {
      const count = countOf(spec[name], act);
      for (let j = 0; j < count; j += 1) items.push({ station, at: (j + .5) / count, order });
    });
    items.sort((a, b) => a.at - b.at || a.order - b.order);
    const slots = items.map((_, i) => Math.max(1, Math.min(restAt, Math.round((i + 1) * restAt / (items.length + 1)))));
    const out = [];
    part.forEach((station, index) => {
      items.forEach((item, i) => { if (slots[i] === index) out.push([item.station]); });
      out.push(station);
    });
    route.push(...out);
    sizes.push(out.length);
  }
  return { route, sizes };
}
// 正式路线（v0.37）：v0.36 路线每层 +2 场普通战 +1 个圣所，每层 13 站、共 39 站（首领在第 12 / 25 / 38 站，0 起算）。
// 每层：开场战、普通战、战斗、普通战或奇遇、商店/休息、圣所、普通战、精英或普通、战斗、休息/商店、精英或普通（或奇遇）、休息、首领。
// 每局开局时存进 run.route / run.actStarts（存档里带着），以后改这里不影响已经开打的局
const mageRoute = mageRouteInsert(mageRouteV036, { fights: 2, shrines: 1 }).route;
const mageRouteActStarts = mageActStartsOf(mageRoute);
const mageRooms = {
  shop: { name: "卷轴商店", icon: "coin", text: "买牌，或者移除一张牌。" },
  rest: { name: "休息处", icon: "heart", text: "回复生命，或者升级一张牌。" },
  event: { name: "奇遇", icon: "spell", text: "不用战斗。会遇到什么，到了才知道。" },
  // 圣所（v0.37）：移除一张牌 / 打磨符石 / 删一颗符石 / 什么都不做，四选一（见 mageShrine、引擎的 shrineWhy）。正式路线每层一个（mageRoute）
  shrine: { name: "圣所", icon: "mana", text: "移除一张牌、打磨符石，或者删一颗符石。" },
  // 路线上写 "fight" 的站：进站时引擎（drawFight）从这一层的普通遭遇里抽一场。这里只给地图上显示用（v0.37，正式路线每层两个）
  fight: { name: "战斗", icon: "damage", text: "这一层的一场普通战斗，到了才知道是哪一场。" }
};
// 圣所打磨几颗
const mageShrine = { polish: 2 };

/* ── 奇遇（事件）──
   走到"奇遇"站时，从还没遇到过的事件里随机抽一个（from：从第几层开始出现，0 起算）。
   每个选项的 fx 是按顺序结算的效果，说明文字由引擎按当前的数现算（见 mage-combat.js 的 eventOp）：
     ["hp", -10] 失去生命（不会致死，血不够就不能选）   ["heal", 10] 回复生命   ["max", ±8] 生命上限
     ["gold", ±40] 得到 / 付出金币                      ["allgold", 24] 交出全部金币，至少要有这么多
     ["flip", "hp" | "gold"] 十位和个位对调            ["pair"] 生命降到不高于现在的最近双连
     ["relic", 评级] 一件该评级的随机遗物              ["card", 稀有度, 是否升级] 一张随机牌
     ["upgrade", 2] 随机升级几张                        ["pick", "upgrade" | "remove" | "copy"] 自己挑一张牌
     ["bet", 押注, 赢了拿回] 掷 1~9，比生命个位大就赢   ["grab", 金币, 被咬掉的血, 每次增加的风险%] 可以连抓
   数值写成 [a, b, c] 就是三层各用一个。need: "seven" = 金币个位是 7 才能选。again: 选完不结束，可以再选。
     ["curse", 牌] 牌组里加入一张诅咒牌                 ["uncurse"] 移除牌组里所有诅咒牌（没有就不能选）
     ["halfgold"] 交出一半金币
     ["fight", [三层各自的遭遇]] 打一场，赢了照常拿金币和牌（遭遇带 elite 的还掉遗物）
     ["sneak", 金币, 每次增加的风险%, [遭遇]] 偷拿金币，可以连拿；吵醒了就打
     ["eat", [遭遇]] 打一场，敌人的生命 = 你现在的金币，赢了多拿这么多金币
     ["compose"] 挑两颗符石合成一颗（储备到下限就不能选）
   每个事件都另有一个"离开"；stay: true 的没有（被拦住了，必须选一个）。 */

// 吞金兽：生命 = 你的金币 × 这一层的倍率；金币少于 mageEaterMin 它不理你
const mageEaterScale = [5, 7.5, 10];
const mageEaterMin = 10;
// 只在奇遇里出现的敌人（不在路线上）。
Object.assign(mageEncounters, {
  bandit1: { name: "公会税吏", gold: 45, foes: [
    { name: "公会盗贼", skin: "bird", hp: "1[8]", path: [2, 1, 2], acts: [{ a: "[5]" }, { rob: 1 }, { a: "[6]" }] },
    { name: "公会税吏", skin: "shell", hp: "30", path: [5, 6, 5], acts: [{ a: "[8]" }, { g: "[6]" }, { a: "1[0]" }] },
    { name: "公会盗贼", skin: "bird", hp: "1[6]", path: [9, 8, 9], acts: [{ a: "[6]" }, { a: "[5]" }, { rob: 1 }] }
  ] },
  bandit2: { name: "公会税吏", gold: 60, foes: [
    { name: "公会盗贼", skin: "bird", hp: "3[0]", path: [2, 1, 2], acts: [{ a: "[6]" }, { rob: 1 }, { a: "[8]" }] },
    { name: "公会税吏", skin: "shell", hp: "48", path: [5, 6, 5], acts: [{ a: "1[0]" }, { g: "[9]" }, { a: "1[3]" }] },
    { name: "公会盗贼", skin: "bird", hp: "2[8]", path: [9, 8, 9], acts: [{ a: "[7]" }, { a: "[6]" }, { rob: 1 }] }
  ] },
  bandit3: { name: "公会税吏", gold: 75, foes: [
    { name: "公会盗贼", skin: "bird", hp: "6[0]", path: [2, 1, 2], acts: [{ a: "[8]" }, { rob: 1 }, { a: "[9]" }] },
    { name: "公会税吏", skin: "shell", hp: "96", path: [5, 6, 5], acts: [{ a: "1[2]" }, { g: "1[2]" }, { a: "1[5]" }] },
    { name: "公会盗贼", skin: "bird", hp: "5[8]", path: [9, 8, 9], acts: [{ a: "[9]" }, { a: "[8]" }, { rob: 1 }] }
  ] },
  guard1: { name: "石像守卫", gold: 45, elite: true, foes: [
    { name: "石像守卫", skin: "boss", hp: "9[6]", path: [5, 4, 6], acts: [{ wait: "苏醒" }, { a: "1[9]" }, { g: "1[2]" }, { a: "1[0]", x: 2 }], traits: { shell: "[2]" } }
  ] },
  guard2: { name: "石像守卫", gold: 60, elite: true, foes: [
    { name: "石像守卫", skin: "boss", hp: "18[0]", path: [5, 4, 6], acts: [{ wait: "苏醒" }, { a: "2[5]" }, { g: "1[8]" }, { a: "1[3]", x: 2 }], traits: { shell: "[3]" } }
  ] },
  guard3: { name: "石像守卫", gold: 75, elite: true, foes: [
    { name: "石像守卫", skin: "boss", hp: "33[0]", path: [5, 4, 6], acts: [{ wait: "苏醒" }, { a: "3[2]" }, { g: "2[4]" }, { a: "1[6]", x: 2 }], traits: { shell: "[4]" } }
  ] },
  // 吞金兽的生命在开打时换成"你的金币 × mageEaterScale"，这里的 hp 只是占位
  eater1: { name: "吞金兽", gold: 0, foes: [
    { name: "吞金兽", skin: "ink", hp: "10[0]", path: [5, 4, 6], acts: [{ a: "1[0]" }, { a: "1[3]" }, { g: "1[0]" }] }
  ] },
  eater2: { name: "吞金兽", gold: 0, foes: [
    { name: "吞金兽", skin: "ink", hp: "10[0]", path: [5, 4, 6], acts: [{ a: "1[5]" }, { a: "1[9]" }, { g: "1[5]" }] }
  ] },
  eater3: { name: "吞金兽", gold: 0, foes: [
    { name: "吞金兽", skin: "ink", hp: "10[0]", path: [5, 4, 6], acts: [{ a: "2[2]" }, { a: "2[6]" }, { g: "2[0]" }] }
  ] }
});
// 金币总旋钮：所有战斗掉的金币（上面写的是原始数）统一乘这个比例。奇遇里直接给的金币是手写的，已经按同样的比例改过。
const mageGoldRate = .16;
for (const encounter of Object.values(mageEncounters)) encounter.gold = encounter.gold ? Math.max(1, Math.round(encounter.gold * mageGoldRate)) : 0;

const mageEvents = {
  taxman: { name: "公会的买路钱", text: "三个人从柱子后面走出来，领头的翻开账本：“盗贼公会，例行收税。一半就行，我们讲规矩。”", options: [
    { label: "交钱", fx: [["halfgold"]] },
    { label: "动手", fx: [["fight", ["bandit1", "bandit2", "bandit3"]]] },
    { label: "按手印赊账", fx: [["curse", "shackle"]] }] },
  vault: { name: "受诅的宝库", text: "宝库的门没有上锁。门楣上刻着一行字：“拿走的，都要还。”", options: [
    { label: "抱走金像", fx: [["relic", "uncommon"], ["curse", "brand"]] },
    { label: "只抓一把金币", fx: [["gold", [14, 18, 21]], ["curse", "fog"]] }] },
  witch: { name: "女巫的大锅", text: "女巫搅着一锅冒泡的汤，头也不抬：“解咒六枚金币。补汤免费——免费的东西嘛，你懂的。”", options: [
    { label: "请她解咒", fx: [["gold", -6], ["uncurse"]] },
    { label: "喝一碗补汤", fx: [["max", 6], ["heal", 12], ["curse", "moth"]] }] },
  sleeper: { name: "沉睡的守卫", text: "一尊石像守卫靠墙坐着，一动不动，胸甲上嵌满了宝石。它的眼睛是闭着的——大概。", options: [
    { label: "悄悄撬一颗宝石", again: true, fx: [["sneak", [6, 7, 9], 30, ["guard1", "guard2", "guard3"]]] },
    { label: "一脚踢醒它", fx: [["fight", ["guard1", "guard2", "guard3"]]] }] },
  eater: { name: "吞金兽", text: "一只圆滚滚的怪物盯着你的钱袋流口水。传说它吞下多少金币就长多少肉，剖开来，金币一枚不少，还带着它原来肚子里的。", options: [
    { label: "把钱袋喂给它，再剖开", fx: [["eat", ["eater1", "eater2", "eater3"]]] },
    { label: "挠挠它的肚皮", fx: [["gold", [3, 4, 5]]] }] },
  mirror: { name: "镜之池", text: "回廊尽头有一汪不起波纹的水。水面上的倒影左右颠倒——连你身上的数字也是。", options: [
    { label: "照一照", fx: [["flip", "hp"]] },
    { label: "掬一捧水喝", fx: [["heal", 10]] }] },
  scale: { name: "颠倒天平", text: "一个地精商人守着一架古怪的天平：放上去的东西，轻重会反过来。“试试？不收钱。”", options: [
    { label: "把钱袋放上去", fx: [["flip", "gold"]] },
    { label: "把一张牌放上去", fx: [["pick", "remove"]] },
    { label: "帮他擦擦秤盘", fx: [["gold", [2, 3, 4]]] }] },
  gambler: { name: "骰子赌徒", text: "披斗篷的人在台阶上摇着一个九面骰。“规矩简单：我掷的数比你的命数大，钱归你。”他瞥了一眼你的钱袋，“当然，带着幸运七来的人，我直接认栽。”", options: [
    { label: "押一把", fx: [["bet", 8, 20]] },
    { label: "亮出幸运七", need: "seven", fx: [["gold", 17]] },
    { label: "不押钱，陪他掷一把解闷", fx: [["heal", 4]] }] },
  altar: { name: "血契祭坛", text: "祭坛上的符文暗着，凹槽里有干涸的血迹。它显然还在等下一位访客。", options: [
    { label: "滴几滴血", fx: [["hp", -10], ["upgrade", 2]] },
    { label: "立下重誓", fx: [["max", -6], ["card", "rare"]] }] },
  healer: { name: "行脚医师", text: "背着药箱的矮人拦住你：“你这脸色可不行。包扎七枚，强身药剂十四枚，概不赊账。旧绷带？那个白送。”", options: [
    { label: "讨一卷旧绷带", fx: [["heal", 6]] },
    { label: "包扎伤口", fx: [["gold", -7], ["heal", 25]] },
    { label: "喝强身药剂", fx: [["gold", -14], ["max", 8], ["heal", 8]] }] },
  shelf: { name: "被遗忘的书架", text: "一排没有编号的书架，积了很厚的灰。有几本书的批注比正文还多。", options: [
    { label: "抽一本带走", fx: [["card", "uncommon", true]] },
    { label: "坐下来细读批注", fx: [["pick", "upgrade"]] }] },
  mimic: { name: "饥饿的宝箱", text: "宝箱半开着，里面金光闪闪。箱盖边缘有一排可疑的牙印。", options: [
    { label: "伸手抓一把", again: true, fx: [["grab", [6, 8, 10], 10, 25]] },
    { label: "只捡掉在箱子外面的", fx: [["gold", [2, 3, 4]]] }] },
  scribe: { name: "抄写员的书桌", text: "一只不知疲倦的羽毛笔自己在纸上写着。旁边的牌子：“誊抄费——一点血墨。删改另算。”", options: [
    { label: "誊抄一份", fx: [["hp", -6], ["pick", "copy"]] },
    { label: "请它删改", fx: [["gold", -8], ["pick", "remove"]] },
    { label: "趴在书桌上打个盹", fx: [["heal", 5]] }] },
  // ["enchant", 键]：得到一次附魔，自己挑一颗储备里的符石刻上去；不写键就按商店的概率随机一种
  smith: { name: "符文工匠", text: "矮人工匠把你的符石袋倒在铁砧上，挨个掂了掂。“刻一道八枚金币，刻什么看我手感。要烧的那种？炉子在那边，自己来，烫着不赔。”", options: [
    { label: "付钱请他刻一道", fx: [["gold", -8], ["enchant"]] },
    { label: "借炉火自己烧一颗", fx: [["hp", -6], ["enchant", "burn"]] },
    { label: "在炉边烤烤火", fx: [["heal", 5]] }] },
  resin: { name: "流脂古树", text: "一棵老树的伤口里淌着琥珀色的树脂，落进去的两片叶子粘成了一片，再也分不开。树皮上有前人刻的字：“取一滴，还一年。”", options: [
    { label: "把一颗符石按进树脂", fx: [["max", -6], ["enchant", "sticky"]] },
    { label: "刮一点树脂敷伤口", fx: [["heal", 12]] }] },
  devil: { name: "魔鬼的契约", from: 1, text: "羊皮纸悬在半空，墨迹未干。条款只有两条，签哪一条都行。小字部分你看不清。", options: [
    { label: "以寿命签字", fx: [["max", -12], ["relic", "rare"]] },
    { label: "倒空钱袋", fx: [["allgold", 24], ["relic", "uncommon"]] },
    { label: "只借一笔钱", fx: [["gold", [24, 29, 34]], ["curse", "debt"]] }] },
  // ["compose"]：挑两颗储备里的符石合成一颗（v0.37，见 mageStoneEdit）。art：借女巫大锅的场景图（美术脚本没动，界面里认）
  crucible: { name: "炼金坩埚", art: "witch", text: "废弃的炼金室里，一口坩埚还在咕嘟作响。投进去的东西，会熔成一团。", options: [
    { label: "投两颗符石进去", fx: [["hp", -8], ["compose"]] }] }
};
const mageRestHeal = 20;
const magePrices = { common: 10, uncommon: 16, rare: 30, remove: 15 };
/* 局外的符石编辑（v0.37）：合成、删除、打磨、附魔（附魔见 mageEnchants）。
   min：储备至少留几颗，合成、删除到这个数就不能再做。
   合成：两颗合成一颗，＋（和不超过 9）或 －（大减小）；两颗都有附魔时自己挑留哪个。商店服务每家一次，compose 起价、每在商店合成过一次 +composeStep；
        奇遇“炼金坩埚”付生命合成一次（不涨商店的价）。
   删除：商店服务每家一次，trim 起价、每删过一颗 +trimStep（和删牌的价格分开算）。
        复核后从 6 / +3 提到 12 / +5（和删牌 15 / +5 一个档次）：太便宜时机器人每局必删 3 颗到下限，合成就没人用了。
   打磨：一颗符石 ±1~polish（结果在 0~9），附魔留着；“打磨 2 颗”是依次磨两颗不同的。精英奖励里和附魔二选一（elitePolish 颗）。 */
const mageStoneEdit = { min: 6, compose: 30, composeStep: 10, trim: 12, trimStep: 5, polish: 3, elitePolish: 2 };
// 牌组倾向：牌组里每有一张某体系的牌（初始牌不算），奖励和商店里该体系的牌被抽中的权重 +per，最多 +max。
// per: 0 就是关掉。稀有度的概率不受影响，只影响同一稀有度里挑哪张。
const mageAffinity = { per: 0.25, max: 1 };
const mageSysName = { 运: "运算", 进: "零能爆发", 新: "新数", 权: "权限", 咏: "咏唱", 能: "能量", 找: "找牌", 地: "地面" };
const mageRewardOdds ={ normal: { common: 62, uncommon: 33, rare: 5 }, elite: { common: 35, uncommon: 50, rare: 15 }, shop: { common: 50, uncommon: 38, rare: 12 },
  boss: { common: 0, uncommon: 0, rare: 100 } };

/* 遗物。tune: true 的遗物，说明里 <v> 那个数字的个位可以被玩家替换：
   平时是固化位，要有稀有能力牌“神器调律”才变成游离位；改动只在这场战斗内有效，下一场恢复原数。十位是铭刻位。
   tier：评级 common 普通 / uncommon 罕见 / rare 稀有，决定掉落概率和商店价格（见 mageRelicOdds、mageRelicPrices）。
   pool："start" 开局自带；"common" 精英掉落和商店；"boss" 打倒首领后三选一。
   mark 是没有图时显示的那个字；v 之类的数字在引擎里按 mageRelics[key] 读，改数值只改这里。 */
const mageRelics = {
  pouch: { name: "学徒的符石袋", pool: "start", mark: "袋", v: 1, text: "每场战斗开始时多摸 1 个符石。回合开始时如果你一个符石都没有，创造 1 个随机符石（4~6）。" },

  stone: { name: "贤者之石", pool: "common", tier: "uncommon", mark: "贤", text: "每场战斗开始时，把你最小的符石变成 9。" },
  prism: { name: "复制棱镜", pool: "common", tier: "common", mark: "镜", text: "每场战斗开始时，复制你最大的符石。" },
  quill: { name: "学者的羽毛笔", pool: "common", tier: "rare", mark: "笔", text: "每回合第一次替换不消耗奥能。" },
  seven: { tune: true, name: "幸运七金币", pool: "common", tier: "rare", mark: "七", v: 7, text: "攻击牌的一次伤害个位是 <v> 时，这次伤害翻倍。" },
  // trait：这几件认的是“角色特性”——每个角色各有一个（奥数法师的是进 10），别的角色可以原样共用。都是每回合第一次触发时生效
  rings: { trait: true, tune: true, name: "回响指环", pool: "common", tier: "uncommon", mark: "响", v: 6, text: "每回合第一次触发角色特性（零能者：零能爆发）后，对所有敌人造成 <v> 点伤害。" },
  astrolabe: { trait: true, tune: true, name: "黄铜星盘", pool: "common", tier: "common", mark: "星", v: 8, text: "每回合第一次触发角色特性（零能者：零能爆发）后，获得 <v> 点护盾。" },
  abacus: { tune: true, name: "秘银算盘", pool: "common", tier: "uncommon", mark: "算", v: 3, text: "每打出一张魔力运转，对所有敌人造成 <v> 点伤害。" },
  cup: { tune: true, name: "溢流圣杯", pool: "common", tier: "common", mark: "杯", v: 3, text: "符石溢出时，对随机一名敌人造成“溢出符石 ×<v>”点伤害。" },
  scale: { tune: true, name: "龙鳞", pool: "common", tier: "uncommon", mark: "鳞", v: 5, text: "每回合开始时获得 <v> 点护盾。" },
  thorns: { tune: true, name: "荆棘王冠", pool: "common", tier: "uncommon", mark: "棘", v: 4, text: "敌人每攻击你一次，它受到 <v> 点伤害。" },
  watch: { name: "时光怀表", pool: "common", tier: "common", mark: "表", v: 3, text: "每场战斗的第 1 回合多抽 3 张牌，多 1 点法力。" },
  fang: { tune: true, name: "吸血鬼之牙", pool: "common", tier: "common", mark: "牙", v: 6, text: "每击破一名敌人，回复 <v> 点生命。" },
  belt: { name: "巨人腰带", pool: "common", tier: "common", mark: "腰", v: 8, text: "每场战斗开始时获得 8 点护盾。" },
  forge: { name: "矮人熔炉", pool: "common", tier: "rare", mark: "炉", text: "每场战斗里，你第一次用倍增或激化算出达到 10 的数时，得数不拆开，合成一个两位数的符石（占 2 格，只能换进手牌上的数字）。" },
  phoenix: { name: "凤凰之羽", pool: "common", tier: "rare", mark: "羽", text: "生命耗尽时复活，回复一半生命。整局只有一次。" },

  heart: { name: "奥术之心", pool: "boss", mark: "心", text: "每回合法力 +1。" },
  hourglass: { name: "永恒沙漏", pool: "boss", mark: "沙", text: "奥能上限 +1，每回合多抽 1 张牌。" },
  echo: { off: true, name: "回响水晶", pool: "boss", mark: "响", text: "每回合你打出的第一张攻击牌结算两次。" },
  crown: { trait: true, name: "贤者冠冕", pool: "boss", mark: "冠", text: "每回合第一次触发角色特性（零能者：零能爆发）后，获得 1 点法力并抽 1 张牌。" },
  sword: { name: "屠龙者之剑", pool: "boss", mark: "剑", v: 3, text: "你的攻击牌每次造成伤害时 +3。" },
  well: { name: "无底符石井", pool: "boss", mark: "井", text: "每回合开始时创造 1 个随机符石（1~9）。" }
};
// 遗物的说明文字；value 是这场战斗里被替换之后的数，不给就用原数
const mageRelicText = (key, value) => mageRelics[key].text.replace("<v>", value ?? mageRelics[key].v);
const mageStartRelics = ["pouch"];
// 遗物评级。开局和首领遗物各自成一档，其余分普通 / 罕见 / 稀有。
const mageRelicTierName = { start: "开局", common: "普通", uncommon: "罕见", rare: "稀有", boss: "首领" };
const mageRelicTier = key => mageRelics[key].tier ?? mageRelics[key].pool;
// 精英掉落和商店上架时，各评级被抽中的概率（%）
const mageRelicOdds = { elite: { common: 50, uncommon: 33, rare: 17 }, shop: { common: 45, uncommon: 35, rare: 20 } };
// 商店里遗物的价格（上下浮动 10）
const mageRelicPrices = { common: 28, uncommon: 40, rare: 56 };
// 商店里已经升级的牌加价多少倍；每移除过一张牌，下次移除涨多少
const mageUpMarkup = 1.3;
const mageRemoveStep = 5;
