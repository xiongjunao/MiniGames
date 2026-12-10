"use strict";

// Each composition gives the casting action and the numeral one point of contact.
const mageNumberCardIllustrations = {
  pry: ["ruins", "#c0ded5", ({ seal, key, arc, shield, reach, star }) => {
    seal(226, 60, "!", 37, true);
    shield(81, 72, 35);
    arc([[78, 85], [138, 100], [205, 68]], .86);
    reach([36, 150], [154, 80], { grip: true, size: 1.24 });
    key(154, 78, -.25, 1.25);
    star(198, 71, 13);
  }],
  reality: ["desk", "#c8ddd2", ({ plate, quill, seal }) => {
    plate(91, 70, "5", -.14);
    plate(144, 68, "7", .07, true);
    quill(209, 55, .62);
    seal(252, 88, "♥", 26);
  }],
  quake: ["ridge", "#f2be85", ({ shape, stroke, plate, star, accent }) => {
    shape([[0, 105], [73, 91], [117, 100], [152, 89], [174, 101], [233, 91], [320, 110], [320, 140], [0, 140]], "#866052");
    stroke([[158, 73], [154, 100], [180, 107], [163, 121], [190, 140]], "#f9dec5", 4);
    plate(72, 82, "4", -.27);
    plate(133, 58, "7", -.14);
    plate(190, 46, "3", .21);
    plate(243, 76, "9", .26);
    star(165, 31, 12, accent);
  }],
  raze: ["ruins", "#edbc9b", ({ seal, plate, slash, strokes, reach, star }) => {
    seal(251, 63, "0", 36);
    plate(176, 75, "7", -.38, true);
    reach([-13, 141], [83, 103], { grip: true, size: 1.38 });
    slash(155, 60, 1);
    star(169, 70, 12);
    strokes([[153, 43], [183, 30], [198, 18]], .8);
  }],
  comp: ["desk", "#c8d5a4", ({ seal, plate, arrow, star }) => {
    seal(159, 63, "10", 40);
    plate(74, 79, "3", -.2);
    plate(245, 79, "7", .18);
    arrow([[93, 48], [127, 28], [161, 23], [204, 27], [226, 47]]);
    star(161, 116, 9);
  }],
  realedit: ["tower", "#e1c2d9", ({ seal, plate, key, star }) => {
    seal(206, 62, "♥", 42);
    plate(99, 78, "8", -.08, true);
    key(156, 58, .16);
    star(234, 31, 10);
  }],
  square: ["lab", "#c1e2aa", ({ plate, arrow, seal, star }) => {
    plate(77, 67, "7", -.16);
    seal(146, 68, "²", 28);
    arrow([[153, 34], [184, 22], [227, 31], [244, 47]]);
    plate(211, 79, "4", -.07);
    plate(261, 82, "9", .13);
    star(147, 106, 8);
  }],
  sum: ["tower", "#d9dea1", ({ seal, plate, arrow, star }) => {
    seal(167, 62, "Σ", 49);
    for (const [x, y, digit, tilt] of [[51, 75, "1", -.24], [89, 105, "2", -.18], [236, 103, "3", .19], [270, 65, "4", .21]]) {
      plate(x, y, digit, tilt);
    }
    arrow([[85, 57], [114, 38], [131, 35]]);
    arrow([[249, 43], [225, 36], [206, 37]]);
    star(173, 121, 9);
  }],
  splice: ["desk", "#d2ded0", ({ plate, arrow, shape, stroke, reach, star }) => {
    shape([[116, 44], [194, 44], [211, 56], [207, 104], [110, 104], [108, 57]], "#9b8370");
    arrow([[44, 64], [82, 51], [117, 51]]);
    arrow([[278, 65], [238, 50], [202, 54]]);
    reach([-8, 138], [118, 83], { grip: true, size: 1.12 });
    reach([330, 138], [202, 83], { grip: true, size: 1.12 });
    plate(143, 76, "4", -.05);
    plate(178, 76, "7", .04);
    stroke([[160, 53], [160, 95]], "#fff0c1", 3);
    star(160, 52, 9);
  }],
  carry: ["tower", "#e5c4b0", ({ plate, arrow, burst, shape, reach, star }) => {
    burst(204, 57, 46, 12);
    shape([[161, 61], [235, 41], [262, 87], [180, 106]], "#b98185");
    plate(61, 65, "7", -.2);
    plate(102, 56, "8", .07);
    arrow([[111, 46], [141, 35], [176, 43]]);
    reach([292, 145], [248, 84], { grip: true, size: 1.15 });
    plate(192, 71, "5", -.18);
    plate(230, 61, "6", -.18);
    star(248, 48, 9);
  }],
  erase: ["desk", "#cbddae", ({ seal, quill, plate, strokes }) => {
    plate(81, 67, "8", -.23, true);
    quill(128, 51, -.7);
    strokes([[105, 83], [131, 91], [165, 83]], 1.3);
    seal(220, 68, "0", 42);
  }],
  embers: ["forge", "#f1c68f", ({ seal, arc, star, slash, hero }) => {
    hero({ x: 56, y: 144, scale: 1.19, pose: "side", aimX: 48, aimY: -22 });
    seal(115, 80, "0", 25);
    for (const [x, y, size] of [[176, 74, 10], [217, 51, 12], [254, 30, 14]]) {
      arc([[132, 85], [x - 45, y + 18], [x, y]], .72);
      star(x, y, size, "#ffddaa");
      slash(x + 3, y + 4, .42);
    }
  }],
  hush: ["ruins", "#e1c9dc", ({ oval, seal, shield, stroke, ink, pale, hero }) => {
    oval(165, 80, 108, 44, null, pale + "a0", -.13);
    oval(165, 80, 89, 37, null, pale + "6e", .12);
    hero({ x: 126, y: 142, scale: 1.13, pose: "side", aimX: 1, aimY: -.16 });
    shield(181, 69, 46);
    seal(181, 69, "0", 21);
    stroke([[198, 112], [238, 103], [265, 86]], ink, 3);
  }],
  pulse: ["ridge", "#dac2df", ({ seal, oval, burst, star, pale }) => {
    burst(159, 69, 61, 16);
    for (const size of [67, 98, 135]) oval(159, 69, size, size * .38, null, pale + "bf", -.12);
    seal(159, 69, "0", 36, true);
    for (const [x, y] of [[40, 71], [64, 98], [260, 31], [275, 62]]) star(x, y, 8);
  }],
  analyze: ["desk", "#b6d3d0", ({ plate, oval, stroke, seal, pale, reach, star }) => {
    seal(75, 58, "♥", 35);
    plate(128, 83, "3", -.09);
    plate(192, 64, "8", .08, true);
    oval(191, 58, 45, 40, pale + "36", pale, -.27);
    stroke([[224, 86], [273, 120]], "#d8bd94", 10);
    stroke([[225, 86], [273, 120]], "#5b4b51", 3);
    reach([318, 155], [254, 106], { grip: true, size: 1.06 });
    star(213, 41, 9);
  }],
  feint: ["ruins", "#f1bd98", ({ seal, slash, key, plate, reach, star }) => {
    seal(229, 67, "!", 41, true);
    plate(215, 96, "6", -.1, true);
    reach([107, 150], [166, 93], { grip: true, size: 1.42 });
    key(165, 94, -.58, .95);
    slash(221, 44, .68);
    star(201, 71, 13);
  }],
  glimpse: ["tower", "#acced1", ({ shape, oval, seal, strokes, ink, pale, hero, arc }) => {
    shape([[147, 68], [175, 39], [228, 31], [276, 46], [307, 67], [279, 94], [230, 103], [178, 94]], "#d5c6a4");
    oval(232, 67, 34, 34, "#7e9c9e", ink, .08);
    seal(232, 68, "♥", 19);
    strokes([[154, 45], [190, 20], [235, 17], [282, 25], [306, 45]], 1);
    hero({ x: 50, y: 191, scale: 1.58, pose: "side", aimX: 54, aimY: -32 });
    arc([[82, 69], [116, 62], [150, 68]], .7);
  }],
  expose: ["ruins", "#b9d8d7", ({ shape, seal, key, arrow, accent, reach, star }) => {
    shape([[124, 125], [79, 78], [57, 39], [91, 19], [128, 68]], "#6e7d87");
    shape([[208, 125], [248, 80], [270, 40], [237, 19], [198, 69]], "#6e7d87");
    seal(95, 67, "♥", 30);
    seal(233, 67, "!", 30);
    arrow([[147, 61], [131, 50], [115, 55]], accent);
    arrow([[184, 61], [197, 51], [213, 56]], accent);
    reach([159, 153], [159, 93], { grip: true, size: 1.44 });
    key(158, 95, -1.53, .94);
    star(168, 54, 11);
  }],
  execute: ["ridge", "#efb794", ({ plate, seal, slash, stroke, star, reach }) => {
    stroke([[32, 119], [284, 119]], "#f1d2a6", 3);
    plate(96, 61, "3", 0);
    plate(146, 70, "7", -.36, true);
    reach([4, 142], [89, 101], { grip: true, size: 1.25 });
    slash(159, 57, 1.01);
    plate(211, 86, "3", 0);
    seal(254, 82, "0", 26);
    star(155, 73, 13);
  }],
  carryup: ["tower", "#c5ded4", ({ shape, plate, arrow, seal, reach, star }) => {
    shape([[52, 120], [124, 120], [124, 101], [174, 101], [174, 82], [217, 82], [217, 62], [282, 62], [282, 140], [52, 140]], "#77777e");
    plate(91, 89, "4", -.1);
    arrow([[110, 64], [134, 49], [158, 43], [177, 31], [207, 21]]);
    reach([152, 145], [217, 65], { size: 1.19 });
    seal(245, 38, "10", 31);
    star(219, 58, 9);
  }],
  tenform: ["desk", "#d1ddd3", ({ shape, seal, plate, quill, stroke, reach }) => {
    shape([[70, 92], [111, 27], [158, 21], [203, 32], [246, 23], [263, 88], [214, 115], [165, 113], [116, 121]], "#dbc6a1");
    stroke([[163, 26], [165, 107]], "#987964", 2);
    plate(134, 73, "1", -.07);
    plate(191, 71, "0", .08);
    seal(234, 54, "✦", 19);
    reach([-2, 141], [87, 77], { grip: true, size: 1.15 });
    quill(92, 63, -.38);
  }],
  surgehit: ["ruins", "#edb390", ({ oval, seal, arrow, star, pale, hero }) => {
    hero({ x: 60, y: 162, scale: 1.35, pose: "side", aimX: 63, aimY: -20 });
    oval(159, 93, 80, 38, null, pale + "bf", -.12);
    seal(130, 88, "10", 28);
    arrow([[145, 86], [178, 68], [216, 49], [267, 16]]);
    arrow([[150, 88], [207, 84], [294, 76]]);
    arrow([[151, 90], [216, 105], [270, 124]]);
    star(151, 88, 12);
  }],
  loopward: ["ruins", "#bddfdb", ({ arrow, shield, seal, pale, hero, star }) => {
    hero({ x: 117, y: 145, scale: 1.37, pose: "side", aimX: 48, aimY: -7 });
    shield(176, 66, 43);
    shield(220, 76, 43);
    seal(210, 75, "0", 21);
    arrow([[125, 83], [111, 54], [139, 26], [188, 17], [241, 26]], pale);
    arrow([[256, 42], [272, 71], [248, 108], [213, 121], [174, 118]], pale);
    star(241, 48, 8);
  }],
  resonant: ["ruins", "#edbd94", ({ seal, star, oval, arc, pale, reach }) => {
    reach([0, 133], [79, 108], { size: 1.6 });
    arc([[74, 110], [109, 93], [163, 71], [222, 39]], 1.26);
    for (const [x, y, size] of [[101, 100, 13], [151, 77, 19], [207, 49, 25]]) {
      oval(x, y, size * 1.25, size * .8, null, pale + "aa", -.25);
      star(x, y, size, "#ffdfa8");
    }
    seal(261, 39, "＋", 20);
  }],
  aimcarry: ["tower", "#cbe2d5", ({ oval, plate, seal, arrow, pale, reach, star }) => {
    plate(60, 49, "1", -.14);
    plate(72, 92, "0", .15);
    oval(176, 69, 66, 52, null, pale + "ba", .1);
    oval(176, 69, 53, 44, null, pale + "67", -.13);
    seal(176, 69, "10", 38);
    arrow([[88, 52], [113, 55], [131, 64]]);
    arrow([[100, 89], [112, 81], [130, 73]]);
    reach([330, 129], [207, 89], { size: 1.36 });
    star(209, 83, 8);
  }],
  bastion: ["forge", "#bfd6cf", ({ shape, shield, seal, plate, stroke, hero }) => {
    hero({ x: 108, y: 150, scale: 1.31, pose: "side", aimX: 59, aimY: -.5 });
    shape([[134, 103], [134, 60], [156, 60], [156, 45], [177, 45], [177, 65], [240, 65], [240, 45], [264, 45], [264, 59], [290, 59], [290, 103], [261, 126], [156, 126]], "#778e91");
    stroke([[144, 102], [172, 119], [259, 119], [281, 104]], "#cae3da", 2);
    shield(217, 73, 35);
    seal(217, 73, "0", 18);
    plate(166, 97, "1", -.1);
    plate(267, 92, "0", .12);
  }],
  reckon: ["ridge", "#f4c893", ({ seal, plate, burst, slash, star, reach }) => {
    burst(181, 70, 66, 15);
    plate(109, 51, "1", -.26);
    plate(264, 89, "0", .26);
    reach([-10, 148], [136, 97], { grip: true, size: 1.4 });
    slash(194, 65, .81);
    seal(184, 65, "Σ", 40, true);
    star(203, 24, 11);
  }],
  tenfold: ["tower", "#e7c6ce", ({ oval, seal, arrow, plate, pale, reach }) => {
    oval(166, 66, 107, 47, null, pale + "bb", -.18);
    reach([55, 159], [134, 83], { size: 1.1 });
    reach([292, -16], [192, 45], { size: 1.11 });
    seal(161, 63, "×2", 45, true);
    plate(66, 69, "1", -.13);
    plate(255, 85, "0", .14);
    arrow([[91, 43], [120, 24], [160, 17], [195, 22], [226, 41]], "#f5ddbc");
  }]
};

function magePaintNumberCard(ctx, key, ink, wash, pale) {
  const entry = mageNumberCardIllustrations[key];
  if (!entry) return false;

  const [setting, accent, compose] = entry;
  const seed = Array.from(key).reduce((n, letter) => n * 3 + letter.charCodeAt(0), 19);
  const settingMotif = { desk: "formula", forge: "blade", ruins: "shield", ridge: "meteor", tower: "orbit", lab: "prism" };
  const shape = (points, fill, edge = ink) => linePaintShape(ctx, points, fill, edge, 1.8);
  const stroke = (points, color = ink, width = 2) => sketchStroke(ctx, points, color, width);
  const hero = (options) => magePaintHero(ctx, options);
  const reach = ([originX, originY], [tipX, tipY], { grip = false, size = 1 } = {}) => {
    const angle = Math.atan2(tipY - originY, tipX - originX);
    const length = Math.hypot(tipX - originX, tipY - originY) / size;
    const shoulder = -length;
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(angle);
    ctx.scale(size, size);
    // Paint the long forearm from the camera edge to the wrist, then the gesture.
    shape([[shoulder,-24],[shoulder*.64,-22],[-31,-13],[-15,-10],[-20,8],[-33,14],[shoulder*.78,23],[shoulder,22]], "#8f95b2", "#514650");
    shape([[shoulder,-20],[shoulder*.64,-19],[-31,-11],[-47,-7],[shoulder*.76,4],[shoulder,3]], "#b3b6cb", null);
    shape([[shoulder,16],[shoulder*.65,9],[-31,4],[-17,-8],[-20,8],[-33,13],[shoulder*.78,21],[shoulder,21]], "#686b88", null);
    stroke([[-20,-9],[-24,3],[-25,11]], "#5e5164", 2.5);
    const fingers = grip
      ? [[-20,-6],[-12,-8],[-7,-11],[-1,-8],[3,-3],[0,2],[-4,2],[-7,-3],[-10,1],[-6,5],[-10,8],[-16,8],[-21,6]]
      : [[-20,-6],[-13,-7],[-10,-13],[-6,-12],[-6,-6],[0,-11],[4,-9],[-2,-3],[5,-4],[7,-1],[0,2],[5,3],[4,5],[-5,5],[-10,9],[-20,7]];
    shape(fingers, "#c4a089", "#514650");
    stroke([[-17,4],[-13,1],[-8,2]], "#946958", 1.5);
    ctx.restore();
  };
  const oval = (x, y, rx, ry, fill, edge, rotation = 0) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (edge) {
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = edge;
      ctx.stroke();
    }
  };
  const symbol = (value, x, y, size, color = ink) => {
    ctx.font = `bold ${size}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(value, x, y + 1);
  };
  const star = (x, y, size, fill = pale) => shape([
    [x, y - size], [x + size * .2, y - size * .2], [x + size * .77, y],
    [x + size * .18, y + size * .2], [x, y + size],
    [x - size * .2, y + size * .2], [x - size * .77, y], [x - size * .2, y - size * .2]
  ], fill, null);
  const plate = (x, y, value, rotation, cracked = false) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    shape([[-21, -12], [-12, -23], [14, -21], [22, -10], [19, 19], [8, 23], [-18, 20]], "#ddd0a8");
    shape([[-18, 9], [18, 12], [19, 19], [8, 23], [-18, 20]], "#998177", ink + "80");
    stroke([[-15, -11], [-8, -18], [13, -16], [18, -8]], pale, 1.6);
    symbol(value, 0, -1, 30);
    if (cracked) stroke([[-17, 12], [-7, 8], [-3, 12], [3, 8], [13, 16]], ink + "be", 1.3);
    ctx.restore();
  };
  const seal = (x, y, value, size, reversed = false) => {
    oval(x, y + 4, size * 1.05, size * 1.02, ink + "8f");
    oval(x, y, size, size, reversed ? ink : accent, ink, -.12);
    oval(x, y - 1, size * .82, size * .84, null, reversed ? pale + "b8" : wash);
    oval(x, y, size * .73, size * .72, null, reversed ? pale + "55" : ink + "55", .12);
    symbol(value, x, y + .5, size * (value.length > 1 ? .96 : 1.23), reversed ? pale : ink);
    star(x - size * .56, y - size * .63, size * .2, pale);
  };
  const arrow = (points, color = pale) => {
    const [x, y] = points.at(-1);
    const [px, py] = points.at(-2);
    const angle = Math.atan2(y - py, x - px);
    const point = (radius, turn) => [x - radius * Math.cos(angle + turn), y - radius * Math.sin(angle + turn)];
    stroke(points, ink + "ac", 4.8);
    stroke(points, color, 2.5);
    shape([[x, y], point(13, .58), point(9, 0), point(13, -.58)], color, ink + "a0");
  };
  const arc = (points, scale) => {
    stroke(points, ink + "90", 6 * scale);
    stroke(points, accent + "d9", 3.5 * scale);
    stroke(points, pale, 1.3 * scale);
  };
  const strokes = (points, width) => {
    stroke(points, pale + "d0", width * 2);
    stroke(points.map(([x, y]) => [x + 5, y + 4]), pale + "76", width);
  };
  const slash = (x, y, scale) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    shape([[-75, 46], [-38, 32], [6, -13], [47, -38], [75, -43],
      [41, -20], [5, 20], [-37, 46]], accent, ink);
    stroke([[-59, 40], [-22, 23], [19, -17], [62, -38]], "#fff0c8", 3);
    stroke([[-56, 51], [-17, 33], [14, 1]], wash, 1.6);
    ctx.restore();
  };
  const shield = (x, y, size) => {
    shape([[x - size, y - size * .67], [x, y - size], [x + size, y - size * .6],
      [x + size * .73, y + size * .47], [x, y + size], [x - size * .68, y + size * .53]], accent);
    shape([[x, y - size], [x + size, y - size * .6], [x + size * .73, y + size * .47], [x, y + size]], wash + "a0", null);
    stroke([[x - size * .71, y - size * .49], [x, y - size * .78], [x + size * .75, y - size * .49]], pale, 2.2);
  };
  const keyShape = (x, y, rotation, scale = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);
    shape([[-15, -16], [1, -16], [10, -7], [10, 3], [43, 3], [43, 13], [32, 13],
      [32, 20], [24, 20], [24, 13], [16, 13], [16, 17], [6, 17], [1, 12], [-13, 12], [-20, 2], [-20, -8]], "#deb483");
    oval(-7, -2, 6.6, 7, ink, pale);
    stroke([[4, 7], [38, 7]], "#f7dbab", 1.8);
    ctx.restore();
  };
  const quill = (x, y, rotation) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    shape([[-33, 10], [-11, -2], [-6, -22], [15, -35], [29, -33], [22, -12], [13, 6], [-7, 14]], "#dec8ac");
    stroke([[-37, 24], [-17, 12], [23, -29]], ink, 2.5);
    for (const [a, b] of [[-12, -1], [-9, -10], [-6, -18]]) stroke([[a, b], [a + 16, b + 2]], wash, 1.1);
    ctx.restore();
  };
  const burst = (x, y, size, spokes) => {
    const points = Array.from({ length: spokes * 2 }, (_, index) => {
      const angle = index * Math.PI / spokes;
      const radius = index % 2 ? size * .55 : size * (.98 + paperFleck(seed + index * 5) * .22);
      return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * .83];
    });
    shape(points, accent + "9e", pale + "80");
  };

  const gradient = ctx.createLinearGradient(10, 9, 318, 139);
  gradient.addColorStop(0, ink);
  gradient.addColorStop(.52, wash);
  gradient.addColorStop(1, ink);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 320, 140);
  magePaintCardSetting(ctx, settingMotif[setting], seed, ink, wash, pale);
  for (let i = 0; i < 10; i++) {
    const x = 10 + 300 * paperFleck(seed + i * 3);
    const y = 6 + 126 * paperFleck(seed + i * 7 + 21);
    star(x, y, i % 3 === 0 ? 3.5 : 1.5, pale + "aa");
  }
  compose({ shape, stroke, oval, plate, seal, arrow, star, slash, shield, key: keyShape, quill, burst, arc, strokes, hero, reach, ink, wash, pale, accent });
  for (let i = 0; i < 410; i++) {
    ctx.fillStyle = i % 3 ? ink + "2f" : "#fff3cc52";
    ctx.fillRect(320 * paperFleck(seed + i * 7), 140 * paperFleck(seed + i * 11 + 2), 1 + i % 3, .8);
  }
  return true;
}
