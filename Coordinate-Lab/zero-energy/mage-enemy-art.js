"use strict";

const mageEnemyPortraits = {
  沉默妖精: (shape, line, wind, reach) => {
    shape([[9,43],[29,35],[40,38],[35,20],[59,24],[72,13],[84,29],[94,32],[84,43],[73,46],[65,58],[41,62],[28,52]], "#ddbea4");
    shape([[26,36],[44,31-wind*14],[66,39],[55,60+reach*8],[23,51]], "#f4dcaa");
    line([[23,39],[40,47],[59,39],[66,40]], "#a96a57");
    shape([[69,41],[80,41],[83,67],[73,61],[68,67]], "#ca826c");
    shape([[65,40],[68,35],[76,35],[80,40],[76,46],[68,46]], "#a95559");
    line([[74,30],[77,31]]);
  },
  书页精: (shape, line, wind, reach) => {
    shape([[12,37],[31,28],[34,14],[52,27],[59,18],[78,31],[91,30],[79,42],[69,48],[72,56],[54,52],[47,61],[31,56],[20,62]], "#e0bea6");
    shape([[12,37-wind*15+reach*11],[31,28-wind*10],[43,35],[31,46],[20,44+reach*8]], "#f2ddbc");
    shape([[60,48],[79,44],[72,56],[57,64],[54,57]], "#c69b93");
    line([[35,17],[43,35],[54,37],[45,46],[46,56]], "#9b615d");
    line([[67,32],[71,34],[75,32]]);
  },
  蓄能软泥: (shape, line) => {
    shape([[17,59],[20,42],[33,34],[49,33],[57,41],[71,39],[87,46],[90,58],[80,64],[56,60],[39,68],[26,64]], "#bba6c9");
    shape([[29,43],[29,23],[43,12],[62,11],[72,24],[70,40],[60,49],[45,52]], "#e2c7de");
    shape([[35,32],[45,29],[55,36],[64,34],[63,42],[53,47],[43,47]], "#9479aa");
    line([[57,22],[66,15],[75,17]], "#86678e");
    line([[76,49],[79,51],[82,49]]);
    line([[23,57],[16,63],[15,68]]);
  },
  魔藤: (shape, line, wind, reach) => {
    shape([[21,65],[35,51],[37,37],[56,24],[53,12],[64,8],[81,18],[78,32],[67,40],[51,45],[51,56],[69,63],[54,68],[40,65],[28,69]], "#899c87");
    shape([[38,48],[22-reach*7,47],[11-reach*7,28-wind*13+reach*14],[28,29-wind*6],[43,37]], "#c1c8a1");
    shape([[65,37],[77,38],[89,33],[91,45],[79,53],[61,48]], "#a0ad8b");
    shape([[58,22],[66,17],[75,21],[74,28],[65,32],[57,29]], "#e5d2ae");
    line([[63,24],[66,27],[70,24]], "#645373");
    line([[15,32],[25,38],[39,42]], "#667f6d");
  },
  石蹄兽: (shape, line) => {
    shape([[12,57],[19,38],[32,21],[57,15],[71,25],[75,42],[90,47],[91,58],[82,63],[77,67],[65,67],[64,60],[36,62],[32,67],[19,67]], "#d5af8b");
    shape([[24,43],[33,26],[55,20],[68,31],[63,51],[44,57],[29,53]], "#ecd4aa");
    line([[30,48],[55,25],[64,31]], "#966c57");
    for (let i = 0; i < 4; i += 1) line([[36 + i * 6, 43 - i * 5],[40 + i * 6, 47 - i * 5]], "#966c57");
    shape([[72,44],[75,35],[86,37],[81,48]], "#e5c69f");
    line([[81,50],[85,51]]);
  },
  镜像傀儡: (shape, line) => {
    shape([[18,65],[26,44],[29,28],[43,15],[51,8],[59,15],[71,21],[79,42],[82,64],[68,57],[51,67],[34,58]], "#a9b3c2");
    shape([[31,29],[41,19],[57,17],[70,27],[71,40],[61,51],[44,52],[32,43]], "#e6dec4");
    shape([[37,32],[53,20],[65,25],[66,30],[40,42]], "#f6edcf");
    line([[52,43],[56,37],[49,34],[51,28]], "#635f79");
    line([[26,42],[18,60],[26,65]]);
  },
  魔像监工: (shape, line, wind, reach) => {
    shape([[17,66],[24,37],[36,30],[32,21],[43,12],[63,15],[69,27],[67,38],[74,46],[83,63],[67,67],[51,57],[37,66]], "#ba9ba9");
    shape([[38,25],[44,18],[58,19],[64,28],[59,35],[43,34]], "#edd6ae");
    line([[43,27],[49,30],[57,28]]);
    const ruler = points => points.map(([x,y]) => [x-16*reach,y-(67-y)*wind*.42+(67-y)*reach*.6]);
    shape(ruler([[60,59],[69,46],[71,51],[86,31],[93,36],[86,47],[89,50],[72,65],[66,67]]), "#d6b477");
    line(ruler([[72,57],[77,60],[73,57],[80,52],[83,54],[80,52],[85,46],[88,47]]), "#805c4f");
  },
  奇偶审判官: (shape, line) => {
    shape([[24,65],[33,45],[31,24],[43,16],[53,11],[65,16],[72,25],[69,43],[79,64],[67,68],[52,59],[39,68]], "#aba1bf");
    shape([[34,26],[42,18],[52,18],[52,43],[41,43],[34,37]], "#f0d9b2");
    shape([[52,18],[63,19],[69,26],[68,37],[62,43],[52,43]], "#c295ae");
    line([[40,31],[45,33]]);
    line([[59,31],[64,29]]);
    shape([[13,40],[22,38],[24,55],[15,53]], "#d9ba83");
    shape([[77,38],[86,35],[90,50],[81,55]], "#dbc6d1");
    line([[17,45],[21,44]]);
    line([[81,42],[85,41],[82,46],[86,45]]);
  },
  回廊守门人: (shape, line, wind, reach) => {
    shape([[10,66],[19,43],[18,31],[36,23],[37,14],[46,15],[53,5],[61,15],[73,13],[75,24],[87,33],[86,45],[94,66],[73,66],[53,59],[34,67]], "#ab8296");
    shape([[31,34],[38,26],[54,21],[68,25],[75,34],[69,47],[55,52],[39,47]], "#e8c7a9");
    shape([[48,46],[48,33],[55,29],[63,34],[62,46]], "#875a71");
    line([[35,35],[43,36]]);
    line([[67,34],[72,33]]);
    const rise = wind * 22 - reach * 6;
    shape([[13,64],[18,46-rise],[27,42-rise],[33,49-rise],[32,61],[23,68]], "#c59aa3");
    shape([[78,62],[73,48-rise],[82,40-rise],[90,48-rise],[94,64],[86,68]], "#c59aa3");
  }
};

// 画像共用纸面上的铅线、浅色墨块和排线；动作改变部位的轮廓。
const mageEnemyPalettes = {
  soot: ["#756682", "#9f87a4", "#d0b7ba", "#513e58"],
  paper: ["#bc8a79", "#e6c39b", "#f6e6be", "#704851"],
  fern: ["#77836f", "#a7a986", "#e0c598", "#465a56"],
  clay: ["#a76d6b", "#c38d84", "#e7be9e", "#693f51"],
  stone: ["#7d7e90", "#a5a2a8", "#d6c7b7", "#504454"],
  star: ["#686286", "#9f91b6", "#e6cb9e", "#4d3b66"],
  ember: ["#9f534e", "#c47761", "#efbd88", "#63384b"],
  bone: ["#99818a", "#d4bba5", "#f7e4b7", "#634957"],
  glass: ["#718790", "#aac3b9", "#e5e0ba", "#455c6b"],
  brass: ["#8c745d", "#c8a475", "#f2d49b", "#5d4652"]
};

function mageEnemyBird(brush, pose, variant) {
  const { shape, line, dot, dark, mid, light } = brush;
  const flap = pose.flap;
  shape([[53,47],[41,64],[25,67],[29,58],[19,61],[33,48],[44,42]], dark);
  shape([[22,44],[40,34],[55,32],[58,22],[71,16],[80,24],[82,32],[95,37],[83,41],[75,39],[67,52],[51,58],[35,56]], mid);
  shape([[22,40],[12,24-flap*15],[27,25-flap*13],[39,19-flap*12],[53,27-flap*8],[60,41],[45,46],[32,53]], dark);
  shape([[19,28-flap*13],[33,29-flap*12],[47,27-flap*9],[51,34-flap*7],[38,35-flap*6],[29,40-flap*6]], mid);
  line([[28,33-flap*9],[37,35-flap*7],[46,34-flap*5]]);
  line([[36,44-flap*4],[44,41-flap*3],[53,41]]);
  shape([[80,32],[94,36],[89,39],[79,39]], light);
  const claw = pose.reach * 11;
  line([[53,55],[55+claw,62-claw*.5],[63+claw,63-claw*.5],[66+claw,59-claw*.5]]);
  line([[64,51],[68+claw,57-claw*.5],[76+claw,55-claw*.5]]);
  dot(73,28,2.5,light);
  dot(74,28,1.25);
  if (variant === "crest") shape([[61,23],[58,13],[66,17],[68,9],[74,16],[81,12],[80,24]], dark);
  if (variant === "sentinel") shape([[57,22],[64,14],[76,16],[82,23],[71,22],[63,28]], light);
  if (variant === "familiar") {
    shape([[62,22],[57,12],[67,17],[68,25]], light);
    line([[58,39],[62,43],[66,40]], light);
    dot(38,18-flap*11,2.7,light);
  }
}

function mageEnemyPaper(brush, pose, variant) {
  const { shape, line, dark, mid, light } = brush;
  const folding = pose.wind * 9 - pose.reach * 8 + pose.flap * 5;
  shape([[14,34],[24,17-folding],[50,24],[72,17],[90,31-folding],[81,56],[51,63],[21,53]], dark);
  shape([[19,30],[29,16-folding],[50,26],[49,57],[28,49],[17,51]], mid);
  shape([[50,26],[71,15],[88,29-folding],[79,51],[50,57]], light);
  for (const offset of [0, 6, 12]) {
    line([[24,30+offset-folding*.4],[43,35+offset]], dark, 1.15);
    line([[57,32+offset],[67,29+offset],[78,29+offset-folding*.4]], mid, 1.1);
  }
  shape([[63,32],[71,28],[80,31],[73,39],[65,38]], variant === "runed" ? "#957aa0" : dark);
  line([[70,31],[73,36],[77,31]], light, 1.2);
  shape([[47,54],[56,53],[60,65],[54,63],[49,70]], "#a05760");
}

function mageEnemySlime(brush, pose, variant) {
  const { shape, line, dot, dark, mid, light } = brush;
  const hump = 18 + pose.reach * 8 - pose.wind * 4;
  const slide = pose.reach * 9;
  shape([[9,60],[24,53],[28,39],[40,hump+5],[56,hump],[68,hump+9],[77+slide,46],[89,52],[90,63],[71,66],[60,62],[44,68],[31,64],[15,67]], mid);
  shape([[29,45],[42,hump+8],[56,hump+4],[64,hump+11],[54,hump+13],[48,hump+20],[31,50]], light);
  shape([[17,58],[32,58],[46,62],[63,57],[77,61],[87,56],[88,62],[71,66],[60,62],[44,68],[31,64],[15,67]], dark);
  dot(57+slide,42,2.2);
  dot(68+slide,45,2.2);
  line([[60+slide,50],[64+slide,54],[71+slide,51]]);
  dot(37,43,2,light);
  dot(41,39,1.4,light);
  if (variant === "spike") {
    shape([[33,36],[31,20],[42,29]], light);
    shape([[44,hump+4],[50,10],[56,hump+1]], light);
    shape([[59,hump+2],[72,15],[69,hump+11]], light);
  }
  if (variant === "coin") {
    shape([[51,49],[57,42],[70,43],[76,50],[72,58],[57,59]], dark);
    dot(60,51,4,light);
    dot(69,54,3,light);
    dot(45,32,4.5,"#d4b470");
    line([[44,29],[46,34]], dark, 1.1);
  }
}

function mageEnemyArmored(brush, pose, variant) {
  const { shape, line, dot, dark, mid, light } = brush;
  const step = pose.step * 6;
  const lift = pose.kind === "guard" ? pose.energy * 12 : pose.wind * 4;
  const swing = pose.reach * 15;
  if (variant === "knight") {
    shape([[41,23],[27,36],[21,50],[11,66],[31,62],[40,67],[49,62],[54,34]], dark);
    line([[34,32],[29,48],[21,57]], mid, 2);
  }
  shape([[34,47],[48,49],[43+step,62],[44+step,67],[29+step,67],[30+step,60]], dark);
  shape([[51,49],[66,46],[68-step,59],[76-step,65],[61-step,67],[57-step,61]], mid);
  shape([[31,30],[44,21],[62,23],[72,33],[65,52],[48,58],[35,49]], mid);
  shape([[41,30],[55,29],[65,38],[57,49],[46,49],[38,41]], light);
  line([[43,38],[53,43],[61,39]], dark);
  shape([[39,22],[41,13],[51,8],[62,12],[69,22],[65,30],[51,33],[40,28]], dark);
  shape([[45,20],[53,15],[64,20],[62,26],[48,27]], light);
  line([[50,23],[57,23],[62,21]], dark, 2.2);
  if (variant === "horn" || variant === "thorn" || variant === "knight") {
    shape([[44,18],[35,8],[46,11],[51,14]], light);
    shape([[63,17],[72,9],[70,19],[66,22]], light);
  }
  if (variant === "knight") {
    shape([[47,16],[49,6],[56,2],[67,5],[59,8],[56,14]], "#ab6075");
    line([[44,43],[48,33],[54,44],[58,34],[62,40]], dark, 1.6);
  }
  if (variant === "stone" || variant === "star") {
    shape([[56,33],[65,43],[54,53],[44,44]], dark);
    shape([[55,35],[61,43],[54,49],[49,43]], light);
    line([[55,36],[55,46],[52,49]], mid);
  }
  shape([[61,30],[72,28],[78+swing*.55,35-pose.wind*9],[73+swing,45-pose.wind*8],[67+swing*.55,39]], mid);
  const hand = points => points.map(([x,y]) => [x+swing*.7,y-pose.wind*Math.min(y*.63,17)+swing*.18]);
  if (variant === "claw") {
    shape(hand([[72,35],[89,30],[86,37],[91,40],[82,45],[72,44]]), light);
  } else if (variant === "knight") {
    shape(hand([[71,46],[77,47],[81,40],[87,43],[86,38],[83,36],[93,18],[92,8],[86,11],[78,32],[72,30],[72,36],[77,38]]), light);
    line(hand([[78,39],[90,13]]), "#a3586f", 1.4);
  } else {
    shape(hand([[72,43],[77,44],[91,14],[90,7],[85,10],[73,35],[69,33],[67,38],[73,41]]), light);
    line(hand([[76,39],[87,15]]), dark, 1);
  }
  const shield = points => points.map(([x,y]) => [x+(pose.kind === "guard" ? lift*.9 : 0),y-lift]);
  shape(shield([[13,33],[23,27],[38,31],[39,45],[34,55],[25,62],[17,52]]), dark);
  shape(shield([[18,34],[25,31],[34,34],[34,45],[26,55],[21,45]]), mid);
  line(shield([[22,40],[29,38],[27,47]]), light, 2.3);
  dot(31,48-lift,1.5,light);
}

function mageEnemyRogue(brush, pose, variant) {
  const { shape, line, dot, dark, mid, light } = brush;
  const reach = pose.reach * 12 + (pose.kind === "rob" ? pose.energy * 8 : 0);
  const step = pose.step * 8;
  shape([[24,62],[35,50],[43,54],[46,64],[35+step,69],[20+step,67]], dark);
  shape([[52,51],[67,52],[66-step,62],[76-step,67],[57-step,67]], dark);
  shape([[27,46],[33,34],[46,28],[63,31],[72,45],[60,58],[33,56]], mid);
  shape([[33,34],[36,20],[44,12],[60,14],[73,26],[68,39],[52,40],[42,36]], dark);
  shape([[42,26],[53,20],[64,24],[69,30],[65,35],[53,37],[44,32]], light);
  shape([[40,28],[30,22],[33,35],[45,35]], mid);
  shape([[68,27],[77,23],[73,35],[65,34]], mid);
  line([[51,31],[55,32],[60,30],[65,30]], dark, 2.2);
  shape([[62,38],[72,34],[75+reach,37],[82+reach,32],[87+reach*.45,36],[83+reach*.45,45],[72,48],[67,43]], light);
  shape([[29,44],[40,43],[47,54],[43,61],[23,58],[19,52]], dark);
  line([[27,48],[39,51],[43,55]], light);
  if (variant === "paper") shape([[35,18],[47,11],[58,12],[69,19],[53,17],[44,24]], mid);
  if (variant === "blade") {
    shape([[77+reach,35],[90,24-pose.wind*12],[95,25-pose.wind*12],[88,36],[81+reach*.5,40]], light);
  }
  dot(49,46,3,light);
}

function mageEnemyCaster(brush, pose, variant) {
  const { shape, line, dot, dark, mid, light } = brush;
  const cast = pose.energy * 11 + pose.wind * 5;
  const drift = pose.step * 3;
  shape([[13,65],[28,45],[28,28],[44,20],[50,9],[61,17],[65,26],[72,33],[72,50],[89,66],[70,62],[58,69],[45,64],[32,69]], dark);
  shape([[23,62],[37,44],[38,56],[44,51],[48,59],[53+drift,52],[64,59],[73,63],[61,66],[46,62],[34,66]], mid);
  shape([[32,26],[39,16],[49,15],[57,8],[65,22],[62,35],[52,43],[38,39]], mid);
  shape([[36,28],[45,22],[54,21],[62,26],[59,36],[49,41],[42,36]], light);
  line([[42,30],[46,32],[51,29],[56,30]], dark, 2.4);
  shape([[20,55],[20,41-cast*.4],[11,34-cast],[16,29-cast],[26,40-cast*.4],[33,47],[33,53]], mid);
  shape([[64,41],[71,40],[78,29-cast],[85,31-cast],[84,42],[72,52],[64,49]], mid);
  const staff = [[82,61],[82,40-cast*.5],[86,15-cast*.5]];
  line(staff, dark, 3);
  line(staff, light, 1.3);
  if (variant === "flask") {
    shape([[81,14-cast*.5],[90,14-cast*.5],[88,20-cast*.5],[94,28-cast*.5],[90,35-cast*.5],[79,33-cast*.5],[78,28-cast*.5],[83,21-cast*.5]], light);
    shape([[81,28-cast*.5],[92,27-cast*.5],[89,33-cast*.5],[82,32-cast*.5]], "#9b9f7d");
  } else {
    shape([[80,18-cast*.5],[85,8-cast*.5],[92,15-cast*.5],[90,23-cast*.5],[84,25-cast*.5]], mid);
    dot(86,17-cast*.5,2.9,light);
  }
  if (variant === "star" || variant === "lich") {
    shape([[32,26],[36,17],[35,9],[45,15],[51,5],[57,14],[67,8],[64,22],[53,25],[43,23]], light);
    line([[43,44],[50,47],[61,42]], light);
  }
  if (variant === "star") {
    for (const [x,y,size] of [[32,54,2],[50,54,3],[61,57,2],[57,61,1],[39,63,1]]) dot(x,y,size,light);
  }
  if (variant === "lich") line([[44,36],[50,34],[55,36]], dark, 2.1);
}

function mageEnemyBeast(brush, pose, variant) {
  const { shape, line, dot, dark, mid, light } = brush;
  const stride = pose.step * 7;
  const prowl = pose.wind * 5;
  const lunge = pose.reach * 7;
  shape([[32,43],[24,42],[11,30],[8,35],[17,49],[30,55],[45,52]], dark);
  shape([[26,42],[40,31+prowl],[58,35+prowl],[67,32],[77,40],[78,54],[67,60],[46,58],[34,55]], mid);
  shape([[33,50],[45,57],[47-stride*.55,61],[48-stride*.55,65],[39-stride*.55,64],[34-stride*.55,58]], mid);
  shape([[65,51],[74,49],[76+stride*.55,57],[78+stride*.55,62],[70+stride*.55,63],[64+stride*.55,58]], dark);
  shape([[29,49],[40,53],[38+stride,62],[43+stride,66],[29+stride,68],[25+stride,61]], dark);
  shape([[63,51],[73,48],[74-stride,60],[85-stride,65],[81-stride,68],[68-stride,65],[64-stride,60]], mid);
  shape([[60,35],[64,24-pose.flap*5],[74,20],[81+lunge*.5,24],[86+lunge*.5,35],[93+lunge*.5,42],[86+lunge*.5,49],[76,49],[68,42]], mid);
  shape([[65,26],[64,15],[75,21],[72,29]], dark);
  shape([[77,23],[82,15],[84,30]], light);
  shape([[75,36],[85+lunge*.5,37],[93+lunge*.5,42],[86+lunge*.5,47],[76,44]], light);
  dot(81+lunge*.5,32,2.4,light);
  dot(82+lunge*.5,32,1.15);
  line([[82+lunge*.5,44],[89+lunge*.5,44]], dark);
  if (variant === "dragon" || variant === "fire") {
    shape([[35,40],[31,25-pose.flap*9],[18,16-pose.flap*12],[37,16-pose.flap*12],[49,27-pose.flap*6],[53,40],[46,37]], dark);
    line([[31,24-pose.flap*9],[40,23-pose.flap*10],[46,32-pose.flap*5]], light);
    shape([[48,34],[53,22],[58,34],[62,25],[67,35]], light);
    dot(55,45,2.1,light);
  }
  if (variant === "griffin") {
    shape([[31,41],[18,21-pose.flap*14],[31,25-pose.flap*13],[34,16-pose.flap*14],[44,27-pose.flap*8],[56,37],[46,42]], light);
    line([[27,27-pose.flap*12],[36,35-pose.flap*8],[45,36-pose.flap*6]], dark, 1.1);
    shape([[83,37],[95,39],[92,48],[86,43],[80,42]], "#d9a677");
  }
  if (variant === "dragon") {
    shape([[17,46],[11,38],[5,45],[12,50],[23,52]], light);
    shape([[67,23],[67,15],[73,11],[71,22]], light);
    dot(60,43,1.75,light);
    dot(55,48,1.35,light);
    if (pose.kind === "curse" || pose.kind === "grow") {
      const flare = 12 * pose.energy;
      shape([[87,43],[92,39-flare*.5],[96,36-flare],[98,42-flare*.4],[95,50],[88,47]], "#cd806e");
    }
  }
  if (variant === "star") {
    line([[39,40],[43,45],[49,39],[55,45],[60,41]], light, 2);
    dot(57,47,1.9,light);
  }
}

function mageEnemySpecter(brush, pose, variant) {
  const { shape, line, dot, dark, mid, light } = brush;
  const pull = pose.reach * 11;
  const lift = pose.energy * 9;
  shape([[12,57],[26,52],[26,39],[35,30],[39,19],[53,14],[65,20],[73,31],[73,45],[85,52],[91,63],[79,58],[68,67],[57,60],[46,70],[39,63],[26,68]], dark);
  shape([[27,55],[39,45],[42,54],[46,49],[49,61],[58,54],[62,59],[74,51],[79,59],[69,64],[56,58],[46,66],[39,60],[32,65]], mid);
  shape([[37,35],[42,24],[52,21],[64,27],[66,35],[57,43],[47,46]], light);
  line([[44,33],[48,35],[53,31],[58,34],[63,31]], dark, 2.4);
  shape([[66,42],[75,36-lift],[80+pull,34-lift],[93+pull*.35,39-lift],[89+pull*.5,43-lift],[81+pull,42-lift],[74,48]], mid);
  line([[29,51],[36,48],[38,44]], light, 1.4);
  if (variant === "veil") {
    shape([[37,31],[38,16],[50,12],[67,19],[72,30],[63,27],[54,21],[45,24]], mid);
    shape([[33,35],[43,27],[43,46],[37,57],[29,61]], mid);
    dot(50,47,2.2,light);
  }
  if (variant === "void") {
    shape([[40,36],[45,26],[59,26],[63,35],[53,42]], dark);
    line([[49,35],[55,31],[58,34]], light, 1.8);
    dot(65,25,1.8,light);
  }
  if (variant === "mirror") {
    shape([[49,23],[61,28],[65,35],[56,43],[46,44],[51,34]], mid);
    line([[53,28],[49,33],[56,36],[51,40]], light);
  }
}

function mageEnemyCrystal(brush, pose, variant) {
  const { shape, line, dot, dark, mid, light } = brush;
  const spread = pose.energy * 8;
  const low = pose.wind * 5;
  shape([[27,57],[36,47],[39,61],[34,68],[23,66]], dark);
  shape([[65,45],[76,54],[75,66],[62,68],[57,59]], dark);
  shape([[18-spread,43],[29-spread*.6,29],[41,40],[31,56]], mid);
  shape([[63,38],[77+spread*.6,27],[88+spread,43],[72,54]], mid);
  shape([[29,38],[41,20+low],[53,12+low],[68,24+low],[76,40],[65,58],[52,63],[36,53]], dark);
  shape([[41,20+low],[53,12+low],[60,31],[50,45],[29,38]], mid);
  shape([[60,31],[68,24+low],[76,40],[65,58],[50,45]], mid);
  shape([[53,27],[68,33],[72,40],[60,47],[48,42],[43,34]], light);
  shape([[57,30],[65,34],[67,40],[59,45],[53,41],[52,34]], variant === "eye" ? "#b17d91" : dark);
  dot(61,36,2.5,light);
  line([[43,24+low],[37,33],[46,36]], light, 1.3);
  if (variant === "meteor") {
    shape([[28,30],[18,10],[35,19],[45,9],[47,23],[36,37]], "#c88b73");
    line([[29,25],[27,17],[37,25]], light, 1.25);
  }
}

function mageEnemyColossus(brush, pose) {
  const { shape, line, dot, dark, mid, light } = brush;
  const reach = pose.reach * 10;
  const up = pose.wind * 10 + pose.energy * (pose.kind === "guard" ? 8 : 0);
  const step = pose.step * 6;
  shape([[23,45],[40,48],[39-step,58],[34-step,69],[20-step,68],[18-step,62]], dark);
  shape([[59,49],[76,46],[80+step,63],[77+step,69],[61+step,67],[57+step,60]], mid);
  shape([[17,41],[27,23],[41,23],[48,14],[63,20],[75,24],[81,39],[68,56],[51,62],[34,56]], mid);
  shape([[39,18],[43,10],[57,7],[65,14],[65,27],[55,32],[42,27]], dark);
  line([[44,20],[50,22],[56,18],[61,20]], light, 2.4);
  shape([[39,37],[46,31],[55,32],[65,39],[61,50],[51,56],[43,51]], dark);
  shape([[45,40],[52,35],[60,40],[57,48],[51,51],[46,46]], "#d89167");
  line([[49,45],[52,38],[54,43],[57,42]], "#f3d7a5", 1.5);
  line([[29,43],[32,41],[35,46],[39,47]], dark, 1.3);
  line([[62,51],[67,45],[72,49]], dark, 1.2);
  const leftFist = points => points.map(([x,y]) => [x,y-up*.6]);
  const rightFist = points => points.map(([x,y]) => [x+reach*.55,y-up]);
  shape(leftFist([[7,44],[14,34],[25,35],[29,45],[25,55],[13,58],[7,54]]), dark);
  shape(rightFist([[70,39],[77,31],[88,34],[93,44],[89,54],[78,57],[71,49]]), dark);
  shape(leftFist([[9,45],[16,38],[22,41],[24,50],[19,53],[11,52]]), mid);
  shape(rightFist([[72,42],[79,35],[86,39],[90,45],[86,52],[78,52]]), mid);
  dot(52,47,1.1,light);
}

const mageEnemyDesigns = {
  渡鸦: [mageEnemyBird, "soot"],
  渡鸦哨兵: [mageEnemyBird, "brass", "sentinel"],
  星界使魔: [mageEnemyBird, "star", "familiar"],
  书库卫兵: [mageEnemyArmored, "brass"],
  持盾卫兵: [mageEnemyArmored, "clay"],
  结界卫士: [mageEnemyArmored, "glass", "stone"],
  门廊卫兵: [mageEnemyArmored, "soot"],
  荆棘魔像: [mageEnemyArmored, "fern", "thorn"],
  石像鬼: [mageEnemyArmored, "stone", "horn"],
  铁甲卫士: [mageEnemyArmored, "stone"],
  骷髅兵: [mageEnemyArmored, "bone", "claw"],
  骷髅卫士: [mageEnemyArmored, "bone", "thorn"],
  星辰魔像: [mageEnemyArmored, "star", "star"],
  禁书守卫: [mageEnemyArmored, "clay", "thorn"],
  荆棘骑士: [mageEnemyArmored, "fern", "knight"],
  公会税吏: [mageEnemyArmored, "brass", "stone"],
  石像守卫: [mageEnemyArmored, "stone", "stone"],
  石心巨像: [mageEnemyColossus, "ember"],
  巨魔: [mageEnemyArmored, "fern", "claw"],
  史莱姆: [mageEnemySlime, "fern"],
  尖刺史莱姆: [mageEnemySlime, "clay", "spike"],
  吞金兽: [mageEnemySlime, "brass", "coin"],
  小魔怪: [mageEnemyRogue, "ember"],
  地精窃贼: [mageEnemyRogue, "fern", "blade"],
  地精打手: [mageEnemyRogue, "brass"],
  公会盗贼: [mageEnemyRogue, "clay", "blade"],
  扈从: [mageEnemyRogue, "bone", "paper"],
  魔仆: [mageEnemyRogue, "soot"],
  熔炉小鬼: [mageEnemyRogue, "ember", "blade"],
  炼金学徒: [mageEnemyCaster, "fern", "flask"],
  驯兽师: [mageEnemyCaster, "clay"],
  炼金术士: [mageEnemyCaster, "brass", "flask"],
  死灵法师: [mageEnemyCaster, "soot"],
  占星学徒: [mageEnemyCaster, "glass"],
  巫妖: [mageEnemyCaster, "bone", "lich"],
  星穹大法师: [mageEnemyCaster, "star", "star"],
  座狼: [mageEnemyBeast, "stone"],
  火蜥蜴: [mageEnemyBeast, "ember", "fire"],
  星界猎犬: [mageEnemyBeast, "star", "star"],
  狮鹫: [mageEnemyBeast, "brass", "griffin"],
  幼龙: [mageEnemyBeast, "clay", "dragon"],
  咒文书: [mageEnemyPaper, "soot", "runed"],
  暗影: [mageEnemySpecter, "soot"],
  画中女妖: [mageEnemySpecter, "clay", "veil"],
  鹰身女妖: [mageEnemySpecter, "paper", "veil"],
  镜像魔: [mageEnemySpecter, "glass", "mirror"],
  虚空行者: [mageEnemySpecter, "star", "void"],
  棱镜体: [mageEnemyCrystal, "glass"],
  流星巨人: [mageEnemyCrystal, "ember", "meteor"],
  水晶凝视者: [mageEnemyCrystal, "star", "eye"]
};

const mageEnemyOriginalTypes = {
  沉默妖精: mageEnemyBird,
  书页精: mageEnemyPaper,
  蓄能软泥: mageEnemySlime,
  魔藤: mageEnemySpecter,
  石蹄兽: mageEnemyBeast,
  镜像傀儡: mageEnemyCrystal,
  魔像监工: mageEnemyArmored,
  奇偶审判官: mageEnemyCaster,
  回廊守门人: mageEnemyArmored
};

function mageEnemyBrush(ctx, palette) {
  const [dark, mid, light, ink] = palette;
  return {
    dark, mid, light,
    shape: (points, fill) => linePaintShape(ctx, points, fill, ink, 1.55),
    line: (points, color = ink, width = 1.45) => sketchStroke(ctx, points, color, width),
    dot: (x, y, radius, color = ink) => {
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * .8, -.3, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  };
}

function mageEnemyFracture(ctx, brush, type, progress, direction) {
  const { shape, line, dot, mid, dark, light } = brush;
  const dissolve = Math.max(0, (progress - .24) / .76);
  const crumbles = type === mageEnemyArmored || type === mageEnemyCrystal || type === mageEnemyColossus;
  const drops = type === mageEnemySlime || type === mageEnemySpecter || type === mageEnemyCaster;
  const base = crumbles ? 57 : 48;
  ctx.save();
  ctx.globalAlpha *= Math.sin(Math.PI * dissolve ** .68) * .87;
  for (let index = 0; index < 9; index += 1) {
    const spread = index - 4;
    const x = 50 + spread * (5 + dissolve * 5) - direction * dissolve * 7;
    const y = base - (index % 3) * 5 - Math.sin(dissolve * Math.PI) * (8 + 3 * (index % 4)) + dissolve * 24;
    const size = (crumbles ? 3.5 : 3) + index % 3 - dissolve * 1.8;
    if (drops) {
      dot(x, y, size * .66, index % 3 ? mid : dark);
      line([[x-1,y+size],[x-2,y+size*1.65]], light, .8);
    } else if (crumbles) {
      shape([[x-size,y],[x-1,y-size],[x+size,y-size*.5],[x+size*.5,y+size]], index % 3 ? mid : light);
    } else {
      shape([[x-size,y+size*.6],[x,y-size],[x+size,y-1],[x+size*.65,y+size]], index % 3 ? light : mid);
      line([[x-size*.4,y+size*.45],[x+size*.65,y-size*.36]], dark, .75);
    }
  }
  ctx.restore();
}

function mageEnemyGesture(ctx, brush, pose) {
  const { kind, progress, energy, direction } = pose;
  const { line, shape, dot } = brush;
  const atFront = 50 + 24 * direction;
  const pulse = Math.sin(Math.PI * progress);
  if (progress === 0 || progress === 1) return;
  ctx.save();
  ctx.globalAlpha *= pulse;
  if (kind === "guard") {
    const x = atFront + direction * 4;
    const y = 45 - energy * 9;
    shape([[x-14,y-10],[x,y-17],[x+14,y-10],[x+12,y+5],[x,y+14],[x-12,y+6]], "#9bb6be");
    line([[x-8,y-2],[x-2,y+5],[x+8,y-7]], "#eef0cb", 2);
    line([[x-17,y-6],[x-20,y+2],[x-18,y+10]], "#6c899f", 1.2);
  } else if (kind === "seal" || kind === "curse" || kind === "doom" || kind === "grow" || kind === "charge" || kind === "rebirth") {
    const isWard = kind === "seal";
    const tint = kind === "grow" ? "#8e9b68" : kind === "charge" || kind === "rebirth" ? "#ba915e" : "#9a728d";
    const x = (kind === "curse" || isWard) ? atFront + 6 * direction : 50;
    const y = (kind === "curse" || isWard) ? 33 - pulse * 12 : 19 - pulse * 6;
    const radius = 4 + progress * 6;
    line([[x-radius,y],[x-radius*.55,y-radius],[x+radius*.6,y-radius],[x+radius,y],[x+radius*.5,y+radius],[x-radius*.6,y+radius],[x-radius,y]], tint, 1.35);
    if (isWard) {
      line([[x-3,y-2],[x+3,y-2],[x-2,y+3],[x+4,y+3]], tint, 1.65);
    } else if (kind === "curse") {
      line([[x-3,y-5],[x+4,y-4],[x+3,y+5],[x-4,y+4],[x-3,y-5]], "#b97780", 1.45);
      line([[x-1,y-2],[x+2,y-2],[x-1,y+1],[x+2,y+1]], "#b97780", .9);
    } else {
      line([[x-4,y],[x,y+4],[x+4,y],[x,y-4],[x-4,y]], tint, 1.65);
    }
    for (const step of [-1, 1]) {
      dot(x + step * (radius + 7), y + step * 3, 1.65, tint);
      line([[x+step*(radius+3),y+11],[x+step*(radius+4),y+16]], tint, 1.05);
    }
  } else if (kind === "stun") {
    for (const [index, side] of [-1, .1, 1].entries()) {
      const x = 50 + side * (18 - pulse * 5);
      const y = 9 + index % 2 * 6 + pulse * 4;
      line([[x-4,y],[x-1,y-1],[x,y-4],[x+1,y-1],[x+4,y],[x+1,y+1],[x,y+4],[x-1,y+1],[x-4,y]], "#ac884e", 1.2);
    }
  } else if (kind === "rob") {
    const x = atFront + direction * (13 - progress * 17);
    const y = 52 - pulse * 13;
    shape([[x-5,y],[x-1,y-5],[x+5,y-3],[x+5,y+2],[x+1,y+5],[x-4,y+3]], "#d6b470");
    line([[x-1,y-2],[x+2,y-2],[x,y+2]], "#a77859", 1.1);
  } else if (kind === "stomp" || kind === "move") {
    const layer = kind === "stomp" ? 1 : .5;
    ctx.globalAlpha *= layer;
    const y = 71 - pulse * 2;
    for (const side of [-1, 1]) {
      const x = 50 + side * (22 + progress * 12);
      line([[x-6,y],[x,y-3],[x+4,y-2],[x+9,y-4]], "#ab825d", 1.45);
      line([[x+4,y-9],[x+7,y-6]], "#a8775d", 1.15);
    }
  } else if ((kind === "strike" && pose.reach > .45) || kind === "hit") {
    const x = kind === "hit" ? 51 : atFront + 7 * direction;
    const tint = kind === "hit" ? "#b36764" : "#a97862";
    line([[x-9,42],[x-3,38],[x+2,32],[x+8,28]], tint, 1.8);
    line([[x-4,47],[x+1,43],[x+7,36]], tint, 1.15);
  }
  ctx.restore();
}

function mageEnemyArt(ctx, name, action = {}) {
  const original = mageEnemyPortraits[name];
  const design = mageEnemyDesigns[name];
  if (!original && !design) return false;
  const [draw, palette, variant] = design ?? [mageEnemyOriginalTypes[name], "paper"];
  const { kind, direction = 1, progress = 0, wind = 0, reach = 0 } = action ?? {};
  const energy = Math.sin(Math.PI * progress);
  const step = kind === "move" ? Math.sin(progress * Math.PI * 4) * energy : 0;
  const airborne = draw === mageEnemyBird || draw === mageEnemyPaper || variant === "griffin" || variant === "dragon";
  const soft = draw === mageEnemySlime || draw === mageEnemySpecter;
  const flap = kind === "move" ? Math.sin(progress * Math.PI * 4) * energy * .65 :
    kind === "strike" || kind === "rob" ? wind - reach * .48 : 0;
  const pose = { kind, direction, progress, energy, step, flap, wind, reach };
  const brush = mageEnemyBrush(ctx, mageEnemyPalettes[palette]);
  const isDefeat = kind === "defeat";
  const fragile = draw === mageEnemyPaper || draw === mageEnemyBird;
  const collapse = isDefeat ? Math.max(0, (progress - .13) / .87) : 0;
  const returning = kind === "rebirth" ? 1 - progress : 0;

  ctx.save();
  if (kind === "move") {
    ctx.translate(0, -Math.abs(step) * (airborne ? 8 : 3));
  } else if (kind === "hit" || kind === "stun") {
    ctx.translate(Math.sin(progress * Math.PI * (kind === "stun" ? 6 : 3)) * energy * 4, 0);
  } else if (kind === "stomp") {
    ctx.translate(0, -wind * 10);
  }
  if (kind === "strike" || kind === "stomp" || kind === "charge" || kind === "guard") {
    const recoil = kind === "guard" ? energy * .055 : wind * .08;
    const landing = kind === "stomp" ? reach * .12 : 0;
    ctx.translate(50, 66);
    ctx.transform(1 + (soft ? .12 : .035) * reach, 0, direction * reach * (airborne ? .12 : .075),
      1 - recoil - landing + (soft ? .12 * reach : 0), 0, airborne ? -reach * 4 : 0);
    ctx.translate(-50, -66);
  }
  if (isDefeat || returning) {
    const fold = isDefeat ? collapse : returning;
    ctx.translate(50 - direction * fold * 6, 66);
    ctx.rotate(-direction * fold * (fragile ? .85 : .24));
    ctx.scale(1 - fold * .34, 1 - fold * (fragile ? .47 : .73));
    ctx.translate(-50, -66);
    ctx.globalAlpha *= 1 - fold ** 1.4;
  }
  if (direction < 0 && (kind === "strike" || kind === "stomp" || kind === "rob" || kind === "move") && progress > 0 && progress < 1) {
    ctx.translate(100, 0);
    ctx.scale(-1, 1);
  }
  if (original) original(brush.shape, brush.line, wind + flap * .45, reach + Math.abs(step) * .28);
  else draw(brush, pose, variant);
  ctx.restore();

  if (isDefeat || returning) mageEnemyFracture(ctx, brush, draw, isDefeat ? progress : returning, direction);
  if (!isDefeat) mageEnemyGesture(ctx, brush, pose);
  return true;
}
