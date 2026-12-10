"use strict";

// 法力、奥能与牌堆题材。背景和纸纹仍由卡面绘制器统一上色。
const mageFlowCardArt = Object.freeze({
  wellspring: "vessel", convert: "vessel", overture: "scroll", twincast: "arrows",
  encore: "sigil", cascade: "tiles", triad: "orbit", transcribe: "book",
  zeroecho: "orbit", nullsap: "vessel", blank: "scroll", pact: "book",
  sagestone: "prism", improv: "scroll", stockpile: "book", glyphbook: "book",
  glyphchain: "sigil", ponder: "vessel", unbindmana: "vessel", manaburn: "flame",
  eureka: "sigil", retrieve: "scroll", seek: "book", gleanbolt: "arrows", review: "book"
});

function magePaintFlowCard(key, tools) {
  const { ctx, shape, stroke, ellipse, gem, star, ink, wash, pale } = tools;
  const cream = "#eee0b4", rim = "#fff1cb", blue = "#9ccbd2", amber = "#e7ac69";
  const brass = "#b88c59", parchmentShadow = "#ab856b", verdigris = "#6b9990";
  const trace = (start, control, end, color = pale, width = 2) => {
    const points = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12, u = 1 - t;
      return [u*u*start[0] + 2*u*t*control[0] + t*t*end[0],
        u*u*start[1] + 2*u*t*control[1] + t*t*end[1]];
    });
    stroke(points, color, width);
  };
  const shadow = (x, y, w) => ellipse(x, y, w, 9, ink + "66", null);
  const inlay = (x, y, s = 8, color = brass) => {
    shape([[x, y-s],[x+s,y],[x,y+s],[x-s,y]], color, ink);
    stroke([[x-s+1,y],[x,y-s+1],[x+s-1,y]], rim, 1);
  };
  const plate = (x, y, angle = 0, symbol = "", color = cream, size = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    shape([[-22,-29],[17,-27],[23,-23],[21,29],[-21,32],[-26,25]], parchmentShadow);
    shape([[-22,-31],[20,-29],[23,-24],[20,24],[-19,27],[-24,22]], color);
    stroke([[-17,-25],[14,-24],[18,-20],[16,19],[-16,22],[-19,18],[-17,-25]], wash, 1.15);
    if (symbol) {
      ctx.fillStyle = ink;
      ctx.font = "bold 26px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(symbol, 0, -1);
    }
    stroke([[-10,15],[9,14]], ink, 1.2);
    ctx.restore();
  };
  const vial = (x, y, liquid, level = 1) => {
    shape([[x-13,y-29],[x+12,y-29],[x+13,y-23],[x+9,y-20],[x+8,y-14],
      [x+16,y-4],[x+19,y+12],[x+13,y+24],[x-14,y+25],[x-20,y+16],[x-17,y+1],[x-9,y-15],[x-9,y-22]], "#c1cec0");
    const top = y + 18 - 22 * level;
    shape([[x-14,top],[x-5,top-2],[x+6,top+2],[x+15,top-1],
      [x+15,y+15],[x+10,y+20],[x-11,y+21],[x-15,y+14]], liquid, null);
    ellipse(x, y-28, 11, 4, parchmentShadow, ink);
    stroke([[x-10,y+16],[x-12,y+5],[x-9,y-1]], rim, 1.6);
    stroke([[x-8,y+20],[x+8,y+20],[x+13,y+16]], ink, 1);
  };
  const book = (x, y, fill = cream) => {
    shape([[x-66,y-23],[x-39,y-28],[x-2,y-16],[x+24,y-28],[x+63,y-23],
      [x+70,y+23],[x+25,y+20],[x,y+32],[x-25,y+27],[x-69,y+27]], ink);
    shape([[x-63,y-24],[x-40,y-34],[x-3,y-21],[x+24,y-32],[x+60,y-25],
      [x+65,y+18],[x+28,y+15],[x-1,y+26],[x-27,y+20],[x-64,y+22]], fill);
    stroke([[x-4,y-19],[x-3,y+3],[x-1,y+24]], parchmentShadow, 2);
    for (const dy of [-14, -5, 5]) {
      stroke([[x-51,y+dy],[x-31,y+dy-1],[x-17,y+dy+3]], wash, 1.35);
      stroke([[x+15,y+dy+2],[x+33,y+dy-2],[x+51,y+dy-3]], wash, 1.35);
    }
  };
  const pathSpark = (points, color = pale) => {
    stroke(points, ink, 6);
    stroke(points, color, 2.6);
  };
  // Position by the fingertip or grip, so the gesture meets the object.
  const gesture = (x, y, angle, scale = 1, pose = "hand") => {
    const face = Math.cos(angle) < 0 ? -1 : 1;
    const turn = Math.atan2(Math.sin(angle), Math.abs(Math.cos(angle)));
    const tip = pose === "grip" ? [15, 7] : [20, -4];
    magePaintHero(ctx, {
      x: x - face * scale * (tip[0]*Math.cos(turn) - tip[1]*Math.sin(turn)),
      y: y - scale * (tip[0]*Math.sin(turn) + tip[1]*Math.cos(turn)),
      scale, pose, face, aimX: Math.cos(angle), aimY: Math.sin(angle)
    });
  };

  const paintings = {
    wellspring() {
      shadow(167, 119, 83);
      shape([[117,103],[147,92],[193,96],[214,110],[199,123],[129,124]], brass);
      ellipse(166, 103, 45, 11, verdigris, ink);
      shape([[145,103],[149,83],[155,70],[145,60],[140,53],[185,53],[177,63],
        [171,72],[178,84],[184,103]], "#a39478");
      ellipse(164, 52, 40, 10, blue, ink);
      trace([162,53], [162,7], [197,30], blue, 5);
      trace([164,51], [134,15], [113,43], blue, 4);
      trace([164,62], [215,48], [204,103], rim, 2);
      trace([140,54], [112,77], [125,100], blue, 3);
      gesture(195, 31, 2.8, 1.1);
      gem(165, 34, 12, blue);
      star(197,30,7,rim); star(112,43,7,rim);
    },
    convert() {
      shadow(163, 111, 91);
      vial(101, 79, amber, .4);
      vial(223, 71, blue, .8);
      trace([101,51], [161,-11], [224,40], brass, 6);
      trace([101,51], [161,-11], [224,40], rim, 2);
      trace([223,96], [166,137], [109,107], verdigris, 5);
      trace([223,96], [166,137], [109,107], blue, 1.8);
      shape([[204,32],[224,40],[223,24]], amber);
      shape([[127,106],[109,107],[117,117]], blue);
      gesture(98, 78, -.25, 1.85, "grip");
      gesture(224, 78, -2.82, 1.7, "grip");
      inlay(161,70,13);
    },
    overture() {
      shadow(162,116,104);
      plate(102,92,-.44,"",parchmentShadow,.67);
      plate(205,58,.23,"",cream,1.16);
      trace([116,65],[142,3],[208,34], pale, 3);
      trace([244,62],[251,110],[167,103], amber, 5);
      shape([[167,103],[183,95],[183,109]], pale);
      gesture(167, 103, -.46, 2.18);
      star(159,57,11,rim);
    },
    twincast() {
      const wand = (x, y, tip, end, color, angle) => {
        pathSpark([[x-10,y+15],[x,y],tip], brass);
        gesture(x, y, angle, 1.32, "grip");
        star(tip[0],tip[1],15,color);
        trace(tip,[tip[0]+48,tip[1]-22],end,rim,4);
        star(end[0],end[1],7,rim);
      };
      wand(73,96,[128,65],[265,44],amber,-.35);
      wand(127,121,[183,92],[300,72],blue,-.68);
    },
    encore() {
      shadow(159,117,79);
      shape([[149,66],[191,65],[196,99],[207,112],[137,113],[152,101]], parchmentShadow);
      ellipse(172,68,27,9,cream,ink);
      for (const w of [36,62,88]) ellipse(174,57,w,39+w*.06,null,pale+"88",-.15);
      trace([172,65],[202,42],[190,23],amber,3);
      gesture(148, 69, -.21, 2.48);
      trace([148,69],[131,35],[168,24],amber,3);
      star(174,53,19,rim);
      star(82,76,7,pale); star(233,45,8,pale);
    },
    cascade() {
      shadow(173,119,107);
      plate(74,87,-.39,"Ⅰ",parchmentShadow,.75);
      plate(125,72,-.26,"Ⅱ",cream,.82);
      plate(181,67,-.06,"Ⅲ",cream,1);
      plate(228,67,.23,"Ⅲ",amber,.94);
      trace([58,101],[140,135],[257,69],pale,2.8);
      gesture(220, 88, -2.6, 1.5);
      star(209,28,13,rim);
    },
    triad() {
      ellipse(160,72,113,32,null,pale+"99",-.23);
      shape([[160,25],[246,101],[72,100]],wash+"99",pale);
      gem(161,34,18,amber); gem(244,96,18,blue); gem(76,97,18,"#b8cd97");
      shape([[160,44],[187,88],[132,88]],ink+"ae",pale);
      star(160,72,19,rim);
    },
    transcribe() {
      shadow(155,117,112);
      plate(103,82,-.16,"∑",cream,1.12);
      plate(218,75,.15,"∑","#d9dcb7",1.12);
      shape([[187,26],[168,37],[144,62],[147,75],[174,57],[189,35]],blue);
      pathSpark([[185,31],[160,58],[142,84]],rim);
      trace([131,78],[162,109],[192,79],amber,2.8);
      gesture(164, 55, 2.18, 1.58, "grip");
      star(143,86,7,pale);
    },
    zeroecho() {
      ellipse(146,64,46,32,null,pale,-.18);
      ellipse(146,64,34,24,ink+"b3",brass,-.18);
      ellipse(146,63,17,20,null,blue,-.24);
      trace([87,45],[134,6],[208,45],blue,2.7);
      trace([91,96],[155,125],[222,81],blue,2.4);
      plate(231,61,.31,"",cream,.63);
      gesture(235, 77, -2.69, 1.71, "grip");
      star(105,46,9,rim); star(224,32,7,rim);
    },
    nullsap() {
      shadow(161,117,83);
      ellipse(154,57,60,39,ink+"d1",pale,-.1);
      ellipse(154,58,37,27,null,blue+"b0",-.1);
      trace([94,45],[108,74],[148,70],blue,2);
      trace([212,54],[185,79],[163,67],blue,2);
      vial(157,89,blue,.65);
      gesture(143, 91, -.43, 1.61, "grip");
      gem(156,60,9,blue);
      star(113,49,7,pale); star(192,34,8,pale);
    },
    blank() {
      shadow(158,117,93);
      shape([[74,56],[106,34],[203,35],[229,26],[247,31],[249,43],[239,55],[230,90],
        [201,106],[110,98],[76,112],[74,102]],cream);
      shape([[74,102],[105,94],[111,99],[100,112],[76,112]],parchmentShadow);
      shape([[214,37],[229,26],[247,31],[249,43],[234,49]],parchmentShadow);
      stroke([[84,100],[113,90],[166,96],[204,92],[218,83]],rim,2);
      star(259,60,9,pale); star(61,53,7,pale);
    },
    pact() {
      shadow(154,116,110);
      book(149,85,"#d2b38e");
      pathSpark([[166,91],[190,70],[215,56],[239,31]],"#d29883");
      gesture(190, 69, -2.33, 1.9, "grip");
      shape([[242,30],[235,17],[247,24],[257,19],[252,33],[246,45],[238,49]],"#b07168");
      ellipse(188,96,11,8,"#ae665c",ink,-.2);
      inlay(188,95,4,"#d18669");
      star(227,43,8,amber);
    },
    sagestone() {
      shadow(160,110,87);
      shape([[100,95],[153,87],[209,94],[220,104],[194,118],[122,118]],parchmentShadow);
      ellipse(160,101,54,10,cream,ink);
      ellipse(163,59,59,22,null,pale+"8a",-.28);
      ellipse(163,59,58,22,null,pale+"8a",.27);
      gem(160,53,34,"#cbc79a");
      gem(215,50,8,blue);
      star(107,50,9,rim); star(203,81,7,rim);
    },
    improv() {
      const cards = [[89,77,-.48,"+"],[119,56,-.26,"×"],[162,64,-.03,"−"],[200,46,.26,"÷"],[238,69,.41,"?"]];
      for (const [x,y,angle,value] of cards) plate(x,y,angle,value,cream,.8);
      gesture(159, 98, -.95, 1.88);
      trace([128,83],[100,104],[89,80],blue,3.4);
      trace([159,98],[186,119],[240,93],blue,3.4);
      star(172,26,12,rim); star(253,40,9,pale);
    },
    stockpile() {
      shadow(159,120,110);
      shape([[62,77],[138,53],[239,65],[258,79],[237,118],[82,118]],parchmentShadow);
      shape([[67,76],[155,90],[252,78],[236,118],[83,118]],"#887257");
      plate(115,61,-.32,"×",cream,.76);
      plate(160,54,-.12,"+",cream,.9);
      plate(206,63,.23,"÷",cream,.79);
      shape([[68,77],[157,92],[250,81],[235,110],[84,111]],parchmentShadow);
      inlay(160,102,9);
      gesture(181, 42, 2.78, 1.58, "grip");
    },
    glyphbook() {
      shadow(160,119,100);
      book(160,88,"#d6d5aa");
      plate(160,44,-.08,"+",cream,.85);
      trace([109,80],[115,40],[141,35],blue,3);
      trace([208,81],[210,51],[176,38],amber,2.8);
      star(188,29,9,rim); star(114,42,7,pale);
    },
    glyphchain() {
      const chain = [[68,84,-.28,"+"],[131,61,-.18,"×"],[194,79,.05,"−"],[247,51,.27,"÷"]];
      for (let i = 0; i < chain.length - 1; i++) {
        const [x,y] = chain[i], [a,b] = chain[i+1];
        ellipse((x+a)/2,(y+b)/2,28,12,null,brass,(b-y)*.011);
        ellipse((x+a)/2,(y+b)/2,25,9,null,pale,(b-y)*.011);
      }
      for (const [x,y,angle,value] of chain) plate(x,y,angle,value,cream,.68);
      gesture(67, 98, -.36, 1.51, "grip");
      trace([49,93],[51,75],[76,67],pale,2);
      star(98,61,8,rim); star(220,62,7,rim);
    },
    ponder() {
      shadow(164,114,95);
      magePaintHero(ctx,{ x:77, y:149, scale:1.2, pose:"side", aimX:.82, aimY:.64 });
      vial(135,91,blue,.6);
      shape([[175,83],[188,73],[210,72],[234,78],[241,88],[226,104],[201,108],[175,101]],parchmentShadow);
      ellipse(207,81,31,8,amber,ink);
      trace([135,61],[166,21],[203,75],blue,4);
      trace([142,59],[173,25],[198,64],rim,1.8);
      gem(166,49,13,amber);
      star(209,72,10,rim);
    },
    unbindmana() {
      shadow(162,113,97);
      vial(102,78,blue,.8); vial(227,82,amber,.7);
      for (const [x,y,a] of [[128,67,.2],[144,75,.4],[185,70,-.44],[202,62,-.27]]) {
        ellipse(x,y,12,7,null,brass,a);
        ellipse(x,y,11,6,null,rim,a);
      }
      pathSpark([[155,49],[164,40],[169,27]],blue);
      pathSpark([[171,84],[166,95],[162,109]],amber);
      gesture(151, 68, -.53, 1.3);
      gesture(179, 69, -2.57, 1.29);
      star(165,67,17,rim);
    },
    manaburn() {
      gesture(100, 91, -.46, 2.2);
      shape([[100,91],[114,62],[137,64],[151,35],[166,49],[213,24],[211,38],[286,17],
        [258,48],[296,65],[255,77],[245,98],[207,85],[172,109],[146,94],[111,105]],"#cc8062");
      shape([[100,92],[144,79],[155,56],[174,67],[238,30],[230,49],[269,63],
        [243,66],[230,80],[207,73],[161,98],[130,90]],amber,null);
      shape([[102,93],[152,82],[162,70],[178,76],[238,52],[222,69],[178,87],[143,92]],rim,null);
      star(148,38,8,pale); star(278,87,8,pale);
    },
    eureka() {
      shadow(160,112,94);
      magePaintHero(ctx,{ x:116,y:176,scale:1.44,pose:"front",aimX:.8,aimY:-.7 });
      plate(190,95,-.19,"",cream,.83);
      plate(219,84,.16,"",cream,.86);
      trace([162,79],[205,47],[242,77],amber,2.7);
      star(202,46,33,amber); star(202,46,20,rim);
      for (const [x,y] of [[169,45],[245,33],[255,86],[187,19]]) star(x,y,8,pale);
    },
    retrieve() {
      shadow(174,116,110);
      shape([[59,84],[103,72],[146,76],[154,95],[126,110],[62,108]],wash);
      plate(91,94,-.31,"",parchmentShadow,.58);
      plate(169,64,-.45,"↶",cream,1.12);
      trace([107,101],[139,110],[156,86],blue,4);
      shape([[156,86],[141,92],[154,98]],blue);
      gesture(192, 72, -2.77, 2.6, "grip");
      star(142,39,11,rim);
    },
    seek() {
      shadow(147,120,92);
      plate(112,88,-.2,"",parchmentShadow,.81);
      plate(128,82,-.3,"",cream,.82);
      plate(155,66,-.08,"×",cream,.94);
      ellipse(205,62,30,25,blue+"5c",ink,-.14);
      ellipse(205,62,29,24,null,brass,-.14);
      ellipse(201,58,21,16,null,rim,-.14);
      pathSpark([[223,79],[246,101],[263,109]],brass);
      gesture(256, 107, -2.47, 1.67, "grip");
      gem(78,54,13,blue); gem(90,36,8,amber);
    },
    gleanbolt() {
      shadow(137,117,91);
      plate(95,93,-.28,"",parchmentShadow,.72);
      plate(157,79,-.42,"",cream,.72);
      gesture(77, 100, -.41, 1.86);
      pathSpark([[77,100],[106,84],[158,61],[243,33]],amber);
      shape([[242,33],[214,33],[227,46],[256,27]],rim);
      trace([136,80],[179,106],[220,63],blue,2.5);
      star(185,50,10,rim); star(250,25,8,pale);
    },
    review() {
      shadow(167,119,112);
      book(170,90,"#d6c49e");
      plate(113,75,-.42,"",parchmentShadow,.66);
      plate(199,49,.23,"",cream,.74);
      trace([96,75],[117,17],[211,23],blue,3.5);
      shape([[211,23],[199,20],[204,32]],blue);
      gesture(146, 98, -.72, 1.86);
      star(232,42,8,rim); star(140,28,6,pale);
    }
  };
  paintings[key]();
}
