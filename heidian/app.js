// Minimalist, Glanceable, Single-Screen UI Controller
// Zero permanent log/tutorial walls — inline spatial shove arrows + on-demand hover tooltips!

(() => {
  const D = window.GS_DATA;
  const S = window.GS_SPRITES;
  const SC = window.GS_SCENES;
  const { vfx } = window.GS_VFX;
  const E = window.GS_ENGINE;
  const { sfx } = D;

  let state = E.createInitialGameState();

  let ui = {
    prepHolding: null,
    prepInspectUid: null,
    prepHoverCell: null,
    stashHoverCell: null,
    selectedCardUid: null,
    cardRot: 0,
    griddleHoverCell: null,
    selectedGriddleUid: null,
    toastText: null,
    toastTimer: null,
    tooltip: null, // { title, badge, desc, chipsHtml, x, y }
  };

  // Pointer drag in progress (null when idle). See the "Drag & drop" section further down.
  // { kind: 'card' | 'dish' | 'prep', uid, defId, shape, rot, from, srcEl, spriteOpts,
  //   pointerId, startX, startY, x, y, active, ghost, ghostW, ghostH, drop, fpKey }
  let drag = null;
  let serving = null;
  let turnSettling = false;
  let swallowClick = false; // eat the click the browser may synthesize right after a drag
  let swallowContextMenuUntil = 0; // eat the context menu of a right-click that rotated a drag

  function showToast(msg) {
    ui.toastText = msg;
    if (ui.toastTimer) clearTimeout(ui.toastTimer);
    ui.toastTimer = setTimeout(() => {
      ui.toastText = null;
      renderToastOnly();
    }, 2200);
    renderToastOnly();
  }

  function renderToastOnly() {
    let el = document.getElementById('gs-toast');
    if (!ui.toastText) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'gs-toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = ui.toastText;
  }

  function renderTooltipOnly() {
    let el = document.getElementById('gs-tooltip');
    if (!ui.tooltip) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'gs-tooltip';
      el.className = 'px-tooltip';
      document.body.appendChild(el);
    }
    if (ui.tooltip.kwOnly) {
      // 卡面上已经写了规则文本：悬停只解释其中的词条，没有词条就不弹。
      const foot = keywordFooter(ui.tooltip.desc);
      if (!foot) {
        el.remove();
        return;
      }
      el.className = 'px-tooltip kw-only';
      el.innerHTML = foot;
    } else {
      el.className = 'px-tooltip';
      el.innerHTML = `
      <div class="px-tooltip-head">
        <span>${ui.tooltip.title}</span>
        <span style="font-size:9.5px;color:var(--muted);">${ui.tooltip.badge || ''}</span>
      </div>
      ${ui.tooltip.chipsHtml ? `<div class="stat-chips" style="margin-bottom:5px;">${ui.tooltip.chipsHtml}</div>` : ''}
      <div class="tip-desc">${ui.tooltip.desc}</div>
      ${keywordFooter(`${ui.tooltip.desc} ${ui.tooltip.chipsHtml || ''}`)}
    `;
    }
    // Position after filling it, so the real height keeps it on screen (tooltips now carry more).
    const h = el.offsetHeight || 130;
    let left = Math.min(window.innerWidth - 240, ui.tooltip.x + 16);
    let top = Math.min(window.innerHeight - h - 8, ui.tooltip.y + 14);
    const a = ui.tooltip.anchor;
    if (a) {
      // 卡牌的词条解释贴在牌的上方，不挡牌面
      left = Math.min(window.innerWidth - 220, a.left + a.width / 2 - 105);
      top = a.top - h - 10;
      if (top < 8) top = a.bottom + 10;
    }
    el.style.left = `${Math.max(8, left)}px`;
    el.style.top = `${Math.max(8, top)}px`;
  }

  // 说明里出现了哪些关键词，就在提示框底部附上哪些解释；解释里提到的关键词也带一层。
  function keywordFooter(desc) {
    const text = String(desc || '').replace(/<[^>]+>/g, ' ');
    const picked = [];
    const scan = (str) => {
      for (const kw of D.KEYWORDS) if (str.includes(kw[0]) && !picked.includes(kw)) picked.push(kw);
    };
    scan(text);
    // 解释里提到的关键词再带两层（鲜 → 快上 → 汤格，第 14 轮）
    for (let depth = 0, from = 0; depth < 2; depth++) {
      const to = picked.length;
      for (let i = from; i < to; i++) scan(picked[i][1]);
      from = to;
    }
    if (!picked.length) return '';
    return `<div class="tip-kws">${picked.map((kw) => `<div><b>${kw[0]}</b>${kw[1]}</div>`).join('')}</div>`;
  }

  function clearTooltip() {
    if (ui.tooltip) {
      ui.tooltip = null;
      renderTooltipOnly();
    }
  }

  function renderMiniShape(shape, rot = 0) {
    const r = E.rotateShape(shape, rot);
    const cols = r[0].length;
    let html = `<span class="mini-shape" style="grid-template-columns: repeat(${cols}, 6px)">`;
    for (let y = 0; y < r.length; y++) {
      for (let x = 0; x < cols; x++) {
        html += `<span class="mini-sq ${r[y][x] ? '' : 'empty'}"></span>`;
      }
    }
    html += `</span>`;
    return html;
  }

  // ---------- 卡面 ----------
  // 规则文本由数值生成：一句一个效果，词条标金色，解释只在悬停时出现。
  // 被调料、冷库或慢炖提高过的数字标绿。
  const kw = (word) => `<b class="kw">${word}</b>`;
  function cardLines(defId, extra = {}) {
    const def = D.ITEM_DEFS[defId];
    if (!def) return [];
    if (def.kind !== 'ingredient') return String(def.shortDesc || '').split('<br>');
    const st = E.cardStats({ defId, ...extra });
    const base = E.cardStats({ defId });
    const num = (v, b0) => `<span class="num ${v > b0 ? 'up' : ''}">${v}</span>`;
    const lines = [];
    if (st.sat) lines.push(`饱腹 ${num(st.sat, base.sat)}。`);
    if (st.mult) lines.push(`倍率 +<span class="num ${st.mult > base.mult ? 'up' : ''}">${E.fmtMult(st.mult)}</span>。`);
    if (st.xmult > 1) lines.push(`倍率 ×${E.fmtMult(st.xmult)}。`);
    if (st.perSpicy) lines.push(`每道${kw('辣')}的菜，倍率 +${E.fmtMult(st.perSpicy)}。`);
    if (st.cook) lines.push(`${kw('做熟')} ${st.cook}。`);
    if (st.grow) lines.push(`${kw('慢炖')} ${st.grow}。`);
    if (st.reduce) lines.push(`${kw('收汁')} ${E.fmtMult(st.reduce)}。`);
    if (st.soak) lines.push(`${kw('入味')} ${num(st.soak, base.soak)}。`);
    if (st.fresh) lines.push(`${kw('鲜')} ${num(st.fresh, base.fresh)}。`);
    if (st.free) lines.push(`${kw('快手')}。`);
    if (st.adjMult) lines.push(`相邻的每道${st.adjSoak ? `带${kw('入味')}的` : ''}菜，倍率 +${E.fmtMult(st.adjMult)}。`);
    if (st.perFresh) lines.push(`这回合放上的每道别的${kw('鲜')}菜，倍率 +${E.fmtMult(st.perFresh)}。`);
    if (st.perKindSat) lines.push(`菜板上每有 1 类菜，饱腹 +${st.perKindSat}。`);
    if (st.perKind) lines.push(`菜板上每有 1 类菜，倍率 +${E.fmtMult(st.perKind)}。`);
    if (st.calm) lines.push(`${kw('安抚')} ${num(st.calm, base.calm)}。`);
    if (st.sweet) lines.push(`${kw('回甘')}。`);
    if (st.perCalm) lines.push(`每 1 点${kw('安抚')}，倍率 +${E.fmtMult(st.perCalm)}。`);
    if (st.perSweet) lines.push(`每道别的${kw('回甘')}菜，倍率 +${E.fmtMult(st.perSweet)}。`);
    if (st.oil) lines.push(`${kw('出油')}。`);
    const oilFx = [];
    if (st.oilSat) oilFx.push(`饱腹 +${num(st.oilSat, base.oilSat)}`);
    if (st.oilMult) oilFx.push(`倍率 +${E.fmtMult(st.oilMult)}`);
    if (st.oilXmult > 1) oilFx.push(`倍率 ×${E.fmtMult(st.oilXmult)}`);
    if (st.oilPer) oilFx.push(`每个${kw('油格')}，倍率 +${E.fmtMult(st.oilPer)}`);
    if (oilFx.length) lines.push(`${kw('过油')}：${oilFx.join('，')}。`);
    if (st.spicy) lines.push(`${kw('辣')}。`);
    if (def.spreadSpicy) lines.push(`${kw('染辣')}。`);
    if (def.spreadSweet) lines.push(`${kw('染甜')}。`);
    // 合成菜改成席的规则
    if (def.lineBonus) lines.push(`它所在的每一席，${kw('席面')} +${E.fmtMult(def.lineBonus)}。`);
    if (def.nearAsFlush) lines.push(`它所在的席，${kw('主配')}算${kw('清一色')}。`);
    if (def.mixBonus) lines.push(`${kw('配菜')} ${E.fmtMult(def.mixBonus)}。`);
    if (st.perMixLine) lines.push(`它所在的一横、一竖里，每道别的${kw('配菜')}，倍率 +${E.fmtMult(st.perMixLine)}。`);
    return lines;
  }

  // 类别（含同时算两类的 'a|b'）：标签、短字、颜色
  function catInfo(c) {
    if (!c) return null;
    const parts = String(c).split('|').map((p) => D.CATS[p]).filter(Boolean);
    if (!parts.length) return null;
    if (parts.length === 1) return parts[0];
    return {
      label: parts.map((p) => p.label).join('/'),
      short: parts.map((p) => p.short).join(''),
      color: parts[0].color,
      bg: `linear-gradient(90deg, ${parts[0].color} 50%, ${parts[1].color} 50%)`,
    };
  }

  function typeLabel(def, extra = {}) {
    if (def.kind === 'spice') return '调料';
    if (def.kind === 'starter') return '引子';
    if (def.kind === 'conduit') return '导管';
    if (def.kind === 'obstacle') return '障碍';
    if (def.kind === 'tool') return '技能';
    if (def.kind === 'gear') return '冷库器具';
    if (def.kind === 'bag') return '背包格子块';
    if (def.kind === 'slab') return '拼板';
    // 类别：成席看的就是这个，所以前面带一个类别色的小方块（和菜板上的角标同色）
    // 冷库里串过味的：按串成的那一类
    const steep = E.steepOf(extra);
    const cat = catInfo(steep ? steep.cat : def.cat);
    return (
      (cat ? `<i class="cat-dot" style="background:${cat.bg || cat.color};"></i>${cat.label}${steep ? '（串味）' : ''}` : '配料') +
      (def.fused ? ' · 合成' : def.rare ? ' · 招牌' : '')
    );
  }
  // 菜板上一道菜的类别角标（串过味的按串成的那一类）
  function catChip(inst) {
    const cat = catInfo(E.catOfInst(inst));
    return cat ? `<span class="cat-chip" style="background:${cat.bg || cat.color};">${cat.short}</span>` : '';
  }
  // 成席的标签：横席贴在最右一格的右边，竖席贴在最下一格的下面。
  // 成了：写菜式和倍率；没成：一格一个小方块（放了菜的是类别色，空着的是空心）；被障碍占住：✕。
  function lineKey(line) {
    const { x, y } = line.cells[0];
    return `${line.dir}:${x},${y}`;
  }

  function renderSetTags(lines, cellPx, gapPx) {
    const step = cellPx + gapPx;
    return lines
      .map((ln) => {
        const last = ln.cells[ln.cells.length - 1];
        const pos =
          ln.dir === 'row'
            ? `left:${(last.x + 1) * step - 1}px;top:${last.y * step + cellPx / 2}px;`
            : `left:${last.x * step + cellPx / 2}px;top:${(last.y + 1) * step - 1}px;`;
        let inner;
        if (ln.done) inner = `<b>${ln.pattern.name}</b><i>${ln.pattern.mult ? `+${E.fmtMult(ln.pattern.mult)}` : '—'}</i>`;
        else if (ln.blocked) inner = '<b class="x">✕</b>';
        else
          inner = `<span class="set-dots ${ln.dir}">${ln.cats
            .map((c) => (c ? `<i style="background:${(catInfo(c) || {}).bg || (catInfo(c) || {}).color || '#888'};"></i>` : '<i class="empty"></i>'))
            .join('')}</span>`;
        return `<div class="set-tag ${ln.dir} ${ln.done ? `done ${ln.pattern.id}` : ''} ${ln.blocked ? 'blocked' : ''}" data-score-line="${lineKey(ln)}" style="${pos}">${inner}</div>`;
      })
      .join('');
  }

  // 一张牌的正面：左上角占格，名字，图，类型，规则文本。手牌、进货、留部位用同一张。
  function renderCardFace(defId, extra = {}, opts = {}) {
    const def = D.ITEM_DEFS[defId];
    if (!def) return '';
    const isIng = def.kind === 'ingredient';
    // 短句并排，长句（招牌的那一句）自己占一行并允许换行
    const text = cardLines(defId, extra)
      .map((l) => `<span class="${isIng && l.replace(/<[^>]+>/g, '').length <= 11 ? 'cs' : 'cl'}">${l}</span>`)
      .join('');
    return `
      <span class="cf-shape">${renderMiniShape(def.shape, opts.rot || 0)}</span>
      <span class="cf-name" style="background:${def.color};">${def.name}</span>
      <span class="cf-art">${S.cardArt?.(defId) || S.getSprite(defId)}</span>
      <span class="cf-type ${def.rare ? 'rare' : ''}">${typeLabel(def, extra)}${opts.count ? ` · ${opts.count} 张` : ''}</span>
      <span class="cf-text">${text}</span>`;
  }

  // 提示框里的规则文本（和卡面同一份）
  function itemDesc(defId, extra = {}) {
    return cardLines(defId, extra).join('<br>');
  }

  // 提示框里的小标签：只放卡面文字里没有的东西（冷库发育、调料的作用范围）。
  function renderItemChips(defId, extra = {}) {
    const def = D.ITEM_DEFS[defId];
    if (!def) return '';
    const chips = [];
    if (def.kind === 'ingredient') {
      if (extra.aged) chips.push({ k: 'ice', t: `熟成 ${extra.aged} 次` });
      if (extra.chilled) chips.push({ k: 'ice', t: '冰镇' });
      if (extra.smoked) chips.push({ k: 'ice', t: '烟熏' });
      if (extra.fermented) chips.push({ k: 'ice', t: '发酵' });
      if (extra.steeped) chips.push({ k: 'ice', t: `串味：${D.ITEM_DEFS[extra.steeped].name}` });
    } else {
      chips.push(...(def.chips || []));
    }
    return chips.map((c) => `<span class="schip ${c.k}">${c.t}</span>`).join('');
  }

  // Corner marks for what an item has gained in the 冷库 (shown in both grids).
  function growthDots(it) {
    const dots = [];
    if (it.aged) dots.push(`<span class="ench-dot grow-num">+${it.aged * D.GROWTH.aged.dmg}</span>`);
    if (it.chilled) dots.push(`<span class="ench-dot">${S.icon('ui_chill', 9)}</span>`);
    if (it.smoked) dots.push(`<span class="ench-dot">${S.icon('ui_flame', 9)}</span>`);
    if (it.fermented) dots.push(`<span class="ench-dot">${S.icon('ui_cards', 9)}</span>`);
    // 串过味：一个类别色的小方块，写类别的头一个字
    if (it.steeped) {
      const c = D.CATS[E.catOfInst(it)];
      dots.push(`<span class="ench-dot steep-dot" style="background:${c.color};">${c.short}</span>`);
    }
    return dots;
  }

  function cardBadge(it) {
    const def = D.ITEM_DEFS[it.defId];
    if (def.kind === 'tool') return `${E.getPortions(it)} 张技能牌`;
    return def.kind === 'ingredient' ? `${E.getPortions(it)} 张牌` : '不进入牌组';
  }

  function getHeldItem() {
    if (!ui.prepHolding) return null;
    if (ui.prepHolding.from === 'stash') {
      return state.stashItems.find((s) => s.uid === ui.prepHolding.uid) || null;
    }
    return state.backpackItems.find((b) => b.uid === ui.prepHolding.uid) || null;
  }

  function getHeldShape() {
    const it = getHeldItem();
    return it ? E.getItemShape(it) : null;
  }

  // 拿着的东西放到背包 (x, y) 行不行：格子块看背包框里的空地，别的看背包格子
  function canDropInBackpack(defId, from, uid, shape, x, y, rot) {
    if (D.ITEM_DEFS[defId]?.kind === 'bag' && from === 'stash') return E.canPlaceBag(state, shape, x, y, rot);
    return E.canPlaceInBackpack(state.backpackItems, state.unlockedMask, shape, x, y, rot, from === 'backpack' ? uid : null);
  }

  // Move one PREP item to cell (x, y) of the 背包 ('backpack') or 冷库 ('stash') with rotation
  // `rot`. Shared by the click flow and the drag flow so both obey the same placement checks.
  // Returns { ok } or { ok: false, reason }; on failure nothing is changed.
  function movePrepItem(from, uid, to, x, y, rot) {
    const srcList = from === 'stash' ? state.stashItems : state.backpackItems;
    const item = srcList.find((i) => i.uid === uid);
    if (!item) return { ok: false, reason: '找不到这件东西' };
    const shape = E.getItemShape(item);
    // 格子块：从冷库放进背包框，变成背包的格子
    if (D.ITEM_DEFS[item.defId].kind === 'bag' && from === 'stash' && to === 'backpack') {
      const res = E.bagFromStash(state, uid, x, y, rot);
      return res.ok ? { ok: true } : { ok: false, reason: res.error };
    }
    if (to === 'backpack') {
      const ignoreUid = from === 'backpack' ? uid : null;
      if (!E.canPlaceInBackpack(state.backpackItems, state.unlockedMask, shape, x, y, rot, ignoreUid)) {
        return { ok: false, reason: '这里放不下。按 R 旋转。' };
      }
    } else {
      const ignoreUid = from === 'stash' ? uid : null;
      const chk = E.canPlaceInStash(state.stashItems, item.defId, shape, x, y, rot, ignoreUid);
      if (!chk.ok) return { ok: false, reason: chk.reason };
    }
    if (from === to) {
      item.x = x;
      item.y = y;
      item.rotation = rot;
    } else {
      srcList.splice(srcList.indexOf(item), 1);
      const dstList = to === 'stash' ? state.stashItems : state.backpackItems;
      dstList.push({ ...item, x, y, rotation: rot });
    }
    ui.prepInspectUid = uid;
    return { ok: true };
  }

  window.addEventListener('keydown', (e) => {
    if (serving) {
      if (e.key === 'Escape') {
        e.preventDefault();
        finishServing();
      }
      return;
    }
    if (turnSettling) return;
    if (drag) {
      // A pointer is down on a draggable: never re-render here (see "Drag & drop").
      if (drag.active) {
        if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          rotateDrag();
        } else if (e.key === 'Escape') {
          finishDrag(false);
        }
      }
      return;
    }
    if (e.key === 'r' || e.key === 'R') {
      if (state.screen === 'PREP' && ui.prepHolding) {
        ui.prepHolding.rotation = (ui.prepHolding.rotation + 1) % 4;
        sfx.playSnap();
        render();
      } else if (state.screen === 'BATTLE' && ui.selectedCardUid) {
        ui.cardRot = (ui.cardRot + 1) % 4;
        sfx.playSnap();
        render();
      }
    } else if (e.key === 'Escape') {
      ui.prepHolding = null;
      ui.selectedCardUid = null;
      ui.selectedGriddleUid = null;
      render();
    } else if (state.screen === 'BATTLE' && ui.selectedGriddleUid) {
      const map = {
        ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
        ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
        ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
        ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
      };
      if (map[e.key]) {
        e.preventDefault();
        const [dx, dy] = map[e.key];
        triggerShove(ui.selectedGriddleUid, dx, dy);
      }
    }
  });

  function triggerShove(uid, dx, dy) {
    const inst = state.battle?.griddleItems.find((g) => g.uid === uid);
    const ox = inst ? inst.x : 2;
    const oy = inst ? inst.y : 2;
    const res = E.useShovelPush(state, uid, dx, dy);
    if (!res.ok) {
      sfx.playError();
      showToast(res.error);
      return;
    }
    sfx.playShove();
    vfx.burstShove(ox, oy, dx, dy);
    if (state.battle?.explosionFlash) {
      sfx.playExplosion();
      vfx.burstExplosion();
    }
    if (state.screen === 'REWARD' || state.screen === 'VICTORY') sfx.playWin();
    if (!state.battle?.griddleItems.some((g) => g.uid === uid)) {
      ui.selectedGriddleUid = null;
    }
    render();
  }

  // ---------- Diner (客人) display helpers ----------
  function tasteLabel(tag) {
    if (!tag) return '无';
    return D.TASTE_TAGS[tag]?.label || '无';
  }

  // Two small labelled chips: 偏好：X / 忌口：Y ("无" when null)
  function renderTasteChips(taste) {
    const t = taste || {};
    return `<span class="taste-chips"><span class="schip psn taste-chip" title="这类菜的饱腹提高 50%。">爱吃：${tasteLabel(
      t.like
    )}</span><span class="schip dmg taste-chip" title="这类菜的饱腹减少 50%。每端上 1 份，它的下一次伤害提高 3 点。">忌口：${tasteLabel(
      t.hate
    )}</span></span>`;
  }

  // Full portrait for the counter and customer cards, transparent sprite for badges.
  function renderEnemyPortrait(enemy) {
    const spriteId = enemy && (enemy.spriteId || enemy.id);
    const sprite = spriteId && (S.portraitArt?.(spriteId) || S.getSprite(spriteId));
    if (sprite) return sprite;
    return `<span class="emoji-portrait">${(enemy && enemy.emoji) || '👹'}</span>`;
  }

  // The diner chosen on the TABLE screen (fallback: first candidate of the current table).
  function getNextEnemy() {
    return state.chosenEnemy || E.getTableCandidates(state)[0] || null;
  }

  const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
  // 最后一桌的头领（开局抽好）：一行字，悬停看口味和出手
  function renderBossLine() {
    const boss = E.getEnemyDef(state.bossId);
    if (!boss) return '';
    return `<div class="fame-line boss-line" title="${boss.name}：${E.bossBrief(boss.id)}"><span class="boss-line-icon" aria-hidden="true">${S.getSprite(boss.spriteId || boss.id)}</span> 最后一桌：${boss.name}</div>`;
  }

  // 店规挂牌：顶栏中间一排，空槽画虚线。营业中这次上菜会起作用的那几块亮起来；
  // 不在营业中时，悬停一块会出现“卖”。
  function renderRuleStrip() {
    const hits = state.screen === 'BATTLE' && state.battle ? E.scoreBoard(state).ruleHits || {} : {};
    const canSell = state.screen !== 'BATTLE';
    const slots = [];
    for (let i = 0; i < D.RULE_SLOTS; i++) {
      const r = state.rules[i];
      if (!r) {
        slots.push(`<span class="rule-plaque empty" title="空着的店规槽。黑市买。"></span>`);
        continue;
      }
      const def = D.RULES[r.id];
      const hit = hits[r.id];
      const grown = def.grows ? `<i class="rule-n">+${E.fmtMult(def.grows * (1 + (r.n || 0)))}</i>` : '';
      slots.push(`<span class="rule-plaque ${hit ? 'hit' : ''}" data-score-rule="${r.id}" data-tip-kind="rule" data-tip-uid="${r.uid}">
          <span class="rule-emoji" aria-hidden="true">${S.ruleArt?.(r.id) || def.icon}</span><b>${def.name}</b>${grown}
          ${canSell ? `<button class="rule-sell" data-sell-rule="${r.uid}" title="撤下${def.name}：小费 +${E.ruleSellPrice()}">卖 ${E.ruleSellPrice()}</button>` : ''}
        </span>`);
    }
    return `<div class="rule-strip" >${slots.join('')}</div>`;
  }

  function renderHeader() {
    const b = state.screen === 'BATTLE' ? state.battle : null;
    const tIdx = Math.min(state.stageIndex, D.TABLE_COUNT - 1);
    const dayNo = E.dayOf(tIdx) + 1;
    const slotNo = E.slotOf(tIdx) + 1;

    return `
      <header class="hud-bar">
        <div class="hud-left">
          <div class="brand-seal" title="黑店铁板烧"><span>黑</span></div>
          <span class="hud-pill player-health" title="你的生命">${S.icon('vendor', 24)}${S.icon('ui_heart', 12)} <b>${state.playerHp}</b><span style="opacity:.55">/${state.playerMaxHp}</span></span>
          <span class="hud-pill" title="开店第几天、今天第几桌。一共 ${D.DAYS} 天，每天招待 ${D.TABLES_PER_DAY} 桌，最后一桌是头领。">${S.icon('ui_flag', 13)} 第 <b>${dayNo}</b><span style="opacity:.55">/${D.DAYS}</span> 天 · 第 <b>${slotNo}</b><span style="opacity:.55">/${D.TABLES_PER_DAY}</span> 桌</span>
          <span class="hud-pill tips-pill" title="小费。喂倒一桌 ${D.ECON.tipWin}，每剩 1 次上菜再 ${D.ECON.tipPerServe}。在黑市里花。">${S.icon('ui_coin', 16)} <b>${state.tips}</b></span>
        </div>
        ${renderRuleStrip()}
        <div class="hud-right">
          <button class="icon-btn sq" id="btn-mute" aria-label="游戏音效" aria-pressed="${!sfx.muted}"
            title="${sfx.muted ? '开启音效' : '关闭音效'}">${S.icon(
            sfx.muted ? 'ui_sound_off' : 'ui_sound_on',
            14
          )}</button>
          <button class="icon-btn sq" id="btn-reset" title="重新开始">${S.icon('ui_reset', 14)}</button>
        </div>
      </header>
    `;
  }

  function renderPrepScreen() {
    const { enchMap, poweredConduits } = E.computeBackpackEnchantments(state.backpackItems);
    const ingredientCount = state.backpackItems.filter(
      (it) => D.ITEM_DEFS[it.defId]?.kind === 'ingredient'
    ).length;
    const { cur: tier, next: nextTier } = D.getDeckTier(ingredientCount);

    // One compact counter instead of a pip row: energy / hand size now, and how many ingredient
    // items the next tier needs. The card count and the next tier's numbers sit in the title.
    const cardCount = state.backpackItems.reduce((n, it) => {
      const d = D.ITEM_DEFS[it.defId];
      return n + (d && d.kind === 'ingredient' ? E.getPortions(it) : 0);
    }, 0);
    const tierTitle =
      `背包里 ${ingredientCount} 件食材，开桌时变成 ${cardCount} 张牌。手牌上限 ${tier.draw} 张。` +
      (nextTier ? `放到 ${nextTier.minCards} 件食材：手牌上限 ${nextTier.draw} 张。` : '已经是最高档。');

    const previewCells = new Map();
    if (ui.prepHolding && ui.prepHoverCell) {
      const shape = getHeldShape();
      if (shape) {
        const held = getHeldItem();
        const ok = canDropInBackpack(held.defId, ui.prepHolding.from, ui.prepHolding.uid, shape, ui.prepHoverCell.x, ui.prepHoverCell.y, ui.prepHolding.rotation);
        for (const c of E.getCells(
          shape,
          ui.prepHoverCell.x,
          ui.prepHoverCell.y,
          ui.prepHolding.rotation
        )) {
          previewCells.set(`${c.x},${c.y}`, ok ? 'preview-ok' : 'preview-bad');
        }
      }
    }

    // 背包框 8×6：箱底和格子块占的格子能放东西，其余是空地（格子块可以放上去）。
    // 格子块那几格带 data-bag：按住空着的那一格就能拖走整块。
    const bagAt = new Map();
    for (const bag of state.bags) for (const c of E.getCells(E.getItemShape(bag), bag.x, bag.y, bag.rotation || 0)) bagAt.set(`${c.x},${c.y}`, bag);
    let cellsHtml = '';
    for (let y = 0; y < D.BACKPACK_MAX_H; y++) {
      for (let x = 0; x < D.BACKPACK_MAX_W; x++) {
        const key = `${x},${y}`;
        const unlocked = state.unlockedMask.has(key);
        const pv = previewCells.get(key) || '';
        const bag = bagAt.get(key);
        const cls = unlocked ? `unlocked${bag ? ' bag-cell' : ''}` : 'locked';
        const bagAttr = bag ? ` data-bag="${bag.uid}" data-tip-kind="bag" data-tip-uid="${bag.uid}"` : '';
        cellsHtml += `<div class="bp-cell ${cls} ${pv}" data-bp-x="${x}" data-bp-y="${y}"${bagAttr}></div>`;
      }
    }

    const cellPx = 46;
    const gapPx = 3;
    // 每块格子块画一圈外框（只画不和同一块相连的那几条边），看得出是哪几格拼起来的
    const bagsHtml = state.bags
      .map((bag) => {
        const cells = E.getCells(E.getItemShape(bag), bag.x, bag.y, bag.rotation || 0);
        const has = (x, y) => cells.some((c) => c.x === x && c.y === y);
        return cells
          .map((c) => {
            const edge = [
              has(c.x, c.y - 1) ? '' : 'inset 0 3px 0 var(--bag-edge)',
              has(c.x + 1, c.y) ? '' : 'inset -3px 0 0 var(--bag-edge)',
              has(c.x, c.y + 1) ? '' : 'inset 0 -3px 0 var(--bag-edge)',
              has(c.x - 1, c.y) ? '' : 'inset 3px 0 0 var(--bag-edge)',
            ].filter(Boolean);
            return `<div class="bag-piece" style="left:${c.x * (cellPx + gapPx) - 2}px;top:${c.y * (cellPx + gapPx) - 2}px;width:${cellPx + 4}px;height:${cellPx + 4}px;box-shadow:${edge.join(',') || 'none'};"></div>`;
          })
          .join('');
      })
      .join('');
    const itemsHtml = state.backpackItems
      .map((it) => {
        const def = D.ITEM_DEFS[it.defId];
        const rotShape = E.rotateShape(E.getItemShape(it), it.rotation);
        const w = rotShape[0].length * cellPx + (rotShape[0].length - 1) * gapPx;
        const h = rotShape.length * cellPx + (rotShape.length - 1) * gapPx;
        const left = it.x * (cellPx + gapPx);
        const top = it.y * (cellPx + gapPx);
        const ench = enchMap.get(it.uid);
        const hasEnch = ench && (ench.burn || ench.salt || ench.garlic);
        const isPoweredConduit = def.kind === 'conduit' && poweredConduits.has(`${it.x},${it.y}`);
        const isSel =
          (ui.prepHolding?.from === 'backpack' && ui.prepHolding.uid === it.uid) ||
          ui.prepInspectUid === it.uid;

        const dots = [];
        if (ench?.burn) dots.push(`<span class="ench-dot">${S.icon('ui_flame', 9)}</span>`);
        if (ench?.salt) dots.push(`<span class="ench-dot">${S.icon('ui_shield', 9)}</span>`);
        if (ench?.garlic) dots.push(`<span class="ench-dot">${S.icon('ui_bolt', 9)}</span>`);
        dots.push(...growthDots(it));
        if (it.directionalUp) dots.push(`<span class="ench-dot" style="color:#ffe45e;font-size:8.5px;padding:0 2px;">↑</span>`);
        if (it.customShape) dots.push(`<span class="ench-dot" style="color:#4cd9ff;font-size:8px;padding:0 2px;">2×1</span>`);

        const rotDeg = (it.rotation % 4) * 90;
        const spriteHtml = S.getSprite(it.defId, { powered: isPoweredConduit });

        return `
          <div class="grid-item-box ${isSel ? 'selected' : ''} ${hasEnch ? 'enchanted' : ''} ${
          isPoweredConduit ? 'conduit-powered' : ''
        }"
            data-bp-item="${it.uid}"
            data-tip-kind="bp"
            data-tip-uid="${it.uid}"
            style="left:${left}px;top:${top}px;width:${w}px;height:${h}px;background:linear-gradient(180deg, ${def.color}66 0%, #181322ee 100%);">
            <div class="ench-strip">${dots.join('')}</div>
            <div class="sprite-wrap" style="transform:rotate(${rotDeg}deg);">${spriteHtml}</div>
          </div>`;
      })
      .join('');

    // 冷库: free 8×6 grid (same grid scale as Backpack; 第 15 轮 8×4 → 8×6). Out-of-battle growth: see E.ageStash.
    const heldItem = getHeldItem();
    const stashPreview = new Map();
    if (ui.prepHolding && ui.stashHoverCell && heldItem) {
      const shape = E.getItemShape(heldItem);
      const chk = E.canPlaceInStash(
        state.stashItems,
        heldItem.defId,
        shape,
        ui.stashHoverCell.x,
        ui.stashHoverCell.y,
        ui.prepHolding.rotation,
        ui.prepHolding.from === 'stash' ? ui.prepHolding.uid : null
      );
      for (const c of E.getCells(shape, ui.stashHoverCell.x, ui.stashHoverCell.y, ui.prepHolding.rotation)) {
        stashPreview.set(`${c.x},${c.y}`, chk.ok ? 'preview-ok' : 'preview-bad');
      }
    }

    // 器具的范围：它周围一圈的格子描一圈虚线（画在物品上面，压着食材也看得见；几台器具罩着同一格时，用第一台的颜色）
    const auras = E.gearAuras(state);
    let stashCellsHtml = '';
    let auraHtml = '';
    for (let y = 0; y < E.STASH_H; y++) {
      for (let x = 0; x < E.STASH_W; x++) {
        const pv = stashPreview.get(`${x},${y}`) || '';
        const aura = auras.get(`${x},${y}`);
        stashCellsHtml += `<div class="st-cell ${aura ? `aura aura-${aura[0]}` : ''} ${pv}" data-st-x="${x}" data-st-y="${y}"></div>`;
        if (aura) auraHtml += `<span class="aura-mark aura-${aura[0]}" style="left:${x * 49}px;top:${y * 49}px;"></span>`;
      }
    }

    // One line under the grid: what grew after the last table, or the standing rule.
    const stashNote =
      state.stashReport && state.stashReport.length
        ? `上一桌后：${state.stashReport.map((r) => (r.label.startsWith('合成') ? `${r.label}${r.count > 1 ? ` ×${r.count}` : ''}` : `${r.count} 件食材${r.label}`)).join('，')}。`
        : '每过一桌，留在冷库里的食材熟成 1 次；器具周围一圈的食材另外长一样；挨着引子的串味；配方上的两样挨着就合成。';
    // 会的合成配方：一行小图标，悬停看合成出来的菜
    const fusionBook = D.FUSIONS.filter((f) => state.knownFusions.includes(f.id))
      .map(
        (f) => `<span class="fz-chip" data-tip-kind="card" data-tip-uid="${f.out}" title="${fusionText(f)}">${S.getSprite(f.a)}<i>+</i>${S.getSprite(f.b)}${
          f.need ? `<i>·</i>${S.getSprite(f.need)}` : ''
        }<i>→</i>${S.getSprite(f.out)}</span>`
      )
      .join('');
    // 过一桌会合成的：两样东西上都打一个「合」
    const fuseUids = new Set(E.fusionPlan(state).flatMap((p) => [p.a.uid, p.b.uid]));

    const stPx = 46;
    const stItemsHtml = state.stashItems
      .map((st) => {
        const def = D.ITEM_DEFS[st.defId];
        const rotShape = E.rotateShape(E.getItemShape(st), st.rotation || 0);
        const w = rotShape[0].length * stPx + (rotShape[0].length - 1) * gapPx;
        const h = rotShape.length * stPx + (rotShape.length - 1) * gapPx;
        const left = (st.x || 0) * (stPx + gapPx);
        const top = (st.y || 0) * (stPx + gapPx);
        const isSel =
          (ui.prepHolding?.from === 'stash' && ui.prepHolding.uid === st.uid) ||
          ui.prepInspectUid === st.uid;
        const rotDeg = ((st.rotation || 0) % 4) * 90;
        const dots = growthDots(st);
        if (fuseUids.has(st.uid)) dots.unshift('<span class="ench-dot fuse-dot">合</span>');
        if (def.kind === 'bag') {
          // 格子块：按形状画一格一格的皮面（L 形缺的那一角是空的，点得到下面的格子）
          const cells = rotShape
            .flatMap((row, y) => row.map((v, x) => (v ? `<span class="bag-sq" style="left:${x * (stPx + gapPx)}px;top:${y * (stPx + gapPx)}px;width:${stPx}px;height:${stPx}px;"></span>` : '')))
            .join('');
          return `
          <div class="grid-item-box bag-item ${isSel ? 'selected' : ''} ${st.fresh ? 'fresh' : ''}"
            data-stash-item="${st.uid}" data-tip-kind="st" data-tip-uid="${st.uid}"
            style="left:${left}px;top:${top}px;width:${w}px;height:${h}px;">${cells}</div>`;
        }
        return `
          <div class="grid-item-box ${isSel ? 'selected' : ''} ${st.fresh ? 'fresh' : ''} ${fuseUids.has(st.uid) ? 'will-fuse' : ''}"
            data-stash-item="${st.uid}"
            data-tip-kind="st"
            data-tip-uid="${st.uid}"
            style="left:${left}px;top:${top}px;width:${w}px;height:${h}px;background:linear-gradient(180deg, ${def.color}66 0%, #181322ee 100%);">
            <div class="ench-strip">${dots.join('')}</div>
            <div class="sprite-wrap" style="transform:rotate(${rotDeg}deg);">${S.getSprite(st.defId)}</div>
          </div>`;
      })
      .join('');

    // Contextual action buttons ONLY for the currently selected backpack item
    const selBp = state.backpackItems.find((i) => i.uid === ui.prepInspectUid);
    const canMutate =
      selBp &&
      state.mutatePoints > 0 &&
      ((selBp.defId === 'pork' && !selBp.customShape) ||
        (selBp.defId === 'shroom' && !selBp.directionalUp));

    const nextEnemy = getNextEnemy();
    const dinerStripHtml = nextEnemy
      ? `
      <div class="diner-strip">
        <span class="mini-boss-ico">${renderEnemyPortrait(nextEnemy)}</span>
        <span class="diner-strip-name" title="出手顺序：${nextEnemy.moves || '—'}">本桌客人：${nextEnemy.name}</span>
        <span class="hud-pill" title="胃口：喂到 0 它就吃撑倒下">胃口 <b>${nextEnemy.maxHp}</b></span>
        ${renderTasteChips(nextEnemy.taste)}
      </div>`
      : '';

    return `
      ${dinerStripHtml}
      <div class="prep-layout">
        <section class="card-panel pack-panel">
          <div class="panel-head">
            <h2>${S.icon('ui_bag', 15)} 背包</h2>
            <div class="tier-inline" title="${tierTitle}">

              <span style="color:var(--cyan);">${S.icon('ui_cards', 12)}<b>${tier.draw}</b></span>
              <span class="tier-next">食材 ${ingredientCount}${nextTier ? `/${nextTier.minCards}` : ''}</span>
            </div>
            ${
              state.stashItems.some((it) => D.ITEM_DEFS[it.defId].kind === 'bag')
                ? `<span class="hud-pill expand-pill" title="冷库里有格子块：拖进背包框的空地，背包就多出这些格子。">${S.icon('ui_bag', 12)} 有格子块</span>`
                : ''
            }
          </div>

          <div class="crate-shell">
            <div class="crate-clasps">
              <div class="crate-clasp"></div>
              <div class="crate-clasp"></div>
            </div>
            <div class="bp-grid" id="bp-grid">
              ${cellsHtml}
              <div class="bp-items-layer">${bagsHtml}${itemsHtml}</div>
            </div>
          </div>

          <div class="prep-footer">
            <div class="prep-context-actions">
              ${
                // 菜板多大看背包里的拼板（第 15 轮）
                E.boardCap(state)
                  ? `<span class="hud-pill" data-tip-kind="kw" data-tip-uid="拼板">${S.icon('slab', 12)} 菜板 +${E.boardCap(state)}</span>`
                  : ''
              }
              ${ui.prepHolding ? `<button class="btn-secondary" id="btn-prep-rotate" title="旋转 (R)">↻ R</button>` : ''}
              ${selBp ? `<button class="btn-secondary" id="btn-to-stash" title="放回冷库">↪</button>` : ''}
              ${
                canMutate
                  ? `<button class="btn-secondary" style="border-color:var(--purple);color:#e9b8ff;" id="btn-mutate" title="变异改造">${S.icon('ui_dna', 12)} 变异</button>`
                  : ''
              }
            </div>
            <button class="btn-primary" id="btn-start-battle" title="${nextEnemy ? `招待 ${nextEnemy.name}` : '开火'}">
              <span class="mini-boss-ico">${nextEnemy ? renderEnemyPortrait(nextEnemy) : ''}</span>
              ${S.icon('ui_flame', 14)} 开火上菜 →
            </button>
          </div>
        </section>

        <section class="card-panel cold-panel">
          <div class="panel-head">
            <h2>${S.icon('ui_crate', 15)} 冷库</h2>
            ${
              state.mutatePoints > 0
                ? `<span class="hud-pill" style="border-color:var(--purple);color:#e9b8ff;" title="变异点数。选中背包里的五花肉或菌菇后可以变异。">${S.icon('ui_dna', 12)} <b>${state.mutatePoints}</b></span>`
                : ''
            }
          </div>
          <div class="crate-shell cellar">
            <div class="stash-grid" id="stash-grid" style="grid-template-columns:repeat(${E.STASH_W}, var(--cell-st));grid-template-rows:repeat(${E.STASH_H}, var(--cell-st));">
              ${stashCellsHtml}
              <div class="st-items-layer">${stItemsHtml}</div>
              <div class="st-aura-layer">${auraHtml}</div>
            </div>
          </div>
          <div class="stash-note" data-tip-kind="note" data-tip-uid="stash">${stashNote}</div>
          <div class="fz-book"><b data-tip-kind="kw" data-tip-uid="合成">配方</b>${fusionBook}</div>
        </section>
      </div>
    `;
  }

  // 战斗画面的主次：菜板在中间；右边是上菜（算式 + 主按钮），左边是回合结束（会掉多少生命 + 次按钮）；
  // 其余一律不写字，要看的悬停。
  // 成席图例里的数：跟着店规变（将就 / 拼盘会让某种菜式不算）
  function legendVal(cats) {
    const opts = { noMix: E.hasRule(state, 'jiangjiu'), noFlush: E.hasRule(state, 'pinpan'), mixDouble: E.hasRule(state, 'pinpan') };
    const m = E.setPattern(cats, state.setLevels, opts).mult;
    return m ? `席面 +${m}` : '<s>不算</s>';
  }

  function renderBattleScreen() {
    const b = state.battle;
    // 第 1 回合客人在入座点菜，回合结束时不动手
    const intent = E.getCurrentIntent(b);
    const hate = b.enemy.anger || 0; // 忌口攒的
    const waitD = intent ? E.waitDamage(b) : 0; // 催菜：这回合不上菜会加的
    const anger = hate + waitD;
    const hpPct = Math.max(0, Math.round((b.enemy.hp / b.enemy.maxHp) * 100));
    const sc = E.scoreBoard(state);
    const dishMap = new Map(sc.dishes.map((d) => [d.uid, d]));

    // 预告的障碍落点（回合开始时定下）
    const spawnCells = E.getSpawnTargetCells(b);
    const spawnCellMap = new Map(spawnCells.map((c) => [`${c.x},${c.y}`, c]));
    const spawnDef = b.spawnTarget ? D.ITEM_DEFS[b.spawnTarget.spawnId] : null;
    const spawnBlocked = spawnCells.some((c) => c.blocked);

    const previewMap = new Map();
    const selCard = b.hand.find((c) => c.cardUid === ui.selectedCardUid);
    const selIsTool = Boolean(selCard && D.ITEM_DEFS[selCard.defId].kind === 'tool');
    if (selCard && ui.griddleHoverCell) {
      const shape = E.cardShape(selCard);
      const ok = E.canPlayAt(state, selCard.cardUid, ui.griddleHoverCell.x, ui.griddleHoverCell.y, ui.cardRot);
      for (const c of E.getCells(shape, ui.griddleHoverCell.x, ui.griddleHoverCell.y, ui.cardRot)) {
        previewMap.set(`${c.x},${c.y}`, ok ? 'preview-ok' : 'preview-bad');
      }
    }

    let cellsHtml = '';
    for (let y = 0; y < D.GRIDDLE_SIZE; y++) {
      for (let x = 0; x < D.GRIDDLE_SIZE; x++) {
        const open = E.isBoardCellOpen(state, x, y);
        const canOpen = !open && E.canOpenBoardCell(state, x, y);
        const oil = open && E.isOilCell(b, x, y);
        const soup = open && !oil && E.isSoupCell(b, x, y);
        const pv = previewMap.get(`${x},${y}`) || '';
        const isSpawnCell = spawnCellMap.has(`${x},${y}`);
        const cls = ['gr-cell', open ? 'edge' : 'locked', oil ? 'oil' : '', soup ? 'soup' : '', canOpen ? 'can-open' : '', isSpawnCell ? 'spawn-warn' : '', pv].join(' ');
        const attr = canOpen
          ? ' title="开出这一格。"'
          : isSpawnCell && spawnDef
          ? ` title="回合结束时，客人在这里放置${spawnDef.name}。占住任意一个预告格，它就不会落下。"`
          : oil
          ? ' data-tip-kind="kw" data-tip-uid="油格"'
          : soup
          ? ' data-tip-kind="kw" data-tip-uid="汤格"'
          : '';
        const inner = canOpen ? '<span class="open-plus">+</span>' : oil ? `<span class="tile-puddle">${S.getSprite('tile_oil')}</span>` : soup ? `<span class="tile-puddle">${S.getSprite('tile_water')}</span>` : '';
        cellsHtml += `<div class="${cls}" data-gr-x="${x}" data-gr-y="${y}"${attr}>${inner}</div>`;
      }
    }

    const cellPx = 58;
    const gapPx = 4;
    const spawnWarnHtml = spawnCells
      .map((c) => {
        const left = c.x * (cellPx + gapPx);
        const top = c.y * (cellPx + gapPx);
        return `<div class="spawn-warn-box ${spawnBlocked ? 'blocked' : ''}" style="left:${left}px;top:${top}px;width:${cellPx}px;height:${cellPx}px;">
            <span class="spawn-warn-art">${spawnDef ? S.getSprite(spawnDef.id) : ''}</span>
          </div>`;
      })
      .join('');

    // 菜板上的一道菜：一个主数字（饱腹橙色 / 倍率紫色，和右边算式同色），安抚，口味箭头；没熟的标「生」。
    const griddleItemsHtml = b.griddleItems
      .map((it) => {
        const def = D.ITEM_DEFS[it.defId];
        const rotShape = E.rotateShape(E.getItemShape(it), it.rotation);
        const w = rotShape[0].length * cellPx + (rotShape[0].length - 1) * gapPx;
        const h = rotShape.length * cellPx + (rotShape.length - 1) * gapPx;
        const left = it.x * (cellPx + gapPx);
        const top = it.y * (cellPx + gapPx);
        const d = dishMap.get(it.uid); // 障碍没有
        const canBack = E.canTakeBack(state, it.uid);

        let statsHtml = '';
        let cookHtml = '';
        if (d) {
          const parts = [];
          if (d.sat || (!d.mult && d.xmult <= 1)) parts.push(`<span class="gr-stat dmg">${d.sat}</span>`);
          if (d.mult) parts.push(`<span class="gr-stat mult">+${E.fmtMult(d.mult)}</span>`);
          if (d.xmult > 1) parts.push(`<span class="gr-stat mult">×${E.fmtMult(d.xmult)}</span>`);          if (d.calm) parts.push(`<span class="gr-stat blk">${S.icon('ui_shield', 10)}${d.calm}</span>`);
          if (d.hated) parts.push('<span class="gr-stat hate">▼</span>');
          else if (d.liked && d.sat) parts.push('<span class="gr-stat like">▲</span>');
          statsHtml = `<div class="gr-ready-stats">${parts.join('')}</div>`;
          if (d.raw) cookHtml = `<div class="cook-tag raw">生${d.cookLeft > 1 ? ` ${d.cookLeft}` : ''}</div>`;
          // 席面按菜算：这道菜吃到的席面（所在一横一竖）
          if (d.lineMult > 0) cookHtml += `<div class="line-tag ${d.raw ? 'below' : ''}" title="这道菜在成了的席里：饱腹 ×${E.fmtMult(1 + d.lineMult)}">×${E.fmtMult(1 + d.lineMult)}</div>`;
          // 被相邻的菜染上的味
          if (d.dyedSpicy || d.dyedSweet) cookHtml += `<div class="dye-dot ${d.dyedSpicy ? 'spicy' : ''} ${d.dyedSweet ? 'sweet' : ''}" title="被染上：${[d.dyedSpicy ? '辣' : '', d.dyedSweet ? '回甘' : ''].filter(Boolean).join('、')}"></div>`;
          if (d.onSoup) cookHtml += '<div class="dye-dot soup"></div>'; // 压在汤格上（第 14 轮）：菜盖住了汤格，用一个蓝点提示
        }
        const rotDeg = (it.rotation % 4) * 90;

        return `
          <div class="gr-item ${d && d.raw ? 'raw' : ''} ${d && d.oiled ? 'oiled' : ''} ${canBack ? 'can-back' : ''}"
            data-gr-item="${it.uid}"
            data-tip-kind="gr"
            data-tip-uid="${it.uid}"
            style="left:${left}px;top:${top}px;width:${w}px;height:${h}px;background:linear-gradient(180deg, ${def.color}6e 0%, #1a1322ee 100%);">
            ${cookHtml}
            ${d ? catChip(it) : ''}
            <div class="sprite-wrap" style="transform:rotate(${rotDeg}deg);">${S.getSprite(it.defId)}</div>
            ${statsHtml}
          </div>`;
      })
      .join('');
    const setTagsHtml = renderSetTags(sc.lines, cellPx, gapPx);

    // 手牌多了就叠起来，保证一排放得下
    // 食材牌占出手，出手用完就变暗；技能牌（厨具）不占；锅铲拿回来的菜再放也不占。
    const CARD_W = 128;
    const HAND_AVAIL = 700;
    const n = b.hand.length;
    const cardGap = n > 1 ? Math.min(8, Math.floor((HAND_AVAIL - n * CARD_W) / (n - 1))) : 0;
    const handHtml = b.hand
      .map((card, i) => {
        const isSel = ui.selectedCardUid === card.cardUid;
        const isTool = D.ITEM_DEFS[card.defId].kind === 'tool';
        const spent = !isTool && !card.kept && !D.ITEM_DEFS[card.defId].free && b.plays <= 0;
        const kept = card.kept || {};
        return `
          <button class="hand-card sts-card ${isSel ? 'selected' : ''} ${isTool ? 'skill' : ''} ${spent ? 'spent' : ''}"
            ${i ? `style="margin-left:${cardGap}px;"` : ''}
            data-hand-card="${card.cardUid}"
            data-tip-kind="hand"
            data-tip-uid="${card.cardUid}">
            ${renderCardFace(card.defId, { ...E.growthFlags(card), ench: card.ench, bonus: kept.bonus, multBonus: kept.multBonus }, { rot: isSel ? ui.cardRot : 0 })}
            ${card.kept ? '<span class="cf-free">不占出手</span>' : ''}
          </button>`;
      })
      .join('');

    const now = Date.now();
    b.floaters = b.floaters.filter((f) => now - f.createdAt < 950);
    const floatersHtml = b.floaters
      .map((f, i) => `<div class="px-floater ${f.kind}" style="left:${130 + (i % 3) * 44}px;top:${14 + (i % 2) * 16}px;">${f.text}</div>`)
      .join('');

    // 两个按钮各自的后果：回合结束会掉多少生命；上菜能喂多少。
    const hitDmg = intent ? intent.damage + anger : 0;
    const blocked = Math.min(sc.calm, hitDmg);
    const hpLoss = hitDmg - blocked;
    const intentTitle = intent
      ? `${intent.label}${hate > 0 ? `忌口：伤害提高 ${hate} 点。` : ''}${waitD > 0 ? `催菜：这回合不上菜，伤害提高 ${waitD} 点（上了菜就清零）。` : ''}`
      : '客人刚入座，这回合不动手。';
    const turnTitle = intent ? `${intentTitle}${blocked ? `安抚抵消 ${blocked} 点。` : ''}` : intentTitle;
    const plates = Array.from({ length: b.servesMax }, (_, i) => `<i class="serve-pip ${i < b.serves ? 'on' : ''}"></i>`).join('');
    const canServe = sc.count > 0 && b.serves > 0;

    return `
      <section class="enemy-stage ${b.enemyHurtFlash ? 'hurt' : ''}">
        ${SC.dungeonStageSVG}
        <div class="floater-layer">${floatersHtml}</div>
        <div class="enemy-stage-inner">
          <div class="enemy-left">
            <div class="enemy-avatar-frame">${renderEnemyPortrait(b.enemy)}</div>
            <div>
              <div class="enemy-name-row">
                <span style="font-size:17px;font-weight:900;text-shadow:2px 2px 0 #08050c;">${b.enemy.name}</span>
                ${renderTasteChips(b.enemy.taste)}
              </div>
              <div class="hp-bar-wrap" title="胃口：喂到 0 它就吃撑倒下">
                <div class="hp-bar-fill" style="width:${hpPct}%"></div>
                <div class="hp-bar-text">胃口 ${b.enemy.hp} / ${b.enemy.maxHp}</div>
              </div>
            </div>
          </div>
          ${
            intent
              ? `<div class="intent-sign" title="${intentTitle}">
            <span class="intent-atk">${S.icon('ui_sword', 16)}<b>${intent.damage}</b>${anger > 0 ? `<b style="color:#ff8f8f;">+${anger}</b>` : ''}</span>
            ${intent.extraIco ? `<span class="intent-extra">${S.icon(intent.extraIco, 16)}</span>` : ''}
          </div>`
              : `<div class="intent-sign" title="${intentTitle}">
            <span class="intent-text">入座点菜</span>
          </div>`
          }
        </div>
      </section>

      <section class="griddle-wrap">
        ${SC.stoneCounterSVG}
        ${selCard && !selIsTool ? `<button class="btn-secondary floating-rot-btn" id="btn-card-rotate" title="旋转 (R)">↻ R</button>` : ''}
        ${state.boardPoints > 0 ? `<div class="board-pts-tag" title="点菜板边上亮着的格子，把它开出来。">可多开 ${state.boardPoints} 格</div>` : ''}

        <div class="furnace-stage-row">
          <div class="side-col">
            <div class="settle-box turn-box" title="${turnTitle}">
              <div class="score-formula"><b class="sc-hp ${hpLoss ? 'bad' : ''}">${hpLoss ? `-${hpLoss}` : '0'}</b></div>
              <div class="score-total">${S.icon('ui_heart', 12)} 生命</div>
              <button class="btn-secondary settle-btn" id="btn-end-turn">回合结束</button>
            </div>
            <div class="sets-legend" data-tip-kind="kw" data-tip-uid="成席 席面">
              <b>成席</b>：一行或一列放满<br>
              <i class="flush">清一色</i> 全是同一类　${legendVal(['a', 'a', 'a'])}<br>
              <i class="mix">什锦</i> 类别各不相同　${legendVal(['a', 'b', 'c'])}${
                E.hasRule(state, 'jiangjiu') ? '<br><i class="flush">主配</i> 算清一色（将就）' : ''
              }${
                state.setLevels.flush + state.setLevels.mix + state.setLevels.near
                  ? `<br>菜谱：${['flush', 'mix', 'near'].filter((p) => state.setLevels[p]).map((p) => `${D.SETS[p].name} ${state.setLevels[p]} 级`).join('，')}`
                  : ''
              }
            </div>
          </div>

          <div class="furnace-assembly">
            <div class="furnace-handles">
              <div class="iron-handle left"></div>
              <div class="griddle-board" id="griddle-board">
                ${cellsHtml}
                <div class="gr-items-layer">${griddleItemsHtml}${spawnWarnHtml}${setTagsHtml}</div>
                <canvas id="griddle-vfx-canvas" class="griddle-vfx-canvas"></canvas>
              </div>
              <div class="iron-handle right"></div>
            </div>
            <div class="cart-base" aria-hidden="true"><i class="cart-glow"></i></div>
          </div>

          <div class="settle-box serve-box ${canServe ? 'live' : ''}">
            <div class="score-formula three" title="菜板上所有菜的饱腹相加 × 倍率 × 席面。席面按菜算：每道菜吃它所在一横一竖的席，这里是平均下来的数。">
              <b class="sc-sat">${sc.sat}</b><i>×</i><b class="sc-mult">${E.fmtMult(sc.baseMult)}</b><i>×</i><b class="sc-set ${sc.setsDone ? 'on' : ''}">${E.fmtMult(sc.setMult)}</b>
            </div>
            <div class="score-total">= <b>${sc.total}</b> 饱腹</div>
            <div class="sets-line ${sc.setsDone ? 'on' : ''}" data-tip-kind="kw" data-tip-uid="成席 席面">成席 ${sc.setsDone} / ${sc.lines.length}<b>席面 ×${E.fmtMult(sc.setMult)}</b></div>
            <div class="serve-score-cue" aria-hidden="true" hidden>
              <span class="serve-score-source"></span>
              <b class="serve-score-value"></b>
              <span class="serve-score-effects"></span>
              <span class="serve-score-progress"></span>
            </div>
            <span class="serve-announcement" role="status"></span>
            ${E.isFreeServe(b) ? `<button class="btn-primary settle-btn free" id="btn-serve" data-tip-kind="freeserve" data-tip-uid="">快上</button>` : `<button class="btn-primary settle-btn" id="btn-serve" title="点击或拖入一道菜，端上整盘。" ${canServe ? '' : 'disabled'}>上菜</button>`}
            <div class="serve-pips" title="上菜次数：还剩 ${b.serves} 次。用完还没喂饱就输。">${plates}</div>
          </div>
        </div>
      </section>

      <section class="hand-dock">
        <div class="dock-col">
          <div class="plays-orb ${b.plays > 0 ? '' : 'empty'}" data-tip-kind="kw" data-tip-uid="出手"><b>${b.plays}</b><span>出手</span></div>
          <div class="pile-slot" title="抽牌堆">${S.icon('ui_cards', 20)}<b>${b.drawPile.length}</b></div>
        </div>
        <div class="hand-cards">${handHtml}</div>
        <div class="dock-col">
          ${
            D.SERVE.discards > 0
              ? `<button class="btn-secondary discard-btn ${b.discards > 0 && selCard ? 'ready' : ''} ${b.discards > 0 ? '' : 'empty'}" id="btn-discard" data-tip-kind="kw" data-tip-uid="倒掉">倒掉 <b>${b.discards}</b></button>`
              : ''
          }
          <div class="pile-slot" title="弃牌堆。抽牌堆空了会自动洗回。">${S.icon('ui_discard', 20)}<b>${b.discardPile.length}</b></div>
        </div>
      </section>
    `;
  }

  function beginServing() {
    if (turnSettling) return;
    if (serving) {
      finishServing();
      return;
    }
    const preview = E.previewServe(state);
    if (!preview.ok) {
      sfx.playError();
      showToast(preview.error);
      return;
    }

    const shell = document.querySelector('.app-shell');
    const box = shell.querySelector('.serve-box');
    const cue = box.querySelector('.serve-score-cue');
    const button = box.querySelector('#btn-serve');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const steps = preview.steps.concat({ kind: 'total', values: preview.score });
    const beat = reducedMotion ? 80 : Math.max(72, Math.min(285, Math.floor(5600 / steps.length)));
    serving = { shell, box, cue, steps, index: 0, timer: null, reducedMotion, beat, heardDishes: new Set() };

    clearTooltip();
    ui.selectedCardUid = null;
    ui.selectedGriddleUid = null;
    ui.griddleHoverCell = null;
    shell.dataset.serving = 'true';
    shell.querySelectorAll('button').forEach((control) => {
      if (control !== button) control.disabled = true;
    });
    shell.querySelectorAll('.drop-target, .drop-hover, .drag-source').forEach((node) => {
      node.classList.remove('drop-target', 'drop-hover', 'drag-source');
    });
    button.textContent = '跳过';
    button.title = '跳过结算动画';
    cue.hidden = false;
    playServeSequence();
  }

  function playServeSequence() {
    try {
      paintServeStep();
    } catch (error) {
      finishServing();
      throw error;
    }
  }

  function paintServeStep() {
    const sequence = serving;
    const { shell, box, cue, steps, index, reducedMotion, beat } = sequence;
    const step = steps[index];
    const { kind, values } = step;
    sequence.index += 1;

    shell.querySelectorAll('.score-source-active').forEach((node) => node.classList.remove('score-source-active'));
    box.querySelectorAll('.score-metric-active').forEach((node) => node.classList.remove('score-metric-active'));
    // Resolve the restored styles before replaying a pulse on consecutive effects.
    if (!reducedMotion) box.getBoundingClientRect();
    for (const [selector, amount] of [
      ['.sc-sat', values.sat],
      ['.sc-mult', E.fmtMult(values.baseMult)],
      ['.sc-set', E.fmtMult(values.setMult)],
      ['.score-total b', values.total],
    ]) {
      const el = box.querySelector(selector);
      const changed = el.textContent !== String(amount);
      el.textContent = amount;
      if (changed) el.classList.add('score-metric-active');
    }
    cue.dataset.step = kind;
    cue.dataset.metric = step.metric || (kind === 'seat' ? 'seat' : kind === 'total' ? 'total' : 'mult');
    cue.classList.toggle('score-penalty', step.change < 0);
    cue.style.setProperty('--score-progress', `${(index + 1) / steps.length * 100}%`);

    let source;
    let value;
    let detail = '';
    if (kind === 'dish') {
      source = D.ITEM_DEFS[step.defId].name;
      detail = step.label;
      if (step.metric === 'xmult') value = `×${E.fmtMult(step.change)} 倍率`;
      else if (step.metric === 'rule') value = '保留饱腹';
      else value = `${signed(step.change)} ${step.metric === 'sat' ? '饱腹' : '倍率'}`;
      const dish = shell.querySelector(`[data-gr-item="${step.uid}"]`);
      if (dish) {
        dish.classList.add('score-source-active');
        dish.querySelector('.serve-score-pop')?.remove();
        const pop = document.createElement('span');
        pop.className = 'serve-score-pop';
        pop.dataset.metric = step.metric;
        pop.classList.toggle('score-penalty', step.change < 0);
        pop.textContent = value;
        pop.setAttribute('aria-hidden', 'true');
        dish.append(pop);
        setTimeout(() => pop.remove(), 520);
      }
      if (step.rule) shell.querySelector(`[data-score-rule="${step.rule}"]`)?.classList.add('score-source-active');
      vfx.scoreStep(step, dish, box.querySelector(step.metric === 'sat' ? '.sc-sat' : '.sc-mult'));
    } else if (step.rule) {
      source = D.RULES[step.rule].name;
      value = step.text;
      const plaque = shell.querySelector(`[data-score-rule="${step.rule}"]`);
      plaque?.classList.add('score-source-active');
      vfx.scoreStep(step, plaque, box.querySelector(kind === 'seat' ? '.sc-set' : '.sc-mult'));
    } else if (kind === 'seat') {
      source = step.line.pattern.name;
      value = `席面 ×${E.fmtMult(values.setMult)}`;
      detail = step.line.dir === 'row' ? '横向成席' : '纵向成席';
      for (const { x, y } of step.line.cells) {
        shell.querySelector(`[data-gr-x="${x}"][data-gr-y="${y}"]`)?.classList.add('score-source-active');
      }
      const tag = shell.querySelector(`[data-score-line="${lineKey(step.line)}"]`);
      tag?.classList.add('score-source-active');
      vfx.scoreStep(step, tag, box.querySelector('.sc-set'));
    } else {
      source = '上菜';
      value = `+${values.total} 饱腹`;
      box.classList.add('score-source-active');
      box.querySelector('.serve-announcement').textContent = `上菜，${values.total} 饱腹`;
      vfx.scoreStep(step, box.querySelector('.score-total b'), shell.querySelector('.hp-bar-wrap'));
    }
    cue.querySelector('.serve-score-source').textContent = source;
    cue.querySelector('.serve-score-value').textContent = value;
    cue.querySelector('.serve-score-effects').textContent = detail;
    const dish = kind === 'dish' ? { defId: step.defId, first: !sequence.heardDishes.has(step.uid) } : null;
    if (dish) sequence.heardDishes.add(step.uid);
    sfx.playScoreStep(kind === 'dish' ? step.metric : kind, index, step.change, dish);

    sequence.timer = setTimeout(
      kind === 'total' ? finishServing : playServeSequence,
      kind === 'total' ? (reducedMotion ? 160 : 510) : beat,
    );
  }

  function finishServing() {
    if (!serving) return;
    clearTimeout(serving.timer);
    const focused = document.activeElement?.id === 'btn-serve';
    serving = null;
    const result = E.serveBoard(state);
    if (!result.ok) {
      sfx.playError();
      showToast(result.error);
    } else {
      sfx.playDish();
      if (state.screen === 'REWARD' || state.screen === 'VICTORY') sfx.playWin();
    }
    render();
    if (focused) document.getElementById('btn-end-turn')?.focus({ preventScroll: true });
  }

  function finishCookingTurn() {
    if (turnSettling || serving) return;
    ui.selectedCardUid = null;
    ui.selectedGriddleUid = null;
    ui.griddleHoverCell = null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      E.endTurn(state);
      render();
      return;
    }

    turnSettling = true;
    clearTooltip();
    const root = document.getElementById('app');
    const holdInputs = (shell) => {
      shell.dataset.turnSettling = 'true';
      shell.setAttribute('aria-busy', 'true');
      const controls = [...shell.querySelectorAll('button:not(:disabled)')];
      controls.forEach((button) => { button.disabled = true; });
      return () => {
        delete shell.dataset.turnSettling;
        shell.removeAttribute('aria-busy');
        controls.forEach((button) => { button.disabled = false; });
      };
    };
    const shell = root.querySelector('.app-shell');
    const restoreFocus = document.activeElement?.id === 'btn-end-turn';
    shell.classList.add('fx-turn-ready');
    const releaseOldView = holdInputs(shell);

    setTimeout(() => {
      let resume;
      try {
        E.endTurn(state);
        render();
        if (state.screen === 'BATTLE') resume = holdInputs(root.querySelector('.app-shell'));
      } finally {
        releaseOldView();
        if (!resume) turnSettling = false;
      }
      if (!resume) return;
      setTimeout(() => {
        resume();
        turnSettling = false;
        if (restoreFocus) document.getElementById('btn-end-turn')?.focus({ preventScroll: true });
      }, vfx.turnFeedbackDuration);
    }, 120);
  }
  const SERVICE_ART = ['shop', 'event', 'rest', 'win', 'toll', 'cub', 'caravan', 'critic', 'smuggler', 'feast', 'spores', 'dock', 'loss', 'reward', 'table'];

  function serviceArt(scene) {
    const index = SERVICE_ART.indexOf(scene);
    if (index < 0) return '';
    const x = (index % 4) * 100 / 3;
    const y = Math.floor(index / 4) * 100 / 3;
    return `<div class="service-art" style="--art-x:${x}%;--art-y:${y}%;" aria-hidden="true"></div>`;
  }

  function renderRewardScreen() {
    const cardsHtml = state.rewardChoices
      .map((rw) => {
        const def = D.ITEM_DEFS[rw.defId];
        return `
          <button class="reward-card sts-card ${rw.taken ? 'taken' : ''}" ${rw.taken ? 'disabled' : ''} data-pick-reward="${rw.uid}" data-tip-kind="card" data-tip-uid="${rw.defId}">
            ${renderCardFace(rw.defId, {}, { count: def.kind === 'ingredient' || def.kind === 'tool' ? def.portions || 2 : 0 })}
          </button>`;
      })
      .join('');

    const picks = state.rewardPicks;
    const enemyName = state.battle ? state.battle.enemy.name : '客人';

    return `
      <div class="overlay-box service-screen service-reward">
        ${serviceArt('reward')}
        <h2>${enemyName}吃撑倒下了：留下 ${picks} 件${picks > 1 ? `（${state.rewardTaken} / ${picks}）` : ''}</h2>
        <div class="reward-bonus-strip">
          <span class="hud-pill" title="喂倒一桌回复的生命。">${S.icon('ui_heart', 13)} <b style="color:var(--green);">+${state.lastHeal || D.SERVE.winHeal}</b></span>
          <span class="hud-pill" title="小费：基础 ${D.ECON.tipWin}，每剩 1 次上菜再 ${D.ECON.tipPerServe}。">💰 <b style="color:var(--green);">+${state.lastTips || 0}</b></span>
          ${
            state.lastBag
              ? `<span class="hud-pill" data-tip-kind="def" data-tip-uid="${state.lastBag}">${S.icon('ui_bag', 13)} <b style="color:var(--green);">${D.ITEM_DEFS[state.lastBag].name}</b> ${renderMiniShape(D.ITEM_DEFS[state.lastBag].shape)}</span>`
              : ''
          }
          ${
            // 第 15 轮：菜板不再直接 +1 格，每两桌送一块拼板（进冷库）
            state.lastSlab
              ? `<span class="hud-pill" data-tip-kind="def" data-tip-uid="${state.lastSlab}">${S.icon('slab', 13)} <b style="color:var(--green);">${D.ITEM_DEFS[state.lastSlab].name}</b></span>`
              : ''
          }
        </div>
        <div class="reward-grid service-cards">${cardsHtml}</div>
      </div>
    `;
  }

  // 开店进货: pick exactly 2 of 5 offered items, they go into the 冷库
  function renderStockScreen() {
    const picked = state.stockPicked;
    const cardsHtml = state.stockChoices
      .map((defId) => {
        const def = D.ITEM_DEFS[defId];
        const isSel = picked.includes(defId);
        return `
          <button class="reward-card sts-card ${isSel ? 'picked' : ''}" aria-pressed="${isSel}" data-stock-pick="${defId}" data-tip-kind="card" data-tip-uid="${defId}">
            ${renderCardFace(defId, {}, { count: def.kind === 'ingredient' || def.kind === 'tool' ? def.portions || 2 : 0 })}
          </button>`;
      })
      .join('');

    return `
      <div class="overlay-box service-screen service-stock">
        <div class="service-stock-art" aria-hidden="true"><img src="./assets/itinerant-cart.png" alt=""></div>
        <div class="service-stock-content">
          <h2>开店进货：挑 2 样，每样进 ${D.SERVE.stockCopies} 件</h2>
          <div class="reward-grid service-cards">${cardsHtml}</div>
          <div class="service-actions">
            <button class="btn-primary" id="btn-stock-confirm" ${picked.length === 2 ? '' : 'disabled'}>进货完毕（${picked.length}/2）→</button>
          </div>
        </div>
      </div>
    `;
  }

  // 选桌: one card per candidate diner, shown before every PREP (also for single-option tables)
  function renderTableScreen() {
    const candidates = E.getTableCandidates(state);
    const cardsHtml = candidates
      .map((en) => {
        // 可留部位: small icons, each with the full item tooltip (name / chips / description)
        // 最后一个是它的座位（一件冷库器具）
        const dropIcons = [...(en.dropPool || []), ...(en.seat ? [en.seat] : [])]
          .filter((id) => D.ITEM_DEFS[id])
          .map((id) => `<span class="drop-ico" data-tip-kind="def" data-tip-uid="${id}">${S.getSprite(id)}</span>`)
          .join('');
        // One short line: the intents' short labels without the padding spaces / "（循环）"
        const movesShort =
          (en.intents || []).map((it) => String(it.short || '').replace(/\s+/g, '')).join(' → ') || en.moves || '—';
        return `
          <div class="table-col">
          <button class="reward-card table-card" data-pick-table="${en.id}">
            <div class="reward-art table-portrait"${en.flavor ? ` title="${en.flavor}"` : ''}>${serviceArt('table')}${renderEnemyPortrait(en)}</div>
            <div class="pick-name">${en.name}${
          en.returning ? ' <span class="schip burn" title="上一桌没有招待它。">回头客</span>' : ''
        }</div>
            <div><span class="hud-pill" title="胃口：喂到 0 它就吃撑倒下">胃口 <b>${en.maxHp}</b></span></div>
            ${renderTasteChips(en.taste)}
            ${en.returning ? `<div class="table-flavor">${en.returnNote || ''}</div>` : ''}
            <div class="table-line one-line" title="出手顺序：${en.moves || '—'}"><b>出手</b>${movesShort}</div>
            <div class="table-line table-drops" ${en.boss ? 'style="display:none;"' : ''}><b title="喂倒它之后，可以留下其中 ${en.picks || 1} 件">可留 ${en.picks || 1} 件</b>${dropIcons || '—'}</div>
          </button></div>`;
      })
      .join('');

    return `
      <div class="overlay-box service-screen service-table">
        <h2>第 ${E.dayOf(state.stageIndex) + 1} 天 · 第 ${E.slotOf(state.stageIndex) + 1} 桌：${candidates.length > 1 ? '招待哪一位？' : '招待这位客人'}</h2>
        ${candidates.some((en) => en.boss) ? '' : renderBossLine()}
        <div class="reward-grid service-choice-grid">${cardsHtml}</div>
      </div>
    `;
  }

  // ---------- 打烊后的节点 ----------
  // 两个去处选一个：黑市 / 有人敲门（事件）/ 歇业
  function renderRouteScreen() {
    const cards = (state.route || [])
      .map((n, i) => {
        const node = E.NODES[n.kind];
        const ev = n.eventId ? D.EVENTS.find((e) => e.id === n.eventId) : null;
        return `
          <button class="reward-card route-card" data-route="${i}">
            ${serviceArt(ev ? ev.id : n.kind)}
            <div class="pick-name">${node.name}</div>
            <div class="route-text">${ev ? ev.title : node.text}</div>
          </button>`;
      })
      .join('');
    return `
      <div class="overlay-box service-screen service-route">
        <h2>第 ${E.dayOf(state.stageIndex)} 天打烊了。明天开张之前去哪？</h2>
        <div class="reward-grid service-choice-grid">${cards}</div>
      </div>
    `;
  }

  function renderShopScreen() {
    const price = (g) =>
      `<span class="price-tag ${state.tips < g.price ? 'poor' : ''}">${S.icon('ui_coin', 12)} ${g.price}${g.was && g.was !== g.price ? ` <s>${g.was}</s>` : ''}</span>`;
    const plain = (g, name, color, art, type, text, tip) => `
          <button class="reward-card sts-card shop-card seat-card ${g.sold ? 'taken' : ''}" ${g.sold ? 'disabled' : ''} data-buy="${g.uid}"${tip || ''}>
            <span class="cf-name" style="background:${color};margin-left:0;">${name}</span>
            <span class="cf-art">${art}</span>
            <span class="cf-type">${type}</span>
            <span class="cf-text"><span class="cl">${text}</span></span>
            ${price(g)}
          </button>`;
    const cards = (state.shop || [])
      .map((g) => {
        if (g.kind === 'item') {
          const def = D.ITEM_DEFS[g.defId];
          const count = def.kind === 'ingredient' || def.kind === 'tool' ? def.portions || 2 : 0;
          return `
          <button class="reward-card sts-card shop-card ${g.sold ? 'taken' : ''}" ${g.sold ? 'disabled' : ''} data-buy="${g.uid}" data-tip-kind="card" data-tip-uid="${g.defId}">
            ${renderCardFace(g.defId, {}, { count })}
            ${price(g)}
          </button>`;
        }
        if (g.kind === 'board') return plain(g, '菜板', '#6b4a2a', S.icon('ui_crate', 30), '扩建', '菜板可多开 1 格。');
        if (g.kind === 'rule') {
          const r = D.RULES[g.ruleId];
          const art = S.ruleArt?.(g.ruleId) || `<span class="rule-emoji">${r.icon}</span>`;
          return plain(g, r.name, '#8a2f2f', art, '店规', r.text, ` data-tip-kind="kw" data-tip-uid="店规"`);
        }
        // 菜谱：学会一道合成配方。悬停看合成出来的那道菜
        if (g.kind === 'recipe') {
          const f = D.FUSIONS.find((x) => x.id === g.fusion);
          const out = D.ITEM_DEFS[f.out];
          return plain(g, `菜谱·${out.name}`, '#7a5c2e', S.getSprite(f.out), '菜谱', fusionText(f), ` data-tip-kind="card" data-tip-uid="${f.out}"`);
        }
        return '';
      })
      // 每个货位下面一个留货开关
      .map((html, i) => {
        const g = state.shop[i];
        const lock = g.sold
          ? ''
          : `<button class="lock-btn ${g.locked ? 'on' : ''}" aria-pressed="${Boolean(g.locked)}" data-lock="${g.uid}" title="留货：下次来黑市，这一格还在。刷新也不换掉它。">${g.locked ? '已留' : '留货'}</button>`;
        return `<div class="shop-slot${g.sold ? ' sold' : ''}">${html}${lock}</div>`;
      })
      .join('');
    // 卖回：冷库里的东西
    const sell = state.stashItems
      .map((it) => {
        const def = D.ITEM_DEFS[it.defId];
        return `<button class="sell-chip" data-sell="${it.uid}" title="卖掉${def.name}：小费 +${E.sellPrice(it.defId)}">${S.getSprite(it.defId)}<b>${E.sellPrice(it.defId)}</b></button>`;
      })
      .join('');
    const rr = E.rerollPrice(state);
    return `
      <div class="overlay-box service-screen service-shop">
        <div class="shop-awning" aria-hidden="true"></div>
        <h2>黑市</h2>
        ${renderBossLine()}
        <div class="reward-grid shop-grid">${cards}</div>
        <div class="sell-row" title="点一下卖掉冷库里的东西，按买价的一半。背包里的东西先在备菜时放回冷库。"><span>卖回</span>${sell || '<i>冷库是空的</i>'}</div>
        <div class="service-actions">
          <button class="btn-secondary ${state.tips < rr ? 'poor' : ''}" id="btn-reroll" title="把没买、没留的货全换一遍。这一晚每刷一次贵 1。">刷新 ${S.icon('ui_coin', 12)}${rr}</button>
          <button class="btn-primary" id="btn-leave-node">回店里 →</button>
        </div>
      </div>
    `;
  }

  // 合成配方的一句话：A + B（挨着某个引子）→ 新菜
  function fusionText(f) {
    const n = (id) => D.ITEM_DEFS[id].name;
    return `${n(f.a)} + ${n(f.b)}${f.need ? `，挨着${n(f.need)}` : ''} → ${n(f.out)}`;
  }

  function renderEventScreen() {
    const ev = E.getEvent(state);
    if (!ev) return '';
    const opts = ev.options
      .map((o, i) => {
        const ok = E.canAfford(state, o.fx);
        return `<button class="event-opt" data-event-opt="${i}" ${ok ? '' : 'disabled'}><b>${o.text}</b><span>${E.fxText(o.fx) || '无事发生'}${ok ? '' : '（小费不够）'}</span></button>`;
      })
      .join('');
    return `
      <div class="overlay-box service-screen service-event">
        ${serviceArt(ev.id)}
        <h2>${ev.title}</h2>
        <div class="event-text">${ev.text}</div>
        <div class="event-opts">${opts}</div>
      </div>
    `;
  }

  function renderEndScreen(won) {
    const boss = state.battle ? state.battle.enemy : null;
    const bossLine = won && boss ? `${boss.name}被拖进了后厨。` : '';
    return `
      <div class="overlay-box service-screen service-end ${won ? 'service-win' : 'service-loss'}">
        ${serviceArt(won ? 'win' : 'loss')}
        <h2>${won ? '今晚打烊。' : '你成了它的夜宵。'}</h2>
        ${!won && state.defeatReason ? `<div class="fame-line" style="cursor:default;">${state.defeatReason}</div>` : ''}
        ${bossLine ? `<div class="fame-line" style="cursor:default;">${bossLine}</div>` : ''}
        <div class="service-actions">
          <button class="btn-primary" id="btn-play-again">再来一局</button>
        </div>
      </div>
    `;
  }

  // ---------- Drag & drop (pointer events) ----------
  // While a pointer is down on a draggable we NEVER re-render: replacing innerHTML between
  // pointerdown and pointerup swaps the element under the cursor and the click / drop is lost.
  // During a drag only the ghost, a footprint overlay and a few classes change in place;
  // render() runs exactly once, when the drag ends. Under DRAG_THRESHOLD px of movement the
  // gesture stays a plain click and the click handlers in bindEvents() do their usual job.
  //   card : hand card  -> griddle cell   (R / right-click rotates)
  //   dish : dish on griddle -> serve button (serves the full board)
  //   prep : 背包 <-> 冷库 and inside each (R / right-click rotates)
  const DRAG_THRESHOLD = 5;
  const GHOST_CELL = 30; // px per shape cell of the floating ghost (smaller than any grid cell)

  function findDragSource(target) {
    if (state.screen === 'BATTLE' && state.battle) {
      const cardEl = target.closest('[data-hand-card]');
      if (cardEl) {
        const card = state.battle.hand.find((c) => c.cardUid === cardEl.dataset.handCard);
        if (!card) return null;
        return {
          kind: 'card',
          uid: card.cardUid,
          defId: card.defId,
          shape: E.cardShape(card),
          // keep the rotation already chosen in the click flow, if this card was selected
          rot: ui.selectedCardUid === card.cardUid ? ui.cardRot : 0,
          srcEl: cardEl,
        };
      }
      const grEl = target.closest('[data-gr-item]');
      if (grEl && !target.closest('.inline-shove-btn, .inline-dish-tag')) {
        const inst = state.battle.griddleItems.find((g) => g.uid === grEl.dataset.grItem);
        if (!inst || D.ITEM_DEFS[inst.defId].kind !== 'ingredient' || document.getElementById('btn-serve')?.disabled) return null;
        return {
          kind: 'dish',
          uid: inst.uid,
          defId: inst.defId,
          shape: [[1]],
          rot: 0,
          srcEl: grEl,
          spriteOpts: { shrunk: inst.shrunk, compressedCrit: inst.compressedCrit },
        };
      }
      return null;
    }
    if (state.screen === 'PREP') {
      const bpEl = target.closest('[data-bp-item]');
      const stEl = bpEl ? null : target.closest('[data-stash-item]');
      // 背包里一块格子块：按住它空着的一格（上面没放东西的地方）
      const bagEl = bpEl || stEl ? null : target.closest('[data-bag]');
      if (bagEl) {
        const bag = state.bags.find((b) => b.uid === bagEl.dataset.bag);
        if (!bag) return null;
        return { kind: 'bag', uid: bag.uid, defId: bag.defId, shape: E.getItemShape(bag), rot: bag.rotation || 0, srcEl: bagEl };
      }
      if (!bpEl && !stEl) return null;
      const from = bpEl ? 'backpack' : 'stash';
      const uid = bpEl ? bpEl.dataset.bpItem : stEl.dataset.stashItem;
      const item = (bpEl ? state.backpackItems : state.stashItems).find((i) => i.uid === uid);
      if (!item) return null;
      return {
        kind: 'prep',
        from,
        uid,
        defId: item.defId,
        shape: E.getItemShape(item),
        rot: item.rotation || 0,
        srcEl: bpEl || stEl,
      };
    }
    return null;
  }

  function onDragPointerDown(e) {
    if (serving || turnSettling || !e.isPrimary || e.button !== 0) return;
    if (drag) {
      // A previous gesture never got its pointerup (focus lost, ...): drop it first.
      if (drag.active) {
        finishDrag(false);
        return;
      }
      teardownDrag();
    }
    const target = e.target && e.target.closest ? e.target : null;
    if (!target) return;
    const src = findDragSource(target);
    if (!src) return;
    drag = {
      ...src,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      active: false, // becomes true once the pointer has moved DRAG_THRESHOLD px
      ghost: null,
      ghostW: 0,
      ghostH: 0,
      drop: null, // { zone, attr, gridEl, x, y, ok } under the cursor, or null
      fpKey: '',
    };
    document.addEventListener('pointermove', onDragPointerMove);
    document.addEventListener('pointerup', onDragPointerUp);
    document.addEventListener('pointercancel', onDragPointerCancel);
  }

  function onDragPointerMove(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (e.pointerType === 'mouse' && e.buttons !== 0 && (e.buttons & 1) === 0) {
      // Another button is still down but the left one is not: it was released while e.g. the
      // right button was held, and the browser fires no pointerup in that case -> end it here.
      // (buttons === 0 is deliberately NOT treated as a release: synthetic / automated mouse
      // moves often report no buttons at all, and a real release always sends pointerup.)
      if (drag.active) updateDragVisuals();
      finishDrag(true);
      return;
    }
    if (!drag.active) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (dx * dx + dy * dy < DRAG_THRESHOLD * DRAG_THRESHOLD) return;
      beginDrag();
    }
    updateDragVisuals();
  }

  function onDragPointerUp(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    if (!drag.active) {
      // Plain click: stop tracking and let the click event run the normal click flow.
      teardownDrag();
      return;
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    updateDragVisuals();
    finishDrag(true);
  }

  function onDragPointerCancel(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    finishDrag(false);
  }

  function beginDrag() {
    drag.active = true;
    clearTooltip();
    // Click-flow selections would fight with the drag. Only state + classes change here; the
    // DOM is brought back in sync by the single render() at the end of the drag.
    if (drag.kind === 'prep' || drag.kind === 'bag') {
      ui.prepHolding = null;
      ui.prepHoverCell = null;
      ui.stashHoverCell = null;
      document.querySelectorAll('.grid-item-box.selected').forEach((el) => el.classList.remove('selected'));
    } else if (drag.kind === 'card') {
      ui.selectedCardUid = null;
      ui.griddleHoverCell = null;
      document.querySelectorAll('.hand-card.selected').forEach((el) => el.classList.remove('selected'));
    }
    document
      .querySelectorAll('.bp-cell, .st-cell, .gr-cell')
      .forEach((el) => el.classList.remove('preview-ok', 'preview-bad'));
    drag.srcEl.classList.add('drag-source');
    if (drag.kind === 'bag') document.querySelectorAll(`[data-bag="${drag.uid}"]`).forEach((el) => el.classList.add('drag-source'));
    document.body.classList.add('gs-dragging');
    if (drag.kind === 'dish') {
      const plate = document.getElementById('btn-serve');
      if (plate) plate.classList.add('drop-target');
    }
    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    document.body.appendChild(ghost);
    drag.ghost = ghost;
    updateGhost();
    sfx.playSnap();
  }

  // (Re)build the ghost for the current rotation, then put it under the cursor.
  function updateGhost() {
    if (!drag || !drag.ghost) return;
    const def = D.ITEM_DEFS[drag.defId];
    const unit = drag.kind === 'dish' ? 40 : GHOST_CELL;
    const base = drag.shape;
    const rotated = E.rotateShape(base, drag.rot);
    drag.ghostW = rotated[0].length * unit;
    drag.ghostH = rotated.length * unit;
    const g = drag.ghost;
    g.style.width = `${drag.ghostW}px`;
    g.style.height = `${drag.ghostH}px`;
    g.style.background = `linear-gradient(180deg, ${def.color}cc 0%, #181322f2 100%)`;
    // The art box keeps the un-rotated proportions and is rotated as a whole, so a 2×1 sprite
    // turned 90° fills the 1×2 ghost instead of being squeezed into it.
    const artW = base[0].length * unit - 6;
    const artH = base.length * unit - 6;
    const deg = (((drag.rot % 4) + 4) % 4) * 90;
    g.innerHTML = `<div class="drag-ghost-art" style="width:${artW}px;height:${artH}px;transform:translate(-50%,-50%) rotate(${deg}deg);">${S.getSprite(
      drag.defId,
      drag.spriteOpts || {}
    )}</div>`;
    positionGhost();
  }

  function positionGhost() {
    if (!drag || !drag.ghost) return;
    const left = Math.round(drag.x - drag.ghostW / 2);
    const top = Math.round(drag.y - drag.ghostH / 2);
    drag.ghost.style.transform = `translate(${left}px, ${top}px)`;
  }

  // Which cell of grid #gridId would be the footprint's top-left if the item were dropped now?
  // Pure geometry (cell rects), so item boxes lying on top of the cells do not get in the way.
  // The footprint is centred on the cursor and clamped into the grid. null = cursor not on it.
  function locateGridCell(gridId, attr, cols, rows) {
    const gridEl = document.getElementById(gridId);
    if (!gridEl) return null;
    const gr = gridEl.getBoundingClientRect();
    if (drag.x < gr.left || drag.x > gr.right || drag.y < gr.top || drag.y > gr.bottom) return null;
    const c0 = gridEl.querySelector(`[data-${attr}-x="0"][data-${attr}-y="0"]`);
    const c1 = gridEl.querySelector(`[data-${attr}-x="1"][data-${attr}-y="1"]`);
    if (!c0 || !c1) return null;
    const r0 = c0.getBoundingClientRect();
    const r1 = c1.getBoundingClientRect();
    const pitchX = r1.left - r0.left;
    const pitchY = r1.top - r0.top;
    if (pitchX <= 0 || pitchY <= 0) return null;
    const rotated = E.rotateShape(drag.shape, drag.rot);
    const w = rotated[0].length;
    const h = rotated.length;
    const boxW = (w - 1) * pitchX + r0.width;
    const boxH = (h - 1) * pitchY + r0.height;
    let x = Math.round((drag.x - boxW / 2 - r0.left) / pitchX);
    let y = Math.round((drag.y - boxH / 2 - r0.top) / pitchY);
    x = Math.max(0, Math.min(cols - w, x));
    y = Math.max(0, Math.min(rows - h, y));
    return { gridEl, x, y };
  }

  // What is under the cursor right now, and would the drop be legal? Uses the same engine
  // checks as the click flow (canPlaceOnGriddle + energy / canPlaceInBackpack / canPlaceInStash).
  function computeDrop() {
    if (drag.kind === 'dish') {
      const plate = document.getElementById('btn-serve');
      if (!plate) return null;
      const r = plate.getBoundingClientRect();
      const pad = 10;
      const over =
        drag.x >= r.left - pad && drag.x <= r.right + pad && drag.y >= r.top - pad && drag.y <= r.bottom + pad;
      return over ? { zone: 'plate', attr: '', gridEl: null, x: 0, y: 0, ok: true } : null;
    }
    if (drag.kind === 'card') {
      const b = state.battle;
      if (!b) return null;
      const hit = locateGridCell('griddle-board', 'gr', D.GRIDDLE_SIZE, D.GRIDDLE_SIZE);
      if (!hit) return null;
      const ok = E.canPlayAt(state, drag.uid, hit.x, hit.y, drag.rot);
      return { zone: 'griddle', attr: 'gr', gridEl: hit.gridEl, x: hit.x, y: hit.y, ok };
    }
    let hit = locateGridCell('bp-grid', 'bp', D.BACKPACK_MAX_W, D.BACKPACK_MAX_H);
    if (hit) {
      const ok =
        drag.kind === 'bag'
          ? E.moveBag(state, drag.uid, hit.x, hit.y, drag.rot, true).ok
          : canDropInBackpack(drag.defId, drag.from, drag.uid, drag.shape, hit.x, hit.y, drag.rot);
      return { zone: 'backpack', attr: 'bp', gridEl: hit.gridEl, x: hit.x, y: hit.y, ok };
    }
    hit = locateGridCell('stash-grid', 'st', E.STASH_W, E.STASH_H);
    if (hit && drag.kind === 'bag') {
      return { zone: 'stash', attr: 'st', gridEl: hit.gridEl, x: hit.x, y: hit.y, ok: E.bagToStash(state, drag.uid, hit.x, hit.y, drag.rot, true).ok };
    }
    if (hit) {
      const chk = E.canPlaceInStash(
        state.stashItems,
        drag.defId,
        drag.shape,
        hit.x,
        hit.y,
        drag.rot,
        drag.from === 'stash' ? drag.uid : null
      );
      return { zone: 'stash', attr: 'st', gridEl: hit.gridEl, x: hit.x, y: hit.y, ok: chk.ok };
    }
    return null;
  }

  // Move the ghost and repaint the footprint overlay (green = legal, red = not). In place only.
  function updateDragVisuals() {
    if (!drag || !drag.active) return;
    positionGhost();
    const drop = computeDrop();
    drag.drop = drop;
    const key = drop ? `${drop.zone}:${drop.x},${drop.y}:${drag.rot}:${drop.ok ? 1 : 0}` : '';
    if (key === drag.fpKey) return; // same cells as last time: nothing to repaint
    drag.fpKey = key;
    document.querySelectorAll('.drop-fp-layer').forEach((el) => el.remove());
    if (drag.kind === 'dish') {
      const plate = document.getElementById('btn-serve');
      if (plate) plate.classList.toggle('drop-hover', Boolean(drop));
      return;
    }
    if (!drop) return;
    // The overlay sits above the item boxes, so the footprint stays visible on occupied cells.
    const layer = document.createElement('div');
    layer.className = 'drop-fp-layer';
    for (const c of E.getCells(drag.shape, drop.x, drop.y, drag.rot)) {
      const cellEl = drop.gridEl.querySelector(`[data-${drop.attr}-x="${c.x}"][data-${drop.attr}-y="${c.y}"]`);
      if (!cellEl) continue;
      const box = document.createElement('div');
      box.className = `drop-fp ${drop.ok ? 'ok' : 'bad'}`;
      box.style.left = `${cellEl.offsetLeft}px`;
      box.style.top = `${cellEl.offsetTop}px`;
      box.style.width = `${cellEl.offsetWidth}px`;
      box.style.height = `${cellEl.offsetHeight}px`;
      layer.appendChild(box);
    }
    drop.gridEl.appendChild(layer);
  }

  function rotateDrag() {
    if (!drag || !drag.active || drag.kind === 'dish') return;
    drag.rot = (drag.rot + 1) % 4;
    sfx.playSnap();
    updateGhost();
    updateDragVisuals();
  }

  // Stop tracking the pointer and remove everything the drag put outside #app.
  // Does not render and does not apply anything. Returns the drag that was torn down (or null).
  function teardownDrag() {
    const d = drag;
    drag = null;
    document.removeEventListener('pointermove', onDragPointerMove);
    document.removeEventListener('pointerup', onDragPointerUp);
    document.removeEventListener('pointercancel', onDragPointerCancel);
    if (d && d.active) {
      if (d.ghost) d.ghost.remove();
      document.body.classList.remove('gs-dragging');
      document.querySelectorAll('.drop-fp-layer').forEach((el) => el.remove());
    }
    return d;
  }

  // End of a drag: commit = released by the user (apply the drop if there is one),
  // otherwise cancel. Either way this is the one place a drag re-renders.
  function finishDrag(commit) {
    const d = teardownDrag();
    if (!d || !d.active) return;
    swallowClick = true;
    setTimeout(() => {
      swallowClick = false;
    }, 60);
    if (commit && d.drop) applyDrop(d);
    else if (commit) sfx.playError();
    render();
  }

  function applyDrop(d) {
    const drop = d.drop;
    if (d.kind === 'card' && drop.zone === 'griddle') {
      // The engine re-checks energy + placement, exactly like a click on that cell.
      const res = E.playCardToGriddle(state, d.uid, drop.x, drop.y, d.rot);
      if (!res.ok) {
        sfx.playError();
        showToast(res.error);
        return;
      }
      if (res.skill) sfx.playTool(d.defId);
      else sfx.playIngredientPlace(res.inst.defId);
      vfx.burstPlace(drop.x, drop.y);
      ui.selectedGriddleUid = null;
      return;
    }
    if (d.kind === 'dish' && drop.zone === 'plate') {
      beginServing();
      return;
    }
    if (d.kind === 'bag') {
      const res = drop.zone === 'backpack' ? E.moveBag(state, d.uid, drop.x, drop.y, d.rot) : E.bagToStash(state, d.uid, drop.x, drop.y, d.rot);
      if (!res.ok) {
        sfx.playError();
        showToast(res.error);
        return;
      }
      sfx.playPack();
      return;
    }
    if (d.kind === 'prep' && (drop.zone === 'backpack' || drop.zone === 'stash')) {
      const res = movePrepItem(d.from, d.uid, drop.zone, drop.x, drop.y, d.rot);
      if (!res.ok) {
        // Snap back: nothing was changed, the render() in finishDrag redraws it where it was.
        sfx.playError();
        showToast(res.reason);
        return;
      }
      sfx.playPack();
    }
  }

  function render() {
    if (serving) return;
    // A render replaces every element a drag refers to: abandon any drag first.
    if (drag) teardownDrag();
    clearTooltip();
    const root = document.getElementById('app');
    let bodyHtml = '';
    if (state.screen === 'STOCK') bodyHtml = renderStockScreen();
    else if (state.screen === 'TABLE') bodyHtml = renderTableScreen();
    else if (state.screen === 'PREP') bodyHtml = renderPrepScreen();
    else if (state.screen === 'BATTLE') bodyHtml = renderBattleScreen();
    else if (state.screen === 'REWARD') bodyHtml = renderRewardScreen();
    else if (state.screen === 'ROUTE') bodyHtml = renderRouteScreen();
    else if (state.screen === 'SHOP') bodyHtml = renderShopScreen();
    else if (state.screen === 'EVENT') bodyHtml = renderEventScreen();
    else if (state.screen === 'VICTORY') bodyHtml = renderEndScreen(true);
    else if (state.screen === 'DEFEAT') bodyHtml = renderEndScreen(false);

    root.innerHTML = `<div class="app-shell ${state.screen === 'BATTLE' ? 'battle-mode' : ''}">${renderHeader()}${bodyHtml}</div>`;
    bindEvents();
    renderToastOnly();

    const vfxCanvas = document.getElementById('griddle-vfx-canvas');
    if (state.screen === 'BATTLE' && vfxCanvas) {
      vfx.attach(vfxCanvas, () => state.battle);
    } else {
      vfx.detach();
    }
    vfx.sync?.(state, root);
  }

  function buildTooltipFor(kind, uid) {
    if (kind === 'def') {
      // Item definition by id: 进货 / 留部位 pick tiles and the 可留 icons on the table cards.
      // Carries everything those tiles no longer print: deck count, chips, description, footprint.
      const def = D.ITEM_DEFS[uid];
      if (!def) return null;
      return {
        title: def.name,
        badge: def.kind === 'tool' ? `${def.portions || 1} 张技能牌` : def.kind === 'ingredient' ? `${def.portions || 2} 张牌` : '不进入牌组',
        chipsHtml: renderItemChips(uid),
        desc: `${itemDesc(uid)}<div class="tip-shape-row">占格 ${renderMiniShape(def.shape, 0)}</div>`,
      };
    }
    // 卡面自己带规则文本的地方（进货、留部位）：只解释词条
    if (kind === 'card') return D.ITEM_DEFS[uid] ? { kwOnly: true, desc: itemDesc(uid) } : null;
    // 直接解释一个词条（油格、冷库格子给的发育）
    if (kind === 'kw') return { kwOnly: true, desc: uid };
    // 快上按钮（第 14 轮）：底下带 快上 → 鲜 → 汤格 的词条说明
    if (kind === 'freeserve') return { title: '快上', desc: '这次上菜不算次数。也可把菜板上的一道菜拖到这里快上，端上整盘。' };
    if (kind === 'bp') {
      const it = state.backpackItems.find((x) => x.uid === uid);
      if (!it) return null;
      const def = D.ITEM_DEFS[it.defId];
      const { enchMap } = E.computeBackpackEnchantments(state.backpackItems);
      const ench = enchMap.get(it.uid);
      return {
        title: def.name,
        badge: cardBadge(it),
        chipsHtml: renderItemChips(it.defId, {
          ...E.growthFlags(it),
          directionalUp: it.directionalUp,
          ench,
        }),
        desc: itemDesc(it.defId, { ...E.growthFlags(it), ench }),
      };
    }
    // 背包里的一块格子块
    if (kind === 'bag') {
      const bag = state.bags.find((b) => b.uid === uid);
      if (!bag) return null;
      const def = D.ITEM_DEFS[bag.defId];
      return { title: def.name, badge: '背包格子块', chipsHtml: '', desc: `背包 +${def.cells} 格。<br>按住空着的格子拖动，上面整件放着的东西一起挪。<br>拖回冷库要先清空。` };
    }
    if (kind === 'rule') {
      const r = state.rules.find((x) => x.uid === uid);
      if (!r) return null;
      const def = D.RULES[r.id];
      const hit = state.screen === 'BATTLE' && state.battle ? (E.scoreBoard(state).ruleHits || {})[r.id] : null;
      const now = def.grows ? `<div class="tip-next">现在：倍率 +${E.fmtMult(def.grows * (1 + (r.n || 0)))}。</div>` : '';
      return {
        title: def.name,
        badge: '店规',
        chipsHtml: '',
        desc: `${def.text}${now}${hit ? `<div class="tip-next">这次上菜起作用${typeof hit === 'string' ? `：${hit}` : ''}。</div>` : ''}`,
      };
    }
    if (kind === 'note') {
      return {
        title: '冷库',
        badge: '',
        chipsHtml: '',
        desc: '每过一桌，留在冷库里的食材熟成 1 次。<br>器具周围一圈（斜角也算）的食材另外获得器具写的效果。<br>挨着引子的食材串味：换成引子写的类别。<br>配方上的两样东西挨着，合成一道新菜（先合成，再长别的）。<br>调料和导管不变。',
      };
    }
    if (kind === 'st') {
      const st = state.stashItems.find((x) => x.uid === uid);
      if (!st) return null;
      const def = D.ITEM_DEFS[st.defId];
      const next = E.previewStashGrowth(state, st);
      const fz = E.fusionFor(state, st);
      const after = fz
        ? `<div class="tip-next">过一桌：和${D.ITEM_DEFS[fz.with.defId].name}合成${D.ITEM_DEFS[fz.out].name}。</div>`
        : next.length
          ? `<div class="tip-next">留在此格，过一桌：${next.map((g) => g.label).join('、')}。</div>`
          : '';
      return {
        title: def.name,
        badge: cardBadge(st),
        chipsHtml: renderItemChips(st.defId, E.growthFlags(st)),
        desc: itemDesc(st.defId, E.growthFlags(st)) + after,
      };
    }
    if (kind === 'hand' && state.battle) {
      const card = state.battle.hand.find((c) => c.cardUid === uid);
      if (!card) return null;
      const flags = E.growthFlags(card);
      const grown = [flags.aged ? '熟成' : '', flags.chilled ? '冰镇' : '', flags.smoked ? '烟熏' : '', flags.fermented ? '发酵' : ''].join(' ');
      return { kwOnly: true, desc: `${itemDesc(card.defId, { ...flags, ench: card.ench })} ${grown}` };
    }
    if (kind === 'gr' && state.battle) {
      const it = state.battle.griddleItems.find((g) => g.uid === uid);
      if (!it) return null;
      const def = D.ITEM_DEFS[it.defId];
      const isIng = def.kind === 'ingredient';
      return {
        title: def.name,
        badge: !isIng ? '障碍' : def.cook ? (it.cook < def.cook ? '生' : '熟') : '',
        chipsHtml: isIng ? renderItemChips(it.defId, it) : '',
        desc:
          itemDesc(it.defId, it) +
          (isIng && E.cardStats(it).soak > 0 && E.getCells(def.shape, it.x, it.y, it.rotation).some((c) => E.isSoupCell(state.battle, c.x, c.y)) ? '<div>压在汤格上：入味翻倍。</div>' : '') +
          (isIng && E.canTakeBack(state, it.uid) ? '<div class="tip-next">点一下拿回手里。</div>' : ''),
      };
    }
    return null;
  }

  function bindHoverTooltips() {
    document.querySelectorAll('[data-tip-kind]').forEach((el) => {
      el.addEventListener('pointerenter', (e) => {
        if (drag && drag.active) return; // no tooltips while something is being dragged
        const info = buildTooltipFor(el.dataset.tipKind, el.dataset.tipUid);
        if (info) {
          const anchor = info.kwOnly && el.classList.contains('sts-card') ? el.getBoundingClientRect() : null;
          ui.tooltip = { ...info, x: e.clientX, y: e.clientY, anchor };
          renderTooltipOnly();
        }
      });
      el.addEventListener('pointermove', (e) => {
        if (drag && drag.active) return;
        if (ui.tooltip) {
          ui.tooltip.x = e.clientX;
          ui.tooltip.y = e.clientY;
          renderTooltipOnly();
        }
      });
      el.addEventListener('pointerleave', clearTooltip);
    });
  }

  function bindEvents() {
    bindHoverTooltips();

    document.getElementById('btn-mute')?.addEventListener('click', () => {
      sfx.muted = !sfx.muted;
      if (!sfx.muted) sfx.playSnap();
      render();
      document.getElementById('btn-mute')?.focus({ preventScroll: true });
    });

    document.getElementById('btn-reset')?.addEventListener('click', () => {
      state = E.createInitialGameState();
      ui.prepHolding = null;
      ui.prepInspectUid = null;
      ui.selectedCardUid = null;
      ui.selectedGriddleUid = null;
      sfx.playSnap();
      render();
    });

    // 店规挂牌上的“卖”
    document.querySelectorAll('[data-sell-rule]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const res = E.sellRule(state, btn.dataset.sellRule);
        if (!res.ok) {
          sfx.playError();
          showToast(res.error);
          return;
        }
        clearTooltip();
        sfx.playDish();
        showToast(res.msg);
        render();
      });
    });

    if (state.screen === 'STOCK') {
      document.querySelectorAll('[data-stock-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = E.toggleStockPick(state, btn.dataset.stockPick);
          if (!res.ok) {
            sfx.playError();
            showToast(res.error);
            return;
          }
          sfx.playSnap();
          render();
        });
      });

      document.getElementById('btn-stock-confirm')?.addEventListener('click', () => {
        const res = E.confirmStockPick(state);
        if (!res.ok) {
          sfx.playError();
          showToast(res.error);
          return;
        }
        sfx.playPlace();
        render();
      });
    }

    if (state.screen === 'TABLE') {
      // 回应客人的来意 / 请它喝一杯
      const act = (sel, run) =>
        document.querySelectorAll(sel).forEach((btn) => {
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const res = run(btn);
            if (!res.ok) {
              sfx.playError();
              showToast(res.error);
              return;
            }
            sfx.playSnap();
            render();
            if (res.msg) showToast(res.msg);
          });
        });
      document.querySelectorAll('[data-pick-table]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = E.chooseTable(state, btn.dataset.pickTable);
          if (!res.ok) {
            sfx.playError();
            showToast(res.error);
            return;
          }
          ui.prepHolding = null;
          ui.prepInspectUid = null;
          sfx.playSnap();
          render();
          if (res.msg) showToast(res.msg);
        });
      });
    }

    if (state.screen === 'PREP') {
      document.querySelectorAll('[data-bp-item]').forEach((el) => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const uid = el.dataset.bpItem;
          const item = state.backpackItems.find((i) => i.uid === uid);
          if (!item) return;
          ui.prepInspectUid = uid;
          if (ui.prepHolding?.from === 'backpack' && ui.prepHolding.uid === uid) {
            ui.prepHolding = null;
          } else {
            ui.prepHolding = { from: 'backpack', uid, rotation: item.rotation };
          }
          sfx.playSnap();
          render();
        });
      });

      document.querySelectorAll('[data-stash-item]').forEach((el) => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const uid = el.dataset.stashItem;
          const st = state.stashItems.find((s) => s.uid === uid);
          if (!st) return;
          ui.prepInspectUid = uid;
          if (ui.prepHolding?.from === 'stash' && ui.prepHolding.uid === uid) {
            ui.prepHolding = null;
          } else {
            ui.prepHolding = { from: 'stash', uid, rotation: st.rotation || 0 };
          }
          sfx.playSnap();
          render();
        });
      });


      document.querySelectorAll('[data-st-x]').forEach((cell) => {
        const x = Number(cell.dataset.stX);
        const y = Number(cell.dataset.stY);
        cell.addEventListener('mouseenter', () => {
          if (ui.prepHolding) {
            ui.stashHoverCell = { x, y };
            updateStashPreviewClasses();
          }
        });
        cell.addEventListener('click', () => {
          if (!ui.prepHolding) return;
          const res = movePrepItem(ui.prepHolding.from, ui.prepHolding.uid, 'stash', x, y, ui.prepHolding.rotation);
          if (!res.ok) {
            sfx.playError();
            showToast(res.reason);
            return;
          }
          ui.prepHolding = null;
          ui.stashHoverCell = null;
          sfx.playPack();
          render();
        });
        cell.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          if (ui.prepHolding) {
            ui.prepHolding = null;
            ui.stashHoverCell = null;
            render();
          }
        });
      });

      document.querySelectorAll('[data-bp-x]').forEach((cell) => {
        const x = Number(cell.dataset.bpX);
        const y = Number(cell.dataset.bpY);
        cell.addEventListener('mouseenter', () => {
          if (ui.prepHolding) {
            ui.prepHoverCell = { x, y };
            updateBackpackPreviewClasses();
          }
        });
        cell.addEventListener('click', () => {
          if (ui.prepHolding) {
            const res = movePrepItem(ui.prepHolding.from, ui.prepHolding.uid, 'backpack', x, y, ui.prepHolding.rotation);
            if (!res.ok) {
              sfx.playError();
              showToast(res.reason);
              return;
            }
            ui.prepHolding = null;
            ui.prepHoverCell = null;
            sfx.playPack();
            render();
          }
        });
        cell.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          if (ui.prepHolding) {
            ui.prepHolding = null;
            ui.prepHoverCell = null;
            render();
          }
        });
      });

      // Leaving a grid drops its stale click-flow footprint preview (class toggle only, no render)
      document.getElementById('bp-grid')?.addEventListener('pointerleave', () => {
        ui.prepHoverCell = null;
        updateBackpackPreviewClasses();
      });
      document.getElementById('stash-grid')?.addEventListener('pointerleave', () => {
        ui.stashHoverCell = null;
        updateStashPreviewClasses();
      });

      document.getElementById('btn-prep-rotate')?.addEventListener('click', () => {
        if (ui.prepHolding) {
          ui.prepHolding.rotation = (ui.prepHolding.rotation + 1) % 4;
          sfx.playSnap();
          render();
        }
      });

      document.getElementById('btn-to-stash')?.addEventListener('click', () => {
        const idx = state.backpackItems.findIndex((i) => i.uid === ui.prepInspectUid);
        if (idx >= 0) {
          const item = state.backpackItems[idx];
          const slot = E.findFreeInStash(state.stashItems, item.defId, E.getItemShape(item), item.rotation);
          if (!slot) {
            sfx.playError();
            showToast('冷库已满。');
            return;
          }
          const [removed] = state.backpackItems.splice(idx, 1);
          state.stashItems.push({
            ...removed,
            x: slot.x,
            y: slot.y,
            rotation: slot.rotation,
          });
          ui.prepHolding = null;
          sfx.playSnap();
          render();
        }
      });

      document.getElementById('btn-mutate')?.addEventListener('click', () => {
        const res = E.mutateBackpackItem(state, ui.prepInspectUid);
        if (!res.ok) {
          sfx.playError();
          showToast(res.error);
          return;
        }
        sfx.playWin();
        showToast(res.msg);
        render();
      });

      document.getElementById('btn-start-battle')?.addEventListener('click', () => {
        const res = E.startBattle(state);
        if (!res.ok) {
          sfx.playError();
          showToast(res.error);
          return;
        }
        ui.prepHolding = null;
        ui.selectedCardUid = null;
        ui.selectedGriddleUid = null;
        sfx.playPlace();
        render();
      });
    }

    if (state.screen === 'BATTLE') {
      document.querySelectorAll('[data-hand-card]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const uid = btn.dataset.handCard;
          const card = state.battle.hand.find((c) => c.cardUid === uid);
          // 不用选目标的技能牌（铜铃）：点一下就用
          if (card && D.ITEM_DEFS[card.defId].target === 'none') {
            const res = E.playCardToGriddle(state, uid, -1, -1, 0);
            if (!res.ok) {
              sfx.playError();
              showToast(res.error);
              return;
            }
            ui.selectedCardUid = null;
            sfx.playTool(card.defId);
            render();
            return;
          }
          if (ui.selectedCardUid === uid) ui.selectedCardUid = null;
          else {
            ui.selectedCardUid = uid;
            ui.cardRot = 0;
          }
          sfx.playSnap();
          render();
        });
      });

      document.getElementById('btn-card-rotate')?.addEventListener('click', () => {
        ui.cardRot = (ui.cardRot + 1) % 4;
        sfx.playSnap();
        render();
      });

      document.querySelectorAll('[data-gr-x]').forEach((cell) => {
        const x = Number(cell.dataset.grX);
        const y = Number(cell.dataset.grY);
        cell.addEventListener('mouseenter', () => {
          if (ui.selectedCardUid) {
            ui.griddleHoverCell = { x, y };
            updateGriddlePreviewClasses();
          }
        });
        cell.addEventListener('click', () => {
          // 菜板边上亮着的格子：开出来
          if (E.canOpenBoardCell(state, x, y)) {
            E.openBoardCell(state, x, y);
            sfx.playSnap();
            render();
            return;
          }
          if (!ui.selectedCardUid) return;
          const card = state.battle.hand.find((entry) => entry.cardUid === ui.selectedCardUid);
          const res = E.playCardToGriddle(state, ui.selectedCardUid, x, y, ui.cardRot);
          if (!res.ok) {
            sfx.playError();
            showToast(res.error);
            return;
          }
          if (res.skill) sfx.playTool(card?.defId);
          else sfx.playIngredientPlace(res.inst.defId);
          vfx.burstPlace(x, y);
          ui.selectedCardUid = null;
          ui.griddleHoverCell = null;
          render();
        });
      });

      document.getElementById('griddle-board')?.addEventListener('pointerleave', () => {
        ui.griddleHoverCell = null;
        updateGriddlePreviewClasses();
      });

      // 这回合刚放上去的菜：点一下拿回手里
      document.querySelectorAll('[data-gr-item]').forEach((el) => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const uid = el.dataset.grItem;
          // 手里选着一张牌（锅铲、油壶…）：用在这道菜压着的那一格上
          if (ui.selectedCardUid) {
            const cellEl = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.dataset && n.dataset.grX !== undefined);
            if (!cellEl) return;
            const cx = Number(cellEl.dataset.grX);
            const cy = Number(cellEl.dataset.grY);
            const card = state.battle.hand.find((entry) => entry.cardUid === ui.selectedCardUid);
            const res = E.playCardToGriddle(state, ui.selectedCardUid, cx, cy, ui.cardRot);
            if (!res.ok) {
              sfx.playError();
              showToast(res.error);
              return;
            }
            if (res.skill) sfx.playTool(card?.defId);
            else sfx.playIngredientPlace(res.inst.defId);
            ui.selectedCardUid = null;
            ui.griddleHoverCell = null;
            render();
            return;
          }
          if (!E.canTakeBack(state, uid)) return;
          E.takeBack(state, uid);
          ui.selectedCardUid = null;
          sfx.playSnap();
          render();
        });
      });

      document.getElementById('btn-serve')?.addEventListener('click', beginServing);

      // 倒掉：选中的那张手牌进弃牌堆，再摸 1 张
      document.getElementById('btn-discard')?.addEventListener('click', () => {
        if (!ui.selectedCardUid) {
          sfx.playError();
          showToast(state.battle.discards > 0 ? '先选一张手牌，再点倒掉。' : '这一桌不能再倒掉了。');
          return;
        }
        const res = E.discardCard(state, ui.selectedCardUid);
        if (!res.ok) {
          sfx.playError();
          showToast(res.error);
          return;
        }
        ui.selectedCardUid = null;
        ui.griddleHoverCell = null;
        sfx.playWash();
        render();
      });

      document.getElementById('btn-end-turn')?.addEventListener('click', finishCookingTurn);
    }

    if (state.screen === 'ROUTE') {
      document.querySelectorAll('[data-route]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = E.chooseRoute(state, Number(btn.dataset.route));
          if (!res.ok) {
            sfx.playError();
            showToast(res.error);
            return;
          }
          if (res.msg) showToast(res.msg);
          sfx.playSnap();
          render();
        });
      });
    }
    if (state.screen === 'SHOP') {
      document.querySelectorAll('[data-buy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = E.buyShop(state, btn.dataset.buy);
          if (!res.ok) {
            sfx.playError();
            showToast(res.error);
            return;
          }
          sfx.playDish();
          render();
        });
      });
      document.querySelectorAll('[data-lock]').forEach((btn) => {
        btn.addEventListener('click', () => {
          E.toggleLock(state, btn.dataset.lock);
          sfx.playSnap();
          render();
        });
      });
      document.querySelectorAll('[data-sell]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = E.sellItem(state, btn.dataset.sell);
          if (!res.ok) {
            sfx.playError();
            showToast(res.error);
            return;
          }
          sfx.playDish();
          showToast(res.msg);
          render();
        });
      });
      document.getElementById('btn-reroll')?.addEventListener('click', () => {
        const res = E.rerollShop(state);
        if (!res.ok) {
          sfx.playError();
          showToast(res.error);
          return;
        }
        sfx.playSnap();
        render();
      });
      document.getElementById('btn-leave-node')?.addEventListener('click', () => {
        E.leaveNode(state);
        sfx.playSnap();
        render();
      });
    }
    if (state.screen === 'EVENT') {
      document.querySelectorAll('[data-event-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = E.chooseEvent(state, Number(btn.dataset.eventOpt));
          if (!res.ok) {
            sfx.playError();
            showToast(res.error);
            return;
          }
          if (res.msg) showToast(res.msg);
          sfx.playSnap();
          render();
        });
      });
    }
    if (state.screen === 'REWARD') {
      document.querySelectorAll('[data-pick-reward]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = E.takeReward(state, btn.dataset.pickReward);
          if (!res.ok) return;
          sfx.playDish();
          render();
          if (res.msg) showToast(res.msg);
        });
      });
    }

    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      state = E.createInitialGameState();
      ui.prepHolding = null;
      ui.prepInspectUid = null;
      ui.selectedCardUid = null;
      ui.selectedGriddleUid = null;
      sfx.playSnap();
      render();
    });
  }

  function updateBackpackPreviewClasses() {
    document.querySelectorAll('.bp-cell').forEach((el) => el.classList.remove('preview-ok', 'preview-bad'));
    if (!ui.prepHolding || !ui.prepHoverCell) return;
    const shape = getHeldShape();
    if (!shape) return;
    const ok = canDropInBackpack(getHeldItem().defId, ui.prepHolding.from, ui.prepHolding.uid, shape, ui.prepHoverCell.x, ui.prepHoverCell.y, ui.prepHolding.rotation);
    for (const c of E.getCells(shape, ui.prepHoverCell.x, ui.prepHoverCell.y, ui.prepHolding.rotation)) {
      const target = document.querySelector(`[data-bp-x="${c.x}"][data-bp-y="${c.y}"]`);
      if (target) target.classList.add(ok ? 'preview-ok' : 'preview-bad');
    }
  }

  function updateStashPreviewClasses() {
    document.querySelectorAll('.st-cell').forEach((el) => el.classList.remove('preview-ok', 'preview-bad'));
    const held = getHeldItem();
    if (!ui.prepHolding || !ui.stashHoverCell || !held) return;
    const shape = E.getItemShape(held);
    const chk = E.canPlaceInStash(
      state.stashItems,
      held.defId,
      shape,
      ui.stashHoverCell.x,
      ui.stashHoverCell.y,
      ui.prepHolding.rotation,
      ui.prepHolding.from === 'stash' ? ui.prepHolding.uid : null
    );
    for (const c of E.getCells(shape, ui.stashHoverCell.x, ui.stashHoverCell.y, ui.prepHolding.rotation)) {
      const target = document.querySelector(`[data-st-x="${c.x}"][data-st-y="${c.y}"]`);
      if (target) target.classList.add(chk.ok ? 'preview-ok' : 'preview-bad');
    }
  }

  function updateGriddlePreviewClasses() {
    document.querySelectorAll('.gr-cell').forEach((el) => el.classList.remove('preview-ok', 'preview-bad'));
    if (!ui.selectedCardUid || !ui.griddleHoverCell || !state.battle) return;
    const selCard = state.battle.hand.find((c) => c.cardUid === ui.selectedCardUid);
    if (!selCard) return;
    const shape = E.cardShape(selCard);
    const ok = E.canPlayAt(state, selCard.cardUid, ui.griddleHoverCell.x, ui.griddleHoverCell.y, ui.cardRot);
    for (const c of E.getCells(shape, ui.griddleHoverCell.x, ui.griddleHoverCell.y, ui.cardRot)) {
      const target = document.querySelector(`[data-gr-x="${c.x}"][data-gr-y="${c.y}"]`);
      if (target) target.classList.add(ok ? 'preview-ok' : 'preview-bad');
    }
  }

  // Debug handle for the console (same idea as HD.debug in the auto version): read / poke the
  // run state, then call render().
  window.GS_DEBUG = {
    get state() {
      return state;
    },
    render,
  };

  // ---------- Global pointer wiring for drag & drop (bound once, survives every render) ----------
  document.addEventListener('pointerdown', onDragPointerDown);

  // Right button pressed while the left one is dragging = rotate. (A second button does not
  // fire pointerdown, but it does fire mousedown.)
  document.addEventListener('mousedown', (e) => {
    if (drag && drag.active && e.button === 2) {
      e.preventDefault();
      rotateDrag();
      swallowContextMenuUntil = Date.now() + 1500;
    }
  });

  // The browser menu is suppressed only while dragging, or for the right-click that just rotated.
  document.addEventListener(
    'contextmenu',
    (e) => {
      if ((drag && drag.active) || Date.now() < swallowContextMenuUntil) {
        e.preventDefault();
        e.stopPropagation();
        swallowContextMenuUntil = 0;
      }
    },
    true
  );

  // Releasing a drag over the element it started on makes the browser fire a click: eat it.
  document.addEventListener(
    'click',
    (e) => {
      if (swallowClick || (serving && !e.target.closest?.('#btn-serve'))) {
        swallowClick = false;
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true
  );

  window.addEventListener('blur', () => {
    if (drag) finishDrag(false);
  });

  render();
})();
