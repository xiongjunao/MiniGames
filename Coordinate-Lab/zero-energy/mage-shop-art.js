"use strict";

function mageDrawShop(canvas) {
  const ctx = canvas.getContext("2d");
  const ink = "#382c35";
  const shape = (points, fill, edge = ink) => linePaintShape(ctx, points, fill, edge, 2);
  const stroke = (points, color = ink, width = 2) => sketchStroke(ctx, points, color, width);
  const { width, height } = canvas;
  const wall = ctx.createLinearGradient(0, 0, 0, height);
  wall.addColorStop(0, "#574047");
  wall.addColorStop(.56, "#775349");
  wall.addColorStop(1, "#49363b");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, width, height);
  for (let x = 27; x < width; x += 55) stroke([[x, 0], [x-4, 89], [x+2, 160]], "#33283371", 2);

  // Back shelves with closed books and glass bottles behind the counter.
  for (const left of [20, 735]) {
    shape([[left, 23], [left+224, 24], [left+225, 138], [left, 141]], "#40343b");
    for (const y of [75, 130]) {
      for (let j = 0; j < 10; j++) {
        const x = left + 8 + j*21;
        const itemHeight = 21 + 15*paperFleck(x+y);
        const color = ["#8b6954", "#6d7b72", "#9e7464", "#a38663"][j % 4];
        if (j % 3 === 0) {
          shape([[x, y-2], [x-1, y-13], [x+4, y-20], [x+5, y-itemHeight], [x+12, y-itemHeight],
            [x+12, y-20], [x+18, y-12], [x+17, y-2]], color);
          stroke([[x+2, y-9], [x+5, y-15]], "#e9c78a72");
        } else {
          shape([[x, y-1], [x-3, y-itemHeight], [x+10, y-itemHeight+1], [x+15, y-1]], color);
          stroke([[x+1, y-9], [x+12, y-9]], "#dcb98d75");
        }
      }
      shape([[left-2, y-2], [left+227, y-2], [left+223, y+6], [left-3, y+6]], "#855a47");
    }
  }

  for (const x of [83, 900]) {
    const glow = ctx.createRadialGradient(x, 53, 8, x, 53, 95);
    glow.addColorStop(0, "#ffbd6ed0");
    glow.addColorStop(1, "#ffa94700");
    ctx.fillStyle = glow;
    ctx.fillRect(x-95, 0, 190, height);
    stroke([[x, 1], [x+1, 29]], "#372c33", 4);
    shape([[x-16, 37], [x-10, 27], [x+12, 28], [x+18, 37], [x+12, 66], [x-12, 65]], "#d68a50");
    shape([[x-12, 39], [x+13, 39], [x+9, 61], [x-9, 61]], "#f8ce80");
    stroke([[x, 42], [x+1, 61]], "#fff0b6", 5);
  }

  // Merchant and the open ledger are partly hidden by the front of the counter.
  shape([[129, 143], [140, 114], [170, 93], [185, 84], [216, 85], [235, 92], [265, 111], [283, 143]], "#687871");
  shape([[167, 146], [178, 95], [219, 94], [239, 146]], "#744e49");
  shape([[181, 92], [192, 108], [203, 109], [221, 90], [226, 57], [212, 45], [184, 49], [176, 70]], "#d6a173");
  shape([[173, 71], [173, 61], [183, 53], [183, 78], [189, 86], [186, 90], [176, 80]], "#f0ce98");
  shape([[180, 84], [192, 90], [208, 84], [222, 68], [223, 87], [211, 102], [193, 108], [181, 98]], "#d9c8a5");
  stroke([[185, 72], [192, 70]], ink, 3);
  stroke([[206, 70], [213, 69]], ink, 3);
  stroke([[194, 86], [202, 86], [208, 82]], "#875852", 2);
  shape([[149, 60], [177, 48], [188, 21], [205, 14], [220, 32], [225, 49], [253, 54], [246, 63], [203, 68], [157, 67]], "#586864");
  stroke([[178, 47], [201, 48], [225, 45]], "#d5aa70", 6);
  shape([[230, 136], [245, 116], [268, 114], [277, 123], [266, 139]], "#d6a173");
  shape([[251, 140], [270, 121], [298, 125], [327, 118], [344, 140], [302, 146]], "#eed7a6");
  stroke([[298, 125], [302, 145]], "#916749", 3);
  stroke([[274, 131], [294, 135]], "#916749");
  stroke([[308, 133], [327, 127]], "#916749");
  shape([[0, 144], [224, 141], [418, 145], [673, 142], [980, 144], [980, 168], [0, 168]], "#946348");
  stroke([[0, 149], [210, 148], [428, 151], [681, 149], [978, 151]], "#ca9967", 3);
  for (let i = 0; i < 1250; i++) {
    ctx.fillStyle = i % 3 ? "#2c203029" : "#f0cc9757";
    ctx.fillRect(width*paperFleck(i*13), height*paperFleck(i*9+3), 1+i%3, .85);
  }
}
