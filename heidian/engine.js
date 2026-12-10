// 黑店铁板烧 · 上菜版（成席实验）：规则引擎。在上菜版的基础上加了两样：
//   成席（boardLines / setPattern / scoreBoard）：菜板的每一行、每一列按类别组合给倍率；
//   倒掉（discardCard）：每桌可以换几次牌。
//   冷库培养（previewStashGrowth / steepOf / catOfInst）：引子让冷库里挨着它的食材串味（换类别 + 小本事）；
//     菜谱（state.setLevels）让某种菜式的席面永久变高。黑市都有卖。
// 其余（背包 / 冷库 / 节点）和 serve/ 相同。名望、势力好感、放走、闲聊在 12-09 拿掉了（局外先只留养成）。

window.GS_ENGINE = (() => {
  const {
    BACKPACK_MAX_W,
    BACKPACK_MAX_H,
    GRIDDLE_SIZE,
    ITEM_DEFS,
    ENEMIES,
    TASTE_TAGS,
    TABLE_COUNT,
    TABLES_PER_DAY,
    GLUTTON_TABLES,
    STOCK_POOL,
    STOCK_LINES,
    STOCK_EXTRA,
    GROWTH,
    ECON,
    SHOP,
    LINE_OF,
    EVENTS,
    SERVE,
    SETS,
    CATS,
    STARTER_ORDER,
    FUSIONS,
    RULES,
    RULE_SLOTS,
    nextUid,
    createInitialUnlockedMask,
    getDeckTier,
  } = window.GS_DATA;
  // 店规：state.rules = [{ uid, id, n }]（n：老字号这种会涨的牌涨了几次）
  const hasRule = (state, id) => Boolean(state && state.rules && state.rules.some((r) => r.id === id));
  const ruleIds = (state) => (state && state.rules ? state.rules.map((r) => r.id) : []);

  const HAND_CAP = 8;
  const WASH_COST = 1;

  const DIRS = [
    { dx: 0, dy: -1, name: '上' },
    { dx: 1, dy: 0, name: '右' },
    { dx: 0, dy: 1, name: '下' },
    { dx: -1, dy: 0, name: '左' },
  ];

  function getItemShape(inst) {
    if (inst.customShape) return inst.customShape;
    if (inst.shrunk) return [[1]];
    return ITEM_DEFS[inst.defId]?.shape || [[1]];
  }

  function rotateShape(shape, rot = 0) {
    let cur = shape.map((r) => [...r]);
    const steps = ((rot % 4) + 4) % 4;
    for (let s = 0; s < steps; s++) {
      const rows = cur.length;
      const cols = cur[0].length;
      const nxt = Array.from({ length: cols }, () => Array(rows).fill(0));
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          nxt[x][rows - 1 - y] = cur[y][x];
        }
      }
      cur = nxt;
    }
    return cur;
  }

  function getCells(shape, x, y, rot = 0) {
    const r = rotateShape(shape, rot);
    const out = [];
    for (let dy = 0; dy < r.length; dy++) {
      for (let dx = 0; dx < r[0].length; dx++) {
        if (r[dy][dx]) out.push({ x: x + dx, y: y + dy });
      }
    }
    return out;
  }

  function canPlaceInBackpack(bpItems, unlockedMask, shape, x, y, rot, ignoreUid = null) {
    const cells = getCells(shape, x, y, rot);
    for (const c of cells) {
      if (c.x < 0 || c.y < 0 || c.x >= BACKPACK_MAX_W || c.y >= BACKPACK_MAX_H) return false;
      if (!unlockedMask.has(`${c.x},${c.y}`)) return false;
    }
    const occ = new Set();
    for (const it of bpItems) {
      if (it.uid === ignoreUid) continue;
      for (const c of getCells(getItemShape(it), it.x, it.y, it.rotation)) {
        occ.add(`${c.x},${c.y}`);
      }
    }
    for (const c of cells) {
      if (occ.has(`${c.x},${c.y}`)) return false;
    }
    return true;
  }

  function findFreeInBackpack(bpItems, unlockedMask, shape, preferredRot = 0) {
    for (let r = 0; r < 4; r++) {
      const rot = (preferredRot + r) % 4;
      for (let y = 0; y < BACKPACK_MAX_H; y++) {
        for (let x = 0; x < BACKPACK_MAX_W; x++) {
          if (canPlaceInBackpack(bpItems, unlockedMask, shape, x, y, rot)) {
            return { x, y, rotation: rot };
          }
        }
      }
    }
    return null;
  }

  // BFS Spice -> Conduit -> Ingredient enchantment computation!
  function computeBackpackEnchantments(bpItems) {
    const cellToItem = new Map();
    const conduitCells = new Map();
    const spices = [];

    for (const it of bpItems) {
      const def = ITEM_DEFS[it.defId];
      if (!def) continue;
      const cells = getCells(getItemShape(it), it.x, it.y, it.rotation);
      for (const c of cells) {
        const key = `${c.x},${c.y}`;
        cellToItem.set(key, it);
        if (def.kind === 'conduit') conduitCells.set(key, c);
      }
      if (def.kind === 'spice') {
        spices.push({ item: it, def, cells });
      }
    }

    // itemUid -> { burn: number, salt: number, garlic: number }
    const enchMap = new Map();
    const poweredConduits = new Set();

    const addEnch = (uid, key) => {
      if (!enchMap.has(uid)) enchMap.set(uid, { burn: 0, salt: 0, garlic: 0 });
      enchMap.get(uid)[key] += 1;
    };

    for (const sp of spices) {
      const visitedConduits = new Set();
      const touchedIngredients = new Set();
      const queue = [...sp.cells];

      while (queue.length > 0) {
        const cur = queue.shift();
        for (const d of DIRS) {
          const nx = cur.x + d.dx;
          const ny = cur.y + d.dy;
          const nKey = `${nx},${ny}`;
          if (conduitCells.has(nKey) && !visitedConduits.has(nKey)) {
            visitedConduits.add(nKey);
            poweredConduits.add(nKey);
            queue.push({ x: nx, y: ny });
          }
          const neighbor = cellToItem.get(nKey);
          if (neighbor && ITEM_DEFS[neighbor.defId]?.kind === 'ingredient') {
            touchedIngredients.add(neighbor.uid);
          }
        }
      }

      for (const ingUid of touchedIngredients) {
        addEnch(ingUid, sp.def.enchantKey);
      }
    }

    return { enchMap, poweredConduits };
  }

  const STASH_W = 8;
  const STASH_H = 6; // 第 15 轮：4 → 6（开局冷库太挤）

  // 冷库 (cold store): a free 8x4 grid. Any item fits on any cell. It is the out-of-battle growth
  // area: see ageStash() (every ingredient left here ages once per table) and the 器具
  // (kind 'gear': items whose surrounding ring gets an extra effect, see gearRing).
  // (defId is unused but kept in the signature so callers stay simple.)

  // The growth flags an item / card / griddle instance carries, copied as one block.
  function growthFlags(src) {
    return {
      aged: src.aged || 0,
      chilled: Boolean(src.chilled),
      smoked: Boolean(src.smoked),
      fermented: Boolean(src.fermented),
      steeped: src.steeped || null, // 在冷库里跟哪个引子串过味（引子的 id）
      freshUp: src.freshUp || 0, // 越卖越鲜（第 8 轮）：快上过几次，鲜永久提高
    };
  }
  // 串过味的话，引子给的那一组效果（{ cat, sat, grow, fresh, spicy }）
  function steepOf(src) {
    const def = src && src.steeped ? ITEM_DEFS[src.steeped] : null;
    return def && def.starter ? def.starter : null;
  }
  // 这件食材现在算哪一类：串过味的按引子，否则按食材本身（成席、爱吃 / 忌口都看这个）
  function catOfInst(src) {
    const s = steepOf(src);
    return s ? s.cat : catOf(src.defId);
  }

  // What those flags are worth. Single source for the engine and every UI number.
  function growthOf(src) {
    const aged = src.aged || 0;
    const def = ITEM_DEFS[src.defId];
    const cells = def ? getItemShape(src).reduce((n, row) => n + row.filter(Boolean).length, 0) : 1;
    const steep = steepOf(src) || {};
    return {
      dmg: aged * cells * GROWTH.aged.dmg + (src.smoked ? GROWTH.smoked.dmg : 0) + (src.chilled ? GROWTH.chilled.dmg || 0 : 0) + (steep.sat || 0), // 熟成：每格 +1；冰镇；串味的饱腹
      blk: src.chilled ? GROWTH.chilled.blk || 0 : 0,
      burn: src.smoked ? GROWTH.smoked.burn : 0,
      portions: src.fermented ? GROWTH.fermented.portions : 0,
    };
  }

  function getPortions(it) {
    const def = ITEM_DEFS[it.defId];
    if (def && def.kind === 'tool') return def.portions || 1; // 厨具：几张技能牌
    if (!def || def.kind !== 'ingredient') return 0;
    return Math.max(1, def.portions || 2) + growthOf(it).portions;
  }

  // ---------- 冷库器具 ----------
  const cellKey = (c) => `${c.x},${c.y}`;
  const isGear = (it) => ITEM_DEFS[it.defId]?.kind === 'gear';
  // 器具周围一圈：它占的每一格往外一圈（斜角也算），去掉它自己占的、出了冷库的
  function gearRing(g) {
    const own = getCells(getItemShape(g), g.x, g.y, g.rotation || 0);
    const ownSet = new Set(own.map(cellKey));
    const ring = new Map();
    for (const c of own) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const x = c.x + dx;
          const y = c.y + dy;
          const k = `${x},${y}`;
          if (x < 0 || y < 0 || x >= STASH_W || y >= STASH_H || ownSet.has(k)) continue;
          ring.set(k, { x, y });
        }
      }
    }
    return [...ring.values()];
  }
  // 罩着这件东西的器具（id，不重复）
  function gearsAround(state, it) {
    const mine = new Set(getCells(getItemShape(it), it.x, it.y, it.rotation || 0).map(cellKey));
    const ids = [];
    for (const g of state.stashItems) {
      if (g.uid === it.uid || !isGear(g) || ids.includes(g.defId)) continue;
      if (gearRing(g).some((c) => mine.has(cellKey(c)))) ids.push(g.defId);
    }
    return ids;
  }
  // 冷库每一格被哪些器具罩着：Map('x,y' -> [发育 key])，界面画范围用
  function gearAuras(state) {
    const out = new Map();
    for (const g of state.stashItems) {
      if (!isGear(g)) continue;
      const grow = ITEM_DEFS[g.defId].gear.grow;
      for (const c of gearRing(g)) {
        const k = cellKey(c);
        if (!out.has(k)) out.set(k, []);
        if (!out.get(k).includes(grow)) out.get(k).push(grow);
      }
    }
    return out;
  }

  // What one more table in the 冷库 would give this item, as keyword names (熟成 / 冰镇 / ...).
  // Pure: used by ageStash and by the tooltip preview so they never diverge.
  function previewStashGrowth(state, it) {
    const def = ITEM_DEFS[it.defId];
    if (!def || def.kind !== 'ingredient') return [];
    const gains = [];
    if ((it.aged || 0) < GROWTH.agedMax) gains.push({ key: 'aged', label: '熟成' });
    for (const id of gearsAround(state, it)) {
      const g = ITEM_DEFS[id].gear;
      if (!it[g.grow] && !gains.some((x) => x.key === g.grow)) gains.push({ key: g.grow, label: g.gain });
    }
    // 串味：挨着引子（上下左右，任何一格挨着都算），每件只串 1 次
    if (!it.steeped) {
      const near = startersTouching(state, it);
      if (near.length) {
        const id = near[0];
        gains.push({ key: 'steeped', value: id, label: `串味成${CATS[ITEM_DEFS[id].starter.cat].label}` });
      }
    }
    return gains;
  }
  // 冷库里挨着这件东西的引子（按 STARTER_ORDER 排好，没有就是空数组）
  function startersTouching(state, it) {
    const mine = getCells(getItemShape(it), it.x, it.y, it.rotation || 0);
    const found = new Set();
    for (const other of state.stashItems) {
      if (other.uid === it.uid || ITEM_DEFS[other.defId]?.kind !== 'starter') continue;
      const cells = getCells(getItemShape(other), other.x, other.y, other.rotation || 0);
      if (cells.some((c) => mine.some((m) => Math.abs(m.x - c.x) + Math.abs(m.y - c.y) === 1))) found.add(other.defId);
    }
    return STARTER_ORDER.filter((id) => found.has(id));
  }

  // ---------- 冷库合成 ----------
  const touching = (p, q) => {
    const a = getCells(getItemShape(p), p.x, p.y, p.rotation || 0);
    const b = getCells(getItemShape(q), q.x, q.y, q.rotation || 0);
    return a.some((m) => b.some((c) => Math.abs(m.x - c.x) + Math.abs(m.y - c.y) === 1));
  };
  const knowsFusion = (state, id) => (state.knownFusions || []).includes(id);
  // 过一桌会合成哪几道：[{ f, a, b }]。按 FUSIONS 的先后，每件东西只用一次。
  function fusionPlan(state) {
    const items = state.stashItems;
    const used = new Set();
    const plan = [];
    for (const f of FUSIONS) {
      if (!knowsFusion(state, f.id)) continue;
      for (const a of items) {
        if (a.defId !== f.a || used.has(a.uid)) continue;
        const b = items.find((x) => x.uid !== a.uid && x.defId === f.b && !used.has(x.uid) && touching(a, x));
        if (!b) continue;
        if (f.need && !items.some((s) => (s.defId === f.need || s.defId === 'starter_yeast') && (touching(s, a) || touching(s, b)))) continue;
        used.add(a.uid);
        used.add(b.uid);
        plan.push({ f, a, b });
      }
    }
    return plan;
  }
  // 这件东西过一桌会和谁合成（界面的提示和角标用）
  function fusionFor(state, it) {
    const p = fusionPlan(state).find((x) => x.a.uid === it.uid || x.b.uid === it.uid);
    return p ? { out: p.f.out, with: p.a.uid === it.uid ? p.b : p.a } : null;
  }
  // 照计划合成：两样拿走，新菜尽量放在原来的位置上（放不下就放冷库别处，再放不下这一道不合成）
  function applyFusions(state) {
    const made = [];
    for (const { f, a, b } of fusionPlan(state)) {
      const def = ITEM_DEFS[f.out];
      const others = state.stashItems.filter((x) => x.uid !== a.uid && x.uid !== b.uid);
      let spot = null;
      for (const anchor of [a, b]) {
        for (let rot = 0; rot < 4 && !spot; rot++) {
          if (canPlaceInStash(others, f.out, def.shape, anchor.x, anchor.y, rot).ok) spot = { x: anchor.x, y: anchor.y, rotation: rot };
        }
        if (spot) break;
      }
      if (!spot) spot = findFreeInStash(others, f.out, def.shape, 0);
      if (!spot) continue;
      const out = { uid: nextUid('fz'), defId: f.out, x: spot.x, y: spot.y, rotation: spot.rotation, fresh: true, fusedNow: true };
      state.stashItems = [...others, out];
      made.push(def.name);
    }
    return made;
  }

  // One table has passed: everything left in the 冷库 grows once. Returns the report that the
  // PREP screen shows ({ label, count } per kind of growth). 先合成，合成出来的新菜这一桌不再长别的。
  function ageStash(state) {
    const counts = new Map();
    for (const name of applyFusions(state)) counts.set(`合成${name}`, (counts.get(`合成${name}`) || 0) + 1);
    for (const it of state.stashItems) {
      if (it.fusedNow) {
        delete it.fusedNow;
        continue;
      }
      const gains = previewStashGrowth(state, it);
      it.fresh = gains.length > 0;
      for (const g of gains) {
        if (g.key === 'aged') it.aged = (it.aged || 0) + 1;
        else if (g.key === 'steeped') it.steeped = g.value;
        else it[g.key] = true;
        counts.set(g.label, (counts.get(g.label) || 0) + 1);
      }
    }
    state.stashReport = [...counts.entries()].map(([label, count]) => ({ label, count }));
    return state.stashReport;
  }

  // ---------- 背包格子块（照背包乱斗的包） ----------
  // state.bags = [{ uid, defId, x, y, rotation }]：放进背包的格子块。背包能放东西的格子 =
  // 箱底（BAG_BASE，挪不动）+ 每块格子块占的格子；state.unlockedMask 由 refreshBagMask 算出来。
  const BAG_BASE = createInitialUnlockedMask();
  const isBag = (defId) => ITEM_DEFS[defId]?.kind === 'bag';
  const bagCells = (bag) => getCells(getItemShape(bag), bag.x, bag.y, bag.rotation || 0);
  function refreshBagMask(state) {
    const m = new Set(BAG_BASE);
    for (const b of state.bags || []) for (const c of bagCells(b)) m.add(cellKey(c));
    state.unlockedMask = m;
    return m;
  }
  // 一块格子块能不能放在这里：在背包框里，不压箱底，不压别的格子块
  function canPlaceBag(state, shape, x, y, rot, ignoreUid = null) {
    const taken = new Set(BAG_BASE);
    for (const b of state.bags || []) if (b.uid !== ignoreUid) for (const c of bagCells(b)) taken.add(cellKey(c));
    return getCells(shape, x, y, rot).every(
      (c) => c.x >= 0 && c.y >= 0 && c.x < BACKPACK_MAX_W && c.y < BACKPACK_MAX_H && !taken.has(cellKey(c))
    );
  }
  // 压在这块格子块上的东西：inside 整件都在上面（挪的时候跟着走），across 只有一部分在上面（挡着不让挪）
  function itemsOnBag(state, bag) {
    const mine = new Set(bagCells(bag).map(cellKey));
    const inside = [];
    const across = [];
    for (const it of state.backpackItems) {
      const cells = getCells(getItemShape(it), it.x, it.y, it.rotation || 0);
      const n = cells.filter((c) => mine.has(cellKey(c))).length;
      if (n === cells.length) inside.push(it);
      else if (n) across.push(it);
    }
    return { inside, across };
  }
  // 在背包里挪一块格子块（上面整件放着的东西一起挪）。check = true 只检查不挪。
  function moveBag(state, uid, x, y, rot, check = false) {
    const bag = (state.bags || []).find((b) => b.uid === uid);
    if (!bag) return { ok: false, error: '找不到这块格子。' };
    const { inside, across } = itemsOnBag(state, bag);
    if (across.length) return { ok: false, error: `${ITEM_DEFS[across[0].defId].name}跨在两块格子上，先把它挪开。` };
    if (inside.length && rot % 4 !== (bag.rotation || 0) % 4) return { ok: false, error: '上面放着东西，不能转。' };
    if (!canPlaceBag(state, getItemShape(bag), x, y, rot, uid)) return { ok: false, error: '这里放不下。' };
    if (check) return { ok: true };
    const dx = x - bag.x;
    const dy = y - bag.y;
    for (const it of inside) {
      it.x += dx;
      it.y += dy;
    }
    Object.assign(bag, { x, y, rotation: rot });
    refreshBagMask(state);
    return { ok: true };
  }
  // 冷库里的格子块 -> 背包
  function bagFromStash(state, uid, x, y, rot, check = false) {
    const it = state.stashItems.find((s) => s.uid === uid);
    if (!it || !isBag(it.defId)) return { ok: false, error: '这不是格子块。' };
    if (!canPlaceBag(state, getItemShape(it), x, y, rot)) return { ok: false, error: '格子块要放在背包框里的空地上。' };
    if (check) return { ok: true };
    state.stashItems = state.stashItems.filter((s) => s.uid !== uid);
    state.bags.push({ uid: it.uid, defId: it.defId, x, y, rotation: rot });
    refreshBagMask(state);
    return { ok: true };
  }
  // 背包里的格子块 -> 冷库（上面得是空的）
  function bagToStash(state, uid, x, y, rot, check = false) {
    const bag = (state.bags || []).find((b) => b.uid === uid);
    if (!bag) return { ok: false, error: '找不到这块格子。' };
    const { inside, across } = itemsOnBag(state, bag);
    if (inside.length || across.length) return { ok: false, error: '先把上面的东西拿走。' };
    const chk = canPlaceInStash(state.stashItems, bag.defId, getItemShape(bag), x, y, rot);
    if (!chk.ok) return { ok: false, error: chk.reason };
    if (check) return { ok: true };
    state.bags = state.bags.filter((b) => b.uid !== uid);
    state.stashItems.push({ uid: bag.uid, defId: bag.defId, x, y, rotation: rot });
    refreshBagMask(state);
    return { ok: true };
  }
  // 背包框里第一个放得下这块格子块的位置（优先挨着已有格子的地方）
  function findBagSpot(state, shape) {
    let best = null;
    for (let rot = 0; rot < 4; rot++) {
      for (let y = 0; y < BACKPACK_MAX_H; y++) {
        for (let x = 0; x < BACKPACK_MAX_W; x++) {
          if (!canPlaceBag(state, shape, x, y, rot)) continue;
          let near = 0;
          for (const c of getCells(shape, x, y, rot)) for (const d of DIRS) if (state.unlockedMask.has(`${c.x + d.dx},${c.y + d.dy}`)) near += 1;
          if (!best || near > best.near) best = { x, y, rotation: rot, near };
        }
      }
    }
    return best;
  }

  function canPlaceInStash(stashItems, defId, shape, x, y, rot, ignoreUid = null) {
    const cells = getCells(shape, x, y, rot);
    for (const c of cells) {
      if (c.x < 0 || c.y < 0 || c.x >= STASH_W || c.y >= STASH_H) {
        return { ok: false, reason: '超出冷库边界' };
      }
    }
    const occ = new Set();
    for (const it of stashItems) {
      if (it.uid === ignoreUid) continue;
      for (const c of getCells(getItemShape(it), it.x, it.y, it.rotation)) {
        occ.add(`${c.x},${c.y}`);
      }
    }
    for (const c of cells) {
      if (occ.has(`${c.x},${c.y}`)) return { ok: false, reason: '这一格已有物品。' };
    }
    return { ok: true };
  }

  function findFreeInStash(stashItems, defId, shape, preferredRot = 0) {
    for (let r = 0; r < 4; r++) {
      const rot = (preferredRot + r) % 4;
      for (let y = 0; y < STASH_H; y++) {
        for (let x = 0; x < STASH_W; x++) {
          if (canPlaceInStash(stashItems, defId, shape, x, y, rot).ok) {
            return { x, y, rotation: rot };
          }
        }
      }
    }
    return null;
  }

  // ---------- Diners / tables (选桌) ----------
  function getEnemyDef(id) {
    return ENEMIES.find((e) => e.id === id) || null;
  }

  // Every hit of a diner changed by `add`; the numbers inside its intent texts follow.
  function shiftIntents(def, add) {
    const intents = def.intents.map((it) => {
      const oldDmg = it.damage || 0;
      const newDmg = Math.max(1, oldDmg + add);
      const swap = (s) => (typeof s === 'string' ? s.replace(String(oldDmg), String(newDmg)) : s);
      return { ...it, damage: newDmg, short: swap(it.short), label: swap(it.label) };
    });
    return { intents, moves: `${intents.map((it) => it.short).join(' → ')}，循环` };
  }

  // 第几天（0 起）、当天第几桌（0 起）
  const dayOf = (t) => Math.floor(t / TABLES_PER_DAY);
  const slotOf = (t) => t % TABLES_PER_DAY;
  // 下一天第一桌的序号（打烊后的黑市就在这一桌之前）
  const nextDayStart = (t) => (dayOf(t) + 1) * TABLES_PER_DAY;

  // 客人的数值写的是第 1 桌的样子：坐到第 t+1 桌时，胃口 × SERVE.hpCurve[t]，
  // 每次伤害 + SERVE.dmgCurve[第几天] + 它自己的 dmgOffset。
  // returning：上一桌没接待的那位回来，伤害再提高。
  function scaleDiner(def, t, returning = false) {
    if (!def) return null;
    const curve = SERVE.hpCurve;
    const hpMul = curve[Math.min(t, curve.length - 1)] || 1;
    const dmgs = SERVE.dmgCurve;
    const dmg = (dmgs[Math.min(dayOf(t), dmgs.length - 1)] || 0) + (def.dmgOffset || 0) + (returning ? SERVE.returnDmg : 0);
    const out = { ...def };
    if (hpMul !== 1) out.maxHp = Math.round((def.maxHp * hpMul) / 5) * 5;
    if (dmg) Object.assign(out, shiftIntents(def, dmg));
    if (returning) {
      out.returning = true;
      out.returnNote = `上一桌没有招待它。伤害提高 ${SERVE.returnDmg} 点。`;
    }
    return out;
  }

  // REWARD -> 同一天的下一桌；一天的最后一桌之后先打烊（黑市 / 有人敲门 / 歇业）
  function nextTable(state) {
    state.stageIndex += 1;
    state.battle = null;
    state.chosenEnemy = null;
    state.rewardChoices = [];
    state.rewardTaken = 0;
    // 第 15 轮：每一桌之后都进黑市采购；一天的最后一桌之后，先在有人敲门 / 歇业里挑一个
    if (slotOf(state.stageIndex) === 0) {
      rollRoute(state);
      state.screen = 'ROUTE';
    } else if (SHOP.everyTable) {
      openShop(state);
    } else {
      state.screen = 'TABLE';
    }
  }
  function openShop(state) {
    rollShop(state);
    state.screen = 'SHOP';
  }

  // ---------- 头领 ----------
  // 最后一桌的头领开局就抽好（state.bossId），选桌和黑市界面一直写着是谁。
  const BOSS_IDS = ENEMIES.filter((e) => e.boss).map((e) => e.id);
  function bossBrief(id) {
    const boss = getEnemyDef(id);
    if (!boss) return '';
    const like = boss.taste && boss.taste.like ? TASTE_TAGS[boss.taste.like].label : '无';
    return `爱吃${like}。出手：${boss.intents.map((it) => String(it.short).replace(/\s+/g, '')).join(' → ')}`;
  }

  // ---------- 事件的效果 ----------
  // fx：tips 小费；heal 生命；item 得到一件东西；board 菜板可多开几格
  function fxText(fx) {
    const s = [];
    const sign = (n) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);
    if (!fx) return '';
    if (fx.tips) s.push(`小费 ${sign(fx.tips)}`);
    if (fx.heal) s.push(`生命 ${sign(fx.heal)}`);
    if (fx.item && ITEM_DEFS[fx.item]) s.push(`得到${ITEM_DEFS[fx.item].name}`);
    if (fx.board) s.push(`得到拼板 ×${fx.board}`);
    return s.join('，');
  }
  function canAfford(state, fx) {
    return !(fx && fx.tips < 0 && state.tips + fx.tips < 0);
  }
  // 得到一件东西：进冷库，冷库满了进背包
  function giveItem(state, defId) {
    const def = ITEM_DEFS[defId];
    if (!def) return false;
    const slot = findFreeInStash(state.stashItems, defId, def.shape, 0);
    if (slot) {
      state.stashItems.push({ uid: nextUid('loot'), defId, x: slot.x, y: slot.y, rotation: slot.rotation, fresh: true });
      return true;
    }
    // 格子块：冷库满了就直接装进背包框
    if (def.kind === 'bag') {
      const spot = findBagSpot(state, def.shape);
      if (!spot) return false;
      state.bags.push({ uid: nextUid('bag'), defId, x: spot.x, y: spot.y, rotation: spot.rotation });
      refreshBagMask(state);
      return true;
    }
    const bp = findFreeInBackpack(state.backpackItems, state.unlockedMask, def.shape, 0);
    if (!bp) return false;
    state.backpackItems.push({ uid: nextUid('loot'), defId, x: bp.x, y: bp.y, rotation: bp.rotation });
    return true;
  }
  function applyFx(state, fx) {
    if (!fx) return;
    if (fx.tips) state.tips = Math.max(0, state.tips + fx.tips);
    if (fx.heal) state.playerHp = Math.max(1, Math.min(state.playerMaxHp, state.playerHp + fx.heal));
    if (fx.item) giveItem(state, fx.item);
    for (let i = 0; i < (fx.board || 0); i++) giveItem(state, 'slab'); // 第 15 轮起菜板只靠拼板变大
  }

  // ---------- 打烊后的节点 ----------
  const NODES = {
    shop: { id: 'shop', name: '黑市', icon: 'ui_crate', text: '用小费买食材、菜谱、店规和格子。' },
    event: { id: 'event', name: '有人敲门', icon: 'ui_warn', text: '' },
    rest: { id: 'rest', name: '歇业一晚', icon: 'ui_heart', text: `回复 ${ECON.restHeal} 点生命。` },
  };
  // 三种节点里出两种，选一个（每桌都进黑市时：有人敲门和歇业里选一个，之后再进黑市）
  function rollRoute(state) {
    const left = EVENTS.filter((e) => !state.seenEvents.includes(e.id));
    const kinds = (SHOP.everyTable ? ['event', 'rest'] : shuffle(['shop', 'event', 'rest']))
      .filter((k) => k !== 'event' || left.length > 0)
      .slice(0, 2);
    state.route = kinds.map((kind) => ({ kind, eventId: kind === 'event' ? shuffle(left)[0].id : null }));
  }
  function priceOf(defId) {
    const def = ITEM_DEFS[defId];
    if (def.rare) return ECON.price.rare;
    if (def.kind === 'starter') return def.rare ? ECON.price.starterRare : ECON.price.starter;
    if (def.fused) return ECON.price.rare; // 合成菜不在黑市卖，这个价只用来算卖回
    if (def.kind === 'gear') return ECON.price.gear;
    if (def.kind === 'bag') return def.cells <= 2 ? 3 : ECON.price.bag; // 每桌送的小块卖回只值一点
    if (def.kind === 'tool') return ECON.price.tool;
    if (def.kind === 'slab') return ECON.price.board;
    if (def.kind === 'spice' || def.kind === 'conduit') return ECON.price.spice;
    return ECON.price.common;
  }
  // 黑市每晚 9 个货位：1 件配方材料、1 件招牌、1 件引子、1 本菜谱（教一道还不会的合成配方）、
  // 2 块店规、菜板扩建、1 块大的背包格子块、1 件冷库器具。
  //   留货：标了留货的那一格，下一次来黑市还在原位（state.shopLocked）。
  //   刷新：花小费把没买、没留的货位全换一遍，同一晚每刷一次贵 1。
  //   卖回：冷库里的东西按买价的一半卖掉。
  // 你手上各条线有几件（背包 + 冷库），黑市按这个偏着进货（第 7 轮，SHOP.biased）
  // 兼容牌（第 11 轮）同时算两条线：LINE_OF 里是数组
  const linesOf = (id) => [].concat(LINE_OF[id] || []);
  function lineWeights(state) {
    const w = {};
    for (const it of (state.backpackItems || []).concat(state.stashItems || [])) {
      for (const l of linesOf(it.defId)) w[l] = (w[l] || 0) + 1;
    }
    return w;
  }
  // 按权重随机挑一个（weightOf 给每个候选一个 > 0 的数）
  function pickWeighted(list, weightOf) {
    if (!list.length) return null;
    const ws = list.map((x) => Math.max(0.01, weightOf(x)));
    let r = Math.random() * ws.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) if ((r -= ws[i]) <= 0) return list[i];
    return list[list.length - 1];
  }
  function makeGoods(state) {
    const goods = [];
    const item = (id) => ({ uid: nextUid('shop'), kind: 'item', defId: id, price: priceOf(id) });
    const lw = SHOP.biased ? lineWeights(state) : {};
    const top = Math.max(1, ...Object.values(lw));
    const fit = (lines) => Math.max(0, ...lines.map((l) => (lw[l] || 0) / top)); // 0–1：和你手上最多的那条线有多搭
    const byLine = (id) => 1 + 4 * fit(linesOf(id));
    // 第 1 格：会的配方要用的材料（照背包乱斗：黑市会进你正在凑的东西）；第 2 格随便进
    const parts = [...new Set(FUSIONS.filter((f) => knowsFusion(state, f.id)).flatMap((f) => [f.a, f.b]))].filter((id) => SHOP.common.includes(id));
    // 第 12 轮：随便进的那一格也偏着你的线（兼容牌加进来后普通货多了一半，不偏的话自己线的东西更难碰到）
    const first = parts.length ? shuffle(parts)[0] : SHOP.biased ? pickWeighted(SHOP.common, byLine) : shuffle(SHOP.common)[0];
    goods.push(item(first));
    goods.push(item(pickWeighted(SHOP.rare, byLine)));
    goods.push(item(pickWeighted(SHOP.starter, byLine)));
    const unknown = FUSIONS.filter((f) => !knowsFusion(state, f.id));
    if (unknown.length) goods.push({ uid: nextUid('shop'), kind: 'recipe', fusion: pickWeighted(unknown, (f) => 1 + 2 * fit(linesOf(f.a).concat(linesOf(f.b)))).id, price: ECON.price.recipe });
    else goods.push(item(pickWeighted(SHOP.rare, byLine)));
    // 两块店规（挂着的不再进）：和你的线搭的更容易进，通用的居中
    const owned = ruleIds(state);
    let pool = Object.keys(RULES).filter((r) => !owned.includes(r));
    for (let i = 0; i < 2 && pool.length; i++) {
      const id = pickWeighted(pool, (r) => (RULES[r].pair.length ? 1 + 4 * fit(RULES[r].pair) : 2));
      pool = pool.filter((r) => r !== id);
      goods.push({ uid: nextUid('shop'), kind: 'rule', ruleId: id, price: ECON.price.rule });
    }
    // 拼板（第 15 轮，以前是「菜板扩建」）：手上的够开满菜板了，这一格换成一件随便进的货
    goods.push(item(slabsOwned(state) < SERVE.slabMax ? 'slab' : SHOP.biased ? pickWeighted(SHOP.common, byLine) : shuffle(SHOP.common)[0]));
    goods.push(item(shuffle(SHOP.bag)[0]));
    goods.push(item(shuffle(SHOP.gear)[0]));
    // 每桌都采购时，一次只摆 SHOP.size 件（从上面这些里随机挑，顺序不变）
    if (SHOP.everyTable && SHOP.size && goods.length > SHOP.size) {
      const keep = new Set(shuffle(goods.map((g, i) => i)).slice(0, SHOP.size));
      return goods.filter((g, i) => keep.has(i));
    }
    return goods;
  }
  function rollShop(state) {
    const goods = makeGoods(state);
    // 上次留的货回到原来的货位（菜谱已经学会了的就不留了）
    for (const g of state.shopLocked || []) {
      if (g.kind === 'recipe' && knowsFusion(state, g.fusion)) continue;
      if (g.kind === 'rule' && hasRule(state, g.ruleId)) continue;
      if (g.slot >= 0 && g.slot < goods.length) goods[g.slot] = { ...g };
    }
    goods.forEach((g, i) => (g.slot = i));
    state.shopLocked = [];
    state.shopRerolls = 0;
    state.shop = goods;
  }
  const rerollPrice = (state) => ECON.price.reroll + (state.shopRerolls || 0);
  function rerollShop(state) {
    if (!state.shop) return { ok: false, error: '不在黑市。' };
    const price = rerollPrice(state);
    if (state.tips < price) return { ok: false, error: '小费不够。' };
    const fresh = makeGoods(state);
    state.shop = state.shop.map((g, i) => (g.sold || g.locked ? g : { ...fresh[i], slot: i }));
    state.tips -= price;
    state.shopRerolls = (state.shopRerolls || 0) + 1;
    return { ok: true };
  }
  function toggleLock(state, uid) {
    const g = (state.shop || []).find((x) => x.uid === uid);
    if (!g || g.sold) return { ok: false, error: '没有这件货。' };
    g.locked = !g.locked;
    return { ok: true };
  }
  const sellPrice = (defId) => Math.max(1, Math.floor(priceOf(defId) * ECON.sellRate));
  function sellItem(state, uid) {
    if (state.screen !== 'SHOP') return { ok: false, error: '只能在黑市卖。' };
    const it = state.stashItems.find((x) => x.uid === uid);
    if (!it) return { ok: false, error: '冷库里没有这件东西。' };
    const price = sellPrice(it.defId);
    state.stashItems = state.stashItems.filter((x) => x.uid !== uid);
    state.tips += price;
    return { ok: true, msg: `卖掉${ITEM_DEFS[it.defId].name}，小费 +${price}。` };
  }
  // 店规卖回：不在营业中（菜板上）就能卖
  const ruleSellPrice = () => Math.max(1, Math.floor(ECON.price.rule * ECON.sellRate));
  function sellRule(state, uid) {
    if (state.screen === 'BATTLE') return { ok: false, error: '营业中不能撤店规。' };
    const r = (state.rules || []).find((x) => x.uid === uid);
    if (!r) return { ok: false, error: '没有这块店规。' };
    state.rules = state.rules.filter((x) => x.uid !== uid);
    state.tips += ruleSellPrice();
    return { ok: true, msg: `撤下${RULES[r.id].name}，小费 +${ruleSellPrice()}。` };
  }
  function chooseRoute(state, idx) {
    const node = (state.route || [])[idx];
    if (!node) return { ok: false, error: '没有这个去处。' };
    if (node.kind === 'rest') {
      const before = state.playerHp;
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + ECON.restHeal);
      if (SHOP.everyTable) openShop(state);
      else state.screen = 'TABLE';
      return { ok: true, msg: `歇了一晚。生命 +${state.playerHp - before}。` };
    }
    if (node.kind === 'shop') {
      rollShop(state);
      state.screen = 'SHOP';
      return { ok: true };
    }
    state.eventId = node.eventId;
    state.seenEvents.push(node.eventId);
    state.screen = 'EVENT';
    return { ok: true };
  }
  function buyShop(state, uid) {
    const g = (state.shop || []).find((x) => x.uid === uid);
    if (!g || g.sold) return { ok: false, error: '卖完了。' };
    if (state.tips < g.price) return { ok: false, error: '小费不够。' };
    if (g.kind === 'item' && !giveItem(state, g.defId)) return { ok: false, error: '冷库和背包都放不下了。' };
    if (g.kind === 'recipe') {
      if (knowsFusion(state, g.fusion)) return { ok: false, error: '这道已经会了。' };
      state.knownFusions.push(g.fusion);
    }
    if (g.kind === 'rule') {
      if (hasRule(state, g.ruleId)) return { ok: false, error: '这块已经挂着了。' };
      if (state.rules.length >= RULE_SLOTS) return { ok: false, error: `店规最多挂 ${RULE_SLOTS} 块，先卖掉一块。` };
      state.rules.push({ uid: nextUid('rule'), id: g.ruleId, n: 0 });
    }
    state.tips -= g.price;
    g.sold = true;
    return { ok: true };
  }
  function leaveNode(state) {
    // 有人敲门之后还要进黑市（每桌都采购）
    if (state.screen === 'EVENT' && SHOP.everyTable) {
      state.eventId = null;
      openShop(state);
      return;
    }
    state.shopLocked = (state.shop || []).filter((g) => g.locked && !g.sold);
    state.shop = null;
    state.eventId = null;
    state.screen = 'TABLE';
  }
  function getEvent(state) {
    return EVENTS.find((e) => e.id === state.eventId) || null;
  }
  function chooseEvent(state, idx) {
    const ev = getEvent(state);
    const opt = ev && ev.options[idx];
    if (!opt) return { ok: false, error: '没有这个选项。' };
    if (!canAfford(state, opt.fx)) return { ok: false, error: '小费不够。' };
    applyFx(state, opt.fx);
    const msg = fxText(opt.fx) || '无事发生';
    state.logs.unshift(`${ev.title}：${opt.text}。${msg}。`);
    leaveNode(state);
    return { ok: true, msg: `${opt.text}：${msg}。` };
  }

  // 胃口整体校准（SERVE.hpScale）：选桌界面和战斗里看到的是同一个数
  const hpScaled = (def) => (SERVE.hpScale && SERVE.hpScale !== 1 ? { ...def, maxHp: Math.round((def.maxHp * SERVE.hpScale) / 5) * 5 } : def);

  // Candidates for the current table (state.stageIndex = table index 0..TABLE_COUNT-1). Deterministic.
  // 第 t 桌的两位客人（只要 id）。四位散客开局洗好顺序（state.dinerOrder）：
  //   第 1 桌来前两位；之后每桌 = 一位新来的 + 上一桌没接待的那位（回头客，伤害高一点）。
  //   新来的从「上一桌没出现过的散客」里按桌号轮着挑，所以不会连着两桌是同一对。
  //   GLUTTON_TABLES：大胃王 + 一位新来的（上一桌没接待的那位这一桌不回来）。
  //   最后一桌：头领（见 getTableCandidates）。
  // 上一桌还没选的时候，回头客是谁还不知道，这时只返回能确定的部分（known: false）。
  function candidateIds(state, t) {
    const order = state.dinerOrder;
    if (t <= 0) return { ids: [order[0], order[1]], back: null, known: true };
    const prev = candidateIds(state, t - 1).ids;
    const prevPick = state.picks[t - 1];
    const pool = order.filter((id) => !prev.includes(id));
    const fresh = pool[t % pool.length];
    if (GLUTTON_TABLES.includes(t)) return { ids: ['glutton_plate', fresh], back: null, known: true };
    if (!prevPick) return { ids: [fresh], back: null, known: false };
    const back = prev.find((id) => id !== prevPick && order.includes(id)) || null;
    if (back) return { ids: [fresh, back], back, known: true };
    // 上一桌没接待的是大胃王：它不回来，换成另一位新来的
    const other = pool.find((id) => id !== fresh) || order.find((id) => id !== fresh);
    return { ids: [fresh, other], back: null, known: true };
  }
  function getTableCandidates(state, t = state.stageIndex) {
    // 最后一桌：开局抽好的头领
    if (t >= TABLE_COUNT - 1) return [hpScaled(scaleDiner(getEnemyDef(state.bossId), t))];
    const c = candidateIds(state, t);
    return c.ids.map((id) => hpScaled(scaleDiner(getEnemyDef(id), t, id === c.back)));
  }

  function chooseTable(state, enemyId) {
    const pick = getTableCandidates(state).find((e) => e.id === enemyId);
    if (!pick) return { ok: false, error: '这桌没有这位客人。' };
    state.chosenEnemy = pick;
    state.picks[state.stageIndex] = pick.id;
    if (state.stageIndex === 0) state.firstPickId = pick.id;
    state.screen = 'PREP';
    return { ok: true };
  }
  // 喂倒的客人：留下一件（部位或座位）。留够了就去下一桌。
  function takeReward(state, uid) {
    const rw = (state.rewardChoices || []).find((r) => r.uid === uid);
    if (!rw || rw.taken) return { ok: false, error: '已经拿过了。' };
    // 放不下也算拿过了（不然冷库和背包都满的时候会卡在这一屏）
    const fit = giveItem(state, rw.defId);
    rw.taken = true;
    state.rewardTaken += 1;
    if (state.rewardTaken >= state.rewardPicks) nextTable(state);
    return { ok: true, msg: fit ? '' : '冷库和背包都放不下，只好扔了。' };
  }

  // ---------- Opening stock pick (开店进货) ----------
  function toggleStockPick(state, defId) {
    if (!state.stockChoices.includes(defId)) return { ok: false, error: '货架上没有这件东西。' };
    const idx = state.stockPicked.indexOf(defId);
    if (idx >= 0) {
      state.stockPicked.splice(idx, 1);
      return { ok: true };
    }
    if (state.stockPicked.length >= 2) return { ok: false, error: '最多选 2 样。' };
    state.stockPicked.push(defId);
    return { ok: true };
  }

  function confirmStockPick(state) {
    if (state.stockPicked.length !== 2) return { ok: false, error: '需要选 2 样。' };
    // 每样进 SERVE.stockCopies 件：一样东西只有 1 件的话，牌库里太稀，凑不成一套
    const picks = state.stockPicked.flatMap((id) => Array.from({ length: SERVE.stockCopies || 1 }, () => id));
    for (const defId of picks) {
      const def = ITEM_DEFS[defId];
      if (!def) continue;
      const slot = findFreeInStash(state.stashItems, defId, def.shape, 0);
      if (!slot) continue;
      state.stashItems.push({
        uid: nextUid('st'),
        defId,
        x: slot.x,
        y: slot.y,
        rotation: slot.rotation,
      });
    }
    // 开局会的配方：用到这两样的配方
    const picked = state.stockPicked;
    state.knownFusions = FUSIONS.filter((f) => picked.includes(f.a) || picked.includes(f.b)).map((f) => f.id);
    if (!state.knownFusions.length) state.knownFusions = ['f_shuangshu'];
    state.stockPicked = [];
    state.screen = 'TABLE';
    return { ok: true };
  }

  function createInitialGameState() {
    const unlockedMask = createInitialUnlockedMask();
    // Starter backpack inside x:2..5, y:1..3 (12 cells):
    const backpackItems = [
      { uid: nextUid('bp'), defId: 'pork', x: 2, y: 1, rotation: 0 },
      { uid: nextUid('bp'), defId: 'shroom', x: 4, y: 1, rotation: 0 },
      { uid: nextUid('bp'), defId: 'spice_chili', x: 4, y: 2, rotation: 0 },
      { uid: nextUid('bp'), defId: 'greens', x: 2, y: 3, rotation: 0 },
      { uid: nextUid('bp'), defId: 'tomato', x: 5, y: 1, rotation: 0 },
      { uid: nextUid('bp'), defId: 'shroom', x: 5, y: 2, rotation: 0 },
      { uid: nextUid('bp'), defId: 'tool_oil', x: 5, y: 3, rotation: 0 }, // 开局带一把油壶：技能牌从第 1 桌就在手里
    ];
    // 冷库: free 8×6 grid. Starts with one 冰格 under the tomato so the growth rule is on screen
    // from the first PREP.
    // 第 15 轮：冷库 8×4 → 8×6，开局少带一点（拿掉盐、两根导管、铜铃，黑市都买得到）
    const stashItems = [
      { uid: nextUid('st'), defId: 'pork', x: 0, y: 0, rotation: 0 },
      { uid: nextUid('st'), defId: 'greens', x: 2, y: 0, rotation: 0 },
      { uid: nextUid('st'), defId: 'tomato', x: 4, y: 0, rotation: 0 },
      { uid: nextUid('st'), defId: 'shroom', x: 2, y: 1, rotation: 0 },
      // 开局一台冰柜，挨着番茄：第一次备菜就看得到器具怎么起作用
      { uid: nextUid('st'), defId: 'gear_ice', x: 5, y: 0, rotation: 0 },
    ];
    const boardMask = createBoardMask();
    activeBoard = boardMask;

    return {
      screen: 'STOCK',
      stageIndex: 0, // table index 0..TABLE_COUNT-1
      firstPickId: null, // who was chosen at table 1 (the other one returns at table 2)
      picks: [], // 每一桌招待了谁（engine.candidateIds 用它算回头客）
      chosenEnemy: null, // enemy def chosen on the TABLE screen for the next battle
      // 开店进货：8 样里挑 2 样。七条线各出一样起手食材，再加 1 样厨具 / 调料
      stockChoices: [
        ...STOCK_LINES.map((ids) => ids[Math.floor(Math.random() * ids.length)]),
        ...shuffle(STOCK_EXTRA).slice(0, 1),
      ],
      stockPicked: [],
      playerMaxHp: 60,
      playerHp: 60,
      mutatePoints: 0, // 上菜版没有变异
      bags: [], // 装进背包的格子块（见 refreshBagMask）
      lastBag: null, // 上一桌送的格子块
      boardMask, // 菜板上已经开出来的格子
      boardOpened: [], // 中间 3×3 以外开出来的格子，按开的先后（拼板拿走时倒着收回）
      boardPoints: 0, // 还能多开几格（= 背包里的拼板给的 - 已经开的，见 syncBoard）
      lastSlab: null, // 上一桌送的拼板
      defeatReason: '',
      unlockedMask,
      backpackItems,
      stashItems,
      stashReport: [], // what grew after the last table ({ label, count }), shown on PREP
      bossId: shuffle(BOSS_IDS)[0], // 最后一桌的头领，开局抽好
      dinerOrder: shuffle(ENEMIES.filter((e) => e.minor).map((e) => e.id)), // 四位散客这一局的出场顺序
      tips: 0, // 小费：黑市里花
      lastTips: 0,
      route: [], // 打烊后可去的节点
      shop: null, // 黑市的货
      eventId: null,
      seenEvents: [],
      setLevels: { flush: 0, mix: 0, near: 0 }, // 菜式等级（现在没有东西会加它，留着给以后的店规用）
      rules: [], // 挂着的店规 [{ uid, id, n }]
      knownFusions: [], // 会的合成配方（开店进货时按挑的两样定，见 confirmStockPick）
      shopLocked: [], // 黑市里留着的货
      shopRerolls: 0,
      rewardChoices: [],
      rewardPicks: 1, // how many things may be kept from the fallen diner
      rewardTaken: 0,
      battle: null,
      logs: ['黑店开张：喂饱怪物客人，它倒下后就是下一桌的食材。'],
    };
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ---------- 菜板 ----------
  // 5×5 的板子，开局只开中间 3×3；每喂倒一桌多开几格（玩家自己点开哪几格）。
  const BOARD = SERVE.boardSize;
  let activeBoard = new Set(); // 当前这一局的 boardMask；canPlaceOnGriddle 用它判断格子开没开

  function createBoardMask() {
    const mask = new Set();
    const lo = Math.floor((BOARD - SERVE.boardStart) / 2);
    for (let y = lo; y < lo + SERVE.boardStart; y++) {
      for (let x = lo; x < lo + SERVE.boardStart; x++) mask.add(`${x},${y}`);
    }
    return mask;
  }

  function isBoardCellOpen(state, x, y) {
    return state.boardMask.has(`${x},${y}`);
  }

  function canOpenBoardCell(state, x, y) {
    if (state.boardPoints <= 0) return false;
    if (x < 0 || y < 0 || x >= BOARD || y >= BOARD) return false;
    if (state.boardMask.has(`${x},${y}`)) return false;
    return DIRS.some((d) => state.boardMask.has(`${x + d.dx},${y + d.dy}`));
  }

  function openBoardCell(state, x, y) {
    if (!canOpenBoardCell(state, x, y)) return { ok: false, error: '只能开紧挨着菜板的格子。' };
    state.boardMask.add(`${x},${y}`);
    (state.boardOpened || (state.boardOpened = [])).push(`${x},${y}`);
    state.boardPoints -= 1;
    return { ok: true };
  }

  // ---------- 拼板（第 15 轮）：菜板多大，看背包里放了几块拼板 ----------
  // 中间 3×3 一直开着；背包里每块拼板让菜板可多开 board 格（开桌后玩家自己点开哪几格，记在 state.boardOpened）。
  const isSlab = (defId) => ITEM_DEFS[defId]?.kind === 'slab';
  function boardCap(state) {
    let n = 0;
    for (const it of state.backpackItems || []) if (isSlab(it.defId)) n += ITEM_DEFS[it.defId].board || 0;
    return Math.min(n, BOARD * BOARD - SERVE.boardStart * SERVE.boardStart);
  }
  // 手上（背包 + 冷库）一共几块拼板：够开满菜板了就不再送、黑市也不再进
  const slabsOwned = (state) => (state.backpackItems || []).concat(state.stashItems || []).filter((it) => isSlab(it.defId)).length;
  // 开桌前对一遍：拼板拿出背包了，最后开的格子先收回（每格开的时候都挨着更早开的，倒着收不会把菜板断开）
  function syncBoard(state) {
    const opened = state.boardOpened || (state.boardOpened = []);
    const cap = boardCap(state);
    while (opened.length > cap) state.boardMask.delete(opened.pop());
    state.boardPoints = cap - opened.length;
    return state.boardPoints;
  }

  function canPlaceOnGriddle(griddleItems, shape, x, y, rot, ignoreUid = null) {
    const cells = getCells(shape, x, y, rot);
    for (const c of cells) {
      if (!activeBoard.has(`${c.x},${c.y}`)) return false;
    }
    const occ = new Set();
    for (const it of griddleItems) {
      if (it.uid === ignoreUid) continue;
      for (const c of getCells(getItemShape(it), it.x, it.y, it.rotation)) occ.add(`${c.x},${c.y}`);
    }
    return cells.every((c) => !occ.has(`${c.x},${c.y}`));
  }

  // 障碍的落点：离菜板中心最近的空位，从左上起扫，确定性的。
  function findSpawnSlot(griddleItems, shape) {
    const mid = (BOARD - 1) / 2;
    let best = null;
    let bestDist = Infinity;
    for (let y = 0; y < BOARD; y++) {
      for (let x = 0; x < BOARD; x++) {
        if (!canPlaceOnGriddle(griddleItems, shape, x, y, 0)) continue;
        const cells = getCells(shape, x, y, 0);
        const cx = cells.reduce((n, c) => n + c.x, 0) / cells.length;
        const cy = cells.reduce((n, c) => n + c.y, 0) / cells.length;
        const dist = (cx - mid) * (cx - mid) + (cy - mid) * (cy - mid);
        if (dist < bestDist - 1e-9) {
          bestDist = dist;
          best = { x, y, rotation: 0 };
        }
      }
    }
    return best;
  }

  // 客人在「这个回合结束」时要做的事。第 1 回合它在入座点菜，不动手。
  function getCurrentIntent(battle) {
    if (!battle || battle.turn <= 1) return null;
    const intents = battle.enemy.intents;
    return intents[battle.enemy.intentIdx % intents.length];
  }

  // 回合开始时定下障碍落点并预告：占住任意一个预告格，它就落不下来。
  function computeSpawnTarget(battle) {
    const intent = getCurrentIntent(battle);
    if (!intent || intent.type !== 'attack_spawn' || !intent.spawnId) return null;
    const spDef = ITEM_DEFS[intent.spawnId];
    if (!spDef) return null;
    const slot = findSpawnSlot(battle.griddleItems, spDef.shape);
    if (!slot) return null;
    return { x: slot.x, y: slot.y, rotation: slot.rotation, spawnId: intent.spawnId };
  }

  function getSpawnTargetCells(battle) {
    if (!battle || !battle.spawnTarget) return [];
    const t = battle.spawnTarget;
    const spDef = ITEM_DEFS[t.spawnId];
    if (!spDef) return [];
    const occ = new Set();
    for (const it of battle.griddleItems) {
      for (const c of getCells(getItemShape(it), it.x, it.y, it.rotation)) occ.add(`${c.x},${c.y}`);
    }
    return getCells(spDef.shape, t.x, t.y, t.rotation).map((c) => ({ x: c.x, y: c.y, blocked: occ.has(`${c.x},${c.y}`) }));
  }

  // ---------- 一张牌 / 一道菜的数值 ----------
  // 三层（照小丑牌的 筹码 / +倍率 / ×倍率）：饱腹相加，倍率相加，乘倍率连乘。
  // src：背包物品、手牌或菜板上的菜（带 ench 调料加成、冷库发育标记、bonus 在菜板上长出来的饱腹）
  function cardStats(src) {
    const def = ITEM_DEFS[src.defId] || {};
    const ench = src.ench || {};
    const grown = growthOf(src);
    const onOil = def.onOil || {};
    const steep = steepOf(src) || {};
    return {
      cat: def.kind === 'ingredient' ? catOfInst(src) : null, // 类别（串过味的按引子）
      sat: (def.baseDamage || 0) + grown.dmg + (ench.burn || 0) * SERVE.spice.chili + (src.bonus || 0),
      mult: (def.mult || 0) + (src.multBonus || 0), // 倍率 +N（multBonus：在菜板上收汁攒出来的）
      reduce: def.reduce || 0, // 收汁 N
      oilPer: onOil.multPerOil || 0, // 过油：菜板上每个油格，倍率 +N
      soak: (def.soak || 0) + (src.marinated || 0), // 入味 N：相邻每道菜，饱腹 +N（marinated：鲜菜那一回合没上菜，第 13 轮）
      adjMult: def.adjMult || 0, // 相邻每道菜，倍率 +N
      adjSoak: Boolean(def.adjSoak), // 上面那条只数带入味的邻居
      fresh: (def.fresh || 0) + (steep.fresh || 0) + (src.freshUp || 0), // 鲜 N：放上的这一回合上菜，饱腹 +N（freshUp：快上攒的）
      perFresh: def.perFresh || 0, // 这回合放上的每道带鲜的菜，倍率 +N
      free: Boolean(def.free), // 快手：不占出手
      sweet: Boolean(def.sweet), // 回甘：菜板上每 1 点安抚，饱腹 +1
      perCalm: def.perCalm || 0, // 菜板上每 1 点安抚，倍率 +N
      perSweet: def.perSweet || 0, // 菜板上每道回甘的菜，倍率 +N
      perKindSat: def.perKindSat || 0, // 菜板上每种不同的食材，饱腹 +N
      perKind: def.perKind || 0, // 菜板上每种不同的食材，倍率 +N
      xmult: def.xmult || 1, // 倍率 ×N
      perSpicy: def.perSpicy || 0, // 菜板上每道辣的菜，倍率 +N
      mixBonus: def.mixBonus || 0, // 配菜 N：它所在的什锦席，席面 +N（evalLines 里加）
      perMixLine: def.perMixLine || 0, // 它所在的一横、一竖里每道别的配菜，倍率 +N（什锦锅，第 11 轮）
      calm: (def.calm || 0) + grown.blk + (ench.salt || 0) * SERVE.spice.salt, // 安抚 N
      cook: def.cook || 0, // 做熟 N
      grow: (def.grow || 0) + (steep.grow || 0), // 慢炖 N
      oil: Boolean(def.oil), // 出油
      oilSat: (onOil.sat || 0) + (ench.garlic || 0) * SERVE.spice.garlicOil, // 过油：饱腹 +N
      oilMult: onOil.mult || 0, // 过油：倍率 +N
      oilXmult: onOil.xmult || 1, // 过油：倍率 ×N
      spicy: Boolean(def.spicy || ench.burn || src.smoked || steep.spicy),
      spreadSpicy: Boolean(def.spreadSpicy), // 染辣：自己辣时，相邻的菜都算辣（第 12 轮）
      spreadSweet: Boolean(def.spreadSweet), // 染甜：自己回甘时，相邻的菜都算回甘
    };
  }
  // 染辣 / 染甜：从本来就辣（回甘）的菜开始，会染的菜把味传给相邻的菜，传到不再变为止。
  //   rows：[{ inst, st }]；nearOf：uid → 相邻 uid 的 Set。直接改 st.spicy / st.sweet，返回被染上的 uid。
  function spreadTastes(rows, nearOf) {
    const dyed = { spicy: new Set(), sweet: new Set() };
    const byUid = new Map(rows.map((r) => [r.inst.uid, r.st]));
    for (const [tag, flag] of [['spicy', 'spreadSpicy'], ['sweet', 'spreadSweet']]) {
      let changed = true;
      let guard = 0;
      while (changed && guard++ < 40) {
        changed = false;
        for (const { inst, st } of rows) {
          if (!st[flag] || !st[tag]) continue;
          for (const u of nearOf.get(inst.uid) || []) {
            const o = byUid.get(u);
            if (o && !o[tag]) {
              o[tag] = true;
              dyed[tag].add(u);
              changed = true;
            }
          }
        }
      }
    }
    return dyed;
  }
  function nearMapOf(items) {
    const owner = new Map();
    for (const inst of items) for (const c of instCells(inst)) owner.set(`${c.x},${c.y}`, inst.uid);
    const m = new Map();
    for (const inst of items) {
      const near = new Set();
      for (const c of instCells(inst)) {
        for (const d of DIRS) {
          const u = owner.get(`${c.x + d.dx},${c.y + d.dy}`);
          if (u && u !== inst.uid) near.add(u);
        }
      }
      m.set(inst.uid, near);
    }
    return m;
  }

  function matchesTaste(tag, defId, stats) {
    if (!tag) return false;
    if (tag === 'spicy') return stats.spicy;
    // 肉 / 菜 / 菇 / 海鲜：按这道菜现在的类别算（冷库里串过味的，按串成的那一类）
    if (stats && stats.cat && CATS[tag]) return String(stats.cat).split('|').includes(tag);
    const t = TASTE_TAGS[tag];
    return Boolean(t && t.ids && t.ids.includes(defId));
  }

  // 油格：菜板上的特殊格子，存在 battle.tiles[y][x].oil（特效也读这张表冒油泡）。
  // 汤格（第 13 轮）：快上的鲜菜留下的，存在 battle.tiles[y][x].soup。入味的菜压在汤格上，入味翻倍。
  function isSoupCell(battle, x, y) {
    return Boolean(battle && battle.tiles[y] && battle.tiles[y][x] && battle.tiles[y][x].soup > 0);
  }
  function isOilCell(battle, x, y) {
    return Boolean(battle && battle.tiles[y] && battle.tiles[y][x] && battle.tiles[y][x].oil > 0);
  }
  function instCells(inst) {
    return getCells(getItemShape(inst), inst.x, inst.y, inst.rotation);
  }

  // ---------- 成席 ----------
  // 菜板上每一排连着的开格（横、竖都算，至少 SETS.minLen 格）是一席。返回每一席占的格子。
  function boardLines(mask) {
    const lines = [];
    for (const dir of ['row', 'col']) {
      for (let a = 0; a < BOARD; a++) {
        let run = [];
        for (let k = 0; k <= BOARD; k++) {
          const x = dir === 'row' ? k : a;
          const y = dir === 'row' ? a : k;
          if (k < BOARD && mask.has(`${x},${y}`)) {
            run.push({ x, y });
          } else {
            if (run.length >= SETS.minLen) lines.push({ dir, cells: run });
            run = [];
          }
        }
      }
    }
    return lines;
  }
  // 一席里各格的类别凑成什么（每格都放着菜时才算）。
  //   百搭（any）算任何一类：能凑清一色就算清一色，否则能凑什锦就算什锦。
  //   levels：菜谱学了几次（{ flush, mix, near }），每次每一席再加 SETS.levelStep。
  //   'a|b'：同时算两类的菜，按凑得最好的那一类算。opts.nearAsFlush：凑成主配时按清一色算。
  const PATTERN_RANK = { flush: 3, mix: 2, near: 1, none: 0 };
  function setPattern(cats, levels, opts = {}) {
    const alts = cats.map((c) => String(c).split('|'));
    let best = null;
    const walk = (i, cur) => {
      if (i === alts.length) {
        const p = setPatternOne(cur, levels, opts);
        if (!best || p.mult > best.mult || (p.mult === best.mult && PATTERN_RANK[p.id] > PATTERN_RANK[best.id])) best = p;
        return;
      }
      for (const c of alts[i]) walk(i + 1, [...cur, c]);
    };
    walk(0, []);
    return best;
  }
  function setPatternOne(cats, levels, opts) {
    const p = setPatternRaw(cats, levels, opts);
    // 店规：将就（什锦不算）、拼盘（什锦翻倍、清一色不算）
    if (opts.noMix && p.id === 'mix') return { id: 'none', name: '散席', mult: 0 };
    if (opts.noFlush && p.id === 'flush') return { id: 'none', name: '散席', mult: 0 };
    if (opts.mixDouble && p.id === 'mix') return { ...p, mult: Math.round(p.mult * 300) / 100 }; // 拼盘：×3
    return p;
  }
  function setPatternRaw(cats, levels, opts) {
    const n = cats.length;
    const real = cats.filter((c) => c !== 'any');
    const wild = n - real.length;
    const count = new Map();
    for (const c of real) count.set(c, (count.get(c) || 0) + 1);
    const top = real.length ? Math.max(...count.values()) : 0;
    const lv = levels || {};
    const at = (p) => {
      const base = SETS[p].mult[Math.min(n, SETS[p].mult.length - 1)] || 0;
      return base > 0 ? Math.round((base + (lv[p] || 0) * SETS.levelStep[p]) * 100) / 100 : 0;
    };
    if (count.size <= 1) return { id: 'flush', name: SETS.flush.name, mult: at('flush') };
    if (count.size === real.length) return { id: 'mix', name: SETS.mix.name, mult: at('mix') };
    if (top + wild >= n - 1 && at('near') > 0) {
      if (opts.nearAsFlush) return { id: 'flush', name: SETS.flush.name, mult: at('flush') };
      return { id: 'near', name: SETS.near.name, mult: at('near') };
    }
    // 3 格的主配本来是 0：有 nearAsFlush 时也按清一色算
    if (opts.nearAsFlush && n >= 3 && top + wild === n - 1) return { id: 'flush', name: SETS.flush.name, mult: at('flush') };
    return { id: 'none', name: '散席', mult: 0 };
  }
  const catOf = (defId) => (ITEM_DEFS[defId] && ITEM_DEFS[defId].cat) || 'other';
  // 菜板上现在每一席的样子：cats 每格的类别（空格是 null），done 成席了没有，blocked 被障碍占住。
  //   rules：挂着的店规 id（改成席规则的那几块：将就、拼盘、过瘾、满汉）
  function evalLines(mask, griddleItems, levels, rules = []) {
    const has = (id) => rules.includes(id);
    const cellCat = new Map();
    const cellInst = new Map();
    const blockedCells = new Set();
    // 过瘾：辣的菜算百搭（染上的辣也算）
    let hot = null;
    if (has('guoyin')) {
      const ing = griddleItems.filter((i) => ITEM_DEFS[i.defId] && ITEM_DEFS[i.defId].kind === 'ingredient');
      const rs = ing.map((inst) => ({ inst, st: cardStats(inst) }));
      spreadTastes(rs, nearMapOf(ing));
      hot = new Set(rs.filter((r) => r.st.spicy).map((r) => r.inst.uid));
    }
    for (const inst of griddleItems) {
      const def = ITEM_DEFS[inst.defId];
      if (!def) continue;
      const cat = hot && hot.has(inst.uid) ? 'any' : catOfInst(inst);
      for (const c of instCells(inst)) {
        if (def.kind === 'ingredient') {
          cellCat.set(`${c.x},${c.y}`, cat);
          cellInst.set(`${c.x},${c.y}`, inst);
        } else blockedCells.add(`${c.x},${c.y}`);
      }
    }
    return boardLines(mask).map((ln) => {
      const cats = ln.cells.map((c) => cellCat.get(`${c.x},${c.y}`) || null);
      const blocked = ln.cells.some((c) => blockedCells.has(`${c.x},${c.y}`));
      const filled = cats.filter(Boolean).length;
      const done = !blocked && filled === cats.length;
      let pattern = null;
      if (done) {
        // 合成菜改的规则：这一席里有谁带 nearAsFlush / lineBonus
        const insts = [...new Set(ln.cells.map((c) => cellInst.get(`${c.x},${c.y}`)).filter(Boolean))];
        const defs = insts.map((i) => ITEM_DEFS[i.defId]);
        pattern = setPattern(cats, levels, {
          nearAsFlush: has('jiangjiu') || defs.some((d) => d.nearAsFlush),
          noMix: has('jiangjiu'),
          noFlush: has('pinpan'),
          mixDouble: has('pinpan'),
        });
        // mixBonus：只加在凑成什锦的席上（什锦锅）
        const bonus = defs.reduce((s, d) => s + (d.lineBonus || 0) + (d.mixBonus && pattern.id === 'mix' ? d.mixBonus : 0), 0);
        if (bonus) pattern = { ...pattern, mult: Math.round((pattern.mult + bonus) * 100) / 100, bonus };
        // 满汉：5 格的席翻倍
        if (has('manhan') && ln.cells.length >= 5 && pattern.mult) pattern = { ...pattern, mult: Math.round(pattern.mult * 200) / 100, doubled: true };
      }
      return { dir: ln.dir, cells: ln.cells, cats, filled, blocked, done, pattern };
    });
  }

  // 现在上菜会结算成什么。界面的算式和 serveBoard 用同一份。
  //   total = 饱腹之和 × (1 + 倍率之和) × 乘倍率之积 × 席面；out.mult 是后三项合起来的最终倍率，
  //   out.baseMult 是不含席面的倍率，out.setMult 是席面（1 + 每一席给的数）。
  function scoreFormula(score, lineMult = score.lineMult) {
    const setMult = 1 + Math.round(lineMult * 100) / 100;
    const baseMult = (1 + Math.round(score.addMult * 100) / 100) * score.xMult;
    const mult = baseMult * setMult;
    return { setMult, baseMult, mult, total: Math.round(score.sat * mult) };
  }

  // The score trace follows the same per-dish operations as the real score. Keep
  // fractional saturation and additive multipliers until a snapshot is displayed.
  function recordDishSteps(steps, board, inst, contributions) {
    let sat = 0;
    let addMult = 0;
    let xMult = 1;
    for (const { metric, label, rule, value, factor } of contributions) {
      if (value === 0 || factor === 1) continue;
      let change = value;
      if (metric === 'sat') {
        const before = Math.round(sat);
        sat = factor ? sat * factor : sat + value;
        change = Math.round(sat) - before;
      } else if (metric === 'mult') {
        const before = Math.round(addMult * 100);
        addMult += value;
        change = (Math.round(addMult * 100) - before) / 100;
      } else if (metric === 'xmult') {
        xMult *= value;
      }
      if (!change) continue;
      const partial = { sat: board.sat + Math.round(sat), addMult: board.addMult + Math.round(addMult * 100) / 100, xMult: board.xMult * xMult, lineMult: 0 };
      steps.push({
        kind: 'dish', uid: inst.uid, defId: inst.defId, x: inst.x, y: inst.y,
        metric, label, rule, change, values: { sat: partial.sat, ...scoreFormula(partial) },
      });
    }
  }

  function scoreBoard(state, steps) {
    const b = state.battle;
    const out = { dishes: [], sat: 0, mult: 1, baseMult: 1, setMult: 1, addMult: 0, xMult: 1, total: 0, calm: 0, hated: 0, count: 0, raw: 0, spicy: 0, oilCells: 0, lines: [], lineMult: 0, setsDone: 0 };
    // 分数从哪来（模拟器统计各套路机制占多少用；界面不显示）。饱腹按每道菜的生 / 爱吃 / 忌口系数折算过。
    out.parts = { sat: {}, mult: {}, fusedSat: 0 };
    const addPart = (kind, key, v) => {
      if (v) out.parts[kind][key] = (out.parts[kind][key] || 0) + v;
    };
    const recordStep = (kind, detail, lineMult) => {
      steps.push({ kind, ...detail, values: { sat: out.sat, ...scoreFormula(out, lineMult) } });
    };
    if (!b) return out;
    for (const row of b.tiles) for (const t of row) if (t.oil > 0) out.oilCells += 1;
    const taste = b.enemy.taste || {};
    const rows = [];
    for (const inst of b.griddleItems) {
      const def = ITEM_DEFS[inst.defId];
      if (!def || def.kind !== 'ingredient') continue;
      rows.push({ inst, st: cardStats(inst) });
    }
    // 整块菜板的几个数：谁挨着谁、安抚总和、这回合放了几道、有几种食材
    const owner = new Map();
    for (const { inst } of rows) for (const c of instCells(inst)) owner.set(`${c.x},${c.y}`, inst.uid);
    const nearOf = nearMapOf(rows.map((r) => r.inst));
    // 染辣 / 染甜（第 12 轮）：先把味传开，后面的辣菜数、回甘、忌口都按染过的算
    const dyed = spreadTastes(rows, nearOf);
    out.spicy = rows.filter((r) => r.st.spicy).length;
    const calmAll = rows.reduce((n, r) => n + r.st.calm, 0);
    const freshN = rows.filter((r) => r.inst.placedTurn === b.turn).length;
    // 种类：十轮迭代第 4 轮起按「类别」数（肉 / 菜 / 菇 / 海鲜 / 主食 / 百搭，两类的合成菜两类都算），
    //   以前按「不同的食材」数，牌组越杂越高，人人都白吃；现在要真的把五类都摆上去，和清一色互相拉扯。
    const kindSet = new Set();
    for (const r of rows) {
      if (SERVE.kindBy === 'food') kindSet.add(r.inst.defId);
      else for (const c of String(catOfInst(r.inst)).split('|')) kindSet.add(c);
    }
    const kinds = kindSet.size;
    const freshTagN = rows.filter((r) => r.inst.placedTurn === b.turn && r.st.fresh > 0).length; // 这回合放上的带鲜的菜
    const statOf = new Map(rows.map((r) => [r.inst.uid, r.st]));
    const sweetN = rows.filter((r) => r.st.sweet).length; // 菜板上回甘的菜
    const selfOut = (n, self) => Math.max(0, n - (self ? 1 : 0)); // 「每道别的…」：不数自己（第 5 轮：自己数自己就谁都满足了）
    out.freshN = freshN;
    out.kinds = kinds;
    // 店规：hits 记下这次哪几块起了作用（界面让它们亮起来）
    const rules = ruleIds(state);
    const has = (id) => rules.includes(id);
    out.ruleHits = {};
    const hit = (id, txt) => {
      out.ruleHits[id] = txt || true;
    };
    for (const { inst, st } of rows) {
      const near = nearOf.get(inst.uid) || new Set();
      const adj = near.size;
      const isFresh = inst.placedTurn === b.turn;
      const adjSoak = [...near].filter((u) => (statOf.get(u) || {}).soak > 0).length;
      // 回甘：自己和相邻的菜的安抚（第 6 轮起；以前数整块菜板的安抚，冰柜让谁都有一堆）
      // 店规：清口（回甘翻倍）、拌匀（入味翻倍）、现杀（鲜翻倍）
      const sweetCalm = (st.sweet ? st.calm + [...near].reduce((n, u) => n + ((statOf.get(u) || {}).calm || 0), 0) : 0) * (has('qingkou') ? 2 : 1);
      if (sweetCalm && has('qingkou')) hit('qingkou');
      // 汤格（第 13 轮）：带入味的菜压在汤格上，入味翻倍（st.onSoup 给界面画蓝点，第 14 轮）
      const onSoup = (st.onSoup = Boolean(SERVE.soup) && st.soak > 0 && instCells(inst).some((c) => isSoupCell(b, c.x, c.y)));
      const soakSat = st.soak * adj * (has('banyun') ? 2 : 1) * (onSoup ? 2 : 1);
      if (soakSat && has('banyun')) hit('banyun');
      const freshSat = isFresh ? st.fresh * (has('xiansha') ? 2 : 1) : 0;
      if (freshSat && has('xiansha')) hit('xiansha');
      const adjM = st.adjSoak ? adjSoak : adj;
      // 什锦锅（第 11 轮）：它所在的一横、一竖里，别的配菜有几道（只数什锦线自己的牌）
      let mixLineN = 0;
      if (st.perMixLine) {
        const mine = instCells(inst);
        const ys = new Set(mine.map((c) => c.y));
        const xs = new Set(mine.map((c) => c.x));
        for (const r of rows) {
          if (r.inst.uid === inst.uid || !r.st.mixBonus) continue;
          if (instCells(r.inst).some((c) => ys.has(c.y) || xs.has(c.x))) mixLineN += 1;
        }
      }
      const raw = st.cook > 0 && inst.cook < st.cook;
      const liked = matchesTaste(taste.like, inst.defId, st);
      const hatedRaw = matchesTaste(taste.hate, inst.defId, st);
      const hated = hatedRaw && !has('butiao'); // 不挑食：忌口不减半、不生气
      if (hatedRaw && !hated) hit('butiao');
      const onOil = instCells(inst).some((c) => isOilCell(b, c.x, c.y));
      const oiled = onOil && (st.oilSat > 0 || st.oilMult > 0 || st.oilXmult > 1 || st.oilPer > 0); // 过油生效
      const oilSat = oiled ? st.oilSat : 0;
      const kindSat = st.perKindSat * kinds;
      const oldFireSat = has('laohuo') ? st.grow : 0;
      let sat = st.sat + oilSat + soakSat + freshSat + sweetCalm + kindSat;
      if (oldFireSat) {
        sat += oldFireSat;
        hit('laohuo');
      }
      if (raw) sat *= SERVE.rawMult;
      if (liked) sat *= SERVE.like;
      if (hated) sat *= SERVE.hate;
      sat = Math.round(sat);
      const oilMult = oiled ? st.oilMult + st.oilPer * out.oilCells : 0;
      const spicyMult = st.perSpicy * out.spicy;
      const adjMult = st.adjMult * adjM;
      const freshMult = st.perFresh * selfOut(freshTagN, isFresh && st.fresh > 0);
      const calmMult = st.perCalm * calmAll;
      const sweetMult = st.perSweet * selfOut(sweetN, st.sweet);
      const mixMult = st.perMixLine * mixLineN;
      const kindMult = st.perKind * kinds;
      const mult = Math.round((st.mult + oilMult + spicyMult + adjMult + freshMult + calmMult + sweetMult + mixMult + kindMult) * 100) / 100;
      const xmult = st.xmult * (oiled ? st.oilXmult : 1);
      {
        const def = ITEM_DEFS[inst.defId];
        const f = (raw ? SERVE.rawMult : 1) * (liked ? SERVE.like : 1) * (hated ? SERVE.hate : 1);
        const burnSat = ((inst.ench && inst.ench.burn) || 0) * SERVE.spice.chili;
        addPart('sat', 'base', (def.baseDamage || 0) * f);
        addPart('sat', 'meta', growthOf(inst).dmg * f);
        addPart('sat', 'spicy', burnSat * f);
        addPart('sat', 'stew', ((inst.bonus || 0) + oldFireSat) * f);
        addPart('sat', 'oil', oilSat * f);
        addPart('sat', 'soak', soakSat * f);
        addPart('sat', 'fresh', freshSat * f);
        addPart('sat', 'calm', sweetCalm * f);
        addPart('sat', 'kind', kindSat * f);
        addPart('mult', 'base', ITEM_DEFS[inst.defId].mult || 0);
        addPart('mult', 'stew', inst.multBonus || 0);
        addPart('mult', 'oil', oilMult);
        addPart('mult', 'spicy', spicyMult);
        addPart('mult', 'soak', adjMult);
        addPart('mult', 'fresh', freshMult);
        addPart('mult', 'calm', calmMult + sweetMult);
        addPart('mult', 'kind', kindMult + mixMult);
        if (def.fused) out.parts.fusedSat += sat;
        if (steps) {
          const parts = [
            { metric: 'sat', label: '食材', value: def.baseDamage || 0 },
            { metric: 'sat', label: '冷库培养', value: growthOf(inst).dmg },
            { metric: 'sat', label: '辣椒', value: burnSat },
            { metric: 'sat', label: '慢炖', value: inst.bonus || 0 },
            { metric: 'sat', label: '过油', value: oilSat },
            { metric: 'sat', label: onSoup ? '汤格入味' : '入味', value: soakSat / (has('banyun') ? 2 : 1) },
            { metric: 'sat', label: '拌匀', rule: 'banyun', value: has('banyun') ? soakSat / 2 : 0 },
            { metric: 'sat', label: '鲜', value: freshSat / (has('xiansha') ? 2 : 1) },
            { metric: 'sat', label: '现杀', rule: 'xiansha', value: has('xiansha') ? freshSat / 2 : 0 },
            { metric: 'sat', label: '回甘', value: sweetCalm / (has('qingkou') ? 2 : 1) },
            { metric: 'sat', label: '清口', rule: 'qingkou', value: has('qingkou') ? sweetCalm / 2 : 0 },
            { metric: 'sat', label: '种类', value: kindSat },
            { metric: 'sat', label: '老火', rule: 'laohuo', value: oldFireSat },
            { metric: 'sat', label: '未熟', factor: raw ? SERVE.rawMult : 1 },
            { metric: 'sat', label: '爱吃', factor: liked ? SERVE.like : 1 },
            { metric: 'sat', label: '忌口', factor: hated ? SERVE.hate : 1 },
            { metric: 'mult', label: '食材', value: def.mult || 0 },
            { metric: 'mult', label: '收汁', value: inst.multBonus || 0 },
            { metric: 'mult', label: '过油', value: oilMult },
            { metric: 'mult', label: '辣', value: spicyMult },
            { metric: 'mult', label: st.adjSoak ? '邻近入味' : '相邻', value: adjMult },
            { metric: 'mult', label: '鲜', value: freshMult },
            { metric: 'mult', label: '安抚', value: calmMult },
            { metric: 'mult', label: '回甘', value: sweetMult },
            { metric: 'mult', label: '配菜', value: mixMult },
            { metric: 'mult', label: '种类', value: kindMult },
            { metric: 'xmult', label: '食材', value: st.xmult === 1 ? 0 : st.xmult },
            { metric: 'xmult', label: '过油', value: oiled && st.oilXmult !== 1 ? st.oilXmult : 0 },
          ];
          if (hatedRaw && !hated && sat) parts.push({ metric: 'rule', label: '不挑食', rule: 'butiao', value: 1 });
          const previousLength = steps.length;
          recordDishSteps(steps, out, inst, parts);
          if (steps.length > previousLength) {
            // Ensure the last beat uses the same snapshot as the committed dish.
            const final = { sat: out.sat + sat, addMult: out.addMult + mult, xMult: out.xMult * xmult, lineMult: 0 };
            steps.at(-1).values = { sat: final.sat, ...scoreFormula(final) };
          }
        }
      }
      out.dishes.push({ uid: inst.uid, sat, mult, xmult, calm: st.calm, grow: st.grow, cookLeft: raw ? st.cook - inst.cook : 0, raw, liked, hated, spicy: st.spicy, oiled, makesOil: st.oil, dyedSpicy: dyed.spicy.has(inst.uid), dyedSweet: dyed.sweet.has(inst.uid), onSoup: Boolean(st.onSoup) });
      out.sat += sat;
      out.addMult += mult;
      out.xMult *= xmult;
      out.calm += st.calm;
      out.count += 1;
      if (hated) out.hated += 1;
      if (raw) out.raw += 1;
    }
    // 成席：每一行、每一列按类别组合加倍率
    out.lines = evalLines(state.boardMask, b.griddleItems, state.setLevels, rules);
    const scoredLines = out.lines.filter((ln) => ln.done && ln.pattern.mult);
    const weightedSeats = SETS.perDish && out.sat > 0;
    for (const ln of scoredLines) {
      out.setsDone += 1;
      out.lineMult += ln.pattern.mult;
      if (steps && !weightedSeats) recordStep('seat', { line: ln });
      if (has('manhan') && ln.pattern.doubled) hit('manhan');
      if (has('pinpan') && ln.pattern.id === 'mix') hit('pinpan');
      if (has('jiangjiu') && ln.pattern.id === 'flush') hit('jiangjiu');
      if (has('guoyin') && ln.cats.includes('any')) hit('guoyin');
    }
    // 十轮迭代第 2 轮：席面按菜算（SETS.perDish）。每道菜只吃它所在的那一横、一竖：
    //   横着取它所在各行里最好的一席，竖着取各列里最好的一席，这道菜的饱腹 ×（1 + 横 + 竖）。
    //   所以好菜放在两席交叉的地方最值；不在任何一席里的菜只算原样。
    //   out.setMult 换算成“整块菜板平均下来的席面”，后面的算式不用改。
    if (weightedSeats) {
      const rowBest = new Map();
      const colBest = new Map();
      const lineBonus = (dish) => Math.round(((rowBest.get(dish.uid) || 0) + (colBest.get(dish.uid) || 0)) * 100) / 100;
      const weightedBonus = () => {
        const setSat = out.dishes.reduce((n, dish) => n + dish.sat * (1 + lineBonus(dish)), 0);
        return Math.round((setSat / out.sat - 1) * 1000) / 1000;
      };
      for (const ln of scoredLines) {
        const uids = new Set(ln.cells.map((c) => owner.get(`${c.x},${c.y}`)).filter(Boolean));
        const best = ln.dir === 'row' ? rowBest : colBest;
        for (const u of uids) best.set(u, Math.max(best.get(u) || 0, ln.pattern.mult));
        if (steps) recordStep('seat', { line: ln }, weightedBonus());
      }
      for (const dish of out.dishes) dish.lineMult = lineBonus(dish);
      out.lineMult = weightedBonus();
    }
    // 店规里直接加数的几块
    if (out.count) {
      const fusedN = rows.filter((r) => ITEM_DEFS[r.inst.defId].fused).length;
      if (has('zhaopai') && fusedN) {
        out.lineMult += 0.3 * fusedN;
        hit('zhaopai', `席面 +${fmtMult(0.3 * fusedN)}`);
        if (steps) recordStep('seat', { rule: 'zhaopai', text: out.ruleHits.zhaopai });
      }
      const lzh = (state.rules || []).find((r) => r.id === 'laozihao');
      if (lzh) {
        const v = Math.round(RULES.laozihao.grows * (1 + (lzh.n || 0)) * 100) / 100;
        out.addMult += v;
        addPart('mult', 'rule', v);
        hit('laozihao', `倍率 +${fmtMult(v)}`);
        if (steps) recordStep('mult', { rule: 'laozihao', text: out.ruleHits.laozihao });
      }
      if (has('jiachuan')) {
        const n = (state.stashItems || []).filter((x) => x.steeped).length;
        if (n) {
          out.addMult += 0.2 * n;
          addPart('mult', 'rule', 0.2 * n);
          hit('jiachuan', `倍率 +${fmtMult(0.2 * n)}`);
          if (steps) recordStep('mult', { rule: 'jiachuan', text: out.ruleHits.jiachuan });
        }
      }
      if (has('liubai') && out.count <= 3) {
        out.xMult *= 1.5;
        hit('liubai', '总数 ×1.5');
        if (steps) recordStep('mult', { rule: 'liubai', text: out.ruleHits.liubai });
      }
      if (has('yazhou') && b.serves === 1) {
        out.xMult *= 1.5;
        hit('yazhou', '总数 ×1.5');
        if (steps) recordStep('mult', { rule: 'yazhou', text: out.ruleHits.yazhou });
      }
      if (has('xiansha') && isFreeServe(b)) {
        const x = RULES.xiansha.x || 1.5;
        out.xMult *= x;
        hit('xiansha', `总数 ×${fmtMult(x)}`);
        if (steps) recordStep('mult', { rule: 'xiansha', text: out.ruleHits.xiansha });
      }
    }
    Object.assign(out, scoreFormula(out));
    out.addMult = Math.round(out.addMult * 100) / 100;
    out.lineMult = Math.round(out.lineMult * 100) / 100;
    return out;
  }

  const fmtMult = (m) => String(Math.round(m * 100) / 100);

  // ---------- 开桌 ----------
  function startBattle(state) {
    const enemyDef = state.chosenEnemy || getTableCandidates(state)[0];
    if (!enemyDef) return { ok: false, error: '还没有选客人。' };
    const { enchMap } = computeBackpackEnchantments(state.backpackItems);

    // 一件食材 = portions 张牌。手牌上限按食材件数算。
    const deckCards = [];
    let ingredientItemCount = 0;
    for (const it of state.backpackItems) {
      const def = ITEM_DEFS[it.defId];
      if (def && def.kind === 'tool') {
        // 厨具：变成技能牌，不算食材件数
        for (let p = 0; p < getPortions(it); p++) deckCards.push({ cardUid: nextUid('card'), sourceBpUid: it.uid, defId: it.defId });
        continue;
      }
      if (!def || def.kind !== 'ingredient') continue;
      ingredientItemCount += 1;
      const ench = enchMap.get(it.uid) || { burn: 0, salt: 0, garlic: 0 };
      const portions = getPortions(it);
      for (let p = 0; p < portions; p++) {
        deckCards.push({ cardUid: nextUid('card'), sourceBpUid: it.uid, defId: it.defId, ...growthFlags(it), ench: { ...ench } });
      }
    }
    if (ingredientItemCount === 0) return { ok: false, error: '背包里至少要有 1 件食材。' };

    const { cur: tier } = getDeckTier(ingredientItemCount);
    syncBoard(state); // 菜板可多开几格 = 背包里的拼板（第 15 轮）
    activeBoard = state.boardMask;

    const battle = {
      turn: 1,
      serves: SERVE.serves,
      servesMax: SERVE.serves,
      plays: SERVE.plays, // 出手：这回合还能放几张食材牌
      playsMax: SERVE.plays,
      tempCells: [], // 加长案板临时开的格子，这一桌结束时收回
      exhausted: [], // 消耗掉的技能牌
      discards: SERVE.discards || 0, // 倒掉：这一桌还能换几次牌
      drawCount: tier.draw,
      enemy: { ...enemyDef, hp: enemyDef.maxHp, anger: 0, intentIdx: 0 },
      drawPile: shuffle(deckCards),
      hand: [],
      discardPile: [],
      griddleItems: [],
      // 菜板每一格的状态。oil > 0 = 油格（出油留下的，这一桌内一直在）。特效也读这张表冒油泡。
      tiles: Array.from({ length: BOARD }, () => Array.from({ length: BOARD }, () => ({ oil: 0, water: 0, soup: 0 }))),
      spawnTarget: null,
      lastServe: null, // { sat, mult, total }
      floaters: [],
      enemyHurtFlash: false,
      playerHurtFlash: false,
      turnLog: [
        `${enemyDef.name}入座。`,
        `第 ${state.stageIndex + 1} 桌：${deckCards.length} 张牌，手牌 ${tier.draw} 张，可以上菜 ${SERVE.serves} 次。`,
      ],
    };

    for (const it of state.stashItems) it.fresh = false;
    for (const it of state.backpackItems) it.fresh = false;
    state.stashReport = [];
    state.defeatReason = '';

    state.battle = battle;
    state.screen = 'BATTLE';
    drawCards(state, battle.drawCount);
    return { ok: true };
  }

  function pushBattleLog(battle, msg) {
    battle.turnLog.unshift(msg);
    if (battle.turnLog.length > 30) battle.turnLog.length = 30;
  }

  function addFloater(battle, text, kind = 'dmg', target = 'enemy') {
    battle.floaters.push({ id: nextUid('fl'), text, kind, target, createdAt: Date.now() });
  }

  function drawCards(state, count) {
    const b = state.battle;
    if (!b) return 0;
    let drawn = 0;
    for (let i = 0; i < count; i++) {
      if (b.hand.length >= HAND_CAP) break;
      if (b.drawPile.length === 0) {
        if (b.discardPile.length === 0) break;
        b.drawPile = shuffle(b.discardPile);
        b.discardPile = [];
        pushBattleLog(b, '抽牌堆已空：将弃牌堆洗入抽牌堆。');
      }
      b.hand.push(b.drawPile.pop());
      drawn += 1;
    }
    return drawn;
  }

  // 回合结束时摸牌：没放出去的牌留在手里，补到手牌上限。
  function refillHand(state) {
    const b = state.battle;
    if (!b) return 0;
    // SERVE.minDraw：每回合至少摸几张（手里留着牌等更合适的时机，也不会摸不到新牌）；0 = 只补到手牌上限
    const need = Math.max(b.drawCount - b.hand.length, SERVE.minDraw || 0);
    return need > 0 ? drawCards(state, need) : 0;
  }

  // ---------- 放牌 ----------
  // 出手：每回合只能放 SERVE.plays 张食材牌，放哪几张、先放哪张是每回合的取舍。
  // 技能牌不占出手；被锅铲拿回手里的菜（card.kept）再放也不占。
  function playCardToGriddle(state, cardUid, x, y, rot = 0) {
    const b = state.battle;
    if (!b) return { ok: false, error: '不在营业中' };
    const idx = b.hand.findIndex((c) => c.cardUid === cardUid);
    if (idx < 0) return { ok: false, error: '手牌不存在' };
    const card = b.hand[idx];
    const def = ITEM_DEFS[card.defId];
    if (def.kind === 'tool') return playSkill(state, card, x, y);
    const kept = card.kept || null;
    const costs = !kept && !def.free; // 快手和锅铲拿回来的菜不占出手
    if (costs && b.plays <= 0) return { ok: false, error: '这回合的出手用完了。' };
    if (!canPlaceOnGriddle(b.griddleItems, def.shape, x, y, rot)) {
      return { ok: false, error: '这里放不下。按 R 旋转，或者先上菜腾出菜板。' };
    }
    b.hand.splice(idx, 1);
    if (costs) b.plays -= 1;
    card.kept = null;
    const inst = {
      uid: nextUid('g'),
      card,
      defId: card.defId,
      ...growthFlags(card),
      x,
      y,
      rotation: rot,
      cook: kept ? kept.cook : 0, // 在菜板上过了几次回合结束
      bonus: kept ? kept.bonus : 0, // 在菜板上长出来的饱腹
      multBonus: kept ? kept.multBonus : 0, // 收汁攒出来的倍率
      freePlay: !costs,
      wasKept: Boolean(kept),
      placedTurn: b.turn,
      ench: { ...(card.ench || { burn: 0, salt: 0, garlic: 0 }) },
    };
    b.griddleItems.push(inst);
    pushBattleLog(b, `放上${def.name}。`);
    // 热锅：出油的菜一放上就出油（拿回手里时，它刚出的油也收回）
    if (hasRule(state, 'reguo') && def.oil) {
      inst.hotOil = [];
      for (const c of instCells(inst)) {
        if (!isOilCell(b, c.x, c.y)) {
          b.tiles[c.y][c.x].oil = 1;
          inst.hotOil.push(c);
        }
      }
    }
    return { ok: true, inst };
  }

  // 这回合刚放上去的菜可以拿回手里（出手退回来）。
  function canTakeBack(state, uid) {
    const b = state.battle;
    const inst = b && b.griddleItems.find((g) => g.uid === uid);
    return Boolean(inst && inst.card && inst.placedTurn === b.turn);
  }
  function takeBack(state, uid) {
    const b = state.battle;
    if (!canTakeBack(state, uid)) return { ok: false, error: '过了回合的菜拿不回来。' };
    const inst = b.griddleItems.find((g) => g.uid === uid);
    b.griddleItems = b.griddleItems.filter((g) => g.uid !== uid);
    for (const c of inst.hotOil || []) b.tiles[c.y][c.x].oil = 0;
    if (inst.wasKept) inst.card.kept = { cook: inst.cook, bonus: inst.bonus || 0, multBonus: inst.multBonus || 0 };
    if (!inst.freePlay) b.plays += 1;
    b.hand.push(inst.card);
    return { ok: true };
  }

  // ---------- 倒掉 ----------
  // 把手里的一张牌放进弃牌堆，再摸 1 张。每桌 SERVE.discards 次。
  function discardCard(state, cardUid) {
    const b = state.battle;
    if (!b || state.screen !== 'BATTLE') return { ok: false, error: '不在营业中' };
    if ((b.discards || 0) <= 0) return { ok: false, error: '这一桌不能再倒掉了。' };
    const idx = b.hand.findIndex((c) => c.cardUid === cardUid);
    if (idx < 0) return { ok: false, error: '先选一张手牌。' };
    const [card] = b.hand.splice(idx, 1);
    card.kept = null;
    b.discards -= 1;
    const drawn = drawCards(state, 1); // 先摸再进弃牌堆：刚倒掉的那张不会马上被洗回来
    b.discardPile.push(card);
    pushBattleLog(b, `倒掉${ITEM_DEFS[card.defId].name}${drawn ? '，摸 1 张牌' : ''}。还能倒掉 ${b.discards} 次。`);
    return { ok: true };
  }

  // ---------- 技能牌 ----------
  // 手牌里的牌占几格：技能牌只指一个格子。
  function cardShape(card) {
    const def = ITEM_DEFS[card.defId] || {};
    return def.kind === 'tool' ? [[1]] : card.customShape || def.shape || [[1]];
  }
  function dishAt(battle, x, y) {
    return battle.griddleItems.find((g) => instCells(g).some((c) => c.x === x && c.y === y)) || null;
  }
  // 这张技能牌能不能用在 (x, y)
  function skillTarget(state, def, x, y) {
    const b = state.battle;
    if (def.target === 'none') return { ok: true };
    if (x < 0 || y < 0 || x >= BOARD || y >= BOARD) return { ok: false, error: '选菜板上的格子。' };
    const open = activeBoard.has(`${x},${y}`);
    if (def.target === 'cell') {
      if (!open) return { ok: false, error: '只能选开着的格子。' };
      if (isOilCell(b, x, y)) return { ok: false, error: '这一格已经是油格。' };
      return { ok: true };
    }
    if (def.target === 'dish') {
      const inst = dishAt(b, x, y);
      return inst ? { ok: true, inst } : { ok: false, error: '这一格没有菜。' };
    }
    if (def.target === 'edge') {
      if (open) return { ok: false, error: '这一格已经开着。' };
      if (!DIRS.some((d) => activeBoard.has(`${x + d.dx},${y + d.dy}`))) return { ok: false, error: '只能开紧挨着菜板的格子。' };
      return { ok: true };
    }
    return { ok: false, error: '用不了。' };
  }
  function playSkill(state, card, x, y) {
    const b = state.battle;
    const def = ITEM_DEFS[card.defId];
    const t = skillTarget(state, def, x, y);
    if (!t.ok) return t;
    b.hand = b.hand.filter((c) => c !== card);
    if (def.target === 'cell') {
      b.tiles[y][x].oil = 1;
      pushBattleLog(b, `${def.name}：1 格变成油格。`);
    } else if (def.target === 'dish') {
      const inst = t.inst;
      b.griddleItems = b.griddleItems.filter((g) => g.uid !== inst.uid);
      if (inst.card) {
        inst.card.kept = { cook: inst.cook, bonus: inst.bonus || 0, multBonus: inst.multBonus || 0 };
        b.hand.push(inst.card);
        pushBattleLog(b, `${def.name}：${ITEM_DEFS[inst.defId].name}回到手里。`);
      } else {
        pushBattleLog(b, `${def.name}：铲掉${ITEM_DEFS[inst.defId].name}。`);
      }
    } else if (def.target === 'edge') {
      state.boardMask.add(`${x},${y}`);
      b.tempCells.push(`${x},${y}`);
      pushBattleLog(b, `${def.name}：这一桌菜板多开 1 格。`);
    } else {
      const drawn = def.draw ? drawCards(state, def.draw) : 0;
      if (def.plays) b.plays += def.plays;
      pushBattleLog(b, `${def.name}：摸 ${drawn} 张牌，出手 +${def.plays || 0}。`);
    }
    if (def.exhaust) b.exhausted.push(card);
    else b.discardPile.push(card);
    return { ok: true, skill: true };
  }
  // 界面的落点预览和引擎用同一个判断
  function canPlayAt(state, cardUid, x, y, rot = 0) {
    const b = state.battle;
    const card = b && b.hand.find((c) => c.cardUid === cardUid);
    if (!card) return false;
    const def = ITEM_DEFS[card.defId];
    if (def.kind === 'tool') return skillTarget(state, def, x, y).ok;
    return (Boolean(card.kept) || Boolean(def.free) || b.plays > 0) && canPlaceOnGriddle(b.griddleItems, def.shape, x, y, rot);
  }

  // ---------- 结算一：上菜 ----------
  // 结算菜板上所有的菜：饱腹相加 × 倍率，计入客人的胃口。菜板清空，障碍一并清掉。
  // 快上（十轮迭代第 6 轮，SERVE.freshFree）：菜板上每道菜都是这回合放上的、而且都带鲜，这次上菜不算次数。
  function isFreeServe(b) {
    if (!SERVE.freshFree || !b) return false;
    const dishes = b.griddleItems.filter((g) => ITEM_DEFS[g.defId] && ITEM_DEFS[g.defId].kind === 'ingredient');
    if (!dishes.length || dishes.length !== b.griddleItems.length) return false;
    return dishes.every((g) => g.placedTurn === b.turn && cardStats(g).fresh > 0);
  }

  function inspectServe(state, steps) {
    const b = state.battle;
    if (!b || state.screen !== 'BATTLE') return { ok: false, error: '不在营业中' };
    const free = isFreeServe(b);
    if (b.serves <= 0 && !free) return { ok: false, error: '上菜次数用完了。' };
    const score = scoreBoard(state, steps);
    if (score.count === 0) return { ok: false, error: '菜板上没有菜。' };
    return { ok: true, score, free };
  }

  function previewServe(state) {
    const steps = [];
    const result = inspectServe(state, steps);
    return { ...result, steps };
  }

  function serveBoard(state) {
    const result = inspectServe(state);
    if (!result.ok) return result;
    const b = state.battle;
    const { score: sc, free } = result;

    if (!free) b.serves -= 1;
    else {
      pushBattleLog(b, '快上：全是刚放上的鲜菜，这次上菜不算次数。');
      // 汤格：快上的菜占过的格子留下鲜汤（这一桌一直在）
      if (SERVE.soup) {
        let n = 0;
        const wet = (x, y) => {
          if (x < 0 || y < 0 || x >= BOARD || y >= BOARD || isSoupCell(b, x, y)) return;
          b.tiles[y][x].soup = 1;
          n += 1;
        };
        // SERVE.soup === 'cross'：连四周一圈也溅上（只占的格子太少，一桌 4 回合攒不起来）
        for (const g of b.griddleItems) for (const c of instCells(g)) {
          wet(c.x, c.y);
          if (SERVE.soup === 'cross') for (const d of DIRS) wet(c.x + d.dx, c.y + d.dy);
        }
        if (n) pushBattleLog(b, `${n} 格留下鲜汤。`);
      }
      // 越卖越鲜：快上的每道菜，背包里那件食材（和它的每张牌）鲜永久 +freshGrow，最多 +freshGrowMax
      const grow = SERVE.freshGrow || 0;
      if (grow) {
        const srcs = new Set(b.griddleItems.map((g) => g.card && g.card.sourceBpUid).filter(Boolean));
        for (const uid of srcs) {
          const bp = state.backpackItems.find((x) => x.uid === uid);
          if (!bp || (bp.freshUp || 0) >= SERVE.freshGrowMax) continue;
          bp.freshUp = Math.min(SERVE.freshGrowMax, (bp.freshUp || 0) + grow);
          for (const c of b.drawPile.concat(b.hand, b.discardPile, b.griddleItems.map((g) => g.card).filter(Boolean))) if (c.sourceBpUid === uid) c.freshUp = bp.freshUp;
        }
      }
    }
    b.enemy.hp = Math.max(0, b.enemy.hp - sc.total);
    // 上了菜，客人不催了
    b.enemy.wait = 0;
    b.servedThisTurn = true;
    if (sc.hated) b.enemy.anger += sc.hated * SERVE.hateAnger;
    // 回锅：饱腹最高的那道菜留在菜板上（障碍照样清掉）
    let keep = null;
    if (hasRule(state, 'huiguo')) {
      const top = sc.dishes.slice().sort((p, q) => q.sat - p.sat)[0];
      keep = top ? b.griddleItems.find((g) => g.uid === top.uid) : null;
    }
    for (const inst of b.griddleItems) if (inst.card && inst !== keep) b.discardPile.push(inst.card);
    b.griddleItems = keep ? [keep] : [];
    if (keep) {
      keep.hotOil = null;
      keep.placedTurn = 0; // 不再算“这回合放上的”：拿不回手里，鲜也不再加
      pushBattleLog(b, `回锅：${ITEM_DEFS[keep.defId].name}留在菜板上。`);
    }
    b.lastServe = { sat: sc.sat, mult: sc.mult, total: sc.total, setsDone: sc.setsDone, lineMult: sc.lineMult };
    b.enemyHurtFlash = true;
    addFloater(b, `饱腹 +${sc.total}`, 'dmg', 'enemy');
    pushBattleLog(b, `上菜：饱腹 ${sc.sat} × 倍率 ${fmtMult(sc.mult)} = ${sc.total}。${sc.setsDone ? `成席 ${sc.setsDone} 席，席面 ×${fmtMult(sc.setMult)}。` : ''}${sc.hated ? `忌口 ${sc.hated} 道。` : ''}还能上菜 ${b.serves} 次。`);

    if (checkBattleEnd(state)) return { ok: true, score: sc };
    if (b.serves <= 0) {
      state.defeatReason = `上菜次数用完，${b.enemy.name}没有吃饱。`;
      state.logs.unshift(state.defeatReason);
      state.screen = 'DEFEAT';
    }
    return { ok: true, score: sc };
  }

  // ---------- 结算二：回合结束 ----------
  // 菜板上的菜触发（做熟 / 慢炖 / 出油 / 安抚）→ 客人行动 → 摸牌。
  function endTurn(state) {
    const b = state.battle;
    if (!b || state.screen !== 'BATTLE') return;
    b.floaters = [];
    b.enemyHurtFlash = false;
    b.playerHurtFlash = false;

    let cookedNow = 0;
    let grewNow = 0;
    let oilNow = 0;
    let marinatedNow = 0;
    // 收汁看的是菜板上带慢炖的菜有几道
    const stewCount = b.griddleItems.filter((g) => ITEM_DEFS[g.defId]?.kind === 'ingredient' && cardStats(g).grow > 0).length;
    for (const inst of b.griddleItems) {
      const def = ITEM_DEFS[inst.defId];
      if (!def || def.kind !== 'ingredient') continue;
      const st = cardStats(inst);
      inst.cook += 1;
      if (st.reduce && stewCount) inst.multBonus = Math.round(((inst.multBonus || 0) + st.reduce * stewCount) * 100) / 100;
      if (st.cook > 0 && inst.cook === st.cook) cookedNow += 1;
      if (st.grow) {
        inst.bonus = (inst.bonus || 0) + st.grow;
        grewNow += 1;
      }
      if (st.oil) {
        // 出油：这道菜占的格子变成油格
        for (const c of instCells(inst)) {
          if (!isOilCell(b, c.x, c.y)) {
            b.tiles[c.y][c.x].oil = 1;
            oilNow += 1;
          }
        }
      }
      // 鲜菜放上的那一回合没上菜：入味 +SERVE.marinate，只加一次（第 13 轮，以前叫“腌”）
      if (SERVE.marinate && st.fresh > 0 && inst.placedTurn === b.turn && !inst.marinated) {
        inst.marinated = SERVE.marinate;
        marinatedNow += 1;
      }
    }
    const calm = scoreBoard(state).calm;
    if (cookedNow || grewNow || oilNow || marinatedNow) {
      pushBattleLog(
        b,
        `菜板：${cookedNow ? `${cookedNow} 道菜做熟。` : ''}${grewNow ? `${grewNow} 道菜慢炖。` : ''}${oilNow ? `${oilNow} 格变成油格。` : ''}${marinatedNow ? `${marinatedNow} 道鲜菜入味。` : ''}`
      );
    }

    const intent = getCurrentIntent(b);
    // 和气生财：这次没用上的安抚，每 3 点换 1 小费
    if (hasRule(state, 'heqi')) {
      const need = intent ? (intent.damage || 0) + extraDamage(b) : 0;
      const gain = Math.floor(Math.max(0, calm - need) / 3);
      if (gain) {
        state.tips += gain;
        addFloater(b, `小费 +${gain}`, 'heal', 'player');
        pushBattleLog(b, `和气生财：多出来的安抚换了 ${gain} 小费。`);
      }
    }
    const waitNext = intent ? waitDamage(b) : 0; // 这回合没上菜：催菜涨到这么多（入座那一回合不算）
    if (intent) {
      executeEnemyIntent(state, intent, calm);
      b.enemy.intentIdx += 1;
    } else {
      pushBattleLog(b, `${b.enemy.name}点完菜了。`);
    }
    b.enemy.wait = waitNext;
    b.servedThisTurn = false;
    if (state.playerHp <= 0) {
      state.defeatReason = '生命归零。';
      state.screen = 'DEFEAT';
      return;
    }

    b.turn += 1;
    b.plays = b.playsMax;
    const drawn = refillHand(state);
    b.spawnTarget = computeSpawnTarget(b);
    if (drawn) pushBattleLog(b, `第 ${b.turn} 回合：摸 ${drawn} 张牌。`);
  }

  // 催菜：这回合没上菜，客人等得更火，这一次和以后每次伤害再 + SERVE.waitAnger（叠加），上一次菜就消。
  // 回合结束时客人额外加的伤害 = 忌口攒的 + 催菜（这回合还没上菜的话，算上这回合再涨的那一截）
  function extraDamage(b) {
    if (!b) return 0;
    const wait = b.servedThisTurn ? 0 : (b.enemy.wait || 0) + (SERVE.waitAnger || 0);
    return (b.enemy.anger || 0) + wait;
  }
  function waitDamage(b) {
    return b && !b.servedThisTurn ? (b.enemy.wait || 0) + (SERVE.waitAnger || 0) : 0;
  }

  // calm：这次回合结束时菜板给的安抚
  function executeEnemyIntent(state, intent, calm) {
    const b = state.battle;
    const anger = b.enemy.anger || 0;
    const wait = waitDamage(b);
    const rawDmg = (intent.damage || 0) + anger + wait;
    b.enemy.anger = 0;

    if (intent.type === 'steal_top') {
      const top = scoreBoard(state).dishes.slice().sort((p, q) => q.sat - p.sat)[0];
      if (top) {
        const inst = b.griddleItems.find((g) => g.uid === top.uid);
        b.griddleItems = b.griddleItems.filter((g) => g.uid !== top.uid);
        if (inst.card) b.discardPile.push(inst.card);
        addFloater(b, '偷吃', 'heal', 'enemy');
        pushBattleLog(b, `${b.enemy.name}吃掉了菜板上的${ITEM_DEFS[inst.defId].name}，不计入胃口。`);
      }
    }

    if (intent.type === 'attack_spawn' && intent.spawnId) {
      const spDef = ITEM_DEFS[intent.spawnId];
      const slot = b.spawnTarget;
      if (!slot) {
        pushBattleLog(b, `菜板没有空位：${spDef.name}没有落下。`);
      } else if (canPlaceOnGriddle(b.griddleItems, spDef.shape, slot.x, slot.y, slot.rotation)) {
        b.griddleItems.push({ uid: nextUid('obs'), defId: intent.spawnId, x: slot.x, y: slot.y, rotation: slot.rotation, cook: 0 });
        pushBattleLog(b, `${b.enemy.name}在菜板上放置${spDef.name}。`);
      } else {
        addFloater(b, '挡下', 'blk', 'player');
        pushBattleLog(b, `落点被占：${spDef.name}没有落下。`);
      }
      b.spawnTarget = null;
    }

    if (intent.type === 'douse') {
      let n = 0;
      for (const inst of b.griddleItems) {
        if (ITEM_DEFS[inst.defId]?.cook && inst.cook > 0) {
          inst.cook = 0;
          n += 1;
        }
      }
      if (n) pushBattleLog(b, `${b.enemy.name}泼水：${n} 道菜变回生的。`);
    }

    if (rawDmg > 0) {
      const blocked = Math.min(calm, rawDmg);
      const hpLoss = rawDmg - blocked;
      if (hpLoss > 0) {
        state.playerHp = Math.max(0, state.playerHp - hpLoss);
        b.playerHurtFlash = true;
        addFloater(b, `-${hpLoss} HP`, 'dmg', 'player');
      } else {
        addFloater(b, `安抚 ${blocked}`, 'blk', 'player');
      }
      pushBattleLog(b, `${b.enemy.name}造成 ${rawDmg} 点伤害${anger > 0 ? `，其中忌口 ${anger} 点` : ''}${wait > 0 ? `，催菜 ${wait} 点` : ''}。安抚抵消 ${blocked} 点，失去 ${hpLoss} 点生命。`);
    }
  }

  // 旧界面代码里还留着「拖熟菜上盘」的入口，这一版没有单道起锅。
  function isItemReadyToDish() {
    return false;
  }
  function checkBattleEnd(state) {
    const b = state.battle;
    if (!b) return false;
    if (b.enemy.hp <= 0) {
      // Already resolved (this is called from several places in one action): do not pay out twice.
      if (state.screen !== 'BATTLE') return true;
      const downLine = `${b.enemy.name}吃撑倒下，拖进后厨。`;
      pushBattleLog(b, downLine);
      state.logs.unshift(downLine);
      // 喂倒后回血；剩下的上菜次数换成小费（照小丑牌：省下的出牌换钱）
      state.lastHeal = SERVE.winHeal;
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + state.lastHeal);
      state.lastTips = ECON.tipWin + b.serves * ECON.tipPerServe;
      state.tips += state.lastTips;
      for (const r of state.rules || []) if (RULES[r.id].grows) r.n = (r.n || 0) + 1; // 老字号：每喂倒一桌涨一次
      // 加长案板临时开的格子收回
      for (const key of b.tempCells || []) state.boardMask.delete(key);
      b.tempCells = [];
      if (state.stageIndex >= TABLE_COUNT - 1) {
        state.screen = 'VICTORY';
      } else {
        // 送一块小格子块（进冷库，自己拖进背包）
        state.lastBag = shuffle(SERVE.winBags)[0];
        giveItem(state, state.lastBag);
        // 每喂倒两桌（第 1、3、5… 桌）再送一块拼板，也进冷库：菜板要变大，得把它放进背包（第 15 轮，以前每桌菜板直接 +1 格）
        state.lastSlab = state.stageIndex % SERVE.slabEvery === 0 && slabsOwned(state) < SERVE.slabMax && giveItem(state, 'slab') ? 'slab' : null;
        // One table has passed: the 冷库 grows before the loot goes in (new loot does not age yet).
        ageStash(state);
        // Generate up to 3 distinct reward choices (body parts) from the fallen diner's dropPool,
        // plus its seat (a special 冷库 cell) as one more thing that can be kept instead.
        // 招牌部位先上（最多 2 件，多了随机），剩下的位置随机补普通部位
        const drops = b.enemy.dropPool || [];
        const prize = shuffle((b.enemy.prize || []).filter((id) => drops.includes(id))).slice(0, 2);
        const pool = [...prize, ...shuffle(drops.filter((id) => !prize.includes(id)))];
        state.rewardChoices = pool.slice(0, 3).map((defId) => ({
          uid: nextUid('rw'),
          defId,
        }));
        // 它的座位：一件冷库器具
        if (b.enemy.seat && ITEM_DEFS[b.enemy.seat]) state.rewardChoices.push({ uid: nextUid('rw'), defId: b.enemy.seat });
        state.rewardPicks = Math.min(b.enemy.picks || 1, state.rewardChoices.length);
        state.rewardTaken = 0;
        state.screen = 'REWARD';
      }
      return true;
    }
    return false;
  }

  // Out-of-run ingredient mutation: compress pork 2x2 -> 2x1 OR rocket shroom!
  function mutateBackpackItem(state, uid) {
    if (state.mutatePoints <= 0) return { ok: false, error: '没有变异点数。每喂倒 1 桌获得 1 点。' };
    const it = state.backpackItems.find((x) => x.uid === uid);
    if (!it) return { ok: false, error: '找不到物品' };
    if (it.defId === 'pork' && !it.customShape) {
      it.customShape = [[1, 1]];
      state.mutatePoints -= 1;
      return { ok: true, msg: '五花肉变为 2×1。' };
    }
    if (it.defId === 'shroom' && !it.directionalUp) {
      it.directionalUp = true;
      state.mutatePoints -= 1;
      return { ok: true, msg: '菌菇变为定向菌菇：只向上膨胀，饱腹提高 6 点。' };
    }
    return { ok: false, error: '这件物品不能变异。可变异：五花肉、菌菇。' };
  }

  return {
    DIRS,
    STASH_W,
    STASH_H,
    HAND_CAP,
    canPlaceInStash,
    findFreeInStash,
    growthFlags,
    growthOf,
    getPortions,
    gearRing,
    gearsAround,
    gearAuras,
    previewStashGrowth,
    ageStash,
    refreshBagMask,
    canPlaceBag,
    itemsOnBag,
    moveBag,
    bagFromStash,
    bagToStash,
    findBagSpot,
    checkBattleEnd,
    takeReward,
    nextTable,
    getTableCandidates,
    chooseTable,
    toggleStockPick,
    confirmStockPick,
    getItemShape,
    rotateShape,
    getCells,
    canPlaceInBackpack,
    findFreeInBackpack,
    computeBackpackEnchantments,
    createInitialGameState,
    createBoardMask,
    isBoardCellOpen,
    canOpenBoardCell,
    openBoardCell,
    boardCap,
    syncBoard,
    slabsOwned,
    openShop,
    canPlaceOnGriddle,
    startBattle,
    getCurrentIntent,
    extraDamage,
    waitDamage,
    getSpawnTargetCells,
    playCardToGriddle,
    canTakeBack,
    takeBack,
    cardStats,
    boardLines,
    setPattern,
    evalLines,
    catOf,
    dayOf,
    slotOf,
    nextDayStart,
    catOfInst,
    steepOf,
    fusionPlan,
    fusionFor,
    rerollShop,
    rerollPrice,
    toggleLock,
    sellItem,
    sellPrice,
    hasRule,
    sellRule,
    ruleSellPrice,
    startersTouching,
    discardCard,
    isOilCell,
    isSoupCell,
    scoreBoard,
    previewServe,
    fmtMult,
    serveBoard,
    isFreeServe,
    isItemReadyToDish,
    endTurn,
    mutateBackpackItem,
    cardShape,
    canPlayAt,
    fxText,
    canAfford,
    giveItem,
    NODES,
    chooseRoute,
    buyShop,
    leaveNode,
    getEvent,
    chooseEvent,
    getEnemyDef,
    bossBrief,
  };
})();
