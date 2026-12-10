"use strict";

// 主体、构图变体和强调色按牌名或效果选择，沿用场景的纸墨笔触。
const mageCardIllustrations = {
  plus: ["formula", "＋"], minus: ["formula", "−"], steal: ["prism", 2, "#bdd1af"],
  flash: ["comet", 2, "#fff1b0"], twin: ["arrows", 2], trail: ["ray", 1, "#f5a54d"],
  chain: ["comet", 3, "#b6cced"], meteor: ["meteor", 1], condense: ["prism", 1, "#9dd9c1"],
  bolt: ["arrows", 1, "#a0c8dc"], ripple: ["shield", 2], scroll: ["scroll", 1],
  mirror: ["shield", 3, "#ede2cc"], numshield: ["shield", 4, "#a8d5bb"], siphon: ["orbit", 2, "#a5e2c2"],
  shift: ["tiles", 1], times: ["formula", "×"], unink: ["scroll", 2, "#a8cfcc"],
  peek: ["eye", 1], gather: ["prism", 4, "#a7d9bd"], voidstrike: ["blade", 1, "#aa87c2"],
  volley: ["arrows", 3], afterglow: ["sigil", 2, "#fac885"], focus: ["eye", 2, "#f6d690"],
  etch: ["arrows", 1, "#c2d177"], recite: ["ray", 4], hone: ["blade", 2], attune: ["ray", 2, "#a7c6e2"],
  doubleshade: ["blade", 3, "#c1a1d8"], ley: ["eruption", 1], split: ["prism", 3, "#ead9a5"],
  spark: ["sigil", 3, "#fae2a4"], backflow: ["waves", 1], midas: ["coin", 1],
  fate: ["scroll", 3], divide: ["formula", "÷"], equal: ["formula", "＝"],
  usurp: ["crown", 1], ledger: ["book", 1], atlas: ["orbit", 4, "#ecc88e"],
  spring: ["waves", 2, "#abe2c4"], ember: ["flame", 1], inkwall: ["shield", 5],
  duality: ["moon", 2], deft: ["tiles", 2, "#e7bb80"], tide: ["waves", 3, "#a9d3db"],
  zero: ["moon", 3, "#e4ddd0"], reservoir: ["vessel", 1, "#84cfda"], drywell: ["vessel", 2, "#e2b57b"],
  flow: ["scroll", 4], tenlaw: ["formula", "10"], ascend: ["eruption", 2, "#f0cb99"],
  corrode: ["mist", 1, "#b6c875"], resonate: ["orbit", 3, "#9fcdde"],
  finale: ["blade", 4, "#f6cb79"], bulwark: ["shield", 6], infuse: ["vessel", 3],
  allin: ["eruption", 3], skyfall: ["meteor", 4], gemini: ["orbit", 5, "#f8d587"],
  decimal: ["tiles", 3], invert: ["tiles", 4, "#eddd9a"], mold: ["heart", 1],
  unbound: ["sigil", 4], artifice: ["orbit", 6, "#ebc688"], sea: ["waves", 4, "#8ed8cf"],
  reprise: ["sigil", 5], symmetry: ["tiles", 5], mastery: ["book", 2, "#b8d2a0"],
  burst: ["vessel", 4, "#9ae5d7"], grand: ["formula", "∑"]
};

const mageRelicIllustrations = {
  stone: ["prism", 1, "#ef8c79"], prism: ["prism", 3, "#9edac3"],
  quill: ["feather", 1], seven: ["coin", 2], rings: ["orbit", 5], astrolabe: ["orbit", 6],
  abacus: ["tiles", 2], cup: ["vessel", 1, "#acd5db"], scale: ["shield", 3, "#a6cca4"],
  thorns: ["crown", 2], watch: ["sigil", 2], fang: ["blade", 1, "#e9dfc3"],
  belt: ["tiles", 4], phoenix: ["feather", 2, "#ec9270"]
};

const mageArtPalettes = {
  attack: ["#5d303e", "#ad665f", "#f2c48c"],
  skill: ["#2f4c62", "#65899b", "#bedee6"],
  glyph: ["#4f3a22", "#9c7a4c", "#efdcb0"],
  power: ["#463954", "#886d9a", "#e0c7e9"],
  curse: ["#443c48", "#746472", "#d5b9af"],
  relic: ["#60483e", "#9a775b", "#f1cf88"]
};

const mageArtCache = new Map();

const mageCardImageFiles = {
  quake: "quake-reference.jpg",
  realedit: "realedit-reference.jpg",
  ward: "ward-reference.jpg"
};

function mageCardArtHtml(key, def) {
  const image = mageCardImageFiles[key];
  if (image) return `<img class="line-card-art" src="assets/mage-art/${image}" width="800" height="320" alt="" draggable="false">`;
  if (def.art && !mageActionCardArt[key]) {
    const size = def.art === "refill" ? 'width="390" height="260"' : 'width="400" height="228"';
    return `<canvas class="line-card-art" data-spell-art="${def.art}" ${size} aria-hidden="true"></canvas>`;
  }
  return `<canvas class="line-card-art" data-mage-card-art="${key}" width="320" height="140" aria-hidden="true"></canvas>`;
}

const mageCardSettings = {
  comet: "ruins", arrows: "ruins", ray: "ruins", shield: "ruins",
  meteor: "ridge", eruption: "ridge", moon: "ridge", mist: "ridge",
  orbit: "tower", sigil: "tower", eye: "tower", crown: "tower", tiles: "tower",
  formula: "desk", book: "desk", scroll: "desk", coin: "desk",
  waves: "shore", blade: "forge", flame: "forge", prism: "lab", vessel: "lab", heart: "lab"
};

function magePaintCardSetting(ctx, motif, seed, ink, wash, pale) {
  const setting = mageCardSettings[motif];
  const shape = (points, fill, edge) => linePaintShape(ctx, points, fill, edge, 1.6);
  const stroke = (points, color, width = 1.8) => sketchStroke(ctx, points, color, width);
  const stone = ink + "c9";
  const shade = ink + "80";
  const horizon = setting === "desk" || setting === "lab" || setting === "forge" ? 95 : 110;
  const glow = ctx.createRadialGradient(161, 63, 8, 161, 63, 125);
  glow.addColorStop(0, pale + "a0");
  glow.addColorStop(1, pale + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 320, 140);
  shape([[0, horizon+12], [49, horizon+4], [114, horizon-2], [203, horizon], [273, horizon-2],
    [320, horizon+9], [320, 140], [0, 140]], stone);

  if (setting === "ruins" || setting === "tower") {
    const top = setting === "ruins" ? 12 : 1;
    for (const [x, direction] of [[14, 1], [306, -1]]) {
      const point = ([offset, y]) => [x + direction * offset, y];
      shape([[-23, 10], [30, top], [32, 32], [20, 40], [24, 99], [39, 113], [-22, 121]].map(point), stone);
      shape([[3, 41], [15, 41], [18, 98], [5, 102]].map(point), wash + "8d");
      for (const y of [47, 65, 93]) stroke([[-12, y+3], [9, y], [21, y+2]].map(point), shade);
    }
    stroke([[37, 30], [67, 11], [103, 0]], stone, 7);
    stroke([[219, 0], [259, 13], [284, 30]], stone, 7);
    for (const [x, y] of [[66, 106], [244, 115], [277, 121]]) {
      shape([[x-17,y+7],[x-10,y-2],[x+8,y-4],[x+16,y+5],[x+5,y+10]], wash, shade);
    }
  } else if (setting === "ridge" || setting === "shore") {
    const crest = setting === "shore" ? 63 : 33;
    shape([[0, 87], [46, crest], [79, 68], [115, 49], [162, 86], [201, 61], [244, crest+1],
      [281, 69], [320, 40], [320, 104], [0, 105]], wash + "c4", shade);
    shape([[0, 106], [37, 88], [72, 100], [109, 74], [157, 93], [208, 94], [258, 71],
      [301, 86], [320, 81], [320, 140], [0, 140]], stone);
    if (setting === "shore") {
      shape([[0,113],[74,102],[133,107],[213,103],[320,94],[320,140],[0,140]], "#5d8b92");
      for (let i = 0; i < 7; i++) {
        const x = 12 + i * 45, y = 111 + 13 * paperFleck(seed + i);
        stroke([[x, y], [x+15, y-2], [x+30, y]], "#b6ddd48c");
      }
    }
  } else if (setting === "desk" || setting === "lab") {
    shape([[15, 0], [77, 0], [79, 88], [15, 93]], shade, stone);
    shape([[240, 3], [305, 1], [307, 91], [239, 88]], shade, stone);
    stroke([[13, 48], [78, 49]], stone, 5);
    stroke([[240, 41], [306, 40]], stone, 5);
    shape([[0,96],[78,86],[240,86],[320,101],[320,140],[0,140]], "#896753", stone);
    for (const [x, y] of [[18, 114], [198, 126], [240, 97]]) {
      stroke([[x,y],[x+41,y-2],[x+69,y+1]], "#d3ad8866", 2);
    }
    for (const [x, y] of [[48, 88], [274, 89]]) {
      if (setting === "desk") {
        shape([[x-24,y-6],[x+14,y-11],[x+26,y+2],[x-16,y+11]], "#e3cda2", stone);
        stroke([[x-10,y-2],[x+12,y-5],[x+17,y-2]], shade);
      } else {
        shape([[x-15,y],[x-13,y-12],[x-5,y-22],[x-6,y-28],[x+5,y-27],[x+5,y-20],
          [x+15,y-9],[x+13,y+3]], pale, stone);
        stroke([[x-10,y-9],[x,y-7],[x+10,y-10]], wash, 3);
      }
    }
  } else {
    shape([[0,0],[78,0],[87,43],[59,88],[0,101]], "#583f43", stone);
    shape([[262,0],[320,0],[320,113],[271,102],[248,79],[248,42]], "#69494c", stone);
    shape([[17,78],[22,35],[44,30],[56,53],[56,83]], "#bd734b", stone);
    shape([[24,76],[37,46],[40,64],[48,58],[50,78]], "#edac64");
    stroke([[15, 84], [57, 85]], "#d29161", 5);
    shape([[248,110],[302,103],[305,115],[297,122],[263,123]], "#4a4250", stone);
  }
  for (let i = 0; i < 18; i++) {
    const x = paperFleck(seed + i * 13) * 320;
    const y = 19 + paperFleck(seed + i * 7) * 105;
    ctx.fillStyle = i % 3 ? pale + "60" : "#fff1c3bf";
    ctx.fillRect(x, y, 1.4, 1.4);
  }
}

const mageOtherCardMotifs = {
  fog: ["mist", 2, "#ccbbbe"], brand: ["flame", 2, "#e1a17f"], debt: ["scroll", 3, "#d0a788"],
  moth: ["prism", 3, "#b7ba87"], shackle: ["orbit", 2, "#ccb8b9"],
  selfdestruct: ["eruption", 4, "#efa47c"], emperor: ["shield", 6, "#ebd2aa"],
  voidblade: ["blade", 3, "#bfb1d3"], foolgold: ["coin", 2, "#e6c88a"],
  hypnosis: ["eye", 3, "#c6c5dd"], meld: ["flame", 2, "#f0c188"]
};

function magePaintMissingCard(key, { shape, stroke, ellipse, gem, star, ink, wash, pale, accent }) {
  if (key === "fog") {
    shape([[29,111],[66,92],[105,99],[150,73],[207,89],[258,65],[311,78],[319,140],[17,140]], wash + "bd");
    shape([[122,115],[119,82],[130,55],[155,42],[181,58],[197,104],[222,123]], "#514451");
    for (const [x, y, w] of [[48,93,110],[133,105,138],[65,122,173],[193,78,98]]) {
      stroke([[x,y],[x+w*.35,y-8],[x+w*.68,y+4],[x+w,y-4]], accent + "da", 6);
    }
    ellipse(146, 70, 7, 2, pale, null, -.2);
    ellipse(167, 66, 5, 2, pale, null, -.2);
  } else if (key === "brand") {
    shape([[70,108],[91,35],[227,25],[257,94],[232,127],[94,127]], "#8c5e57");
    shape([[89,109],[110,47],[217,38],[238,91],[218,114],[111,117]], "#b68371");
    stroke([[122,55],[127,76],[153,101],[176,81],[201,96],[212,52]], "#5b3541", 15);
    stroke([[122,55],[127,76],[153,101],[176,81],[201,96],[212,52]], "#f5ae77", 5);
    for (const [x,y] of [[126,38],[166,67],[198,38],[226,49]]) star(x,y,6,accent);
  } else if (key === "debt") {
    shape([[63,37],[202,23],[217,49],[244,105],[220,115],[94,126]], "#dfbb96");
    shape([[62,37],[199,23],[209,29],[206,39],[73,54],[60,49]], "#a97268");
    for (const y of [59,72,83,95]) stroke([[100,y],[135,y-6],[187,y-9]], "#754f57", 2.5);
    ellipse(196, 99, 26, 19, "#883b50", ink, -.24);
    stroke([[182,98],[184,88],[193,96],[207,90],[214,98]], "#f0a887", 3);
    for (const [x,y] of [[253,93],[269,104],[248,111]]) ellipse(x,y,12,5,"#bd925e",ink,-.12);
  } else if (key === "moth") {
    gem(174, 105, 36, "#9aa17b");
    for (const dir of [-1, 1]) {
      const wing = points => points.map(([x,y]) => [170+dir*x,y]);
      shape(wing([[0,71],[20,45],[55,30],[82,38],[67,65],[45,73],[57,89],[30,97],[5,86]]), "#b99e8c");
      shape(wing([[11,70],[34,50],[67,41],[52,61],[30,70]]), "#e0cbaa");
      stroke(wing([[8,71],[38,59],[70,44]]), "#785b68", 2.5);
      ellipse(170+dir*43, 60, 9, 6, "#766278", ink, -dir*.2);
      stroke(wing([[3,66],[8,52],[22,43]]), pale, 2);
    }
    ellipse(170,77,8,25,ink,null,.15);
    stroke([[170,91],[168,74],[171,60]], accent, 2.5);
  } else if (key === "shackle") {
    for (let i=0; i<7; i++) {
      const x = 47+i*32, y = 87+(i%2 ? 7 : 0)-i*4;
      ellipse(x,y,22,12,null,ink,-.34);
      ellipse(x,y,21,10,null,i%2 ? accent : "#a99d9e",-.34);
    }
    ellipse(158, 69, 39, 36, null, ink, -.2);
    ellipse(158, 69, 36, 32, null, accent, -.2);
    shape([[145,64],[178,61],[196,83],[180,108],[143,101],[131,78]], "#817583");
    stroke([[143,79],[157,69],[180,71]], pale, 3);
    ellipse(163,86,5,8,ink,null);
  } else if (key === "emperor") {
    shape([[122,38],[145,28],[167,34],[187,28],[205,40],[228,123],[181,112],[140,123],[93,117]], wash + "6e", accent);
    shape([[143,23],[150,32],[166,24],[178,32],[191,21],[187,43],[145,43]], accent);
    stroke([[146,44],[133,71],[149,89],[136,113]], pale + "b9", 3);
    stroke([[186,46],[194,70],[181,92],[197,112]], pale + "b9", 3);
    ellipse(160,105,49,10,null,accent,-.06);
  } else if (key === "selfdestruct") {
    for (const [x,y] of [[69,88],[108,27],[221,30],[265,84],[123,122],[196,111]]) {
      shape([[164,69],[x-7,y+4],[x,y-5],[x+13,y+9]],"#d47c6e");
    }
    gem(160,70,44,accent);
    stroke([[166,27],[148,56],[170,69],[147,93],[157,108]], "#704018", 4);
    star(161,68,22,"#fff1bf");
  } else if (key === "voidblade") {
    shape([[54,111],[108,107],[168,70],[224,26],[277,12],[245,65],[197,107],[123,122]],"#403847",pale);
    stroke([[75,109],[132,99],[189,62],[246,28]], "#d6c0e5", 5);
    stroke([[106,91],[126,116]], ink, 10);
    for (const [x,y] of [[117,63],[195,104],[228,19],[67,85]]) star(x,y,5,accent);
  } else if (key === "foolgold") {
    for (const [x,y] of [[78,102],[233,103],[209,112],[109,111]]) ellipse(x,y,18,7,"#b9935b",ink,-.12);
    ellipse(162,68,50,42,"#c69555",ink,-.08);
    ellipse(158,64,43,37,"#efd092",ink,-.08);
    stroke([[138,73],[148,52],[159,66],[173,48],[180,69],[193,66]],"#8d6451",4);
    stroke([[132,81],[160,90],[187,80]], "#a77b56", 2);
    star(198,38,9,"#fff4d5");
  } else if (key === "hypnosis") {
    ellipse(158,72,84,42,null,accent,-.12);
    ellipse(158,72,63,35,null,accent,.23);
    const spiral = Array.from({length:36}, (_, point) => {
      const a = point * .38, r = 2 + point * 1.13;
      return [158 + Math.cos(a)*r, 72 + Math.sin(a)*r*.74];
    });
    stroke(spiral, pale, 3);
    star(158,72,7,accent);
  } else if (key === "meld") {
    shape([[96,93],[213,90],[243,103],[215,114],[115,114],[84,105]],"#65545a");
    shape([[122,56],[184,46],[223,65],[195,88],[117,85],[103,69]], "#b5755c");
    gem(146, 67, 25, accent);
    gem(187, 67, 22, "#d89972");
    for (const x of [111,139,174,197,222]) star(x,40-(x%13),5,pale);
  } else return false;
  return true;
}

function mageFinishCardTexture(ctx, seed, ink) {
  for (let i = 0; i < 440; i++) {
    ctx.fillStyle = i % 3 ? ink + "34" : "#fff3cc5c";
    ctx.fillRect(320 * paperFleck(seed + i*7), 140 * paperFleck(seed + i*11 + 2), 1 + i % 3, .8);
  }
}

function magePaintSpellStudy(key, { ctx, shape, stroke, ellipse, gem, star, ink, wash, pale }) {
  const light = "#fff0c7";
  const reach = (x, y, angle, scale, face = 1, grip = false) =>
    magePaintHeroReach(ctx, x, y, { angle, scale, face, grip });
  const ray = (points, color = light, width = 4) => {
    stroke(points, ink, width + 4);
    stroke(points, color, width);
  };
  const slip = (x, y, angle, value) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    shape([[-25,-31],[20,-29],[24,-20],[20,28],[-22,31],[-27,23]], "#e8dab5");
    stroke([[-20,-22],[15,-23],[18,-17],[14,20],[-18,23]], wash, 1.2);
    ctx.font = "bold 31px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = ink;
    ctx.fillText(value, 0, 0);
    ctx.restore();
  };
  if (key === "flash") {
    shape([[75,99],[149,78],[226,33],[295,27],[257,63],[173,87],[99,110]], "#e8b184");
    reach(105, 94, -.43, 1.58);
    stroke([[104,94],[178,67],[230,44],[282,37]], light, 4);
    star(281, 37, 19, light);
    slip(192, 103, .27, "✧");
    for (const [x,y] of [[148,42],[233,79],[265,63]]) star(x,y,4,pale);
  } else if (key === "condense") {
    shape([[18,119],[111,65],[161,54],[210,58],[307,14],[268,54],[214,73],[158,73],[45,126]], "#c6d8b0");
    reach(119, 74, -.62, 1.65);
    ray([[120,75],[170,52],[211,58],[274,26]], light, 3);
    gem(187, 74, 28, "#b4d8c0");
    gem(223, 91, 12, "#dbc9a2");
    star(169, 43, 8, light);
  } else if (key === "bolt") {
    shape([[118,85],[191,55],[291,39],[261,66],[143,96]], "#9dbdc9");
    reach(139, 87, -.32, 1.63, 1, true);
    gem(142, 79, 18, "#c4d7c0");
    ray([[150,77],[203,65],[276,44]], light, 4);
    shape([[274,34],[298,35],[277,56],[279,43]], light);
    for (const [x,y] of [[178,47],[260,74],[220,81]]) star(x,y,6,pale);
  } else if (key === "numshield") {
    const rim = [[146,33],[184,19],[246,30],[252,62],[232,102],[199,125],[167,106],[148,69]];
    shape(rim, "#8bb4bba8", "#e8e5c9", 4);
    shape([[184,21],[200,125],[231,100],[251,62],[244,31]], "#a5cfce86", null);
    reach(174, 81, -.28, 1.48);
    gem(177, 76, 16, "#d7e5bd");
    ray([[176,77],[190,59],[204,53],[225,55]], light, 2.6);
    for (const [x,y] of [[245,40],[250,63],[225,98]]) star(x,y,7,light);
  } else if (key === "siphon") {
    ellipse(225, 105, 62, 11, "#355759a0", null);
    for (const [x,y,s] of [[220,92,23],[250,66,16],[281,87,11]]) gem(x,y,s,"#a6d2bc");
    reach(137, 64, .24, 1.58);
    ray([[263,65],[238,39],[206,36],[175,46],[137,61]], "#c9e3bf", 4);
    ray([[222,89],[199,72],[166,74],[139,66]], light, 3);
    slip(96,100,-.24,"✧");
  } else if (key === "backflow") {
    shape([[144,65],[165,28],[219,27],[260,52],[277,104],[228,121],[187,105]], "#8bb9bf9b", "#d6e2c7", 4);
    reach(183, 76, -.24, 1.36);
    ray([[178,74],[214,50],[244,56],[254,72],[232,91],[194,92],[144,83],[86,93]], "#cce9da", 5);
    ray([[244,83],[215,103],[151,100],[106,113]], light, 2.6);
    star(254,72,12,pale);
  } else if (key === "resonate") {
    slip(94, 72, -.35, "+");
    slip(158, 52, -.07, "+");
    slip(222, 63, .27, "+");
    reach(169, 96, -.92, 1.55);
    ray([[99,77],[128,86],[169,96],[200,84],[221,65]], "#d6e4cd", 3);
    stroke([[112,41],[158,27],[203,35]], light, 2);
    star(168, 96, 10, light);
  } else if (key === "infuse" || key === "invert") {
    const exchange = key === "infuse";
    slip(101, 68, -.22, exchange ? "3" : "2");
    slip(227, 68, .22, exchange ? "7" : "9");
    reach(127, 79, -.25, 1.28);
    if (exchange) reach(204, 61, .54, 1.21, -1);
    ray([[127,78],[154,83],[175,81],[200,66],[210,53]], "#a9d9d1", 3.4);
    ray([[213,83],[183,97],[154,98],[126,91]], light, 2.6);
    shape([[192,52],[215,45],[211,67]], light);
    shape([[138,83],[121,90],[137,101]], light);
    if (!exchange) star(164, 44, 13, pale);
  } else if (key === "unink") {
    slip(194, 68, .14, "?");
    reach(174, 64, -.38, 1.59);
    ray([[175,61],[191,50],[209,48],[242,36],[269,30]], "#cde1bf", 3.6);
    for (const [x,y] of [[218,46],[244,41],[260,24],[283,23]]) {
      shape([[x-4,y-7],[x+7,y-3],[x+3,y+6]], pale, null);
    }
  } else if (key === "voidblade") {
    const hilt = [[114,91],[148,110]];
    reach(128, 99, -.38, 1.66, 1, true);
    shape([[136,94],[170,70],[285,16],[247,68],[171,99],[146,105]], "#493b55", "#c3afd3", 3);
    stroke(hilt, ink, 7);
    stroke([[151,93],[201,73],[266,30]], "#e2c4ec", 3);
    for (const [x,y] of [[171,47],[214,94],[274,59]]) star(x,y,5,pale);
  } else {
    return false;
  }
  return true;
}

function magePaintIllustration(canvas, kind, key) {
  const ctx = canvas.getContext("2d");
  const [ink, wash, pale] = mageArtPalettes[kind];
  if (kind !== "relic" && (
    magePaintOperatorCard(ctx, key, ink, wash, pale) ||
    magePaintActionCard(ctx, key, ink, wash, pale) ||
    magePaintNumberCard(ctx, key, ink, wash, pale)
  )) return;
  const design = kind === "relic"
    ? mageExtraRelicIllustrations[key] ?? mageRelicIllustrations[key]
    : mageOtherCardMotifs[key] ?? mageCardIllustrations[key] ?? (mageFlowCardArt[key] ? [mageFlowCardArt[key], 1] : null);
  const [motif, variant, accent = pale] = design ?? ["sigil", 1];
  const seed = [...key].reduce((n, char) => n * 3 + char.charCodeAt(0), 17);
  const shape = (points, fill, edge = ink) => linePaintShape(ctx, points, fill, edge, 2);
  const stroke = (points, color = ink, width = 2) => sketchStroke(ctx, points, color, width);
  const ellipse = (x, y, rx, ry, fill, edge, angle = 0) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke(); }
  };
  const gem = (x, y, s, fill = accent) => {
    shape([[x, y-s], [x+s*.55, y-s*.2], [x+s*.4, y+s*.63], [x, y+s], [x-s*.53, y+s*.23], [x-s*.46, y-s*.44]], fill);
    shape([[x, y-s], [x+s*.05, y+s*.25], [x, y+s], [x-s*.53, y+s*.23]], wash + "99", null);
    stroke([[x, y-s], [x+s*.05, y+s*.25], [x+s*.55, y-s*.2]], "#fff5dc", 1.6);
  };
  const star = (x, y, s, fill = pale) => shape([[x, y-s], [x+s*.22, y-s*.2], [x+s*.77, y], [x+s*.2, y+s*.18],
    [x, y+s], [x-s*.24, y+s*.17], [x-s*.76, y], [x-s*.22, y-s*.2]], fill, null);
  const gradient = ctx.createLinearGradient(12, 12, 317, 137);
  gradient.addColorStop(0, ink);
  gradient.addColorStop(.55, wash);
  gradient.addColorStop(1, ink);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 320, 140);
  if (kind === "relic") {
    ellipse(160, 70, 99, 49, pale + "2c", null, -.14);
    for (let i = 0; i < 8; i++) {
      const x = 8 + i * 43;
      stroke([[x, 140], [x + 67, 0]], ink + "46", 2);
    }
  } else {
    magePaintCardSetting(ctx, motif, seed, ink, wash, pale);
  }
  for (let i = 0; i < 12; i++) {
    const x = 13 + 293 * paperFleck(seed + i * 3);
    const y = 8 + 124 * paperFleck(seed + i * 7 + 40);
    star(x, y, i % 3 === 0 ? 5 : 2);
  }
  const ring = (rx, ry, angle = 0) => ellipse(160, 71, rx, ry, null, pale + "a0", angle);
  const comet = (x, y, s, rocky = false) => {
    shape([[x-s*4.7, y+s*1.44], [x-s*1.2, y-s*.61], [x+s*.17, y-s*.48], [x+s*.55, y], [x-s*.6, y+s*.66]], accent);
    stroke([[x-s*3, y+s*.86], [x-s, y+s*.02], [x, y-s*.14]], "#fff2bc", 3);
    if (rocky) gem(x, y, s, "#c88971");
    else star(x, y, s*.88, "#ffedbd");
  };
  const tools = { ctx, shape, stroke, ellipse, gem, star, ink, wash, pale, accent };
  const painted = kind === "relic" ? magePaintExtraRelic(key, tools)
    : mageFlowCardArt[key] ? (magePaintFlowCard(key, tools), true)
      : magePaintSpellStudy(key, tools) || magePaintMissingCard(key, tools);
  if (painted) {
    mageFinishCardTexture(ctx, seed, ink);
    return;
  }
  if (["comet", "meteor", "ray", "arrows"].includes(motif)) {
    const count = variant;
    for (let i = 0; i < count; i++) {
      const x = count === 1 ? 215 : 218 - i * 19;
      const y = count === 1 ? 66 : 36 + i * Math.min(31, 77 / (count-1));
      if (motif === "comet" || motif === "meteor") comet(x, y, count === 1 ? 27 : 16, motif === "meteor");
      else {
        const tip = motif === "ray" ? x + 47 : x + 17;
        shape([[37+i*9,y+27],[tip-31,y-4],[tip,y-10],[tip-20,y+6],[58+i*11,y+30]], accent);
        stroke([[56+i*11,y+25],[tip-11,y-5]], "#fff0c7", 3);
        if (motif === "arrows") shape([[tip-38,y-10],[tip,y-10],[tip-22,y+15],[tip-21,y-2]], pale);
      }
    }
  } else if (motif === "shield") {
    ring(79, 50, -.12);
    if (variant > 1) ring(99, 58, -.12);
    const x = variant % 2 ? 142 : 173;
    shape([[x-53,34],[x,24],[x+52,35],[x+44,82],[x+21,104],[x,116],[x-25,99],[x-46,77]], accent);
    shape([[x,24],[x+52,35],[x+44,82],[x,116]], wash + "bb", null);
    stroke([[x-42,41],[x,32],[x+39,41]], "#fff3d2", 2.5);
    if (variant > 3) gem(x, 66, 22);
    else star(x, 65, 25, "#fff3d0");
  } else if (motif === "formula") {
    shape([[84,43],[123,31],[161,43],[202,31],[236,44],[230,106],[197,98],[163,112],[124,100],[91,108]], "#eee0b4");
    shape([[91,108],[124,100],[163,112],[197,98],[230,106],[225,114],[164,118],[93,114]], "#b39770");
    stroke([[161,44],[163,109]], wash, 2);
    stroke([[100,58],[123,52],[144,59]], wash);
    stroke([[177,58],[201,51],[222,56]], wash);
    ctx.font = "bold 49px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = ink;
    ctx.fillText(variant, 162, 78);
    star(242, 28, 15, "#f6e598");
  } else if (["coin", "sigil", "eye", "moon"].includes(motif)) {
    const x = motif === "moon" && variant === 2 ? 130 : 160;
    ring(95, 41, -.26);
    ring(79, 51, .24);
    ellipse(x, 70, 44, 44, accent, ink);
    ellipse(x, 70, 35, 35, null, wash);
    if (motif === "coin") {
      ctx.font = "bold 43px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = ink;
      ctx.fillText(variant === 2 ? "7" : "✧", x, 72);
    } else if (motif === "eye") {
      shape([[x-38,69],[x-17,54],[x+7,53],[x+36,68],[x+11,83],[x-11,84]], "#f4e4ae");
      ellipse(x+variant*4, 69, 11, 15, ink);
    } else if (motif === "moon") {
      ellipse(x+15, 57, 32, 32, wash);
      if (variant === 2) ellipse(208, 71, 30, 30, ink, pale);
    } else {
      const points = Array.from({ length: variant + 3 }, (_, i) => {
        const theta = i * Math.PI * 2 / (variant + 3);
        return [x + 29*Math.sin(theta), 70 + 29*Math.cos(theta)];
      });
      shape(points, wash, ink);
      star(x, 70, 20, "#f9e8b9");
    }
  } else if (["prism", "orbit", "tiles"].includes(motif)) {
    ring(103, 40, variant % 2 ? -.23 : .23);
    ring(79, 49, variant % 2 ? .2 : -.2);
    const count = motif === "prism" && variant === 1 ? 1 : variant % 3 + 2;
    for (let i = 0; i < count; i++) {
      const x = 160 + (i-(count-1)/2)*52;
      const y = 65 + (i % 2 ? 11 : -5);
      if (motif === "prism") gem(x, y, count === 1 ? 44 : 29);
      else if (motif === "orbit") {
        ellipse(x, y, 24, 24, i % 2 ? wash : accent, ink);
        ellipse(x, y, 32, 11, null, pale, -.35);
        star(x, y, 15);
      } else {
        shape([[x-23,y-28],[x+21,y-34],[x+26,y+26],[x-19,y+31]], i % 2 ? wash : accent);
        star(x, y, 17, i % 2 ? pale : ink);
      }
    }
  } else if (["scroll", "book", "feather"].includes(motif)) {
    ring(93, 39, -.14);
    const x = variant % 2 ? 144 : 168;
    if (motif === "feather") {
      shape([[83,113],[104,81],[132,54],[169,35],[225,19],[208,56],[183,79],[135,95]], accent);
      stroke([[74,120],[132,83],[210,27]], ink, 4);
    } else {
      shape([[x-58,39],[x-17,30],[x+12,42],[x+81,30],[x+73,98],[x+15,108],[x-44,99]], accent);
      stroke([[x+12,42],[x+15,108]], ink, 3);
      for (let i = 0; i < 4; i++) {
        const y = 53 + i*10;
        stroke([[x-43,y],[x-21,y-2],[x+2,y+4]], wash);
        stroke([[x+24,y+3],[x+40,y-2],[x+60-i*2,y-4]], wash);
      }
      if (motif === "scroll") ellipse(x+60, 92, 13, 13, wash, ink);
      else star(x+89, 45, 16);
    }
  } else if (["blade", "crown", "heart"].includes(motif)) {
    ring(88, 45, -.27);
    if (motif === "blade") {
      const x = variant === 3 ? 128 : 160;
      const sword = offset => {
        shape([[x-60+offset,104],[x+5+offset,40],[x+70+offset,21],[x+37+offset,60],[x-48+offset,112]], accent);
        stroke([[x-56+offset,108],[x+65+offset,24]], "#fff1c7", 2.5);
        stroke([[x-64+offset,86],[x-36+offset,115]], ink, 6);
      };
      sword(0);
      if (variant === 3) sword(52);
      if (variant === 4) star(221, 32, 25);
    } else if (motif === "crown") {
      shape([[93,56],[122,70],[134,44],[159,70],[188,39],[201,70],[229,53],[216,97],[110,99]], accent);
      gem(160, 82, 14);
    } else {
      shape([[160,110],[107,71],[106,46],[127,32],[149,39],[160,51],[178,34],[198,34],[215,53],[211,74]], "#ed9b9f");
      stroke([[102,70],[135,70],[146,54],[163,86],[176,65],[215,65]], "#fff0cd", 3);
    }
  } else {
    ring(94, 43, -.17);
    const x = variant % 2 ? 159 : 178;
    if (motif === "vessel") {
      shape([[x-54,43],[x+53,43],[x+38,88],[x+14,107],[x-14,107],[x-38,88]], accent);
      ellipse(x, 42, 52, 13, wash, ink);
      if (variant !== 2) gem(x, 37, 19 + variant*3);
      stroke([[x-38,116],[x+40,116]], pale, 3);
    } else {
      const rise = motif === "eruption" || motif === "flame" ? 37 : 65;
      for (let i = 0; i < 3; i++) {
        const y = 84 + i*10;
        shape([[34,y+19],[78,y-8],[113,y-4],[x,y-rise+i*7],[x+25,y-18],[269,y-7],[301,y+11],[236,y+4],[x,y+10],[82,y+8]], i === 1 ? accent : wash);
      }
      star(x+3, 36, variant*3+7);
    }
  }
  mageFinishCardTexture(ctx, seed, ink);
}

function mageDrawCardAndRelicArt(root = document) {
  for (const canvas of root.querySelectorAll("canvas[data-mage-card-art]:not([data-painted]), canvas[data-mage-relic-art]:not([data-painted])")) {
    const key = canvas.dataset.mageCardArt ?? canvas.dataset.mageRelicArt;
    const kind = canvas.dataset.mageRelicArt ? "relic" : mageCards[key].type;
    const cacheKey = kind + ":" + key;
    if (!mageArtCache.has(cacheKey)) {
      const art = document.createElement("canvas");
      art.width = canvas.width;
      art.height = canvas.height;
      magePaintIllustration(art, kind, key);
      mageArtCache.set(cacheKey, art);
    }
    canvas.getContext("2d").drawImage(mageArtCache.get(cacheKey), 0, 0);
    canvas.dataset.painted = "true";
  }
}
