"use strict";
/* 奥数法师 · 界面。规则全在 mage-combat.js，这里只负责画和点。 */

const mageUI = Object.fromEntries([...document.querySelectorAll("[id^='mage-']")].map(element => [element.id.slice(5), element]));
const mageSaveKey = "coordinate-mage-v1";
const magePhonePortrait = matchMedia("(orientation: portrait) and (max-width: 700px) and (pointer: coarse)");
const mageIcon = name => '<canvas class="icon" data-icon="' + name + '" aria-hidden="true"></canvas>';
// ops：魔力运转拿来算的数 / 魔力灌注对调的数，按点的先后（[{ tok: id } | { ref }]）；give：得数选哪种摆法（null = 引擎的默认）；lock：解除束缚选的数
const mageBlankSel = () => ({ card: null, tok: [], ops: [], foe: null, pick: null, tiles: [], num: null, token: null, tile: null, ref: null, give: null, stat: null, conv: null, pile: null, lock: null });
const mageKeywords = {
  新数: "这张牌在手里时，这回合只要它被改过（任意一位数字换成了别的值，不管用什么办法），就触发。同一张牌每回合触发一次，触发后牌的边框会亮起来。",
  两位数: "两位数的符石占 2 格符石栏。它只能换进手牌上的数字（占两位，那个数多出一位，一个数最多三位），或者被“用掉符石”的牌整个用掉；不能再参加魔力运转，也换不到敌人身上。",
  零能爆发: "法术造出新的 0 符石，或让可编辑数字的个位新出现 0 时，可以触发。锁着的数、直接用符石替换、复制已有的 0 都不算。每次爆发积攒 1 层零能，每层可通过零能涌动分出 +10。",
  解锁: "让一个固化位（实线）变成游离位（虚线），可以拿符石去换。先解锁个位；个位已经是游离的，或者再解锁一次，就轮到更高的一位。铭刻位解不开。",
  消耗: "打出后本场战斗移除。",
  固有: "战斗开始时一定在手里。",
  保留: "回合结束时不会被弃掉。",
  放回原位: "魔力运转可以拿符石算，也可以拿任意能编辑的（虚线）数字算。得数放回参加运算的位置：能编辑的数字每个拿一位（两个都是数字、得数只有一位时补一个 0），多出来的变成符石；拿去算的符石用掉了。谁放哪，打出时你来选。"
};
const mageStatNames ={ hp: "生命", gold: "金币", max: "生命上限" };
const mageBurnText = "燃烧：回合开始时受到这么多伤害（无视护盾），然后减半。";
let mageGame;
let mageSel = mageBlankSel();
let mageNotice = "";
let mageDialogActions = [];
let mageDrag = null;
let mageSuppressClick = false;
let mageCodexUp = false;
let mageNum2 = new Set();
let mageAnimating = false;
let mageSoundStatus;
const mageSpeaker = [[3,9],[7,9],[12,5],[12,19],[7,15],[3,15],[3,9]];
sketchIcons.audio = [mageSpeaker, [[15,9],[17,12],[15,15]], [[17,5],[20,8],[21,12],[20,16],[17,19]]];
sketchIcons["audio-muted"] = [mageSpeaker, [[15,9],[21,15]], [[21,9],[15,15]]];
// 这回合还有没用过的钥匙符石（决定固化位画不画成能点的）
let mageKeyLive = false;
// 正在给哪一次附魔挑符石：{ kind: "shop", index } / { kind: "gift" } / { kind: "event" }
let magePendingCharm = null;

function mageButton(label, action, extra = "", classes = "quiet") {
  return '<button type="button" class="' + classes + '" data-action="' + action + '" ' + extra + ">" + label + "</button>";
}

// 新开一局用哪套符石规则：上次选的记在浏览器里；没选过就用 mage-data.js 里的默认值
const mageFlowKey = "coordinate-mage-flow";
function mageFlowPref() {
  try { const saved = localStorage.getItem(mageFlowKey); if (saved != null) return saved === "1"; } catch {}
  return mageFlow;
}
const mageFlowText = "符石流转（试验规则）：每回合开始时，上回合没用完的符石放掉，从符石袋重新摸 " + mageFlowDraw + " 个。符石袋是 1~9 各一颗，摸空了就全部洗回去。";
function mageLoad() {
  try {
    const restored = MageRun.restore(JSON.parse(localStorage.getItem(mageSaveKey)));
    if (restored) { mageGame = restored; return false; }
  } catch {}
  mageFlow = mageFlowPref();
  mageGame = new MageRun();
  return true;
}
function mageSave() {
  try { localStorage.setItem(mageSaveKey, JSON.stringify(mageGame.save())); } catch {}
}

// ── 数字 ──
function mageNumHtml(num, opts = {}) {
  const digits = num.d.map((digit, index) => {
    const ink = opts.ink ? opts.ink(index) : num.k[index];
    const changed = opts.base && (opts.base.d.length !== num.d.length || opts.base.d[index] !== digit);
    const attrs = 'data-ink="' + ink + '"' + (changed ? " data-changed" : "");
    // 手里有还没用过的钥匙符石时，手牌和敌人意图上的固化位也能点
    const ref = opts.refAt ? opts.refAt(index) : null;
    if (ref && (ink === "f" || (ink === "s" && mageKeyLive && /^[ca]:/.test(ref)))) {
      return '<button type="button" class="mage-digit" data-action="digit" data-ref="' + ref + '" data-value="' + digit + '" ' + attrs + ">" + digit + "</button>";
    }
    return '<span class="mage-digit" ' + attrs + ">" + digit + "</span>";
  }).join("");
  const pickable = opts.num2 && mageNum2.has(opts.num2);
  return '<span class="mage-num"' + (num.d.length > 3 ? " data-long" : "") + (pickable ? ' data-action="num2" data-num="' + opts.num2 + '"' + (mageSel.num === opts.num2 ? " data-num-picked" : "") : "") + ">" + digits + "</span>";
}

// ── 牌面 ──
// versus：拿来对比的另一个版本（升级前后）。和它不一样的句子会标出来
function mageCardFace(card, mode = "show", extra = "", note = "", versus = null) {
  const run = mageGame;
  const live = mode === "hand";
  // gain：魔刃淬炼这局攒下的伤害，牌组里的牌也显示出来
  const full = card.n ? card : run.resetCard({ id: -1, key: card.key, up: card.up, perm: card.gain ?? 0 });
  const def = mageDef(full);
  let source = def.text, costChanged = false;
  if (versus) {
    const other = run.resetCard({ id: -1, key: versus.key, up: versus.up, perm: 0 });
    const otherDef = mageDef(other);
    const split = text => text.match(/[^，。；：]+[，。；：]*/g) ?? [];
    const plain = (d, c) => clause => clause.replace(/<(\w+)>/g, (_, key) => d.p[key])
      .replace(/\{(\w+)\}/g, (_, field) => c.n[field].d.join("") + c.n[field].k.join(""));
    const seen = new Set(split(otherDef.text).map(plain(otherDef, other)));
    source = split(def.text).map(clause => seen.has(plain(def, full)(clause)) ? clause : "\u0001" + clause + "\u0002").join("");
    costChanged = !def.costTens && !def.unplayable && full.n.cost.d.join("") + full.n.cost.k.join("") !== other.n.cost.d.join("") + other.n.cost.k.join("");
  }
  const base = live ? run.resetCard({ id: -1, key: full.key, up: full.up, perm: full.perm ?? 0 }) : null;
  const number = field => mageNumHtml(full.n[field], live ? {
    ink: index => run.cardInk(full, field, index), base: base.n[field],
    refAt: index => "c:" + full.id + ":" + field + ":" + index, num2: "c:" + full.id + ":" + field
  } : {});
  let cost;
  if (def.costTens) {
    const digits = full.n[def.costTens].d;
    cost = '<span class="mage-digit" data-ink="c">' + (digits.length > 1 ? digits[digits.length - 2] : 0) + "</span><small>十位</small>";
  } else if (def.unplayable) {
    cost = '<span class="mage-digit" data-ink="c" title="不能打出">✕</span>';
  } else if (def.costAll) {
    cost = '<span class="mage-digit" data-ink="c" title="花光所有法力，至少要有 1 点">X</span>';
  } else {
    cost = number("cost");
    if (live && run.costOf(full) !== mageVal(full.n.cost)) cost += "<small>→" + run.costOf(full) + "</small>";
  }
  const text = source
    .replace(/<(\w+)>/g, (_, key) => def.p[key])
    // 牌面文字里写死的虚线数字（十全术式的 [1][0]）
    .replace(/\[(\d)\]/g, '<span class="mage-digit" data-ink="f">$1</span>')
    .replace(/\*([^*]+)\*/g, (_, word) => '<b class="mage-kw" title="' + (mageKeywords[word] ?? "") + '">' + word + "</b>")
    // 进 10 加成单独写在数字后面（+20），和能换的基础数字分开
    .replace(/\{(\w+)\}/g, (_, field) => number(field) + (live && full.boost?.[field] ? '<b class="mage-boost" title="零能涌动加成，只管这一回合">+' + full.boost[field] + "</b>" : ""))
    .replace(/\u0001/g, '<mark class="mage-diff">').replace(/\u0002/g, "</mark>");
  const art = mageCardArtHtml(full.key, def);
  const badges = [];
  if (live) {
    if (full.mult > 1) badges.push("次数 ×" + full.mult);
    if (full.twice) badges.push("结算 " + (1 + full.twice) + " 次");
    if (full.all) badges.push("改为全体");
    if (full.loose) badges.push("已溶解");
    // 会触发特殊效果的牌：触发了没有、现在算几次，直接写在牌上
    if (def.fresh) badges.push(full.freshRound === run.round ? "新数已触发" + (full.freshCount > 1 ? "（本场第 " + full.freshCount + " 次）" : "") : "新数：还没触发");
    if (full.key === "embers") badges.push("当前打 " + (1 + (run.turn.zeros ?? 0)) + " 次");
    if (full.perm) badges.push("永久 +" + full.perm);
    if (full.held) badges.push("保留");
    if (full.plus) badges.push("多打 " + full.plus + " 次");
    if (full.lockAll) badges.push("数字锁定");
    if (full.cut) badges.push("费用 −" + full.cut);
    if (def.type === "attack" && run.turn.doubleNext) badges.push("这张结算两次");
    // v0.33：看“这回合进过 10 没有”的牌、整十律攒着的翻倍、聚焦选中的牌、只管这一回合的改数，都写在牌上
    if (["surgehit", "loopward", "eureka"].includes(full.key)) badges.push(run.turn.zeros ? "零能爆发：生效" : "本回合未爆发");
    if (full.key === "analyze") badges.push(run.turn.zeros ? "零能爆发：解锁两位" : "本回合未爆发");
    if (def.type === "attack" && run.tenReady) badges.push("整十律：伤害 ×2");
    if (run.turn.aim?.id === full.id) badges.push("聚焦：加成" + (run.turn.aim.all ? "全部" : "一半") + "给它");
    if (full.temp) badges.push("改的数只管这回合");
    if (full.key === "reckon" || full.key === "bastion") badges.push("累计零能 " + (run.carry ?? 0) + (full.key === "bastion" ? " → 护盾 " + Math.floor((run.carry ?? 0) / 2) : ""));
    if (full.key === "manaburn") badges.push("现在打 " + run.mana + " 次");
    if (full.boost) badges.push("零能加成：" + Object.entries(full.boost).map(([field, value]) => mageFields[field] + " +" + value).join("，"));
    if (run.turn.rebound && (def.type === "attack" || def.type === "skill") && full.key !== "overture" && !def.exhaust) badges.push("序章：打出后回手");
    if (run.powers.cascade && run.turn.plays === 2 && (def.type === "attack" || def.type === "skill")) badges.push("第三张：两次");
  }
  const rarity = '<span class="line-card-target mage-card-rarity" data-rarity="' + def.rarity + '">' + mageRarityName[def.rarity] + "</span>";
  const type = '<span class="mage-card-type"' + (def.neutral ? ' title="中立牌"' : "") + ">" + mageTypeName[def.type] + "</span>";
  const face = '<canvas class="line-card-paper" data-paper-seed="' + full.key + '" aria-hidden="true"></canvas>' +
    '<span class="card-cost"' + (costChanged ? " data-changed" : "") + ">" + cost + "</span>" + rarity +
    (live ? mageButton(art, "card", 'data-id="' + full.id + '" aria-label="' + def.name + '"', "line-art-button") : art) +
    // 魔力运转的牌名分两行：上面小字“魔力运转”，下面大字是它自己的名字，不然一行放不下
    '<strong class="line-card-name">' + (def.type === "glyph" && def.name.includes("：")
      ? '<span class="mage-card-family">' + def.name.split("：")[0] + "</span>" + def.name.split("：")[1] : def.name) + (full.up ? "<sup>+</sup>" : "") + '</strong><span class="line-card-effect">' + text + "</span>" +
    (badges.length ? '<span class="mage-badges">' + badges.map(item => "<span>" + item + "</span>").join("") + "</span>" : "") +
    (note ? "<small>" + note + "</small>" : "") + type;
  const classes = "line-card mage-card";
  const category = 'data-card-type="' + def.type + '"';
  if (live) {
    return '<div class="' + classes + '" ' + category + ' data-hand-card="' + full.id + '"' + (mageSel.card === full.id ? " data-selected-card" : "") +
      (mageSel.pick === full.id ? " data-picked" : "") + (run.canPlay(full) ? "" : " data-unplayable") +
      // 特殊效果已经触发（新数）或者吃到了进 10 加成：边框换个样子
      ((def.fresh && full.freshRound === run.round) || (["surgehit", "loopward", "eureka", "analyze"].includes(full.key) && run.turn.zeros) ? " data-fired" : "") + (full.boost ? " data-boosted" : "") + ">" + face + "</div>";
  }
  if (mode === "show") return '<div class="' + classes + '" ' + category + ">" + face + "</div>";
  return mageButton(face, mode, category + " " + extra + ' aria-label="' + def.name + '"', classes);
}

// 敌人的画像（和九格原型同一套画法）
function mageDrawFoe(canvas, pose) {
  const skin = canvas.dataset.foeArt;
  const { wind = 0, reach = 0 } = pose ?? {};
  const ctx = canvas.getContext("2d");
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 100, 78);
  const outline = skin === "boss" ? "#624655" : skin === "ink" ? "#635371" : "#89574e";
  const fill = skin === "boss" ? "#cdb8c0" : skin === "ink" ? "#d7c9dc" : "#e5c8aa";
  const shape = (points, color, width = 1.8) => {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    sketchStroke(ctx, [...points, points[0]], outline, width);
  };
  ctx.beginPath();
  ctx.ellipse(50, 70, 33, 5, -.05, 0, Math.PI * 2);
  ctx.fillStyle = "#79534229";
  ctx.save();
  if (pose?.kind === "defeat") ctx.globalAlpha = 1 - pose.progress;
  ctx.fill();
  ctx.restore();
  if (mageEnemyArt(ctx, canvas.dataset.foeName, pose)) return;
  ctx.save();
  const stretch = skin === "ink" ? .12 * reach : .045 * reach;
  const press = skin === "shell" ? .065 * wind + .12 * reach : .08 * wind;
  ctx.translate(50, 66);
  ctx.transform(1 + stretch, 0, reach * .08, 1 - press, 0, skin === "boss" ? -reach * 9 : 0);
  ctx.translate(-50, -66);
  if (skin === "bird") {
    shape([[17,52],[24,35],[45,27],[50,14],[61,21],[73,22],[82,33],[94,34],[79,44],[71,55],[53,60],[33,64]], fill);
    shape([[24,39],[9+wind*8,31-wind*21+reach*12],[19,54-wind*15+reach*8],[37,50],[49,36]], "#f2ddbb");
    sketchStroke(ctx, [[49,58],[43,67],[33,68]], outline);
    sketchStroke(ctx, [[61,57],[62,65],[71,66]], outline);
    sketchStroke(ctx, [[69,31],[72,32]], outline, 3);
  } else if (skin === "shell") {
    shape([[19,57],[22,34],[33,18],[60,14],[76,27],[80,45],[89,50],[88,62],[76,65],[26,65]], fill);
    shape([[25,55],[27,35],[39,23],[56,21],[69,32],[69,49],[55,60],[38,59]], "#f4deb9");
    sketchStroke(ctx, [[30,38],[43,42],[43,25],[43,42],[61,37]], outline);
    sketchStroke(ctx, [[43,43],[36,55],[43,43],[53,55]], outline);
    sketchStroke(ctx, [[78,53],[81,53]], outline, 3);
  } else if (skin === "boss") {
    shape([[12,66],[20,37],[25,22],[39,18],[46,9],[60,11],[74,24],[84,45],[90,64],[70,68],[53,57],[34,66]], fill, 2.4);
    shape([[34,30],[48,20],[65,22],[73,35],[65,45],[43,47],[33,41]], "#f4dcbd", 2);
    sketchStroke(ctx, [[44,33],[48,36],[51,33],[56,34],[59,36],[63,32]], outline, 2.2);
    sketchStroke(ctx, [[26,47],[29,59],[48,59]], outline, 1.5);
    paintSketchIcon(ctx, "segment", 80-reach*7, 46-wind*19+reach*7, 35, outline, -.32-wind*.8+reach*.75);
  } else {
    shape([[19,62],[23,43],[35,35],[38,25],[57,10],[70,24],[75,45],[85,62],[70,58],[57,67],[46,61],[30,67]], fill);
    shape([[36,43],[47,26],[59,21],[68,35],[66,48],[49,53]], "#f5dfc6");
    sketchStroke(ctx, [[47,37],[49,39],[51,36]], outline, 2.4);
    sketchStroke(ctx, [[57,36],[59,39],[62,36]], outline, 2.4);
    if (reach > .12) shape([[35,41],[21,43],[8,46-reach*12],[5,50-reach*12],[22,52],[38,49]], "#ae91bd");
    paintSketchIcon(ctx, "spell", 22-reach*8, 28-wind*13+reach*8, 26, outline, -.25+reach*.45);
  }
  ctx.restore();
}

function mageChip(text, title, tone = "") {
  return '<span class="mage-chip"' + (tone ? ' data-tone="' + tone + '"' : "") + ' title="' + title + '">' + text + "</span>";
}

function mageFoeHtml(foe, change, picking) {
  const run = mageGame;
  const act = run.act(foe);
  const numOpts = { ink: index => run.intentInk(foe, index), refAt: index => "a:" + foe.id + ":" + index, num2: "a:" + foe.id };
  if (foe.num) {
    const base = mageNum(act.a ?? act.g ?? act.grow ?? act.curse, "foe");
    if (act.a && foe.bonus) mageSetVal(base, mageVal(base) + foe.bonus, "s");
    numOpts.base = base;
  }
  let intent, tip;
  if (act.a) { intent = mageIcon("damage") + mageNumHtml(foe.num, numOpts) + (act.x ? "×" + act.x : ""); tip = "这回合攻击你"; }
  else if (act.stomp !== undefined) {
    intent = mageIcon("damage") + '<span class="mage-digit" data-ink="c">' + (run.tiles[foe.pos] + act.stomp + foe.bonus) + "</span>";
    tip = "践踏：脚下数字 " + run.tiles[foe.pos] + " + " + (act.stomp + foe.bonus);
  } else if (act.g) { intent = mageIcon("block") + mageNumHtml(foe.num, numOpts); tip = "这回合给自己护盾"; }
  else if (act.seal) { intent = "沉默"; tip = "你下回合的奥能 −" + act.seal; }
  else if (act.grow) { intent = "强化 +" + mageNumHtml(foe.num, numOpts); tip = "这回合不攻击，攻击永久增加这个数"; }
  else if (act.curse) {
    intent = "下咒 " + mageNumHtml(foe.num, numOpts) + " 张";
    tip = "这回合不攻击，把这么多张“" + mageCards[act.card].name + "”洗进你的抽牌堆（" + mageCards[act.card].text.replace(/\{curse\}/g, (mageCards[act.card].n?.curse ?? "").replace(/[\[\]]/g, "")).replace(/<(\w+)>/g, (_, name) => mageCards[act.card].p[name]) +
      "）。只在这场战斗里有效。" + mageTraitText.hex;
  }
  else if (act.rob) {
    const top = run.tokens.reduce((best, token) => Math.max(best, token.v), -1);
    intent = "掠夺" + (top >= 0 ? ' <span class="mage-digit" data-ink="c">' + top + "</span>" : "");    tip = mageTraitText.rob;
  }
  else { intent = act.wait ?? "待机"; tip = "这回合不行动"; }
  // 近战还没走到面前：这回合的攻击打不到你
  const melee = run.spec(foe).melee, gap = run.gap(foe);
  const far = gap > 0 && Boolean(act.a || act.stomp !== undefined);
  if (far) { intent += '<small class="mage-far-note">够不着</small>'; tip = "近战：还差 " + gap + " 格才够得着你，这回合打不到你"; }
  const stunned = run.stunned(foe);
  const chips = [];
  if (melee) {
    const reach = mageMeleeReach(run.spec(foe));
    chips.push(mageChip("近战" + (reach > 1 ? " · 手长 " + reach + " 格" : "") + (gap ? " · 还差 " + gap + " 格" : " · 够得着"),
      mageTraitText.melee.replace("<speed>", mageMeleeSpeed(run.spec(foe))).replace("<reach>", reach), gap ? "good" : "bad"));
  }
  const traitNum = name => mageNumHtml({ d: [foe.tr[name].v], k: [foe.tr[name].k] }, { refAt: () => "t:" + foe.id + ":" + name });
  if (foe.tr.shell) chips.push(mageChip("石肤 " + traitNum("shell"), mageTraitText.shell, "bad"));
  if (foe.tr.grow) chips.push(mageChip("狂暴 +" + traitNum("grow"), mageTraitText.grow, "bad"));
  if (foe.tr.count) chips.push(mageChip("审判 " + traitNum("count") + " → " + foe.tr.doom, mageTraitText.count, "bad"));
  if (foe.tr.parity) chips.push(mageChip("偶数结界", mageTraitText.parity, "bad"));
  if (foe.tr.tilt != null) chips.push(mageChip("失衡 " + foe.tr.tilt + (stunned ? " · 这回合不动" : ""), mageTraitText.tilt.replace("<v>", foe.tr.tilt), "good"));
  if (foe.tr.undying) chips.push(mageChip("不死", mageTraitText.undying, "bad"));
  if (foe.tr.link) chips.push(mageChip("传导", mageTraitText.link, "bad"));
  if (act.stomp !== undefined) chips.push(mageChip("践踏", mageTraitText.stomp, "good"));
  if (act.rob && run.tokens.length) chips.push(mageChip("得手后攻击 +" + mageRobGain(Math.max(0, ...run.tokens.filter(token => token.e !== "anchor").map(token => token.v))), mageTraitText.rob, "bad"));
  if (foe.tr.thorn) chips.push(mageChip("荆棘 " + traitNum("thorn"), mageTraitText.thorn, "bad"));
  if (foe.tr.regen) chips.push(mageChip("再生 +" + traitNum("regen"), mageTraitText.regen, "bad"));
  if (foe.tr.weak) chips.push(mageChip("破绽 " + traitNum("weak"), mageTraitText.weak, "good"));
  if (foe.tr.enrage) chips.push(mageChip("触怒 +" + foe.tr.enrage, mageTraitText.enrage, "bad"));
  if (foe.tr.rebirth) chips.push(mageChip("重生 " + foe.tr.rebirth, mageTraitText.rebirth, "bad"));
  if (foe.tr.reborn) chips.push(mageChip("已重生", mageTraitText.reborn, "good"));
  if (foe.scar) chips.push(mageChip("腐蚀 " + mageNumHtml({ d: [foe.scar], k: ["s"] }, { refAt: () => "s:" + foe.id }), "腐蚀：它每次受到攻击牌的伤害时多受这么多。你的回合结束时减半。", "good"));
  if (foe.burn > 0) chips.push(mageChip("燃烧 " + foe.burn, mageBurnText, "good"));
  if (foe.bonus) chips.push(mageChip("攻击 +" + foe.bonus, "它的攻击已经永久增加了这么多。", "bad"));
  const hpText = String(foe.hp);
  const hp = mageNumHtml({ d: hpText.split("").map(Number), k: hpText.split("").map((_, index) => run.hpInk(foe, hpText.length - 1 - index)) },
    { refAt: index => "h:" + foe.id + ":" + (hpText.length - 1 - index) });
  // 从上到下：名字、意图和生命（宽度够就并排）、特性、画像
  return '<span class="line-enemy-name">' + foe.name + '</span><span class="mage-plate">' +
    '<span class="mage-intent" title="' + tip + (stunned ? "（失衡：生命个位不大于 " + foe.tr.tilt + "，它这回合不行动）" : "") + '"' + (stunned ? " data-stunned" : "") + (far ? " data-far" : "") + ">" + intent + "</span>" +
    '<span class="line-enemy-hp">' + (foe.block ? '<span class="mage-guard" title="护盾：先扣护盾再扣生命，它下次行动时清空。">' + mageIcon("block") + foe.block + "</span>" : "") + mageIcon("heart") + hp +
    (change ? '<span class="line-hp-change"> → ' + change.after + "</span>" : "") + "</span></span>" +
    '<span class="mage-traits">' + chips.join("") + "</span>" +
    mageButton('<canvas class="line-portrait" width="200" height="156" data-foe-art="' + foe.skin + '" data-foe-name="' + foe.name + '" aria-hidden="true"></canvas>', "foe",
      'data-id="' + foe.id + '" aria-label="' + foe.name + '"' + (picking ? " data-pickable" : "") + (mageSel.foe === foe.id && picking ? " data-picked" : ""), "mage-foe");
}

// ── 选牌时还差什么 ──
function mageNeedState() {
  const run = mageGame;
  const card = run.hand.find(item => item.id === mageSel.card);
  if (!card) { mageSel.card = null; return null; }
  const need = run.needs(card);
  // 魔力运转（v0.35）：拿来算的数可以是符石，也可以是任意能编辑的虚线数字，按点的先后算；魔力灌注只能点两个数字
  const dig = need.includes("dig");
  const opsWant = mageAnyOps(mageDef(card)) && mageOpsRule === "any" ? need.filter(kind => kind === "tok").length : dig ? need.filter(kind => kind === "dig").length : 0;
  const refs = opsWant ? new Set(run.aimRefs(card)) : null;
  mageSel.ops = opsWant ? mageSel.ops.filter(item => item.tok != null ? !dig && run.tokens.some(token => token.id === item.tok && token.v <= 9) : refs.has(item.ref)).slice(-opsWant) : [];
  mageSel.ref = null;
  if (!opsWant) mageSel.give = null;
  if (!need.includes("lock") || !run.lockList(card).includes(mageSel.lock)) mageSel.lock = null;
  const want = { tok: opsWant ? 0 : need.filter(kind => kind === "tok").length, ops: opsWant, dig, foe: need.includes("foe"), card: need.includes("card") || need.includes("atk"),
    atk: need.includes("atk"), tile: need.includes("tile"), num2: need.includes("num2"), stat: need.includes("stat"), conv: need.includes("conv"), pile: need.includes("pile"), lock: need.includes("lock") };
  // 选中的那张手牌要是这张牌能选的（进位术、十全术式、聚焦各有要求）；从牌堆里选的那张要还在那堆里
  if (want.card && !want.atk && mageSel.pick != null && !run.cardFits(card, run.hand.find(item => item.id === mageSel.pick))) mageSel.pick = null;
  if (!want.pile || !run.pileList(card).some(item => item.id === mageSel.pile)) mageSel.pile = null;
  // 现实修正、能量转换、运算结果怎么放：都在点“打出”之后弹窗里选（见 mageAskCast）
  mageSel.tok = mageSel.tok.filter(id => run.tokens.some(token => token.id === id)).slice(0, want.tok);
  if (!run.foe(mageSel.foe)) mageSel.foe = null;
  if (want.foe && mageSel.foe == null && run.alive().length === 1) mageSel.foe = run.alive()[0].id;
  if (!run.hand.some(item => item.id === mageSel.pick)) mageSel.pick = null;
  const missing = [];
  if (mageSel.ops.length < want.ops) missing.push(dig ? "两个虚线数字（已选 " + mageSel.ops.length + "）"
    : want.ops === 1 ? "一个数：符石或任意一个虚线数字" : want.ops + " 个数：符石或任意虚线数字，按先后算（已选 " + mageSel.ops.length + "）");
  if (mageSel.tok.length < want.tok) missing.push(want.tok + " 个符石（已选 " + mageSel.tok.length + "）");
  if (want.foe && mageSel.foe == null) missing.push("一名敌人");
  if (want.card && mageSel.pick == null) missing.push(want.atk ? "一张手里的攻击牌" : "另一张手牌");
  if (want.tile && mageSel.tiles.length < 2) missing.push("两个地面数字（已选 " + mageSel.tiles.length + "）");
  if (want.num2 && !mageSel.num) missing.push("一个两位都是游离的数");
  if (want.lock && mageSel.lock == null && !run.lockList(card).length) missing.push("一个还有锁着的位的数");
  return { card, want, missing, sel: { tok: mageSel.tok, ops: want.ops ? mageSel.ops : undefined, foe: mageSel.foe, card: mageSel.pick, tiles: mageSel.tiles, num: mageSel.num, give: mageSel.give, stat: mageSel.stat, conv: mageSel.conv, pile: mageSel.pile, lock: mageSel.lock } };
}

// 魔力运转选好的数 → 引擎算出的所有摆法（glyphOptions），选得不对返回 null
function mageGlyphPlan(state) {
  if (!state.want.ops || state.want.dig || state.missing.length) return null;
  const ops = mageGame.opsOf(state.card, state.sel);
  return ops ? { ops, plan: mageGame.glyphOptions(mageDef(state.card), ops) } : null;
}
// 一种摆法写成一句话：“敌人意图 7 → 5，得到符石 1”
function mageOptionText(option) {
  const parts = option.set.map(entry => { const spot = mageGame.spot(entry.ref); return (spot?.name ?? "?") + " " + (spot?.value ?? "?") + " → <b>" + entry.v + "</b>"; });
  if (option.extra.length) parts.push("得到符石 <b>" + option.extra.join("、") + "</b>");
  return parts.join("，") || "没有变化";
}

// 熔铸 / 符文拼接：会合成哪个数
function mageMeldHint(card, state) {
  const [a, b] = state.sel.tok.map(id => mageGame.tokens.find(token => token.id === id));
  if (!a || !b) return "可以打出。";
  if (a.v > 9 || b.v > 9) return "只能用一位数的符石。";
  if (card.key === "splice" && a.v < 1) return "十位不能是 0，换一下先后顺序。";
  const value = card.key === "meld" ? a.v + b.v : a.v * 10 + b.v;
  const freed = [a, b].reduce((count, token) => count + (token.e === "light" ? 0 : 1), 0);
  return (card.key === "meld" ? a.v + " ＋ " + b.v + " → " : a.v + " 和 " + b.v + " 拼成 ") + "符石 " + value + (value > 9 ? "（占 2 格）" : "") + "。" +
    (mageGame.load() - freed + (value > 9 ? 2 : 1) > mageTokenCap ? "符石栏放不下，它会溢出！" : "");
}

// 新凑出一个个位 0 就是进 10（正好 10 同时算凑十）。fresh：操作数里没有 0——拿已有的 0 去算不算
function mageZeroTag(result, fresh = true) { return result % 10 === 0 && fresh ? "（零能爆发）" : ""; }

function mageGlyphHint(card, state) {
  const def = mageDef(card);
  if (state.want.ops) {
    const made = mageGlyphPlan(state);
    if (!made?.plan) return "这几个数算不了，或者得数放不回去（比如会把你的生命变成 0），换一个。";
    const { ops, plan } = made;
    const v = ops.map(item => item.v), op = def.p.op;
    const head = op === "eq" ? "复制 " + v[0] : op === "comp" ? "10 － " + v[0] + " ＝ " + plan.result : op === "sq" ? v[0] + " 的平方 ＝ " + plan.result
      : op === "div" ? v[0] + " ÷ " + v[1] : (op === "sub" ? Math.max(...v) + " － " + Math.min(...v) : v.join(op === "add" ? " ＋ " : " × ")) + " ＝ " + plan.result;
    const why = plan.why ? "（" + { sticky: "粘性", carry: "进位法则", forge: "矮人熔炉" }[plan.why] + "：合成一个数）" : "";
    return head + why + " → " + mageOptionText(plan.list[plan.pick]).replace(/<\/?b>/g, "") + (plan.carry ? "（零能爆发）" : "") +
      (plan.list.length > 1 ? "。打出时可以换一种摆法（共 " + plan.list.length + " 种）。" : "。");
  }
  if (state.sel.tok.some(id => mageGame.tokens.find(token => token.id === id)?.v > 9)) return "两位数的符石不能再拿去算，只能换进手牌上的数字。";
  const values = state.sel.tok.map(id => mageGame.tokens.find(token => token.id === id).v);
  const [x, y] = values;
  const op = def.p.op;
  if (op === "sum") {
    const used = mageGame.tokens.filter(token => token.v <= 9), total = used.reduce((sum, token) => sum + token.v, 0);
    return used.map(token => token.v).join(" ＋ ") + " ＝ " + total + " → 得到符石 " + total + (total > 9 ? "（占 2 格）" : "") + mageZeroTag(total, total > 0) + "。";
  }
  if (op === "comp") return x === 0 ? "10 － 0 ＝ 10 → 得到 1、0。" : "10 － " + x + " → 得到符石 " + (10 - x) + "。";
  if (op === "zero") return "符石 " + x + " → 0" + (x ? "（零能爆发）" : "") + "。";
  if (op === "sq") {
    const token = mageGame.tokens.find(item => item.id === state.sel.tok[0]);
    const why = mageGame.glyphWhole(op, [{ token, v: token.v }]);
    const big = x * x;
    return x + " 的平方 ＝ " + big + " → 得到 " + (why ? [big] : [Math.floor(big / 10), big % 10]).join("、") +
      (why ? "（" + { carry: "进位法则", forge: "矮人熔炉" }[why] + "：不拆开）" : "") + "。";
  }
  if (def.p.op === "eq") return "再得到一个 " + x + "。";
  if (def.p.op === "div") {
    if (!y) return "不能分成 0 份。";
    const outs = [];
    for (let i = 0; i < y; i += 1) outs.push(Math.floor(x / y) + (i < x % y ? 1 : 0));
    return x + " ÷ " + y + " → " + (outs.filter(Boolean).join("、") || "什么都不剩") + "。";
  }
  const result = def.p.op === "add" ? x + y : def.p.op === "sub" ? Math.abs(x - y) : x * y;
  const outs = String(result).split("");
  return (def.p.op === "sub" ? Math.max(x, y) + " － " + Math.min(x, y) : x + (def.p.op === "add" ? " ＋ " : " × ") + y) + " ＝ " + result +
    " → " + (outs.length ? "得到 " + outs.join("、") : "什么都不剩") + mageZeroTag(result, x !== 0 && y !== 0) + "。";
}

// ── 战斗画面 ──
function mageRenderFight() {
  const run = mageGame;
  const state = mageNeedState();
  mageKeyLive = run.tokens.some(token => token.e === "key" && token.eu !== run.round);
  mageNum2 = new Set(state?.want.num2 ? run.num2List(state.card) : []);
  if (mageSel.num && !mageNum2.has(mageSel.num)) mageSel.num = null;
  const ready = Boolean(state) && !state.missing.length && run.canPlay(state.card);
  // 带随机的牌（地震术）不给预览，不然打出之前就能看到会洗成什么样
  const blind = Boolean(state && mageDef(state.card).blind);
  const preview = ready && !blind ? run.preview(state.card.id, state.sel) : null;
  const range = new Set(state ? run.rangeOf(state.card) : []);
  const changes = new Map((preview?.foes ?? []).map(item => [item.id, item]));
  const moves = run.moves();
  const picking = Boolean(state?.want.foe);
  const pickingTiles = Boolean(state?.want.tile);
  const incoming = run.incoming();
  const hurt = Math.max(0, incoming - run.block);

  mageUI.grid.toggleAttribute("data-preview", false);
  mageUI.grid.innerHTML = run.tiles.map((label, index) => {
    const home = index === 0;
    const move = moves.find(entry => entry.foe.pos === index);
    const foe = move?.foe;
    const change = foe && changes.get(foe.id);
    const trap = run.traps.filter(entry => entry.pos === index);
    const steps = move && move.next !== index ? move.next - index : 0;
    // 敌人下回合往哪走：从脚下画一支箭到目的地
    const arrow = steps ? '<span class="mage-move" data-dir="' + (steps > 0 ? "right" : "left") + '" style="--steps:' + Math.abs(steps) + '" aria-hidden="true"></span>' : "";
    const chosen = pickingTiles ? mageSel.tiles.includes(index) : mageSel.tile === index;
    const actor = foe ? mageFoeHtml(foe, change, picking)
      : home ? '<span class="mage-plate">' +
        (incoming ? '<span class="mage-intent mage-incoming" data-tone="' + (hurt ? "bad" : "safe") + '" title="敌人这回合合计攻击 ' + incoming + " 点，你的护盾 " + run.block + ' 点。">' +
          (hurt ? mageIcon("damage") + "将受伤 " + hurt : mageIcon("block") + "挡住了") + "</span>" : "") +
        '<span class="mage-self-hp" title="你的生命' + (run.block ? "和护盾。护盾持续到敌方回合结束。" : "。") + '">' +
        (run.block ? '<span class="mage-guard">' + mageIcon("block") + run.block + "</span>" : "") + mageIcon("heart") + run.health + "<small>/" + run.maxHealth + "</small></span></span>" +
        '<span class="mage-traits">' +
        (run.amp + run.ampTurn ? mageChip("攻击牌 +" + (run.amp + run.ampTurn), "屠龙者之剑：你的攻击牌每次造成伤害时加这么多。", "good") : "") +
        (run.tenReady ? mageChip("整十律：下一张攻击 ×2", "整十律攒着一次翻倍：你的下一张攻击牌伤害翻倍，用掉为止。", "good") : "") + "</span>" +
        '<canvas class="line-portrait line-player-portrait" width="200" height="156" aria-hidden="true"></canvas>' : "";
    const tile = mageButton('<span class="line-ground-number">' + label + "</span>" +
      (trap.length ? '<span class="line-trap" title="爆裂符文 ' + trap.map(entry => entry.dmg).join("、") + '">' + mageIcon("spell") + "</span>" : ""), "tile",
      'data-id="' + index + '" data-ref="g:' + index + '" data-value="' + label + '" aria-label="地面数字 ' + label + '"' + (range.has(index) ? " data-covered" : "") +
      (chosen ? " data-swap-choice" : "") + (!home && (pickingTiles || mageSel.tile != null) ? " data-editable-ground" : "") + (home ? " disabled" : ""), "line-tile");
    return '<div class="line-cell"' + (home ? " data-player-position" : "") + (change ? " data-hit" : "") + (change && change.after <= 0 ? " data-lethal" : "") +
      '><div class="line-actor"' + (foe ? ' data-foe-id="' + foe.id + '"' : "") + ">" + actor + "</div>" + tile + arrow + "</div>";
  }).join("");
  for (const canvas of mageUI.grid.querySelectorAll("[data-foe-art]")) mageDrawFoe(canvas);
  const player = mageUI.grid.querySelector(".line-player-portrait");
  if (player) drawLinePlayer(player);

  // 手牌
  mageUI.hand.innerHTML = run.hand.map(card => mageCardFace(card, "hand")).join("") || '<span class="line-empty">手牌已用完</span>';
  mageUI.hand.style.setProperty("--n", Math.max(1, run.hand.length)); // 牌多了按张数叠放，见 mage.css

  // 符石栏
  // 符石按拿到的先后摆着，不自动排；想排就点“整理”
  const sorted = run.tokens.every((token, index) => !index || run.tokens[index - 1].v <= token.v);
  let tidy = document.getElementById("mage-tidy");
  if (!tidy) {
    tidy = document.createElement("button");
    tidy.type = "button";
    tidy.id = "mage-tidy";
    tidy.className = "quiet";
    tidy.dataset.action = "tidy";
    tidy.textContent = "整理";
    tidy.title = "把符石从小到大排好";
    mageUI.meters.after(tidy);
  }
  tidy.disabled = sorted;
  const pending = Math.floor(run.carryLeft() / mageCarryStep);
  const layers = Math.floor((run.carry ?? 0) / mageCarryStep);
  const carryButton = mageUI.carry;
  carryButton.textContent = String(pending);
  carryButton.toggleAttribute("data-charged", pending > 0);
  carryButton.disabled = !run.canCarry();
  const carryStatus = !layers ? "零能爆发后获得层数。" :
    !pending ? "本回合已分完。下回合可重新分配，或触发新的零能爆发补充。" :
    carryButton.disabled ? "手里需要有可编辑的伤害或护盾数值。" : "点按分配，每层提供 +" + mageCarryStep + "，加成持续到回合结束。";
  carryButton.setAttribute("aria-label", "零能涌动，本回合可分配 " + pending + " 层");
  carryButton.title = "本场累计 " + layers + " 层。本回合待分 " + pending + " 层。" + carryStatus;
  mageUI["zero-title"].title = carryButton.title + mageKeywords.零能爆发;
  // 符石流转：符石袋里还剩几个，写在容量旁边
  let bag = document.getElementById("mage-bag");
  if (!bag) {
    bag = document.createElement("output");
    bag.id = "mage-bag";
    bag.className = "mage-capacity";
    mageUI.meters.after(bag);
  }
  bag.hidden = !run.flow;
  bag.textContent = "袋 " + run.bag.length;
  bag.title = mageFlowText + "袋里还剩 " + run.bag.length + " 个：" + ([...run.bag].map(mageStoneV).sort((a, b) => a - b).join("、") || "空了，下次摸之前洗回去") + "。";
  mageUI.elements.innerHTML = run.tokens.map(token => {
    const order = mageSel.ops.length ? mageSel.ops.findIndex(item => item.tok === token.id) : mageSel.tok.indexOf(token.id);
    return mageButton('<span class="line-element-number">' + token.v + "</span>" + mageSocket(token.e), "token",
      'data-id="' + token.id + '" data-line-element' + (token.v > 9 ? ' data-wide title="' + mageKeywords.两位数 + '"' : "") + ' aria-label="符石 ' + token.v + (mageEnchants[token.e] ? "，附魔：" + mageEnchants[token.e].name : "") + '" aria-pressed="' + (mageSel.token === token.id) + '"' +
      (order >= 0 ? ' data-order="' + (order + 1) + '"' : ""), "line-element");
  }).join("") || '<span class="line-empty">没有符石了</span>';
  mageUI.meters.textContent = run.load() + "/" + mageTokenCap;
  mageUI.meters.title = "符石容量";
  mageUI.meters.dataset.state = "";
  // 魔力潮涌 / 魔力风暴：现在是不是，以及风暴还有几回合
  const stormAt = mageEncounters[run.room]?.boss ? mageStorm.boss : mageStorm.normal;
  const stormText = "魔力风暴：这场战斗从第 " + stormAt + " 回合起，" + (mageSurge ? "每回合都有魔力潮涌，同时" : "") + "所有敌人的攻击每回合 +" + mageStorm.atk + "。";
  const status = (run.turn.surge ? mageChip("魔力潮涌", "这回合你手牌上的伤害和护盾数字多出一个能换的十位。这个十位跟到这张牌离开你的手为止。", "good") : "") +
    (run.turn.zeros ? mageChip("零能爆发 ×" + run.turn.zeros, "本回合零能爆发次数。" + mageKeywords.零能爆发, "good") : "") +
    (run.stormOn() ? mageChip("魔力风暴", stormText, "bad") : stormAt - run.round <= 2 ? mageChip(stormAt - run.round + " 回合后风暴", stormText, "bad") : "") +
    (run.burn > 0 ? mageChip("燃烧 " + run.burn, mageBurnText, "bad") : "") +
    (run.turn.glyphs ? mageChip("魔力运转 ×" + run.turn.glyphs, "本回合打出的魔力运转", "good") : "") +
    // 能力：这回合触发过几次写在名字后面（没触发过就不写）
    run.powerList.map(power => { const fired = run.turn.fired?.[power.key] ?? 0; return mageChip(mageCards[power.key].name + (power.up ? "+" : "") + (fired ? " ×" + fired : ""),
      mageDef(power).text.replace(/<(\w+)>/g, (_, key) => mageDef(power).p[key]).replace(/[*]/g, "") + (fired ? "（这回合已触发 " + fired + " 次）" : "（这回合还没触发）"), "good"); }).join("");
  mageUI["status-list"].innerHTML = status;
  mageUI["battle-status"].hidden = !status;
  // 法力和奥能的当前值：打出“奥术源泉”之后才是能换的数字
  const resource = (label, icon, current, total, tone, ref, barOpen = run.barOpen(ref)) => '<div class="mage-resource" data-tone="' + tone + '"' +
    (current ? "" : " data-empty") + (barOpen ? ' title="现在可以拿一个符石和它的当前值交换，魔力运转也可以拿它来算。' + (run.powers.wellspring ? "" : "只管这一回合。") + '"' : "") + '><span>' + mageIcon(icon) + label + '</span><strong>' +
    (barOpen && current <= 9 ? '<button type="button" class="mage-digit" data-action="digit" data-ref="p:' + ref + '" data-value="' + current + '" data-ink="f">' + current + "</button>" : current) +
    "/" + total + "</strong></div>";
  mageUI.mana.innerHTML = '<div class="mage-resource-row">' + resource("法力", "mana", run.mana, run.maxMana, "mana", "mana") +
    resource("奥能", "spell", run.np, run.npMax, "number", "np") + '</div><span class="mage-pile-count" data-pile="draw">抽牌堆 <b>' +
    run.drawPile.length + "</b></span>" +
    '<small>第 ' + run.round + ' 回合' + (run.exhaust.length ? " · 消耗 " + run.exhaust.length : "") + "</small>";
  mageUI.discard.querySelector("b").textContent = run.discard.length;

  // 提示
  let hint = mageNotice || run.message;
  if (state) {
    const name = "〈" + mageDef(state.card).name + "〉";
    if (!run.canPlay(state.card)) hint = name + (mageDef(state.card).unplayable ? "这是诅咒牌，不能打出。牌面上的数字可以用符石换小。" : run.costOf(state.card) > run.mana ? "法力不够。" : "现在打不出去。");
    else if (state.missing.length) hint = name + "请选：" + state.missing.join("、") + "。";
    else if (mageDef(state.card).type === "glyph") hint = name + mageGlyphHint(state.card, state);
    else if (state.card.key === "meld" || state.card.key === "splice") hint = name + mageMeldHint(state.card, state);
    else if (state.want.dig) {
      const [a, b] = state.sel.ops.map(item => run.spot(item.ref));
      hint = name + (run.exchangeOk(state.sel.ops[0].ref, state.sel.ops[1].ref) ? a.name + " " + a.value + " 和" + b.name + " " + b.value + " 对调。" : "这两个数对调不了（一样大，或者会把你的生命变成 0）。");
    }
    else if (state.want.lock) hint = name + "点“打出”后选：解锁哪个数的一位（这场战斗有效）。";
    else if (state.want.stat) hint = name + (state.card.key === "realedit" ? "点“打出”后选：解锁生命、生命上限还是金币的一位，这场战斗里都能拿符石去换。" : "点“打出”后选：解锁生命还是金币的一位，这回合可以拿符石去换。");
    else if (state.want.conv) hint = name + "点“打出”后选：法力换奥能，还是奥能换法力，换几点。";
    else if (blind) hint = name + "地面数字会被随机打乱，伤害要打出之后才知道。";
    else if (preview?.ok) {
      const dealt = preview.foes.reduce((sum, item) => sum + item.before - item.after, 0);
      hint = name + (dealt ? "预计造成 " + dealt + " 点伤害。" : preview.block ? "护盾 +" + preview.block + "。" : "可以打出。");
      // 自爆术：先说清楚自己要挨多少
      if (state.card.n.self) {
        const lost = Math.max(0, mageVal(state.card.n.self) - run.block);
        hint = name + (lost >= run.health ? "你会先失去 " + lost + " 点生命——你会倒下！先把自伤的数字换小。" : (lost ? "你先失去 " + lost + " 点生命" : "护盾挡得住自伤") + (dealt ? "，然后造成 " + dealt + " 点伤害。" : "。"));
      }
    }
  } else if (mageSel.token != null) hint = run.tokens.find(token => token.id === mageSel.token)?.v > 9
    ? "两位数的符石：点手牌上一个虚线框里的数字换进去，它占两位，那个数多出一位（最多三位）。花 1 点奥能。"
    : "点一个虚线框里的数字，和这个符石交换（花 1 点奥能）。" + (run.barOpen("mana") || run.barOpen("np") ? "法力或奥能的当前值现在也能换。" : "");
  else if (mageSel.tile != null) hint = "再点一个地面数字，把两个对调（花 1 点奥能）。";
  mageUI.hint.textContent = hint || "拖一个符石到虚线框里的数字上，或者先点符石再点数字。" + (run.flow ? "没用完的符石下回合会放掉重摸。" : "");
  mageUI.cast.disabled = !ready;
  mageUI.cast.title = state ? "也可拖动手牌到战场" : "先选一张手牌";
  mageUI.cast.textContent = state ? "打出 · " + run.costOf(state.card) + " 法力" : "打出";
  mageMarkTargets(mageSel.token);
}

function mageMarkTargets(tokenId) {
  const run = mageGame;
  // 选着魔力运转 / 魔力灌注时，能拿来算的虚线数字也亮起来；已经选中的标上先后
  const card = run.status === "battle" ? run.hand.find(item => item.id === mageSel.card) : null;
  const wantOps = card && (mageAnyOps(mageDef(card)) || run.needs(card).includes("dig"));
  const aim = wantOps ? new Set(run.aimRefs(card)) : null;
  const picked = wantOps ? mageSel.ops.map(item => item.ref) : [];
  for (const button of mageUI.fight.querySelectorAll("button[data-ref]")) {
    button.toggleAttribute("data-drop-option", (tokenId != null && run.canSwap(tokenId, button.dataset.ref)) || Boolean(aim?.has(button.dataset.ref)));
    button.toggleAttribute("data-aimed", picked.includes(button.dataset.ref));
    if (picked.includes(button.dataset.ref) && mageSel.ops.length > 1) button.dataset.order = mageSel.ops.findIndex(item => item.ref === button.dataset.ref) + 1;
    else button.removeAttribute("data-order");
    // 落在这个数位上的附魔
    const mark = run.status === "battle" ? run.markAt(button.dataset.ref) : null;
    if (mark && mageEnchants[mark.k]) {
      button.dataset.ench = mark.k;
      button.title = "附魔：" + mageEnchants[mark.k].name + "。" + mageEnchants[mark.k].text;
    } else button.removeAttribute("data-ench");
  }
}

function mageRelicBadge(key, used = false) {
  const relic = mageRelics[key];
  return '<span class="mage-relic"' + (used ? " data-used" : "") + ' data-pool="' + relic.pool + '" data-tier="' + (relic.tier ?? relic.pool) + '" title="' + relic.name + "（" + mageRelicTierName[mageRelicTier(key)] + "）：" + mageRelicText(key, mageGame && mageGame.status === "battle" ? mageGame.rv(key) : undefined) +
    (used ? "（已经用掉了）" : "") + '" aria-label="' + relic.name + '"><canvas data-mage-relic-art="' + key +
    '" width="320" height="140" aria-hidden="true"></canvas></span>';
}

// 遗物上能换的那个数字（战斗里才显示）。平时是固化位；有“神器调律”时个位变成游离位，可以把符石拖上去。
function mageRelicNum(key) {
  const run = mageGame;
  if (!mageRelics[key].tune) return "";
  const now = String(run.rv(key)).split("").map(Number);
  const base = String(mageRelics[key].v).split("").map(Number);
  const ink = run.powers.artifice ? "f" : "s";
  return '<span class="mage-relic-num" title="' + mageRelics[key].name + "的数字。" + (run.powers.artifice ? "现在可以替换，" : "要先打出“神器调律”才能替换，") +
    '改动只在这场战斗内有效。">' + mageNumHtml({ d: now, k: now.map((_, index) => (index === now.length - 1 ? ink : "c")) }, { refAt: () => "r:" + key, base: { d: base } }) + "</span>";
}

function mageShopInventory(run) {
  return { card: run.stock ?? [], relic: run.wares ?? [], charm: run.charms ?? [] };
}

function mageShopRelicArt(key) {
  return '<canvas class="mage-market-relic" data-mage-relic-art="' + key + '" width="320" height="140" aria-hidden="true"></canvas>';
}

function mageShopCharmArt(key) {
  const charm = mageEnchants[key];
  return '<span class="mage-market-charm" data-tier="' + charm.tier + '" aria-hidden="true"><b>' + charm.name[0] + "</b></span>";
}

function mageShopGoods(item, index, kind) {
  const def = kind === "card" ? mageDef(item) : kind === "relic" ? mageRelics[item.key] : mageEnchants[item.key];
  const name = def.name + (kind === "card" && item.up ? "+" : "");
  const art = kind === "card"
    ? '<span class="mage-market-card" data-card-type="' + def.type + '" data-rarity="' + def.rarity + '">' +
      mageCardArtHtml(item.key, def) + '<span>' + name + "</span></span>"
    : '<span class="mage-market-object">' + (kind === "relic" ? mageShopRelicArt(item.key) : mageShopCharmArt(item.key)) +
      '</span><span class="mage-market-name">' + name + "</span>";
  const tag = '<span class="mage-market-price">' + mageIcon("coin") + item.price + "</span>";
  const label = name + "，" + item.price + " 金币";
  return item.sold
    ? '<span class="mage-market-sold" data-kind="' + kind + '" aria-label="' + name + '，已售出"><span>已售出</span></span>'
    : mageButton(art + tag, "shop-inspect", 'data-kind="' + kind + '" data-id="' + index +
      '" aria-label="' + label + '" aria-controls="mage-market-inspection"', "mage-market-goods");
}

function mageShopScene(run) {
  const { card, relic, charm } = mageShopInventory(run);
  const cards = card.map((item, index) => mageShopGoods(item, index, "card")).join("");
  const trinkets = relic.map((item, index) => mageShopGoods(item, index, "relic")).join("") +
    charm.map((item, index) => mageShopGoods(item, index, "charm")).join("");
  return '<div class="mage-market"><div class="mage-market-stall">' +
    '<canvas class="mage-market-scene" data-mage-shop-art width="980" height="168" aria-hidden="true"></canvas>' +
    '<div class="mage-market-wood"><div class="mage-market-cards" role="group" aria-label="出售的卡牌">' + cards +
    '</div><div class="mage-market-trinkets" role="group" aria-label="出售的遗物与附魔">' + trinkets +
    '</div></div></div><aside class="mage-market-inspection" id="mage-market-inspection" aria-label="商品详情" tabindex="-1">' +
    '<div class="mage-market-description" aria-live="polite"><span class="mage-market-empty">' +
    mageIcon("pointer") + '查看商品</span></div><div class="mage-market-checkout"></div></aside></div>';
}

function mageInspectShop(goods) {
  const run = mageGame;
  if (run.status !== "shop" || mageAnimating) return;
  const { kind, id } = goods.dataset;
  const item = mageShopInventory(run)[kind]?.[Number(id)];
  if (!item || item.sold) return;
  const panel = mageUI.route.querySelector(".mage-market-inspection");
  const selected = mageUI.route.querySelector(".mage-market-goods[data-inspected]");
  if (selected === goods) return panel;
  selected?.removeAttribute("data-inspected");
  goods.setAttribute("data-inspected", "");
  panel.setAttribute("data-showing", "");

  const def = kind === "card" ? mageDef(item) : kind === "relic" ? mageRelics[item.key] : mageEnchants[item.key];
  const name = def.name + (kind === "card" && item.up ? "+" : "");
  let detail;
  if (kind === "card") {
    detail = mageCardFace(item, "show");
  } else {
    const isRelic = kind === "relic";
    const art = isRelic ? mageShopRelicArt(item.key) : mageShopCharmArt(item.key);
    const tier = mageRelicTierName[isRelic ? mageRelicTier(item.key) : def.tier];
    detail = '<div class="mage-market-detail">' + art + "<small>" + tier + (isRelic ? "遗物" : "附魔") +
      "</small><h2>" + name + "</h2><p>" + (isRelic ? mageRelicText(item.key) : def.text) + "</p></div>";
  }
  const affordable = run.gold >= item.price;
  const action = { card: "buy", relic: "buy-relic", charm: "buy-charm" }[kind];
  panel.querySelector(".mage-market-description").innerHTML = detail;
  panel.querySelector(".mage-market-checkout").innerHTML = mageButton(
    (affordable ? (kind === "charm" ? "购买并刻印" : "购买") : "金币不足") + " " +
    '<span class="mage-market-cost">' + mageIcon("coin") + item.price + "</span>", action,
    'data-id="' + id + '" aria-label="' + (affordable ? "购买" : "金币不足，无法购买") + name + '，' + item.price + ' 金币"' +
    (affordable ? "" : " disabled"), "mage-market-buy");
  drawUiSketches(panel);
  drawLineCardArt(panel);
  mageDrawCardAndRelicArt(panel);
  return panel;
}

// ── 战斗以外的画面 ──
const magePickTitle = { upgrade: "选一张牌升级", remove: "选一张牌移除", copy: "选一张牌复制", enchant: "选一颗符石附魔" };
function mageRouteStop(room) {
  const encounter = mageEncounters[room];
  if (!encounter) {
    const { name } = mageRooms[room];
    const icon = '<canvas class="mage-stop-icon" width="192" height="152" data-route-icon="' + room + '" aria-hidden="true"></canvas>';
    return mageButton('<span class="mage-stop-art">' + icon + '</span><strong>' + name + "</strong>",
      "enter", 'data-room="' + room + '" data-kind="' + room + '"', "quiet mage-stop");
  }

  const kind = encounter.boss ? "boss" : encounter.elite ? "elite" : "battle";
  const badge = encounter.boss ? "crown" : encounter.elite ? "defeat" : "damage";
  const group = new Map();
  for (const { name, skin } of encounter.foes) {
    const known = group.get(name);
    if (known) known.count++;
    else group.set(name, { name, skin, count: 1 });
  }
  const foes = [...group.values()];
  const showNames = foes.length > 1 || foes[0].name !== encounter.name;
  const preview = foes.map(({ name, skin, count }) =>
    '<span class="mage-stop-foe"><span class="mage-stop-portrait"><canvas width="200" height="156" data-foe-art="' + skin +
    '" data-foe-name="' + name + '" aria-hidden="true"></canvas>' +
    (count > 1 ? '<span class="mage-stop-count">×' + count + "</span>" : "") + "</span>" +
    (showNames ? '<span class="mage-stop-foe-name">' + name + "</span>" : "") + "</span>").join("");
  const names = foes.map(({ name, count }) => name + (count > 1 ? " ×" + count : "")).join("、");
  const type = encounter.boss ? "首领" : encounter.elite ? "精英" : "战斗";
  const label = encounter.name + "，" + type + (showNames || foes[0].count > 1 ? "，" + names : "");
  return mageButton('<span class="mage-stop-badge" title="' + type + '">' + mageIcon(badge) +
    '</span><span class="mage-stop-art">' + preview + '</span><strong>' + encounter.name + "</strong>",
    "enter", 'data-room="' + room + '" data-kind="' + kind + '" aria-label="' + label + '"', "quiet mage-stop");
}

function mageDrawRouteIcon(canvas) {
  const ctx = canvas.getContext("2d");
  const ink = "#795241";
  const shape = (points, fill, edge = ink) => linePaintShape(ctx, points, fill, edge, 1.45);
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 96, 76);
  ctx.beginPath();
  ctx.ellipse(48, 68, 31, 3.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#79524124";
  ctx.fill();

  if (canvas.dataset.routeIcon === "rest") {
    shape([[23,61],[28,56],[67,64],[70,68],[64,71],[26,66]], "#ad7651");
    shape([[28,67],[62,55],[69,58],[67,64],[33,72],[27,71]], "#c48c5d");
    shape([[38,62],[29,54],[29,43],[34,34],[39,42],[40,31],[49,16],[50,8],[58,16],[61,32],[58,44],[65,38],[70,46],[68,55],[59,63]], "#e78854", "#9b5140");
    shape([[41,61],[37,53],[42,43],[46,48],[50,39],[54,29],[60,47],[63,54],[56,62]], "#ffce72", "#c66c44");
    sketchStroke(ctx, [[25,29],[22,23],[23,19]], "#bd7755", 1.2);
    sketchStroke(ctx, [[70,25],[74,21]], "#bd7755", 1.3);
    sketchStroke(ctx, [[35,15],[36,11]], "#bd7755", 1.2);
  } else if (canvas.dataset.routeIcon === "shop") {
    shape([[24,31],[72,31],[73,67],[23,67]], "#c49268");
    shape([[30,39],[65,39],[65,55],[30,55]], "#76564a");
    shape([[18,52],[78,52],[76,58],[20,58]], "#e0b883");
    shape([[22,17],[74,17],[83,35],[75,40],[65,36],[57,40],[48,36],[40,40],[31,36],[22,40],[13,35]], "#edcc9a");
    for (const points of [
      [[22,17],[31,17],[31,36],[22,40],[13,35]],
      [[43,17],[52,17],[57,40],[48,36],[40,40]],
      [[66,17],[74,17],[83,35],[75,40],[65,36]]
    ]) shape(points, "#a66153");
    sketchStroke(ctx, [[32,63],[63,62]], "#a66f52", 1.2);
  } else {
    shape([[24,67],[24,37],[30,22],[46,12],[61,18],[72,34],[73,66]], "#baa3bc", "#6f5976");
    shape([[32,66],[32,38],[36,28],[46,22],[56,25],[64,37],[65,66]], "#665672", "#56445f");
    shape([[28,65],[71,65],[75,69],[24,69]], "#d2b6bf", "#6f5976");
    shape([[48,30],[51,41],[61,45],[51,48],[48,59],[45,48],[36,45],[45,42]], "#f6dba2", "#b38a8e");
    sketchStroke(ctx, [[19,22],[21,19],[21,16]], "#93748d", 1.35);
    sketchStroke(ctx, [[78,28],[81,25]], "#93748d", 1.35);
  }
}

function mageRenderRoute() {
  const run = mageGame;
  const { status, floor } = run;
  let title, detail = "", options = "", footer = "", scene = "";
  // 牌组倾向（同体系的牌更容易出现）是隐藏机制，画面上不提
  mageUI.route.dataset.screen = status;
  if (status === "map") {
    title = "远征路线";
    options = mageRoute[floor + 1].map(mageRouteStop).join("");
  } else if (status === "boon") {
    title = "首领的宝物";
    detail = "生命回满，通往" + mageActs[mageActOf(floor + 1)].name + "的门开了。三件遗物里挑一件带走，之后还能挑一张稀有牌。";
    options = run.boons.map((key, index) => mageButton(mageRelicBadge(key) + "<strong>" + mageRelics[key].name + "</strong><small>" +
      mageRelicText(key) + "</small>", "boon", 'data-id="' + index + '"')).join("");
    footer = mageButton("都不要", "boon-skip");
  } else if (status === "reward") {
    const beaten = mageEncounters[run.room];
    title = beaten.boss ? "首领倒下" : "战利品";
    detail = (run.loot ? '<span class="mage-route-note mage-loot">' + mageRelicBadge(run.loot) + "获得" + mageRelicTierName[mageRelicTier(run.loot)] + "遗物 <b>" + mageRelics[run.loot].name + "</b>：" +
      mageRelicText(run.loot) + "</span>" : "") +
      "获得 " + (run.spoils ?? beaten.gold) + " 枚金币。挑一张" + (beaten.boss ? "稀有" : "") + "牌加入牌组。";
    // 精英送的附魔先处理（刻上去或者不要），再挑牌
    if (run.gift) {
      detail += '<span class="mage-route-note mage-loot">精英还留下一次附魔。先决定刻在哪颗符石上，再挑牌。</span>';
      options = mageButton(mageEnchantLine(run.gift) + "<small><b>" + mageRelicTierName[mageEnchants[run.gift].tier] + "附魔 · 挑一颗符石刻上去</b></small>", "gift");
      footer = mageButton("不要这个附魔", "gift-skip");
    } else {
      options = run.rewards.map((card, index) => mageCardFace(card, "claim", 'data-id="' + index + '"')).join("");
      footer = mageButton("跳过", "skip");
    }
  } else if (status === "shop") {
    title = "卷轴商店";
    scene = mageShopScene(run);
    footer = mageButton("移除一张牌 · " + run.removePrice() + " 金币", "remove-menu", run.removed || run.gold < run.removePrice() ? "disabled" : "") + mageButton("离开商店", "leave");
  } else if (status === "event") {
    const event = run.event;
    const def = mageEvents[event.key];
    title = def.name;
    if (mageEventScenes[event.key]) scene = '<canvas class="mage-scene-illustration mage-event-illustration" data-mage-event-art="' + event.key + '" width="600" height="560" aria-hidden="true"></canvas>';
    detail = def.text + (event.log.length ? '<span class="mage-route-note mage-loot">' + (event.loot ? mageRelicBadge(event.loot) : "") + event.log.join(" ") + "</span>" : "");
    if (event.pick) options = mageButton(mageIcon("spell") + "<strong>" + magePickTitle[event.pick] + "</strong><small>" +
      (event.pick === "enchant" ? "打开符石袋挑一颗。" : "打开牌组挑一张。") + "挑完才能上路。</small>", "event-pick");
    else if (!event.done) options = run.eventOptions().map((option, index) => mageButton("<strong>" + option.label + "</strong><small>" + option.text + "</small>",
      "event", 'data-id="' + index + '"' + (option.ok ? "" : " disabled"))).join("") +
      // 每件事都能直接走：和别的选项摆在一起，不藏在角落
      mageButton(event.log.length ? "<strong>就到这里</strong><small>不再多做什么，继续上路。</small>" : "<strong>什么都不做</strong><small>跳过这件事，继续上路。</small>", "leave", "", "quiet mage-skip-option");
    footer = event.done && !event.pick ? mageButton("继续上路", "leave") : "";
  } else if (status === "rest") {
    title = "休息处";
    detail = "在下一场战斗之前休息，或者精修一张牌。";
    options = mageButton(mageIcon("heart") + "<strong>休息</strong><small>回复 " + mageRestHeal + " 点生命</small>", "heal") +
      mageButton(mageIcon("spell") + "<strong>精修</strong><small>升级一张牌</small>", "upgrade-menu");
  } else {
    title = status === "win" ? "远征完成" : "生命耗尽";
    const { turns, swaps, casts, glyphs, pairs } = run.stats;
    detail = "打出 " + casts + " 张牌 · 替换 " + swaps + " 次 · 魔力运转 " + glyphs + " 张 · " + turns + " 个回合";
    footer = mageButton("再开一局", "restart");
  }
  // 在地图上看的是下一站所在的那一层；其余画面看当前这一站
  const at = Math.max(0, status === "map" ? Math.min(floor + 1, mageRoute.length - 1) : floor);
  const actIndex = mageActOf(at);
  const kicker = "第" + "一二三四五"[actIndex] + "层 · " + mageActs[actIndex].name + " · 第 " + (at % mageActSize + 1) +
    " / " + mageActSize + " 站";
  const path = run.path.map(room => {
    const info = mageEncounters[room] ?? mageRooms[room];
    if (status !== "map") return "<span>" + info.name + "</span>";
    const icon = mageRooms[room]
      ? '<canvas width="192" height="152" data-route-icon="' + room + '" aria-hidden="true"></canvas>'
      : mageIcon(info.boss ? "crown" : info.elite ? "defeat" : "damage");
    return '<span class="mage-stop-past" role="img" title="' + info.name + '" aria-label="' + info.name + '">' + icon + "</span>";
  }).join("");
  mageUI.route.innerHTML = '<span class="line-kicker">' + kicker + '</span><h1 tabindex="-1">' + title +
    "</h1>" + (detail ? "<p>" + detail + "</p>" : "") + scene + '<div class="line-options">' + options + '</div><div class="line-footer">' + footer +
    '</div><div class="line-path" aria-label="已走过的路线">' + path + "</div>";
  if (status === "map") {
    for (const canvas of mageUI.route.querySelectorAll("[data-foe-art]")) mageDrawFoe(canvas);
    for (const canvas of mageUI.route.querySelectorAll("[data-route-icon]")) mageDrawRouteIcon(canvas);
  }
  if (status === "shop") mageDrawShop(mageUI.route.querySelector("[data-mage-shop-art]"));
  if (status === "event" && scene) {
    const canvas = mageUI.route.querySelector("[data-mage-event-art]");
    mageDrawEventScene(canvas, canvas.dataset.mageEventArt);
  }
}

// 顶栏里的一个数：个位在权限牌生效时可以换
function mageVitalDigits(value, ref) {
  const text = String(value);
  // 解锁了几次，就从个位起开放几位
  const level = mageGame.status === "battle" ? Number(mageGame.turn[ref] || 0) : 0;
  return text.split("").map((digit, index) => {
    const place = text.length - 1 - index;
    return place < level
      ? '<button type="button" class="mage-digit" data-action="digit" data-ref="p:' + ref + (place ? ":" + place : "") + '" data-value="' + digit + '" data-ink="f">' + digit + "</button>"
      : digit;
  }).join("");
}
function mageVital(name, icon, value, ref, title, tail = "") {
  return '<span class="vital ' + name + '" title="' + title + '">' + mageIcon(icon) + mageVitalDigits(value, ref) + tail + "</span>";
}

function mageRender() {
  const run = mageGame;
  const fighting = run.status === "battle";
  mageSound.updateToggle(mageUI["audio-toggle"]);
  if (mageSoundStatus === "battle") {
    if (run.status === "loss") mageSound.cue("loss");
    else if (["reward", "boon", "win"].includes(run.status)) mageSound.cue("reward");
  }
  mageSoundStatus = run.status;
  document.body.toggleAttribute("data-line-battle", fighting);
  mageUI.fight.hidden = !fighting;
  mageUI.route.hidden = fighting;
  // 生命和上限放在同一个框里：75/75
  mageUI.status.innerHTML = mageVital("health", "heart", run.health, "hp", "生命 / 生命上限",
    '<span class="mage-vital-max">/' + mageVitalDigits(run.maxHealth, "max") + "</span>") + mageVital("money", "coin", run.gold, "gold", "金币") +
    (run.floor >= 0 ? '<span class="mage-act" title="' + mageActs[mageActOf(run.floor)].name + "，一共 " + mageActs.length + ' 层">' +
      "一二三四五"[mageActOf(run.floor)] + "层 <b>" + (run.floor % mageActSize + 1) + "</b>/" + mageActSize + "</span>" : "") +
    '<span class="mage-relics" aria-label="遗物">' + run.relics.map(key => mageRelicBadge(key, Boolean(run.relicUsed[key])) + (fighting ? mageRelicNum(key) : "")).join("") + "</span>";
  mageUI.deck.title = "牌组 · " + run.deck.length + " 张";
  mageUI.deck.setAttribute("aria-label", mageUI.deck.title);
  if (fighting) mageRenderFight();
  else mageRenderRoute();
  drawUiSketches();
  drawPaperSurfaces();
  drawLineCardArt();
  mageDrawCardAndRelicArt();
  if (fighting) mageMarkTargets(mageSel.token);
  mageSave();
}

function mageShowDialog(title, body, actions = [{ label: "返回", action: () => mageUI.dialog.close() }]) {
  const fresh = !mageUI.dialog.open || mageUI["dialog-title"].textContent !== title;
  mageUI["dialog-title"].textContent = title;
  mageUI["dialog-body"].innerHTML = body;
  mageDialogActions = actions;
  mageUI["dialog-actions"].innerHTML = actions.map(({ label }, index) => mageButton(label, "dialog", 'data-id="' + index + '"')).join("");
  if (!mageUI.dialog.open) mageUI.dialog.showModal();
  if (fresh) mageUI.dialog.scrollTop = 0;
  drawUiSketches(mageUI.dialog);
  drawPaperSurfaces();
  drawLineCardArt(mageUI.dialog);
  mageDrawCardAndRelicArt(mageUI.dialog);
}

// ── 飘字 ──
function mageSnap() {
  const run = mageGame;
  if (run.status !== "battle") return null;
  const field = mageUI.field.getBoundingClientRect();
  const at = element => {
    if (!element) return null;
    const box = element.getBoundingClientRect();
    return { x: box.left + box.width / 2 - field.left, y: box.top + box.height * .35 - field.top };
  };
  return { health: run.health, block: run.block, me: at(mageUI.grid.querySelector(".line-player-portrait")),
    foes: run.foes.map(foe => ({ id: foe.id, hp: foe.hp, at: at(mageUI.grid.querySelector('[data-foe-id="' + foe.id + '"] .line-portrait')) })) };
}
function mageFloat(before) {
  if (!before) return;
  const run = mageGame;
  const add = (at, text, tone) => {
    if (!at) return;
    const element = document.createElement("span");
    element.className = "mage-float";
    element.dataset.tone = tone;
    element.textContent = text;
    element.style.left = at.x + "px";
    element.style.top = at.y + "px";
    mageUI.floaters.append(element);
    element.addEventListener("animationend", () => element.remove());
  };
  for (const old of before.foes) {
    const now = run.foes.find(foe => foe.id === old.id)?.hp ?? 0;
    if (now < old.hp) add(old.at, "−" + (old.hp - now), "hit");
    else if (now > old.hp) add(old.at, "+" + (now - old.hp), "heal");
  }
  if (run.health < before.health) add(before.me, "−" + (before.health - run.health), "hurt");
  else if (run.block > before.block) add(before.me, "+" + (run.block - before.block) + " 盾", "block");
}

function mageBattleEvents(events, before, run) {
  const defeated = new Set(before.foes.filter(old => old.hp > 0 &&
    (run.foes.find(foe => foe.id === old.id)?.hp ?? 0) <= 0).map(foe => foe.id));
  const battle = events.filter(event => event.kind !== "draw" && event.kind !== "discard");
  for (const event of battle) {
    if (event.defeated && !defeated.has(event.id)) event.defeated = false;
  }
  for (const id of defeated) {
    if (!battle.some(event => event.id === id && event.defeated)) battle.push({ kind: "defeat", id });
  }
  return battle;
}

// 引擎生成结果和动作事件，画面按动作顺序播放，再显示新的回合或战斗结果。
const mageCanAnimate = () => typeof Element.prototype.animate === "function" &&
  !magePhonePortrait.matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;

async function mageDo(action, plan) {
  if (mageAnimating) return;
  const before = mageSnap();
  const run = mageGame;
  const events = [];
  const animate = mageCanAnimate();
  const focus = document.activeElement?.matches(":focus-visible") ? document.activeElement : null;
  let done;
  mageEffectListeners.set(run, event => events.push(event));
  try {
    done = action();
  } finally {
    mageEffectListeners.delete(run);
  }
  if (done && plan.kind === "gain") mageSound.cue("gain");
  if (done && !animate) {
    const hits = events.filter(event => event.kind === "hit");
    if (plan.kind === "swap") mageSound.cue("swap");
    else if (plan.kind === "carry") mageSound.cue("carry");
    else if (plan.kind === "cast") mageSound.spell(plan.key, 0);
    if (hits.length) mageSound.impact(plan.key, hits, plan.kind === "end" ? 0 : 140);
    else if (plan.kind === "end") mageSound.cue(events.some(event => event.strikes?.some(Boolean)) ? "hit" : "discard");
    if (events.some(event => event.kind === "draw") || plan.kind === "new") mageSound.cue("draw", 210);
  }
  if (done && animate) {
    mageSave();
    mageAnimating = true;
    mageUI.fight.inert = true;
    mageUI.route.inert = true;
    mageUI.fight.setAttribute("aria-busy", "true");
    try {
      const battle = before ? mageBattleEvents(events, before, run) : [];
      if (plan.kind === "gain" && plan.target) {
        await mageFxCardFlight(plan.card, plan.from, plan.target.getBoundingClientRect());
      } else if (plan.kind === "carry") {
        await mageFxCarry(mageUI.carry, mageUI.hand, plan.shares);
      } else if (plan.kind === "swap") {
        await mageFxExchange(plan.from, plan.to, plan.dropped);
        if (battle.length) await mageFxTurn(mageFxScene(mageUI.grid, mageUI.effects), battle);
      } else if (plan.kind === "end" || plan.kind === "cast") {
        const scene = mageFxScene(mageUI.grid, mageUI.effects);
        if (plan.kind === "end") {
          await mageFxHand(events.filter(event => event.kind === "discard"), mageUI.hand, mageUI.discard, false);
          await mageFxTurn(scene, battle);
          for (const move of battle.filter(event => event.kind === "move")) {
            const previous = before.foes.find(foe => foe.id === move.id);
            if (previous?.at) previous.at.x += scene.cells[move.next].x - scene.cells[move.pos].x;
          }
        } else {
          const played = mageUI.hand.querySelector('[data-hand-card="' + plan.id + '"]');
          await Promise.all([
            mageFxCast(scene, battle, plan, run.block > before.block),
            mageFxMotion(played, [{ opacity: 1 }, { opacity: 0, transform: "translateY(-14px)" }], 145, { fill: "forwards" })
          ]);
        }
      }
      if (before && run.status === "loss") {
        const portrait = mageUI.grid.querySelector(".line-player-portrait");
        await mageFxMotion(portrait, [
          { opacity: 1, transform: "translateY(0)" },
          { opacity: .8, transform: "translateY(5px) rotate(-8deg)", offset: .55 },
          { opacity: 0, transform: "translateY(14px) rotate(-12deg)" }
        ], 340, { fill: "forwards" });
      }
      mageRender();
      if (run.status === "battle") {
        if (plan.kind === "gain" && plan.toHand) {
          const card = mageUI.hand.querySelector('[data-hand-card="' + plan.id + '"]');
          if (card) {
            const edge = card.getBoundingClientRect().right - mageUI.hand.getBoundingClientRect().right;
            if (edge > 0) mageUI.hand.scrollLeft += edge + 2;
            await Promise.all([
              mageFxCardFlight(plan.card, plan.from, card.getBoundingClientRect()),
              mageFxMotion(card, [{ opacity: 0 }, { opacity: 0, offset: .65 }, { opacity: 1 }], 235)
            ]);
          }
        } else {
          const draws = events.filter(event => event.kind === "draw");
          const source = plan.kind === "new" ? run.hand : draws;
          if (source.length) await mageFxHand(source, mageUI.hand, mageUI.mana.querySelector('[data-pile="draw"]'), true);
        }
      } else if (plan.kind === "gain" && plan.target) {
        await mageFxMotion(plan.target, [{ scale: "1" }, { scale: "1.2" }, { scale: "1" }], 170);
      }
    } catch (error) {
      console.error("战斗动画播放失败", error);
      mageRender();
    } finally {
      mageAnimating = false;
      mageUI.fight.inert = false;
      mageUI.route.inert = false;
      mageUI.fight.removeAttribute("aria-busy");
    }
  } else mageRender();
  if (done && plan.kind === "swap" && animate && run.status === "battle") {
    for (const selector of plan.landings) {
      document.querySelector(selector)?.setAttribute("data-swap-land", "");
    }
  }
  if (animate && done && run.status === "battle" && focus && mageUI.fight.contains(focus)) {
    const next = focus.disabled && plan.kind === "cast" ? mageUI.end : focus;
    next.focus({ preventScroll: true });
  }
  if (done) mageFloat(before);
  if (mageGame.status !== "battle") {
    mageSel = mageBlankSel();
    mageUI.route.querySelector("h1")?.focus({ preventScroll: true });
  }
  return done;
}

function mageGainCard(card, action, toHand = false) {
  const plan = { kind: "gain", card, from: card.getBoundingClientRect(), target: toHand ? null : mageUI.deck, toHand };
  return mageDo(() => action(plan), plan);
}

// 打出之前还要玩家拿主意的牌：弹一个窗口让他选，选完才真的打出。返回 true = 已经弹窗了
function mageAskCast(state) {
  const run = mageGame;
  const name = "〈" + mageDef(state.card).name + "〉";
  const choice = (label, note, data, ok = true) => mageButton("<strong>" + label + "</strong>" + (note ? "<small>" + note + "</small>" : ""), "cast-pick", data + (ok ? "" : " disabled"));
  const back = [{ label: "先不打出", action: () => mageUI.dialog.close() }];
  if (state.want.stat && state.sel.stat == null) {
    const place = stat => ["个位", "十位", "百位"][run.statLevel(stat)] ?? "更高一位";
    const real = state.card.key === "realedit";
    mageShowDialog(name + "解锁哪一个？", "<p>解锁之后，" + (real ? "这场战斗里" : "这回合") + "可以拿符石去换那一位。</p><div class=\"mage-choices\">" +
      choice(mageIcon("heart") + "生命 " + run.health, "解锁" + place("hp"), 'data-stat="hp"') +
      (real ? choice(mageIcon("heart") + "生命上限 " + run.maxHealth, "解锁" + place("max"), 'data-stat="max"') : "") +
      choice(mageIcon("coin") + "金币 " + run.gold, "解锁" + place("gold"), 'data-stat="gold"') + "</div>", back);
    return true;
  }
  // 解除束缚（v0.35）：选一个还有锁着的位的数
  if (state.want.lock && state.sel.lock == null) {
    mageShowDialog(name + "解锁哪一个数？", '<p>这场战斗里，它多解锁一位（先解锁个位，再往高位）。</p><div class="mage-choices mage-pile-choices">' +
      run.lockList(state.card).map(target => choice(run.lockName(target), "", 'data-lock="' + target + '"')).join("") + "</div>", back);
    return true;
  }
  // 魔力运转（v0.35）：得数有几种摆法时，弹窗选一种（默认的排第一）。得数只能回到参加运算的位置
  const made = state.sel.give == null ? mageGlyphPlan(state) : null;
  if (made?.plan && made.plan.list.length > 1) {
    const { plan } = made;
    const order = [plan.pick, ...plan.list.map((_, index) => index).filter(index => index !== plan.pick)];
    mageShowDialog(name + "得数怎么放？", "<p>" + mageGlyphHint(state.card, state).split(" → ")[0] + "。得数只能放回参加运算的位置。</p>" +
      '<div class="mage-choices">' + order.map(index => choice(mageOptionText(plan.list[index]), index === plan.pick ? "默认" : "", 'data-give="' + index + '"')).join("") + "</div>", back);
    return true;
  }
  if (state.want.conv && state.sel.conv == null) {
    const row = (from, max, label) => '<div class="mage-choice-row"><span>' + label + "</span>" + (max > 0
      ? Array.from({ length: Math.min(max, 9) }, (_, index) => choice(index + 1 + " 点", "", 'data-conv="' + from + '" data-n="' + (index + 1) + '"')).join("")
      : "<em>现在是 0，换不了</em>") + "</div>";
    mageShowDialog(name + "换哪边、换几点？", "<p>1 点换 1 点，可以超过上限。你现在有 <b>" + run.mana + "</b> 点法力、<b>" + run.np + "</b> 点奥能。</p>" +
      row("mana", run.mana - run.costOf(state.card), mageIcon("mana") + "法力 → 奥能") + row("np", run.np, mageIcon("spell") + "奥能 → 法力"), back);
    return true;
  }
  // 从弃牌堆 / 抽牌堆里选一张（回溯、检索、拾遗箭、温故）。抽牌堆按名字排，不透露顺序；那堆没得选、而这张牌允许空着打，就直接打出
  if (state.want.pile && state.sel.pile == null) {
    const p = mageDef(state.card).p, list = run.pileList(state.card);
    const where = p.pile === "draw" ? "抽牌堆" : "弃牌堆";
    if (list.length) {
      const line = item => mageDef(item).text.replace(/<(\w+)>/g, (_, key) => mageDef(item).p[key]).replace(/\{(\w+)\}/g, (_, field) => mageVal(item.n[field])).replace(/[*]/g, "");
      const sorted = [...list].sort((a, b) => mageDef(a).name.localeCompare(mageDef(b).name, "zh") || a.id - b.id);
      mageShowDialog(name + "从" + where + "选一张", "<p>" + (p.only === "glyph" ? "只能选魔力运转。" : "") +
        (["retrieve", "seek"].includes(state.card.key) ? "选中的牌放进手里。" : "选中的牌洗进抽牌堆，位置随机。") + '</p><div class="mage-choices mage-pile-choices">' +
        sorted.map(item => choice(mageDef(item).name + (item.up ? "+" : ""), mageTypeName[mageDef(item).type] + " · " + line(item), 'data-pile="' + item.id + '"')).join("") + "</div>", back);
      return true;
    }
  }
  return false;
}

function mageCast(state) {
  const run = mageGame;
  if (!state || state.missing.length || !run.canPlay(state.card)) return false;
  if (mageAskCast(state)) return false;
  const { card, sel } = state;
  const all = ["allin", "grand", "ley", "selfdestruct"].includes(card.key) || (card.key === "skyfall" && card.all);
  const range = all ? [1, 9] : run.rangeOf(card);
  return mageDo(() => {
    const played = run.play(card.id, sel);
    if (played) mageSel = mageBlankSel();
    else { mageSel.stat = null; mageSel.conv = null; mageSel.give = null; mageSel.lock = null; }
    return played;
  }, { kind: "cast", id: card.id, key: card.key, range });
}

function mageTrySwap(tokenId, ref, dropped = false) {
  const run = mageGame;
  const spot = run.spot(ref);
  if (!spot) return false;
  if (!run.canSwap(tokenId, ref)) {
    const token = run.tokens.find(item => item.id === tokenId);
    mageNotice = spot.ink !== "f" ? "这一位不是游离位，改不了。" : spot.bar && token && token.v > 9 ? "两位数的符石放不进法力和奥能里。" : token && token.v === spot.value ? "两边的数字一样，换了也没用。" :
      run.np < 1 ? "本回合的奥能用完了。" : "这里不能换。";
    mageRender();
    return false;
  }
  mageSel.token = null;
  mageSel.tile = null;
  const token = 'button[data-line-element][data-id="' + tokenId + '"]';
  const digit = 'button[data-ref="' + ref + '"]';
  return mageDo(() => run.swap(tokenId, ref), {
    kind: "swap", from: document.querySelector(token), to: document.querySelector(digit),
    dropped, landings: [token, digit]
  });
}

// flow：true / false = 这一局用不用“符石流转”，并记住这个选择；不传就沿用上次选的
function mageNewRun(flow) {
  if (mageUI.dialog.open) mageUI.dialog.close();
  if (typeof flow === "boolean") { try { localStorage.setItem(mageFlowKey, flow ? "1" : "0"); } catch {} }
  mageFlow = typeof flow === "boolean" ? flow : mageFlowPref();
  mageGame = new MageRun();
  mageSel = mageBlankSel();
  mageNotice = "";
  return mageDo(() => true, { kind: "new" });
}

function mageRulesHtml() {
  return (mageGame.flow ? "<h3>这一局用的是试验规则</h3><p>" + mageFlowText + "所以换下来的数字、算出来的符石只能当回合用。点右上角的“新远征”可以换回原版。</p>" : "") +
    "<h3>三种资源</h3><p><b>法力</b>：打出手牌，每回合 3 点。<b>奥能</b>：替换数字，每回合 2 点，每次 1 点。<b>符石</b>：" +
    (mageGame.flow ? "每回合摸 " + mageFlowDraw + " 个，没用完的下回合放掉，" : "开局摸 " + mageStartTokens + " 个，整场保留，用掉不补，") + "最多 " + mageTokenCap + " 个。符石按拿到的先后摆着，想排整齐就点“整理”。</p>" +
    "<p><b>法力和奥能本来不能改</b>，要靠牌开放，和地面数字一样：打出<b>星界地图</b>之后地面数字能换，打出<b>奥术源泉</b>之后法力和奥能的<b>当前值</b>能换（3 点法力换成 9 点，照常花 1 点奥能），魔力运转也可以拿它们来算。两位数的符石放不进去。</p>" +
    "<h3>替换数字</h3><p>把符石拖到<b>虚线框</b>里的数字上（或者先点符石再点数字），两边互换。换下来的数字留在符石栏，下回合还能用。" +
    "手牌上的替换到打出或回合结束为止；敌人的意图只改这一回合；地面数字和生命是真的改了。<b>地面数字默认不能动</b>：打出星界地图之后，才能拿符石换它，或者点两个地面数字把它们对调。</p>" +
    "<p>虚线框是<b>游离位</b>，能直接换。带实线底的是<b>固化位</b>，要靠权限牌（溶解术、命运之书、支配意志……）解开。什么都没有的是<b>铭刻位</b>，永远改不了。</p>" +
    "<p><b>解锁是一位一位来的</b>：所有写着“解锁”的牌都先解开个位；个位本来就是游离的，或者同一个数再解锁一次，就轮到十位，再往上是百位。" +
    "比如对同一个敌人打两张洞察弱点，它生命的个位和十位就都能换了。“本回合”的解锁到回合结束就收回。</p>" +
    "<p><b>牌上的数字改了就留整场战斗</b>：不管是换符石、魔力运转还是别的牌改的，这张牌打出、弃掉、洗回抽牌堆之后还是改过的数，下一场战斗才恢复原样。费用也一样。</p>" +
    "<h3>魔力运转</h3><p>魔力运转是手牌，用来把符石算成别的数。牌面中间的符号就是它做的事：</p><table>" +
    "<tr><th>附加 ＋</th><td>两个符石加起来，得数的每一位变成一个符石。3 ＋ 4 → 7，4 ＋ 6 → 1、0。</td></tr>" +
    "<tr><th>削减 －</th><td>两个符石相减，变成它们的差。8 － 5 → 3，5 － 5 → 0。</td></tr>" +
    "<tr><th>倍增 ×</th><td>两个符石相乘，得数的每一位变成一个符石。2 × 3 → 6，7 × 8 → 5、6。</td></tr>" +
    "<tr><th>分流 ÷</th><td>把一个符石平均分成几份。8 ÷ 2 → 4、4。</td></tr>" +
    "<tr><th>复刻 ＝</th><td>复制一个符石。</td></tr>" +
    "<tr><th>补全</th><td>一个符石变成“10 减它”。3 → 7。</td></tr>" +
    "<tr><th>激化</th><td>一个符石自己乘自己。7 → 4、9。</td></tr>" +
    "<tr><th>汇聚</th><td>所有一位数的符石加成一个。</td></tr></table>" +
    "<p><b>＋、－、×</b> 的第二个数，也可以不选符石，改点<b>任意一个虚线数字</b>（敌人的意图、生命，你手牌上的数字……）。得数只有一位时直接填回那个位置；得数是两位时会弹出窗口，让你选哪一位填进去，另一位回符石栏。这样改数字不花奥能。</p>" +
    "<h3>两位数的符石</h3><p>两位数的符石要靠专门的牌：符文拼接（两个符石拼起来，最高 99）、汇聚（所有符石加起来）、" +
    "进位法则和矮人熔炉（附加、倍增、激化的得数不拆开，最高 81）。</p>" +
    "<p>两位数的符石<b>占 2 格</b>符石栏，放不下就溢出。它<b>只能换进手牌上的数字</b>：占两位，那个数多出一位（魔法飞弹的 4 换成 18，伤害就是 18；1[0] 的个位换成 18 就是 118），" +
    "一个数最多三位，改了留整场战斗。也可以被“用掉符石”的牌整个用掉（奥术箭用掉 18 就是 18 的两倍）。它不能再参加魔力运转，也换不到敌人身上。</p>" +
    "<h3>零能爆发</h3><p>用法术<b>造出新的 0 符石</b>，或让<b>可编辑的个位</b>得到新的 0，就能触发零能爆发。比如算出 4 ＋ 6 ＝ 10 或 5 － 5 ＝ 0，用进位术把牌上的 4 变成 10，或者正好把敌人可编辑的生命打到 0。" +
    "处决还可让敌人停在下一个整十，归零斩可抹掉生命个位，升级后的法力燃烧可烧光已解锁的法力。锁着的数、直接换上 0、复制已有的 0 都不触发。普通双数运算也要求参与的两个数都不是 0。</p>" +
    "<h3>零能涌动</h3><p>每次爆发给本场战斗攒 <b>1 层零能</b>，每层相当于 <b>" + mageCarryStep + " 点零能</b>。圆形按钮只显示本回合还可分的层数。点一下就免费把这些层分给手牌上<b>可编辑的伤害和护盾数值</b>，每层提供 +" + mageCarryStep + "，同一张牌可以接到多层。" +
    "加成写在数值后面，如 4 <b>+20</b> 就是 24，多段攻击的每一段都吃到加成。回合结束会清掉牌上的加成，下回合可以重新分配本场攒下的全部层数。</p>" +
    "<p>本回合分过后，如果再触发零能爆发，按钮会重新亮起。手里没有合格的牌时，等摸到牌再分。<b>聚焦</b>可把一半加成指定给一张牌，升级后可以把全部加成都给它。</p>" +
    "<p><b>零点回响</b>、<b>十之法则</b>和<b>寂静护壁</b>会在爆发时触发。<b>乘势冲击</b>、<b>回环结界</b>、<b>灵光一现</b>和<b>生命解析</b>看本回合有没有爆发。<b>蓄能壁垒</b>和<b>清算</b>直接读取本场累计零能值，已经分出去的层也算。</p>" +
    "<p>零能爆发是零能者的角色特性。黄铜星盘、回响指环和贤者冠冕每回合只认第一次。每击败一位首领，之后每场战斗开局额外获得 " + (mageCarryStart / mageCarryStep) + " 层零能。</p>" +
    "<h3>魔力风暴</h3>" + (mageSurge ? "<p><b>魔力潮涌</b>：这回合你<b>整手牌的伤害和护盾数字都多出一个十位</b>，而且不限次数。带“审判”的敌人，审判落下前的那个回合会自动潮涌。" +
    "本来就是两位数的，十位变成能换的。这个十位跟到这张牌离开你的手为止：打出或弃掉就没了，保留在手里的牌一直带着。</p>" : "") +
    "<p><b>魔力风暴</b>：战斗拖到第 " + mageStorm.normal + " 回合（首领战第 " + mageStorm.boss + " 回合）起，" + (mageSurge ? "每回合都有魔力潮涌，同时" : "") + "所有敌人的攻击每回合 +" + mageStorm.atk + "。拖得越久，对面出手越重，抓紧用零能涌动强化手牌。</p>" +
    "<h3>咏唱牌</h3><p>咏唱牌不看数字，看的是这回合出牌的先后：<b>序章</b>让下一张牌打出后回手，<b>双重咏唱</b>让下一张攻击牌结算两次，<b>回响咒</b>把上一张牌再结算一次，" +
    "<b>连锁反应</b>让每回合第三张攻击或技能牌结算两次，<b>三相咏唱</b>奖励一回合里打齐攻击、技能、魔力运转，<b>摹写</b>把一张手牌原样抄一份。它们可以叠在同一张牌上。</p>" +
    "<h3>近战和远程</h3><p>敌人分两种。<b>远程</b>敌人站在哪儿都打得到你。<b>近战</b>敌人（带“近战”标记）要走到你面前——和你相差不超过 1 格——才打得到；" +
    "还没走到时，它的攻击意图会变淡并标着“够不着”，那一回合的攻击落空。近战敌人每回合朝你走几格（各不相同，走得快的更危险），可以越过别的敌人，但前面那格被占着就只能排在后面等。有的近战<b>手长</b>（标着“手长 2 格”）：离你 2 格就打得到，排在第二位也照样打。</p>" +
    "<h3>符石附魔</h3><p>每个符石右下角有一个附魔槽，一颗只能刻一种，刻上去就一直在（新的会顶掉旧的）。" +
    "来源有三个：商店的附魔服务（每家两种，付钱后挑一颗符石）、打赢精英送一次、奇遇（符文工匠、流脂古树）。</p>" +
    "<p><b>附魔跟着数字走</b>：拿带附魔的符石去换一个数字，附魔就跟着那个数到了牌上或敌人身上，换回来的数带着那边原有的附魔。" +
    "落在数位上的附魔只管这一场战斗，下一场符石还是原样抽出来。写着“留在符石上”的几种不跟着走。</p>" +
    "<p><b>带附魔的数字参加魔力运转</b>（＋－×÷）：附魔随机落到一个得数上；两个数都带附魔就各落一个，得数不够分的那个消失。＝ 是复制，复制品没有附魔。</p>" +
    "<p><b>燃烧</b>（状态）：回合开始时受到等于燃烧层数的伤害，无视护盾，然后层数减半。你和敌人都可能被点着。</p>" +
    "<table>" + Object.values(mageEnchants).map(ench => "<tr><th>" + ench.name + "<br><small>" + mageRelicTierName[ench.tier] + (ench.only ? " · 只在奇遇" : "") + "</small></th><td>" + ench.text + "</td></tr>").join("") + "</table>" +
    "<h3>关键词</h3><table>" + Object.entries(mageKeywords).map(([word, text]) => "<tr><th>" + word + "</th><td>" + text + "</td></tr>").join("") +
    "</table>" +
    "<h3>三层远征</h3><p>一共三层：" + mageActs.map(act => act.name).join("、") + "，每层 " + mageActSize +
    " 站，最后一站是首领。打倒前两层的首领会回满生命，并从三张稀有牌里挑一张。越往上，奖励和商店里越容易直接出现升级过的牌。</p>" +
    "<h3>奇遇</h3><p>每层第 3 站和第 8 站可以不打仗，改走“奇遇”：随机遇到一件事，每个选项都把代价和好处写明，每件事都可以选“什么都不做”直接走。有的选项会打起来，赢了照常拿战利品。" +
    "同一件事整局只遇到一次。有几件事看的是你身上的数字——生命或金币的十位和个位对调、金币个位是不是 7——所以进去之前的数，值得留意。" +
    "一共 " + Object.keys(mageEvents).length + " 件：" + Object.values(mageEvents).map(event => event.name).join("、") + "。</p>" +
    "<h3>诅咒牌</h3><p>有些奇遇的代价是往牌组里塞一张诅咒牌。诅咒牌不会出现在战利品和商店里，去掉的办法是商店或奇遇里的“移除一张牌”，或者找女巫解咒。" +
    "多数诅咒不能打出，回合结束时还在手里就发作。<b>诅咒牌面上的数字也是游离位</b>：拿符石把它换成 0，这回合就不发作；换大了也照样算数。</p><table>" +
    Object.keys(mageCards).filter(key => mageCards[key].type === "curse").map(key => "<tr><th>" + mageCards[key].name + "</th><td>" +
      mageCards[key].text.replace(/\{curse\}/g, mageCards[key].n?.curse.replace(/[\[\]]/g, "") ?? "").replace(/<(\w+)>/g, (_, name) => mageCards[key].p[name]) + "</td></tr>").join("") + "</table>" +
    "<h3>遗物</h3><p>遗物整局生效。开局自带一件；打倒精英掉一件；打倒前两层的首领，从三件首领遗物里挑一件；商店里也卖。" +
    "顶栏的圆章就是你的遗物，点一下看效果。</p>" +
    "<p><b>遗物上的数字也能换</b>，但权限要求高：平时是固化位，要先打出稀有能力牌“神器调律”才变成游离位。只换个位，改动只在这场战斗内有效，下一场恢复原数。" +
    "比如把龙鳞的 5 换成 9，或者把幸运七的 7 换成你正好打得出的个位。</p><table>" + Object.keys(mageRelics).map(key => "<tr><th>" + mageRelicBadge(key) + " " + mageRelics[key].name +
      "</th><td>" + mageRelicTierName[mageRelicTier(key)] + " · " + mageRelicText(key) + "</td></tr>").join("") + "</table>" +
    "<p>评级：精英掉落时普通 " + mageRelicOdds.elite.common + "% / 罕见 " + mageRelicOdds.elite.uncommon + "% / 稀有 " + mageRelicOdds.elite.rare +
    "%。商店价格大约是普通 " + mageRelicPrices.common + "、罕见 " + mageRelicPrices.uncommon + "、稀有 " + mageRelicPrices.rare + " 金币。</p>" +
    "<h3>敌人的特性</h3><table>" + [["石肤", "shell"], ["偶数结界", "parity"], ["失衡", "tilt"], ["狂暴", "grow"], ["审判", "count"], ["践踏", "stomp"],
      ["荆棘", "thorn"], ["再生", "regen"], ["掠夺", "rob"], ["触怒", "enrage"], ["破绽", "weak"], ["重生", "rebirth"], ["不死", "undying"], ["传导", "link"]]
      .map(([word, key]) => "<tr><th>" + word + "</th><td>" + mageTraitText[key].replace("<v>", "牌子上写的那个数（现在都是 2）") + "</td></tr>").join("") +
    "<tr><th>下咒</th><td>这回合不攻击，把意图上那个数这么多张诅咒牌洗进你的抽牌堆，只在这场战斗里有效，打完就没了。" + mageTraitText.hex + "</td></tr>" +
    "<tr><th>沉默</th><td>你下回合的奥能 −1。</td></tr><tr><th>强化</th><td>这回合不攻击，攻击永久增加意图上的数。可以换小。</td></tr></table>";
}

function mageCodexHtml() {
  const groups = ["basic", "common", "uncommon", "rare", "curse"].map(rarity => "<h3>" + mageRarityName[rarity] + "</h3><div class=\"line-deck\">" +
    Object.keys(mageCards).filter(key => mageCards[key].rarity === rarity && !mageCardOff(key))
      .map(key => mageCardFace({ key, up: mageCodexUp && Boolean(mageCards[key].up) }, "codex-add", 'data-key="' + key + '"')).join("") + "</div>").join("");
  const inBattle = mageGame.status === "battle";
  return '<p>点一张牌就把它拿来试：' + (inBattle ? "直接进手牌（只在这场战斗里）。" : "加进牌组。") + "</p>" +
    '<div class="mage-tools">' + mageButton(mageCodexUp ? "看原版" : "看升级版", "codex-up") +
    (inBattle ? "<span>测试工具：</span>" + mageButton("法力 +3", "cheat", 'data-cheat="mana"') + mageButton("奥能 +2", "cheat", 'data-cheat="np"') +
      mageButton("抽 2 张", "cheat", 'data-cheat="draw"') + "<span>创造符石</span>" +
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 18, 42, 81, 99].map(value => mageButton(String(value), "cheat", 'data-cheat="token" data-value="' + value + '"')).join("") +
      "<span>创造带附魔的符石 5</span>" + Object.keys(mageEnchants).map(key => mageButton(mageEnchants[key].name, "cheat", 'data-cheat="ench" data-key="' + key + '" title="' + mageEnchants[key].text + '"')).join("") : "") +
    "</div>" + groups;
}

function mageDeckHtml(action) {
  const run = mageGame;
  const cards = run.deck.map(card => action ? mageCardFace(card, action, 'data-id="' + card.id + '"' + (action === "upgrade" && !run.canUpgrade(card) ? " disabled" : ""),
    action === "upgrade" && run.canUpgrade(card) ? "点这里看升级后的样子" : "") : mageCardFace(card)).join("");
  const carved = [...new Set(run.reserve.map(mageStoneE).filter(Boolean))];
  return '<div class="line-deck">' + cards + "</div>" + (action ? "" : "<h3>符石储备</h3><div class=\"line-element-tray\">" +
    run.reserve.map(stone => '<div class="line-element"><span class="line-element-number">' + mageStoneV(stone) + "</span>" + mageSocket(mageStoneE(stone)) + "</div>").join("") +
    '</div><p class="mage-socket-note">每个符石右下角是附魔槽，一颗只能刻一种。附魔从商店、精英战和奇遇里来。' +
    (carved.length ? "</p><p class=\"mage-socket-note\">" + carved.map(key => "<b>" + mageEnchants[key].name + "</b>：" + mageEnchants[key].text).join("<br>") : "现在都是空的。") + "</p>");
}

// 升级之前先看一眼：左边升级前，右边升级后，变了的句子和费用标出来；确认了才真的升级
function mageUpgradeDialog(id) {
  const run = mageGame;
  const card = run.deck.find(item => item.id === id);
  if (!card || !run.canUpgrade(card)) return;
  const before = { key: card.key, up: false }, after = { key: card.key, up: true };
  const fromEvent = run.status === "event";
  mageShowDialog("升级〈" + mageCards[card.key].name + "〉", '<div class="mage-compare"><figure data-side="old"><figcaption>升级前</figcaption>' +
    mageCardFace(before, "show", "", "", after) + '</figure><span class="mage-compare-arrow" aria-hidden="true">→</span><figure data-side="new"><figcaption>升级后</figcaption>' +
    mageCardFace(after, "show", "", "", before) + '</figure></div><p class="mage-socket-note">涂了底色的是变了的地方。确认之后才会升级。</p>', [
    { label: "确认升级", action: () => { if (fromEvent ? run.eventPick(id) : run.upgrade(id)) mageUI.dialog.close(); mageRender(); } },
    { label: "换一张牌", action: () => (fromEvent ? mageEventPick() : mageShowDialog("选一张牌升级", mageDeckHtml("upgrade"))) }
  ]);
}

// 符石上的附魔槽：空槽是一个虚线小圆，有附魔时填实并写上附魔名字的第一个字
function mageSocket(key) {
  const ench = key ? mageEnchants[key] : null;
  return '<i class="mage-socket"' + (ench ? ' data-ench="' + key + '" data-tier="' + ench.tier + '" title="附魔：' + ench.name + "。" + ench.text + '">' + ench.name[0] : ' title="附魔槽（空）">') + "</i>";
}
// 附魔的一行介绍（商店、战利品、图鉴里用）
function mageEnchantLine(key) {
  const ench = mageEnchants[key];
  return '<span class="mage-ench-badge" data-tier="' + ench.tier + '">' + ench.name[0] + "</span><strong>附魔 · " + ench.name + "</strong><small>" + ench.text + "</small>";
}
// 挑一颗储备里的符石刻附魔
function mageStoneDialog(key, pending) {
  magePendingCharm = pending;
  const run = mageGame;
  mageShowDialog("选一颗符石，刻上“" + mageEnchants[key].name + "”",
    '<p class="mage-socket-note">' + mageEnchants[key].text + " 一颗符石只能刻一种附魔，刻在已经有附魔的符石上会顶掉原来的。</p>" +
    '<div class="line-element-tray">' + run.reserve.map((stone, index) => mageButton('<span class="line-element-number">' + mageStoneV(stone) + "</span>" + mageSocket(mageStoneE(stone)),
      "stone", 'data-id="' + index + '"', "line-element")).join("") + "</div>");
}
function mageEventPick() {
  const event = mageGame.event;
  if (event.pick === "enchant") mageStoneDialog(event.charm, { kind: "event" });
  else mageShowDialog(magePickTitle[event.pick], mageDeckHtml(event.pick));
}

// ── 点击 ──
function mageClickCard(id) {
  const run = mageGame;
  const state = mageNeedState();
  if (state && state.want.card && id !== mageSel.card) {
    const other = run.hand.find(item => item.id === id);
    if (state.want.atk && !(mageDef(other).type === "attack" && other.n.power)) mageNotice = "要选一张有伤害数字的攻击牌。";
    else if (!state.want.atk && !run.cardFits(state.card, other)) mageNotice = { carryup: "进位术要选一张伤害（或护盾）个位是虚线数字、而且还不是整十的牌。",
      tenform: "十全术式要选一张有伤害或护盾数字的牌。", aimcarry: "聚焦要选一张伤害或护盾上有虚线数字的牌。" }[state.card.key] ?? "这张牌选不了。";
    else mageSel.pick = mageSel.pick === id ? null : id;
    return;
  }
  const same = mageSel.card === id;
  mageSel = mageBlankSel();
  if (!same) mageSel.card = id;
}

// ── 点一下看说明：悬停提示要等，触屏上还看不到 ──
const mageTipHosts = ".mage-zero-title, .mage-kw, .mage-chip, .mage-intent, .mage-guard, .mage-self-hp, .mage-capacity, .line-trap, .mage-lean, .mage-card-type, .mage-relics .mage-relic, .mage-loot .mage-relic, .mage-relic-num";
let mageTip = null;
function mageHideTip() {
  mageTip?.remove();
  mageTip = null;
}
function mageShowTip(host) {
  const text = host.getAttribute("title");
  if (!text) return false;
  mageTip = document.createElement("div");
  mageTip.className = "mage-tip";
  mageTip.setAttribute("role", "tooltip");
  mageTip.textContent = text;
  (host.closest("dialog") ?? document.body).append(mageTip);
  const box = host.getBoundingClientRect();
  const tip = mageTip.getBoundingClientRect();
  const above = box.top - tip.height - 8;
  mageTip.style.left = Math.min(innerWidth - tip.width - 8, Math.max(8, box.left + box.width / 2 - tip.width / 2)) + "px";
  mageTip.style.top = Math.max(8, Math.min(innerHeight - tip.height - 8, above >= 8 ? above : box.bottom + 8)) + "px";
  return true;
}

mageUI.route.addEventListener("pointerover", event => {
  if (event.pointerType !== "mouse") return;
  const goods = event.target.closest(".mage-market-goods");
  if (goods && !goods.contains(event.relatedTarget)) mageInspectShop(goods);
});

mageUI.route.addEventListener("focusin", event => {
  const goods = event.target.closest(".mage-market-goods");
  if (goods?.matches(":focus-visible")) mageInspectShop(goods);
});

document.addEventListener("click", event => {
  if (mageAnimating) return;
  if (mageSuppressClick && event.detail > 0) { mageSuppressClick = false; return; }
  mageHideTip();
  // 点在说明对象上（但不是点它里面能换的数字）就弹说明，不做别的
  const tipHost = event.target.closest(mageTipHosts);
  if (tipHost && !event.target.closest("button.mage-digit, [data-num]") && mageShowTip(tipHost)) return;
  const target = event.target.closest("[data-action]");
  const run = mageGame;
  if (!target) {
    const cardElement = event.target.closest("[data-hand-card]");
    if (cardElement) { mageNotice = ""; mageClickCard(Number(cardElement.dataset.handCard)); mageRender(); }
    return;
  }
  if (target.disabled) return;
  const { action, id: rawId, room, ref, key } = target.dataset;
  const id = rawId == null ? null : Number(rawId);
  if (action === "dialog") return mageDialogActions[id]?.action();
  mageNotice = "";
  const state = run.status === "battle" ? mageNeedState() : null;
  switch (action) {
    case "deck": return mageShowDialog("牌组 · " + run.deck.length + " 张", mageDeckHtml());
    case "audio": return mageSound.toggle(target);
    case "rules": return mageShowDialog("零能者 · 规则", mageRulesHtml());
    case "codex": return mageShowDialog("图鉴 / 试牌 · " + Object.keys(mageCards).length + " 张", mageCodexHtml());
    case "codex-up": mageCodexUp = !mageCodexUp; return mageShowDialog("图鉴 / 试牌 · " + Object.keys(mageCards).length + " 张", mageCodexHtml());
    case "codex-add": {
      const up = mageCodexUp && Boolean(mageCards[key].up);
      const toHand = run.status === "battle";
      return void mageGainCard(target, plan => {
        const card = { id: run.nextId++, key, up };
        plan.id = card.id;
        if (toHand) run.hand.push(run.resetCard({ ...card, perm: 0 }));
        else run.deck.push(card);
        mageUI.dialog.close();
        mageNotice = "〈" + mageCards[key].name + "〉已" + (toHand ? "放进手牌。" : "加进牌组。");
        return true;
      }, toHand);
    }
    case "cheat": {
      const kind = target.dataset.cheat;
      if (kind === "mana") run.mana += 3;
      if (kind === "np") run.np += 2;
      if (kind === "draw") {
        mageUI.dialog.close();
        return void mageDo(() => { run.draw(2); return true; }, { kind: "draw" });
      }
      if (kind === "token") run.gainToken(Number(target.dataset.value));
      if (kind === "ench") run.gainToken(5, target.dataset.key);
      break;
    }
    case "reset":
      return mageShowDialog("开始新远征", "<p>从初始牌组和第一场战斗重新开始。选一套符石规则（现在这一局是：<b>" + (run.flow ? "符石流转" : "原版") + "</b>）：</p>" +
        '<div class="mage-choices">' + mageButton("<strong>符石流转 · 试验</strong><small>每回合重新摸 " + mageFlowDraw + " 个符石，没用完的放掉。符石袋是 1~9 各一颗，每回合手气不同。</small>", "new-run", 'data-flow="1"') +
        mageButton("<strong>原版</strong><small>开局摸 " + mageStartTokens + " 个符石（4、5、6），整场保留，用掉不补。</small>", "new-run", 'data-flow="0"') + "</div>",
        [{ label: "返回", action: () => mageUI.dialog.close() }]);
    case "new-run": return mageNewRun(target.dataset.flow === "1");
    case "restart": return mageNewRun();
    case "card": mageClickCard(id); break;
    case "token":
      // 魔力运转：点符石 = 拿它来算（再点一次取消）；魔力灌注只能选数字
      if (state?.want.ops) {
        if (state.want.dig) { mageNotice = "魔力灌注只能选两个虚线数字。"; break; }
        if (run.tokens.find(token => token.id === id)?.v > 9) { mageNotice = "两位数的符石不能拿去算。"; break; }
        mageSel.give = null;
        mageSel.ops = mageSel.ops.some(item => item.tok === id) ? mageSel.ops.filter(item => item.tok !== id) : [...mageSel.ops, { tok: id }].slice(-state.want.ops);
        break;
      }
      if (state && state.want.tok) {
        if (mageSel.tok.includes(id)) mageSel.tok = mageSel.tok.filter(item => item !== id);
        else if (mageSel.tok.length < state.want.tok) mageSel.tok.push(id);
        else mageSel.tok = [...mageSel.tok.slice(1), id];
      } else {
        mageSel.tile = null;
        mageSel.token = mageSel.token === id ? null : id;
      }
      break;
    case "num2": mageSel.num = target.dataset.num; break;
    case "tidy": run.sortTokens(); break;
    case "carry": {
      const shares = [];
      return void mageDo(() => run.useCarry(shares), { kind: "carry", shares });
    }
    case "cast-pick":
      // 弹窗里选好了（解锁哪个、换几点、得数怎么放），接着把牌打出去
      if (target.dataset.stat) mageSel.stat = target.dataset.stat;
      if (target.dataset.conv) mageSel.conv = { from: target.dataset.conv, n: Number(target.dataset.n) };
      if (target.dataset.give != null) mageSel.give = Number(target.dataset.give);
      if (target.dataset.pile != null) mageSel.pile = Number(target.dataset.pile);
      if (target.dataset.lock != null) mageSel.lock = target.dataset.lock;
      mageUI.dialog.close();
      if (mageCast(mageNeedState())) return;
      mageSel.stat = null; mageSel.conv = null; mageSel.give = null; mageSel.pile = null; mageSel.lock = null;
      break;
    case "digit": {
      const numElement = target.closest("[data-num]");
      if (state?.want.num2 && numElement) { mageSel.num = numElement.dataset.num; break; }
      // 选着魔力运转 / 魔力灌注：点一个虚线数字 = 拿它来算（再点一次取消）
      if (state?.want.ops && run.aimRefs(state.card).includes(ref)) {
        mageSel.give = null;
        mageSel.ops = mageSel.ops.some(item => item.ref === ref) ? mageSel.ops.filter(item => item.ref !== ref) : [...mageSel.ops, { ref }].slice(-state.want.ops);
        break;
      }
      if (mageSel.token != null) return void mageTrySwap(mageSel.token, ref);
      if (ref.startsWith("c:")) mageClickCard(Number(ref.split(":")[1]));
      else mageNotice = "先点一个符石，再点这个数字，就能交换。";
      break;
    }
    case "foe":
      if (state?.want.foe) mageSel.foe = id;
      break;
    case "tile":
      if (state?.want.tile) {
        if (mageSel.tiles.includes(id)) mageSel.tiles = mageSel.tiles.filter(item => item !== id);
        else mageSel.tiles = [...mageSel.tiles, id].slice(-2);
      } else if (state?.want.ops && run.aimRefs(state.card).includes("g:" + id)) {
        // 空间置换打开的地面格，也能拿去算
        mageSel.give = null;
        const tile = "g:" + id;
        mageSel.ops = mageSel.ops.some(item => item.ref === tile) ? mageSel.ops.filter(item => item.ref !== tile) : [...mageSel.ops, { ref: tile }].slice(-state.want.ops);
      } else if (mageSel.token != null && run.tileOpen(id)) return void mageTrySwap(mageSel.token, "g:" + id);
      else if (!run.powers.atlas) {
        // 地面默认不能动：没打出星界地图时，点地面数字只给一句说明（空间置换对调过的格子能换符石）
        mageSel.tile = null;
        mageNotice = run.tileOpen(id) ? "先点一个符石，再点这格，就能交换。" : "这格地面现在改不了：要先打出“星界地图”，或者用“空间置换”对调它。";
      } else {
        mageSel.token = null;
        if (mageSel.tile === id) mageSel.tile = null;
        else if (mageSel.tile == null) mageSel.tile = id;
        else {
          const first = mageSel.tile;
          mageSel.tile = null;
          if (run.np < 1) mageNotice = "本回合的奥能用完了。";
          else {
            const landings = [first, id].map(pos => '.line-tile[data-id="' + pos + '"] .line-ground-number');
            const [from, to] = landings.map(selector => mageUI.grid.querySelector(selector));
            return void mageDo(() => run.swapTiles(first, id), { kind: "swap", from, to, landings });
          }
        }
      }
      break;
    case "cast":
      return void mageCast(state);
    case "end":
      mageSel = mageBlankSel();
      return void mageDo(() => run.endTurn(), { kind: "end" });
    case "enter":
      mageSel = mageBlankSel();
      return void mageDo(() => run.enter(room), { kind: "enter" });
    case "claim": return void mageGainCard(target, () => run.claim(id));
    case "skip": run.claim(null); break;
    case "boon": run.takeBoon(id); break;
    case "boon-skip": run.takeBoon(null); break;
    case "shop-inspect": {
      const panel = mageInspectShop(target);
      if (!panel) return;
      if (event.detail === 0) {
        (panel.querySelector(".mage-market-buy:enabled") ?? panel).focus();
      } else {
        panel.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
      return;
    }
    case "buy-relic": if (run.buyRelic(id)) mageSound.cue("gain"); break;
    case "buy": return void mageGainCard(target.closest(".mage-market-inspection")?.querySelector(".mage-card") ?? target, () => run.buy(id));
    case "heal": run.heal(); break;
    case "leave": run.leave(); break;
    case "upgrade-menu":
      return mageShowDialog("选一张牌升级", mageDeckHtml("upgrade"));
    case "upgrade": return mageUpgradeDialog(id);
    case "remove-menu":
      return mageShowDialog("选一张牌移除 · " + run.removePrice() + " 金币", mageDeckHtml("remove"));
    case "remove": if (run.status === "event" ? run.eventPick(id) : run.removeCard(id)) mageUI.dialog.close(); break;
    case "copy": if (run.eventPick(id)) mageUI.dialog.close(); break;
    case "event":
      // 可能打起来的选项，走和"进入下一站"一样的流程
      if (mageEvents[run.event.key].options[id]?.fx.some(([kind]) => ["fight", "sneak", "eat"].includes(kind))) {
        mageSel = mageBlankSel();
        return void mageDo(() => run.chooseEvent(id), { kind: "enter" });
      }
      run.chooseEvent(id);
      mageRender();
      if (run.event.pick) mageEventPick();
      return;
    case "event-pick":
      return mageEventPick();
    case "buy-charm": return mageStoneDialog(run.charms[id].key, { kind: "shop", index: id });
    case "gift": return mageStoneDialog(run.gift, { kind: "gift" });
    case "gift-skip": run.placeGift(null); break;
    case "stone": {
      const pending = magePendingCharm;
      const done = pending?.kind === "shop" ? run.buyCharm(pending.index, id) : pending?.kind === "gift" ? run.placeGift(id) : pending?.kind === "event" ? run.eventEnchant(id) : false;
      if (done) { mageSound.cue("gain"); magePendingCharm = null; mageUI.dialog.close(); }
      break;
    }
  }
  mageRender();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") mageHideTip();
  if (mageAnimating) return;
  if (event.key === "Escape" && !mageUI.dialog.open && mageGame.status === "battle") {
    mageSel = mageBlankSel();
    mageNotice = "";
    mageRender();
  }
});

// ── 拖动符石或手牌 ──
function mageDragTarget(event, drag) {
  const under = document.elementFromPoint(event.clientX, event.clientY);
  if (drag.token) return under?.closest("button[data-drop-option]");
  if (!under || !mageUI.field.contains(under)) return null;
  return under.closest(".line-cell")?.querySelector(".mage-foe") ?? mageUI.field;
}
document.addEventListener("pointerdown", event => {
  if (mageAnimating || mageGame.status !== "battle" || event.button !== 0 || !event.isPrimary) return;
  const token = event.target.closest("button[data-line-element]");
  const card = event.target.closest(".line-art-button, .line-card-name")?.closest("[data-hand-card]");
  if (!token && !card) return;
  mageHideTip();
  mageSuppressClick = false;
  mageDrag = { token, card, pointer: event.pointerId, startX: event.clientX, startY: event.clientY };
});
document.addEventListener("pointermove", event => {
  const drag = mageDrag;
  if (!drag || drag.pointer !== event.pointerId || mageAnimating) return;
  if (!drag.ghost) {
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return;
    const source = drag.token ?? drag.card;
    try { source.setPointerCapture(event.pointerId); } catch { /* 指针已经不在了，照常拖 */ }
    if (drag.token) {
      drag.ghost = drag.token.cloneNode(true);
      drag.ghost.classList.add("line-element-ghost");
      drag.ghost.inert = true;
      document.body.append(drag.ghost);
      mageMarkTargets(Number(drag.token.dataset.id));
    } else {
      drag.ghost = mageCardGhost(drag.card);
      drag.ghost.setAttribute("data-drag-card", "");
    }
    source.setAttribute("data-drag-source", "");
  }
  drag.ghost.style.left = event.clientX + "px";
  drag.ghost.style.top = event.clientY + "px";
  const highlight = drag.token ? "data-drop-hover" : "data-card-target";
  drag.target?.removeAttribute(highlight);
  drag.target = mageDragTarget(event, drag);
  drag.target?.setAttribute(highlight, "");
  if (drag.card) mageUI.field.toggleAttribute("data-card-drop", Boolean(drag.target));
  else {
    // 手牌叠放时，把符石拖到哪张牌上，就把哪张牌抬到最上面，好让它被盖住的数字露出来
    const over = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-hand-card]") ?? null;
    if (over !== drag.peek) {
      drag.peek?.removeAttribute("data-peek");
      over?.setAttribute("data-peek", "");
      drag.peek = over;
    }
  }
});
function mageEndDrag(event) {
  const drag = mageDrag;
  if (!drag || drag.pointer !== event.pointerId) return;
  mageDrag = null;
  if (!drag.ghost) return;
  const target = event.type === "pointerup" ? mageDragTarget(event, drag) : null;
  mageSuppressClick = true;
  setTimeout(() => { mageSuppressClick = false; }, 0);
  drag.target?.removeAttribute(drag.token ? "data-drop-hover" : "data-card-target");
  (drag.token ?? drag.card).removeAttribute("data-drag-source");
  drag.peek?.removeAttribute("data-peek");
  mageUI.field.removeAttribute("data-card-drop");
  drag.ghost.remove();
  if (drag.token && !target && !mageAnimating) {
    // 松手的地方是个数字，但这次换不了（多半是奥能用完了）：说清楚为什么，不能一声不吭
    const digit = document.elementFromPoint(event.clientX, event.clientY)?.closest("button[data-ref]");
    if (digit) return void mageTrySwap(Number(drag.token.dataset.id), digit.dataset.ref, true);
  }
  if (!target || mageAnimating) { mageMarkTargets(mageSel.token); return; }
  mageNotice = "";
  if (drag.token) return void mageTrySwap(Number(drag.token.dataset.id), target.dataset.ref, true);

  const id = Number(drag.card.dataset.handCard);
  if (mageSel.card !== id) mageSel = { ...mageBlankSel(), card: id };
  const state = mageNeedState();
  if (state?.want.foe && target !== mageUI.field) mageSel.foe = Number(target.dataset.id);
  if (!mageCast(mageNeedState())) mageRender();
}
document.addEventListener("pointerup", mageEndDrag);
document.addEventListener("pointercancel", mageEndDrag);

function mageSyncOrientation() {
  const portrait = magePhonePortrait.matches;
  if (portrait && mageUI.dialog.open) mageUI.dialog.close();
  if (portrait && mageDrag) mageEndDrag({ type: "pointercancel", pointerId: mageDrag.pointer });
  mageUI.rotate.hidden = !portrait;
  mageUI.main.inert = portrait;
  document.querySelector(".line-header").inert = portrait;
  if (portrait) mageUI["rotate-title"].focus({ preventScroll: true });
}

const mageOrientationButton = mageUI["landscape-button"];
mageOrientationButton.hidden = typeof screen.orientation?.lock !== "function";
mageOrientationButton.addEventListener("click", async () => {
  let enteredFullscreen = false;
  mageOrientationButton.disabled = true;
  try {
    if (!document.fullscreenElement && document.fullscreenEnabled) {
      await document.documentElement.requestFullscreen();
      enteredFullscreen = true;
    }
    await screen.orientation.lock("landscape");
  } catch {
    if (enteredFullscreen && document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    mageUI["rotate-message"].textContent = "请开启系统的自动旋转，再横放手机。";
    mageUI["rotate-message"].hidden = false;
  } finally {
    mageOrientationButton.disabled = false;
  }
});
magePhonePortrait.addEventListener("change", mageSyncOrientation);

const mageFreshRun = mageLoad();
drawLineLandscape(mageUI.landscape);
if (mageFreshRun) void mageDo(() => true, { kind: "new" });
else mageRender();
mageSyncOrientation();
