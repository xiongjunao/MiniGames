"use strict";

const mageEventScenes = {
  taxman: ["alley", "ledger"], sleeper: ["vault", "statue"], eater: ["alley", "beast"],
  mirror: ["garden", "pool"], scale: ["alley", "scale"], twins: ["vault", "twins"],
  gambler: ["alley", "dice"], altar: ["vault", "altar"], healer: ["garden", "medicine"],
  shelf: ["study", "shelf"], mimic: ["vault", "chest"], scribe: ["study", "quill"], devil: ["study", "contract"],
  vault: ["vault", "treasury"], witch: ["study", "cauldron"], smith: ["study", "anvil"], resin: ["garden", "resin"]
};

const mageEventPalettes = {
  alley: ["#e9bf8c", "#b47869", "#865e60", "#443c45", "#e9aa73"],
  vault: ["#aeb3b4", "#7d788d", "#625f75", "#393648", "#f0c18d"],
  garden: ["#dce0a2", "#a0b19a", "#687e7a", "#394c50", "#ecdb9e"],
  study: ["#d8ae78", "#a17f70", "#795c61", "#453641", "#f2c68b"]
};

function mageDrawEventScene(canvas, key) {
  const [place, subject] = mageEventScenes[key];
  const [sky, mid, deep, ink, light] = mageEventPalettes[place];
  const ctx = canvas.getContext("2d");
  const draw = (points, fill, edge = ink, width = 3) => linePaintShape(ctx, points, fill, edge, width);
  const stroke = (points, color = ink, width = 3) => sketchStroke(ctx, points, color, width);
  const oval = (x, y, rx, ry, fill, edge) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    ctx.fillStyle = fill;
    ctx.fill();
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke(); }
  };
  const glow = (x, y, radius, color) => {
    const wash = ctx.createRadialGradient(x, y, 4, x, y, radius);
    wash.addColorStop(0, color + "cb");
    wash.addColorStop(1, color + "00");
    ctx.fillStyle = wash;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };
  const paper = (x, y, w, h, color = "#efd4a0") => {
    draw([[x,y+4],[x+w*.9,y],[x+w,y+12],[x+w-7,y+h],[x+9,y+h-3]], color);
    for (let i = 1; i <= 4; i++) stroke([[x+16,y+h*i/6],[x+w-22-(i%2)*14,y+h*i/6-3]], "#8c645e", 1.7);
  };
  const gem = (x, y, size, color = "#a5cec0") =>
    draw([[x,y-size],[x+size*.76,y-4],[x+size*.48,y+size*.65],[x-size*.48,y+size*.65],[x-size*.76,y-4]], color);

  const wash = ctx.createLinearGradient(0, 0, 0, 560);
  wash.addColorStop(0, sky);
  wash.addColorStop(.66, mid);
  wash.addColorStop(1, deep);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 600, 560);
  glow(310, 179, 260, light);

  if (place === "garden") {
    oval(334, 103, 56, 56, "#f1d893");
    draw([[0,332],[102,240],[164,275],[213,220],[287,274],[350,234],[448,265],[536,201],[600,236],[600,560],[0,560]], mid, deep);
    draw([[0,382],[74,321],[132,355],[179,301],[259,340],[330,307],[404,332],[469,285],[600,345],[600,560],[0,560]], deep, ink);
    for (const x of [23, 75, 496, 541, 575]) {
      const h = 103 + paperFleck(x) * 55;
      stroke([[x-8,405],[x,405-h],[x+7,405-h-27]], ink, 6);
      draw([[x-47,336-h/2],[x-32,311-h/2],[x+5,302-h/2],[x+31,325-h/2],[x+25,349-h/2],[x-10,353-h/2]], "#7f9276");
    }
  } else {
    draw([[0,0],[163,0],[190,199],[143,396],[0,510]], deep);
    draw([[600,0],[434,0],[409,200],[466,401],[600,510]], deep);
    draw([[159,385],[156,203],[198,103],[279,63],[359,73],[426,132],[449,221],[452,386],[403,390],[399,219],[382,164],[345,127],[285,113],[231,146],[206,208],[203,386]], mid);
    for (let i = 0; i < 5; i++) {
      const y = 43 + i * 73;
      stroke([[0,y],[146+i*3,y+19]], ink, 2);
      stroke([[600,y],[453-i*3,y+17]], ink, 2);
    }
    for (const x of [105, 501]) {
      glow(x, 217, 126, light);
      draw([[x-19,195],[x-13,184],[x+12,184],[x+20,195],[x+13,240],[x-14,240]], light);
      stroke([[x-15,196],[x+15,196],[x+12,225],[x-13,225],[x-15,196]], ink, 2);
    }
  }

  draw([[0,435],[113,396],[217,381],[385,384],[502,398],[600,426],[600,560],[0,560]], deep);
  for (let i = 0; i < 7; i++) {
    const x = 24 + 89 * i;
    stroke([[x,560],[300+(x-300)*.48,442],[300+(x-300)*.27,400]], ink + "99", 2);
  }
  for (const y of [441, 485, 536]) stroke([[0,y+9],[217,y],[409,y+1],[600,y+8]], ink + "a0", 2);
  oval(302, 431, 176, 35, ink + "65");
  glow(303, 302, 175, light);

  function figure(x, y, scale, robe, face = "#d4a789") {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    draw([[-70,99],[-51,33],[-30,19],[-40,-15],[-18,-52],[12,-60],[39,-38],[42,1],[30,24],[56,36],[74,99],[33,110],[-35,109]], robe);
    draw([[-27,-20],[-9,-37],[15,-35],[32,-18],[26,13],[9,27],[-15,17]], face);
    stroke([[-16,-7],[-9,-5]], ink, 5);
    stroke([[13,-7],[20,-5]], ink, 5);
    stroke([[-49,39],[-27,65],[-38,100]], light, 2);
    ctx.restore();
  }
  function chest(x, y) {
    draw([[x-111,y-16],[x+85,y-16],[x+124,y-50],[x-78,y-59]], "#d2a56b");
    draw([[x-111,y-16],[x+85,y-16],[x+71,y+61],[x-101,y+61]], "#ad7661");
    draw([[x+85,y-16],[x+124,y-50],[x+109,y+29],[x+71,y+61]], "#7f5a56");
    draw([[x-94,y-26],[x+80,y-27],[x+100,y-43],[x-76,y-48]], "#382e3b");
    for (let i = 0; i < 7; i++) {
      const x1 = x - 80 + i * 25;
      draw([[x1,y-23],[x1+13,y-24],[x1+8,y-9]], "#fde1a9", ink, 1);
    }
    draw([[x-21,y-15],[x+15,y-15],[x+13,y+29],[x-20,y+30]], "#e9bc71");
    oval(x-3,y+7,4,7,ink);
  }
  if (subject === "pool") {
    oval(302,390,157,70,"#baad88",ink);
    oval(302,382,132,55,"#75a9a7",ink);
    oval(302,382,106,36,"#94c0b7");
    for (let i = 0; i < 6; i++) stroke([[221+i*9,375+i*7],[281+i*2,370+i*7],[359-i*3,374+i*7]], "#d2e0af", 2);
    oval(324,367,21,9,"#eadca7");
    draw([[172,405],[151,382],[165,350],[190,369],[195,402]], "#aaa58e");
    draw([[419,409],[431,378],[460,365],[471,396],[449,422]], "#aaa58e");
  } else if (subject === "treasury") {
    draw([[211,412],[209,244],[258,188],[344,188],[395,241],[397,410]], "#363341");
    draw([[231,411],[232,247],[270,211],[327,211],[373,247],[373,411]], "#594453");
    for (const x of [243,272,300,328,357]) stroke([[x-1,251],[x,415]], "#b89c85", 3);
    chest(295,389);
    glow(300,325,91,"#b7759e");
    gem(302,321,39,"#bc7291");
    stroke([[278,328],[301,303],[328,328]], "#f2bcaa", 4);
  } else if (subject === "cauldron") {
    figure(348,278,1.08,"#656476");
    glow(260,318,120,"#b1c69a");
    draw([[175,345],[360,345],[340,416],[312,439],[222,439],[188,409]], "#565861");
    oval(266,344,96,29,"#4d555a",ink);
    oval(266,341,78,17,"#aab77f",ink);
    stroke([[273,346],[295,310],[317,281]], "#70584f", 10);
    for (const [x,y,s] of [[218,319,10],[241,293,12],[259,264,7],[283,289,9]]) oval(x,y,s,s,"#c6d4a8",ink);
  } else if (subject === "anvil") {
    figure(363,295,.91,"#8c5f59");
    draw([[145,405],[417,405],[449,436],[163,449]], "#745751");
    draw([[173,350],[370,348],[397,337],[377,376],[308,389],[313,409],[236,409],[244,380],[205,374]], "#777c87");
    stroke([[213,352],[361,351],[396,338]], "#cdd0d5", 3);
    gem(270,345,25,"#c99c78");
    stroke([[292,277],[326,302],[347,323]], "#8e6557", 10);
    draw([[271,259],[282,250],[315,271],[312,285],[295,295],[266,276]], "#9c9eac");
    for (const [x,y] of [[224,322],[256,285],[284,320],[314,336]]) stroke([[x,y],[x+7,y-11]], light, 3);
  } else if (subject === "resin") {
    draw([[193,431],[251,361],[240,281],[212,226],[153,199],[199,192],[268,225],[280,161],[267,105],[320,148],[329,217],[394,179],[460,156],[453,187],[366,238],[338,296],[346,376],[405,431],[340,417],[300,438],[255,414]], "#79624d");
    stroke([[281,186],[298,234],[286,298],[301,363],[287,400]], "#4b4747", 7);
    stroke([[357,219],[325,261],[326,305],[315,345],[333,391]], "#b38a60", 7);
    glow(308,341,98,"#e9af6d");
    draw([[292,306],[321,303],[327,341],[312,359],[297,345]], "#dda563");
    draw([[307,351],[319,368],[309,393],[298,390],[295,376]], "#efbd73");
    draw([[287,396],[300,394],[309,405],[298,418],[280,416]], "#7e9469");
  } else if (subject === "chest") {
    chest(296,367);
    glow(297,319,80,"#f4b057");
    for (const [x,y] of [[227,343],[250,325],[289,333],[339,319],[372,332]]) gem(x,y,13,"#efc475");
  } else if (subject === "statue" || subject === "twins") {
    const twins = subject === "twins";
    if (twins) { figure(210, 321, .97, "#8e94a7", "#bfc1b7"); figure(393, 321, .97, "#8e94a7", "#bfc1b7"); }
    else { figure(301, 287, 1.36, "#9294a4", "#c9b8ad"); gem(301,349,21); }
    if (twins) gem(301,383,23,"#d9b278");
    stroke([[253,405],[301,418],[348,397]], "#777086", 3);
  } else if (subject === "beast") {
    draw([[176,396],[173,337],[207,280],[267,259],[331,269],[381,299],[415,350],[427,396],[391,420],[225,421]], "#a98f85");
    draw([[235,350],[271,324],[332,326],[357,355],[337,387],[269,386]], ink);
    for (const x of [253,278,311,333]) draw([[x,342],[x+16,336],[x+9,359]], "#f4dfad", ink, 1);
    oval(254,302,8,6,ink); oval(334,301,8,6,ink);
    for (let i=0; i<6; i++) oval(377+i*11,416+i%2*7,11,6,"#e7b970",ink);
  } else if (subject === "ledger" || subject === "medicine" || subject === "dice") {
    if (subject === "ledger") {
      figure(179,315,.78,"#8d666b"); figure(429,318,.78,"#8d666b"); figure(300,286,1.12,"#9a5d59");
      paper(207, 345, 184, 93, "#e6c99a");
      stroke([[299,348],[300,431]], ink, 2);
    } else if (subject === "medicine") {
      figure(301,292,1.06,"#728c82");
      draw([[203,376],[390,375],[408,434],[229,442]], "#9a7155");
      draw([[271,369],[295,364],[307,413],[276,421]], "#c7d59d");
      draw([[315,365],[339,370],[335,413],[307,407]], "#addebf");
      stroke([[277,365],[292,361]], ink, 7); stroke([[320,361],[336,363]], ink, 7);
    } else {
      figure(302,282,1.12,"#5b657e");
      draw([[174,401],[216,369],[387,372],[438,404],[377,446],[229,450]], "#aa7c62");
      draw([[305,345],[337,363],[343,396],[314,419],[279,407],[265,374]], "#e0bd82");
      stroke([[305,345],[314,419],[337,363],[265,374],[343,396]], ink, 2);
      oval(304,378,4,4,ink);
    }
  } else if (subject === "scale" || subject === "altar") {
    if (subject === "scale") {
      figure(304,280,1,"#83907c");
      stroke([[303,415],[301,323],[225,308],[382,334]], "#e3be78", 8);
      stroke([[225,310],[194,376],[245,375],[225,310],[382,334],[358,389],[410,389],[382,334]], ink, 2.5);
      draw([[187,376],[250,375],[234,393],[204,393]], "#d5ab72");
      draw([[350,388],[417,388],[399,407],[367,406]], "#d5ab72");
    } else {
      draw([[160,406],[188,366],[389,366],[437,411],[400,452],[182,452]], "#9e888a");
      draw([[187,366],[231,342],[357,338],[389,366],[347,398],[228,400]], "#bd9d9a");
      stroke([[218,375],[259,369],[283,353],[306,365],[343,369],[370,378]], "#8b444f", 6);
      gem(296,316,31,"#b87786");
    }
  } else {
    const table = [[139,417],[192,364],[383,366],[455,419],[447,459],[154,461]];
    draw(table, "#a17864");
    if (subject === "shelf") {
      draw([[173,147],[411,148],[425,391],[164,391]], "#77585a");
      for (const row of [187, 256, 325]) {
        for (let i = 0; i < 7; i++) {
          const x = 184 + i * 31, w = 14 + paperFleck(i+row)*11, h = 28 + paperFleck(i*8+row)*23;
          draw([[x,row+45],[x+2,row+44-h],[x+w,row+40-h],[x+w+2,row+46]], ["#93949d","#b37a75","#c5a56f","#849583"][i%4], ink, 2);
        }
        stroke([[169,row+47],[418,row+47]], "#d5a881", 5);
      }
    } else if (subject === "quill") {
      paper(215, 355, 170, 91);
      draw([[278,377],[299,309],[332,268],[369,253],[350,294],[325,322],[300,336]], "#d9c3c9");
      stroke([[271,397],[299,331],[341,283]], ink, 3);
      oval(387,398,18,13,"#6f556b",ink);
    } else {
      glow(302,296,138,"#d49788");
      paper(203, 221, 192, 164);
      gem(300,350,20,"#b66970");
      for (const dx of [-158, 145]) stroke([[300+dx,302],[312+dx,284],[306+dx,266]], "#f1c58f", 2);
    }
  }

  for (let i = 0; i < 2050; i++) {
    ctx.globalAlpha = .035 + paperFleck(i + 1) * .065;
    ctx.fillStyle = i % 3 ? ink : light;
    ctx.fillRect(paperFleck(i * 3+1)*600,paperFleck(i * 7+4)*560,1+paperFleck(i*13)*2,1.3);
  }
  ctx.globalAlpha = 1;
}
