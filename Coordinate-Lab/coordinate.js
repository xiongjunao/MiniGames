"use strict";

const ui = Object.fromEntries([...document.querySelectorAll("[id]")].map(node => [node.id, node]));
const board = new CoordinateBoard(ui.board, ui["plot-space"]);
const format = value => String(value).replace("-", "−");
const coords = at => "(" + at.map(value => format(Number(value.toFixed(2)))).join(", ") + ")";
const icon = name => '<canvas class="icon" data-icon="' + name + '" aria-hidden="true"></canvas>';
const inkValue = value => {
  const text = String(value);
  return canSketch(text) ? '<canvas class="ink-text" data-ink="' + text + '" aria-hidden="true"></canvas><span class="sr-only">' +
    text + "</span>" : text;
};
const writeInk = (element, value) => {
  element.innerHTML = inkValue(value);
};

function zoomTo(value) {
  board.setZoom(value);
  writeInk(ui["zoom-level"], Number(board.zoom.toFixed(2)) + "×");
  ui["zoom-out"].disabled = board.zoom <= minZoom;
  ui["zoom-in"].disabled = board.zoom >= maxZoom;
  drawUiSketches(ui["zoom-reset"]);
}
let run;
let journey;
let builder;
let selected;
let picked;
let drag;
let resolvingCombat = false;
let suppressClick = false;
let noticeTimer;
let tutorialStep;
let tutorialAnchor;
let tutorialGesture;
let openingLines;
let openingIndex;
const typingLines = new WeakMap();
const openingStory = [
  {
    text: "欢迎来到魔法世界，我是你的导师，老季",
    choices: [
      { label: "老季好", lines: [{ text: "（点头）这个世界是由让人无法参透的魔法构成的" }] },
      { label: "你不是叫季艾姆吗？", lines: [
        { text: "别打岔！" },
        { text: "这个世界是由让人无法参透的魔法构成的" }
      ] }
    ]
  },
  { text: "而你，对就是你" },
  { text: "是一个突然参悟魔法奥秘的魔法师，魔法其实是数字！", scene: "numbers" },
  { text: "你公开了你的发现，然后被保守派视为异端！" },
  { text: "太坏了", speaker: "其他同学" },
  { text: "就是就是", speaker: "其他同学" },
  { text: "现在，他们来了！拿起你的武器战斗吧！", scene: "enemies" }
];
const tutorialLessons = [
  {
    steps: [
      { text: "魔法被分为两部分，咒言和咒文，分别对应范围和效果。", targets: [".range-slot", ".effect-slot"] },
      { text: "来，把这个 2 拖到咒言里面去！", card: [2, "new"], gesture: "drag" },
      { text: "拖入的数字会直接变成横坐标，而我们可以通过拖动来改变横纵坐标。", targets: [".range-slot"] },
      { text: "让我们改变 2 的位置，改变法术的方向！", card: [2, "y", 0], gesture: "drag" },
      { text: "我们再用 4 构成代表效果的咒文。", card: [4, "effect"], gesture: "drag" },
      { text: "这样魔法就完成构成，点击施法干掉他们吧！", action: "cast", targets: ["#cast"], gesture: "click" },
      { text: "好耶，打中了！", targets: ["#end"] },
      { text: "现在手上没有手牌了，结束回合就可以摸牌哦！", action: "end", targets: ["#end"] }
    ]
  },
  {
    draw: [1, 5, 1, "+", 1, "+", 1],
    feeExamples: ["+"],
    steps: [
      { text: "当然，咒言还可以组合起来。", targets: [".range-slot"] },
      { text: "比如让我们拖动 1 和 5 来组成范围攻击。", card: [1, "new"] },
      { text: "再把 5 拖到蓝色＋，当终点。", card: [5, "new"] },
      { text: "再放一个 1，射线术就完整了！", card: [1, "effect"] },
      { text: "但是好像稍微短了一点，伤害也不是很高。", targets: [".range-slot"] },
      { text: "没事，我们可以用＋号来连接数字和效果！", targets: [".range-slot", ".effect-slot"] },
      { text: "把＋接在咒言的 5 后面，试试把线拉长。", card: ["+", "x", 1] },
      { text: "接上 1，射线就能打到跑远的那只了！", card: [1, "x", 1] },
      { text: "咒文也一样。在这个 1 后面接个＋。", card: ["+", "effect"] },
      { text: "再放个 1，这回扫到的怪各掉 2 点血！", card: [1, "effect"] },
      { text: "两只都在线上了，施法！", action: "cast", targets: ["#cast"] },
      { text: "施法本身就要花费一点，加上+号本身的2点的消耗，这回合已经没有费用了！", targets: [".well"] },
      { text: "每张牌的费用消耗可以在左上角看到哦！", targets: ["#hand .card-cost"] },
      { text: "没事，让我们结束回合，下回合会回满的！", action: "end", targets: ["#end"] }
    ]
  },
  {
    draw: [3, 1],
    normalDrawCount: true,
    steps: [
      { text: "接下来就交给你啦，出现新内容的时候我会告诉你怎么用的！", targets: ["#hand-panel"] }
    ]
  }
];

function finishTypedLine(node) {
  const typing = typingLines.get(node);
  if (!typing) return false;
  typing.finish();
  return true;
}

function writeTypedLine(node, message, onFinish) {
  if (node.dataset.line === message) return false;
  const previous = typingLines.get(node);
  if (previous) cancelAnimationFrame(previous.frame);
  typingLines.delete(node);

  node.dataset.line = message;
  const visible = node.firstElementChild;
  node.lastElementChild.textContent = message;
  const letters = Array.from(message);
  const typing = {
    frame: 0,
    finish() {
      cancelAnimationFrame(typing.frame);
      typingLines.delete(node);
      visible.textContent = message;
      onFinish?.();
    }
  };
  if (!message || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    typing.finish();
    return true;
  }

  const started = performance.now();
  let count = 1;
  visible.textContent = letters[0];
  const tick = time => {
    const nextCount = Math.floor((time - started) / 18) + 1;
    if (nextCount >= letters.length) {
      typing.finish();
      return;
    }
    if (nextCount > count) {
      count = nextCount;
      visible.textContent = letters.slice(0, count).join("");
    }
    typing.frame = requestAnimationFrame(tick);
  };
  typingLines.set(node, typing);
  typing.frame = requestAnimationFrame(tick);
  return true;
}

function drawOpening() {
  const line = openingLines[openingIndex];
  if (!line) {
    finishOpening();
    return;
  }
  const choices = ui["opening-choices"];
  const text = ui["opening-text"];
  choices.replaceChildren();
  choices.hidden = true;
  ui["opening-speaker"].textContent = line.speaker ?? "老季";
  ui["advance-opening"].hidden = Boolean(line.choices);
  if (line.scene) ui.opening.dataset.scene = line.scene;
  writeTypedLine(text, line.text, () => {
    if (!line.choices) return;
    for (const choice of line.choices) {
      const button = document.createElement("button");
      button.className = "quiet";
      button.type = "button";
      button.textContent = choice.label;
      button.addEventListener("click", event => {
        event.stopPropagation();
        openingLines.splice(openingIndex + 1, 0, ...choice.lines);
        openingIndex += 1;
        drawOpening();
        ui["advance-opening"].focus();
      });
      choices.append(button);
    }
    choices.hidden = false;
    choices.firstElementChild.focus();
  });
}

function finishOpening() {
  ui.opening.close();
  writeTypedLine(ui["opening-text"], "");
  render();
  ui["continue-tutorial"].focus();
}

function resetBuilder(keepSigns = false) {
  const ids = new Set(run.hand.map(card => card.id));
  const signs = keepSigns ? Object.fromEntries(Object.entries(builder.signs).filter(([number, sign]) =>
    ids.has(Number(number)) && ids.has(sign))) : {};
  builder = blankBuilder(signs);
  selected = { zone: "new" };
  picked = null;
}

function report(text, chips = null) {
  if (chips === null) {
    ui.report.textContent = text;
    return;
  }
  ui.report.innerHTML = '<span class="sr-only"></span>' + chips.map(([name, value]) =>
    '<span class="preview-stat" aria-hidden="true">' + icon(name) + inkValue(value) + "</span>").join("");
  ui.report.firstElementChild.textContent = text;
  drawUiSketches(ui.report);
}

function dismissNotice() {
  clearTimeout(noticeTimer);
  ui.notice.hidden = true;
  ui["notice-text"].textContent = "";
}

function risePrompt(element) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const animation of element.getAnimations()) animation.cancel();
  element.animate([{ opacity: 0, translate: "0 16px" }, { opacity: 1, translate: "0 0" }],
    { duration: 240, easing: "ease-out" });
}

function showNotice(message) {
  clearTimeout(noticeTimer);
  ui.notice.hidden = false;
  ui["notice-text"].textContent = message;
  drawUiSketches(ui.notice);
  risePrompt(ui.notice);
  noticeTimer = setTimeout(dismissNotice, 5000);
}

function start({ skipOpening = false, skipTutorial = false } = {}) {
  ui.dialog.close();
  try { localStorage.removeItem(journeySaveKey); } catch {}
  tutorialStep = skipTutorial ? null : 0;
  run = new Expedition();
  journey = new Journey(run);
  if (skipTutorial) {
    run.phase = "map";
    journey.stage = "gift";
  }
  previewingMap = false;
  resetBuilder();
  board.clear();
  dismissNotice();
  report("");
  if (!skipOpening && !skipTutorial) {
    openingLines = [...openingStory];
    openingIndex = 0;
    ui.opening.dataset.scene = "welcome";
    ui.opening.showModal();
    drawOpening();
    drawUiSketches(ui.opening);
  }
  render();
  zoomTo(1);
}

function saveProgress() {
  if (ui.opening.open) return false;
  try {
    if (run.phase === "win" || run.phase === "loss") localStorage.removeItem(journeySaveKey);
    else localStorage.setItem(journeySaveKey, JSON.stringify(makeJourneySave(run, journey, tutorialStep, builder, selected, board.zoom)));
    return true;
  } catch {
    return false;
  }
}

function readProgress() {
  try {
    return restoreJourneySave(JSON.parse(localStorage.getItem(journeySaveKey)));
  } catch {
    return null;
  }
}

function showExpeditionMenu(saved = false) {
  const resume = { label: "继续远征", action: () => ui.dialog.close(), style: "cast" };
  const restart = { label: "新远征", action: () => openDialog("开始新远征", "<p>当前远征进度将被替换。</p>",
    [{ label: "直接选路", action: () => start({ skipTutorial: true }), style: "cast" },
      { label: "从教程开始", action: start }, { label: "返回", action: () => showExpeditionMenu(saved) }]) };
  const buttons = [resume];
  if (!saved && !["win", "loss"].includes(run.phase)) buttons.push({ label: "保存并返回", action: () => {
    if (saveProgress()) showExpeditionMenu(true);
    else openDialog("存档失败", "<p>当前浏览器无法保存进度。</p>", [resume]);
  } });
  buttons.push(restart, { label: "远征记录", action: () => {
    const history = readJourneyHistory();
    const list = history.map(entry => `<li>${entry.won ? "通关" : "落败"} · 第 ${Number(entry.act)} 幕 ${Number(entry.floor)} 层 · ${Number(entry.turns)} 回合</li>`).join("");
    openDialog("远征记录", list ? `<ol>${list}</ol>` : "<p>暂无已完成的远征。</p>",
      [{ label: "返回", action: () => showExpeditionMenu(saved) }]);
  } });
  openDialog(saved ? "坐标术式" : "远征菜单", "", buttons);
}

function positionTutorial() {
  const popup = ui.tutorial;
  if (popup.hidden || !tutorialAnchor) return;
  const anchor = tutorialAnchor.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const { offsetWidth: width, offsetHeight: height } = popup;
  const margin = 14;
  const gap = 16;
  const center = anchor.left + anchor.width / 2;
  const above = anchor.top - height - gap;
  const below = anchor.bottom + gap;
  const preferAbove = above >= margin || anchor.top >= clientHeight - anchor.bottom;
  const left = Math.max(margin, Math.min(clientWidth - width - margin, center - width / 2));
  const top = Math.max(margin, Math.min(clientHeight - height - margin, preferAbove ? above : below));
  popup.style.setProperty("--tutorial-left", left + "px");
  popup.style.setProperty("--tutorial-top", top + "px");
  popup.style.setProperty("--tutorial-arrow", Math.max(20, Math.min(width - 20, center - left)) + "px");
  if (top + height < anchor.top) popup.dataset.side = "above";
  else if (top > anchor.bottom) popup.dataset.side = "below";
  else delete popup.dataset.side;
}

function showTutorialTip(message, targets = []) {
  document.querySelectorAll(".tutorial-target").forEach(node => node.classList.remove("tutorial-target"));
  const highlights = targets.map(target => document.querySelector(target)).filter(Boolean);
  for (const node of highlights) node.classList.add("tutorial-target");
  tutorialAnchor = highlights[0];
  const tip = ui["tutorial-tip"];
  ui.tutorial.hidden = !message;
  const changed = writeTypedLine(tip, message);
  if (!message) {
    tutorialGesture?.stop?.();
    tutorialGesture = null;
    ui["tutorial-gesture-status"].hidden = true;
    return;
  }
  positionTutorial();
  if (changed) risePrompt(ui.tutorial);
}

function finishTutorial() {
  tutorialStep = null;
  dismissNotice();
  showTutorialTip("");
}

function currentLesson() {
  return tutorialStep === null || run.index !== 0 ? null : tutorialLessons[run.round - 1];
}

function currentInstruction() {
  return currentLesson()?.steps[tutorialStep];
}

function tutorialPlacement(instruction) {
  if (!instruction?.card) return null;
  const [value, zone, index] = instruction.card;
  const card = run.hand.find(entry => entry.value === value && (zone === "y" ?
    sameSlot(cardSlot(builder, entry.id), { zone: "x", index }) : !cardSlot(builder, entry.id)));
  const target = {
    new: ".new-point",
    x: `.axis-drop[data-zone="x"][data-index="${index}"] .axis-append`,
    y: `.axis-drop[data-zone="y"][data-index="${index}"] .axis-zero`,
    effect: ".effect-slot [data-focus=effect-input]"
  }[zone];
  return { card, slot: { zone, index }, target };
}

function drawTutorial() {
  const instruction = currentInstruction();
  if (!instruction || ui.opening.open) {
    showTutorialTip("");
    return;
  }
  ui["tutorial-speaker"].hidden = false;
  ui["continue-tutorial"].hidden = Boolean(instruction.card || instruction.action);
  const placement = tutorialPlacement(instruction);
  const targets = placement ? [placement.target, '[data-card="' + placement.card?.id + '"]'] : instruction.targets;
  showTutorialTip(instruction.text, targets);
  if (tutorialGesture?.instruction === instruction) return;
  tutorialGesture?.stop?.();
  tutorialGesture = null;
  const status = ui["tutorial-gesture-status"];
  status.hidden = true;
  if (!instruction.gesture) return;
  const target = document.querySelector(targets[0]);
  const source = placement ? document.querySelector(targets[1]) : target;
  if (!source || !target) return;
  const gesture = { instruction };
  tutorialGesture = gesture;
  status.hidden = false;
  status.textContent = "演示中";
  positionTutorial();
  gesture.stop = playGuideGesture(document.body, source, target, instruction.gesture, () => {
    if (tutorialGesture !== gesture) return;
    gesture.stop = null;
    status.textContent = "现在试试";
  });
}

const slotAttrs = (zone, index) => 'data-zone="' + zone + '"' + (index === undefined ? "" : ' data-index="' + index + '"');
const slotActive = (zone, index) => sameSlot(selected, { zone, index }) ? " selected" : "";

function cardColor(card) {
  if (card.kind === "function") return "range";
  if (card.kind === "effect") return "effect";
  return "shared";
}

const cardFace = card => card.icon ? icon(card.icon) + '<span class="effect-amount" aria-hidden="true">' +
  inkValue(card.amount) + "</span>" : inkValue(card.label);
const cardArtwork = card => '<strong>' + cardFace(card) + '</strong>' +
  (card.cost ? '<small class="card-cost" aria-hidden="true">' + inkValue(card.cost) + '</small>' : "");
function setCardDescription(element, card) {
  const name = card.kind === "number" ? "数字 " + card.label : card.label;
  const detail = card.kind === "number" ? "" : card.detail;
  element.dataset.cardTip = name;
  element.dataset.cardDetail = detail;
  element.setAttribute("aria-description", [name, detail].filter(Boolean).join("。"));
}

function hideCardTip() {
  ui["card-tip"].hidden = true;
}

function showCardTip(card) {
  if (resolvingCombat || drag || !card.getClientRects().length) return;
  const tip = ui["card-tip"];
  const host = card.closest("dialog") ?? document.body;
  if (tip.parentElement !== host) host.append(tip);
  tip.firstElementChild.textContent = card.dataset.cardTip;
  const detail = tip.lastElementChild;
  detail.textContent = card.dataset.cardDetail;
  detail.hidden = !detail.textContent;
  tip.hidden = false;
  const rect = card.getBoundingClientRect();
  const left = Math.max(10, Math.min(document.documentElement.clientWidth - tip.offsetWidth - 10,
    rect.left + (rect.width - tip.offsetWidth) / 2));
  const above = rect.top - tip.offsetHeight - 12;
  tip.style.left = left + "px";
  tip.style.top = (above >= 10 ? above : Math.min(rect.bottom + 8, document.documentElement.clientHeight - tip.offsetHeight - 10)) + "px";
}

const cardKeywords = card => [card.charges ? "召唤 " + card.charges : "", card.exhaust ? "消耗" : ""].filter(Boolean);
const summonName = point => resourceCardNames[point.icon] ?? (point.icon === "damage" ? "爆裂点" : "护盾点");
const resourceEffect = (type, amount) => type === "draw" ? "摸 " + amount + " 张牌" : "获得 " + amount + " " + resourceNames[type];
const summonEffect = point => point.icon === "damage" ? "对半径 " + point.radius + " 格内的敌人各造成 " + point.amount + " 点伤害" :
  resourceEffect(point.icon, point.amount);
const displayCard = card => cardWithSign(card, run.hand.find(entry => entry.id === builder.signs[card.id]));

function termButton(id) {
  const card = displayCard(run.hand.find(entry => entry.id === id));
  const keywords = cardKeywords(card).map(keyword => '<span class="card-keyword">' + keyword + '</span>').join("");
  return '<button type="button" class="term tone-' + cardColor(card) + (id === picked ? " picked" : "") + '" data-card="' + id +
    '" data-focus="term-' + id + '" aria-label="移动已放入的 ' + card.label + '" title="' +
    (card.cost ? card.cost + " 法力 · " : "") +
    (card.negative ? "右键拆开" : "拖动或点选移动") + '">' +
    cardFace(card) + keywords + "</button>";
}

function drawSlots() {
  const focusKey = document.activeElement?.dataset.focus;
  const points = builder.range.map((point, index) => {
    const shape = point.functionId === null ? "" : termButton(point.functionId);
    const form = run.hand.find(card => card.id === point.functionId)?.value;
    if (isWave(form)) {
      const parameter = (zone, glyph, label) => '<span class="axis-drop' + slotActive(zone, index) + '" ' +
        slotAttrs(zone, index) + ' title="' + label + '">' + (point[zone].length ? point[zone].map(termButton).join("") :
          '<button type="button" class="axis-zero" data-focus="' + zone + index + '" aria-label="填入' + label +
          '">' + inkValue(glyph) + "</button>") + "</span>";
      return '<div class="point" ' + slotAttrs("shape", index) + '>' + shape + '<span class="paren">' + inkValue("(") +
        '</span>' + parameter("x", "f", "频率") + '<span class="paren">' + inkValue(",") + '</span>' +
        parameter("y", "A", "振幅") + '<span class="paren">' + inkValue(")") + "</span></div>";
    }
    const axis = name => {
      const tokens = point[name];
      const side = name === "x" ? "左" : "右";
      const value = evaluate(tokens.map(id => displayCard(run.hand.find(card => card.id === id))));
      const complete = value !== null;
      const result = tokens.length > 1 && complete ? '<span class="axis-result">=' + inkValue(value) + '</span>' : "";
      return '<span class="axis-drop' + slotActive(name, index) + '" ' + slotAttrs(name, index) + '>' +
        (tokens.length ? tokens.map(termButton).join("") + result + '<button type="button" class="axis-append' +
          (complete ? ' operator-target' : ' awaiting-number') + '" data-focus="' + name + index +
          '" aria-label="' + (complete ? "接入运算符或负数" : "继续填写数字") + '，坐标 ' + (index + 1) + ' 的' +
          side + '侧"></button>'
          : '<button type="button" class="axis-zero" data-focus="' + name + index + '" aria-label="填写坐标 ' + (index + 1) + ' 的' + side + '侧">' + inkValue(0) + "</button>") + "</span>";
    };
    return '<div class="point" ' + slotAttrs("shape", index) + '>' + shape + '<span class="paren">' + inkValue("(") + '</span>' + axis("x") +
      '<span class="paren">' + inkValue(",") + '</span>' + axis("y") + '<span class="paren">' + inkValue(")") + "</span></div>";
  }).join("");
  const { next } = parseEffects(builder.effect.map(id => displayCard(run.hand.find(card => card.id === id))));
  const nextEffect = next === "count" ? "填入攻击次数" : next === "operator" ? "接入 +、× 或 ——" : "填入数字或效果牌";
  const canAppendEffect = next !== "finished";
  const effectTerms = builder.effect.map(termButton).join("") +
    (canAppendEffect ? '<button type="button" class="' + (builder.effect.length ? "axis-append awaiting-number" : "placeholder") +
    '" data-focus="effect-input" aria-label="' + nextEffect + '" title="' + nextEffect + '">' +
    icon(next === "operator" ? "add" : "slot") + "</button>" : "");
  ui.slots.innerHTML =
    '<section class="slot range-slot" aria-label="咒言 · 范围" data-zone="new"><span class="slot-symbol" title="咒言 · 范围">' + icon("range") + '</span>' +
    '<div class="range-points">' + points + '<button type="button" class="new-point' + slotActive("new") +
    '" data-zone="new" data-focus="new" aria-label="新坐标" title="新坐标">' + icon("add") + '</button></div></section>' +
    '<section class="slot effect-slot' + slotActive("effect") + '" aria-label="咒文 · 效果" data-zone="effect">' +
    '<button type="button" class="slot-symbol" data-focus="effect" aria-label="咒文 · 效果" title="咒文 · 效果">' + icon("spell") + '</button>' +
    '<div class="expression">' + effectTerms + "</div></section>";
  if (focusKey) ui.slots.querySelector('[data-focus="' + focusKey + '"]')?.focus({ preventScroll: true });
  ui["return-card"].hidden = picked === null;
}

function drawHand() {
  const bound = new Set(Object.values(builder.signs));
  const visible = run.hand.filter(card => !bound.has(card.id) && !cardSlot(builder, card.id)).map(displayCard);
  const focusedCard = document.activeElement?.dataset.card;
  ui["hand-panel"].setAttribute("aria-label", "手牌 " + run.hand.length + " / " + handLimit);
  ui["hand-panel"].title = "手牌 " + run.hand.length + " / " + handLimit;
  writeInk(ui["draw-pile"], run.drawPile.length);
  writeInk(ui["discard-pile"], run.discard.length);
  writeInk(ui["exhausted-pile"], run.exhausted.length);
  ui["exhausted-badge"].hidden = !run.exhausted.length;
  ui.hand.style.setProperty("--cards", Math.max(1, visible.length));
  ui.hand.classList.toggle("crowded", visible.length > 12);
  ui.hand.innerHTML = visible.map((card, index) => {
    const center = (visible.length - 1) / 2;
    const spread = (index - center) / Math.max(3, center);
    const arc = (5 * spread).toFixed(1) + "deg;--raise:" + (5 * (spread * spread - 1)).toFixed(1) + "px";
    return '<button type="button" class="card kind-' + card.kind + ' tone-' + cardColor(card) + '" style="--tilt:' + arc + '" data-card="' + card.id + '" aria-label="' +
      card.label + (card.exhaust ? ' · 消耗' : '') +
      (card.cost ? ' · ' + card.cost + ' 法力' : '') + '"' +
      (run.phase !== "battle" ? " disabled" : "") +
      '>' + cardArtwork(card) + "</button>";
  }).join("") || '<div class="empty-hand">暂无可用手牌</div>';
  ui.hand.querySelectorAll(".card").forEach((element, index) => setCardDescription(element, visible[index]));
  const previous = focusedCard !== undefined ? ui.hand.querySelector('[data-card="' + focusedCard + '"]') : null;
  if (previous) previous.focus({ preventScroll: true });
}

function drawCast(spell, remaining) {
  const { attacking, summons, blasts, batches, damagePerHit, shieldAmount, selfShield, shieldTargets } = spell;
  const charges = summons.reduce((total, point) => total + point.charges, 0);
  const blastOnly = blasts.length && !damagePerHit && !shieldAmount && !charges;
  const support = spell.cards.some(card => isResource(card.icon));
  const action = blastOnly ? "引爆" : support || ((shieldAmount || charges) && attacking) ? "施法" :
    charges ? "召唤" : shieldAmount ? "护盾" : "攻击";
  const actionIcon = charges || action === "施法" ? "spell" : shieldAmount ? "block" : "damage";
  const detail = (label, value) => '<span class="cast-effect">' + label + " " + inkValue(value) + "</span>";
  const hasDraft = builder.range.length > 0 || builder.effect.length > 0;
  const count = { "攻击": damagePerHit, "召唤": charges, "护盾": shieldAmount, "引爆": blasts.length }[action];
  const details = [];
  if (batches > 1) details.push(detail("攻击次数", batches));
  if (action === "施法") {
    if (attacking) details.push(detail("攻击", damagePerHit));
    if (charges) details.push(detail("召唤", charges));
  }
  if (blasts.length && !blastOnly) details.push(detail("引爆", blasts.length));
  if (selfShield && action !== "护盾") details.push(detail("自身护盾", selfShield));
  if (shieldTargets.length) {
    details.push('<span class="cast-effect">敌方护盾 ' + inkValue(shieldAmount) +
      (shieldTargets.length > 1 ? " × " + inkValue(shieldTargets.length) : "") + "</span>");
  }
  const extraBlock = spell.block - selfShield;
  if (extraBlock) details.push(detail("额外护盾", extraBlock));
  if (spell.draw) details.push(detail("摸牌", spell.draw));
  if (spell.mana) details.push(detail("回能", spell.mana));
  const projected = Math.max(0, spell.incomingAfterCast - run.block - spell.block);
  if (!spell.issue && projected < remaining) {
    details.push('<span class="cast-effect">回合受伤 ' + inkValue(remaining) + ' → ' + inkValue(projected) + '</span>');
  }
  const willMiss = !spell.issue && !spell.foes.length && !spell.nodeEffects.length && !spell.summonHits.length &&
    !summons.length && !selfShield && !shieldTargets.length && !spell.draw && !spell.mana;
  if (willMiss) details.push('<span class="cast-effect">落空</span>');
  const label = hasDraft && count !== undefined ? action + " " + count : action;
  ui["cast-label"].innerHTML = icon(actionIcon) + action + (hasDraft && count !== undefined ? inkValue(count) : "");
  ui["cast-effects"].innerHTML = details.join("");
  ui.cast.setAttribute("aria-label", label);
  ui.cast.title = label + " · " + spell.cost + " 法力";
  ui.cast.disabled = run.phase !== "battle";
  ui.cast.dataset.ready = String(!spell.issue);
  writeInk(ui.price, spell.cost);
}

function drawPreview(spell) {
  const remaining = Math.max(0, run.incoming() - run.block);
  drawCast(spell, remaining);
  ui.end.disabled = run.phase !== "battle";
  writeInk(ui.incoming, remaining);
  ui["incoming-badge"].hidden = !remaining;
  ui.end.title = "结束回合 · 将受 " + remaining + " 伤害";
  board.update(run, spell);
  const targetsText = run.activeEnemies().map(foe => {
    const role = foe.role === "ranged" ? "远程" : "近战";
    const actions = [];
    if (foe.attack) actions.push(role + "进攻 " + foe.attack);
    if (foe.charging) actions.push("蓄墨");
    if (foe.guard) actions.push((foe.guardAllies ? "为同伴加盾 " : "加盾 ") + foe.guard);
    if (foe.moveDistance) actions.push("移动 " + formatMoveDistance(foe.moveDistance) + " 格到 " + coords(foe.next));
    return foe.name + " " + role + " " + coords(foe.at) + " 生命 " + foe.hp + (foe.block ? "，护盾 " + foe.block : "") +
      "，行为预测 " + (actions.join("、") || "待机");
  });
  const nodesText = run.nodes.filter(node => !node.used).map(node => (resourceCardNames[node.type] ?? "护盾点") + " " + coords([node.x, node.y]));
  const hitsText = spell.hits.length ? spell.hits.map(hit => coords(hit.target.at) + (hit.blast ? " 爆裂伤害 " : " 伤害 ") + hit.damage +
    (hit.absorbed ? "，护盾抵挡 " + hit.absorbed : "") +
    (hit.defeated ? "，击破" : "")) : spell.foes.map(foe => coords(foe.at) + " 伤害 0");
  const effectsText = spell.nodeEffects.filter(entry => entry.amount)
    .map(({ node, amount }) => coords([node.x, node.y]) + " " + resourceEffect(node.type, amount));
  if (spell.selfDraw) effectsText.push("玩家" + resourceEffect("draw", spell.selfDraw));
  if (spell.selfMana) effectsText.push("玩家" + resourceEffect("mana", spell.selfMana));
  if (spell.selfShield) effectsText.push("玩家获得 " + spell.selfShield + " 护盾");
  for (const foe of spell.shieldTargets) effectsText.push(foe.name + " " + coords(foe.at) + " 获得 " + spell.shieldAmount + " 护盾");
  for (const point of spell.summons) {
    effectsText.push("在 " + coords(point.at) + " 召唤" + summonName(point) + "，可触发 " + point.charges + " 次，每次" + summonEffect(point));
  }
  for (const point of spell.summonHits) {
    effectsText.push(coords(point.at) + " 触发" + summonName(point) + "，" + summonEffect(point));
  }
  const alliesText = run.summons.map(point => summonName(point) + " " + coords(point.at) + " 剩余 " + point.charges +
    " 次，每次" + summonEffect(point));
  const areaText = spell.geometries.filter(geometry => geometry.form === "line" || geometry.form === "polygon")
    .map(geometry => (geometry.form === "line" ? "穿透射线" : "多边形") + "，" +
      (geometry.sparse ? "标记 " : "覆盖 ") + geometry.points.length + " 个坐标");
  ui.board.setAttribute("aria-label", ["坐标战场", "玩家 " + coords(run.playerAt), ...targetsText, ...nodesText, ...alliesText,
    ...areaText, ...(hitsText.length || effectsText.length ? ["效果预览", ...hitsText, ...effectsText] : [])].join("。"));
}

function render() {
  hideCardTip();
  writeInk(ui.health, run.health + " / " + run.maxHealth);
  const showJourney = previewingMap || !["battle", "loss", "win"].includes(journey.stage);
  if (!showJourney && ui["journey-view"].hasAttribute("data-map")) {
    ui["journey-view"].removeAttribute("data-map");
    window.scrollTo(0, 0);
  }
  ui["combat-view"].hidden = showJourney;
  ui["journey-view"].hidden = !showJourney;
  ui.block.parentElement.hidden = showJourney;
  drawJourneyStatus();
  saveProgress();
  if (showJourney) {
    showTutorialTip("");
    renderJourney();
    drawUiSketches();
    drawPaperSurfaces();
    return;
  }
  writeInk(ui.mana, run.mana + " / " + run.maxMana);
  writeInk(ui.block, run.block);
  writeInk(ui.round, String(run.round).padStart(2, "0"));
  ui["fight-name"].textContent = journey.room ? run.encounter.name : "";
  const spell = run.inspect(builder);
  drawSlots();
  drawHand();
  drawPreview(spell);
  drawTutorial();
  drawUiSketches();
  drawPaperSurfaces();
  maybeShowCardGuide();
}

function placeCard(id, destination = null) {
  if (run.phase !== "battle" || tutorialGesture?.stop || resolvingCombat) return;
  const card = run.hand.find(entry => entry.id === id);
  if (!card) return;
  const instruction = currentInstruction();
  const placement = tutorialPlacement(instruction);
  if (instruction && (id !== placement?.card?.id || (destination && !sameSlot(destination, placement.slot)))) {
    showNotice("请先操作高亮的牌和槽位。");
    return;
  }
  if (placement) destination = placement.slot;
  if (!destination) {
    destination = card.kind === "effect" ? { zone: "effect" } : selected;
    if (destination.zone === "new" && ["+", "*"].includes(card.value)) {
      const index = builder.range.length - 1;
      const point = builder.range[index];
      if (point?.functionId === null) destination = { zone: point.x.length ? "x" : "y", index };
    }
    if (card.kind === "function") destination = builder.range[selected.index]?.functionId === null ?
      { zone: "shape", index: selected.index } : { zone: "new" };
  }
  const result = moveCard(builder, card, destination, run.hand);
  if (result.issue) {
    showNotice(result.issue);
    return;
  }
  dismissNotice();
  builder = result.builder;
  if (placement) tutorialStep += 1;
  if (result.slot.zone !== "hand") selected = result.slot;
  picked = null;
  render();
}

function chooseSlot(target) {
  if (tutorialGesture?.stop) return;
  const { zone, index } = target.dataset;
  const destination = index === undefined ? { zone } : { zone, index: Number(index) };
  if (picked !== null) placeCard(picked, destination);
  else {
    selected = zone === "shape" ? { ...destination, zone: "x" } : destination;
    render();
  }
}

function openDialog(title, content, buttons = []) {
  hideCardTip();
  ui["dialog-title"].textContent = title;
  ui["dialog-body"].innerHTML = content;
  ui["dialog-actions"].replaceChildren();
  for (const { label, action, style = "quiet" } of buttons) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = style;
    button.textContent = label;
    button.addEventListener("click", action);
    ui["dialog-actions"].append(button);
  }
  if (!ui.dialog.open) ui.dialog.showModal();
  drawUiSketches(ui.dialog);
  drawPaperSurfaces();
}

function finish() {
  const win = run.phase === "win";
  recordJourneyResult(run, journey);
  const stats = "<div class='stats'><span>第 " + (journey.act + 1) + " 幕 · " + (journey.room ? journey.room.floor + 1 : 0) + " 层</span><span>总回合 " + run.turns + "</span><span>施放 " + run.casts + "</span><span>实际伤害 " + run.totalDamage + "</span></div>";
  openDialog(win ? "通关" : "生命耗尽", stats,
    [{ label: "再开一局", action: start, style: "cast" }, { label: "查看战场", action: () => ui.dialog.close() }]);
}

function setCombatResolving(active) {
  resolvingCombat = active;
  ui["combat-view"].toggleAttribute("data-resolving", active);
  ui.masthead.inert = active;
  ui.slots.inert = active;
  ui.hand.inert = active;
  ui.tutorial.inert = active;
  ui.cast.disabled = active;
  ui.end.disabled = active;
  ui["return-card"].disabled = active;
  if (active) {
    hideCardTip();
    ui.tutorial.hidden = true;
    dismissNotice();
    board.update(run, run.inspect(blankBuilder()));
  }
}

async function fire() {
  if (tutorialGesture?.stop || resolvingCombat) return;
  if (run.phase === "battle" && run.mana === 0) {
    showNotice("法力用完了。结束回合就能回满。");
    return;
  }
  const instruction = currentInstruction();
  if (instruction && instruction.action !== "cast") {
    showNotice("请先按提示放好范围和效果牌。");
    return;
  }
  const draft = run.inspect(builder);
  if (draft.issue) {
    showNotice(draft.issue);
    return;
  }
  setCombatResolving(true);
  try {
    await board.flash(draft);
  } finally {
    setCombatResolving(false);
  }
  const spell = run.cast(builder);
  if (!spell) {
    render();
    return;
  }
  const parts = [];
  const targets = new Map([...spell.foes, ...spell.hits.map(hit => hit.target)].map(foe => [foe.id, foe]));
  for (const foe of targets.values()) {
    const hits = spell.hits.filter(hit => hit.target.id === foe.id);
    const damage = hits.length ? hits.map(hit => "−" + hit.damage).join(" / ") : "0";
    parts.push(foe.name + " " + coords(foe.at) + " " + damage +
      (hits.at(-1)?.defeated ? "，击破" : ""));
  }
  if (spell.draw) parts.push("摸牌 +" + spell.draw);
  if (spell.mana) parts.push("法力 +" + spell.mana);
  if (spell.block) parts.push("护盾 +" + spell.block);
  for (const point of spell.summons) {
    parts.push("在 " + coords(point.at) + " 召唤" + summonName(point) + "，可触发 " + point.charges + " 次");
  }
  for (const point of spell.summonHits) {
    parts.push(coords(point.at) + " 触发" + summonName(point));
  }
  const total = spell.hits.reduce((sum, hit) => sum + hit.damage, 0);
  const chips = [];
  if (total) chips.push(["damage", "−" + total]);
  if (spell.draw) chips.push(["draw", "+" + spell.draw]);
  if (spell.mana) chips.push(["mana", "+" + spell.mana]);
  const outcome = parts.join(" · ") || "落空";
  report(outcome, parts.length ? chips : null);
  if (instruction && run.phase !== "battle") finishTutorial();
  else if (instruction) tutorialStep += 1;
  resetBuilder(true);
  if (run.phase === "reward") journey.prepareReward();
  render();
  if (run.phase === "reward") ui["journey-title"].focus({ preventScroll: true });
  if (run.phase === "win") finish();
}

async function endTurn() {
  if (tutorialGesture?.stop || resolvingCombat || run.phase !== "battle") return;
  const instruction = currentInstruction();
  if (instruction && instruction.action !== "end") {
    showNotice("请先完成本回合的施法练习。");
    return;
  }
  const nextLesson = instruction && tutorialLessons[run.round];
  const drawCount = nextLesson?.normalDrawCount ? run.drawPerTurn : undefined;
  const lessonCards = nextLesson?.draw.slice();
  if (nextLesson?.feeExamples) {
    const available = [...run.drawPile, ...run.discard];
    const example = nextLesson.feeExamples.find(value => available.some(card => card.value === value));
    if (example) lessonCards.push(example);
  }
  setCombatResolving(true);
  try {
    await board.flashAttacks(run.activeEnemies(), run.incoming() - run.block < run.health);
  } finally {
    setCombatResolving(false);
  }
  const result = run.endTurn(lessonCards, drawCount);
  if (!result) return;
  if (nextLesson && run.phase === "battle") tutorialStep = 0;
  else if (instruction) finishTutorial();
  dismissNotice();
  const { damage, drawn } = result;
  picked = null;
  board.clear();
  const chips = [];
  if (damage) chips.push(["heart", "−" + damage]);
  report("敌方回合结束。你受到 " + damage + " 点伤害。" + (run.phase === "battle" ?
    "恢复至 " + run.mana + " 法力" +
    "，保留原有手牌" + (drawn ? "并摸 " + drawn + " 张牌。" : "。") : ""), chips);
  render();
  if (run.phase === "loss") finish();
}

ui.hand.addEventListener("click", event => {
  if (suppressClick) return;
  const card = event.target.closest("[data-card]");
  if (card) placeCard(Number(card.dataset.card));
});
ui.slots.addEventListener("click", event => {
  if (suppressClick || tutorialGesture?.stop) return;
  const term = event.target.closest("[data-card]");
  if (term) {
    const id = Number(term.dataset.card);
    picked = picked === id ? null : id;
    render();
    return;
  }
  const slot = event.target.closest("[data-zone]");
  if (slot) chooseSlot(slot);
});
ui["return-card"].addEventListener("click", () => {
  if (picked !== null) placeCard(picked, { zone: "hand" });
});

function dropZone(x, y, card) {
  const element = document.elementFromPoint(x, y);
  if (card.value === "-") {
    const target = element?.closest("[data-card]");
    const numberId = Number(target?.dataset.card);
    return run.hand.some(entry => entry.id === numberId && entry.kind === "number") ?
      { element: target, slot: { zone: "sign", numberId } } : null;
  }
  if (element?.closest(".hand-panel")) return { element: ui.hand, slot: { zone: "hand" } };
  let target = element?.closest("[data-zone]");
  if (target?.dataset.zone === "shape" && card.kind !== "function") target = target.querySelector('[data-zone="x"]');
  if (!target) return null;
  const { zone, index } = target.dataset;
  const slot = index === undefined ? { zone } : { zone, index: Number(index) };
  const extending = card.negative || card.value === "+" || card.value === "*";
  const append = extending && target.querySelector(":scope > .operator-target");
  return { element: append || element.closest(".axis-append") || target, slot };
}

document.addEventListener("contextmenu", event => {
  const target = event.target.closest("[data-card]");
  const id = Number(target?.dataset.card);
  if (!Object.hasOwn(builder.signs, id) || run.phase !== "battle") return;
  event.preventDefault();
  placeCard(id, { zone: "split" });
});

document.addEventListener("pointerdown", event => {
  if (run.phase !== "battle" || tutorialGesture?.stop || resolvingCombat || event.button !== 0 || !event.isPrimary) return;
  const instruction = currentInstruction();
  if (instruction && !instruction.card) return;
  suppressClick = false;
  const button = event.target.closest("[data-card]");
  if (!button || button.disabled) return;
  const card = run.hand.find(entry => entry.id === Number(button.dataset.card));
  if (!card) return;
  drag = { card: displayCard(card), button, pointer: event.pointerId, x: event.clientX, y: event.clientY };
});
document.addEventListener("pointermove", event => {
  if (!drag || drag.pointer !== event.pointerId) return;
  if (!drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
  if (!drag.ghost) {
    drag.ghost = document.createElement("div");
    drag.ghost.className = "drag-card tone-" + cardColor(drag.card);
    drag.ghost.innerHTML = cardFace(drag.card);
    drag.ghost.setAttribute("aria-hidden", "true");
    document.body.append(drag.ghost);
    drawUiSketches(drag.ghost);
    drawPaperSurfaces();
    drag.button.classList.add("lifted");
    if (drag.card.negative || drag.card.value === "+" || drag.card.value === "*") ui.slots.classList.add("extending-formula");
  }
  drag.ghost.style.left = event.clientX + "px";
  drag.ghost.style.top = event.clientY + "px";
  const target = dropZone(event.clientX, event.clientY, drag.card);
  if (drag.target !== target?.element) {
    drag.over?.classList.remove("drop-over", "prefix-drop");
    const draft = target && moveCard(builder, drag.card, target.slot, run.hand).builder;
    drag.target = target?.element;
    drag.over = draft ? drag.target : null;
    drag.over?.classList.add("drop-over");
    if (draft && target.slot.zone === "sign") drag.over.classList.add("prefix-drop");
    board.update(run, run.inspect(draft ?? builder));
  }
});
function finishDrag(event, drop) {
  if (!drag || drag.pointer !== event.pointerId) return;
  const { ghost, card, button, over } = drag;
  drag = null;
  if (!ghost) return;
  const target = drop ? dropZone(event.clientX, event.clientY, card) : null;
  ghost.remove();
  ui.slots.classList.remove("extending-formula");
  over?.classList.remove("drop-over", "prefix-drop");
  button.classList.remove("lifted");
  suppressClick = true;
  setTimeout(() => { suppressClick = false; }, 0);
  board.update(run, run.inspect(builder));
  if (target) placeCard(card.id, target.slot);
}
document.addEventListener("pointerup", event => finishDrag(event, true));
document.addEventListener("pointercancel", event => finishDrag(event, false));
document.addEventListener("dragstart", event => {
  if (event.target.closest("[data-card]")) event.preventDefault();
});
document.addEventListener("keydown", event => {
  if (resolvingCombat || event.key !== "Escape" || ui.dialog.open || ui["card-guide"].open) return;
  if (!ui.notice.hidden) {
    dismissNotice();
  } else if (picked !== null) {
    picked = null;
    render();
  }
});
ui["dismiss-notice"].addEventListener("click", dismissNotice);
ui["skip-tutorial"].addEventListener("click", () => {
  finishTutorial();
  render();
});
const describedCard = element => element instanceof Element ? element.closest(".card[data-card-tip]") : null;
document.addEventListener("pointerover", event => {
  const card = describedCard(event.target);
  if (event.pointerType !== "touch" && card && describedCard(event.relatedTarget) !== card) showCardTip(card);
});
document.addEventListener("pointerout", event => {
  const card = describedCard(event.target);
  if (card && describedCard(event.relatedTarget) !== card && !card.matches(":focus-visible")) hideCardTip();
});
document.addEventListener("focusin", event => {
  const card = describedCard(event.target);
  if (card?.matches(":focus-visible")) showCardTip(card);
});
document.addEventListener("focusout", event => {
  if (describedCard(event.target)) hideCardTip();
});
document.addEventListener("pointerdown", hideCardTip, { capture: true });
document.addEventListener("scroll", hideCardTip, { capture: true, passive: true });
window.addEventListener("resize", hideCardTip);
ui.dialog.addEventListener("close", () => {
  hideCardTip();
  maybeShowCardGuide();
});
bindCardGuide();
ui.opening.addEventListener("click", () => {
  if (finishTypedLine(ui["opening-text"]) || openingLines[openingIndex].choices) return;
  openingIndex += 1;
  drawOpening();
});
ui["skip-opening"].addEventListener("click", event => {
  event.stopPropagation();
  finishOpening();
});
ui.opening.addEventListener("cancel", event => {
  event.preventDefault();
  finishOpening();
});
document.addEventListener("click", event => {
  const instruction = currentInstruction();
  if (resolvingCombat || ui.opening.open || ui.dialog.open || !ui.notice.hidden || !instruction || instruction.card || instruction.action ||
      event.target.closest("#skip-tutorial, .header-actions")) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (finishTypedLine(ui["tutorial-tip"])) return;
  tutorialStep += 1;
  if (!currentInstruction()) finishTutorial();
  render();
  if (event.target.id === "continue-tutorial") document.querySelector("button.tutorial-target")?.focus();
}, { capture: true });
window.addEventListener("resize", positionTutorial);
window.addEventListener("scroll", positionTutorial, { passive: true });
ui.cast.addEventListener("click", fire);
ui.end.addEventListener("click", endTurn);
ui.restart.addEventListener("click", () => showExpeditionMenu());
ui["show-map"].addEventListener("click", () => {
  previewingMap = true;
  render();
  ui["return-battle"].focus();
});
ui["return-battle"].addEventListener("click", () => {
  previewingMap = false;
  render();
  ui["show-map"].focus();
});
ui["show-deck"].addEventListener("click", () => manageCards());
const routeResize = new ResizeObserver(drawRouteLines);
routeResize.observe(ui["journey-content"]);
routeResize.observe(ui.masthead);
ui["zoom-out"].addEventListener("click", () => zoomTo(board.zoom / 1.25));
ui["zoom-in"].addEventListener("click", () => zoomTo(board.zoom * 1.25));
ui["zoom-reset"].addEventListener("click", () => zoomTo(1));
ui["plot-space"].addEventListener("wheel", event => {
  if (event.ctrlKey || event.metaKey || !event.deltaY) return;
  event.preventDefault();
  const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 180 : 1);
  zoomTo(board.zoom * Math.exp(Math.max(-.55, Math.min(.55, -pixels * .0025))));
}, { passive: false });
ui["plot-space"].addEventListener("mousedown", event => {
  if (event.button === 1) event.preventDefault();
});
ui["plot-space"].addEventListener("auxclick", event => {
  if (event.button !== 1) return;
  event.preventDefault();
  zoomTo(1);
});
ui.guide.addEventListener("click", () => {
  openDialog("构筑术式", '<div class="guide-icons">' +
    [["heart", "生命"], ["mana", "法力"], ["damage", "近战进攻"], ["ranged", "远程进攻"], ["move", "移动"], ["block", "护盾"], ["draw", "摸牌"]]
      .map(([name, label]) => "<span>" + icon(name) + label + "</span>").join("") + "</div><ul>" +
    "<li>每回合从牌池抽牌。拖数字到「新坐标」会创建 (数字, 0)。把数字移到括号右侧会得到 (0, 数字)，也可以把两张数字放进同一个括号。操作支持拖动或点选。</li>" +
    "<li>两个不同坐标连成射线。射线擦到敌人也算命中。三个以上坐标围成区域，覆盖边界和内部。同一坐标叠放会重复命中。</li>" +
    "<li>sin 和 cos 各放两张数字牌。频率 f 表示每 " + wavePeriod + " 格的周期数，振幅 A 表示峰值高度。曲线延伸到左右各 " + waveReach + " 格，擦到敌人就算命中。</li>" +
    '<li><span class="range-key">蓝色</span>是形状牌，<span class="effect-key">红色</span>是效果牌，<span class="shared-key">绿色</span>是数字和运算符。</li>' +
    "<li>把减号拖到数字牌上合成负数，右键可拆开。咒言和咒文都可以把 −1 直接接在 3 后面算出 2。乘法优先。</li>" +
    "<li>基础法力是 " + startingMana + "。纯攻击基础花 " + attackCost + " 点，带护盾或召唤时按牌面合计。+、×、sin、cos 每张花 1 点。数字和减号免费。</li>" +
    "<li>在效果栏用 + 组合效果，或用 × 乘数字和护盾。每段乘积最多一张效果牌。纯伤害可在末尾用「——」接攻击次数，每次伤害向上取整。护盾给范围内的存活单位，留空时给自己。</li>" +
    "<li>「召唤 N」在范围中心留下一个可触发 N 次的点，中心有人时选最近的空位。自己的攻击覆盖它就触发一次，0 伤害也可以。护盾点每次给 2 护盾，距原点至少 " + shieldRadius + " 格时给 4 护盾。</li>" +
    "<li>「消耗」表示用后移出本场战斗。召唤牌结算后进入弃牌堆，洗牌后还能抽到。</li>" +
    "<li>蓝色标记表示实际命中点。正弦或余弦命中至少两名敌人时给 2 护盾。</li>" +
    "<li>敌人头顶预告本回合的行为。箭头指向移动方向，旁边是直线距离（格）。剑或弧线旁的数字是进攻伤害。近战在同一格或相邻一格才会攻击，远程进攻会沿虚线抛物线飞向玩家。</li>" +
    "<li>法力够就能继续施法。付费牌的费用在左上角。结束回合会回满法力、保留手牌并摸牌。教学后，摸牌会尽量补到至少 " + minimumTurnNumbers + " 张数字牌，手牌上限 20 张。进入下一战时重新洗牌、摸 " + openingHand + " 张起手牌并回满法力。</li>" +
    "<li>战场上的护盾、回能和摸牌节点每战可用一次。先支付施法费用，命中后才会得到节点的奖励。回能点和摸牌点也有卡牌，需要时可以自己召唤。半透明图标会标出各处的效果。</li>" +
    "<li>在战场上滚动鼠标滚轮可缩放，按一下中键恢复原比例。也可以用右上角的缩放按钮。</li></ul>", [
    { label: "继续战斗", action: () => ui.dialog.close(), style: "cast" },
    { label: "重开并练习", action: () => start({ skipOpening: true }) }
  ]);
});
const savedJourney = readProgress();
if (savedJourney) {
  ({ run, journey, builder, selected, tutorialStep } = savedJourney);
  picked = null;
  zoomTo(savedJourney.zoom || 1);
  showExpeditionMenu(true);
  render();
} else start();
