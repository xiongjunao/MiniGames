"use strict";

const handLimit = 20;
const openingHand = 7;
const tutorialOpening = [2, 4];
const minimumTurnNumbers = 2;
const forms = {
  sin: { label: "sin", cost: 1, rule: "先放频率 f，再放振幅 A。攻击命中两名敌人时获得 2 护盾。" },
  cos: { label: "cos", cost: 1, rule: "先放频率 f，再放振幅 A。攻击命中两名敌人时获得 2 护盾。" }
};
const operators = {
  "+": { label: "+", cost: 1, detail: "坐标相加，或把两个效果接到同一个范围" },
  "-": { label: "−", cost: 0, detail: "把减号拖到数字牌上，合成负数" },
  "*": { label: "×", cost: 1, detail: "乘法 · 可用于坐标和效果" },
  ";": { label: "——", cost: 2, detail: "放在纯伤害算式后，再接一个正整数，按次数向上取整拆分伤害。" }
};

const numberCard = value => ({ kind: "number", value, label: String(value).replace("-", "−"), cost: 0, detail: "数字 · 坐标、函数参数或伤害" });
const functionCard = form => ({ kind: "function", value: form, label: forms[form].label, cost: forms[form].cost, detail: forms[form].rule });
const operatorCard = operator => ({ kind: "operator", value: operator, ...operators[operator] });
const shieldRadius = 3;
function shieldCard(charges = 0) {
  const amount = charges === 1 ? 4 : charges ? 2 : 3;
  const detail = "为范围内单位叠加 " + amount + " 护盾。" + (charges ? " 召唤 " + charges + "。" : "范围留空时给自己。");
  return { kind: "effect", label: charges ? "护盾 · 召唤 " + charges : "护盾", icon: "block",
    cost: Math.max(1, charges + 1), amount, charges, detail };
}
function burstCard() {
  return { kind: "effect", label: "爆裂点", icon: "damage", cost: 2, amount: 4, charges: 1, radius: 1,
    detail: "造成 4 点伤害并召唤 1。用攻击命中爆裂点时，对半径 1 格内的敌人各造成 4 点伤害。" };
}
const resourceNames = { block: "护盾", draw: "摸牌", mana: "法力" };
const resourceCardNames = { draw: "摸牌点", mana: "回能点" };
const isResource = icon => icon === "mana" || icon === "draw";
function resourceCard(icon) {
  const amount = icon === "mana" ? 1 : 2;
  const gain = icon === "mana" ? "回复 1 法力" : "摸 2 张牌";
  return { kind: "effect", label: resourceCardNames[icon], icon, cost: 1, amount, charges: 1,
    detail: gain + "。填写咒言时额外召唤 1，再用攻击命中它可获得同样的效果。" };
}
const isWave = form => form === "sin" || form === "cos";
const waveReach = 60;
const wavePeriod = 12;
const attackCost = 1;
const startingMana = 3;
const enemyHitRadius = .55;
const formatMoveDistance = distance => String(Number(distance.toFixed(1)));
const enemy = (name, role, hp, positions, attacks, traits = {}) => ({ name, role, hp, positions, attacks, ...traits });
const encounters = [
  {
    name: "折射带",
    enemies: [
      enemy("残片", "melee", 2, [[2, 0], [1, 0]], [2]),
      enemy("折射体", "ranged", 3, [[4, 0], [6, 0], [3, 0]], [2, 1, 3]),
      enemy("回波", "ranged", 4, [[0, 2], [0, 1], [0, 2]], [1, 2, 1])
    ],
    nodes: [[1, 0, "block"], [4, 0, "draw"]]
  },
  {
    name: "相位巢",
    enemies: [
      enemy("剪影", "melee", 7, [[2, 2], [2, 0], [1, 0], [2, 0]], [2, 3, 3, 2]),
      enemy("折角", "ranged", 6, [[4, 2], [3, 0], [3, 1], [3, 0]], [2, 1, 3, 1]),
      enemy("游标", "ranged", 5, [[1, 3], [0, 2], [0, 1]], [0, 2, 2])
    ],
    nodes: [[1, 1, "block"], [3, 1, "block"], [2, 0, "draw"]]
  },
  {
    name: "零点守卫",
    enemies: [
      enemy("零点守卫", "ranged", 18, [[6, 4], [2, 0], [0, 0], [0, -3]], [2, 0, 6, 3]),
      enemy("卫片 α", "melee", 5, [[-2, 1], [-1, 0], [-2, 0]], [1, 2, 0]),
      enemy("卫片 β", "ranged", 5, [[3, -2], [1, 2], [2, 0]], [1, 0, 2])
    ],
    nodes: [[-1, -1, "draw"], [6, 4, "block"], [0, 0, "draw"], [1, 0, "block"]]
  }
];
const starterDeck = [
  ...[1, 1, 1, 2, 2, 3, 3, 4, 5].map(numberCard),
  ...["+", "+"].map(operatorCard),
  shieldCard(), burstCard()
];
const starterDeckVersion = 4;
const tutorialDeck = [
  ...[1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5].map(numberCard),
  ...["+", "+", "+"].map(operatorCard)
];

function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const other = Math.floor(random() * (i + 1));
    [list[i], list[other]] = [list[other], list[i]];
  }
  return list;
}

function parseFormula(cards, allowEffects = false) {
  const groups = [];
  let group = [];
  let next = "operand";
  for (const card of cards) {
    const implicitAddition = next === "operator" && card.kind === "number" && card.negative;
    if (next === "operand" || implicitAddition) {
      if (card.kind !== "number" && !(allowEffects && card.kind === "effect")) {
        return { issue: allowEffects ? "这里接数字牌或效果牌。" : "这里接一张数字牌。" };
      }
      if (implicitAddition) {
        groups.push(group);
        group = [];
      }
      if (group.length && (isResource(card.icon) || group.some(term => isResource(term.icon)))) {
        return { issue: "回能和摸牌用 + 连接。" };
      }
      if (card.kind === "effect" && group.some(term => term.kind === "effect")) {
        return { issue: "每段乘积只能有一张效果牌。多张效果牌可以用 + 连接。" };
      }
      group.push(card);
      next = "operator";
    } else if (card.kind === "operator" && (card.value === "+" || card.value === "*")) {
      if (card.value === "+") {
        groups.push(group);
        group = [];
      } else if (group.some(term => isResource(term.icon))) {
        return { issue: "回能和摸牌用 + 连接。" };
      }
      next = "operand";
    } else {
      return { issue: "这里接 +、× 或负数牌。" };
    }
  }
  if (group.length) groups.push(group);
  return { groups, next };
}

function evaluate(cards) {
  const { groups, next } = parseFormula(cards);
  if (next !== "operator") return null;
  return groups.reduce((sum, group) => sum + group.reduce((product, card) => product * card.value, 1), 0);
}

function signedNumber(cards) {
  return cards.length === 1 && cards[0]?.kind === "number" ? cards[0].value : null;
}

function parseEffects(cards) {
  const split = cards.findIndex(card => card.value === ";");
  const formula = parseFormula(split < 0 ? cards : cards.slice(0, split), true);
  if (formula.issue) return formula;
  if (split < 0) return { ...formula, batches: 1 };
  if (formula.next !== "operator" || cards.slice(0, split).some(card => card.kind === "effect")) {
    return { issue: "「——」要接在完整的纯伤害算式后面。" };
  }
  const count = cards[split + 1];
  if (!count) return { ...formula, next: "count", batches: 1 };
  if (cards.length > split + 2) return { issue: "「——」后只放一个次数。" };
  if (count.kind !== "number" || !Number.isSafeInteger(count.value) || count.value <= 0) {
    return { issue: "「——」后放一个正整数作为次数。" };
  }
  return { ...formula, next: "finished", batches: count.value };
}

function evaluateEffects(cards, formula = parseEffects(cards)) {
  const { groups = [], batches = 1 } = formula;
  let damage = 0, shieldAmount = 0, manaGain = 0, drawGain = 0;
  const summons = new Map();
  let attacking = cards.length === 0;
  for (const group of groups) {
    const effect = group.find(card => card.kind === "effect");
    const multiplier = group.reduce((product, card) => card.kind === "number" ? product * card.value : product, 1);
    if (!effect) {
      damage += multiplier;
      attacking = true;
      continue;
    }
    const amount = effect.amount * Math.max(0, multiplier);
    if (effect.icon === "damage") {
      damage += amount;
      attacking = true;
    } else if (effect.icon === "block") shieldAmount += amount;
    else if (effect.icon === "mana") manaGain += amount;
    else if (effect.icon === "draw") drawGain += amount;
    if (multiplier > 0 && effect.charges) {
      const { icon, radius } = effect;
      const charges = (summons.get(icon)?.charges ?? 0) + effect.charges;
      summons.set(icon, { icon, radius, amount: effect.amount, charges });
    }
  }
  return { attacking, shieldAmount, manaGain, drawGain, summons: [...summons.values()], batches,
    damagePerHit: Math.ceil(Math.max(0, damage) / batches) };
}

function cardWithSign(card, sign) {
  if (!card || !sign) return card;
  return { ...card, value: -card.value, label: "−" + card.label, cost: card.cost + sign.cost, negative: true,
    detail: "负数 · 接在算式后相加，右键拆开" };
}

const keyAt = (x, y) => x + "," + y;
const blankBuilder = (signs = {}) => ({ range: [], effect: [], signs });
const blankPoint = () => ({ x: [], y: [], functionId: null });
const sameSlot = (a, b) => a && b && a.zone === b.zone && a.index === b.index;

function cardSlot(builder, id) {
  if (builder.effect.includes(id)) return { zone: "effect" };
  for (const [index, point] of builder.range.entries()) {
    if (point.functionId === id) return { zone: "shape", index };
    if (point.x.includes(id)) return { zone: "x", index };
    if (point.y.includes(id)) return { zone: "y", index };
  }
  return null;
}

function removeToken(tokens, id, read, parse) {
  const index = tokens.indexOf(id);
  const omit = (start, length) => [...tokens.slice(0, start), ...tokens.slice(start + length)];
  const before = read(tokens[index - 1]);
  const after = read(tokens[index + 1]);
  const removed = read(id);
  const candidates = [];
  if (removed.kind === "operator") {
    let end = Math.min(tokens.length, index + 2);
    if (removed.value === "+") {
      while (read(tokens[end])?.value === "*") end = Math.min(tokens.length, end + 2);
    }
    candidates.push(omit(index, end - index));
  }
  candidates.push(omit(index, 1));
  if (before?.value === "+" && after?.value === "*") candidates.push(omit(index, 2));
  if (index > 0) candidates.push(omit(index - 1, 2));
  if (index < tokens.length - 1) candidates.push(omit(index, 2));
  const valid = candidates.map(candidate => ({ candidate, ...parse(candidate.map(read)) })).filter(result => !result.issue);
  const complete = valid.find(({ candidate, next }) => !candidate.length || next === "operator" || next === "finished");
  const kept = (complete ?? valid[0])?.candidate ?? tokens.slice(0, index);
  tokens.splice(0, tokens.length, ...kept);
}

function moveCard(builder, card, destination, hand) {
  const byId = new Map(hand.map(entry => [entry.id, entry]));
  const read = id => cardWithSign(byId.get(id), byId.get(builder.signs[id]));
  if (destination.zone === "split") {
    if (!Object.hasOwn(builder.signs, card.id)) return { builder, slot: { zone: "hand" } };
    const signs = { ...builder.signs };
    delete signs[card.id];
    const source = cardSlot(builder, card.id);
    const terms = source?.zone === "effect" ? builder.effect : source && builder.range[source.index]?.[source.zone];
    const parse = source?.zone === "effect" ? parseEffects : parseFormula;
    const breaksExpression = terms && parse(terms.map(id => id === card.id ? card : read(id))).issue;
    const draft = breaksExpression ? moveCard(builder, card, { zone: "hand" }, hand) : { builder, slot: source ?? { zone: "hand" } };
    return { ...draft, builder: { ...draft.builder, signs } };
  }
  if (card.value === "-") {
    const number = byId.get(destination.numberId);
    if (destination.zone !== "sign" || number?.kind !== "number" || Object.hasOwn(builder.signs, number.id) ||
      Object.values(builder.signs).includes(card.id)) return { issue: "把减号拖到一张未取负的数字牌上。" };
    const slot = cardSlot(builder, number.id) ?? { zone: "hand" };
    if (slot.zone === "effect") {
      const { issue } = parseEffects(builder.effect.map(id => id === number.id ? cardWithSign(number, card) : read(id)));
      if (issue) return { issue };
    }
    const signs = { ...builder.signs, [number.id]: card.id };
    return { builder: { ...builder, signs }, slot };
  }
  card = read(card.id);
  if (card.kind === "function" && (destination.zone === "x" || destination.zone === "y")) {
    destination = { ...destination, zone: "shape" };
  }
  const source = cardSlot(builder, card.id);
  if (sameSlot(source, destination)) return { builder, slot: destination };
  if (!source && destination.zone === "hand") return { builder, slot: { zone: "new" } };
  const next = structuredClone(builder);
  const point = next.range[destination.index];
  if (source) {
    if (source.zone === "shape") next.range[source.index].functionId = null;
    else if (source.zone === "effect") removeToken(next.effect, card.id, read, parseEffects);
    else {
      const tokens = next.range[source.index][source.zone];
      removeToken(tokens, card.id, read, parseFormula);
    }
  }

  let slot = destination;
  if (destination.zone === "effect") {
    const { issue } = parseEffects([...next.effect.map(read), card]);
    if (issue) return { issue };
    next.effect.push(card.id);
  } else if (destination.zone === "new") {
    if (card.kind !== "number" && card.kind !== "function") return { issue: "先放数字或函数牌。" };
    const row = blankPoint();
    if (card.kind === "function") {
      row.functionId = card.id;
      slot = { zone: "x", index: next.range.length };
    } else row.x.push(card.id);
    next.range.push(row);
  } else if (destination.zone === "shape") {
    if (!point || card.kind !== "function") return { issue: "这里放 sin 或 cos 牌。" };
    if (isWave(card.value) && [point.x, point.y].some(tokens => tokens.length && signedNumber(tokens.map(read)) === null)) {
      return { issue: "频率和振幅各收一个数字。" };
    }
    point.functionId = card.id;
    slot = { ...destination, zone: isWave(card.value) && point.x.length && !point.y.length ? "y" : "x" };
  } else if (destination.zone !== "hand") {
    const tokens = point?.[destination.zone];
    if (!tokens) return { issue: "请选一个空位。" };
    const wave = isWave(byId.get(point.functionId)?.value);
    if (wave && (tokens.length || card.kind !== "number")) return { issue: "频率和振幅各收一个数字。" };
    const { issue } = parseFormula([...tokens.map(read), card]);
    if (issue) return { issue };
    tokens.push(card.id);
    if (wave && destination.zone === "x" && !point.y.length) slot = { ...slot, zone: "y" };
  }
  next.range = next.range.filter(row => row.x.length || row.y.length || row.functionId !== null);
  if (point) slot = { ...slot, index: next.range.indexOf(point) };
  if (slot.zone === "hand" || slot.index === -1) slot = { zone: "new" };
  return { builder: next, slot };
}

function makeWave(form, frequency, amplitude) {
  const wave = form === "sin" ? Math.sin : Math.cos;
  const valueAt = x => amplitude * wave(2 * Math.PI * frequency * x / wavePeriod);
  const samplesPerUnit = Math.max(8, 4 * Math.abs(frequency));
  const path = Array.from({ length: 2 * waveReach * samplesPerUnit + 1 }, (_, index) => {
    const x = index / samplesPerUnit - waveReach;
    return [x, valueAt(x)];
  });
  const points = Array.from({ length: 2 * waveReach + 1 }, (_, index) => {
    const x = index - waveReach;
    return [x, Math.round(valueAt(x))];
  });
  return { form, path, points, samplesPerUnit };
}

function pointOnSegment(x, y, [ax, ay], [bx, by]) {
  return sideOf(x, y, [ax, ay], [bx, by]) === 0n &&
    x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && y >= Math.min(ay, by) && y <= Math.max(ay, by);
}

function sideOf(x, y, [ax, ay], [bx, by]) {
  return (BigInt(x) - BigInt(ax)) * (BigInt(by) - BigInt(ay)) -
    (BigInt(y) - BigInt(ay)) * (BigInt(bx) - BigInt(ax));
}

function offsetFromEdge(x, y, start, end) {
  if (Number.isSafeInteger(x) && Number.isSafeInteger(y)) return Number(sideOf(x, y, start, end));
  return (x - start[0]) * (end[1] - start[1]) - (y - start[1]) * (end[0] - start[0]);
}

function segmentProgress([x, y], [[ax, ay], [bx, by]]) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
}

function segmentDistance([x, y], [start, end]) {
  const [ax, ay] = start;
  const [bx, by] = end;
  if (ax === bx && ay === by) return Math.hypot(x - ax, y - ay);
  const progress = segmentProgress([x, y], [start, end]);
  return Math.hypot(x - (ax + (bx - ax) * progress), y - (ay + (by - ay) * progress));
}

function blastHits({ at, radius }, [x, y]) {
  return Math.hypot(x - at[0], y - at[1]) <= radius + 1e-9;
}

function geometryHitsEnemy(geometry, at) {
  const { form, path, points, samplesPerUnit } = geometry;
  if (form === "point") return keyAt(...path[0]) === keyAt(...at);
  if (form === "polygon" && points.some(point => keyAt(...point) === keyAt(...at))) return true;
  const from = samplesPerUnit ? Math.max(0, Math.floor((at[0] - enemyHitRadius + waveReach) * samplesPerUnit)) : 0;
  const to = samplesPerUnit ? Math.min(path.length - 1, Math.ceil((at[0] + enemyHitRadius + waveReach) * samplesPerUnit)) : path.length - 1;
  for (let index = from; index < to; index += 1) {
    if (segmentDistance(at, [path[index], path[index + 1]]) <= enemyHitRadius + 1e-9) return true;
  }
  return false;
}

function connectPoints(vertices, targets = []) {
  const closed = vertices.length > 2;
  const path = closed ? [...vertices, vertices[0]] : vertices;
  const edges = path.slice(1).map((end, index) => [path[index], end]);
  const contains = ([x, y]) => {
    if (!closed) {
      return Number.isSafeInteger(x) && Number.isSafeInteger(y) ? pointOnSegment(x, y, ...path) :
        segmentDistance([x, y], path) <= 1e-9;
    }
    if (edges.some(([start, end]) => {
      const [ax, ay] = start, [bx, by] = end;
      return Math.abs(offsetFromEdge(x, y, start, end)) < 1e-9 &&
        x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && y >= Math.min(ay, by) && y <= Math.max(ay, by);
    })) return true;
    const crossings = edges.filter(([start, end]) => {
      const ay = start[1], by = end[1];
      if ((ay > y) === (by > y)) return false;
      const side = offsetFromEdge(x, y, start, end);
      return by > ay ? side < 0 : side > 0;
    });
    return crossings.length % 2 === 1;
  };
  const xs = vertices.map(([x]) => x), ys = vertices.map(([, y]) => y);
  const left = Math.min(...xs), right = Math.max(...xs), bottom = Math.min(...ys), top = Math.max(...ys);
  const sparse = (right - left + 1) * (top - bottom + 1) > 256;
  const candidates = new Map(vertices.map(point => [keyAt(...point), point]));
  for (const point of targets) candidates.set(keyAt(...point), point);
  if (!sparse) {
    for (let x = left; x <= right; x += 1) {
      for (let y = bottom; y <= top; y += 1) candidates.set(keyAt(x, y), [x, y]);
    }
  }
  return { form: closed ? "polygon" : "line", path, points: [...candidates.values()].filter(contains), sparse };
}

function areaCenter(vertices) {
  const [originX, originY] = vertices[0];
  const local = vertices.map(([x, y]) => [x - originX, y - originY]);
  let area = 0, xMoment = 0, yMoment = 0;
  for (const [index, [x, y]] of local.entries()) {
    const [nx, ny] = local[(index + 1) % local.length];
    const cross = x * ny - nx * y;
    area += cross;
    xMoment += (x + nx) * cross;
    yMoment += (y + ny) * cross;
  }
  const mean = axis => local.reduce((sum, point) => sum + point[axis], 0) / local.length;
  return [originX + (area ? xMoment / (3 * area) : mean(0)), originY + (area ? yMoment / (3 * area) : mean(1))];
}

function findSummonPoint(geometries, anchors, occupied) {
  const center = anchors.length ? areaCenter(anchors) : geometries[0]?.points[waveReach];
  if (!center) return null;
  const candidates = geometries.flatMap(geometry => geometry.points);
  if (anchors.length > 1) {
    const [x, y] = center;
    const local = [center];
    for (let dx = -2; dx <= 2; dx += 1) {
      for (let dy = -2; dy <= 2; dy += 1) local.push([Math.round(x) + dx, Math.round(y) + dy]);
    }
    candidates.push(...connectPoints(anchors, local).points);
  }
  const distance = at => Math.hypot(at[0] - center[0], at[1] - center[1]);
  return candidates.filter(at => !occupied.has(keyAt(...at)))
    .sort((a, b) => distance(a) - distance(b) || a[0] - b[0] || a[1] - b[1])[0] ?? null;
}

class Expedition {
  constructor(random = Math.random) {
    this.random = random;
    this.health = this.maxHealth = 28;
    this.maxMana = startingMana;
    this.drawPerTurn = 5;
    this.extraOpeningCards = 0;
    this.openingBlock = 0;
    this.playerAt = [0, 0];
    this.setStarterDeck();
    this.casts = 0;
    this.totalDamage = 0;
    this.turns = 1;
    this.seenCardGuides = [];
    this.load(0);
  }

  load(index, encounter = encounters[index], boss = index === 2) {
    this.index = index;
    this.encounter = encounter;
    this.boss = boss;
    const mirror = index === 2 && this.random() < .5 ? -1 : 1;
    this.enemies = this.encounter.enemies.map((foe, id) => ({
      ...foe, id, maxHp: foe.hp, block: foe.initialBlock ?? 0, positions: foe.positions.map(([x, y]) => [x * mirror, y])
    }));
    this.nodes = this.encounter.nodes.map(([x, y, type]) => ({ x: x * mirror, y, type, used: false }));
    this.summons = [];
    this.block = this.openingBlock;
    this.mana = this.maxMana;
    this.hand = [];
    this.discard = [];
    this.exhausted = [];
    const battleDeck = index === 0 ? tutorialDeck.map((card, index) => ({ ...card, id: -index - 1 })) : [...this.deck];
    this.drawPile = shuffle(battleDeck, this.random);
    if (index === 0) {
      for (const value of tutorialOpening) this.draw(1, card => card.kind === "number" && card.value === value);
    } else this.draw(openingHand + this.extraOpeningCards);
    this.phase = "battle";
    this.round = 1;
  }

  setStarterDeck() {
    this.deck = starterDeck.map((card, id) => ({ ...card, id }));
    this.deckRules = starterDeckVersion;
    this.nextCardId = this.deck.length;
  }

  draw(count, match = () => true) {
    let drawn = 0;
    while (drawn < count && this.hand.length < handLimit) {
      let index = this.drawPile.findLastIndex(match);
      if (index < 0 && this.discard.some(match)) {
        this.drawPile.unshift(...shuffle(this.discard, this.random));
        this.discard = [];
        index = this.drawPile.findLastIndex(match);
      }
      if (index < 0) break;
      this.hand.push(...this.drawPile.splice(index, 1));
      drawn += 1;
    }
    return drawn;
  }

  stateOf(foe) {
    const turn = this.round - 1;
    const at = foe.positions[turn % foe.positions.length];
    const next = foe.positions[this.round % foe.positions.length];
    const distance = Math.abs(at[0] - this.playerAt[0]) + Math.abs(at[1] - this.playerAt[1]);
    const inRange = foe.role !== "melee" || distance <= 1;
    return {
      ...foe, at, next,
      moveDistance: Math.hypot(next[0] - at[0], next[1] - at[1]),
      attack: inRange ? foe.attacks[turn % foe.attacks.length] : 0,
      guard: foe.guards && (!foe.guardAllies || this.enemies.some(ally => ally.id !== foe.id && ally.hp > 0)) ?
        foe.guards[turn % foe.guards.length] : 0,
      charging: foe.style === "ink" && !foe.attacks[turn % foe.attacks.length]
    };
  }

  activeEnemies() {
    return this.enemies.filter(foe => foe.hp > 0).map(foe => this.stateOf(foe));
  }

  incoming() {
    return this.activeEnemies().reduce((amount, foe) => amount + foe.attack, 0);
  }

  inspect(builder) {
    const { effect, range, signs } = builder;
    const byId = new Map(this.hand.map(card => [card.id, card]));
    const terms = [...range.flatMap(point => [...point.x, ...point.y, ...(point.functionId === null ? [] : [point.functionId])]), ...effect];
    const ids = terms.flatMap(id => Object.hasOwn(signs, id) ? [id, signs[id]] : [id]);
    const read = entries => entries.map(id => cardWithSign(byId.get(id), byId.get(signs[id]))).filter(Boolean);
    const cards = ids.map(id => byId.get(id)).filter(Boolean);
    const effects = read(effect);
    const formula = parseEffects(effects);
    const { attacking, shieldAmount, manaGain, drawGain, summons: summonEffects, batches, damagePerHit } = evaluateEffects(effects, formula);
    const summonPlans = summonEffects.filter(effect => range.length || !isResource(effect.icon));
    const enemies = this.activeEnemies();
    const targets = [this.playerAt, ...enemies.map(foe => foe.at), ...this.nodes.filter(node => !node.used).map(node => [node.x, node.y]),
      ...this.summons.map(point => point.at)];
    const coordinates = range.map(point => {
      const shape = byId.get(point.functionId);
      const form = shape?.kind === "function" ? shape.value : "point";
      if (isWave(form)) {
        const frequency = signedNumber(read(point.x));
        const amplitude = signedNumber(read(point.y));
        return { form, x: 0, y: 0, frequency, amplitude, complete: frequency !== null && amplitude !== null };
      }
      const x = point.x.length ? evaluate(read(point.x)) : 0;
      const y = point.y.length ? evaluate(read(point.y)) : 0;
      const complete = (point.x.length || point.y.length) && x !== null && y !== null && (!shape || shape.kind === "function");
      return { form, x, y, complete: Boolean(complete) };
    });
    const exact = point => Number.isSafeInteger(point.x) && Number.isSafeInteger(point.y);
    const vertices = new Map();
    const geometries = [];
    for (const point of coordinates.filter(point => point.complete && exact(point))) {
      const { form, x, y } = point;
      if (isWave(form)) {
        geometries.push(makeWave(form, point.frequency, point.amplitude));
        continue;
      }
      const at = [x, y];
      const key = keyAt(x, y);
      if (vertices.has(key)) geometries.push({ form: "point", path: [at], points: [at] });
      else vertices.set(key, at);
    }
    const anchors = [...vertices.values()];
    if (anchors.length === 1) geometries.unshift({ form: "point", path: anchors, points: anchors });
    if (anchors.length > 1) geometries.unshift(connectPoints(anchors, targets));
    const coverage = new Map();
    for (const geometry of geometries) {
      for (const [x, y] of geometry.points) {
        const key = keyAt(x, y);
        coverage.set(key, (coverage.get(key) ?? 0) + 1);
      }
    }
    const points = [...coverage.keys()].map(key => key.split(",").map(Number));
    const enemyGeometries = new Map(enemies.map(foe => [foe.id, geometries.filter(geometry => geometryHitsEnemy(geometry, foe.at))]));
    const inRange = enemies.filter(foe => enemyGeometries.get(foe.id).length);
    const foes = attacking ? inRange : [];
    const baseCost = !effects.some(card => card.kind === "effect") && (range.length || effect.length) ? attackCost : 0;
    const cost = baseCost + cards.reduce((total, card) => total + card.cost, 0);
    const summonHits = attacking ? this.summons.filter(point => coverage.has(keyAt(...point.at))) : [];
    const blasts = summonHits.filter(point => point.icon === "damage");
    const summons = [];
    for (const effect of summonPlans) {
      const occupied = new Set(summons.map(point => keyAt(...point.at)));
      for (const point of this.summons) {
        if (effect.icon === "block" || point.charges > 1 || !summonHits.includes(point)) occupied.add(keyAt(...point.at));
      }
      if (effect.icon === "block") {
        occupied.add(keyAt(...this.playerAt));
        for (const foe of enemies) occupied.add(keyAt(...foe.at));
      }
      const at = findSummonPoint(geometries, anchors, occupied);
      if (!at) continue;
      const amount = effect.icon === "block" ? (Math.hypot(...at) >= shieldRadius ? 4 : 2) : effect.amount;
      summons.push({ ...effect, at, amount });
    }
    let shapeBlock = 0;
    for (const geometry of geometries) {
      if (!isWave(geometry.form)) continue;
      const hitCount = foes.filter(foe => enemyGeometries.get(foe.id).includes(geometry)).length;
      if (hitCount >= 2) shapeBlock += 2;
    }
    const hits = [];
    for (const target of enemies) {
      let hp = target.hp;
      let block = target.block ?? 0;
      const strike = (amount, batch, blast) => {
        const absorbed = Math.min(block, amount);
        block -= absorbed;
        const damage = Math.min(amount - absorbed, hp);
        hp -= damage;
        hits.push({ batch, target, damage, absorbed, defeated: hp === 0, blast });
      };
      const directHits = attacking ? enemyGeometries.get(target.id).length * batches : 0;
      for (let batch = 0; damagePerHit && batch < directHits && hp; batch += 1) strike(damagePerHit, batch);
      for (const blast of blasts) {
        if (hp && blastHits(blast, target.at)) {
          strike(blast.amount, 0, blast);
        }
      }
    }
    let remainingDraw = Math.max(0, Math.min(handLimit - this.hand.length + cards.length, this.drawPile.length + this.discard.length));
    const reserveDraw = (requested) => {
      const amount = Math.min(remainingDraw, requested);
      remainingDraw -= amount;
      return amount;
    };
    const selfDraw = reserveDraw(drawGain);
    const defeated = new Set(hits.filter(hit => hit.defeated).map(hit => hit.target.id));
    const shieldTargets = shieldAmount ? inRange.filter(foe => !defeated.has(foe.id)) : [];
    const selfShield = (!range.length || coverage.has(keyAt(...this.playerAt))) ? shieldAmount : 0;
    const nodeEffects = this.nodes.filter(node => attacking && !node.used && coverage.has(keyAt(node.x, node.y))).map(node => {
      const amount = node.type === "block" ? 2 : node.type === "mana" ? 1 : reserveDraw(1);
      return { node, amount };
    });
    const summonGains = summonHits.filter(point => point.icon !== "damage")
      .map(point => ({ point, amount: point.icon === "draw" ? reserveDraw(point.amount) : point.amount }));
    const mana = manaGain + nodeEffects.reduce((sum, { node, amount }) => node.type === "mana" ? sum + amount : sum, 0) +
      summonGains.reduce((sum, { point, amount }) => point.icon === "mana" ? sum + amount : sum, 0);
    const draw = selfDraw + nodeEffects.reduce((sum, { node, amount }) => node.type === "draw" ? sum + amount : sum, 0) +
      summonGains.reduce((sum, { point, amount }) => point.icon === "draw" ? sum + amount : sum, 0);
    const block = shapeBlock + selfShield + summonHits.reduce((sum, point) => sum + (point.icon === "block" ? point.amount : 0), 0) +
      nodeEffects.reduce((sum, { node, amount }) => node.type === "block" ? sum + amount : sum, 0);
    const incomingAfterCast = enemies.reduce((sum, foe) => defeated.has(foe.id) ? sum : sum + foe.attack, 0);

    let issue = "";
    if (this.phase !== "battle") issue = "战斗已结束。";
    else if (ids.length !== cards.length || new Set(ids).size !== ids.length) issue = "每张手牌只能使用一次。";
    else if (formula.issue) issue = formula.issue;
    else if (effects.length && formula.next === "operand") issue = "在运算符后填入数字或效果牌。";
    else if (formula.next === "count") issue = "在「——」后填入攻击次数。";
    else if ((attacking || summonPlans.length) && !range.length) issue = "先填写范围。";
    else if (coordinates.some(point => isWave(point.form) && !point.complete)) issue = "给频率 f 和振幅 A 各填一个数字。";
    else if (coordinates.some(point => !point.complete)) issue = "补全范围中的算式，每个点至少放一个数字。";
    else if (coordinates.some(point => !exact(point))) issue = "坐标太大，超出了整数的计算精度。";
    else if (!Number.isSafeInteger(damagePerHit) || !Number.isSafeInteger(shieldAmount)) issue = "效果数值太大，超出了整数的计算精度。";
    else if (summons.length < summonPlans.length) issue = "范围内需要一个空位。";
    else if (cost > this.mana) issue = "当前法力不足。";
    return { points, coverage, geometries, attacking, shieldAmount, selfShield, shieldTargets, summons,
      summonHits, summonGains, blasts, damagePerHit, batches, cost, cards, foes, hits, nodeEffects, shapeBlock, block,
      selfDraw, selfMana: manaGain, draw, mana, incomingAfterCast, issue };
  }

  cast(builder) {
    const spell = this.inspect(builder);
    if (spell.issue) return null;
    this.mana -= spell.cost;
    this.mana += spell.mana;
    this.summons.push(...spell.summons);
    const spent = new Set(spell.cards.map(card => card.id));
    this.hand = this.hand.filter(card => !spent.has(card.id));
    for (const hit of spell.hits) {
      const enemy = this.enemies[hit.target.id];
      enemy.hp -= hit.damage;
      enemy.block = (enemy.block ?? 0) - hit.absorbed;
      this.totalDamage += hit.damage;
    }
    for (const target of spell.shieldTargets) {
      const enemy = this.enemies[target.id];
      enemy.block = (enemy.block ?? 0) + spell.shieldAmount;
    }
    this.casts += 1;
    for (const point of spell.summonHits) point.charges -= 1;
    this.summons = this.summons.filter(point => point.charges > 0);
    for (const { node, amount } of spell.nodeEffects) if (amount) node.used = true;
    const draw = this.draw(spell.draw);
    this.block += spell.block;
    // Only cards in the draw and discard piles before casting can be drawn.
    for (const card of spell.cards) {
      if (card.exhaust) this.exhausted.push(card);
      else this.discard.push(card);
    }
    if (!this.activeEnemies().length) this.phase = this.boss ? "win" : "reward";
    return { ...spell, draw };
  }

  endTurn(lessonCards = [], drawCount = lessonCards.length || this.drawPerTurn) {
    if (this.phase !== "battle") return null;
    const enemies = this.activeEnemies();
    const attacks = enemies.filter(foe => foe.attack);
    const incoming = attacks.reduce((amount, foe) => amount + foe.attack, 0);
    const damage = Math.max(0, incoming - this.block);
    this.health = Math.max(0, this.health - damage);
    if (!this.health) {
      this.phase = "loss";
      return { damage, drawn: 0, attacks };
    }
    this.round += 1;
    this.turns += 1;
    this.mana = this.maxMana;
    this.block = 0;
    for (const foe of this.enemies) foe.block = 0;
    for (const foe of enemies.filter(foe => foe.guard)) {
      if (foe.guardAllies) {
        for (const ally of enemies) if (ally.id !== foe.id) this.enemies[ally.id].block += foe.guard;
      } else this.enemies[foe.id].block += foe.guard;
    }
    const drawLimit = Math.min(drawCount, handLimit - this.hand.length);
    let drawn = 0;
    for (const value of lessonCards) {
      if (drawn === drawLimit) break;
      drawn += this.draw(1, card => card.value === value);
    }
    drawn += this.draw(Math.max(0, drawLimit - drawn - minimumTurnNumbers));
    const missingNumbers = Math.max(0, minimumTurnNumbers - this.hand.filter(card => card.kind === "number").length);
    drawn += this.draw(Math.min(drawLimit - drawn, missingNumbers), card => card.kind === "number");
    drawn += this.draw(drawLimit - drawn);
    return { damage, drawn, attacks };
  }

  addCard(card) {
    this.deck.push({ ...card, id: this.nextCardId++ });
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }
}
