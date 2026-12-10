"use strict";
/* 奥数法师战斗动画，复用 line-art.js 的手绘笔触。 */

const mageInk = {
  bird: ["#956141", "#ffe5ad"],
  ink: ["#6c527c", "#e9d3ee"],
  shell: ["#8b5644", "#f4dcb4"],
  boss: ["#753d57", "#f4c8d6"],
  ward: ["#42715e", "#dfeec6"],
  sweep: ["#537e92", "#d8eee9"]
};

function mageFxMotion(element, frames, duration, options = {}) {
  return element?.animate(frames, { duration, easing: "ease-out", ...options }).finished.catch(() => {});
}

function mageFxPoseAt(elapsed, releases, lift, power) {
  let wind = 0, reach = 0;
  for (const release of releases) {
    const phase = elapsed - release;
    wind = Math.max(wind, Math.max(0, Math.min(1 + phase / 85, -phase / 18)));
    reach = Math.max(reach, Math.max(0, Math.min(phase / 14 + .3, (105 - phase) / 81)));
  }
  return { wind, reach: reach * power, lift };
}

function mageFxPose(portrait, draw, releases, duration, { lift = 0, power = 1, kind, direction, hold = false, delay = 0 } = {}) {
  if (!(portrait instanceof HTMLCanvasElement)) return;
  return new Promise((resolve, reject) => {
    let start;
    const frame = now => {
      start ??= now;
      const elapsed = now - start - delay;
      if (!portrait.isConnected) return resolve();
      if (elapsed < 0) { requestAnimationFrame(frame); return; }
      try {
        if (elapsed >= duration) {
          const ctx = portrait.getContext("2d");
          ctx.save();
          ctx.resetTransform();
          ctx.clearRect(0, 0, portrait.width, portrait.height);
          ctx.restore();
          draw(portrait, hold ? { kind, direction, progress: 1 } : undefined);
          return resolve();
        }
        draw(portrait, { ...mageFxPoseAt(elapsed, releases, lift, power), kind, direction, progress: elapsed / duration });
        requestAnimationFrame(frame);
      } catch (error) {
        reject(error);
      }
    };
    requestAnimationFrame(frame);
  });
}

function mageFxScene(grid, canvas) {
  const field = canvas.getBoundingClientRect();
  const point = (element, x, y) => {
    const box = element.getBoundingClientRect();
    return { x: box.left + box.width * x - field.left, y: box.top + box.height * y - field.top };
  };
  const cells = [...grid.querySelectorAll(".line-tile")].map(tile => point(tile, .5, .3));
  const actors = new Map([...grid.querySelectorAll("[data-foe-id]")].map(element => {
    const portrait = element.querySelector(".line-portrait");
    return [Number(element.dataset.foeId), { element, portrait, at: point(portrait, .51, .47) }];
  }));
  const portrait = grid.querySelector(".line-player-portrait");
  return { canvas, cells, actors, player: { portrait, at: point(portrait, .53, .48) } };
}

function mageFxRecoil(actor, delay) {
  const portrait = actor?.portrait;
  return Promise.all([
    portrait?.dataset.foeArt ? mageFxPose(portrait, mageDrawFoe, [35], 150, { kind: "hit", delay }) : undefined,
    mageFxMotion(portrait, [
      { transform: "translateX(0)" },
      { transform: "translateX(6px) rotate(5deg)", filter: "brightness(1.25)", offset: .22 },
      { transform: "translateX(-2px) rotate(-2deg)", offset: .58 },
      { transform: "translateX(0)" }
    ], 150, { delay })
  ]);
}

function mageFxLife(actor, kind) {
  if (!actor || actor.defeated) return;
  const defeated = kind === "defeat";
  actor.defeated = defeated;
  mageSound.cue(defeated ? (["shell", "boss"].includes(actor.portrait.dataset.foeArt) ? "crumble" : "paper") : "rebirth");
  return mageFxPose(actor.portrait, mageDrawFoe, [], defeated ? 495 : 420, { kind, hold: defeated });
}

function mageFxDefeats(scene, marks) {
  return Promise.all(marks.filter(mark => mark.defeated).map(mark => mageFxLife(scene.actors.get(mark.id), "defeat")));
}

async function mageFxHits(scene, hits, range = [], tone = "bird", local = false, key) {
  const [ink, pale] = mageInk[tone];
  const counts = new Map();
  const marks = hits.flatMap(hit => {
    const actor = scene.actors.get(hit.id);
    if (!actor || actor.defeated) return [];
    const index = counts.get(hit.id) ?? 0;
    counts.set(hit.id, index + 1);
    return [{ ...hit, actor, at: actor.at, index }];
  });
  const ranged = range.length > 1;
  const pieces = marks.filter(mark => mark.index < 2 || mark.index === counts.get(mark.id) - 1);
  const windup = local ? 0 : 65;
  const travel = local ? 26 : 125;
  const impactTime = mark => windup + travel + Math.min(mark.index, 2) * 55;
  const duration = Math.max(ranged ? 355 : 330, ...pieces.map(mark => impactTime(mark) + 150));
  for (const delay of new Set(pieces.map(impactTime))) {
    mageSound.impact(key, pieces.filter(mark => impactTime(mark) === delay), delay);
  }
  await Promise.all([
    playLineBattleArt(scene.canvas, duration, (ctx, time) => {
      if (ranged) {
        lineSweepArt(ctx, scene.cells[range[0]], scene.cells[range.at(-1)], (time - windup) / 285, tone === "ink");
        if (pieces.some(mark => mark.index)) lineSweepArt(ctx, scene.cells[range[0]], scene.cells[range.at(-1)], (time - windup - 55) / 285, true);
      }
      for (const mark of pieces) {
        const impact = impactTime(mark);
        if (mark.blocked) {
          if (time >= impact && time < impact + 145) lineGlyphArt(ctx, mark.at, (time - impact) / 145, true);
        } else if (ranged || tone === "ink") {
          if (tone === "ink" && !ranged && !local && time >= impact - travel && time < impact) {
            mageFxStroke(ctx, scene.player.at, mark.at, (time - impact + travel) / travel, ink, pale, .55);
          }
          lineInkImpact(ctx, mark.at, (time - impact) / 150, ink, pale);
        } else if (time >= impact - travel) {
          lineNeedleArt(ctx, scene.player.at, mark.at, time - impact + travel, travel);
        }
      }
      if (!ranged && !pieces.length) lineRefillArt(ctx, scene.player.at, time / duration);
    }),
    ...pieces.filter(mark => !mark.blocked && mark.index === counts.get(mark.id) - 1)
      .map(mark => mageFxRecoil(mark.actor, impactTime(mark)))
  ]);
  await mageFxDefeats(scene, marks);
}

function mageFxStroke(ctx, from, to, phase, ink, pale, weight) {
  const x = lineTween(from.x, to.x, phase);
  const y = lineTween(from.y, to.y, phase);
  const tail = Math.max(0, phase - .35);
  const start = [lineTween(from.x, to.x, tail), lineTween(from.y, to.y, tail)];
  const bend = [(start[0] + x) / 2, Math.min(start[1], y) - 14 * weight];
  sketchStroke(ctx, [start, bend, [x, y]], ink, 6 * weight);
  sketchStroke(ctx, [[bend[0], bend[1] - 1], [x, y]], pale, 2 * weight);
}

function mageFxWard(scene, point, kind) {
  return playLineBattleArt(scene.canvas, 270, (ctx, time) => {
    const progress = time / 270;
    if (kind === "charge") {
      const spin = progress * 1.8;
      const radius = 27 - progress * 19;
      for (let i = 0; i < 4; i += 1) {
        const angle = spin + i * Math.PI / 2;
        const x = point.x + Math.cos(angle) * radius;
        const y = point.y + Math.sin(angle) * radius;
        lineArtSpark(ctx, x, y, 5, mageInk.ink[0]);
      }
    } else if (kind === "stun") {
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      paintSketchIcon(ctx, "spell", point.x, point.y - 16 - progress * 14, 25, mageInk.ink[0], -.17);
      ctx.restore();
    } else if (kind === "grow") lineRefillArt(ctx, point, progress);
    else lineGlyphArt(ctx, point, progress, true);
  });
}

function mageFxEnemy(scene, action) {
  const actor = scene.actors.get(action.id);
  if (!actor || actor.defeated) return;
  const origin = actor.at;
  const target = scene.player.at;
  const direction = Math.sign(target.x - origin.x);
  const pose = { kind: action.kind, direction };
  const hex = action.kind === "seal" || action.kind === "curse";
  if (!action.strikes && !hex && action.kind !== "rob") {
    const duration = 270;
    const cue = action.kind === "guard" ? "ward" : action.kind;
    mageSound.cue(cue, 92);
    return Promise.all([
      mageFxPose(actor.portrait, mageDrawFoe, [115], duration, pose),
      mageFxWard(scene, origin, action.kind)
    ]);
  }
  const [ink, pale] = mageInk[action.skin];
  const heavy = action.kind === "stomp" || action.kind === "doom";
  const windup = heavy ? 90 : 70;
  const travel = heavy ? 170 : 120;
  const last = ((action.strikes?.length ?? 1) - 1) * 75;
  const duration = windup + travel + last + 150;
  const releases = Array.from({ length: action.strikes?.length ?? 1 }, (_, index) => windup + index * 75);
  if (hex) mageSound.cue("curse", windup);
  else if (action.kind === "rob") mageSound.cue("rob", windup);
  else {
    const heavyImpact = heavy || action.skin === "shell";
    if (!heavyImpact) mageSound.cue(action.skin === "bird" ? "flap" : "ink", windup);
    action.strikes.forEach((strike, index) => mageSound.cue(
      strike ? (heavyImpact ? "stomp" : "hit") : "shield", windup + travel + index * 75));
  }
  return Promise.all([
    mageFxPose(actor.portrait, mageDrawFoe, releases, duration, pose),
    mageFxMotion(actor.portrait, [
      { transform: "translate(0, 0)" },
      { transform: "translate(" + -direction * 4 + "px, 2px)", offset: .13 },
      { transform: "translate(" + direction * (heavy ? 18 : hex ? 3 : 10) + "px, " + (action.skin === "bird" ? -13 : 2) + "px)", offset: .38 },
      { transform: "translate(0, 0)" }
    ], duration),
    playLineBattleArt(scene.canvas, duration, (ctx, time) => {
      for (let i = 0; i <= last / 75; i += 1) {
        const clock = time - windup - i * 75;
        if (clock < 0) continue;
        if (clock < travel) {
          const progress = clock / travel;
          if (action.kind === "rob") {
            mageFxStroke(ctx, target, origin, progress, ink, pale, .9);
          } else if (hex) {
            mageFxStroke(ctx, origin, target, progress, mageInk.ink[0], mageInk.ink[1], .8);
          } else if (action.kind === "stomp" || action.skin === "shell") {
            const ground = scene.cells[action.pos];
            const left = scene.cells[0];
            const point = { x: lineTween(ground.x, left.x, progress), y: left.y };
            lineInkImpact(ctx, point, .35, ink, pale);
          } else if (action.kind === "doom") {
            mageFxStroke(ctx, { x: target.x + 32, y: 4 }, target, progress, ink, pale, 2);
          } else if (action.skin === "bird" && action.kind !== "seal") {
            const x = lineTween(origin.x, target.x, progress);
            const y = lineTween(origin.y, target.y, progress) - Math.sin(progress * Math.PI) * 25;
            linePaintShape(ctx, [[x, y], [x - direction * 16, y - 4], [x - direction * 10, y + 6]], pale, ink, 1.5);
          } else mageFxStroke(ctx, origin, target, progress, ink, pale, action.skin === "boss" ? 1.65 : .9);
        } else {
          const progress = (clock - travel) / 150;
          if (progress >= 1) continue;
          if (action.kind === "rob") lineRefillArt(ctx, origin, progress);
          else if (hex || action.strikes[i] === 0) lineGlyphArt(ctx, target, progress, !hex);
          else lineInkImpact(ctx, target, progress, ink, pale);
        }
      }
    }),
    action.strikes?.some(Boolean) ? mageFxRecoil(scene.player, windup + travel + last) : undefined
  ]);
}

function mageFxMoves(scene, moves) {
  mageSound.cue(moves.every(move => move.skin === "bird") ? "flap" : "step", 80);
  return Promise.all(moves.map(move => {
    const actor = scene.actors.get(move.id);
    if (!actor || actor.defeated) return;
    const delta = scene.cells[move.next].x - scene.cells[move.pos].x;
    const direction = Math.sign(delta);
    const pose = (progress, y, shape = "") => ({ transform: "translate(" + delta * progress + "px, " + y + "px) " + shape });
    const poses = {
      bird: [pose(.08, -8, "rotate(" + -direction * 5 + "deg)"), pose(.6, -25, "rotate(" + direction * 7 + "deg)")],
      ink: [pose(.15, 2, "scale(1.12, .88)"), pose(.64, -8, "scale(.93, 1.08)"), pose(.93, 2, "scale(1.06, .94)")],
      shell: [pose(.23, -3, "rotate(-3deg)"), pose(.45, 1), pose(.75, -3, "rotate(3deg)")],
      boss: [pose(.17, -5), pose(.7, -10), pose(.94, -6)]
    };
    actor.at.x += delta;
    const duration = move.skin === "shell" ? 280 : 255;
    return Promise.all([
      mageFxMotion(actor.element, [pose(0, 0), ...poses[move.skin], pose(1, 0)],
        duration, { fill: "forwards", easing: "ease-in-out" }),
      mageFxPose(actor.portrait, mageDrawFoe, [65, 155], duration, { kind: "move", direction, power: .55 })
    ]);
  }));
}

async function mageFxTurn(scene, events) {
  for (let index = 0; index < events.length;) {
    const event = events[index++];
    if (event.kind === "hit" || event.kind === "move") {
      const group = [event];
      while (events[index]?.kind === event.kind) group.push(events[index++]);
      if (event.kind === "move") {
        await mageFxMoves(scene, group);
      } else await mageFxHits(scene, group, [], "ink", true);
    } else if (event.kind === "rebirth" || event.kind === "defeat") {
      await mageFxLife(scene.actors.get(event.id), event.kind);
    } else await mageFxEnemy(scene, event);
  }
}

async function mageFxCast(scene, events, plan, gainedBlock) {
  const hits = events.filter(event => event.kind === "hit");
  mageSound.spell(plan.key, 64);
  const lift = plan.key === "meteor" ? 1.5 : gainedBlock ? 1 : .18;
  const pose = mageFxPose(scene.player.portrait, drawLinePlayer, [65], 250, { lift, power: gainedBlock ? .55 : 1 });
  let effect;
  if (plan.key === "seal" && plan.range.length) {
    effect = playLineBattleArt(scene.canvas, 330, (ctx, time) => {
      if (time < 65) return;
      for (const pos of plan.range) lineGlyphArt(ctx, scene.cells[pos], (time - 65) / 265, false);
    });
  } else if (plan.key === "meteor" && plan.range.length) {
    if (hits.length) mageSound.impact(plan.key, hits, 210);
    else mageSound.cue("groundHit", 210);
    effect = Promise.all([
      playLineBattleArt(scene.canvas, 390, (ctx, time) => {
        if (time < 65) return;
        for (const pos of plan.range) {
          const ground = scene.cells[pos];
          const impact = { x: ground.x, y: ground.y - 30 };
          if (time < 210) mageFxStroke(ctx, { x: impact.x + 45, y: 0 }, impact, (time - 65) / 145, "#8b5449", "#f8d29a", 2.1);
          else if (hits.some(hit => hit.pos === pos && hit.blocked)) lineGlyphArt(ctx, impact, (time - 210) / 180, true);
          else lineInkImpact(ctx, impact, (time - 210) / 180, "#8b5449", "#ffe5ad");
        }
      }),
      ...hits.filter((hit, index) => !hit.blocked && hits.findLastIndex(mark => mark.id === hit.id) === index)
        .map(hit => mageFxRecoil(scene.actors.get(hit.id), 210))
    ]).then(() => mageFxDefeats(scene, hits));
  } else if (hits.length || plan.range.length > 1) {
    const tone = plan.key === "echo" || plan.key === "trail" ? "ink" : plan.range.length > 1 ? "sweep" : "bird";
    effect = mageFxHits(scene, hits, plan.range, tone, false, plan.key);
  } else effect = mageFxWard(scene, scene.player.at, gainedBlock ? "guard" : "grow");
  await Promise.all([pose, effect]);
  await mageFxTurn(scene, events.filter(event => event.kind !== "hit"));
}

function mageFxExchange(first, second, dropped) {
  mageSound.cue("swap");
  if (!first || !second) return;
  const fly = (source, target, bend) => {
    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const dx = to.left + (to.width - from.width) / 2 - from.left;
    const dy = to.top + (to.height - from.height) / 2 - from.top;
    const digit = document.createElement("span");
    digit.className = "mage-swap-fleck";
    digit.setAttribute("aria-hidden", "true");
    digit.textContent = source.textContent;
    digit.style.left = from.left + from.width / 2 + "px";
    digit.style.top = from.top + from.height / 2 + "px";
    document.body.append(digit);
    return mageFxMotion(digit, [
      { opacity: 1, transform: "translate(0, 0)" },
      { opacity: 1, transform: "translate(" + (dx * .5 + bend) + "px, " + (dy * .5 - 16) + "px) rotate(" + bend / 2 + "deg)" },
      { opacity: .35, transform: "translate(" + dx + "px, " + dy + "px)" }
    ], 230).finally(() => digit.remove());
  };
  return Promise.all([dropped ? undefined : fly(first, second, 17), fly(second, first, -17)]);
}

function mageCardGhost(card, faceDown = false) {
  const ghost = document.createElement("span");
  ghost.className = "mage-card-fly";
  ghost.setAttribute("aria-hidden", "true");
  ghost.toggleAttribute("data-face-down", faceDown);
  if (!faceDown && card.dataset.cardType) ghost.dataset.cardType = card.dataset.cardType;
  ghost.textContent = faceDown ? "✧" : card.querySelector(".line-card-name")?.textContent ?? "✧";
  document.body.append(ghost);
  return ghost;
}

function mageFxCardFlight(card, from, to, { draw = false, delay = 0 } = {}) {
  if (!card || !from?.width || !to?.width) return;
  const ghost = mageCardGhost(card, draw);
  const x = from.left + from.width / 2;
  const y = from.top + from.height / 2;
  const dx = to.left + to.width / 2 - x;
  const dy = to.top + to.height / 2 - y;
  ghost.style.left = x + "px";
  ghost.style.top = y + "px";
  const frames = [
    { opacity: draw ? .45 : 1, transform: "scale(" + (draw ? .4 : 1) + ") rotate(-8deg)" },
    { opacity: 1, transform: "translate(" + dx * .57 + "px, " + (dy * .53 - 28) + "px) rotate(7deg)", offset: .62 },
    { opacity: 0, transform: "translate(" + dx + "px, " + dy + "px) scale(" + (draw ? 1.25 : .4) + ")" }
  ];
  return mageFxMotion(ghost, frames, draw ? 265 : 235, { delay, fill: "backwards" }).finally(() => ghost.remove());
}

function mageFxHand(events, hand, pile, draw) {
  if (!pile) return;
  if (events.length) mageSound.cue(draw ? "draw" : "discard");
  const anchor = pile.getBoundingClientRect();
  const viewport = hand.getBoundingClientRect();
  if (draw && events.length) {
    const last = hand.querySelector('[data-hand-card="' + events.at(-1).id + '"]');
    const edge = last?.getBoundingClientRect().right;
    if (edge > viewport.right) hand.scrollLeft += edge - viewport.right + 2;
  }
  return Promise.all(events.map(({ id }, index) => {
    const card = hand.querySelector('[data-hand-card="' + id + '"]');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const left = Math.max(viewport.left, Math.min(rect.left, viewport.right - rect.width));
    const box = { left, top: rect.top, width: rect.width, height: rect.height };
    const delay = Math.min(index, 7) * 32;
    if (draw) {
      return Promise.all([
        mageFxCardFlight(card, anchor, box, { draw, delay }),
        mageFxMotion(card, [{ opacity: 0 }, { opacity: 0, offset: .65 }, { opacity: 1 }],
          265, { delay, fill: "backwards" })
      ]);
    }
    return Promise.all([
      mageFxCardFlight(card, box, anchor, { delay }),
      mageFxMotion(card, [{ opacity: 1 }, { opacity: 0, offset: .25 }, { opacity: 0 }],
        235, { delay, fill: "forwards" })
    ]);
  }));
}

function mageFxCarry(button, hand, shares) {
  mageSound.cue("carry");
  if (!button || !shares.length) return;
  button.disabled = true;
  const launchGap = Math.min(86, 580 / Math.max(1, shares.length - 1));
  const flightTime = Math.min(172, Math.max(100, launchGap * 2));
  const endTime = (shares.length - 1) * launchGap + flightTime + 95;
  const cards = new Map();
  const numbers = new Map();
  for (const { id, field } of shares) {
    if (!cards.has(id)) cards.set(id, hand.querySelector('[data-hand-card="' + id + '"]'));
    const key = id + ":" + field;
    if (numbers.has(key)) continue;
    const digits = cards.get(id)?.querySelectorAll('[data-ref^="c:' + key + ':"]') ?? [];
    numbers.set(key, [...new Set([...digits].map(digit => digit.closest(".mage-num")).filter(Boolean))]);
  }

  const source = button.getBoundingClientRect();
  const fromX = source.left + source.width / 2;
  const fromY = source.top + source.height / 2;
  const bolts = new Map();
  let preview = null;
  let launched = 0;
  let landed = 0;

  function reveal(card) {
    if (preview === card) return;
    preview?.removeAttribute("data-carry-preview");
    preview = card;
    if (!card) return;
    card.setAttribute("data-carry-preview", "");
    const handBox = hand.getBoundingClientRect();
    const box = card.getBoundingClientRect();
    const innerLeft = handBox.left + hand.clientLeft;
    const innerRight = innerLeft + hand.clientWidth;
    if (box.right > innerRight) hand.scrollLeft += box.right - innerRight + 2;
    else if (box.left < innerLeft) hand.scrollLeft -= innerLeft - box.left + 2;
  }

  function land(index) {
    const { id, field, total } = shares[index];
    cards.get(id)?.setAttribute("data-boosted", "");
    for (const number of numbers.get(id + ":" + field)) {
      let badge = number.nextElementSibling;
      if (!badge?.matches(".mage-boost")) {
        badge = document.createElement("b");
        badge.className = "mage-boost";
        badge.title = "零能加成，只管这一回合";
        number.after(badge);
      }
      badge.textContent = "+" + total;
      for (const animation of badge.getAnimations?.() ?? []) animation.cancel();
      mageFxMotion(badge, [
        { scale: ".88" },
        { scale: "1.16", boxShadow: "0 0 8px #d6a735", offset: .32 },
        { scale: "1" }
      ], 140);
    }
    bolts.get(index)?.remove();
    bolts.delete(index);
    const remaining = shares.length - index - 1;
    button.textContent = String(remaining);
    button.toggleAttribute("data-charged", remaining > 0);
  }

  function launch(index) {
    const bolt = document.createElement("span");
    bolt.className = "mage-carry-bolt";
    bolt.setAttribute("aria-hidden", "true");
    bolt.textContent = "+" + mageCarryStep;
    bolt.style.left = fromX + "px";
    bolt.style.top = fromY + "px";
    document.body.append(bolt);
    bolts.set(index, bolt);
  }

  function draw(index, bolt, elapsed, viewport) {
    const { id, field } = shares[index];
    const card = cards.get(id);
    if (!card) return;
    const destination = numbers.get(id + ":" + field)[0] ?? card.querySelector(".line-card-name") ?? card;
    const box = destination.getBoundingClientRect();
    const x = Math.max(viewport.left + 12, Math.min(viewport.right - 12, box.left + box.width / 2));
    const y = Math.max(viewport.top + 3, Math.min(viewport.bottom - 3, box.top + box.height / 2));
    const phase = Math.min(1, (elapsed - index * launchGap) / flightTime);
    const arc = Math.sin(phase * Math.PI) * (17 + index % 3 * 5);
    const throwX = (x - fromX) * phase;
    const throwY = (y - fromY) * phase - arc;
    bolt.style.transform = "translate(" + throwX + "px," + throwY + "px) rotate(" + (phase - .5) * 30 + "deg) scale(" + (.62 + Math.sin(phase * Math.PI) * .38) + ")";
    bolt.style.opacity = Math.min(1, .5 + phase * 5, (1 - phase) * 5 + .3);
  }

  return new Promise((resolve, reject) => {
    let start;
    const finish = () => {
      reveal(null);
      for (const bolt of bolts.values()) bolt.remove();
    };
    const frame = now => {
      try {
        if (!button.isConnected) {
          finish();
          return resolve();
        }
        start ??= now;
        const elapsed = now - start;
        while (landed < shares.length && elapsed >= landed * launchGap + flightTime) land(landed++);
        if (landed === shares.length) {
          if (elapsed < endTime) return void requestAnimationFrame(frame);
          finish();
          return resolve();
        }
        reveal(cards.get(shares[landed].id));
        launched = Math.max(launched, landed);
        while (launched < shares.length && elapsed >= launched * launchGap) launch(launched++);
        const viewport = hand.getBoundingClientRect();
        for (const [index, bolt] of bolts) draw(index, bolt, elapsed, viewport);
        requestAnimationFrame(frame);
      } catch (error) {
        finish();
        reject(error);
      }
    };
    requestAnimationFrame(frame);
  });
}
