"use strict";

const mageOperatorCardIllustrations = {
  plus: {
    setting: "prism",
    accent: "#dbb778",
    compose({ reach, rail, shape, stroke, glyph, stone, spark, glow }) {
      glow(176, 64, 98);
      shape([[28,133],[86,116],[127,118],[228,115],[299,127],[320,141],[0,140]], "#664b45");
      rail([[68,108],[90,85],[132,66],[163,62]]);
      rail([[283,102],[246,83],[208,66],[181,62]]);
      reach(93, 96, 1.35, 1, -.62, "grip");
      reach(235, 89, 1.29, -1, -.48, "grip");
      stone(99, 81, "3", -.26, .83);
      stone(238, 73, "4", .21, .88);
      stroke([[118,84],[135,77],[147,76]], "#fff2cbe0", 3);
      stroke([[221,79],[204,75],[196,75]], "#fff2cbe0", 3);
      glyph("+", 172, 58, 1);
      spark(141,43,7);
      spark(211,33,9);
    }
  },
  minus: {
    setting: "blade",
    accent: "#ce9f7a",
    compose({ hero, rail, shape, stroke, glyph, stone, dust, spark, glow, ink }) {
      glow(160, 66, 87);
      shape([[0,118],[98,105],[184,108],[320,99],[320,140],[0,140]], "#6d554d");
      const [hx, hy] = hero({ x: 281, y: 135, scale: 1.17, pose: "side", face: -1, aimX: 127, aimY: 71 });
      shape([[0,72],[71,67],[152,72],[hx,hy-4],[hx-4,hy+5],[158,91],[69,87],[0,88]], "#cda084a6", null);
      rail([[hx,hy],[198,78],[151,81],[82,75],[20,76]]);
      stone(73, 70, "8", -.15, .92);
      dust(83, 72, 1, 11);
      glyph("−", 160, 74, 1.1);
      stroke([[106,94],[141,101],[185,92]], ink + "90", 2.4);
      spark(hx,hy,10);
      spark(109,60,7);
    }
  },
  times: {
    setting: "meteor",
    accent: "#e7b17a",
    compose({ reach, rail, shape, glyph, stone, dust, spark, glow }) {
      glow(169, 64, 108);
      shape([[0,4],[113,41],[166,67],[247,90],[320,100],[320,135],[245,112],
        [160,77],[87,58],[0,35]], "#d78e6d96", null);
      shape([[0,137],[95,99],[170,60],[242,23],[320,6],[320,26],[259,47],
        [172,75],[89,117],[41,140]], "#e5bb7ba4", null);
      rail([[-11,17],[83,34],[176,75],[269,112],[325,122]]);
      rail([[3,138],[81,105],[170,69],[265,28],[320,15]]);
      reach(81, 105, 1.22, 1, -.57);
      reach(260, 107, 1.05, -1, -.5);
      stone(85, 36, "7", -.32, .68);
      stone(264, 28, "8", .23, .64);
      glyph("×", 175, 68, 1.2);
      dust(215, 82, .95, 14);
      spark(81,105,8);
      spark(260,107,6);
      spark(229,44,9);
    }
  },
  divide: {
    setting: "waves",
    accent: "#b6d5c1",
    compose({ reach, rail, shape, stroke, glyph, stone, spark, glow, pale }) {
      glow(165, 60, 97);
      shape([[0,35],[79,41],[141,61],[160,66],[207,35],[320,2],[320,31],[239,55],
        [175,88],[210,112],[320,130],[320,140],[232,140],[158,101],[100,82],[0,76]], "#91c1c49c", null);
      rail([[1,58],[81,57],[130,71],[154,77]], pale);
      rail([[155,77],[205,53],[260,39],[316,25]], pale);
      rail([[155,77],[206,105],[263,117],[320,123]], pale);
      stone(81, 56, "8", .18, .84);
      stone(257, 40, "4", -.15, .65);
      stone(260, 114, "4", .22, .71);
      reach(154, 78, 1.45, 1, -1.13);
      glyph("÷", 203, 71, 1.08);
      stroke([[140,58],[145,50],[156,48]], "#edf0d7a3", 2);
      spark(155,78,10);
      spark(238,62,6);
    }
  },
  equal: {
    setting: "orbit",
    accent: "#d5c5a0",
    compose({ reach, stone, glyph, oval, shape, rail, spark, glow, pale, ink }) {
      glow(160, 66, 86);
      shape([[143,-10],[159,1],[177,0],[182,140],[143,140]], "#a7b8a96f", null);
      oval(91, 67, 48, 51, "#c1c5af30", pale + "87", -.17);
      oval(230, 67, 48, 51, "#c1c5af30", pale + "87", .17);
      oval(91, 67, 40, 41, null, ink + "a0", -.17);
      oval(230, 67, 40, 41, null, ink + "a0", .17);
      rail([[15,56],[72,49],[130,62],[185,63],[239,50],[303,55]]);
      rail([[27,87],[79,81],[126,86],[191,85],[248,81],[299,87]]);
      reach(91, 87, 1.12, 1, -.59);
      reach(228, 87, 1.12, -1, -.59);
      stone(87, 67, "6", -.17, .91);
      stone(234, 67, "6", .17, .91);
      glyph("=", 160, 67, .75);
      spark(83,25,7);
      spark(239,29,7);
    }
  },
  comp: {
    setting: "shield",
    accent: "#e0bb86",
    compose({ reach, stroke, shape, glyph, stone, spark, glow, pale, ink }) {
      glow(160, 69, 98);
      shape([[58,76],[101,66],[122,41],[156,22],[192,41],[219,65],[269,75],
        [252,113],[233,113],[236,90],[209,87],[189,61],[158,45],[128,61],
        [110,84],[83,92],[88,113],[70,113]], "#bf9e76", ink);
      stroke([[72,82],[109,74],[135,48],[158,38],[190,51],[206,75],[249,82]], pale, 3.2);
      reach(82, 106, 1.3, 1, -1.29, "grip");
      stone(82, 91, "3", -.22, .8);
      stone(244, 90, "7", .21, .8);
      stroke([[96,86],[116,76],[131,61]], "#fff2cbd9", 3.5);
      stroke([[196,61],[215,78],[229,86]], "#fff2cbd9", 3.5);
      glyph("−", 209, 43, .48);
      glyph("10", 158, 49, .82);
      spark(109,35,8);
      spark(237,50,6);
    }
  },
  square: {
    setting: "tiles",
    accent: "#c4ce9b",
    compose({ reach, shape, stroke, glyph, stone, spark, glow, pale, ink }) {
      glow(193, 60, 108);
      const corners = [[134,25],[224,17],[263,78],[170,103]];
      shape([...corners], "#879f8589", pale + "ad");
      stroke([[134,25],[109,59],[148,119],[170,103]], "#d4d7a989", 3);
      stroke([[170,103],[148,119],[244,109],[263,78]], "#dec59b9d", 3);
      shape([[166,39],[210,32],[233,67],[184,80]], "#bccaa278", ink + "88");
      stroke([[132,25],[170,103],[263,78]], pale, 3);
      stroke([[178,21],[214,90]], pale + "a0", 2);
      stroke([[152,63],[242,48]], pale + "a0", 2);
      reach(134, 49, 1.58, 1, -.23, "grip");
      stroke([[134,49],[148,77],[170,103]], "#fff4d3", 3);
      stone(252, 104, "4", .2, .57);
      stone(283, 82, "9", .13, .58);
      glyph("n²", 198, 56, .92);
      spark(134,49,8);
      spark(235,26,7);
    }
  },
  sum: {
    setting: "meteor",
    accent: "#e7c588",
    compose({ reach, rail, glyph, stone, spark, dust, glow, pale }) {
      glow(170, 73, 107);
      rail([[1,9],[69,35],[99,48],[145,68],[172,94]], "#efc58fae");
      rail([[37,131],[81,114],[121,103],[153,95],[172,94]], pale);
      rail([[316,9],[280,22],[234,43],[193,68],[172,94]], pale);
      rail([[310,128],[245,118],[216,103],[172,94]], "#efc58fae");
      stone(71, 41, "2", -.36, .66);
      stone(114, 111, "5", -.32, .63);
      stone(248, 33, "7", .26, .65);
      stone(225, 115, "1", .18, .55);
      reach(172, 101, 1.44, 1, -1.07);
      glyph("Σ", 176, 56, 1.07);
      dust(181, 90, .84, 19);
      spark(172,96,10);
      spark(228,53,8);
    }
  }
};

function magePaintOperatorCard(ctx, key, ink, wash, pale) {
  const illustration = mageOperatorCardIllustrations[key];
  if (!illustration) return false;

  const { setting, accent, compose } = illustration;
  const seed = Array.from(key).reduce((n, letter) => n * 5 + letter.charCodeAt(0), 21);
  const shape = (points, fill, edge = ink) => linePaintShape(ctx, points, fill, edge, 2.3);
  const stroke = (points, color = ink, width = 2) => sketchStroke(ctx, points, color, width);
  const oval = (x, y, rx, ry, fill, edge, rotation = 0) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  };
  const glow = (x, y, size) => {
    const light = ctx.createRadialGradient(x, y, 5, x, y, size);
    light.addColorStop(0, accent + "ef");
    light.addColorStop(.55, accent + "69");
    light.addColorStop(1, accent + "00");
    ctx.fillStyle = light;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  };
  const rail = (points, color = "#f3d8a3") => {
    stroke(points, ink + "a8", 11);
    stroke(points, accent + "bd", 7);
    stroke(points, color, 3.2);
  };
  const spark = (x, y, size) => shape([
    [x, y - size], [x + size * .18, y - size * .23], [x + size * .91, y],
    [x + size * .2, y + size * .19], [x, y + size], [x - size * .21, y + size * .18],
    [x - size * .81, y], [x - size * .18, y - size * .19]
  ], "#ffecc8", null);
  const dust = (x, y, spread, count) => {
    for (let index = 0; index < count; index++) {
      const xx = x + (paperFleck(seed + index * 9) - .5) * spread * 114;
      const yy = y + (paperFleck(seed + index * 7 + 26) - .5) * spread * 70;
      const size = 1 + paperFleck(seed + index * 4 + 17) * 4;
      shape([[xx - size, yy - size / 2], [xx + size, yy - size], [xx + size * .64, yy + size]],
        index % 3 ? accent : "#f5e1b8", null);
    }
  };
  const stone = (x, y, numeral, angle, scale = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    shape([[-23,-12],[-13,-24],[14,-25],[24,-11],[20,18],[7,24],[-18,23]], "#dccaa3");
    shape([[-18,15],[19,10],[20,18],[7,24],[-18,23]], "#9b806e", null);
    stroke([[-20,-8],[-11,-18],[14,-21]], "#fff1cd", 2);
    ctx.font = "bold 29px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = ink;
    ctx.fillText(numeral, 0, 1);
    ctx.restore();
  };
  const glyph = (operator, x, y, scale) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const cross = [[-8,-31],[8,-30],[8,-8],[32,-8],[31,8],[8,8],[8,31],[-8,32],
      [-8,8],[-32,8],[-31,-8],[-8,-8]];
    const bar = [[-33,-7],[34,-8],[33,8],[-34,7]];
    const mark = points => {
      shape(points.map(([px, py]) => [px + 1, py + 4]), "#382e3e", "#382e3e");
      shape(points, "#fff0c9", "#5c4140");
      stroke(points.slice(0, 3), "#fff8e6", 2);
    };
    if (operator === "+" || operator === "×") {
      if (operator === "×") ctx.rotate(Math.PI / 4);
      mark(cross);
    } else if (operator === "−" || operator === "÷") {
      mark(bar);
      if (operator === "÷") {
        oval(0, -24, 8, 8, "#fff0c9", "#5c4140");
        oval(0, 24, 8, 8, "#fff0c9", "#5c4140");
      }
    } else if (operator === "=") {
      mark(bar.map(([px, py]) => [px, py - 12]));
      mark(bar.map(([px, py]) => [px, py + 12]));
    } else if (operator === "Σ") {
      mark([[-28,-32],[28,-32],[27,-17],[-8,-17],[13,-1],[-7,17],[28,17],[27,31],
        [-28,31],[-29,20],[-4,-1],[-28,-21]]);
    } else {
      ctx.font = "bold 58px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 6.5;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#5c4140";
      ctx.strokeText(operator, 0, 2);
      ctx.fillStyle = "#fff0c9";
      ctx.fillText(operator, 0, 2);
    }
    ctx.restore();
  };
  // Caster and effect share a contact point even when the forearm rotates.
  const hero = ({ x, y, scale, pose, face = 1, aimX, aimY }) => {
    const shoulderX = x + 3 * scale * face;
    const shoulderY = y - 43 * scale;
    const dx = aimX - shoulderX;
    const dy = aimY - shoulderY;
    const angle = Math.atan2(dy, Math.max(.12, Math.abs(dx))) + .2;
    magePaintHero(ctx, { x, y, scale, pose, face, aimX: dx, aimY: dy });
    return [
      shoulderX + scale * face * (38 * Math.cos(angle) - 5 * Math.sin(angle)),
      shoulderY + scale * (38 * Math.sin(angle) + 5 * Math.cos(angle))
    ];
  };
  const reach = (contactX, contactY, scale, face, angle, pose = "hand") => {
    const wristX = contactX - scale * face * (17 * Math.cos(angle) - 4 * Math.sin(angle));
    const wristY = contactY - scale * (17 * Math.sin(angle) + 4 * Math.cos(angle));
    ctx.save();
    ctx.translate(wristX, wristY);
    ctx.scale(scale * face, scale);
    ctx.rotate(angle);
    shape([[-158,-16],[-90,-10],[-45,12],[-40,18],[-31,24],[-49,35],[-94,32],[-159,54]],
      "#8f95b2", "#514650");
    shape([[-157,-13],[-90,-7],[-46,14],[-43,20],[-83,5],[-149,7]], "#b3b6cb", null);
    shape([[-158,43],[-93,25],[-50,28],[-36,24],[-49,34],[-94,32],[-159,54]], "#686b88", null);
    stroke([[-145,34],[-106,17],[-63,22]], "#686b88", 2.1);
    ctx.restore();
    magePaintHero(ctx, { x: wristX, y: wristY, scale, pose, face, aimX: Math.cos(angle), aimY: Math.sin(angle) });
  };

  const backdrop = ctx.createLinearGradient(7, 3, 302, 136);
  backdrop.addColorStop(0, ink);
  backdrop.addColorStop(.62, wash);
  backdrop.addColorStop(1, ink);
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, 320, 140);
  magePaintCardSetting(ctx, setting, seed, ink, wash, pale);
  compose({ hero, reach, rail, shape, stroke, oval, glyph, stone, spark, dust, glow, ink, pale });
  mageFinishCardTexture(ctx, seed, ink);
  return true;
}
