"use strict";

// The hero occupies a different part of the frame for each spell. Keep the
// effect readable in the cropped hand view as well as in the full codex.
const mageActionCardArt = {
  needle: "comet",
  ward: "shield",
  sweep: "ray",
  refill: "waves",
  steal: "prism",
  chain: "arrows",
  meteor: "meteor",
  ripple: "waves",
  shift: "tiles",
  volley: "arrows",
  hone: "blade",
  ley: "eruption",
  finale: "blade",
  bulwark: "shield",
  selfdestruct: "flame"
};

function magePaintActionCard(ctx, key, ink, wash, pale) {
  const motif = mageActionCardArt[key];
  if (!motif) return false;

  const seed = [...key].reduce((n, char) => n * 3 + char.charCodeAt(0), 19);
  const outline = "#514550";
  const copper = "#c48067";
  const warm = "#fae0ad";
  const bloom = "#fff1d1";
  const ice = "#a6cfd3";
  const navy = "#4d667e";
  const jade = "#a6c8b6";

  const shape = (points, fill, edge = outline, width = 2.4) =>
    linePaintShape(ctx, points, fill, edge, width);
  const stroke = (points, color = outline, width = 2.6) =>
    sketchStroke(ctx, points, color, width);
  const ellipse = (x, y, rx, ry, fill, edge, angle = 0, width = 2) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  };
  const glow = (x, y, radius, color) => {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color + "ab");
    light.addColorStop(1, color + "00");
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };
  const hero = (x, y, scale, pose, face, targetX, targetY) => {
    const originY = pose === "hand" ? y : y - 43 * scale;
    magePaintHero(ctx, {
      x, y, scale, pose, face,
      aimX: targetX === undefined ? undefined : targetX - x,
      aimY: targetY === undefined ? undefined : targetY - originY
    });
  };
  const flare = (x, y, size, color = bloom) =>
    shape([[x,y-size],[x+size*.17,y-size*.24],[x+size*.81,y],[x+size*.14,y+size*.18],
      [x,y+size],[x-size*.16,y+size*.18],[x-size*.81,y],[x-size*.17,y-size*.24]], color, null);
  const gem = (x, y, size, color = ice) => {
    shape([[x,y-size],[x+size*.68,y-size*.23],[x+size*.43,y+size*.76],[x,y+size],
      [x-size*.49,y+size*.50],[x-size*.67,y-size*.32]], color);
    shape([[x,y-size],[x+size*.20,y+size*.18],[x,y+size],
      [x+size*.43,y+size*.76],[x+size*.68,y-size*.23]], navy + "91", null);
    stroke([[x-size*.67,y-size*.32],[x+size*.20,y+size*.18],[x,y-size]], bloom, 1.8);
  };
  const orbit = (x, y, rx, ry, angle, color, width = 2) =>
    ellipse(x, y, rx, ry, null, color, angle, width);
  const bolt = (x, y, dx, dy, size, fill = warm) => {
    const length = Math.hypot(dx, dy);
    const nx = -dy / length * size;
    const ny = dx / length * size;
    shape([[x,y],[x+dx*.60+nx,y+dy*.60+ny],[x+dx*.81+nx*.57,y+dy*.81+ny*.57],
      [x+dx,y+dy],[x+dx*.79-nx*.83,y+dy*.79-ny*.83],[x+dx*.62-nx*.53,y+dy*.62-ny*.53]],
    fill, outline, 1.8);
    stroke([[x+dx*.12,y+dy*.12],[x+dx*.86,y+dy*.86]], bloom, 2.5);
  };
  const dust = (x, y, spread, count, fill) => {
    for (let i = 0; i < count; i += 1) {
      const dx = paperFleck(seed + i * 17) - .5;
      const dy = paperFleck(seed + i * 37 + 7) - .5;
      flare(x + dx * spread, y + dy * spread * .58, 1.5 + (i % 3) * 1.5, fill);
    }
  };

  const sky = ctx.createLinearGradient(3, 4, 317, 140);
  sky.addColorStop(0, ink);
  sky.addColorStop(.55, wash);
  sky.addColorStop(1, ink);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 320, 140);
  magePaintCardSetting(ctx, motif, seed, ink, wash, pale);

  if (key === "needle") {
    glow(206, 54, 100, "#deb176");
    hero(70, 148, 1.12, "side", 1, 131, 78);
    bolt(117, 81, 149, -40, 15);
    flare(267, 40, 15);
    stroke([[125,99],[184,85],[241,65]], "#f5c684", 1.6);
    dust(233, 60, 111, 12, warm);
  } else if (key === "ward") {
    glow(161, 67, 109, "#8dbec4");
    hero(144, 139, .90, "back", 1, 180, 72);
    const shield = [[123,42],[184,20],[243,39],[238,90],[187,126],[142,101]];
    shape(shield, "#587e8eba", "#a4d2d0", 5.2);
    shape([[184,24],[238,42],[234,88],[187,120],[188,76]], "#b9ddd28b", null);
    stroke([[183,37],[163,66],[183,95],[202,64],[183,37]], "#edf2d7", 3.8);
    for (const [x, y] of [[69,38],[85,61],[67,93]]) {
      stroke([[x+3,y],[117,y+7]], "#ecd1ac", 4);
      flare(121, y + 7, 10, warm);
    }
    orbit(186, 109, 76, 13, -.20, "#bbd4c6", 2);
  } else if (key === "sweep") {
    hero(45, 152, .96, "side", 1, 94, 82);
    for (const [x, y] of [[90,113],[138,108],[196,103],[259,98]]) {
      shape([[x-13,y-7],[x+15,y-10],[x+30,y],[x+6,y+6],[x-20,y+2]], "#7f6674");
      stroke([[x-10,y],[x+22,y-2]], "#d9b18a", 1.7);
    }
    glow(198, 76, 128, "#e6ad7d");
    shape([[72,89],[143,77],[226,58],[310,25],[313,63],[242,76],[147,90],[76,96]], "#d08d75");
    shape([[74,86],[163,72],[314,35],[306,53],[231,72],[76,91]], warm, null);
    stroke([[80,89],[165,76],[239,59],[306,42]], bloom, 5.4);
    for (const [x, y] of [[105,85],[172,75],[246,55],[306,41]]) flare(x,y,8);
  } else if (key === "refill") {
    glow(156, 57, 109, "#b4d3bd");
    orbit(158, 109, 103, 17, -.06, "#c9e3d0", 3);
    orbit(158, 114, 77, 11, -.06, "#8db6b4", 2);
    for (const [x, y, scale] of [[113,60,14],[157,35,22],[204,61,14]]) gem(x,y,scale);
    hero(163, 159, .89, "front", 1);
    for (const [x, y, direction] of [[77,91,1],[224,92,-1]]) {
      stroke([[x,y],[x+direction*28,y-24],[x+direction*56,y-34]], "#e1f0d7", 2);
      flare(x, y, 8, "#e4e8b9");
    }
    dust(163, 56, 155, 17, jade);
  } else if (key === "steal") {
    glow(211, 54, 110, "#c7af97");
    shape([[223,123],[226,88],[240,77],[241,51],[253,35],[271,45],[282,74],[299,89],[313,123]], "#68596d");
    shape([[247,60],[264,52],[277,66],[266,85],[245,77]], "#8b7889");
    stroke([[254,69],[265,66]], warm, 3.8);
    stroke([[264,88],[220,72],[181,72],[132,88]], "#c1d2a4", 4);
    gem(169,70,26,"#c2d1a0");
    gem(224,70,12,"#b8958b");
    hero(97, 107, 1.35, "hand", 1, 153, 82);
    flare(168,48,9);
  } else if (key === "chain") {
    glow(210, 66, 102, "#e1ad85");
    hero(63, 143, .86, "back", 1, 99, 75);
    for (const [x, y, dx, dy] of [[70,103,155,-74],[82,103,173,-39],[96,100,151,14]]) {
      bolt(x,y,dx,dy,10,"#e6b7a8");
      flare(x+dx,y+dy,9,warm);
    }
    dust(229, 64, 111, 14, warm);
  } else if (key === "meteor") {
    glow(217, 71, 112, "#e2a27b");
    for (const [x,y,size] of [[104,80,18],[188,70,25],[264,82,19]]) {
      shape([[x+35,y-85],[x+38,y-47],[x+size,y+1],[x-14,y+7],[x-21,y-8],[x-8,y-28]], "#df9f73", null);
      stroke([[x+18,y-68],[x+10,y-31],[x-6,y-9]], warm, 4);
      gem(x,y+3,size,copper);
      orbit(x,111,size*1.5,9,0,"#f2c196",2);
    }
    dust(186, 79, 227, 17, warm);
    hero(55, 139, .57, "silhouette", 1, 104, 90);
  } else if (key === "ripple") {
    glow(186, 71, 102, "#a4c8bd");
    hero(201, 143, .85, "front", -1);
    for (const [x, y, rx, ry, angle] of [[151,83,40,37,-.23],[149,83,75,51,-.23],[149,83,115,64,-.16]]) {
      orbit(x,y,rx,ry,angle,"#acd1ca",3.4);
      orbit(x,y,rx-4,ry-4,angle,"#d9e4c9",1.3);
    }
    stroke([[42,96],[90,106],[130,104],[161,92]], "#f3efd3", 3.5);
    dust(101, 77, 109, 12, ice);
  } else if (key === "shift") {
    glow(162, 78, 111, "#abc9ad");
    const slab = (x, y, color) => {
      shape([[x-32,y-5],[x+15,y-21],[x+44,y-5],[x+3,y+14],[x-31,y+4]], "#827d81");
      shape([[x-32,y-7],[x+15,y-23],[x+44,y-7],[x+3,y+10]], color);
      gem(x+4,y-8,9,ice);
    };
    slab(112, 89, "#93a8b3");
    slab(211, 47, "#b2bc9e");
    stroke([[108,74],[130,50],[163,37],[199,37]], "#e6d9ab", 5);
    shape([[200,37],[181,29],[182,44]], warm);
    stroke([[223,62],[210,86],[174,102],[131,104]], "#bfdbcc", 5);
    shape([[129,105],[149,94],[152,112]], ice);
    hero(48, 123, .95, "hand", 1, 95, 96);
    hero(279, 39, .92, "hand", -1, 231, 52);
  } else if (key === "volley") {
    glow(184, 59, 133, "#e6b986");
    hero(101, 150, .99, "side", 1, 155, 82);
    for (const [x, y, dx, dy] of [[121,88,145,-75],[127,91,164,-54],[130,95,138,-29],[131,99,168,-22],[132,104,156,9]]) {
      bolt(x,y,dx,dy,6,"#efbb98");
      flare(x+dx,y+dy,6);
    }
    orbit(126, 79, 24, 21, -.46, "#f4d4a1", 3);
  } else if (key === "hone") {
    glow(197, 59, 115, "#e6a679");
    shape([[12,106],[82,96],[171,104],[286,94],[320,107],[320,140],[0,140]], "#714f52");
    stroke([[7,117],[79,111],[172,120],[306,108]], "#bd927a", 3);
    hero(105, 112, 1.08, "hand", 1, 150, 91);
    shape([[133,98],[219,25],[263,17],[243,40],[153,109]], "#c0bbc4");
    shape([[133,98],[216,31],[246,28],[149,99]], warm, null);
    stroke([[128,86],[151,112]], outline, 8.5);
    for (const [x, y] of [[172,84],[180,63],[203,70],[213,45],[239,44]]) flare(x, y, 7, warm);
    dust(206, 62, 127, 15, warm);
  } else if (key === "ley") {
    shape([[0,101],[53,93],[119,102],[186,82],[253,101],[320,94],[320,140],[0,140]], "#6c4d59");
    for (const [x,y] of [[88,110],[154,99],[234,98]]) {
      glow(x,y-40,43,"#efab7b");
      shape([[x-23,y],[x-19,y-17],[x-9,y-41],[x-2,y-21],[x+10,y-62],[x+23,y-26],[x+18,y]], "#c58872");
      stroke([[x-12,y-3],[x+1,y-17],[x+11,y-52]], warm, 3.5);
      orbit(x,y,26,7,-.1,"#e9b48c",2);
    }
    stroke([[21,119],[93,110],[113,118],[153,101],[195,112],[232,102],[301,121]], warm, 3);
    hero(249, 173, .98, "back", -1, 170, 116);
    dust(145, 69, 190, 21, warm);
  } else if (key === "finale") {
    hero(79, 151, .97, "side", 1, 139, 89);
    glow(213, 53, 130, "#f0b780");
    shape([[63,134],[99,106],[134,79],[235,13],[290,6],[308,17],[263,26],[224,48],[145,96],[106,121],[104,137]], "#df9d7c", "#f4c28f");
    shape([[97,125],[138,89],[227,30],[285,13],[309,15],[269,29],[226,43],[139,99],[115,122]], "#fde4af", null);
    stroke([[108,120],[162,78],[227,42],[297,18]], bloom, 5.5);
    stroke([[177,92],[246,51],[307,37]], "#dca18a", 2.3);
    flare(237,38,18);
    dust(226, 60, 142, 22, warm);
  } else if (key === "bulwark") {
    glow(159, 78, 126, "#acd3c7");
    for (const [x, y, size] of [[85,77,47],[233,77,47],[159,69,63]]) {
      const pane = [[x-size,y-size*.57],[x,y-size],[x+size,y-size*.57],[x+size*.82,y+size*.42],[x,y+size],[x-size*.85,y+size*.42]];
      shape(pane,"#698f9cbf","#c2d9cb",4.2);
      shape([[x,y-size],[x+size,y-size*.57],[x+size*.82,y+size*.42],[x,y+size]],"#c6ebd28f",null);
      orbit(x,y,size*.50,size*.47,-.2,"#d9e8d0",2);
      flare(x,y,13,pale);
    }
    hero(161, 159, .60, "back", 1, 172, 111);
    stroke([[27,111],[54,118],[86,117],[128,127],[164,125],[225,121],[281,112]], "#def0cb", 3.2);
  } else if (key === "selfdestruct") {
    glow(177, 65, 133, "#f0ad81");
    for (const [x,y,size] of [[12,73,16],[57,21,17],[114,9,13],[230,0,15],[319,45,17],[295,120,19]]) {
      shape([[174,77],[x-size,y+size*.6],[x,y-size],[x+size,y+size]], "#d59780", null);
    }
    orbit(169,70,57,50,-.22,"#f5c29a",4);
    orbit(169,70,79,60,-.13,"#ebb088",2);
    flare(174,69,42,"#f3d4a3");
    hero(164, 143, .71, "silhouette", 1, 180, 76);
    dust(179, 62, 252, 25, bloom);
  }

  mageFinishCardTexture(ctx, seed, ink);
  return true;
}
