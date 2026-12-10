// Crisp low-res pixelated Canvas VFX engine for the 5x5 Griddle
// Renders embers, sizzling steam, golden ready sparkles, oil bubbles, shove sparks, and oil-water explosions!

window.GS_VFX = (() => {
  const RES = 180; // Internal pixel grid resolution (scaled up crisp-edged over the 5x5 griddle)
  const CELL = RES / 5; // 36px per griddle cell in pixel-VFX space
  const PALETTE = {
    gold: ['#fff5c3', '#ffc668', '#d98049'],
    frost: ['#effbea', '#94ded1', '#518fa9'],
    red: ['#ffb190', '#ed6b5d', '#a64f68'],
    green: ['#fbfac6', '#c6db93', '#61b69b'],
    amber: ['#fff1c5', '#ffd297', '#dc8c50'],
    violet: ['#fce5ff', '#d79ce3', '#b96eca'],
  };
  const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const growthChanged = (before, after) => ['aged', 'steeped', 'smoked', 'chilled', 'fermented'].some((key) => before[key] !== after[key]);
  const element = (root, name, uid) => root.querySelector(`[data-${name}="${uid}"]`);
  const bounds = (node) => node?.getBoundingClientRect();
  const center = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });

  function flash(node, kind) {
    node?.classList.add(`fx-${kind}`);
  }

  function overlay(className) {
    const node = document.createElement('div');
    node.className = className;
    node.setAttribute('aria-hidden', 'true');
    document.body.append(node);
    node.addEventListener('animationend', () => node.remove(), { once: true });
    setTimeout(() => node.remove(), 800);
    return node;
  }

  function sparkles(rect, colors, quantity = 8) {
    if (!rect?.width || motionPreference?.matches) return;
    const { x, y } = center(rect);
    const spray = overlay('fx-spray');
    spray.style.left = `${Math.round(x)}px`;
    spray.style.top = `${Math.round(y)}px`;
    for (let i = 0; i < quantity; i++) {
      const pixel = document.createElement('i');
      const angle = 2 * Math.PI * i / quantity;
      const distance = 15 + Math.random() * 19;
      pixel.style.setProperty('--spark-x', `${Math.round(Math.cos(angle) * distance)}px`);
      pixel.style.setProperty('--spark-y', `${Math.round(Math.sin(angle) * distance - 7)}px`);
      pixel.style.setProperty('--spark-color', colors[i % colors.length]);
      spray.append(pixel);
    }
  }

  function flyCard(from, to, kind, index = 0) {
    if (!from?.width || !to?.width || motionPreference?.matches) return;
    const origin = center(from);
    const target = center(to);
    const card = overlay(`fx-travel-card fx-travel-${kind}`);
    card.style.left = `${Math.round(origin.x)}px`;
    card.style.top = `${Math.round(origin.y)}px`;
    card.style.setProperty('--travel-x', `${Math.round(target.x - origin.x)}px`);
    card.style.setProperty('--travel-y', `${Math.round(target.y - origin.y)}px`);
    card.style.setProperty('--travel-delay', `${Math.min(index, 7) * 26}ms`);
  }

  function lightTrail(from, to, kind) {
    if (!from?.width || !to?.width || motionPreference?.matches) return;
    const origin = center(from);
    const target = center(to);
    const trail = overlay(`fx-light-trail fx-light-${kind}`);
    trail.style.left = `${Math.round(origin.x)}px`;
    trail.style.top = `${Math.round(origin.y)}px`;
    trail.style.setProperty('--trail-x', `${Math.round(target.x - origin.x)}px`);
    trail.style.setProperty('--trail-y', `${Math.round(target.y - origin.y)}px`);
  }

  function captureState(state, root) {
    const battle = state.battle;
    const visibleBattle = state.screen === 'BATTLE';
    const inventory = new Map();
    const zones = [
      ['bp-item', state.backpackItems],
      ['stash-item', state.stashItems],
      ['bag', state.bags],
    ];
    for (const [zone, entries] of zones) {
      for (const it of entries || []) {
        const target = element(root, zone, it.uid);
        inventory.set(it.uid, {
          zone, pos: `${it.x},${it.y},${it.rotation || 0}`, rect: bounds(target),
          fresh: it.fresh, aged: it.aged, steeped: it.steeped,
          smoked: it.smoked, chilled: it.chilled, fermented: it.fermented,
        });
      }
    }
    const board = new Map((battle?.griddleItems || []).map((it) => [it.uid, {
      ...it,
      rect: visibleBattle ? bounds(element(root, 'gr-item', it.uid)) : null,
    }]));
    return {
      screen: state.screen,
      stage: state.stageIndex,
      hp: state.playerHp,
      tips: state.tips,
      stock: new Set(state.stockPicked),
      inventory,
      picked: new Set((state.rewardChoices || []).filter((it) => it.taken).map((it) => it.uid)),
      shop: new Map((state.shop || []).map((it) => [it.uid, { sold: Boolean(it.sold), locked: Boolean(it.locked) }])),
      rules: new Set((state.rules || []).map((it) => it.uid)),
      openCells: new Set(state.boardMask),
      board,
      hand: new Map((battle?.hand || []).map((card) => [
        card.cardUid,
        visibleBattle ? bounds(element(root, 'hand-card', card.cardUid)) : null,
      ])),
      discarded: new Set((battle?.discardPile || []).map((card) => card.cardUid)),
      discards: battle?.discards,
      serves: battle?.serves,
      appetite: battle?.enemy.hp,
      turn: battle?.turn,
      intentIndex: battle?.enemy.intentIdx,
      intentType: battle ? window.GS_ENGINE.getCurrentIntent(battle)?.type : null,
      tiles: battle?.tiles.map((row) => row.map((tile) => ({ ...tile }))),
    };
  }

  class GriddleVFX {
    constructor() {
      this.canvas = null;
      this.ctx = null;
      this.particles = [];
      this.running = false;
      this.rafId = null;
      this.stateGetter = null;
      this.frame = 0;
      this.lastFrame = null;
      this.previous = null;
      this.origin = null;
      this.pendingInventory = new Map();
      this.turnFeedbackDuration = 340;
      document.addEventListener('click', (event) => {
        if (event.detail === 0) this.origin = bounds(event.target);
      }, { capture: true });
      document.addEventListener('pointerup', (event) => {
        const target = event.target.closest?.('button, [data-gr-item], [data-gr-x], [data-st-x], [data-bp-x]') || event.target;
        const rect = bounds(target);
        // The pointer remains useful after drag teardown or full panel replacement.
        this.origin = rect && rect.width <= 320 && rect.height <= 240
          ? rect
          : { left: event.clientX - 12, top: event.clientY - 12, width: 24, height: 24 };
      }, { capture: true, passive: true });
    }

    attach(canvasEl, stateGetter) {
      this.canvas = canvasEl;
      this.stateGetter = stateGetter;
      if (!canvasEl) return;
      canvasEl.width = RES;
      canvasEl.height = RES;
      this.ctx = canvasEl.getContext('2d');
      if (!this.ctx) return;
      this.ctx.imageSmoothingEnabled = false;
      if (!this.running) {
        this.running = true;
        this.rafId = requestAnimationFrame((time) => this.loop(time));
      }
    }

    detach() {
      this.running = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = null;
      this.canvas = null;
      this.ctx = null;
      this.lastFrame = null;
      this.particles.length = 0;
    }

    reject() {
      const rect = this.origin || bounds(document.activeElement);
      if (!rect?.width) return;
      sparkles(rect, PALETTE.red, 6);
      const marker = overlay('fx-rejected');
      Object.assign(marker.style, {
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      });
    }

    scoreStep(step, source, target) {
      const scoreColors = { sat: 'amber', mult: 'violet', xmult: 'violet', rule: 'frost', seat: 'green', total: 'gold' };
      const kind = step.change < 0 ? 'red' : scoreColors[step.metric || step.kind] || 'gold';
      const from = bounds(source);
      lightTrail(from, bounds(target), kind);
      if (step.kind === 'dish') this.burstAt(step.x, step.y, PALETTE[kind], step.metric === 'xmult' ? 12 : 6);
      else sparkles(from, PALETTE[kind], step.kind === 'total' ? 14 : 8);
    }

    sync(state, root) {
      const next = captureState(state, root);
      const prev = this.previous;
      this.previous = next;
      if (next.screen === 'STOCK') this.pendingInventory.clear();
      if (prev && next.screen !== 'PREP' && next.screen !== 'STOCK') {
        for (const [uid, item] of next.inventory) {
          const before = prev.inventory.get(uid);
          if ((!before && item.fresh) || (before && growthChanged(before, item))) {
            this.pendingInventory.set(uid, item.zone === 'stash-item' ? 'cold' : 'ready');
          }
        }
      }
      if (next.screen === 'PREP' && this.pendingInventory.size) {
        let count = 0;
        for (const [uid, kind] of this.pendingInventory) {
          const item = next.inventory.get(uid);
          const target = item && element(root, item.zone, uid);
          if (!target || count >= 12) continue;
          target.style.setProperty('--fx-delay', `${count * 17}ms`);
          flash(target, kind);
          count += 1;
        }
        this.pendingInventory.clear();
        if (count) window.GS_DATA.sfx.playStock();
      }
      if (!prev || prev.screen !== next.screen) flash(root.querySelector('.app-shell'), 'enter');
      if (prev && next.tips !== prev.tips) flash(root.querySelector('.tips-pill'), next.tips > prev.tips ? 'credit' : 'spent');
      if (prev && next.hp !== prev.hp) flash(root.querySelector('.hud-pill[title="你的生命"]'), next.hp > prev.hp ? 'heal' : 'hurt');
      if (next.screen === 'BATTLE') this.battleFeedback(root, prev, next);
      if (prev?.screen === 'BATTLE' && next.screen === 'DEFEAT' && next.hp < prev.hp) {
        window.GS_DATA.sfx.playGuest(prev.intentType, true);
      }
      if (prev?.screen === 'REWARD' && next.stage > prev.stage) sparkles(this.origin, PALETTE.gold, 14);
      if (prev && prev.screen !== next.screen) {
        if (prev.screen === 'STOCK' || prev.screen === 'TABLE' || prev.screen === 'ROUTE' || prev.screen === 'EVENT') {
          sparkles(this.origin, PALETTE.gold, 10);
        }
        if (!['BATTLE', 'STOCK'].includes(next.screen)) flash(root.querySelector('.overlay-box'), 'ready');
      }
      if (prev?.screen !== next.screen) return;

      if (next.screen === 'PREP') {
        for (const [uid, item] of next.inventory) {
          const previous = prev.inventory.get(uid);
          if (item.zone === previous?.zone && item.pos === previous?.pos) continue;
          const target = element(root, item.zone, uid);
          flash(target, 'land');
          const color = item.zone === 'stash-item' ? 'frost' : 'gold';
          sparkles(item.rect, PALETTE[color]);
          if (previous?.zone && previous.zone !== item.zone) lightTrail(previous.rect, item.rect, color);
        }
      }
      if (next.screen === 'STOCK') {
        for (const uid of next.stock) {
          if (prev.stock.has(uid)) continue;
          const target = element(root, 'stock-pick', uid);
          flash(target, 'land');
          sparkles(bounds(target), PALETTE.gold, 7);
        }
        for (const uid of prev.stock) {
          if (!next.stock.has(uid)) flash(element(root, 'stock-pick', uid), 'cold');
        }
      }
      if (next.screen === 'REWARD') {
        for (const uid of next.picked) {
          if (prev.picked.has(uid)) continue;
          const target = element(root, 'pick-reward', uid);
          flash(target, 'land');
          sparkles(bounds(target), PALETTE.gold, 12);
        }
      }
      if (next.screen === 'SHOP') this.shopFeedback(root, prev, next);
    }

    shopFeedback(root, prev, next) {
      const sfx = window.GS_DATA.sfx;
      const refreshed = [];
      for (const [uid, good] of next.shop) {
        const previous = prev.shop.get(uid);
        const target = element(root, 'buy', uid);
        if (!previous) refreshed.push(target);
        if (good.sold && !previous?.sold) {
          flash(target, 'bought');
          sparkles(bounds(target), PALETTE.gold, 10);
        }
        if (previous && good.locked !== previous.locked) {
          flash(element(root, 'lock', uid), 'land');
          sfx.playLedger('lock');
        }
      }
      for (const [index, card] of refreshed.entries()) {
        card?.style.setProperty('--fx-delay', `${index * 20}ms`);
        flash(card, 'refresh');
      }
      if (refreshed.length) sfx.playLedger('reroll');
      for (const [uid, item] of next.inventory) {
        if (prev.inventory.has(uid)) continue;
        const target = element(root, 'sell', uid);
        flash(target, 'credit');
        lightTrail(this.origin, bounds(target), item.zone === 'stash-item' ? 'frost' : 'gold');
      }
      if (next.tips > prev.tips) {
        const cash = bounds(root.querySelector('.tips-pill'));
        lightTrail(this.origin, cash, 'gold');
        sparkles(cash, PALETTE.gold);
        sfx.playLedger('sell');
      }
      for (const uid of next.rules) {
        if (prev.rules.has(uid)) continue;
        const plaque = element(root, 'tip-uid', uid);
        flash(plaque, 'land');
        sparkles(bounds(plaque), PALETTE.gold);
      }
    }

    battleFeedback(root, prev, next) {
      const sfx = window.GS_DATA.sfx;
      const continuing = prev?.screen === 'BATTLE' && prev.stage === next.stage;
      const advanced = continuing && next.turn > prev.turn;
      const drawPile = root.querySelector('.pile-slot[title="抽牌堆"]');
      const discardPile = root.querySelector('.pile-slot[title^="弃牌堆"]');
      const returned = new Map();
      const fromDraw = [];
      const cooked = new Map();
      const newOil = new Set();

      if (continuing) {
        if (next.appetite < prev.appetite) {
          const meter = root.querySelector('.hp-bar-wrap');
          flash(meter, 'serve-hit');
          sparkles(bounds(meter), PALETTE.amber, 14);
        }
        if (next.serves < prev.serves) {
          flash(root.querySelectorAll('.serve-pip')[next.serves], 'spent');
        }
        for (const [uid, old] of prev.board) {
          if (next.board.has(uid)) continue;
          if (old.card && next.hand.has(old.card.cardUid)) returned.set(old.card.cardUid, old.rect);
          if (advanced && prev.intentType === 'steal_top' && old.card && next.discarded.has(old.card.cardUid)) {
            sparkles(old.rect, PALETTE.red);
            flyCard(old.rect, bounds(root.querySelector('.enemy-avatar-frame')), 'stolen');
          }
        }
        if (next.discards < prev.discards) {
          for (const [uid, rect] of prev.hand) {
            if (!next.discarded.has(uid)) continue;
            flyCard(rect, bounds(discardPile), 'discard');
          }
          flash(discardPile, 'spent');
        }
        for (const key of next.openCells) {
          if (prev.openCells.has(key)) continue;
          const [x, y] = key.split(',').map(Number);
          this.burstAt(x, y, PALETTE.gold, 8);
          flash(root.querySelector(`[data-gr-x="${x}"][data-gr-y="${y}"]`), 'tile');
        }
        for (const [uid, item] of next.board) {
          const old = prev.board.get(uid);
          const target = element(root, 'gr-item', uid);
          if (!old || item.x !== old.x || item.y !== old.y || item.rotation !== old.rotation) {
            flash(target, 'land');
            if (!item.card) this.burstAt(item.x, item.y, PALETTE.red, 12);
          } else if (item.cook < old.cook) {
            flash(target, 'cold');
            this.burstAt(item.x, item.y, PALETTE.frost, 12);
          } else if (item.bonus > old.bonus || item.marinated > (old.marinated || 0) ||
              (window.GS_DATA.ITEM_DEFS[item.defId]?.cook === item.cook && item.cook > old.cook)) {
            flash(target, 'ready');
            this.burstAt(item.x, item.y, PALETTE.gold, 7);
            cooked.set(uid, item.defId);
          }
        }
        for (let y = 0; y < next.tiles.length; y++) {
          for (let x = 0; x < next.tiles[y].length; x++) {
            const tile = next.tiles[y][x];
            const old = prev.tiles[y][x];
            if (tile.soup > old.soup || tile.water > old.water) this.burstAt(x, y, PALETTE.frost, 5);
            else if (tile.oil > old.oil) {
              this.burstAt(x, y, PALETTE.gold, 5);
              newOil.add(`${x},${y}`);
            }
          }
        }
      }
      for (const [uid, rect] of next.hand) {
        if (continuing && prev.hand.has(uid)) continue;
        const node = element(root, 'hand-card', uid);
        const index = fromDraw.length;
        const from = returned.get(uid);
        if (!from) fromDraw.push(uid);
        node?.style.setProperty('--fx-delay', `${Math.min(index, 7) * 26}ms`);
        flash(node, 'card-in');
        flyCard(from || bounds(drawPile), rect, from ? 'return' : 'draw', index);
      }
      if (fromDraw.length) {
        flash(drawPile, 'tile');
        sfx.playDraw(fromDraw.length);
      }
      if (advanced) {
        const drawDuration = fromDraw.length ? 280 + Math.min(fromDraw.length - 1, 7) * 26 : 0;
        this.turnFeedbackDuration = Math.max(340, drawDuration);
        if (newOil.size) {
          const { getCells, getItemShape } = window.GS_ENGINE;
          for (const [uid, item] of next.board) {
            if (!window.GS_DATA.ITEM_DEFS[item.defId]?.oil) continue;
            const footprint = getCells(getItemShape(item), item.x, item.y, item.rotation);
            if (footprint.some(({ x, y }) => newOil.has(`${x},${y}`))) cooked.set(uid, item.defId);
          }
        }
        if (cooked.size || newOil.size) sfx.playCook(newOil.size > 0, [...cooked.values()]);
        else sfx.playTurn();
        if (next.intentIndex !== prev.intentIndex) {
          flash(root.querySelector('.enemy-avatar-frame'), 'guest-move');
          const hit = next.hp < prev.hp;
          const impact = root.querySelector(hit ? '.hud-pill[title="你的生命"]' : '.turn-box');
          sparkles(bounds(impact), hit ? PALETTE.red : PALETTE.green);
          if (!hit) flash(impact, 'defend');
          sfx.playGuest(prev.intentType, hit);
        }
      }
    }

    spawn(p) {
      if (motionPreference?.matches) return;
      if (this.particles.length > 220) this.particles.shift();
      this.particles.push(p);
    }

    burstPlace(gx, gy) {
      this.burstAt(gx, gy, PALETTE.gold, 14);
    }

    burstAt(gx, gy, colors, count) {
      const cx = (gx + 0.5) * CELL;
      const cy = (gy + 0.5) * CELL;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 0.7 + Math.random() * 1.4;
        this.spawn({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.5,
          life: 16 + Math.floor(Math.random() * 12),
          maxLife: 28,
          size: Math.random() > 0.5 ? 2 : 3,
          color: colors[i % colors.length],
          gravity: 0.05,
        });
      }
    }

    burstShove(gx, gy, dx, dy) {
      const cx = (gx + 0.5) * CELL;
      const cy = (gy + 0.5) * CELL;
      for (let i = 0; i < 12; i++) {
        this.spawn({
          x: cx + (Math.random() - 0.5) * 14,
          y: cy + (Math.random() - 0.5) * 14,
          vx: dx * (1.2 + Math.random() * 1.5) + (Math.random() - 0.5) * 0.7,
          vy: dy * (1.2 + Math.random() * 1.5) + (Math.random() - 0.5) * 0.7,
          life: 14 + Math.floor(Math.random() * 10),
          maxLife: 24,
          size: 2,
          color: i % 2 === 0 ? '#ffffff' : '#ffcf59',
          gravity: 0.02,
        });
      }
    }

    burstDish(gx, gy) {
      const cx = (gx + 0.5) * CELL;
      const cy = (gy + 0.5) * CELL;
      for (let i = 0; i < 20; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.8 + Math.random() * 2.0;
        this.spawn({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.2,
          life: 20 + Math.floor(Math.random() * 16),
          maxLife: 36,
          size: Math.random() > 0.4 ? 3 : 2,
          color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffe45e' : '#ff9c42',
          gravity: 0.04,
        });
      }
    }

    burstExplosion() {
      const cx = RES / 2;
      const cy = RES / 2;
      const palette = ['#ffffff', '#fff082', '#ff9c42', '#ef4444', '#38bdf8'];
      for (let i = 0; i < 65; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.1 + Math.random() * 3.4;
        this.spawn({
          x: cx + (Math.random() - 0.5) * 28,
          y: cy + (Math.random() - 0.5) * 28,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.4,
          life: 24 + Math.floor(Math.random() * 22),
          maxLife: 46,
          size: Math.random() > 0.35 ? 4 : 3,
          color: palette[i % palette.length],
          gravity: 0.03,
        });
      }
    }

    emitAmbient() {
      if (!this.stateGetter || motionPreference?.matches) return;
      const b = this.stateGetter();
      if (!b) return;

      // Center 3x3 rising coal embers
      if (this.frame % 4 === 0) {
        const gx = 1 + Math.floor(Math.random() * 3);
        const gy = 1 + Math.floor(Math.random() * 3);
        if (b.tiles[gy]?.[gx]?.water <= 0) {
          this.spawn({
            x: (gx + Math.random()) * CELL,
            y: (gy + 0.9) * CELL,
            vx: (Math.random() - 0.5) * 0.2,
            vy: -(0.35 + Math.random() * 0.45),
            life: 22 + Math.floor(Math.random() * 16),
            maxLife: 38,
            size: Math.random() > 0.65 ? 2 : 1,
            color: Math.random() > 0.4 ? '#ff8a24' : '#ffe45e',
            gravity: -0.005,
          });
        }
      }

      // Oil bubbles & water frost sparkles
      if (this.frame % 6 === 0) {
        for (let y = 0; y < 5; y++) {
          for (let x = 0; x < 5; x++) {
            const t = b.tiles[y][x];
            if (t.oil > 0 && Math.random() < 0.35) {
              this.spawn({
                x: (x + 0.2 + Math.random() * 0.6) * CELL,
                y: (y + 0.2 + Math.random() * 0.6) * CELL,
                vx: 0,
                vy: -0.25,
                life: 14,
                maxLife: 14,
                size: 2,
                color: '#fff6b0',
                gravity: 0,
              });
            }
            if ((t.water > 0 || t.soup > 0) && Math.random() < 0.22) {
              this.spawn({
                x: (x + 0.2 + Math.random() * 0.6) * CELL,
                y: (y + 0.2 + Math.random() * 0.6) * CELL,
                vx: 0,
                vy: -0.15,
                life: 16,
                maxLife: 16,
                size: 2,
              color: t.soup > 0 ? '#86c8d6' : '#d9f8ff',
                gravity: 0,
              });
            }
          }
        }
      }

      // Sizzling steam & golden ready sparkles from griddle ingredients
      if (this.frame % 5 === 0 && b.griddleItems) {
        for (const it of b.griddleItems) {
          const def = window.GS_DATA.ITEM_DEFS[it.defId];
          if (!def || def.kind !== 'ingredient') continue;
          if (!def.cook && !def.grow && !def.oil) continue;
          const isReady = def.cook > 0 && it.cook >= def.cook;
          if (Math.random() < (isReady ? 0.2 : 0.36)) {
            this.spawn({
              x: (it.x + 0.15 + Math.random() * 0.7) * CELL,
              y: (it.y + 0.25) * CELL,
              vx: (Math.random() - 0.5) * 0.18,
              vy: -(0.3 + Math.random() * 0.35),
              life: 18 + Math.floor(Math.random() * 12),
              maxLife: 30,
              size: isReady ? 2 : 3,
              color: isReady ? (Math.random() > 0.4 ? '#ffe45e' : '#ffffff') : 'rgba(235,230,245,0.45)',
              gravity: 0,
            });
          }
        }
      }
    }

    loop(time) {
      if (!this.running) return;
      const delta = this.lastFrame === null ? 1 : Math.min(2, (time - this.lastFrame) / (1000 / 60));
      this.lastFrame = time;
      if (this.ctx && this.canvas) {
        this.ctx.clearRect(0, 0, RES, RES);
        const oldFrame = Math.floor(this.frame);
        this.frame += delta;
        if (Math.floor(this.frame) !== oldFrame) {
          const frame = this.frame;
          this.frame = Math.floor(frame);
          this.emitAmbient();
          this.frame = frame;
        }
        const alive = [];
        for (const p of this.particles) {
          p.x += p.vx * delta;
          p.y += p.vy * delta;
          p.vy += (p.gravity || 0) * delta;
          p.life -= delta;
          if (p.life > 0) {
            this.ctx.globalAlpha = Math.max(0.15, p.life / p.maxLife);
            this.ctx.fillStyle = p.color;
            // Snap to integer pixel coordinates for razor-sharp pixel look
            this.ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
            alive.push(p);
          }
        }
        this.ctx.globalAlpha = 1;
        this.particles = alive;
      }
      this.rafId = requestAnimationFrame((nextTime) => this.loop(nextTime));
    }
  }

  return { vfx: new GriddleVFX() };
})();
