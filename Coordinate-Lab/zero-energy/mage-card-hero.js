"use strict";

// Palette and outlines follow the turnaround. Poses use a 100-unit figure.
function magePaintHero(ctx, { x, y, scale = 1, pose = "side", face = 1, aimX = 1, aimY = -.25, alpha = 1 } = {}) {
  const ink = "#514650";
  const light = "#b3b6cb";
  const cloth = "#8f95b2";
  const fold = "#686b88";
  const scarf = "#bb7d64";
  const scarfLight = "#d19a7e";
  const scarfFold = "#8e5e55";
  const skin = "#c4a089";
  const boot = "#625361";
  const shape = (points, fill, edge = ink, width = 2.7) => linePaintShape(ctx, points, fill, edge, width);
  const seam = (points, color, width = 1.3) => sketchStroke(ctx, points, color, width);
  const cuff = (reach, rise, closed = false) => {
    shape([[-45,14],[-26,-6],[-7,-8],[8,-5],[reach+1,rise+1],[reach-3,rise+11],[-1,13],[-15,23],[-33,27]], cloth);
    shape([[-42,14],[-25,-4],[-8,-6],[3,-2],[-17,8],[-30,23]], light, null);
    shape([[-22,18],[-1,6],[8,-2],[reach+2,rise+1],[reach-4,rise+10],[-7,16],[-16,23]], fold, null);
    shape([[reach-4,rise+1],[reach+3,rise-2],[reach+9,rise+1],[reach+17,rise+(closed ? 2 : -8)],
      [reach+20,rise+(closed ? 7 : -4)],[reach+12,rise+7],[reach+18,rise+7],[reach+16,rise+11],
      [reach+8,rise+13],[reach+2,rise+12],[reach-5,rise+9]], skin, ink, 2.25);
    seam([[reach+2,rise+1],[reach+8,rise+5],[reach+12,rise+5]], "#9a705f");
  };
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(scale * face, scale);

  if (pose === "hand" || pose === "grip") {
    ctx.rotate(Math.atan2(aimY, Math.max(.12, Math.abs(aimX))));
    cuff(3, 0, pose === "grip");
    // Scarf edge keeps the close-up identifiable when the cloak is off canvas.
    shape([[-46,13],[-38,6],[-31,9],[-36,26],[-46,31]], scarf);
    ctx.restore();
    return;
  }

  const back = pose === "back" || pose === "silhouette";
  const front = pose === "front";
  const dark = pose === "silhouette";
  const surface = dark ? "#55536e" : cloth;
  const upper = dark ? "#74758a" : light;
  const shade = dark ? "#404054" : fold;
  // Foot position and split hem are shared across the turnaround.
  shape([[-17,-23],[-4,-20],[-6,-9],[-6,-1],[-24,0],[-24,-3],[-17,-10]], boot);
  shape([[4,-21],[17,-24],[18,-11],[26,-4],[26,0],[8,0],[7,-10]], boot);
  shape([[-17,-23],[-4,-20],[-7,-14],[-16,-12]], skin, null);
  shape([[5,-21],[16,-23],[17,-16],[9,-12]], skin, null);
  shape([[-13,-67],[12,-68],[23,-52],[28,-24],[35,-13],[8,-24],[2,-17],[-12,-23],[-31,-13],[-25,-38]], surface);
  shape([[-12,-66],[-8,-31],[-30,-15],[-21,-44]], upper, null);
  shape([[12,-65],[9,-39],[31,-16],[19,-43]], shade, null);
  if (!back) {
    shape([[-4,-67],[8,-67],[12,-40],[4,-31],[-6,-39]], "#695b60");
    shape([[-6,-53],[11,-53],[12,-45],[-7,-45]], skin, ink, 1.8);
  } else {
    seam([[1,-62],[1,-41],[7,-24]], "#60607b");
  }
  // Outer side of the hood, including the pointed crown and angular side seam.
  const hood = front
    ? [[-24,-69],[-17,-84],[-18,-92],[-5,-103],[13,-98],[22,-91],[22,-80],[29,-70],[18,-62],[-12,-62]]
    : [[-25,-72],[-17,-84],[-18,-92],[0,-104],[16,-99],[29,-87],[25,-78],[32,-71],[22,-66],[10,-62],[-11,-64]];
  shape(hood, surface);
  shape([[-17,-90],[-1,-101],[16,-97],[25,-87],[13,-82],[-8,-77]], upper, null);
  shape([[-24,-72],[-12,-82],[-3,-86],[-8,-69],[-1,-65],[-11,-65]], shade, null);
  if (back) {
    shape([[-13,-88],[0,-85],[16,-79],[7,-68],[-5,-66]], shade, null);
    seam([[16,-79],[9,-72],[4,-66]], "#515469");
  } else {
    shape([[-3,-80],[12,-87],[23,-77],[22,-69],[12,-65],[1,-68]], "#f1d8aa", null);
    shape([[4,-77],[22,-81],[24,-73],[20,-68],[7,-66]], "#4e414d", ink, 1.4);
    shape([[13,-75],[21,-77],[21,-75],[14,-73]], "#f3ddb2", null);
  }
  // The rust scarf folds and forks in silhouette, with its tail leading out of frame.
  const tail = back ? [[-13,-66],[5,-67],[17,-57],[38,-50],[57,-48],[67,-37],[53,-40],[46,-32],[52,-22],[31,-27],[23,-38],[12,-40],[-2,-53]]
    : [[-14,-68],[-7,-60],[-10,-52],[-30,-41],[-46,-37],[-48,-27],[-57,-31],[-61,-22],[-61,-43],[-46,-53],[-32,-57]];
  shape(tail, dark ? "#7a5c67" : scarf);
  shape(back ? [[11,-58],[39,-49],[58,-48],[63,-42],[50,-42],[32,-44],[19,-49]] : [[-14,-66],[-29,-57],[-45,-51],[-59,-43],[-58,-36],[-39,-46],[-24,-51]], dark ? "#957783" : scarfLight, null);
  shape(back ? [[33,-42],[41,-41],[48,-29],[51,-23],[38,-26],[28,-34]] : [[-45,-45],[-24,-53],[-33,-44],[-44,-40],[-50,-28],[-57,-28]], scarfFold, null);
  shape([[-19,-66],[-9,-62],[19,-67],[24,-58],[17,-52],[24,-45],[6,-47],[-10,-52],[-20,-57]], dark ? "#7a5c67" : scarf);
  seam([[-14,-58],[0,-57],[18,-62]], dark ? "#997787" : scarfLight, 2);
  if (pose === "side" || pose === "front") {
    ctx.save();
    ctx.translate(3, -43);
    ctx.rotate(Math.atan2(aimY, Math.max(.12, Math.abs(aimX))) + .2);
    ctx.translate(20, 3);
    ctx.scale(.67, .67);
    cuff(10, 1);
    ctx.restore();
  } else {
    shape([[-21,-52],[-12,-49],[-15,-35],[-24,-31],[-31,-35]], surface);
    shape([[-25,-36],[-17,-34],[-19,-28],[-23,-26],[-30,-31]], dark ? shade : skin, ink, 1.5);
  }
  ctx.restore();
}

// Place the end of the gesture at the point where the spell or object responds.
function magePaintHeroReach(ctx, x, y, { angle = 0, scale = 1, face = 1, grip = false } = {}) {
  const tipX = 23;
  const tipY = grip ? 7 : -8;
  const dx = (tipX * Math.cos(angle) - tipY * Math.sin(angle)) * scale * face;
  const dy = (tipX * Math.sin(angle) + tipY * Math.cos(angle)) * scale;
  magePaintHero(ctx, { x: x - dx, y: y - dy, scale, face, pose: grip ? "grip" : "hand",
    aimX: Math.cos(angle), aimY: Math.sin(angle) });
}
