"use strict";

let guidePages = [];
let guidePage = 0;
let practice;
let stopGuideDemo;

const summonGuideKey = "summon";
const cardGuideKey = card => {
  if (isWave(card.value)) return "wave";
  if (card.kind !== "effect") return card.value;
  if (card.icon === "block") return card.charges ? "shield-summon" : "shield-0";
  return card.icon === "damage" ? "burst" : card.icon;
};
const guideChip = (label, tone = "shared") => '<span class="guide-chip tone-' + tone + '">' + inkValue(label) + '</span>';

function cardGuidePages(card, seen) {
  const pages = [];
  if (card.charges && !seen.includes(summonGuideKey)) pages.push({
    key: summonGuideKey, title: "召唤",
    play: playSummonGuide
  });
  const key = cardGuideKey(card);
  const legacy = key === "shield-summon" ? ["shield-1", "shield-2"] : key === "wave" ? ["sin", "cos"] : [];
  if (!seen.includes(key) && !legacy.some(value => seen.includes(value))) {
    pages.push(...makeCardGuide(card).map(page => ({ ...page, key })));
  }
  return pages;
}

function playGuideGesture(host, source, target, kind, done) {
  const cursor = document.createElement("div");
  cursor.className = "guide-cursor";
  cursor.inert = true;
  cursor.setAttribute("aria-hidden", "true");
  cursor.innerHTML = '<span class="guide-cursor-ring"></span>' + icon("pointer") + '<span class="guide-cursor-label"></span>';
  host.append(cursor);
  drawUiSketches(cursor);

  const moving = kind === "drag";
  const ghost = moving ? document.createElement("div") : null;
  if (ghost) {
    ghost.innerHTML = source.innerHTML;
    ghost.querySelectorAll("canvas[data-drawn]").forEach(canvas => delete canvas.dataset.drawn);
    ghost.className = "guide-ghost";
    ghost.hidden = true;
    ghost.setAttribute("aria-hidden", "true");
    cursor.prepend(ghost);
    drawUiSketches(ghost);
  }
  const label = cursor.querySelector(".guide-cursor-label");
  let frame;
  const started = performance.now();
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reducedMotion ? 520 : moving ? 1030 : 700;
  const center = element => {
    const rect = element.getBoundingClientRect();
    return [rect.left + rect.width / 2, rect.top + rect.height / 2];
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    cursor.remove();
  };
  const tick = time => {
    const elapsed = time - started;
    if (!source.isConnected || !target.isConnected || !source.getClientRects().length || !target.getClientRects().length) {
      stop();
      done();
      return;
    }
    const [fromX, fromY] = center(source);
    const [toX, toY] = center(target);
    const progress = Math.max(0, Math.min(1, (elapsed - 240) / 480));
    const travel = reducedMotion ? 1 : progress * progress * (3 - 2 * progress);
    cursor.style.left = fromX + (toX - fromX) * travel + "px";
    cursor.style.top = fromY + (toY - fromY) * travel + "px";
    const pressing = reducedMotion || (elapsed > 150 && elapsed < (moving ? 750 : 440));
    cursor.dataset.press = pressing ? kind : elapsed > 750 ? "release" : "";
    label.textContent = moving ? (elapsed > 750 ? "松开" : "按住") : kind === "right" ? "右键" : "点击";
    if (ghost) ghost.hidden = (!reducedMotion && elapsed < 190) || elapsed > 750;
    if (elapsed >= duration) {
      stop();
      done();
    } else frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return stop;
}

function makeCardGuide(card) {
  const key = cardGuideKey(card);
  const toEffect = id => ({ id, slot: { zone: "effect" } });
  const toCoordinate = (id, zone) => ({ id, slot: { zone, index: 0 } });
  const left = { ...blankPoint(), x: [0] };
  const formula = (initial, operator, operand) => ({ effect: [0], cards: [initial, operator, operand], steps: [toEffect(1), toEffect(2)] });
  if (key === "-") {
    const cards = [operatorCard("-"), numberCard(3)];
    return [
      { title: "减号 · 取负", text: "把减号拖到数字上。负数接在另一个数字后面时，会被加进算式。",
        exercise: { cards, steps: [{ id: 0, slot: { zone: "sign", numberId: 1 } }] } },
      { title: "减号 · 拆开", text: "右键点负数牌即可拆开。触屏或键盘也可以点牌。",
        exercise: { cards, signs: { 1: 0 }, steps: [{ id: 1, slot: { zone: "split" } }] } }
    ];
  }
  if (key === ";") return [
    { title: "—— · 分批攻击", text: "把「——」接在伤害后面，再填攻击次数。5 分 2 次打，每次向上取整为 3。",
      exercise: formula(numberCard(5), card, numberCard(2)),
      result: guideChip("3 × 2", "effect") + icon("damage") }
  ];
  if (key === "*") return [
    { title: "乘号 · 连接坐标", text: "把乘号和 3 依次接在 2 后面，横坐标就变成 6。",
      exercise: { range: [left], cards: [numberCard(2), card, numberCard(3)], steps: [toCoordinate(1, "x"), toCoordinate(2, "x")] } },
    { title: "乘号 · 连接效果", text: "数字可以乘伤害或护盾量。回能和摸牌用加号连接。",
      exercise: formula(shieldCard(), card, numberCard(2)), result: icon("block") + guideChip(6, "effect") }
  ];
  if (key === "wave") return [
    { title: "曲线攻击", text: "频率 f 和振幅 A 各填一个数字。sin 从原点起笔，cos 在纵轴上的高度等于振幅。",
      exercise: { cards: [card, numberCard(2), numberCard(1)], steps: [{ id: 0, slot: { zone: "new" } }, toCoordinate(1, "x"), toCoordinate(2, "y")] },
      wave: card.value }
  ];
  if (isResource(key)) return [
    { title: card.label, text: "施法和触发召唤时，都会" + resourceEffect(key, card.amount) + "。",
      art: icon(key) + guideChip(card.amount, "effect") }
  ];
  if (key === "burst") return [
    { title: "爆裂点",
      text: "爆裂点被击中时，会对半径 " + card.radius + " 格内的敌人各造成 " + card.amount + " 点伤害。",
      play: (container, done) => playBlastGuide(container, card, done) }
  ];
  if (key === "shield-summon") return [{
    title: "护盾点", text: "离原点至少 " + shieldRadius + " 格的护盾点提供 4 点护盾，更近的提供 2 点。",
    art: icon("block") + guideChip(2, "effect") + '<span class="guide-arrow">→</span>' + guideChip(4, "effect")
  }];
  return [{ title: "护盾", text: "护盾先抵挡伤害，超过护盾的部分才会扣生命。咒言留空时给自己，指定范围也可能给敌人加盾。",
    play: (container, done) => playShieldGuide(container, card.amount, done) }];
}

function maybeShowCardGuide() {
  const dialog = ui["card-guide"];
  if (!run || run.index === 0 || run.phase !== "battle" || ui["combat-view"].hidden || ui.opening.open || ui.dialog.open || dialog.open || currentInstruction()) return;
  const cards = run.hand.filter(card => card.kind !== "number" && card.value !== "+");
  const pages = cards.map(card => cardGuidePages(card, run.seenCardGuides)).find(entries => entries.length);
  if (!pages) return;
  guidePages = pages;
  guidePage = 0;
  dialog.showModal();
  renderCardGuide();
}

function playOutcomeGuide(container, startLabel, resultLabel, draw, done) {
  const canvas = document.createElement("canvas");
  canvas.className = "guide-outcome";
  canvas.width = 880;
  canvas.height = 340;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", startLabel);
  container.append(canvas);
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  const started = performance.now();
  const duration = 1450;
  let frame;
  const finish = () => {
    canvas.setAttribute("aria-label", resultLabel);
    done();
  };
  const paint = time => {
    ctx.clearRect(0, 0, 440, 170);
    draw(ctx, time);
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    paint(duration);
    finish();
    return () => {};
  }
  const tick = now => {
    const elapsed = now - started;
    paint(elapsed);
    if (elapsed < duration) frame = requestAnimationFrame(tick);
    else finish();
  };
  paint(0);
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

function drawGuideShot(ctx, from, to, time, color) {
  const progress = Math.max(0, Math.min(1, (time - 150) / 410));
  if (!progress || progress === 1) return;
  const tip = [from[0] + (to[0] - from[0]) * progress, from[1] + (to[1] - from[1]) * progress];
  sketchStroke(ctx, [from, tip], color + "9e", 2);
  paintSketchIcon(ctx, "damage", ...tip, 22, color);
}

function drawGuideStat(ctx, symbol, value, x, y, color) {
  paintSketchIcon(ctx, symbol, x, y, 23, color);
  paintSketchText(ctx, String(value), x + 16, y, 22, color);
}

function playShieldGuide(container, shield, done) {
  const attack = 2;
  const health = 10;
  const absorbed = Math.min(shield, attack);
  const remaining = shield - absorbed;
  const hp = health - (attack - absorbed);
  return playOutcomeGuide(container, "敌人准备造成 " + attack + " 点伤害，玩家有 " + shield + " 点护盾和 " + health + " 点生命",
    "护盾抵挡 " + absorbed + " 点伤害，护盾剩余 " + remaining + " 点，生命 " + health + " → " + hp, (ctx, time) => {
      const hit = time >= 560;
      const foe = [92, 80];
      const player = [313, 80];
      paintSketchIcon(ctx, "foe", ...foe, 40, ink.enemy);
      paintSketchIcon(ctx, "spell", ...player, 36, ink.target);
      drawGuideStat(ctx, "damage", attack, 70, 122, ink.enemy);
      drawGuideStat(ctx, "block", hit ? remaining : shield, 269, 124, ink.block);
      drawGuideStat(ctx, "heart", hit ? hp : health, 337, 124, ink.enemy);
      drawGuideShot(ctx, foe, player, time, ink.enemy);
      if (hit) {
        paintSketchIcon(ctx, "block", 280, 63, 38, ink.block);
        paintSketchText(ctx, "−" + absorbed, 258, 32, 21, ink.block);
      }
    }, done);
}

function playSummonGuide(container, done) {
  return playOutcomeGuide(container, "自己的攻击飞向回能召唤物，剩余 1 次触发",
    "攻击命中召唤物，触发回能效果，法力从 1 点变成 2 点", (ctx, time) => {
      const hit = time >= 560;
      const player = [85, 85];
      const summon = [294, 85];
      paintSketchIcon(ctx, "spell", ...player, 35, ink.target);
      drawGuideStat(ctx, "mana", hit ? 2 : 1, 68, 125, ink.mana);
      drawGuideShot(ctx, player, summon, time, ink.target);
      if (hit) {
        const flare = 9 * Math.max(0, 1 - (time - 560) / 340);
        if (flare > 0) {
          sketchStroke(ctx, [[294 - flare, 85], [294 + flare, 85]], ink.mana, 2);
          sketchStroke(ctx, [[294, 85 - flare], [294, 85 + flare]], ink.mana, 2);
        }
        drawGuideStat(ctx, "mana", "+1", 270, 53, ink.mana);
        sketchStroke(ctx, [[269, 92], [228, 112], [132, 123], [118, 123], [126, 117]], ink.mana + "a0", 1.8);
        sketchStroke(ctx, [[118, 123], [126, 128]], ink.mana + "a0", 1.8);
      } else {
        paintSketchIcon(ctx, "foe", ...summon, 44, ink.mana);
        paintSketchIcon(ctx, "mana", summon[0], summon[1] + 1, 18, ink.mana);
        paintSketchText(ctx, "1", summon[0] - 6, 53, 17, ink.mana);
      }
    }, done);
}

function playBlastGuide(container, { radius, amount }, done) {
  const charge = { at: [0, 0], radius };
  const unit = 58 / radius;
  const position = ([x, y]) => [218 + x * unit, 85 - y * unit];
  const source = [67, 85];
  const center = position(charge.at);
  const foes = [[.54 * radius, .51 * radius], [.45 * radius, -.64 * radius], [1.55 * radius, .32 * radius]];
  const result = "爆裂点被击中后爆炸，半径 " + radius + " 格内的敌人各受到 " + amount + " 点伤害，圆外的敌人留在原处";
  return playOutcomeGuide(container, "攻击飞向爆裂点", result, (ctx, time) => {
    sketchStroke(ctx, [[20, 85], [420, 85]], "#ac947447", 1.3);
    sketchStroke(ctx, [[218, 9], [218, 161]], "#ac947447", 1.3);
    paintSketchIcon(ctx, "spell", ...source, 29, "#846345");
    if (time < 560) {
      paintSketchIcon(ctx, "damage", ...center, 28, ink.target);
      const tip = Math.max(0, Math.min(1, (time - 150) / 410));
      if (tip) sketchStroke(ctx, [source, [source[0] + (center[0] - source[0]) * tip, source[1]]], ink.target, 3);
    } else {
      const progress = Math.min(1, (time - 560) / 340);
      paintBlastCircle(ctx, position, charge, .9, Math.max(.12, progress));
      if (progress === 1) {
        const [x, y] = position([0, -radius]);
        paintSketchText(ctx, String(radius), x + 5, y + 10, 13, ink.enemy);
      }
    }
    for (const at of foes) {
      const [x, y] = position(at);
      const hit = time >= 900 && blastHits(charge, at);
      paintSketchIcon(ctx, "foe", x, y, 24, hit ? ink.enemy : "#806858");
      if (hit) paintSketchText(ctx, "−" + amount, x + 12, y - 7, 18, ink.enemy);
    }
  }, done);
}

function drawGuideWave(form, container) {
  const canvas = document.createElement("canvas");
  canvas.className = "guide-wave";
  canvas.width = 640;
  canvas.height = 110;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  const geometry = makeWave(form, 2, 1);
  sketchStroke(ctx, [[12,55],[628,55]], "#9e8e76", 2);
  sketchStroke(ctx, [[320,12],[320,98]], "#9e8e76", 2);
  sketchStroke(ctx, geometry.path.filter(([x]) => Math.abs(x) <= 8).map(([x, y]) => [320 + 36 * x, 55 - 30 * y]), ink.target, 3);
  container.append(canvas);
}

function resetGuidePractice(page) {
  const { cards, steps, range = [], effect = [], signs = {} } = page.exercise;
  practice = { hand: cards.map((card, id) => ({ ...card, id })), steps, step: 0, playing: true,
    builder: structuredClone({ range, effect, signs }) };
}

function drawGuidePractice() {
  const stage = ui["card-guide-stage"];
  const page = guidePages[guidePage];
  const { builder, hand, steps, step, playing } = practice;
  const current = steps[step];
  const available = hand.filter(card => !cardSlot(builder, card.id) && !Object.values(builder.signs).includes(card.id));
  const read = id => cardWithSign(hand[id], hand[builder.signs[id]]);
  const chip = (id, interactive = false) => {
    const card = read(id);
    const content = cardFace(card);
    const classes = "guide-chip tone-" + cardColor(card);
    if (!interactive) return '<span class="' + classes + '">' + content + '</span>';
    const enabled = !playing && current?.id === id;
    const target = current?.slot?.zone === "sign" && current.slot.numberId === id;
    return '<button type="button" class="' + classes + '" data-practice-card="' + id + '" aria-label="' +
      card.label + '"' + (target ? ' data-practice-sign-target' : "") + (enabled ? "" : " disabled") + '>' + content + '</button>';
  };
  const drop = (zone, label) => '<span class="guide-practice-drop" data-practice-drop="' + zone + '">' + label + '</span>';
  let exercise = "";
  if (steps[0].slot.zone === "effect") {
    exercise = '<div class="guide-practice-formula guide-effect-line">' + icon("spell") + builder.effect.map(id => chip(id)).join("") +
      (current ? drop("effect", icon("slot")) : "") + "</div>";
  } else if (steps[0].slot.zone === "x" || steps[0].slot.zone === "new") {
    const point = builder.range[0];
    if (!point) exercise = '<div class="guide-practice-formula guide-range-line">' + icon("range") + drop("new", icon("add")) + "</div>";
    else {
      const wave = point.functionId !== null;
      const term = (zone, hint) => point[zone].map(id => chip(id)).join("") +
        (current?.slot.zone === zone ? drop(zone, hint ? inkValue(hint) : icon("slot")) : point[zone].length ? "" : inkValue(hint));
      const result = !current && !wave ? '<small class="guide-coordinate-result">= ' + inkValue(evaluate(point.x.map(read))) + '</small>' : "";
      exercise = '<div class="guide-practice-formula guide-range-line">' + icon("range") +
        (wave ? chip(point.functionId) : "") + inkValue("(") + term("x", wave ? "f" : "") + inkValue(",") +
        term("y", wave ? "A" : "0") + inkValue(")") + result + "</div>";
    }
  }
  stage.innerHTML = exercise +
    (available.length ? '<div class="guide-practice">' + available.map(card => chip(card.id, true)).join("") + '</div>' : "");
  if (!current && page.result) {
    const result = document.createElement("div");
    result.className = "guide-art";
    result.innerHTML = page.result;
    stage.append(result);
  }
  if (!current && page.wave) drawGuideWave(page.wave, stage);
  drawUiSketches(stage);
}

function advanceGuidePractice() {
  const step = practice.steps[practice.step];
  if (!step) return false;
  const result = moveCard(practice.builder, practice.hand[step.id], step.slot, practice.hand);
  if (!result.builder) return false;
  practice.builder = result.builder;
  practice.step += 1;
  drawGuidePractice();
  return true;
}

function demoGuideStep() {
  const stage = ui["card-guide-stage"];
  const step = practice.steps[practice.step];
  if (!step) {
    const finished = setTimeout(() => {
      resetGuidePractice(guidePages[guidePage]);
      practice.playing = false;
      stopGuideDemo = null;
      drawGuidePractice();
      ui["card-guide-status"].textContent = "现在试试";
      ui["card-guide-next"].disabled = false;
      ui["card-guide-replay"].disabled = false;
      stage.querySelector("button:not(:disabled)")?.focus();
    }, 620);
    stopGuideDemo = () => clearTimeout(finished);
    return;
  }
  const queryCard = id => stage.querySelector('[data-practice-card="' + id + '"]');
  const source = queryCard(step.id);
  const kind = step.slot.zone === "split" ? "right" : "drag";
  const target = kind !== "drag" ? source : step.slot.zone === "sign" ? queryCard(step.slot.numberId) :
    stage.querySelector('[data-practice-drop="' + step.slot.zone + '"]');
  const advance = () => {
    if (!advanceGuidePractice()) practice.step = practice.steps.length;
    demoGuideStep();
  };
  if (source && target) stopGuideDemo = playGuideGesture(ui["card-guide"], source, target, kind, advance);
  else advance();
}

function renderCardGuide() {
  stopGuideDemo?.();
  stopGuideDemo = null;
  practice = null;
  const page = guidePages[guidePage];
  const stage = ui["card-guide-stage"];
  const text = ui["card-guide-text"];
  const next = ui["card-guide-next"];
  const replay = ui["card-guide-replay"];
  const status = ui["card-guide-status"];
  ui["card-guide-title"].textContent = page.title;
  text.textContent = page.text ?? "";
  text.hidden = !page.text;
  ui["card-guide-back"].hidden = guidePage === 0;
  next.textContent = guidePage + 1 === guidePages.length ? "知道了" : "下一页";
  next.disabled = Boolean(page.exercise || page.play);
  replay.hidden = !next.disabled;
  replay.disabled = next.disabled;
  status.textContent = next.disabled ? "演示中" : "";
  if (page.exercise) {
    resetGuidePractice(page);
    drawGuidePractice();
    demoGuideStep();
    return;
  }
  stage.replaceChildren();
  if (page.play) {
    stopGuideDemo = page.play(stage, () => {
      next.disabled = false;
      replay.disabled = false;
      status.textContent = "";
      next.focus();
    });
  } else {
    const art = document.createElement("div");
    art.className = "guide-art";
    art.setAttribute("aria-hidden", "true");
    art.innerHTML = page.art;
    stage.append(art);
    drawUiSketches(stage);
    next.focus();
  }
}

function bindCardGuide() {
  const stage = ui["card-guide-stage"];
  const dialog = ui["card-guide"];
  stage.addEventListener("click", event => {
    if (!practice || practice.playing || event.target.closest("button")?.disabled !== false) return;
    if (advanceGuidePractice()) {
      const next = stage.querySelector("button:not(:disabled)");
      (next ?? ui["card-guide-next"]).focus();
      if (!next) ui["card-guide-status"].textContent = "练习完成";
    }
  });
  stage.addEventListener("contextmenu", event => {
    if (!practice) return;
    const step = practice.steps[practice.step];
    if (practice.playing || step?.slot?.zone !== "split" || !event.target.closest("[data-practice-card]")) return;
    event.preventDefault();
    advanceGuidePractice();
    ui["card-guide-status"].textContent = "练习完成";
    ui["card-guide-next"].focus();
  });
  stage.addEventListener("pointerdown", event => {
    if (!practice) return;
    const button = event.target.closest("[data-practice-card]");
    const step = practice.steps[practice.step];
    if (!button || button.disabled || !step?.slot || step.slot.zone === "split" || event.button !== 0) return;
    const { pointerId, clientX: left, clientY: top } = event;
    button.setPointerCapture(pointerId);
    const move = next => {
      button.style.translate = (next.clientX - left) + "px " + (next.clientY - top) + "px";
    };
    const cleanup = () => {
      button.removeEventListener("pointermove", move);
      button.removeEventListener("pointerup", drop);
      button.removeEventListener("pointercancel", cleanup);
      button.style.translate = "";
    };
    const drop = next => {
      cleanup();
      if (Math.hypot(next.clientX - left, next.clientY - top) < 5) return;
      const target = step.slot.zone === "sign" ? stage.querySelector('[data-practice-card="' + step.slot.numberId + '"]') :
        stage.querySelector('[data-practice-drop="' + step.slot.zone + '"]');
      const hit = target?.getBoundingClientRect();
      if (hit && next.clientX >= hit.left && next.clientX <= hit.right && next.clientY >= hit.top && next.clientY <= hit.bottom) {
        advanceGuidePractice();
        if (!practice.steps[practice.step]) ui["card-guide-status"].textContent = "练习完成";
      }
    };
    button.addEventListener("pointermove", move);
    button.addEventListener("pointerup", drop);
    button.addEventListener("pointercancel", cleanup);
    button.addEventListener("click", click => {
      if (Math.hypot(click.clientX - left, click.clientY - top) >= 5) click.stopPropagation();
    }, { once: true });
  });
  ui["card-guide-back"].addEventListener("click", () => {
    guidePage -= 1;
    renderCardGuide();
  });
  ui["card-guide-replay"].addEventListener("click", renderCardGuide);
  ui["card-guide-next"].addEventListener("click", () => {
    const { key } = guidePages[guidePage];
    const later = guidePages.slice(guidePage + 1);
    if (!later.some(page => page.key === key) && !run.seenCardGuides.includes(key)) {
      run.seenCardGuides.push(key);
      saveProgress();
    }
    if (guidePage + 1 === guidePages.length) {
      dialog.close();
    } else {
      guidePage += 1;
      renderCardGuide();
    }
  });
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    if (!ui["card-guide-next"].disabled) ui["card-guide-next"].click();
  });
  dialog.addEventListener("close", () => {
    stopGuideDemo?.();
    stopGuideDemo = null;
    maybeShowCardGuide();
    if (!dialog.open) (ui.hand.querySelector("button") ?? ui.cast).focus({ preventScroll: true });
  });
}
