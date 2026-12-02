"use strict";

let previewingMap = false;

const mapPoint = node => [node.kind === "boss" ? 50 : 16 + node.lane * 17 + node.offset, 96 - node.floor * 92 / (routeLayout.length - 1)];

function routeButton(label, action, { disabled = false, primary = false } = {}) {
  const button = document.createElement("button");
  button.className = primary ? "route-primary" : "quiet";
  button.type = "button";
  button.textContent = label;
  button.disabled = disabled;
  button.addEventListener("click", action);
  return button;
}

function routeTile(label, detail, symbol, action, disabled = false) {
  const button = routeButton(label, action, { disabled });
  button.className = "route-tile";
  button.innerHTML = (symbol ? '<span class="route-tile-symbol">' + icon(symbol) + '</span>' : "") +
    '<strong></strong><small></small>';
  button.querySelector("strong").textContent = label;
  button.querySelector("small").textContent = detail;
  return button;
}

function routeCard(card, action, { disabled = false, note = "" } = {}) {
  const label = card.label + (card.upgraded ? "（已升级）" : "");
  const description = [label, card.cost ? card.cost + " 法力" : "", note].filter(Boolean).join(" · ");
  const element = action ? routeButton(label, action, { disabled }) : document.createElement("div");
  if (!action) element.setAttribute("role", "img");
  element.className = "card route-card kind-" + card.kind + " tone-" + cardColor(card);
  element.setAttribute("aria-label", description);
  setCardDescription(element, card);
  element.innerHTML = cardArtwork(card);
  if (note) {
    const text = document.createElement("small");
    text.className = "route-card-note";
    text.textContent = note;
    element.append(text);
  }
  return element;
}

function drawMapIllustrations(ctx, width, height) {
  const compact = width < 620;
  const palette = [
    { ridge: "#8e6a53", marks: "#647f68", wash: "#af8459" },
    { ridge: "#716383", marks: "#526c89", wash: "#8e749f" },
    { ridge: "#976354", marks: "#7c8059", wash: "#b47c4f" }
  ][journey.act];
  const side = compact ? width * .11 : Math.min(150, width * .138);
  const rowStep = height * .92 / (routeLayout.length - 1);

  ctx.save();
  ctx.globalAlpha = compact ? .42 : .64;
  const ridge = (x, y, size, direction) => {
    const points = [[0, 47], [17, 35], [32, 21], [43, 33], [63, 4], [73, 14], [80, 13], [102, 46], [118, 51]];
    const at = ([dx, dy]) => [x + dx * size * direction, y + dy * size];
    const path = points.map(at);
    ctx.beginPath();
    ctx.moveTo(...path[0]);
    for (const point of path.slice(1)) ctx.lineTo(...point);
    ctx.lineTo(...at([112, 58]));
    ctx.lineTo(...at([4, 56]));
    ctx.fillStyle = palette.wash + "25";
    ctx.fill();
    sketchStroke(ctx, path, palette.ridge + "a0", 1.5);
    sketchStroke(ctx, [[63, 4], [62, 21], [73, 26], [69, 32], [90, 47]].map(at), palette.ridge + "8b", 1.3);
    sketchStroke(ctx, [[32, 21], [33, 33], [49, 47]].map(at), palette.ridge + "74", 1.2);
    for (let i = 0; i < 13; i += 1) {
      const dx = 20 + i * 5.6;
      const dy = 48 + paperFleck(i + 6) * 5;
      sketchStroke(ctx, [[dx - 3, dy - 4], [dx + 4, dy]].map(at), palette.ridge + "5e", 1.05);
    }
  };
  ridge(side * .15, rowStep * .78, side / 92, 1);
  ridge(width - side * .13, height * .21, side / 102, -1);
  ridge(side * .05, height * .49, side / 111, 1);
  ridge(width - side * .03, height * .74, side / 95, -1);

  for (const direction of [1, -1]) {
    const edge = direction === 1 ? 0 : width;
    for (let line = 0; line < 4; line += 1) {
      for (const band of [height * .29, height * .61, height * .89]) {
        const curve = Array.from({ length: 17 }, (_, index) => {
          const phase = index / 16;
          const drift = Math.sin(phase * Math.PI) * (.29 + line * .105);
          return [edge + direction * side * (.035 + drift + Math.sin(phase * 10) * .065),
            band + (phase - .5) * rowStep * (2.1 + line * .14)];
        });
        sketchStroke(ctx, curve, palette.marks + "74", 1.1);
      }
    }
  }
  ctx.restore();

  if (compact) return;
  const x = width - side * .62;
  const y = height - rowStep * .83;
  const radius = Math.min(29, side * .25);
  const circle = Array.from({ length: 25 }, (_, index) => {
    const angle = index / 24 * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
  sketchStroke(ctx, circle, palette.ridge + "a4", 1.3);
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(i * Math.PI / 2 + .13);
    const tip = i === 0 ? -radius * 1.15 : -radius * .74;
    sketchStroke(ctx, [[-4, 0], [0, tip], [4, 0], [0, 4], [-4, 0]], palette.ridge, 1.2);
    ctx.restore();
  }
}

function drawRouteLines() {
  const canvas = document.getElementById("route-lines");
  if (!canvas?.clientWidth) return;
  ui["journey-view"].style.setProperty("--map-header-height", ui.masthead.offsetHeight + "px");
  const { clientWidth: width, clientHeight: height } = canvas;
  const scale = Math.min(2, devicePixelRatio || 1);
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  const position = node => mapPoint(node).map((point, axis) => point / 100 * (axis ? height : width));
  const rows = journey.rows;
  drawMapIllustrations(ctx, width, height);
  const ruler = Math.min(44, width * .065);
  sketchStroke(ctx, [[ruler + 9, height * .025], [ruler + 10, height * .49], [ruler + 8, height * .98]], "#b685654c", 1.2);
  for (const row of rows) {
    const value = String(row[0].floor + 1);
    const y = position(row[0])[1];
    paintSketchText(ctx, value, ruler - sketchTextWidth(value, 13) - 1, y, 13, "#785b4c");
  }
  for (let floor = 0; floor < rows.length - 1; floor += 1) {
    for (const from of rows[floor]) {
      for (const to of rows[floor + 1]) {
        if (!journey.connects(from, to)) continue;
        const traveled = journey.visited.includes(from) && journey.visited.includes(to);
        const open = !previewingMap && from === journey.room && journey.canVisit(to);
        const [x, y] = position(from);
        const [tx, ty] = position(to);
        const bend = (paperFleck(from.floor * 21 + from.lane * 4 + to.lane + 21) - .5) * 7;
        const segmentCount = Math.max(14, Math.ceil(Math.hypot(tx - x, ty - y) / 3));
        const samples = Array.from({ length: segmentCount + 1 }, (_, index) => {
          const t = index / segmentCount;
          const smooth = t * t * (3 - 2 * t);
          return [x + (tx - x) * smooth + Math.sin(t * Math.PI) * bend, y + (ty - y) * t];
        });
        if (traveled) {
          sketchStroke(ctx, samples, "#68856642", 6.5);
          sketchStroke(ctx, samples, "#456852", 2.6);
        } else {
          const spacing = open ? 4 : 5;
          for (let index = 0; index < samples.length - 1; index += spacing) {
            sketchStroke(ctx, samples.slice(index, index + (open ? 3 : 2)), open ? "#9b5330" : "#8c745ca8", open ? 2.9 : 1.55);
          }
        }
      }
    }
  }
}

function renderMap(content) {
  const sheet = document.createElement("div");
  sheet.className = "route-sheet";
  sheet.setAttribute("role", "group");
  sheet.setAttribute("aria-label", "路线从下向上，滚动查看各层");
  sheet.innerHTML = '<canvas id="route-lines" aria-hidden="true"></canvas>';
  for (const node of journey.rows.flat()) {
    const kind = roomKinds[node.kind];
    const available = !previewingMap && journey.canVisit(node);
    const button = routeButton(kind.name, () => {
      if (!journey.enter(node)) return;
      resetBuilder();
      board.clear();
      report("");
      render();
      (ui["combat-view"].hidden ? ui["journey-title"] : ui.cast).focus({ preventScroll: true });
    }, { disabled: !available });
    const [x, y] = mapPoint(node);
    button.className = "route-node";
    button.dataset.kind = node.kind;
    button.dataset.state = journey.room === node ? "current" : journey.visited.includes(node) ? "visited" : available ? "open" : "locked";
    button.style.left = x + "%";
    button.style.top = y + "%";
    button.setAttribute("aria-label", `第 ${node.floor + 1} 层 · ${kind.name}${journey.room === node ? " · 当前" : ""}`);
    button.innerHTML = '<span>' + icon(kind.icon) + '</span><small>' + kind.name + '</small>';
    sheet.append(button);
  }
  const legend = ui["route-legend"];
  if (!legend.childElementCount) legend.innerHTML = Object.values(roomKinds).map(kind => '<span>' + icon(kind.icon) + kind.name + '</span>').join("");
  content.append(sheet);
  drawRouteLines();
  const mapTop = sheet.getBoundingClientRect().top + window.scrollY;
  const floorTop = journey.room ? sheet.offsetHeight * mapPoint(journey.room)[1] / 100 : sheet.offsetHeight;
  const headerHeight = ui.masthead.offsetHeight + legend.parentElement.offsetHeight;
  window.scrollTo(0, mapTop + floorTop - headerHeight - (window.innerHeight - headerHeight) * .7);
}

function leaveRoom() {
  journey.leave();
  render();
  ui["journey-title"].focus({ preventScroll: true });
}

function openRewardPack() {
  openDialog("卡包 · 三选一", '<div class="route-tiles pack-cards"></div>', [
    { label: "回到战利品", action: () => ui.dialog.close() },
    { label: "跳过选牌", action: () => {
      journey.reward.cards = [];
      journey.reward.skippedCards = true;
      ui.dialog.close();
      render();
    } }
  ]);
  const cards = ui["dialog-body"].querySelector(".pack-cards");
  for (const card of journey.reward.cards) {
    cards.append(routeCard(card, () => {
      if (!journey.claimCard(card)) return;
      ui.dialog.close();
      render();
    }));
  }
  drawUiSketches(ui.dialog);
  drawPaperSurfaces();
}

function manageCards(mode) {
  const removing = mode === "remove";
  const upgrading = mode === "upgrade";
  const choose = removing || upgrading;
  const title = removing ? "移除一张牌" : upgrading ? "升级数字牌" : "牌组与遗物";
  openDialog(title, '<div class="relic-list"></div><div class="deck-list"></div>',
    [{ label: "返回", action: () => ui.dialog.close() }]);
  const relicList = ui["dialog-body"].querySelector(".relic-list");
  if (!choose) {
    for (const relic of journey.relics) {
      const item = document.createElement("p");
      item.textContent = relic.name + " · " + relic.detail;
      relicList.append(item);
    }
    if (!journey.relics.length) relicList.textContent = "暂无遗物";
  }
  const deckList = ui["dialog-body"].querySelector(".deck-list");
  for (const card of run.deck) {
    if (upgrading && (card.kind !== "number" || card.upgraded)) continue;
    if (choose) {
      deckList.append(routeCard(card, () => {
        if (!(removing ? journey.removeCard(card) : journey.upgrade(card))) return;
        ui.dialog.close();
        render();
      }, { note: upgrading ? card.label + " → " + (card.value + 1) : "" }));
    } else deckList.append(routeCard(card));
  }
  drawUiSketches(ui.dialog);
  drawPaperSurfaces();
}

function renderEvent(content) {
  const scene = journey.eventScene();
  const sheet = document.createElement("section");
  sheet.className = "event-sheet";
  sheet.innerHTML = '<div class="event-sketch" aria-hidden="true">' + icon(journey.event.icon ?? "guide") +
    '</div><div class="event-body"><p></p><div class="event-choices"></div></div>';
  sheet.querySelector("p").textContent = journey.eventResult ?? scene.detail;
  const choices = sheet.querySelector(".event-choices");
  if (journey.eventResult) {
    choices.append(routeButton("继续远征", leaveRoom, { primary: true }));
  } else {
    if (scene.formula) {
      const equation = document.createElement("div");
      equation.className = "event-formula";
      equation.innerHTML = inkValue(scene.formula);
      choices.before(equation);
    }
    const choose = (choice, card) => {
      if (!journey.chooseEvent(choice, card)) return;
      if (ui.dialog.open) ui.dialog.close();
      render();
      const next = content.querySelector("button:not(:disabled)");
      (next ?? ui["journey-title"]).focus({ preventScroll: true });
    };
    for (const choice of journey.eventChoices()) {
      const button = routeTile(choice.name, choice.detail, choice.icon ?? "", () => {
        if (!choice.acceptsCard) {
          choose(choice);
          return;
        }
        openDialog(choice.name, '<div class="route-tiles event-card-picker"></div>',
          [{ label: "返回", action: () => ui.dialog.close() }]);
        const picker = ui["dialog-body"].querySelector(".event-card-picker");
        for (const card of run.deck.filter(choice.acceptsCard)) {
          picker.append(routeCard(card, () => choose(choice, card)));
        }
        drawUiSketches(ui.dialog);
        drawPaperSurfaces();
      }, !journey.canChooseEvent(choice));
      choices.append(button);
    }
  }
  content.append(sheet);
}

function renderJourney() {
  const content = ui["journey-content"];
  const stage = previewingMap ? "map" : journey.stage;
  const onMap = stage === "map";
  const view = ui["journey-view"];
  if (!onMap && view.hasAttribute("data-map")) window.scrollTo(0, 0);
  view.toggleAttribute("data-map", onMap);
  ui["route-legend"].hidden = !onMap;
  const titles = { map: "远征路线", gift: "老季的临别礼", "starter-deck": "基础套牌", reward: "战利品", "boss-reward": "首领遗物", shop: "课桌商店", rest: "休息处", cache: "遗物宝箱", event: journey.event?.name };
  ui["journey-title"].textContent = titles[stage];
  const actLabel = `第 ${journey.act + 1} 幕 · ${journeyActs[journey.act].name}`;
  ui["journey-subtitle"].textContent = stage === "map" ? `${actLabel} · ${previewingMap ? "当前房间结束后可选路" : "沿连线向上走"}` :
    stage === "event" ? "" : actLabel;
  ui["return-battle"].hidden = !previewingMap;
  ui["return-battle"].textContent = journey.stage === "battle" ? "返回战斗" : "返回房间";
  content.replaceChildren();
  if (stage === "map") {
    renderMap(content);
    return;
  }
  if (stage === "event") {
    renderEvent(content);
    return;
  }
  const tiles = document.createElement("div");
  tiles.className = "route-tiles";
  const footer = document.createElement("div");
  footer.className = "route-footer";
  const refresh = action => () => { if (action()) render(); };
  if (stage === "starter-deck") {
    ui["journey-subtitle"].textContent = "老季「刚才那副是练习用的。这是给你的基础套牌，接下来就用它去远征吧！」";
    tiles.className = "deck-list";
    for (const card of run.deck) tiles.append(routeCard(card));
    footer.append(routeButton(`收下 ${run.deck.length} 张牌`, refresh(() => journey.acceptStarterDeck()), { primary: true }));
  } else if (stage === "gift") {
    ui["journey-subtitle"].textContent = "老季「挑一样带走，后面可得你自己走啦。」";
    for (const gift of startingGifts) tiles.append(routeTile(gift.name, gift.detail, gift.icon, refresh(() => journey.chooseGift(gift))));
  } else if (stage === "reward") {
    const { cards, gold, relic, supply } = journey.reward;
    ui["journey-subtitle"].textContent = actLabel;
    if (gold) tiles.append(routeTile(`${gold} 枚硬币`, "收下", "coin", refresh(() => journey.claimGold())));
    if (relic) tiles.append(routeTile(relic.name, relic.detail, "cache", refresh(() => journey.claimRelic())));
    const packStatus = journey.reward.skippedCards ? "已跳过" : "已选牌";
    tiles.append(routeTile("卡包", cards.length ? "打开后从三张牌中选一张" : packStatus, "pile", openRewardPack, !cards.length));
    if (supply) tiles.append(routeTile(supply.name, supply.detail + " 可带入后续战斗。", supply.icon, refresh(() => journey.claimSupply()), journey.supplies.length >= 3));
    const unclaimed = gold || relic || supply;
    footer.append(routeButton(unclaimed || cards.length ? "跳过剩余战利品" : "继续", () => {
      journey.finishReward();
      render();
      ui["journey-title"].focus({ preventScroll: true });
    }, { primary: true }));
  } else if (stage === "boss-reward") {
    ui["journey-subtitle"].textContent = "选一件遗物带进下一幕。翻页时回复大部分已损失的生命。";
    for (const relic of journey.bossChoices) tiles.append(routeTile(relic.name, relic.detail, "crown", refresh(() => journey.nextAct(relic))));
    footer.append(routeButton("跳过，进入下一幕", refresh(() => journey.nextAct()), { primary: true }));
  } else if (stage === "shop") {
    journey.stock.forEach(({ card, price, sold }, index) => tiles.append(routeCard(card, refresh(() => journey.buy(index)),
      { note: sold ? "已售出" : price + " 硬币", disabled: sold || journey.gold < price })));
    if (journey.shopSupply) tiles.append(routeTile(journey.shopSupply.name, "24 硬币 · " + journey.shopSupply.detail,
      journey.shopSupply.icon, refresh(() => journey.buySupply()), journey.gold < 24 || journey.supplies.length >= 3));
    if (journey.shopRelic) tiles.append(routeTile(journey.shopRelic.name, "105 硬币 · " + journey.shopRelic.detail,
      "cache", refresh(() => journey.buyRelic()), journey.gold < 105));
    tiles.append(routeTile("移除一张牌", journey.removed ? "本次已使用" : journey.removalPrice + " 硬币", "exhaust", () => manageCards("remove"),
      journey.removed || journey.gold < journey.removalPrice || run.deck.length <= 7));
    footer.append(routeButton("离开商店", leaveRoom, { primary: true }));
  } else if (stage === "rest") {
    const heal = Math.ceil(run.maxHealth * .3);
    tiles.append(routeTile("休息", `回复 ${heal} 点生命。`, "heart", () => { run.heal(heal); leaveRoom(); }),
      routeTile("升级", "选一张数字牌，数值永久 +1。", "spell", () => manageCards("upgrade"), !run.deck.some(card => card.kind === "number" && !card.upgraded)),
      routeTile("附魔 · 预留", "每张牌最多附魔 1 次。", "range", () => {}, true));
  } else if (stage === "cache") {
    const relic = journey.cache;
    tiles.append(routeTile(relic?.name ?? "空宝箱", relic?.detail ?? "继续选路。", "cache", () => { journey.grantRelic(relic); leaveRoom(); }));
  }
  content.append(tiles, footer);
}

function drawJourneyStatus() {
  const visible = Boolean(journey.room) || journey.stage !== "battle";
  ui["gold-status"].hidden = !visible;
  ui["show-deck"].hidden = !visible;
  ui["show-map"].hidden = !journey.room || journey.stage === "map" || previewingMap || ["win", "loss"].includes(run.phase);
  writeInk(ui.gold, journey.gold);
  ui.supplies.replaceChildren();
  journey.supplies.forEach((supply, index) => {
    const button = routeButton(supply.name, () => {
      if (!journey.useSupply(index)) return;
      report("已使用「" + supply.name + "」。" + supply.detail);
      render();
    }, { disabled: run.phase !== "battle" || previewingMap });
    button.className = "quiet icon-button";
    button.innerHTML = icon(supply.icon);
    button.title = supply.name + " · " + supply.detail;
    button.setAttribute("aria-label", button.title);
    ui.supplies.append(button);
  });
  ui["relic-strip"].replaceChildren();
  for (const relic of journey.relics.slice(0, 4)) {
    const label = relic.name + " · " + relic.detail;
    const button = routeButton(label, () => manageCards());
    button.title = label;
    button.setAttribute("aria-label", label);
    button.innerHTML = icon(bossKeepsakes.includes(relic) ? "crown" : "cache");
    ui["relic-strip"].append(button);
  }
}
