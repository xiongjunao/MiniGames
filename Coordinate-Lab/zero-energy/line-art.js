"use strict";
const lineArtPalettes = {
  sweep: ["#c5cdd2", "#dcdace", "#efe2bd", "#999d91", "#b8a483"],
  needle: ["#d0b7a9", "#e3c8af", "#f0dbb6", "#a88f86", "#bea389"],
  ward: ["#b9c4af", "#d0d1b6", "#efe1bb", "#9ba58d", "#b9ad89"],
  echo: ["#bfb6c8", "#d5c2c8", "#efdcbd", "#a58fa0", "#bba58e"],
  seal: ["#c8b2b4", "#dec1b5", "#eddbb6", "#a58f89", "#bca187"]
};

function lineArtBackdrop(ctx, palette, distantSilhouette, foreground) {
  const [shade, middle, light, distant, ground] = palette;
  const sky = ctx.createLinearGradient(0, 0, 45, 220);
  sky.addColorStop(0, shade);
  sky.addColorStop(.58, middle);
  sky.addColorStop(1, light);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 400, 228);
  linePaintShape(ctx, [...distantSilhouette, [400, 228], [0, 228]], distant);
  linePaintShape(ctx, [...foreground, [400, 228], [0, 228]], ground);
  sketchStroke(ctx, foreground, light + "76", 1.7);
  for (let index = 0; index < 22; index += 1) {
    const x = paperFleck(index * 5 + 3) * 420 - 10;
    const y = 176 + paperFleck(index * 7 + 31) * 55;
    sketchStroke(ctx, [[x, y], [x + 7 + paperFleck(index) * 24, y - 2]], middle + "93", 1.2);
  }
}

function lineArtBloom(ctx, x, y, radius, color) {
  const glow = ctx.createRadialGradient(x, y, 1, x, y, radius);
  glow.addColorStop(0, color + "b0");
  glow.addColorStop(.49, color + "48");
  glow.addColorStop(1, color + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function lineArtFragments(ctx, x, y, spreadX, spreadY, edge, light, count = 19) {
  for (let index = 0; index < count; index += 1) {
    const dx = (paperFleck(index * 11 + 28) - .5) * spreadX;
    const dy = (paperFleck(index * 5 + 51) - .5) * spreadY;
    const size = 2 + paperFleck(index * 3 + 63) * 7;
    linePaintShape(ctx, [[x + dx, y + dy], [x + dx + size, y + dy - size / 2],
      [x + dx + size * .4, y + dy + size]], index % 3 ? light : edge);
  }
}

function lineArtMask(ctx, x, y, scale, angle, accent) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  linePaintShape(ctx, [[-33, -13], [-22, -39], [4, -53], [22, -35], [31, -11], [42, 13],
    [26, 19], [9, 11], [-8, 21], [-36, 18]], "#49404f", "#252831", 2.5);
  linePaintShape(ctx, [[-21, -16], [-8, -33], [7, -38], [23, -23], [19, -5], [8, 5], [-10, 4]],
    "#ddc6a1", "#4a3f4c", 1.9);
  linePaintShape(ctx, [[-8, -33], [7, -38], [23, -23], [3, -23], [-11, -15]], "#f3dec0");
  sketchStroke(ctx, [[-10, -19], [-4, -14], [0, -19]], accent, 2.8);
  sketchStroke(ctx, [[7, -21], [12, -16], [17, -21]], accent, 2.8);
  ctx.restore();
}

function lineArtArrow(ctx, start, end, fletching, head = true) {
  const [tipX, tipY] = end;
  const dx = tipX - start[0];
  const dy = tipY - start[1];
  const length = Math.hypot(dx, dy);
  const ux = dx / length;
  const uy = dy / length;
  const point = (along, cross) => [tipX + along * ux - cross * uy, tipY + along * uy + cross * ux];
  sketchStroke(ctx, [start, end], "#3f3234", 4.1);
  sketchStroke(ctx, [point(-length + 2, -.9), point(-2, -.9)], "#d9af79", 1.3);
  if (head) linePaintShape(ctx, [end, point(-20, 5), point(-14, 0), point(-20, -5)], "#d8d6bd", "#54464a", 1.4);
  if (fletching) linePaintShape(ctx, [point(-length, 0), point(-length - 4, -7), point(-length + 12, -4),
    point(-length + 16, 0), point(-length + 11, 5), point(-length - 5, 7)], fletching, "#462f38", 1.2);
}

function drawLineSweepScene(ctx, palette) {
  lineArtBackdrop(ctx, palette,
    [[0,119],[57,94],[103,126],[154,98],[181,127],[226,90],[260,125],[302,103],[400,129]],
    [[0,176],[73,168],[150,172],[218,152],[283,151],[340,140],[400,145]]);
  linePaintShape(ctx, [[0,228],[0,111],[34,105],[69,117],[104,142],[133,149],[115,171],[77,182],[44,228]], "#8493b7", "#4d6081", 3);
  linePaintShape(ctx, [[10,164],[28,133],[64,125],[85,142],[115,150],[94,158],[54,153],[35,183]], "#bf7b70", "#87585e", 2);
  linePaintShape(ctx, [[27,104],[36,69],[59,54],[86,66],[106,85],[96,114],[73,130],[47,122]], "#a4adca", "#526384", 3);
  linePaintShape(ctx, [[43,76],[59,54],[86,66],[106,85],[80,84],[64,96],[40,101]], "#bdc3d5");
  linePaintShape(ctx, [[58,94],[80,83],[102,86],[97,108],[78,118],[59,111]], "#f1d7aa", "#6c6780", 1.4);
  linePaintShape(ctx, [[69,93],[103,88],[96,108],[76,112]], "#48333b");
  sketchStroke(ctx, [[85,101],[96,99]], "#ffdea4", 2);
  linePaintShape(ctx, [[93,134],[131,111],[168,129],[158,144],[123,141],[101,154]], "#ab6954", "#51343a", 2.3);
  sketchStroke(ctx, [[154,136],[174,110]], "#cfab86", 5);
  lineArtMask(ctx, 282, 136, .83, .35, "#a87199");
  lineArtMask(ctx, 354, 114, .65, .49, "#a87199");
  lineArtBloom(ctx, 258, 135, 115, "#81cce7");
  linePaintShape(ctx, [[151,157],[209,153],[298,130],[385,91],[369,116],[322,151],[256,176],[204,180]],
    "#4e95b3", "#8bcedc", 2.1);
  linePaintShape(ctx, [[154,156],[219,151],[303,127],[383,92],[347,120],[272,153],[215,164]], "#d1f6ed");
  sketchStroke(ctx, [[159,158],[227,152],[301,129],[382,94]], "#fff9dd", 3.9);
  lineArtFragments(ctx, 314, 136, 115, 82, "#49364f", "#b6eff1");
}

function drawLineNeedleScene(ctx, palette) {
  lineArtBackdrop(ctx, palette,
    [[0,142],[68,111],[95,128],[155,108],[183,121],[225,86],[277,104],[332,83],[400,102]],
    [[0,203],[71,191],[129,202],[209,196],[274,163],[338,165],[400,139]]);
  linePaintShape(ctx, [[286,175],[301,71],[323,55],[342,72],[352,88],[344,167]], "#624657", "#3d3042", 3);
  linePaintShape(ctx, [[305,154],[316,75],[327,73],[329,148]], "#a5685f", "#563946", 1.5);
  lineArtMask(ctx, 318, 108, .83, -.24, "#92546e");
  linePaintShape(ctx, [[0,228],[0,151],[26,144],[66,161],[112,159],[131,169],[111,190],[70,204],[68,228]],
    "#8192b0", "#546382", 3);
  linePaintShape(ctx, [[63,161],[104,131],[134,121],[149,128],[136,140],[158,141],[162,150],[141,159],[133,173],[102,185]],
    "#d19b70", "#5f3944", 2.6);
  sketchStroke(ctx, [[106,149],[134,132],[143,131]], "#f2c590", 2.5);
  lineArtBloom(ctx, 306, 96, 59, "#ffd196");
  linePaintShape(ctx, [[147,155],[228,122],[309,94],[321,91],[302,107],[231,132],[165,155]], "#ffe5ae", "#c69375", 1.7);
  sketchStroke(ctx, [[149,155],[227,126],[308,98]], "#fff6d4", 2.8);
  lineArtSpark(ctx, 303, 100, 15, "#fff2c2");
  lineArtFragments(ctx, 309, 102, 51, 47, "#8a5366", "#f4d2a1", 11);
}

function drawLineWardScene(ctx, palette) {
  lineArtBackdrop(ctx, palette,
    [[0,126],[36,95],[48,119],[94,91],[110,117],[185,103],[230,124],[266,89],[304,109],[366,93],[400,108]],
    [[0,191],[87,173],[141,181],[213,175],[278,160],[338,176],[400,159]]);
  linePaintShape(ctx, [[0,228],[0,181],[22,164],[47,159],[62,176],[108,169],[128,190],[135,228]], "#8497b1", "#546781", 3);
  linePaintShape(ctx, [[25,203],[43,177],[60,174],[70,188],[54,228],[37,228]], "#a3adc1");
  linePaintShape(ctx, [[76,160],[72,130],[87,95],[112,88],[140,107],[156,132],[147,156],[118,167],[109,184]],
    "#8e9cba", "#4b5b7b", 3);
  linePaintShape(ctx, [[85,119],[98,103],[114,98],[137,117],[142,132],[118,123],[97,138]], "#b1bad0");
  linePaintShape(ctx, [[95,141],[116,144],[139,137],[132,151],[145,157],[116,155],[99,161]], "#c68578", "#915c67", 1.5);
  linePaintShape(ctx, [[105,125],[133,120],[145,129],[132,144],[112,148]], "#363439");
  sketchStroke(ctx, [[123,133],[133,131]], "#f0d89d", 2);
  linePaintShape(ctx, [[124,166],[158,141],[178,139],[193,153],[169,168],[151,188],[123,186]],
    "#9d6f59", "#41343d", 3);
  lineArtArrow(ctx, [395, 46], [299, 91], "#ab615a");
  lineArtArrow(ctx, [394, 108], [291, 129], "#ab615a");
  lineArtArrow(ctx, [400, 174], [282, 165], "#ab615a");
  lineArtBloom(ctx, 269, 127, 112, "#f9d88e");
  linePaintShape(ctx, [[147,78],[208,53],[281,64],[302,101],[288,150],[259,183],[227,207],[193,181],[166,144]],
    "#567e75", "#d9b47a", 4.6);
  linePaintShape(ctx, [[158,87],[210,67],[273,75],[290,104],[278,143],[253,171],[227,192],[201,170],[176,138]],
    "#74968a", "#efd598", 3.2);
  linePaintShape(ctx, [[159,88],[208,68],[237,70],[206,119],[182,140],[175,130]], "#aec0a1");
  linePaintShape(ctx, [[237,89],[281,89],[291,104],[279,143],[252,171],[226,193],[226,158]], "#476c69");
  linePaintShape(ctx, [[195,126],[221,110],[245,123],[240,152],[222,167],[204,154]], "#bac7a5", "#f4d99e", 2.6);
  sketchStroke(ctx, [[212,142],[222,132],[234,140]], "#4e756d", 2.8);
  lineArtArrow(ctx, [339, 91], [291, 112], "#c97660");
  lineArtArrow(ctx, [334, 147], [283, 145], null, false);
  lineArtArrow(ctx, [339, 154], [367, 171], "#bf6d5a", false);
  for (const [x, y, size] of [[288,110,12],[281,147,10],[300,124,6]]) {
    lineArtSpark(ctx, x, y, size, "#fff1b9");
  }
  lineArtFragments(ctx, 289, 130, 63, 76, "#a77050", "#f5d99b", 13);
}

function drawLineEchoScene(ctx, palette) {
  lineArtBackdrop(ctx, palette,
    [[0,146],[46,104],[80,113],[119,67],[142,70],[148,122],[190,108],[205,136],[261,95],[293,121],[349,82],[400,111]],
    [[0,209],[79,187],[154,183],[228,170],[326,184],[400,171]]);
  lineArtMask(ctx, 269, 156, 1.52, .08, "#cc88ad");
  lineArtMask(ctx, 114, 170, .78, -.49, "#cc88ad");
  lineArtBloom(ctx, 212, 124, 139, "#d19cde");
  linePaintShape(ctx, [[55,140],[100,98],[162,76],[238,63],[322,64],[369,86],[324,79],[249,87],[177,106],[116,129]],
    "#b182bb", "#cf9bcf", 2);
  linePaintShape(ctx, [[86,127],[150,96],[217,79],[288,70],[356,76],[275,83],[208,101],[156,119]], "#f9d3ed");
  linePaintShape(ctx, [[53,157],[128,163],[213,150],[291,125],[358,97],[328,137],[271,164],[196,183],[124,185]],
    "#a774bd", "#dca5da", 2.3);
  sketchStroke(ctx, [[77,163],[136,171],[211,156],[289,135],[345,106]], "#ffe1f0", 4.1);
  lineArtFragments(ctx, 233, 140, 181, 89, "#553b63", "#efbce1", 18);
}

function drawLineSealScene(ctx, palette) {
  lineArtBackdrop(ctx, palette,
    [[0,144],[65,104],[118,119],[176,81],[212,83],[245,101],[289,91],[400,119]],
    [[0,174],[85,155],[153,155],[228,155],[306,163],[400,170]]);
  linePaintShape(ctx, [[63,228],[89,186],[171,162],[267,151],[344,171],[400,207],[400,228]], "#694956", "#352e3c", 2.5);
  lineArtBloom(ctx, 224, 177, 103, "#f39181");
  linePaintShape(ctx, [[112,192],[187,157],[291,160],[341,190],[265,224],[175,226]], "#964c61", "#f2a581", 2.9);
  linePaintShape(ctx, [[145,193],[200,169],[280,171],[310,192],[255,215],[185,218]], "#624056", "#f9bc8d", 2.1);
  sketchStroke(ctx, [[174,193],[220,180],[270,190],[241,205],[207,200],[223,191],[247,193]], "#ffd6a1", 2.8);
  linePaintShape(ctx, [[318,0],[384,0],[376,95],[334,128],[299,133],[273,116],[291,86]], "#483444", "#3a2738", 3.6);
  linePaintShape(ctx, [[292,87],[309,71],[335,78],[357,96],[348,120],[320,141],[297,156],[267,152],[254,138]], "#a9756c", "#633d50", 2.8);
  linePaintShape(ctx, [[255,137],[283,130],[305,109],[332,101],[348,113],[335,128],[297,156],[268,160]], "#d79b85");
  linePaintShape(ctx, [[0,228],[20,178],[47,161],[92,173],[113,186],[93,209],[62,212],[47,228]], "#8c98b9", "#525e81", 3.1);
  linePaintShape(ctx, [[55,188],[80,167],[124,170],[135,182],[122,191],[88,193],[76,205]], "#d59b7c", "#623745", 2.3);
  for (const [x, y, dx] of [[145, 187, -16], [179, 167, -8], [258, 165, 7], [295, 179, 23]]) {
    sketchStroke(ctx, [[x,y],[x+dx*.6,y-11],[x+dx,y-37]], "#ffce98", 3);
  }
  lineArtFragments(ctx, 227, 169, 174, 82, "#653c55", "#ffcca1", 18);
}

const lineSpellScenes = { sweep: drawLineSweepScene, needle: drawLineNeedleScene, ward: drawLineWardScene,
  echo: drawLineEchoScene, seal: drawLineSealScene };

function drawLineSpell(canvas) {
  if (canvas.dataset.spellArt === "refill") return drawLineRefillCard(canvas);
  const scene = canvas.dataset.spellArt;
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.scale(canvas.width / 400, canvas.height / 228);
  lineSpellScenes[scene](ctx, lineArtPalettes[scene]);
  ctx.fillStyle = "#f4e5c12b";
  ctx.fillRect(0, 0, 400, 228);
  for (let index = 0; index < 1240; index += 1) {
    const x = paperFleck(index * 7 + 2) * 400;
    const y = paperFleck(index * 9 + 2) * 228;
    ctx.fillStyle = index % 4 ? "#241c2922" : "#fff1cc43";
    ctx.fillRect(x, y, .4 + paperFleck(index * 3) * 1.9, .85);
  }
  ctx.restore();
  canvas.dataset.painted = "true";
}

function lineCardPaper(ctx, colors, horizon) {
  const [sky, light, hills, ground] = colors;
  const wash = ctx.createLinearGradient(0, 0, 20, 226);
  wash.addColorStop(0, sky);
  wash.addColorStop(.72, light);
  wash.addColorStop(1, ground);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 390, 260);
  ctx.fillStyle = "#fff3d768";
  ctx.beginPath();
  ctx.arc(284, 52, 32, 0, Math.PI * 2);
  ctx.fill();
  linePaintShape(ctx, [[0,horizon],[44,horizon-25],[95,horizon-73],[136,horizon-38],
    [177,horizon-55],[232,horizon-19],[283,horizon-42],[334,horizon-72],[390,horizon-37],[390,260],[0,260]], hills + "80");
  linePaintShape(ctx, [[0,horizon+26],[67,horizon+17],[116,horizon+25],[217,horizon+12],
    [292,horizon+20],[390,horizon+7],[390,260],[0,260]], ground);
  sketchStroke(ctx, [[0,horizon+26],[67,horizon+17],[116,horizon+25],[217,horizon+12],
    [292,horizon+20],[390,horizon+7]], light, 2.5);
  for (let index = 0; index < 30; index += 1) {
    const x = paperFleck(index * 4 + 3) * 390;
    const y = horizon + 28 + paperFleck(index * 9 + 2) * (232 - horizon);
    sketchStroke(ctx, [[x, y], [x + 7 + paperFleck(index) * 15, y - 2]], index % 4 ? light + "68" : "#55423b54", 1.3);
  }
}

function lineCardGlow(ctx, x, y, radius, color) {
  const bloom = ctx.createRadialGradient(x, y, 1, x, y, radius);
  bloom.addColorStop(0, color + "d0");
  bloom.addColorStop(.45, color + "69");
  bloom.addColorStop(1, color + "00");
  ctx.fillStyle = bloom;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function lineCardShadow(ctx, x, y, size) {
  ctx.fillStyle = "#372d3738";
  ctx.beginPath();
  ctx.ellipse(x, y, size, size * .16, -.07, 0, Math.PI * 2);
  ctx.fill();
}

function lineCardTraveler(ctx, x, y, scale, wand) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const edge = "#373f60";
  lineCardShadow(ctx, -5, 67, 51);
  linePaintShape(ctx, [[-35,25],[-43,58],[-49,65],[-21,62],[-3,72],[18,57],[24,31],[12,17],[-21,17]], "#617a9d", edge, 3.3);
  linePaintShape(ctx, [[-36,28],[-27,52],[-23,63],[-47,65],[-41,50]], "#475b7b");
  sketchStroke(ctx, [[-18,34],[-12,51],[-3,59]], "#b1c3cb", 2.5);
  linePaintShape(ctx, [[-34,7],[-31,-18],[-12,-40],[6,-34],[25,-15],[29,5],[12,25],[-12,29]], "#8da3c4", edge, 3.5);
  linePaintShape(ctx, [[-29,-17],[-12,-40],[7,-34],[18,-22],[-5,-24],[-18,-10],[-28,-2]], "#bcc7d7");
  linePaintShape(ctx, [[-10,-6],[4,-17],[20,-14],[25,-7],[21,9],[7,16],[-7,8]], "#f0cca0", edge, 2.3);
  linePaintShape(ctx, [[1,-8],[21,-12],[22,-3],[16,6],[6,7]], "#393441");
  sketchStroke(ctx, [[12,-1],[19,-3]], "#ffe6ab", 2.8);
  linePaintShape(ctx, [[-15,14],[2,18],[22,10],[19,21],[0,27],[-22,23],[-36,33],[-31,18]], "#bb6757", "#723d49", 2.5);
  if (wand) {
    linePaintShape(ctx, [[3,29],[18,25],[44,9],[54,12],[56,21],[42,26],[19,43],[8,43]], "#6a84a6", edge, 3);
    linePaintShape(ctx, [[48,10],[55,4],[63,7],[66,14],[61,22],[54,22],[49,17]], "#ddad78", "#553b4b", 2.3);
    sketchStroke(ctx, [[54,25],[72,-7]], "#594052", 5);
    sketchStroke(ctx, [[55,22],[71,-7]], "#c49767", 2);
  }
  ctx.restore();
}

function lineCardBurst(ctx, x, y, size, light, edge) {
  const rays = [[0,-1],[.63,-.67],[1,-.08],[.69,.52],[.15,1],[-.5,.66],[-1,.2],[-.67,-.52]];
  const points = rays.flatMap(([dx, dy], index) => [
    [x + dx * size, y + dy * size],
    [x + (dx + rays[(index + 1) % rays.length][0]) * size * .19,
      y + (dy + rays[(index + 1) % rays.length][1]) * size * .19]
  ]);
  linePaintShape(ctx, points, light, edge, 1.8);
  for (let index = 0; index < 7; index += 1) {
    const [dx, dy] = rays[index];
    const length = size * (1.15 + paperFleck(index + 89) * .42);
    sketchStroke(ctx, [[x + dx * length, y + dy * length], [x + dx * (length + 4), y + dy * (length + 4)]], edge, 2.2);
  }
}

function drawLineRefillScene(ctx, palette) {
  lineCardPaper(ctx, palette, 195);
  linePaintShape(ctx, [[0,174],[82,163],[142,179],[262,178],[390,191],[390,260],[0,260]], "#a98665");
  sketchStroke(ctx, [[0,174],[82,163],[142,179],[262,178],[390,191]], "#e7cc99", 3);
  lineCardTraveler(ctx, 69, 117, 1.15, false);
  linePaintShape(ctx, [[29,176],[165,179],[148,260],[10,260]], "#7a8f9e", "#4b5d6e", 2.5);
  linePaintShape(ctx, [[137,185],[214,162],[300,193],[282,247],[169,247]], "#e9d3a2", "#745e56", 3.2);
  linePaintShape(ctx, [[146,189],[214,170],[288,194],[273,236],[173,239]], "#f4dfad");
  lineCardGlow(ctx, 222, 200, 71, "#e9f1a5");
  ctx.save();
  ctx.translate(223, 199);
  ctx.scale(1.15, .63);
  linePaintShape(ctx, [[-25,4],[-17,-17],[4,-22],[24,-9],[23,12],[9,24],[-13,20]],
    "#a8be91", "#426b5b", 3.2);
  paintSketchIcon(ctx, "add", 0, 0, 35, "#426b5b");
  ctx.restore();
  lineCardShadow(ctx, 335, 198, 34);
  linePaintShape(ctx, [[311,147],[320,139],[348,139],[357,151],[365,186],[353,199],[320,197],[303,185]],
    "#547875", "#344d54", 3.5);
  linePaintShape(ctx, [[314,158],[322,155],[320,186],[311,181]], "#a1bb92");
  linePaintShape(ctx, [[320,131],[347,129],[353,138],[345,148],[322,147],[313,141]], "#343e4e", "#344d54", 2.8);
  sketchStroke(ctx, [[318,137],[331,132],[345,134],[350,140]], "#b8c8a0", 2.7);
  linePaintShape(ctx, [[93,131],[118,119],[153,111],[168,96],[188,100],[198,112],[180,124],[164,122],[126,146],[98,150]],
    "#7697ac", "#414f6e", 3.5);
  linePaintShape(ctx, [[168,99],[183,91],[202,99],[208,108],[199,118],[184,119],[177,113]],
    "#e4b78c", "#714952", 2.5);
  sketchStroke(ctx, [[168,62],[220,169]], "#504143", 10);
  sketchStroke(ctx, [[170,63],[220,164]], "#cb9c69", 4);
  linePaintShape(ctx, [[212,158],[221,155],[231,167],[230,181],[220,175]], "#466f67", "#304b49", 2.2);
  linePaintShape(ctx, [[231,181],[236,191],[230,197],[225,192]], "#517d63", "#d5edaa", 2);
  lineCardBurst(ctx, 246, 180, 10, "#f7f3be", "#77925f");
}

function drawLineRefillCard(canvas) {
  const ctx = canvas.getContext("2d");
  drawLineRefillScene(ctx, ["#a1b8a1", "#eddeae", "#84977d", "#a69772"]);
  for (let index = 0; index < 1930; index += 1) {
    const x = paperFleck(index * 7 + 2) * canvas.width;
    const y = paperFleck(index * 9 + 2) * canvas.height;
    ctx.fillStyle = index % 4 ? "#33262a31" : "#fff6da66";
    ctx.fillRect(x, y, .5 + paperFleck(index * 3) * 2.7, 1);
  }
  canvas.dataset.painted = "true";
}

function linePaintShape(ctx, points, fill, edge, width = 1.2) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) sketchStroke(ctx, [...points, points[0]], edge, width);
}

function drawLineLandscape(canvas) {
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#eddfc2");
  sky.addColorStop(.68, "#fbefd1");
  sky.addColorStop(1, "#e7cc9e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.beginPath();
  ctx.arc(910, 82, 41, 0, Math.PI * 2);
  ctx.fillStyle = "#e0b48253";
  ctx.fill();
  const ridges = [
    { fill: "#a2a38b45", points: [[0,166],[91,120],[168,137],[262,69],[337,126],[402,105],[465,148],[550,124],[625,161],[715,122],[817,150],[924,113],[1045,151],[1125,103],[1240,154]] },
    { fill: "#928e7750", points: [[0,179],[92,145],[181,166],[261,140],[356,176],[444,150],[565,187],[680,170],[776,177],[885,145],[1004,168],[1128,142],[1240,175]] },
    { fill: "#a7a37d6a", points: [[0,212],[105,193],[218,205],[351,187],[530,204],[667,188],[803,220],[941,186],[1041,199],[1154,177],[1240,196]] }
  ];
  for (const ridge of ridges) {
    linePaintShape(ctx, [...ridge.points, [width, 248], [0, 248]], ridge.fill);
    sketchStroke(ctx, ridge.points, "#716d6450", 1.3);
  }

  const ground = [[0,232],[103,217],[248,220],[425,213],[629,221],[807,210],[986,218],[1120,209],[1240,218],[1240,310],[0,310]];
  linePaintShape(ctx, ground, "#d5ba8daa");
  sketchStroke(ctx, ground.slice(0, 9), "#8d795897", 1.8);
  sketchStroke(ctx, [[0,263],[223,257],[416,261],[612,252],[861,254],[1050,245],[1240,249]], "#9f795547", 2);
  sketchStroke(ctx, [[0,290],[155,280],[317,289],[539,282],[719,284],[923,274],[1124,280],[1240,273]], "#9f79554a", 1.7);

  for (const [x, base, size] of [[38,228,65],[81,219,37],[1141,215,39],[1193,215,64],[1229,220,52]]) {
    const foliage = [[x-size*.27,base-13],[x-size*.35,base-size*.52],[x-size*.17,base-size*.61],[x,base-size],
      [x+size*.17,base-size*.66],[x+size*.31,base-size*.5],[x+size*.27,base-14]];
    linePaintShape(ctx, foliage, "#92957788", "#69715682");
    sketchStroke(ctx, [[x+1,base],[x-1,base-size*.68]], "#686451ad", 2);
    sketchStroke(ctx, [[x-size*.17,base-size*.37],[x,base-size*.27],[x+size*.16,base-size*.43]], "#68645188");
  }
  for (let index = 0; index < 470; index += 1) {
    const x = paperFleck(index * 7 + 10) * width;
    const y = paperFleck(index * 9 + 12) * height;
    ctx.fillStyle = index % 3 ? "#876e4d19" : "#fff6df70";
    ctx.fillRect(x, y, 1 + paperFleck(index * 3) * 3, .85);
  }
}

function lineArtSpark(ctx, x, y, size, color) {
  sketchStroke(ctx, [[x - size, y], [x + size, y]], color, 1.5);
  sketchStroke(ctx, [[x, y - size], [x, y + size]], color, 1.5);
}

function drawLinePlayer(canvas, pose) {
  const ctx = canvas.getContext("2d");
  const outline = "#4d6084";
  const { wind = 0, reach = 0, lift = 0 } = pose ?? {};
  const lean = reach * 6 - wind * 5;
  ctx.save();
  ctx.scale(canvas.width / 100, canvas.height / 78);
  if (pose) ctx.clearRect(0, 0, 100, 78);
  ctx.beginPath();
  ctx.ellipse(49, 70, 29, 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#735b4930";
  ctx.fill();
  ctx.transform(1, 0, -lean / 55, 1, lean * 1.14, wind * 3 - reach * 2);
  linePaintShape(ctx, [[43,10],[59,27],[68,64],[53,66],[43,61],[29,66],[20,64],[30,29]], "#8e9cc6", outline, 2);
  for (let index = 0; index < 6; index += 1) {
    const y = 43 + index * 3;
    sketchStroke(ctx, [[28 + index * .35, y + 10], [53 + index * 1.1, y]], "#52638681", 1.4);
  }
  linePaintShape(ctx, [[31,36],[33,26],[43,21],[53,24],[57,34],[49,42],[36,43]], "#f3d9ad", outline, 1.6);
  sketchStroke(ctx, [[40,32],[41,32]], "#414363", 2.8);
  sketchStroke(ctx, [[49,32],[50,32]], "#414363", 2.8);
  linePaintShape(ctx, [[32,42],[52,40],[57,36],[54,45],[64 - reach * 13,50 - wind * 8],[46,48],[33,49]], "#ca806e", "#91535b", 1.6);
  const tip = [74 + reach * 4 - wind * 16, 28 + reach * (8 - lift * 18) - wind * 7];
  const base = [65 + reach * 12 - wind * 3, 64 + reach * (4 - lift * 9)];
  if (pose) {
    const hand = [lineTween(base[0], tip[0], .43), lineTween(base[1], tip[1], .43)];
    linePaintShape(ctx, [[54,43],[62,42],[hand[0],hand[1]-4],[hand[0]+3,hand[1]+1],[61,53],[54,51]], "#9da8d0", outline, 1.5);
  }
  sketchStroke(ctx, [base, tip], "#6f503b", 2.3);
  paintSketchIcon(ctx, "spell", tip[0], tip[1] - 3, 20, "#a56832", -.24 + reach * .6 - wind * .38);
  ctx.restore();
}

const linePaperObserver = new ResizeObserver(entries => {
  for (const { target } of entries) paintLineCardPaper(target);
});

function paintLineCardPaper(card) {
  const canvas = card.querySelector(".line-card-paper");
  const width = card.clientWidth;
  const height = card.clientHeight;
  if (!width || !height) return;
  const scale = Math.min(2, devicePixelRatio || 1);
  const selected = card.hasAttribute("data-selected-card");
  const sizeKey = [width, height, scale, selected].join("/");
  if (canvas.dataset.size === sizeKey) return;
  canvas.dataset.size = sizeKey;
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  const style = getComputedStyle(card);
  const edge = style.getPropertyValue("--paper-edge").trim();
  const tint = style.getPropertyValue("--paper-fill").trim();
  const spell = canvas.dataset.paperSeed;
  const seed = spell.charCodeAt(0) * 31 + spell.charCodeAt(1);
  const jitter = (index, amount) => (paperFleck(seed + index) - .5) * amount;
  const outline = [[3, 9], [8, 3.5], [width * .23, 3.1], [width * .47, 3.9],
    [width * .73, 2.8], [width - 8, 3.5], [width - 3.5, 10],
    [width - 4.3, height * .32], [width - 2.8, height * .68], [width - 4, height - 8],
    [width - 9, height - 3], [width * .66, height - 3.7], [width * .38, height - 2.7],
    [8, height - 4.2], [3.6, height - 8], [2.9, height * .7], [4.1, height * .38]]
    .map(([x, y], i) => [x + jitter(i * 2, 1.8), y + jitter(i * 2 + 1, 2)]);

  linePaintShape(ctx, outline, "#f4e6c8");
  ctx.save();
  ctx.clip();
  const wash = ctx.createLinearGradient(width * .27, 0, width * .83, height);
  wash.addColorStop(0, tint);
  wash.addColorStop(.46, "#f5e8cb9c");
  wash.addColorStop(1, tint + "b0");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < width * height / 28; i += 1) {
    ctx.globalAlpha = .06 + paperFleck(i + seed) * .12;
    ctx.fillStyle = i % 3 ? edge : "#fffae9";
    ctx.fillRect(paperFleck(i * 3 + seed) * width, paperFleck(i * 3 + seed + 1) * height, 1.35, .8);
  }
  ctx.restore();
  sketchStroke(ctx, [...outline, outline[0]], selected ? "#225841" : edge, selected ? 3.8 : 1.85);
  ctx.globalAlpha = .52;
  const inset = outline.map(([x, y]) => [4 + x * (width - 8) / width, 4 + y * (height - 8) / height]);
  sketchStroke(ctx, [...inset, inset[0]], selected ? "#42795c" : edge, selected ? 1.7 : 1);
  ctx.globalAlpha = .83;
  sketchStroke(ctx, [[10, 5], [width * .29, 5.7], [width * .57, 5.1], [width * .75, 5.4]], "#fffae5", 1.6);
}

function drawLineCardArt(root = document) {
  linePaperObserver.disconnect();
  for (const card of document.querySelectorAll(".line-card")) {
    paintLineCardPaper(card);
    linePaperObserver.observe(card);
  }
  for (const canvas of root.querySelectorAll("canvas[data-spell-art]:not([data-painted])")) drawLineSpell(canvas);
}

function lineBattleLayer(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  const scale = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(width * scale)) canvas.width = Math.round(width * scale);
  if (canvas.height !== Math.round(height * scale)) canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return ctx;
}

function drawLineAim(canvas, start, end) {
  const ctx = lineBattleLayer(canvas);
  if (!start || !end) return;
  const y = end.y - 3;
  const direction = Math.sign(end.x - start.x);
  const tip = end.x;
  const shaft = [[start.x + direction * 7, y + 1], [tip - direction * 4, y]];
  const head = [[tip - direction * 11, y - 6], [tip, y], [tip - direction * 10, y + 5]];
  sketchStroke(ctx, shaft, "#faedcd", 6);
  ctx.setLineDash([7, 5]);
  sketchStroke(ctx, shaft, "#174e63", 3);
  ctx.setLineDash([]);
  sketchStroke(ctx, head, "#faedcd", 6);
  sketchStroke(ctx, head, "#174e63", 3.5);
}

function playLineBattleArt(canvas, duration, paint) {
  return new Promise((resolve, reject) => {
    let start;
    function frame(now) {
      start ??= now;
      const elapsed = now - start;
      try {
        const ctx = lineBattleLayer(canvas);
        if (elapsed >= duration) return resolve();
        paint(ctx, elapsed);
      } catch (error) {
        reject(error);
        return;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}

const lineTween = (start, end, progress) => start + (end - start) * progress;

function lineInkImpact(ctx, { x, y }, progress, ink, paper) {
  if (progress < 0 || progress >= 1) return;
  ctx.save();
  ctx.globalAlpha = 1 - progress;
  for (let index = 0; index < 9; index += 1) {
    const angle = index * Math.PI * 2 / 9 + paperFleck(index + 41) * .25;
    const radius = (5 + progress * 24) * (.6 + paperFleck(index * 7 + 19) * .55);
    const point = distance => [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance];
    const tip = point(radius + 11 * (1 - progress));
    const middle = point(radius);
    const base = point(radius - 4);
    linePaintShape(ctx, [base, [middle[0] + Math.sin(angle) * 2, middle[1] - Math.cos(angle) * 2], tip], paper);
    sketchStroke(ctx, [middle, tip], ink, 1.6);
  }
  if (progress < .45) lineArtSpark(ctx, x, y, 9 * (1 - progress), paper);
  ctx.restore();
}

function lineNeedleArt(ctx, origin, target, elapsed, travel) {
  const progress = Math.min(1, elapsed / travel);
  const x = lineTween(origin.x, target.x, progress);
  const y = lineTween(origin.y, target.y, progress);
  const direction = Math.sign(target.x - origin.x);
  if (elapsed < travel + 80) {
    ctx.save();
    ctx.globalAlpha = 1 - Math.max(0, (elapsed - travel) / 80);
    const tailX = lineTween(origin.x, target.x, Math.max(0, progress - .36));
    const tailY = lineTween(origin.y, target.y, Math.max(0, progress - .36));
    linePaintShape(ctx, [[tailX, tailY + 1], [x - direction * 14, y - 4], [x, y],
      [x - direction * 11, y + 3]], "#ffe3a8", "#a16a42", 1.6);
    sketchStroke(ctx, [[tailX - direction * 6, tailY + 5], [x - direction * 9, y + 3]], "#9b664677", 1.3);
    sketchStroke(ctx, [[x - direction * 11, y], [x + direction * 2, y]], "#fff5d8", 2.2);
    ctx.restore();
  }
  lineInkImpact(ctx, target, (elapsed - travel) / 155, "#975631", "#fff3c9");
}

function lineSweepArt(ctx, start, end, progress, echo) {
  if (progress < 0 || progress >= 1) return;
  const fade = Math.min(1, (1 - progress) * 2.6);
  const x = start.x - 12;
  const y = start.y - (echo ? 28 : 18);
  const reach = end.x + 24 - x;
  const tip = x + reach * Math.min(1, progress * 2.35);
  const tail = x + reach * Math.max(0, (progress - .28) * .82);
  const color = echo ? "#936e9e" : "#5b8b9d";
  const pale = echo ? "#f7daf3" : "#d7f4e9";
  const width = tip - tail;
  ctx.save();
  ctx.globalAlpha = fade;
  linePaintShape(ctx, [[tail, y + 11], [tail + width * .43, y - 1], [tip, y - 20],
    [tip - width * .18, y - 2], [tail + width * .53, y + 13]], color, pale, 2.1);
  sketchStroke(ctx, [[tail + width * .13, y + 8], [tail + width * .52, y + 2], [tip - 2, y - 17]], pale, 3);
  sketchStroke(ctx, [[tail + 1, y + 18], [tail + width * .55, y + 11], [tip - 12, y - 5]], color, 1.7);
  ctx.restore();
}

function lineGlyphArt(ctx, point, progress, ward) {
  const { x, y } = point;
  const color = ward ? "#497869" : "#a76279";
  const pale = ward ? "#e4edc8" : "#ffdcc6";
  const radius = 12 + Math.min(1, progress * 2.1) * 23;
  const rise = ward ? radius : radius * .37;
  const outline = [[x - radius, y - rise * .2], [x - radius * .77, y - rise * .82],
    [x, y - rise], [x + radius * .76, y - rise * .76], [x + radius, y - rise * .13],
    [x + radius * .56, y + rise * .6], [x, y + rise], [x - radius * .61, y + rise * .55]];
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - progress) * 2.8);
  linePaintShape(ctx, outline, ward ? "#89a89352" : "#a35d703b", color, 3);
  sketchStroke(ctx, [...outline.slice(0, 5), [x + radius * .68, y + rise * .1]], pale, 2.1);
  sketchStroke(ctx, [[x - radius * .36, y], [x, y - rise * .47], [x + radius * .36, y],
    [x, y + rise * .45], [x - radius * .36, y]], color, 1.9);
  ctx.restore();
  lineInkImpact(ctx, point, (progress - .16) * 1.3, color, pale);
}

function lineRefillArt(ctx, { x, y }, progress) {
  const rise = 9 + progress * 28;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - progress) * 2.5);
  paintSketchIcon(ctx, "add", x, y - rise, 23, "#426b5b", -.1);
  sketchStroke(ctx, [[x - 13, y + 12], [x - 18, y + 2], [x - 16, y - 9], [x - 9, y - 18]],
    "#647c57", 2.3);
  sketchStroke(ctx, [[x + 12, y + 13], [x + 17, y + 3], [x + 16, y - 5]], "#e7edb5", 3);
  lineArtSpark(ctx, x + 14, y - rise + 4, 5, "#e7edb5");
  ctx.restore();
}
