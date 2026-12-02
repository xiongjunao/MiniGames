"use strict";

const roomKinds = {
  battle: { name: "战斗", icon: "damage" }, elite: { name: "精英", icon: "defeat" },
  event: { name: "事件", icon: "guide" }, shop: { name: "商店", icon: "coin" },
  rest: { name: "休息", icon: "heart" }, cache: { name: "宝箱", icon: "cache" },
  boss: { name: "首领", icon: "crown" }
};

const routeLayout = [
  ["battle", "battle", "battle", "battle", "battle"],
  ["event", "battle", "event", "battle", "shop"],
  ["battle", "event", "shop", "battle", "event"],
  ["rest", "battle", "event", "battle", "rest"],
  ["battle", "event", "battle", "rest", "shop"],
  ["elite", "battle", "rest", "elite", "event"],
  ["event", "shop", "event", "rest", "battle"],
  ["rest", "elite", "event", "battle", "rest"],
  ["cache", "cache", "cache", "cache", "cache"],
  ["event", "battle", "shop", "event", "battle"],
  ["elite", "rest", "event", "elite", "rest"],
  ["shop", "event", "battle", "rest", "battle"],
  ["event", "rest", "elite", "event", "shop"],
  ["elite", "battle", "event", "rest", "battle"],
  ["rest", "rest", "rest", "rest", "rest"],
  ["boss"]
];

const routeBattles = [
  { name: "错位巡逻", enemies: [enemy("纸狼", "melee", 4, [[2,0],[1,0]], [2]),
    enemy("墨点", "ranged", 5, [[3,0],[0,2],[2,0]], [2,1,2])], nodes: [[1,0,"block"],[2,0,"mana"],[4,0,"draw"]] },
  { name: "折角哨站", enemies: [enemy("折角", "ranged", 6, [[4,0],[2,1],[2,0]], [2,2,1]),
    enemy("游标", "melee", 4, [[1,2],[0,1],[0,2]], [2])], nodes: [[1,1,"block"],[3,0,"draw"],[4,0,"mana"]] },
  { name: "双生刻痕", enemies: [enemy("刻痕 α", "ranged", 7, [[3,1],[3,0],[1,0]], [2,0,2]),
    enemy("刻痕 β", "ranged", 6, [[1,3],[0,3],[0,2]], [0,2,2])], nodes: [[1,0,"block"],[2,0,"mana"],[3,0,"draw"]] },
  { name: "折纸硬壳", enemies: [enemy("盾壳龟", "melee", 7, [[3,0],[2,0],[1,0],[1,0]], [0,2],
    { style: "shell", initialBlock: 2, guards: [2,0] }), enemy("折尺蛛", "melee", 5, [[2,2],[0,1],[1,0],[0,2]], [3],
    { style: "spider" })], nodes: [[1,0,"block"],[2,0,"mana"],[3,0,"draw"]] },
  { name: "溅墨练习", enemies: [enemy("蓄墨虫", "ranged", 9, [[4,0],[4,0],[2,1],[2,1]], [0,5], { style: "ink" }),
    enemy("补纸蛾", "ranged", 4, [[0,2],[0,2],[0,1]], [0,1], { style: "moth", guards: [2,0], guardAllies: true })],
    nodes: [[1,0,"block"],[2,0,"draw"],[4,0,"mana"]] }
];
const eliteBattle = { name: "墨线监工", enemies: [enemy("监工", "ranged", 12, [[4,2],[3,0],[2,0]], [3,4,1]),
  enemy("墨卒", "melee", 5, [[2,1],[1,0],[2,0]], [3])], nodes: [[1,0,"block"],[3,0,"draw"]] };
const bossBattle = { name: "折页守门人", enemies: [enemy("折页守门人", "ranged", 18,
  [[4,2],[3,0],[0,2],[2,0]], [3,5,0,4]), enemy("墨钉", "melee", 5, [[2,0],[1,0],[0,1]], [2])],
  nodes: [[1,0,"block"],[3,0,"draw"],[0,2,"block"]] };

const journeyActs = [
  { name: "方格纸边", battle: bossBattle },
  { name: "墨水教室", battle: { name: "双轴抄写员", enemies: [
    enemy("抄写员", "ranged", 26, [[3,2],[0,3],[3,0],[2,-1]], [4,0,6,3]),
    enemy("墨线", "melee", 7, [[2,0],[1,0],[1,1]], [3])], nodes: [[0,3,"block"],[2,0,"draw"],[1,0,"block"]] } },
  { name: "铃响之前", battle: { name: "零点裁定者", enemies: [
    enemy("裁定者", "ranged", 36, [[5,2],[2,0],[0,2],[3,-2]], [4,6,0,7]),
    enemy("裁纸卫兵", "melee", 9, [[0,2],[0,1],[2,0]], [3])], nodes: [[2,0,"block"],[4,2,"draw"],[0,1,"block"]] } }
];

const tutorialRewardPool = [numberCard(1), numberCard(2), numberCard(3), numberCard(4), numberCard(5),
  operatorCard("+"), shieldCard()];
const resourceCards = [resourceCard("mana"), resourceCard("draw")];
const journeyCardPool = [...tutorialRewardPool, operatorCard("-"), operatorCard("*"), operatorCard(";"),
  functionCard("sin"), functionCard("cos"), shieldCard(1), shieldCard(2), ...resourceCards];

const keepsakes = [
  { name: "蓄能晶体", detail: "法力上限 +1。", apply: run => { run.maxMana += 1; } },
  { name: "增容手册", detail: "每回合多摸 1 张牌。", apply: run => { run.drawPerTurn += 1; } },
  { name: "软木护符", detail: "生命上限 +5，并回复 5 点生命。", apply: run => { run.maxHealth += 5; run.heal(5); } },
  { name: "夹页书签", detail: "每场新战斗多摸 2 张起手牌。", apply: run => { run.extraOpeningCards += 2; } },
  { name: "折纸挡板", detail: "每场新战斗获得 4 点护盾。", apply: run => { run.openingBlock += 4; } },
  { name: "铜书扣", detail: "取得时获得 60 枚硬币。", apply: (run, journey) => { journey.gold += 60; } },
  { name: "磨圆的铅笔", detail: "取得时将一张升级过的数字 6 加入牌组。", apply: run => run.addCard({ ...numberCard(6), upgraded: true }) },
  { name: "随身粉笔盒", detail: "每场新战斗额外摸 1 张起手牌。", apply: run => { run.extraOpeningCards += 1; } }
];

const bossKeepsakes = [
  { name: "满格墨瓶", detail: "法力上限 +1。", apply: run => { run.maxMana += 1; } },
  { name: "双页活页夹", detail: "每回合多摸 2 张牌。", apply: run => { run.drawPerTurn += 2; } },
  { name: "厚纸封面", detail: "生命上限 +10，并回复 10 点生命。", apply: run => { run.maxHealth += 10; run.heal(10); } },
  { name: "提前写好的书签", detail: "每场新战斗多摸 3 张起手牌。", apply: run => { run.extraOpeningCards += 3; } },
  { name: "几何圆规", detail: "每场新战斗先获得 9 点护盾。", apply: run => { run.openingBlock += 9; } },
  { name: "讲台抽屉", detail: "取得时获得 100 枚硬币，并将一张数字 6 加入牌组。", apply: (run, journey) => { journey.gold += 100; run.addCard(numberCard(6)); } }
];

const startingGifts = [
  { name: "零花钱", detail: "获得 55 枚硬币。", icon: "coin", apply: (run, journey) => { journey.gold += 55; } },
  { name: "备用手册", detail: "将一张 5 和一张 2 加入牌组。", icon: "pile", apply: run => { run.addCard(numberCard(5)); run.addCard(numberCard(2)); } },
  { name: "口袋糖盒", detail: "生命上限 +6，并回复 6 点生命。", icon: "heart", apply: run => { run.maxHealth += 6; run.heal(6); } }
];

const supplies = [
  { name: "薄荷糖", detail: "回复 6 点生命。", icon: "heart", apply: run => run.heal(6) },
  { name: "备用墨水", detail: "本回合获得 1 点法力。", icon: "mana", apply: run => { run.mana += 1; } },
  { name: "硬纸片", detail: "本回合获得 5 点护盾。", icon: "block", apply: run => { run.block += 5; } }
];

const routeEvents = [
  { name: "桌缝里有枚硬币", detail: "伸手够得到，桌沿也有点硌。", choices: [
    { name: "伸手去够", detail: "失去 4 点生命，获得 35 枚硬币。", available: run => run.health > 4,
      apply: (run, journey) => { run.health -= 4; journey.gold += 35; } },
    { name: "继续走", detail: "离开。", apply: () => {} }
  ] },
  { name: "涂改了一半的算式", detail: "纸边还压着一张数字牌。", choices: [
    { name: "收下数字牌", detail: "把一张 5 加入牌组。", apply: run => run.addCard(numberCard(5)) },
    { name: "换一包糖", detail: "花 15 枚硬币，回复 9 点生命。", available: (run, journey) => journey.gold >= 15,
      apply: (run, journey) => { journey.gold -= 15; run.heal(9); } },
    { name: "继续走", detail: "离开。", apply: () => {} }
  ] },
  { name: "写满字的橡皮", icon: "exhaust", detail: "橡皮上都是名字。它还能擦掉最后一笔。", choices: [
    { name: "擦掉一张牌", detail: "支付 18 硬币，移除一张自己选的牌。", icon: "exhaust",
      available: (run, journey) => journey.gold >= 18 && run.deck.length > 7, acceptsCard: () => true,
      apply: (run, journey, card) => { journey.gold -= 18; run.deck.splice(run.deck.indexOf(card), 1); },
      outcome: card => `你把「${card.label}」从练习册里擦掉了。` },
    { name: "留着它", detail: "回复 4 点生命。", apply: run => run.heal(4) }
  ] },
  { name: "遗落的铅笔盒", detail: "盒子卡在两本练习册之间。", choices: [
    { name: "挪开练习册", detail: "失去 5 点生命，获得一件遗物。", available: (run, journey) => run.health > 5 && keepsakes.some(item => !journey.relics.includes(item)),
      apply: (run, journey) => { run.health -= 5; journey.grantRelic(journey.rollRelic()); } },
    { name: "合上盒盖", detail: "获得 12 枚硬币。", apply: (run, journey) => { journey.gold += 12; } }
  ] },
  { name: "倒着写的答案", icon: "subtract", detail: "后排同学把练习册推过来。纸上每道答案前，都多了一道横线。", choices: [
    { name: "调换一张数字", detail: "把一张自选数字牌变成减号。", icon: "subtract",
      available: run => run.deck.filter(card => card.kind === "number").length > minimumTurnNumbers,
      acceptsCard: card => card.kind === "number",
      apply: (run, journey, card) => { run.deck[run.deck.indexOf(card)] = { ...operatorCard("-"), id: card.id }; },
      outcome: card => `「${card.label}」的位置上只剩一道横线。` },
    { name: "帮他把本子收起来", detail: "获得 18 硬币。", icon: "coin",
      apply: (run, journey) => { journey.gold += 18; },
      outcome: "他把抽屉里的零花钱分给你一点，谢谢你没出声。" }
  ] },
  { name: "借来的草稿本", icon: "pile", detail: "隔壁桌递来一本草稿。夹页里压着两张纸条，只能撕一张下来。", choices: [
    { name: "翻到夹页", detail: "查看两种续航术式。", icon: "guide", nextPage: 1 },
    { name: "合上还给他", detail: "回复 5 点生命。", icon: "heart", apply: run => run.heal(5),
      outcome: "他接过本子，顺手递给你一块夹心饼干。" }
  ], pages: [{
    detail: "左边画着一瓶倒扣的墨水，右边画着一叠飘起来的纸。",
    choices: [
      { name: "撕下墨水那页", detail: "支付 16 硬币，获得一张回能点。", icon: "mana",
        available: (run, journey) => journey.gold >= 16,
        apply: (run, journey) => { journey.gold -= 16; run.addCard(resourceCard("mana")); },
        outcome: "墨水画滴下了一点墨。你赶紧把这一页收进牌组。" },
      { name: "撕下飞纸那页", detail: "支付 16 硬币，获得一张摸牌点。", icon: "draw",
        available: (run, journey) => journey.gold >= 16,
        apply: (run, journey) => { journey.gold -= 16; run.addCard(resourceCard("draw")); },
        outcome: "纸页刚撕下来，练习册就自己翻过了两页。" },
      { name: "把本子还回去", detail: "继续远征。", apply: () => {} }
    ]
  }] },
  { name: "窗边的圆规", icon: "range", detail: "窗台上有把没收好的圆规。针尖一碰纸，圆心就迸出一星墨点。", choices: [
    { name: "描一圈", detail: "失去 6 点生命，获得一张爆裂点。", icon: "damage", available: run => run.health > 6,
      apply: run => { run.health -= 6; run.addCard(burstCard()); },
      outcome: "圆规扎了手。你吹干纸上的墨，把那个圆收了起来。" },
    { name: "用硬纸包住针尖", detail: "获得一份硬纸片。", icon: "block", available: (run, journey) => journey.supplies.length < 3,
      apply: (run, journey) => { journey.supplies.push(supplies.find(item => item.name === "硬纸片")); },
      outcome: "圆规合拢了。你把没用完的硬纸片塞进口袋。" },
    { name: "让它留在窗台", detail: "继续远征。", apply: () => {} }
  ] },
  { name: "黑板还没擦", icon: "spell", detail: "值日生把抹布塞给你。黑板上只剩一道题，答对了，旁边的乘号就归你。", formula: "1 + 2 × 4", choices: [
    { name: "9", detail: "先算乘法。", icon: "guide", apply: run => run.addCard(operatorCard("*")),
      outcome: "先算 2 × 4，再加 1。值日生把黑板上的乘号抄给你。" },
    { name: "12", detail: "从左到右算。", icon: "guide", apply: () => {},
      outcome: "值日生圈出了 2 × 4。乘法先算，所以答案是 9。" },
    { name: "把抹布还给他", detail: "继续远征。", apply: () => {} }
  ] },
  { name: "多印的一张卷子", icon: "draw", detail: "印歪了的卷子被放在讲台边上。一摸上去，你手里的牌在纸上现出一层浅印。", minAct: 1, choices: [
    { name: "印一张牌", detail: "支付 30 硬币，将一张自己选的牌复制进牌组。", icon: "pile",
      available: (run, journey) => journey.gold >= 30 && run.deck.length > 0, acceptsCard: () => true,
      apply: (run, journey, card) => { journey.gold -= 30; run.addCard(card); },
      outcome: card => `一张新的「${card.label}」从卷子背面剥了下来。` },
    { name: "拿空白背面当草稿", detail: "获得一份备用墨水。", icon: "mana",
      available: (run, journey) => journey.supplies.length < 3,
      apply: (run, journey) => { journey.supplies.push(supplies.find(item => item.name === "备用墨水")); },
      outcome: "你抽走卷子，顺手接住了压在上面的墨水瓶。" },
    { name: "绕开讲台", detail: "继续远征。", apply: () => {} }
  ] }
];

class Journey {
  constructor(run) {
    this.run = run;
    this.gold = 50;
    this.act = 0;
    this.removalPrice = 42;
    this.stage = "battle";
    this.relics = [];
    this.supplies = [];
    this.seenEvents = [];
    this.makeMap();
  }

  makeMap() {
    this.room = null;
    this.visited = [];
    this.fights = 0;
    this.rows = routeLayout.map((kinds, floor) => shuffle([...kinds], this.run.random).map((kind, lane) => ({
      id: `${floor}-${lane}`, floor, lane, kind, offset: kinds.length === 1 ? 0 : (this.run.random() - .5) * 6,
      side: Math.floor(this.run.random() * 2) ? 1 : -1
    })));
  }

  connects(from, to) {
    if (to.floor !== from.floor + 1) return false;
    const side = from.lane === 0 ? 1 : from.lane === this.rows[from.floor].length - 1 ? -1 : from.side;
    return to.kind === "boss" || to.lane === from.lane || to.lane === from.lane + side;
  }

  canVisit(node) {
    return this.stage === "map" && Boolean(this.rows[node.floor]?.includes(node)) &&
      (this.room ? this.connects(this.room, node) : node.floor === 0);
  }

  randomItem(items) { return items[Math.floor(this.run.random() * items.length)]; }

  rollCards(count, pool = journeyCardPool) { return shuffle([...pool], this.run.random).slice(0, count); }

  rollRelic() { return this.randomItem(keepsakes.filter(item => !this.relics.includes(item))); }

  grantRelic(item) {
    if (!item || this.relics.includes(item)) return;
    this.relics.push(item);
    item.apply(this.run, this);
  }

  enter(node) {
    if (!this.canVisit(node)) return false;
    this.room = node;
    this.visited.push(node);
    this.stage = node.kind;
    if (["battle", "elite", "boss"].includes(node.kind)) {
      const boss = node.kind === "boss";
      const original = boss ? journeyActs[this.act].battle : node.kind === "elite" ? eliteBattle : routeBattles[(this.fights + node.lane) % routeBattles.length];
      const battle = boss || !this.act ? original : { ...original, enemies: original.enemies.map(foe => ({
        ...foe, hp: foe.hp + this.act * 2, attacks: foe.attacks.map(amount => amount ? amount + this.act : 0)
      })) };
      this.fights += 1;
      this.run.load(boss ? 2 : 1, battle, boss && this.act === journeyActs.length - 1);
      this.stage = "battle";
    } else if (node.kind === "shop") {
      this.stock = this.rollCards(4).map(card => ({ card, price: 34 + 8 * card.cost }));
      this.shopSupply = this.randomItem(supplies);
      this.shopRelic = this.rollRelic();
      this.removed = false;
    } else if (node.kind === "event") {
      const pool = routeEvents.filter(event => (event.minAct ?? 0) <= this.act);
      const unseen = pool.filter(event => !this.seenEvents.includes(event.name));
      this.event = this.randomItem(unseen.length ? unseen : pool);
      this.seenEvents.push(this.event.name);
      this.eventPage = 0;
      this.eventResult = null;
    } else if (node.kind === "cache") {
      this.cache = this.rollRelic();
    }
    return true;
  }

  eventScene() {
    return this.eventPage ? this.event.pages[this.eventPage - 1] : this.event;
  }

  eventChoices() {
    return this.stage === "event" && !this.eventResult ? this.eventScene().choices : [];
  }

  canChooseEvent(choice) {
    return this.eventChoices().includes(choice) && (!choice.available || choice.available(this.run, this)) &&
      (!choice.acceptsCard || this.run.deck.some(choice.acceptsCard));
  }

  chooseEvent(choice, card) {
    if (!this.canChooseEvent(choice)) return false;
    if (choice.acceptsCard && (!this.run.deck.includes(card) || !choice.acceptsCard(card))) return false;
    if (choice.nextPage) this.eventPage = choice.nextPage;
    else {
      choice.apply(this.run, this, card);
      this.eventResult = typeof choice.outcome === "function" ? choice.outcome(card) : choice.outcome ?? choice.detail;
    }
    return true;
  }

  prepareReward() {
    if (this.stage !== "battle" || this.run.phase !== "reward") return;
    const tutorial = !this.room;
    const elite = this.room?.kind === "elite";
    const boss = this.room?.kind === "boss";
    if (tutorial) this.run.heal(4);
    const rewardPool = boss ? [numberCard(6), numberCard(7), shieldCard(2), functionCard("sin"), functionCard("cos")] :
      tutorial ? tutorialRewardPool : journeyCardPool;
    const firstBattle = !tutorial && this.act === 0 && this.fights === 1;
    const cards = firstBattle ? [...this.rollCards(1, resourceCards), ...this.rollCards(2, tutorialRewardPool)] :
      this.rollCards(3, rewardPool);
    this.reward = { gold: boss ? 80 : elite ? 48 : 26,
      cards, relic: elite ? this.rollRelic() : null,
      supply: tutorial || this.run.random() < .35 ? this.randomItem(supplies) : null };
    this.stage = tutorial ? "starter-deck" : "reward";
  }

  acceptStarterDeck() {
    if (this.stage !== "starter-deck") return false;
    this.stage = "reward";
    return true;
  }

  claimGold() {
    if (this.stage !== "reward" || !this.reward.gold) return false;
    this.gold += this.reward.gold;
    this.reward.gold = 0;
    return true;
  }

  claimRelic() {
    if (this.stage !== "reward" || !this.reward.relic) return false;
    this.grantRelic(this.reward.relic);
    this.reward.relic = null;
    return true;
  }

  finishReward() {
    if (this.stage !== "reward") return;
    const kind = this.room?.kind;
    this.reward = null;
    if (!kind) this.stage = "gift";
    else if (kind === "boss") {
      this.stage = "boss-reward";
      this.bossChoices = shuffle(bossKeepsakes.filter(item => !this.relics.includes(item)), this.run.random).slice(0, 3);
    } else this.leave();
  }

  chooseGift(gift) {
    if (this.stage !== "gift" || !startingGifts.includes(gift)) return false;
    gift.apply(this.run, this);
    this.leave();
    return true;
  }

  nextAct(relic) {
    if (this.stage !== "boss-reward" || (relic && !this.bossChoices.includes(relic))) return false;
    this.grantRelic(relic);
    this.bossChoices = [];
    this.run.heal(Math.ceil((this.run.maxHealth - this.run.health) * .75));
    this.act += 1;
    this.makeMap();
    this.leave();
    return true;
  }

  claimCard(card) {
    if (this.stage !== "reward" || !this.reward.cards.includes(card)) return false;
    this.run.addCard(card);
    this.reward.cards = [];
    return true;
  }

  claimSupply() {
    if (this.stage !== "reward" || !this.reward.supply || this.supplies.length >= 3) return false;
    this.supplies.push(this.reward.supply);
    this.reward.supply = null;
    return true;
  }

  useSupply(index) {
    const supply = this.supplies[index];
    if (this.run.phase !== "battle" || !supply) return false;
    supply.apply(this.run);
    this.supplies.splice(index, 1);
    return true;
  }

  buy(index) {
    const item = this.stock?.[index];
    if (this.stage !== "shop" || !item || item.sold || this.gold < item.price) return false;
    this.gold -= item.price;
    this.run.addCard(item.card);
    item.sold = true;
    return true;
  }

  buySupply() {
    if (this.stage !== "shop" || !this.shopSupply || this.gold < 24 || this.supplies.length >= 3) return false;
    this.gold -= 24;
    this.supplies.push(this.shopSupply);
    this.shopSupply = null;
    return true;
  }

  buyRelic() {
    if (this.stage !== "shop" || !this.shopRelic || this.gold < 105) return false;
    this.gold -= 105;
    this.grantRelic(this.shopRelic);
    this.shopRelic = null;
    return true;
  }

  removeCard(card) {
    if (this.stage !== "shop" || this.removed || this.gold < this.removalPrice || !this.run.deck.includes(card) || this.run.deck.length <= 7) return false;
    this.run.deck = this.run.deck.filter(entry => entry !== card);
    this.gold -= this.removalPrice;
    this.removalPrice += 12;
    this.removed = true;
    return true;
  }

  upgrade(card) {
    if (this.stage !== "rest" || card.kind !== "number" || card.upgraded || !this.run.deck.includes(card)) return false;
    Object.assign(card, numberCard(card.value + 1), { upgraded: true });
    this.leave();
    return true;
  }

  leave() {
    this.stage = "map";
    this.run.phase = "map";
  }
}
