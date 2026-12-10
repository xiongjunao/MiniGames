"use strict";

const ink = { target: "#3c6790", enemy: "#9f433a", ranged: "#995132", move: "#4b6858",
  block: "#30644e", draw: "#6b4e87", mana: "#355e8a", radius: "#806039" };
const gameFont = 'Inter, "Microsoft YaHei", "PingFang SC", system-ui, sans-serif';
const minZoom = .075;
const maxZoom = 4;
const beamSweepTime = 165;
const hitInterval = 145;
const enemyFlightTime = 390;
const enemyAttackTime = 550;
const enemyMoveTime = 260;
const paperFleck = seed => ((Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1 + 1) % 1;

const sketchIcons = {
  coin: [[[12,3],[17,4],[21,9],[20,15],[16,20],[10,21],[5,17],[3,12],[5,6],[12,3]], [[12,6],[12,18]], [[16,8],[9,8],[8,11],[15,13],[15,16],[8,16]]],
  map: [[[3,5],[9,3],[15,6],[21,4],[21,18],[15,21],[9,18],[3,20],[3,5]], [[9,3],[9,18]], [[15,6],[15,21]]],
  cache: [[[3,10],[5,5],[18,5],[21,10],[21,20],[3,20],[3,10],[21,10]], [[10,10],[10,15],[14,15],[14,10]]],
  crown: [[[3,6],[8,12],[12,4],[16,12],[21,6],[18,19],[6,19],[3,6]], [[7,16],[17,16]]],
  heart: [[[12,20],[5,14],[3,10],[4,6],[7,4],[10,5],[12,8],[15,5],[18,5],[21,8],[20,12],[17,16],[12,20]]],
  block: [[[5,5],[12,3],[19,6],[18,14],[15,18],[11,21],[7,17],[5,12],[5,5]], [[8,13],[12,8],[15,14]]],
  mana: [[[12,2],[19,10],[17,15],[11,21],[5,14],[5,9],[12,2]], [[12,5],[13,12],[10,17]], [[5,9],[13,12],[19,10]]],
  draw: [[[4,8],[13,6],[16,18],[7,20],[4,8]], [[8,5],[17,3],[20,15],[17,16]], [[7,11],[12,10]], [[8,14],[12,13]]],
  "draw-number": [[[4,8],[13,6],[16,18],[7,20],[4,8]], [[8,5],[17,3],[20,15],[17,16]], [[8,12],[10,9],[12,16]], [[9,17],[14,15]]],
  "draw-effect": [[[4,8],[13,6],[16,18],[7,20],[4,8]], [[8,5],[17,3],[20,15],[17,16]], [[10,9],[11,12],[14,13],[12,14],[11,17],[10,14],[7,13],[9,12],[10,9]]],
  pile: [[[5,8],[18,6],[20,15],[7,18],[5,8]], [[4,12],[5,20],[19,17]], [[4,6],[16,4]]],
  discard: [[[5,8],[12,5],[20,9],[12,14],[5,8]], [[5,12],[12,16],[20,12]], [[5,16],[12,20],[19,16]]],
  exhaust: [[[4,7],[13,4],[17,18],[8,20],[4,7]], [[20,4],[3,21]]],
  turn: [[[6,4],[19,4]], [[5,20],[19,20]], [[7,5],[8,9],[15,15],[17,19]], [[17,5],[16,9],[9,15],[7,19]]],
  damage: [[[4,20],[8,16],[14,5],[21,3],[19,10],[10,17],[4,20]], [[7,13],[13,19]]],
  defeat: [[[5,15],[3,10],[5,6],[9,4],[15,4],[19,7],[21,11],[18,15],[16,16],[16,20],[8,20],[8,16],[5,15]], [[8,10],[9,12]], [[16,10],[15,12]], [[12,17],[12,20]]],
  ranged: [[[3,16],[6,10],[10,6],[14,5],[18,8],[21,15]], [[16,13],[21,15],[21,9]]],
  move: [[[3,12],[19,12]], [[13,6],[20,12],[13,18]]],
  range: [[[12,4],[17,6],[20,11],[18,17],[12,20],[6,18],[3,12],[6,6],[12,4]], [[12,2],[12,7]], [[12,17],[12,22]], [[2,12],[7,12]], [[17,12],[22,12]]],
  segment: [[[5,18],[18,5]], [[4,16],[6,18],[4,20],[2,18],[4,16]], [[19,3],[21,5],[19,7],[17,5],[19,3]]],
  polygon: [[[3,18],[10,3],[20,8],[18,19],[3,18]], [[6,15],[13,6]], [[11,17],[18,9]]],
  shared: [[[4,8],[18,8],[14,4]], [[19,16],[5,16],[9,20]]],
  add: [[[4,12],[19,11]],[[11,4],[12,19]]],
  subtract: [[[5,12],[19,11]]],
  foe: [[[3,15],[5,10],[5,6],[10,8],[15,6],[19,11],[21,15],[17,19],[8,19],[3,15]], [[8,13],[8.5,13]], [[15,13],[15.5,13]]],
  radius: [[[12,3],[6,4],[3,10],[4,16],[9,20],[16,19],[20,14],[20,8],[16,4],[12,3]], [[11,12],[12,12]], [[12,12],[19,7]]],
  slot: [[[3,8],[3,4],[8,4]], [[16,4],[21,4],[21,8]], [[21,16],[21,20],[16,20]], [[8,20],[3,20],[3,16]], [[12,7],[12,16],[8,12]], [[12,16],[16,12]]],
  spell: [[[4,20],[16,8]], [[15,4],[18,7],[21,8],[18,10],[17,14],[15,10],[12,9],[15,7],[15,4]], [[6,7],[6,12]], [[4,9],[8,9]]],
  advance: [[[4,6],[12,12],[4,18]], [[11,6],[19,12],[11,18]]],
  guide: [[[5,6],[9,3],[13,4],[17,6],[17,10],[12,14],[12,16]], [[12,20],[12.4,20]]],
  restart: [[[5,8],[9,4],[16,4],[20,9],[20,15],[15,20],[9,20],[5,16]], [[5,3],[4,9],[10,9]]],
  return: [[[4,10],[9,5]], [[4,10],[9,14]], [[4,10],[14,10],[18,13],[17,17],[13,19],[8,19]]],
  miss: [[[7,7],[17,17]], [[17,7],[7,17]]],
  pointer: [[[4,3],[4,20],[9,15],[13,22],[17,20],[13,13],[21,12],[4,3]]]
};

const sketchGlyphs = {
  "0": [[[7,0],[3,1],[1,5],[1,11],[3,15],[7,16],[10,12],[11,5],[9,1],[7,0]]],
  "1": [[[2,4],[7,0],[6,16]], [[2,16],[10,16]]],
  "2": [[[1,4],[3,1],[7,0],[10,2],[10,5],[7,9],[2,13],[1,16],[11,15]]],
  "3": [[[1,2],[6,0],[10,2],[9,5],[5,8],[9,8],[11,11],[9,15],[4,16],[1,14]]],
  "4": [[[8,16],[9,1]], [[7,1],[1,10],[12,10]]],
  "5": [[[10,1],[3,1],[2,7],[7,6],[10,9],[10,13],[7,16],[3,16],[1,14]]],
  "6": [[[9,1],[5,2],[2,6],[1,11],[3,15],[7,16],[10,13],[10,10],[7,7],[2,9]]],
  "7": [[[1,1],[11,1],[9,4],[5,11],[4,16]], [[3,8],[9,8]]],
  "8": [[[7,0],[3,1],[2,4],[5,7],[9,10],[11,13],[8,16],[3,16],[1,13],[4,9],[8,6],[10,3],[7,0]]],
  "9": [[[10,7],[6,9],[2,7],[1,4],[3,1],[7,0],[10,3],[10,10],[8,14],[4,16]]],
  x: [[[2,6],[10,16]], [[10,6],[1,16]]],
  y: [[[1,6],[5,13],[9,6]], [[9,6],[7,14],[5,18],[2,20]]],
  s: [[[9,6],[6,5],[2,7],[3,10],[8,11],[9,14],[6,16],[2,15]]],
  i: [[[5,7],[5,16]], [[5,2],[5.4,2.2]]],
  n: [[[1,16],[2,6],[2,10],[5,6],[8,6],[10,10],[10,16]]],
  c: [[[9,7],[6,5],[3,6],[1,10],[2,14],[6,16],[10,14]]],
  o: [[[6,5],[2,7],[1,12],[3,15],[7,16],[10,13],[11,9],[9,6],[6,5]]],
  L: [[[3,0],[3,15],[11,16]]],
  f: [[[5,17],[5,7],[6,3],[9,1],[11,2]], [[2,7],[9,7]]],
  A: [[[1,16],[6,1],[8,1],[12,16]], [[3,11],[10,10]]],
  "+": [[[1,8],[11,8]], [[6,3],[6,13]]],
  "−": [[[1,8],[11,7.8]]],
  "-": [[[1,8],[11,7.8]]],
  "×": [[[2,4],[10,12]], [[10,4],[2,12]]],
  "÷": [[[1,8],[11,8]], [[6,3],[6.4,3]], [[6,13],[6.4,13]]],
  "/": [[[2,15],[10,1]]],
  ";": [[[6,6],[6.5,6.2]], [[6,12],[5,16]]],
  "(": [[[9,0],[5,4],[4,10],[5,15],[8,18]]],
  ")": [[[3,0],[7,4],[8,10],[7,14],[4,18]]],
  ",": [[[6,13],[5,17],[3,19]]],
  "⊙": [[[6,1],[2,3],[1,7],[2,12],[6,15],[11,13],[12,8],[10,3],[6,1]], [[6,8],[6.5,8.2]]],
  "·": [[[6,8],[6.3,8]]],
  ".": [[[6,15],[6.4,15.2]]],
  "—": [[[1,8],[11,8]]],
  " ": []
};

const canSketch = text => [...text].every(char => Object.hasOwn(sketchGlyphs, char));
const glyphWidth = char => char === " " ? 5 : "i(),;·.".includes(char) ? 8 : 13;
const sketchTextWidth = (text, size) => [...text].reduce((total, char) => total + glyphWidth(char), 0) * size / 20;

function sketchStroke(ctx, points, color, width = 2) {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const opacity = ctx.globalAlpha;
  ctx.strokeStyle = color;
  for (let pass = 0; pass < 3; pass += 1) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let p = 1; p < points.length; p += 1) {
      const [x, y] = points[p - 1];
      const [dx, dy] = [points[p][0] - x, points[p][1] - y];
      const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 11));
      for (let i = 1; i <= count; i += 1) {
        const seed = p * 71 + i * 2 + pass * 413;
        ctx.lineTo(x + dx * i / count + (paperFleck(seed) - .5) * width, y + dy * i / count + (paperFleck(seed + 1) - .5) * width);
      }
    }
    ctx.globalAlpha = opacity * (pass === 0 ? .86 : .30);
    ctx.lineWidth = width * (pass === 0 ? .67 : 1);
    ctx.stroke();
  }
  ctx.restore();
}

function paintSketchText(ctx, text, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y - size * .41);
  ctx.scale(size / 20, size / 20);
  for (const [index, char] of [...text].entries()) {
    ctx.save();
    ctx.translate(glyphWidth(char) === 8 ? -1.5 : 0, (paperFleck(index + 90) - .5) * .85);
    ctx.rotate((paperFleck(index + 33) - .5) * .075);
    for (const path of sketchGlyphs[char]) sketchStroke(ctx, path, color, 1.85);
    ctx.restore();
    ctx.translate(glyphWidth(char), 0);
  }
  ctx.restore();
}

function paintSketchIcon(ctx, name, x, y, size, color, angle = 0) {
  const paths = sketchIcons[name];
  if (!paths) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.translate(-size / 2, -size / 2);
  ctx.scale(size / 24, size / 24);
  if (name === "pointer") {
    ctx.beginPath();
    ctx.moveTo(...paths[0][0]);
    for (const point of paths[0].slice(1)) ctx.lineTo(...point);
    ctx.fillStyle = "#fff1d4";
    ctx.fill();
  }
  for (const path of paths) sketchStroke(ctx, path, color, 2.35);
  ctx.restore();
}

function paintBlastCircle(ctx, position, point, opacity, scale = 1) {
  const [x, y] = point.at;
  const ring = Array.from({ length: 33 }, (_, index) => {
    const angle = index * Math.PI / 16;
    return position([x + Math.cos(angle) * point.radius * scale, y + Math.sin(angle) * point.radius * scale]);
  });
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.beginPath();
  ctx.moveTo(...ring[0]);
  for (const vertex of ring.slice(1)) ctx.lineTo(...vertex);
  ctx.fillStyle = ink.enemy + "20";
  ctx.fill();
  sketchStroke(ctx, ring, ink.enemy, 2);
  ctx.restore();
}

function drawUiSketches(root = document) {
  const scale = Math.min(2, devicePixelRatio || 1);
  for (const canvas of root.querySelectorAll("canvas[data-icon], canvas[data-ink]")) {
    if (canvas.dataset.drawn) continue;
    const size = canvas.hasAttribute("data-layout-size") ? canvas.clientHeight : 24;
    if (!size) continue;
    const value = canvas.dataset.ink;
    const width = value === undefined ? size : Math.max(2, sketchTextWidth(value, size));
    canvas.width = Math.ceil((width + 2) * scale);
    canvas.height = size * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    const color = getComputedStyle(canvas).color;
    if (value === undefined) paintSketchIcon(ctx, canvas.dataset.icon, size / 2 + 1, size / 2, size, color);
    else {
      canvas.style.width = (width + 2) / size + "em";
      paintSketchText(ctx, value, 1, size / 2, size, color);
    }
    canvas.dataset.drawn = "true";
  }
}

const paperSurfaceSelector = ".quiet, .cast, .zoom button, .card, .drag-card, .term, .new-point, .placeholder, .return-card, .axis-zero, .reward, .route-primary, .route-tile, .tutorial button";
const paperSurfaceObserver = new ResizeObserver(entries => {
  for (const { target } of entries) paintPaperSurface(target);
});

function drawPaperSurfaces() {
  paperSurfaceObserver.disconnect();
  for (const target of document.querySelectorAll(paperSurfaceSelector)) {
    if (!target.firstElementChild?.matches(".paper-surface")) {
      const canvas = document.createElement("canvas");
      canvas.className = "paper-surface";
      canvas.setAttribute("aria-hidden", "true");
      target.prepend(canvas);
    }
    paintPaperSurface(target);
    paperSurfaceObserver.observe(target);
  }
}

function paintPaperSurface(target) {
  const canvas = target.firstElementChild;
  if (!canvas?.matches(".paper-surface")) return;
  const { clientWidth: width, clientHeight: height } = target;
  if (width < 8 || height < 8) return;
  const scale = Math.min(2, devicePixelRatio || 1);
  const styles = getComputedStyle(target);
  const edge = styles.getPropertyValue("--paper-edge").trim();
  const fill = styles.getPropertyValue("--paper-fill").trim();
  const key = [width, height, scale, edge, fill].join("/");
  if (canvas.dataset.size === key) return;
  canvas.dataset.size = key;
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  const large = target.matches(".card, .drag-card, .reward, .route-tile");
  const prominent = target.matches(".cast[data-ready='true'], .route-primary");
  const corner = large ? 7 : 4;
  const outline = [[2, corner], [corner + 1, 2.6], [width * .57, 2], [width - corner, 2.9],
    [width - 2.8, corner + 1], [width - 2, height * .58], [width - 3, height - corner],
    [width - corner - 3, height - 2.3], [width * .43, height - 3], [corner, height - 2],
    [2.9, height - corner - 1], [2.3, height * .47], [2, corner]];
  ctx.beginPath();
  ctx.moveTo(...outline[0]);
  for (const point of outline.slice(1)) ctx.lineTo(...point);
  const paper = ctx.createLinearGradient(0, 0, width * .2, height);
  paper.addColorStop(0, fill);
  paper.addColorStop(1, edge + (prominent ? "30" : "18"));
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  const spread = large ? 4.8 : 5.8;
  for (let i = 0; i < (width + height) / spread; i += 1) {
    const x = i * spread - height + paperFleck(i + 54) * 3;
    ctx.globalAlpha = (large ? .08 : .035) + paperFleck(i + 21) * .07;
    sketchStroke(ctx, [[x, height + 1], [x + height * .55, height * .42], [x + height * .96, -2]], edge, 2);
  }
  ctx.fillStyle = edge;
  for (let i = 0; i < width * height / (large ? 11 : 18); i += 1) {
    ctx.globalAlpha = .02 + paperFleck(i + 473) * .13;
    ctx.fillRect(paperFleck(i * 3 + 91) * width, paperFleck(i * 3 + 92) * height, 1.1, .8);
  }
  ctx.restore();
  sketchStroke(ctx, outline, edge, large || prominent ? 2.25 : 1.55);
  ctx.globalAlpha = .55;
  sketchStroke(ctx, [[corner + 3, 5], [width * .44, 4.5], [width - corner - 5, 5.4]], "#fff7e3", 1.4);
  if (prominent) {
    ctx.globalAlpha = .32;
    sketchStroke(ctx, [[7, height - 6], [width * .55, height - 5], [width - 9, height - 6.8]], edge, 1.3);
  }
  if (large) {
    ctx.globalAlpha = .43;
    const inner = outline.map(([x, y]) => [x * (width - 8) / width + 4, y * (height - 8) / height + 4]);
    sketchStroke(ctx, inner, edge, 1.2);
  }
}

class CoordinateBoard {
  constructor(canvas, plot) {
    this.canvas = canvas;
    this.plot = plot;
    this.ctx = canvas.getContext("2d");
    this.impact = null;
    this.enemyImpact = null;
    this.frame = 0;
    this.zoom = 1;
    this.motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.paperLayer = document.createElement("canvas");
    const paper = document.createElement("canvas");
    paper.width = paper.height = 168;
    const tile = paper.getContext("2d");
    const pixels = tile.createImageData(168, 168);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const light = paperFleck(i) > .47;
      pixels.data[i] = light ? 255 : 93;
      pixels.data[i + 1] = light ? 251 : 64;
      pixels.data[i + 2] = light ? 222 : 41;
      pixels.data[i + 3] = 3 + paperFleck(i + 1) * 22;
    }
    tile.putImageData(pixels, 0, 0);
    this.grain = this.ctx.createPattern(paper, "repeat");
    this.resize = new ResizeObserver(() => this.paint());
    this.resize.observe(canvas);
    this.resize.observe(plot);
  }

  position([x, y]) {
    return [this.width / 2 + x * this.dx, this.originY - y * this.dy];
  }

  setZoom(value) {
    this.zoom = Math.max(minZoom, Math.min(maxZoom, value));
    this.paint();
  }

  visiblePath(geometry) {
    if (!geometry.samplesPerUnit) return geometry.path;
    const { samplesPerUnit } = geometry;
    const originX = this.width / 2;
    const left = Math.floor(((this.view.left - originX) / this.dx + waveReach) * samplesPerUnit);
    const right = Math.ceil(((this.view.right - originX) / this.dx + waveReach) * samplesPerUnit);
    return geometry.path.slice(Math.max(0, left), Math.max(0, right + 1));
  }

  pointInView([x, y]) {
    return x >= this.view.left && x <= this.view.right && y >= this.view.top && y <= this.view.bottom;
  }

  edgeEnemy(foe) {
    const [x, y] = this.position(foe.visualAt ?? foe.at);
    const { left, right, top, bottom } = this.view;
    const outsideX = Math.max(left - x, x - right, 0) / this.dx;
    const outsideY = Math.max(top - y, y - bottom, 0) / this.dy;
    const distance = Math.hypot(outsideX, outsideY);
    if (distance > 1.12 || distance === 0) return null;
    const originX = this.width / 2;
    const dx = x - originX;
    const dy = y - this.originY;
    const inset = 24;
    const tx = dx > 0 ? (right - inset - originX) / dx : dx < 0 ? (left + inset - originX) / dx : Infinity;
    const ty = dy > 0 ? (bottom - inset - this.originY) / dy : dy < 0 ? (top + inset - this.originY) / dy : Infinity;
    const t = Math.min(tx, ty);
    const prominence = 1 - distance / 1.12;
    return { x: originX + dx * t, y: this.originY + dy * t, angle: Math.atan2(dy, dx), side: tx < ty ? "vertical" : "horizontal",
      size: 10 + 18 * prominence, opacity: .43 + .49 * prominence, distance };
  }

  drawEdgeEnemies(foes) {
    const placed = [];
    const markers = foes.map(foe => this.edgeEnemy(foe)).filter(Boolean).sort((a, b) => a.distance - b.distance);
    for (const marker of markers) {
      const { angle, size } = marker;
      const onAxis = marker.side === "vertical" ? Math.abs(marker.y - this.originY) < 19 :
        Math.abs(marker.x - this.width / 2) < 19;
      const offsets = onAxis ? [-27, 27, -56, 56, 0] : [0, -30, 30, -58, 58];
      const points = offsets.map(offset => ({
        x: Math.min(this.view.right - 24, Math.max(this.view.left + 24, marker.x + (marker.side === "horizontal" ? offset : 0))),
        y: Math.min(this.view.bottom - 24, Math.max(this.view.top + 24, marker.y + (marker.side === "vertical" ? offset : 0)))
      }));
      const { x, y } = points.find(point => !placed.some(previous =>
        Math.hypot(point.x - previous.x, point.y - previous.y) < (size + previous.size) / 2 + 6)) ?? points[0];
      placed.push({ x, y, size });
      const ctx = this.ctx;
      ctx.save();
      ctx.globalAlpha = marker.opacity;
      this.circle(x, y, size * .55, "#efd0ad");
      this.ring(x, y, size * .55, ink.enemy, 1.4);
      paintSketchIcon(ctx, "foe", x, y, size * .91, ink.enemy);
      ctx.translate(x, y);
      ctx.rotate(angle);
      const reach = size * .56 + 3;
      this.crayon([[reach, -4], [reach + 7, 0], [reach, 4]], ink.enemy, 2);
      ctx.restore();
    }
  }

  line(points, color, width = 1, dash = []) {
    if (!points.length) return;
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  crayon(points, color, width = 2) {
    sketchStroke(this.ctx, points, color, width);
  }

  text(text, x, y, color, size = 11, align = "center") {
    const value = String(text);
    const ctx = this.ctx;
    if (canSketch(value)) {
      const width = sketchTextWidth(value, size);
      paintSketchText(ctx, value, x - (align === "center" ? width / 2 : align === "right" ? width : 0), y, size, color);
      return;
    }
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.font = "700 " + size + "px " + gameFont;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  ring(x, y, radius, color, width = 1.7) {
    const points = Array.from({ length: 37 }, (_, index) => {
      const angle = index * Math.PI / 18;
      const edge = radius + (paperFleck(index % 36 + 31) - .5) * width * 1.65;
      return [x + Math.cos(angle) * edge, y + Math.sin(angle) * edge];
    });
    this.crayon(points, color, width);
  }

  circle(x, y, r, fill, stroke = "") {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }

  diamond(x, y, r, fill, stroke = "") {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  pill(x, y, label, color, width, icon = "", angle = 0, height = 14) {
    const ctx = this.ctx;
    const scale = height / 14;
    ctx.beginPath();
    ctx.roundRect(x - width / 2, y - height / 2, width, height, [4, 3, 4, 2]);
    ctx.fillStyle = "#f6ebcf";
    ctx.fill();
    ctx.strokeStyle = color + "82";
    ctx.lineWidth = 1;
    ctx.stroke();
    if (icon) paintSketchIcon(ctx, icon, x - width / 2 + 7 * scale, y, 11 * scale, color, angle);
    this.text(label, x + (icon ? 4.5 * scale : 0), y + .5, color, 9 * scale);
  }

  update(run, preview) {
    this.run = run;
    this.preview = preview;
    this.paint();
  }

  flash(spell) {
    if (!this.motion) return Promise.resolve();
    const beam = spell.geometries.find(geometry => geometry.form === "line");
    const beamPoints = new Set(beam?.points.map(at => keyAt(...at)));
    if (beam) {
      for (const foe of [...spell.foes, ...spell.shieldTargets]) {
        if (geometryHitsEnemy(beam, foe.at)) beamPoints.add(keyAt(...foe.at));
      }
    }
    const impacts = [...spell.foes.map(foe => foe.at), ...spell.nodeEffects.map(({ node }) => [node.x, node.y]),
      ...spell.shieldTargets.map(foe => foe.at), ...(spell.selfShield || spell.selfDraw || spell.selfMana || spell.recoil ? [this.run.playerAt] : []),
      ...spell.summonHits.map(point => point.at),
      ...spell.summons.map(point => point.at)];
    const targets = [...new Map(impacts.filter(at => !beamPoints.has(keyAt(...at)))
      .map(at => [keyAt(...at), at])).values()];
    const sweepAt = at => beamPoints.has(keyAt(...at)) ? segmentProgress(at, beam.path) * beamSweepTime : 0;
    const blastDelay = point => sweepAt(point.at) + point.depth * 125;
    const hits = spell.hits.map(hit => ({ ...hit,
      sweepDelay: hit.blast ? blastDelay(hit.blast) + 100 : sweepAt(hit.target.at) }));
    const defeated = new Map(hits.filter(hit => hit.defeated).map(hit => [hit.target.id, 280 + hit.batch * hitInterval + hit.sweepDelay]));
    const foes = this.run.activeEnemies();
    const finishing = foes.length > 0 && defeated.size === foes.length;
    const blasts = spell.blasts.flatMap(point => Array.from({ length: point.times }, (_, repeat) =>
      ({ point, delay: blastDelay(point) + repeat * hitInterval })));
    const color = spell.errorDigits ? "#655181" : spell.attacking ? "#93454b" : spell.selfDraw ? ink.draw : spell.selfMana ? ink.mana : ink.block;
    return new Promise(finish => {
      this.impact = { geometries: spell.geometries, hits, blasts, beam, targets, color, defeated, finishing, finish, start: performance.now() };
      this.paint();
    });
  }

  flashAttacks(foes, survives) {
    const attacks = foes.filter(foe => foe.attack);
    if (!this.motion) return Promise.resolve();
    const moves = survives && foes.some(foe => foe.moveDistance);
    const guarded = new Set();
    if (survives) {
      for (const foe of foes.filter(foe => foe.guard)) {
        if (foe.guardAllies) {
          for (const ally of foes) if (ally.id !== foe.id) guarded.add(ally);
        } else guarded.add(foe);
      }
    }
    const moveStart = attacks.length ? enemyAttackTime : guarded.size || !moves ? 300 : 0;
    return new Promise(finish => {
      this.enemyImpact = { attacks, guarded, moves, moveStart, duration: moveStart + (moves ? enemyMoveTime : 0),
        finish, start: performance.now() };
      this.paint();
    });
  }

  clear() {
    this.impact?.finish();
    this.enemyImpact?.finish();
    this.impact = null;
    this.enemyImpact = null;
  }

  backdrop() {
    const { width, height, paperLayer, view } = this;
    const shade = this.run.index === 0 ? 0 : 1 + (this.run.encounter.name.length % 3);
    const key = [this.canvas.width, this.canvas.height, width, height, shade, view.top, view.bottom].join("/");
    if (this.paperKey !== key) {
      this.paperKey = key;
      paperLayer.width = this.canvas.width;
      paperLayer.height = this.canvas.height;
      const ctx = paperLayer.getContext("2d");
      ctx.scale(paperLayer.width / width, paperLayer.height / height);
      const paper = ctx.createLinearGradient(0, 0, width * .14, height);
      paper.addColorStop(0, "#e9d7b7");
      paper.addColorStop(.25, "#f7ebd1");
      paper.addColorStop(.65, "#faf0d8");
      paper.addColorStop(1, "#e9d7b8");
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, width, height);
      const wash = ctx.createRadialGradient(width * .49, height * .38, 12, width * .51, height * .44, Math.max(width * .52, height * .63));
      wash.addColorStop(0, "#fff8e480");
      wash.addColorStop(.63, "#fff8e400");
      wash.addColorStop(1, ["#a4773945", "#48786638", "#855b873e", "#627d9c43"][shade]);
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = this.grain;
      ctx.fillRect(0, 0, width, height);

      const gutter = Math.min(76, Math.max(19, width * .065));
      const bottom = height - 15;
      if (width > 630) {
        sketchStroke(ctx, [[gutter, 0], [gutter - 1, height * .45], [gutter + 1, bottom]], "#a3635746", 1.5);
        sketchStroke(ctx, [[gutter + 4, 0], [gutter + 4, bottom]], "#ba807529", 1.2);
        for (let y = 29; y < height - 18; y += 42) {
          sketchStroke(ctx, [[7, y], [gutter - 12, y + .8]], "#9e76573b", 1.2);
        }
      }
      sketchStroke(ctx, [[9, bottom], [width * .33, bottom - 1.7], [width * .68, bottom + .1], [width - 9, bottom - 1]], "#98765338", 1.5);

      const pad = width < 630 ? 20 : gutter + 18;
      const top = view.top + 15;
      const lower = view.bottom - 14;
      const length = Math.min(44, width * .07);
      for (const [x, y, sx, sy] of [[pad, top, 1, 1], [width - pad, top, -1, 1],
        [pad, lower, 1, -1], [width - pad, lower, -1, -1]]) {
        sketchStroke(ctx, [[x, y + sy * 11], [x + sx, y], [x + sx * length, y + sy * .8]], "#88776c55", 1.3);
        for (let mark = 0; mark < 6; mark += 1) {
          const dx = 6 + mark * 4.5;
          const dy = 3 + paperFleck(mark + x) * 3;
          sketchStroke(ctx, [[x + sx * dx, y + sy * dy], [x + sx * (dx + 3), y + sy * (dy - 3)]], "#93847150", 1.1);
        }
      }
    }
    this.ctx.drawImage(paperLayer, 0, 0, width, height);
  }

  axes(foes) {
    const [originX, originY] = this.position([0, 0]);
    const topLine = this.view.top + 8, bottomLine = this.view.bottom - 8;
    const leftLine = this.view.left + 8, rightLine = this.view.right - 10;
    this.crayon([[leftLine, originY], [rightLine, originY]], "#62547b54", 1.75);
    this.crayon([[originX, bottomLine], [originX, topLine]], "#62547b54", 1.75);
    const axisLabel = "#51445fac";
    const tick = "#7864836d";
    const radius = this.markerRadius();
    const stride = pixels => {
      const minimum = Math.max(1, 34 / pixels);
      const power = 10 ** Math.floor(Math.log10(minimum));
      return power * [1, 2, 5, 10].find(step => step * power >= minimum);
    };
    const stepX = stride(this.dx), stepY = stride(this.dy);
    const formatTick = value => Math.abs(value) >= 1e5 ? value.toExponential(0) : String(value);
    for (let x = -Math.floor((originX - leftLine - 7) / this.dx / stepX) * stepX;
      x * this.dx <= rightLine - originX - 7; x += stepX) {
      if (!x) continue;
      const column = this.position([x, 0])[0];
      if (column < this.view.left + 7 || column > this.view.right - 7) continue;
      this.crayon([[column, originY - 4], [column, originY + 5]], tick, 1.6);
      const occupied = foes.some(foe => foe.at[0] === x && foe.at[1] === 0);
      this.text(formatTick(x), column, originY + (occupied ? radius + 35 : 15), axisLabel);
    }
    for (let y = -Math.floor((bottomLine - originY - 7) / this.dy / stepY) * stepY;
      y * this.dy <= originY - topLine - 7; y += stepY) {
      if (!y) continue;
      const row = this.position([0, y])[1];
      if (row < this.view.top + 6 || row > this.view.bottom - 6) continue;
      this.crayon([[originX - 4, row], [originX + 4, row]], tick, 1.6);
      const occupied = foes.some(foe => foe.at[0] === 0 && foe.at[1] === y);
      this.text(formatTick(y), originX - (occupied ? radius + 10 : 11), row, axisLabel, 11, "right");
    }
    this.circle(originX, originY, 2.2, tick);
    this.text("0", originX - 9, originY + 15, axisLabel, 11, "right");
    this.crayon([[rightLine - 6, originY - 4], [rightLine, originY], [rightLine - 6, originY + 4]], tick, 1.4);
    this.line([[originX - 4, topLine + 6], [originX, topLine], [originX + 4, topLine + 6]], tick);
  }

  forecast() {
    const { geometries, points, coverage } = this.preview;
    const { ctx } = this;
    for (const geometry of geometries) {
      if (geometry.path.length < 2) continue;
      const path = this.visiblePath(geometry).map(point => this.position(point));
      if (geometry.form === "polygon") {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(...path[0]);
        for (const point of path.slice(1)) ctx.lineTo(...point);
        ctx.fillStyle = "#718fb02c";
        ctx.fill("evenodd");
        ctx.clip("evenodd");
        const startX = Math.max(this.view.left, Math.min(...path.map(point => point[0])));
        const endX = Math.min(this.view.right, Math.max(...path.map(point => point[0])));
        const startY = Math.max(this.view.top, Math.min(...path.map(point => point[1])));
        const endY = Math.min(this.view.bottom, Math.max(...path.map(point => point[1])));
        const span = endY - startY;
        for (let x = startX - span; x < endX; x += 13) {
          this.crayon([[x, endY], [x + span, startY]], "#557ba537", 1.65);
        }
        ctx.restore();
      }
      this.crayon(path, geometry.form === "line" ? "#416f9ed8" : "#4a729aa8", geometry.form === "line" ? 2.5 : 4.1);
    }
    const area = geometries.find(geometry => geometry.form === "polygon");
    const areaPoints = new Set(area?.points.map(point => keyAt(...point)));
    const wavePoints = new Set(geometries.filter(geometry => isWave(geometry.form))
      .flatMap(geometry => geometry.points.map(point => keyAt(...point))));
    const beamPoints = new Set(geometries.find(geometry => geometry.form === "line")?.points.map(point => keyAt(...point)));
    const vertices = new Set(geometries.filter(geometry => geometry.form === "line" || geometry.form === "polygon")
      .flatMap(geometry => geometry.path.map(point => keyAt(...point))));
    for (const point of points) {
      const [x, y] = this.position(point);
      if (!this.pointInView([x, y])) continue;
      const radius = Math.max(6, Math.min(16, this.dx * .36, this.dy * .36));
      const key = keyAt(...point);
      const anchor = vertices.has(key);
      const repeats = coverage.get(key);
      if (!anchor && repeats === 1 && beamPoints.has(key)) continue;
      if (anchor || (!areaPoints.has(key) && !wavePoints.has(key))) {
        this.circle(x, y, radius, "#7396b532");
        this.ring(x, y, radius, "#507ca7ac");
      }
      this.diamond(x, y, anchor ? 4.8 : Math.max(1, Math.min(3.2, this.dx / 4)), "#4a759cae");
      if (repeats > 1) this.pill(x + 16, y - 16, "×" + repeats, ink.target, 22);
    }
  }

  effectNotes() {
    const { hits, points, nodeEffects, shapeBlock, geometries, selfShield, shieldAmount, shieldTargets, summons, blasts, issue } = this.preview;
    if (!points.length && !selfShield && !this.preview.selfDraw && !this.preview.selfMana) return;
    const labels = new Map();
    const add = (at, label, icon, color) => {
      const key = keyAt(...at);
      if (!labels.has(key)) labels.set(key, { at, lines: [] });
      labels.get(key).lines.push({ label, icon, color });
    };
    const damage = new Map();
    for (const hit of hits) {
      if (hit.error) continue;
      const previous = damage.get(hit.target.id) ?? { at: hit.target.at, amount: 0, absorbed: 0, count: 0 };
      previous.amount += hit.damage;
      previous.absorbed += hit.absorbed;
      previous.count += 1;
      previous.defeated = hit.defeated;
      damage.set(hit.target.id, previous);
    }
    for (const { at, amount, absorbed, count, defeated } of damage.values()) {
      add(at, String(amount) + (count > 1 ? " · ×" + count : ""), defeated ? "defeat" : "damage", ink.enemy);
      if (absorbed) add(at, "−" + absorbed, "block", ink.block);
    }
    for (const { target, hp, block, attack } of this.preview.errors) {
      add(target.at, target.hp + "→" + hp, "heart", "#655181");
      if (block !== target.block) add(target.at, target.block + "→" + block, "block", ink.block);
      if (attack !== target.attack) add(target.at, target.attack + "→" + attack, "damage", ink.enemy);
    }
    if (this.preview.recoil) add(this.run.playerAt, "−" + (this.preview.selfDamage || this.preview.recoil),
      this.preview.selfDamage ? "heart" : "block", ink.enemy);
    for (const { node, amount } of nodeEffects) {
      if (amount) add([node.x, node.y], "+" + amount, node.type, ink[node.type]);
    }
    const playerBlock = shapeBlock + selfShield;
    if (playerBlock) add(this.run.playerAt, "+" + playerBlock, "block", ink.block);
    for (const foe of shieldTargets) add(foe.at, "+" + shieldAmount, "block", ink.block);
    for (const { point, amount } of this.preview.summonGains) {
      if (amount) add(point.at, "+" + amount, effectIcon(point), ink[point.icon]);
    }
    for (const { type, amount } of this.preview.selfDrawRequests) {
      if (amount) add(this.run.playerAt, "+" + amount, effectIcon({ icon: "draw", drawType: type }), ink.draw);
    }
    if (this.preview.selfMana) add(this.run.playerAt, "+" + this.preview.selfMana, "mana", ink.mana);
    for (const point of blasts) this.drawBlastArea(point, issue ? .28 : .8);
    for (const summon of summons) {
      const damage = summon.icon === "damage";
      if (damage) this.drawBlastArea(summon, issue ? .18 : .42);
      this.drawSummon(summon, issue ? .28 : .53);
      if (!damage) add(summon.at, "+" + summon.amount, effectIcon(summon), ink[summon.icon]);
    }
    if (!shieldAmount && !geometries.some(geometry => geometry.form === "line" || geometry.form === "polygon")) {
      for (const { path: [at] } of geometries.filter(geometry => geometry.form === "point")) {
        if (labels.has(keyAt(...at)) || this.preview.foes.some(foe => keyAt(...foe.at) === keyAt(...at))) continue;
        const [x, y] = this.position(at);
        paintSketchIcon(this.ctx, "miss", x + 13, y - 10, 13, "#806f5c91");
      }
    }

    const ctx = this.ctx;
    const placed = [];
    const radius = this.markerRadius();
    const foes = this.run.activeEnemies();
    const occupied = (point, at) => keyAt(...point) === keyAt(...at);
    const obstacles = foes.map(foe => {
      const [x, y] = this.foeCenter(foe);
      return { x: x - radius - 1, y: y - radius - 17, width: radius * 2 + 2, height: radius * 2 + 40 };
    });
    ctx.save();
    ctx.globalAlpha = issue ? .57 : .87;
    for (const { at, lines } of labels.values()) {
      const [x, y] = this.position(at);
      if (!this.pointInView([x, y])) continue;
      const isFoe = foes.some(foe => occupied(foe.at, at));
      const isPlayer = occupied(this.run.playerAt, at);
      const fontSize = this.width < 620 ? 11 : 13;
      const lineHeight = fontSize + 4;
      ctx.font = "700 " + fontSize + "px " + gameFont;
      const width = Math.max(...lines.map(line => sketchTextWidth(line.label, fontSize))) + fontSize + 17;
      const height = lines.length * lineHeight + 3;
      const side = isFoe || isPlayer ? radius + 11 : 12;
      const offsets = [[side, -height / 2 - 8], [-side - width, -height / 2 - 8],
        [side, 12], [-side - width, 12], [-width / 2, -radius - height - 22], [-width / 2, radius + 26]];
      const candidates = offsets.map(([dx, dy]) => ({
        x: Math.min(this.view.right - width - 2, Math.max(this.view.left + 2, x + dx)), y: y + dy, width, height
      }));
      const areaTop = this.view.top;
      const areaBottom = this.view.bottom;
      const overlaps = (a, b) => a.x < b.x + b.width + 4 && a.x + a.width + 4 > b.x &&
        a.y < b.y + b.height + 4 && a.y + a.height + 4 > b.y;
      const visible = candidates.filter(candidate => candidate.y >= areaTop && candidate.y + height <= areaBottom);
      const available = visible.filter(candidate => !placed.some(previous => overlaps(candidate, previous)));
      const box = available.find(candidate => !obstacles.some(foe => overlaps(candidate, foe))) ??
        available[0] ?? visible[0] ?? candidates[0];
      placed.push(box);
      const edge = lines[0].color;
      const nearX = Math.max(box.x, Math.min(box.x + width, x));
      const nearY = Math.max(box.y, Math.min(box.y + height, y));
      if (Math.hypot(x - nearX, y - nearY) > 15) {
        const length = Math.hypot(x - nearX, y - nearY);
        const reach = Math.min(side - 5, length * .65);
        this.line([[x + (nearX - x) * reach / length, y + (nearY - y) * reach / length], [nearX, nearY]], edge + "9b", 1, [2, 3]);
      }
      ctx.beginPath();
      ctx.roundRect(box.x, box.y, width, height, [7, 3, 6, 4]);
      ctx.fillStyle = "#ffefd8dc";
      ctx.fill();
      ctx.strokeStyle = edge + "83";
      ctx.stroke();
      lines.forEach(({ label, icon, color }, index) => {
        const row = box.y + lineHeight * (index + .5) + 1;
        paintSketchIcon(ctx, icon, box.x + 9, row, fontSize + 3, color);
        this.text(label, box.x + fontSize + 6, row, color, fontSize, "left");
      });
    }
    ctx.restore();
  }

  player() {
    const at = this.run.playerAt;
    const [anchorX, anchorY] = this.position(at);
    const radius = Math.min(32, Math.max(13, this.markerRadius()));
    const x = anchorX;
    const y = anchorY + radius * .86;
    const outline = "#354870";
    const path = vertices => vertices.map(([dx, dy]) => [x + dx * radius, y + dy * radius]);
    const fill = (vertices, color, stroke = outline) => {
      const points = path(vertices);
      points.push(points[0]);
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
      ctx.fillStyle = color;
      ctx.fill();
      this.crayon(points, stroke, 2.15);
    };
    fill([[0, -1.82], [.56, -1.12], [.75, -.10], [.32, -.06], [.02, -.25], [-.56, -.15], [-.78, -.10], [-.48, -1.16]], "#8e9cc6");
    for (let i = 0; i < 5; i += 1) {
      const lineY = -.28 - i * .12;
      this.crayon(path([[-.49 + i * .025, lineY], [.40 + i * .02, lineY - .19]]), "#5263867a", 1.5);
    }
    fill([[-.52, -.94], [-.44, -1.26], [-.08, -1.43], [.29, -1.34], [.44, -1.03], [.18, -.80], [-.28, -.77]], "#f3d9ad");
    this.circle(x - radius * .2, y - radius * 1.10, Math.max(1.2, radius * .065), "#414363");
    this.circle(x + radius * .11, y - radius * 1.11, Math.max(1.2, radius * .065), "#414363");
    fill([[-.43, -.8], [.33, -.77], [.57, -.98], [.41, -.63], [.65, -.50], [.19, -.58], [-.4, -.65]], "#ca806e", "#91535b");
    this.crayon(path([[.75, -.04], [.97, -1.23]]), "#6f503b", 2.4);
    this.crayon(path([[.96, -1.42], [.95, -1.08], [.8, -1.24], [1.11, -1.24]]), "#a56832", 2);
  }

  drawBlastArea(point, opacity, scale = 1) {
    paintBlastCircle(this.ctx, at => this.position(at), point, opacity, scale);
  }

  drawSummon(summon, opacity = 1) {
    const [x, y] = this.position(summon.at);
    const radius = Math.max(11, this.markerRadius() * .77);
    const isBlast = summon.icon === "damage";
    const shared = summon.icon !== "block" && [this.run.playerAt, ...this.run.activeEnemies().map(foe => foe.at)]
      .some(at => keyAt(...at) === keyAt(...summon.at));
    const offsetX = shared ? radius * 2.25 : 0;
    const offsetY = shared ? radius * .75 : 0;
    const color = isBlast ? ink.enemy : ink[summon.icon];
    const body = [[-1, .38], [-.83, -.55], [-.56, -.49], [-.31, -.83], [.32, -.71], [.77, -.94],
      [.94, .19], [.65, .72], [.20, .65], [-.20, .85], [-.70, .68], [-1, .38]]
      .map(([dx, dy]) => [x + dx * radius, y + dy * radius]);
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha *= opacity;
    if (shared) {
      this.crayon([[x, y], [x + offsetX, y + offsetY]], color + "a6", 1.5);
      ctx.translate(offsetX, offsetY);
    }
    ctx.beginPath();
    ctx.moveTo(...body[0]);
    for (const point of body.slice(1)) ctx.lineTo(...point);
    ctx.fillStyle = "#f2eacb";
    ctx.fill();
    this.crayon(body, color, 2.35);
    this.circle(x - radius * .32, y - radius * .36, 1.3, color);
    this.circle(x + radius * .32, y - radius * .38, 1.3, color);
    paintSketchIcon(ctx, effectIcon(summon), x, y + radius * .13, radius * 1.16, color);
    this.pill(x, y - radius - 7, String(summon.charges), color, 17);
    ctx.restore();
  }

  movement(foe) {
    if (!foe.moveDistance) return;
    const [x, y] = this.foeCenter(foe);
    const [nx, ny] = this.position(foe.next);
    const distance = Math.hypot(nx - x, ny - y);
    const ux = (nx - x) / distance;
    const uy = (ny - y) / distance;
    const radius = this.markerRadius();
    const start = [x + ux * radius, y + uy * radius];
    const end = [nx - ux * 7, ny - uy * 7];
    if (distance < 27) return;
    this.line([start, end], ink.move + "9c", 1.35, [4, 5]);
    this.line([[end[0] - ux * 4 + uy * 3, end[1] - uy * 4 - ux * 3], end,
      [end[0] - ux * 4 - uy * 3, end[1] - uy * 4 + ux * 3]], ink.move + "be");
  }

  rangedPath(foe) {
    const [x, y] = this.foeCenter(foe);
    const [tx, ty] = this.position(this.run.playerAt);
    const dx = tx - x, dy = ty - y;
    const distance = Math.hypot(dx, dy);
    const lift = Math.min(84, distance * .33);
    const bend = (dx > 0 ? -1 : 1) * lift / Math.max(1, distance);
    // Bend perpendicular to the chord so vertical shots still trace an arc.
    return Array.from({ length: 41 }, (_, index) => {
      const t = index / 40;
      const offset = 4 * t * (1 - t) * bend;
      return [x + t * dx - offset * dy, y + t * dy + offset * dx];
    });
  }

  enemyActions(foe) {
    this.movement(foe);
    if (foe.role !== "ranged" || !foe.attack) return;
    this.line(this.rangedPath(foe), ink.ranged + "a1", 1.7, [3, 5]);
  }

  foeIntent(foe, x, y) {
    if (!foe.attack && !foe.moveDistance && !foe.guard && !foe.charging) return;
    const distance = formatMoveDistance(foe.moveDistance);
    const height = this.width < 620 ? 19 : 22;
    const attackWidth = foe.attack ? height + 12 + (foe.attack > 9 ? 6 : 0) : 0;
    const moveWidth = foe.moveDistance ? Math.max(height + 10, Math.ceil(height + 3 + sketchTextWidth(distance, 9 * height / 14))) : 0;
    const traitWidth = foe.guard || foe.charging ? height + 12 : 0;
    const gap = 4;
    const width = attackWidth + moveWidth + traitWidth + gap * ([attackWidth, moveWidth, traitWidth].filter(Boolean).length - 1);
    const left = Math.max(this.view.left + 2, Math.min(this.view.right - 2 - width, x - width / 2));
    const row = Math.max(this.view.top + height / 2 + 2, y - this.markerRadius() - height / 2 - 5);
    if (foe.attack) {
      const ranged = foe.role === "ranged";
      this.pill(left + attackWidth / 2, row, foe.attack, ranged ? ink.ranged : ink.enemy, attackWidth, ranged ? "ranged" : "damage", 0, height);
    }
    if (foe.moveDistance) {
      const [fromX, fromY] = this.position(foe.at);
      const [toX, toY] = this.position(foe.next);
      const angle = Math.atan2(toY - fromY, toX - fromX);
      this.pill(left + (attackWidth ? attackWidth + gap : 0) + moveWidth / 2, row, distance, ink.move, moveWidth, "move", angle, height);
    }
    if (traitWidth) this.pill(left + width - traitWidth / 2, row, foe.guard ? "+" + foe.guard : "…",
      foe.guard ? ink.block : ink.ranged, traitWidth, foe.guard ? "block" : "ranged", 0, height);
  }

  markerRadius() {
    return Math.max(9, Math.min(this.dx * .38, this.dy * .38, this.width > 680 ? 34 : 18));
  }

  foeCenter(foe) {
    const at = foe.visualAt ?? foe.at;
    const [anchorX, anchorY] = this.position(at);
    const shared = keyAt(...at) === keyAt(...this.run.playerAt);
    return [anchorX + (shared ? this.markerRadius() * 2.15 + 10 : 0), anchorY];
  }

  foe(foe, focused) {
    const [x, y] = this.foeCenter(foe);
    const radius = this.markerRadius();
    const color = focused ? ink.target : ink.enemy;
    if (keyAt(...foe.at) === keyAt(...this.run.playerAt)) {
      this.line([this.position(foe.at), [x - radius, y]], color + "8c", 1, [3, 3]);
    }
    const shapes = [
      [[-.92, .34], [-.97, -.3], [-.55, -.47], [-.33, -.95], [0, -.66], [.46, -.84], [.72, -.31], [.99, -.08], [.79, .49], [.36, .78], [-.35, .79], [-.92, .34]],
      [[-.9, .46], [-.69, -.36], [0, -1], [.63, -.56], [.96, .34], [.37, .78], [-.36, .86], [-.9, .46]],
      [[-.97, .4], [-.85, -.2], [-.5, -.79], [.03, -.74], [.52, -.97], [.89, -.41], [.76, .58], [.3, .9], [-.35, .66], [-.97, .4]]
    ];
    const style = {
      shell: { outline: [[-1,.4],[-.82,-.3],[-.39,-.79],[.18,-.86],[.66,-.52],[.89,-.13],[1,.33],[.82,.66],[-.82,.66],[-1,.4]], color: "#8caa77", icon: "block" },
      spider: { outline: [[-1,.6],[-.71,-.28],[-.51,.14],[-.37,-.53],[.35,-.68],[.59,.12],[.82,-.3],[1,.54],[.43,.6],[0,.78],[-.52,.57],[-1,.6]], color: "#bd977b" },
      ink: { outline: [[0,-1],[.21,-.48],[.78,-.19],[.89,.39],[.5,.86],[-.53,.81],[-.9,.29],[-.59,-.2],[0,-1]], color: "#a392ba", icon: "mana" },
      moth: { outline: [[0,-.33],[-.73,-.9],[-1,-.14],[-.48,.74],[0,.5],[.52,.78],[.93,-.23],[.69,-.86],[0,-.33]], color: "#e4ba81", icon: "block" }
    }[foe.style];
    const points = (style?.outline ?? shapes[foe.id % shapes.length]).map(([px, py]) => [x + px * radius, y + py * radius]);
    const ctx = this.ctx;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = style?.color ?? ["#da8466ad", "#c853548f", "#d78d55b1"][foe.id % 3];
    ctx.fill();
    ctx.clip();
    for (let i = -4; i <= 4; i += 1) {
      const step = i * radius * .29;
      this.crayon([[x - radius, y + step + radius * .46], [x + radius, y + step - radius * .42]], "#884b4670", 2);
    }
    ctx.restore();
    if (focused) this.crayon(points, "#416f9e69", 6);
    this.crayon(points, focused ? ink.target : "#723c3a", 2.35);
    if (style?.icon) paintSketchIcon(ctx, style.icon, x, y - radius * .46, radius * .61, "#604253");
    this.circle(x - radius * .31, y - radius * .13, Math.max(1.4, radius * .085), "#462f38");
    this.circle(x + radius * .3, y - radius * .19, Math.max(1.4, radius * .085), "#462f38");
    this.crayon([[x - radius * .24, y + radius * .26], [x, y + radius * .12], [x + radius * .27, y + radius * .21]], "#5a3340", 1.8);
    if (foe.maxHp >= 15) this.ring(x, y, radius + 5, color + "72");
    const hpWidth = Math.max(15, Math.min(46, this.dx * .9));
    const barY = y + radius + 7;
    this.line([[x - hpWidth / 2, barY], [x + hpWidth / 2, barY]], "#754b4b35", 4);
    this.line([[x - hpWidth / 2, barY], [x - hpWidth / 2 + hpWidth * (foe.hp / foe.maxHp), barY]], ink.enemy, 2);
    const hpBadge = foe.hp >= 10 ? 34 : 27;
    const shieldBadge = foe.block >= 10 ? 34 : 27;
    this.pill(x - (foe.block ? shieldBadge / 2 + 2 : 0), barY + 10, String(foe.hp), color, hpBadge, "heart");
    if (foe.block) this.pill(x + hpBadge / 2 + 2, barY + 10, String(foe.block), ink.block, shieldBadge, "block");
    if (!this.enemyImpact) this.foeIntent(foe, x, y);
  }

  node(node, occupied) {
    const [cx, cy] = this.position([node.x, node.y]);
    const x = cx + (occupied ? Math.min(18, this.dx * .34) : 0);
    const y = cy - (occupied ? 9 : 0);
    const color = node.used ? "#897e71" : ink[node.type];
    this.circle(x, y, occupied ? 7 : 11, "#f7ecd0ee");
    this.ring(x, y, occupied ? 7 : 11, color + "70", 1.15);
    paintSketchIcon(this.ctx, node.type, x, y, occupied ? 12 : 17, node.used ? "#897e718f" : color);
  }

  enemyEffect() {
    if (!this.enemyImpact) return;
    const { start, duration, finish, attacks, guarded, moves, moveStart } = this.enemyImpact;
    const age = performance.now() - start;
    if (age >= duration) {
      this.enemyImpact = null;
      finish();
      return;
    }
    const [x, y] = this.position(this.run.playerAt);
    const progress = Math.min(1, age / enemyFlightTime);
    for (const foe of age < enemyAttackTime ? attacks : []) {
      if (foe.role === "ranged") {
        const path = this.rangedPath(foe);
        const head = Math.floor(progress * (path.length - 1));
        const trail = path.slice(Math.max(0, head - 10), head + 1);
        this.crayon(trail, ink.ranged + (progress === 1 ? "67" : "c9"), 3.3);
        if (progress < 1) this.diamond(...path[head], 3.5, ink.ranged);
      } else if (age < 260) {
        const direction = this.foeCenter(foe)[0] < x ? -1 : 1;
        const radius = this.markerRadius() * .8;
        this.crayon([[x + direction * radius, y - radius], [x, y], [x - direction * radius, y + radius * .55]],
          ink.enemy + (age < 125 ? "c8" : "74"), 3);
      }
    }
    if (progress === 1 && age < enemyAttackTime && attacks.some(foe => foe.role === "ranged")) {
      this.ring(x, y, 6 + (age - enemyFlightTime) / 9, ink.ranged + "9c", 2);
    }
    if (age < moveStart) {
      const size = this.markerRadius();
      for (const foe of guarded) {
        const [fx, fy] = this.foeCenter(foe);
        this.ring(fx, fy, size + 3 + 7 * age / moveStart, ink.block + "9e", 2);
        paintSketchIcon(this.ctx, "block", fx, fy - size - 9, 17, ink.block);
      }
      if (!attacks.length && !guarded.size && !moves) {
        paintSketchIcon(this.ctx, "turn", x, y - size - 16, 21, ink.target);
      }
    }
    if (!this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; this.paint(); });
  }

  effect() {
    if (!this.impact) return;
    const age = performance.now() - this.impact.start;
    const { beam, hits, blasts, finishing } = this.impact;
    const duration = 610;
    const lastHit = hits.reduce((latest, hit) => Math.max(latest, hit.batch * hitInterval + hit.sweepDelay), 0);
    const lastBlast = blasts.reduce((latest, blast) => Math.max(latest, blast.delay + 100), 0);
    if (age >= Math.max(lastHit, lastBlast) + duration + (finishing ? 160 : 0)) {
      const { finish } = this.impact;
      this.impact = null;
      finish();
      return;
    }
    this.ctx.save();
    if (age < duration) {
      const progress = age / duration;
      this.ctx.save();
      const [sx, sy] = this.position(this.run.playerAt);
      const color = this.impact.color;
      const bursts = this.impact.targets.length ? this.impact.targets :
        this.impact.geometries.filter(geometry => geometry.form !== "line").slice(0, 5).map(geometry =>
          geometry.path[geometry.samplesPerUnit ? (waveReach + 1) * geometry.samplesPerUnit : 0]);
      const launches = beam ? [beam.path[0], ...bursts] : bursts;
      if (age < 185) this.ring(sx, sy, 5 + age * .07, color + "82", 2);
      for (const target of launches) {
        const [tx, ty] = this.position(target);
        const t = Math.min(1, age / 185);
        const arc = p => [sx + (tx - sx) * p, sy + (ty - sy) * p - 23 * Math.sin(Math.PI * p)];
        const stroke = Array.from({ length: 13 }, (_, i) => arc(t * i / 12));
        if (age < 285) this.crayon(stroke, color + (age < 185 ? "a3" : "49"), 3.8);
      }
      for (const geometry of this.impact.geometries) {
        if (age < 185) break;
        if (geometry.form === "line") {
          const [[ax, ay], [bx, by]] = geometry.path;
          const sweep = Math.min(1, (age - 185) / beamSweepTime);
          const tip = [ax + (bx - ax) * sweep, ay + (by - ay) * sweep];
          this.crayon([geometry.path[0], tip].map(at => this.position(at)), color + (progress < .7 ? "ff" : "88"), 3.4);
          if (sweep < 1) this.diamond(...this.position(tip), 3.5, "#f4d598", color);
          continue;
        }
        const path = this.visiblePath(geometry);
        const anchorX = bursts[0]?.[0] ?? 0;
        const center = geometry.samplesPerUnit && path.length ?
          Math.max(0, Math.min(path.length - 1, Math.round((anchorX - path[0][0]) * geometry.samplesPerUnit))) : 0;
        const reach = Math.ceil((age - 185) / 210 * Math.max(center, path.length - center));
        const stroke = path.slice(Math.max(0, center - reach), center + reach + 1);
        if (stroke.length > 1) this.crayon(stroke.map(point => this.position(point)), color + (progress < .61 ? "bf" : "52"), 3.8);
      }
      for (const point of bursts) {
        const [x, y] = this.position(point);
        if (age < 185) continue;
        const burst = (age - 185) / (duration - 185);
        this.ring(x, y, 7 + burst * 24, color + (progress < .65 ? "aa" : "3f"), 1.45);
        for (let stroke = 0; stroke < 8; stroke += 1) {
          const angle = stroke * Math.PI / 4 + .4;
          const inner = 4 + burst * 23;
          const outer = inner + (1 - progress) * (8 + paperFleck(stroke) * 11);
          this.crayon([[x + Math.cos(angle) * inner, y + Math.sin(angle) * inner],
            [x + Math.cos(angle + .18) * outer, y + Math.sin(angle + .18) * outer]],
          progress < .58 ? color : color + "59", 2.3);
        }
      }
      this.ctx.restore();
    }
    for (const { point, delay } of blasts) {
      const progress = (age - 185 - delay) / 325;
      if (progress >= 0 && progress < 1) {
        this.drawBlastArea(point, 1 - progress * .92, Math.min(1, .18 + 2 * progress));
      }
    }
    for (const hit of hits) {
      const progress = (age - 185 - hit.batch * hitInterval - hit.sweepDelay) / (duration - 185);
      if (progress < 0 || progress >= 1) continue;
      const [x, y] = this.position(hit.target.at);
      if (progress < .46) {
        for (let mark = -1; mark <= 1; mark += 1) {
          this.crayon([[x - 12 + mark * 6, y + 9], [x + 10 + mark * 6, y - 13]], "#823843b6", 2.7);
        }
      }
      this.ctx.globalAlpha = 1 - progress;
      this.ctx.save();
      this.ctx.translate(x + (hit.batch % 3 - 1) * 10, y - 24 - progress * 35);
      this.ctx.rotate(-.10);
      const label = hit.error ? "ERROR " + hit.target.hp + "→" + hit.error.hp : "−" + (hit.damage || hit.absorbed);
      this.text(label, 0, 0, hit.error ? "#655181" : hit.damage ? "#883444" : ink.block, hit.error ? 17 : 22);
      this.ctx.restore();
      this.ctx.globalAlpha = 1;
    }
    this.ctx.restore();
    if (!this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; this.paint(); });
  }

  paint() {
    if (!this.run) return;
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    if (!this.width || !this.height) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    const width = Math.round(this.width * ratio);
    const height = Math.round(this.height * ratio);
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    const foes = this.run.activeEnemies();
    const visibleWorld = [[0, 0], ...foes.flatMap(foe => [foe.at, foe.next]),
      ...this.run.summons.map(summon => summon.at),
      ...this.run.nodes.filter(node => !node.used).map(node => [node.x, node.y]),
      ...this.preview.geometries.filter(geometry => !geometry.samplesPerUnit).flatMap(geometry => geometry.path),
      ...(this.enemyImpact?.attacks.map(foe => foe.at) ?? []),
      ...(this.impact?.geometries.filter(geometry => !geometry.samplesPerUnit).flatMap(geometry => geometry.path) ?? [])];
    const extentX = Math.max(5, ...visibleWorld.map(([x]) => Math.abs(x) + .65));
    const extentY = Math.max(3, ...visibleWorld.map(([, y]) => Math.abs(y) + .5));
    const margins = this.width < 620 ? 50 : Math.max(91, this.width * .15);
    const unitX = Math.min(145, (this.width - margins) / 10);
    this.originY = this.plot.offsetTop + this.plot.clientHeight / 2;
    this.dx = unitX * 5 / extentX * this.zoom;
    this.dy = Math.min(unitX * 1.45, (this.plot.clientHeight - 42) / 6) * 3 / extentY * this.zoom;
    this.view = { left: 5, right: this.width - 5, top: this.plot.offsetTop, bottom: this.plot.offsetTop + this.plot.clientHeight };
    const { ctx } = this;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.backdrop();
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.view.left, this.view.top, this.view.right - this.view.left, this.view.bottom - this.view.top);
    ctx.clip();
    const turn = this.enemyImpact;
    const move = turn?.moves ? Math.max(0, Math.min(1, (performance.now() - turn.start - turn.moveStart) / enemyMoveTime)) : 0;
    const sprites = move ? foes.map(foe => ({ ...foe, visualAt: foe.at.map((value, axis) => value + (foe.next[axis] - value) * move) })) : foes;
    const visible = sprites.filter(foe => this.pointInView(this.position(foe.visualAt ?? foe.at)));
    this.axes(visible);
    if (!turn && !this.impact) for (const foe of visible) this.enemyActions(foe);
    this.forecast();
    this.player();
    const focused = new Set([...this.preview.foes, ...this.preview.shieldTargets, ...this.preview.hits.map(hit => hit.target)].map(foe => foe.id));
    for (const foe of visible) {
      const impact = this.impact;
      const fadeAt = impact?.defeated.get(foe.id);
      const opacity = fadeAt === undefined ? 1 : Math.max(0, Math.min(1, 1 - (performance.now() - impact.start - fadeAt) / 215));
      if (opacity <= 0) continue;
      ctx.save();
      ctx.globalAlpha *= opacity;
      this.foe(foe, focused.has(foe.id));
      ctx.restore();
    }
    for (const summon of this.run.summons) this.drawSummon(summon);
    for (const node of this.run.nodes) this.node(node, [...visible, ...this.run.summons].some(entry => keyAt(...entry.at) === keyAt(node.x, node.y)));
    this.effectNotes();
    this.effect();
    this.enemyEffect();
    ctx.restore();
    this.drawEdgeEnemies(sprites);
  }
}
