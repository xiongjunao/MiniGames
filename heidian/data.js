// Game definitions, shapes, enemies, and lightweight Web Audio SFX

window.GS_DATA = (() => {
  const BACKPACK_MAX_W = 8;
  const BACKPACK_MAX_H = 6;
  const GRIDDLE_SIZE = 5;

  // 箱底：背包中间 4×3（x: 2..5, y: 1..3），一直都在、挪不动。别的格子都靠格子块（ITEM_DEFS 里 kind: 'bag'）。
  function createInitialUnlockedMask() {
    const mask = new Set();
    for (let y = 1; y <= 3; y++) {
      for (let x = 2; x <= 5; x++) {
        mask.add(`${x},${y}`);
      }
    }
    return mask;
  }

  // 上菜版的战斗规则数值
  const SERVE = {
    serves: 3, // 每桌的上菜次数
    plays: 3, // 出手：每回合能放几张食材牌（技能牌不占）
    boardSize: 5, stockCopies: 2, // 菜板最大 5×5
    boardStart: 3, // 开局中间 3×3
    // 第 15 轮：菜板不再每桌直接 +1 格，改成靠背包里的拼板（ITEM_DEFS.slab，一件占背包 1 格，菜板可多开 2 格）。
    //   每喂倒两桌送一块（第 1、3、5… 桌），黑市每次都有一块卖；手上（背包 + 冷库）够开满 5×5 了就不再送、不再进货。
    //   以前每桌 +1 格、16 格在第 16 桌左右开满；送的拼板按同样的速度给，代价是要占背包。
    slabEvery: 2,
    slabMax: 8,
    // 每喂倒一桌，送一块小格子块（进冷库，自己拖进背包）。平均 2 格，和以前每桌 +2 格一样快。
    winBags: ['bag_1', 'bag_2', 'bag_l3'],
    like: 1.5, // 爱吃
    hate: 0.5, // 忌口
    hateAnger: 3, // 每端上一道忌口菜，客人下一次伤害提高
    waitAnger: 2, // 催菜：一回合没上菜，客人这一次和以后每次伤害再 +2（叠加），上一次菜就清零。等菜炖大和赶紧上菜之间要取舍
    winHeal: 8, // 十轮迭代第 3 轮：16 → 8，生命要省着用（歇业回 25）。喂倒一桌回复的生命（剩下的上菜次数换小费，见 ECON）。24 桌一局，12 时磨得太快
    // 一局 8 天，每天 3 桌，共 24 桌。客人的数值写的是第 1 桌的样子，坐到第 t+1 桌时：
    //   胃口 × hpCurve[t]；每次伤害 + dmgCurve[第几天]（再加上客人自己的 dmgOffset）
    //   sim.js 校准（12-09）：每桌胃口 +0.32，伤害每 3 天 +1；按这个，会培养的打法通关约四成，不培养约一成。
    //   输掉的几乎都是被打死（生命一点点磨光），不是上菜次数用完，所以伤害曲线比胃口曲线更敏感。
    // 12-09 十轮迭代第 1 轮：改成按比例涨（每桌 ×1.127，第 24 桌约是第 1 桌的 15.6 倍）。
    //   以前每桌 +0.32 倍（线性），后期玩家一次上菜就是客人胃口的一倍多，怎么摆都赢。
    hpCurve: Array.from({ length: 24 }, (_, t) => Math.round(0.8 * Math.pow(1.127, t) * 1000) / 1000),
    dmgCurve: [0, 0, 0, 1, 1, 1, 2, 2],
    returnDmg: 1, // 上一桌没接待的那位回来：伤害再提高
    rawMult: 0.5, // 生的
    freshGrow: 2, freshGrowMax: 30, // 越卖越鲜（第 8 轮）：每快上一次，那件食材的鲜永久 +2（最多 +30）。鲜以前只有固定数，追不上按比例涨的胃口
    freshFree: true, // 快上（第 6 轮）：菜板上全是这回合放上的鲜菜，这次上菜不算次数。鲜线以前每桌只能上 3 次小菜，追不上胃口
    // 鲜菜那一回合没上菜，回合结束时入味 +3（第 13 轮，以前单独叫“腌”，第 14 轮并进鲜的说明里）
    marinate: 3,
    // 汤格（第 13 轮）：快上的鲜菜占过的格子和四周一圈留下鲜汤（这一桌一直在）。带入味的菜压在上面，入味翻倍。
    //   true = 只有占过的格子（一桌 4 回合攒不起来：大菜板上菜时平均只有 1.5 格汤）；'cross' = 连四周
    //   上面两条单加都没用，一起才把入味 + 鲜从 0.2 拉到 0.4（第 13 轮，48 局 ×2 批）。
    //   第 14 轮想砍规则，试了三种都不行（各 48 局同批对照）：
    //   · 拿掉越卖越鲜、汤格改成鲜也翻倍：只玩鲜 0.42 → 0.04
    //   · 两条合成“压在汤上的菜入味 +3，不管什么菜”：入味 + 鲜 0.35 → 0.21–0.31，什么都拿 0.23 → 0.44（入味占了它 19%）：成了通用加成
    //   · 拿掉汤格，改成“入味挨着鲜菜多算 1 道”：入味 + 鲜 0.17，桥没了
    //   所以机制不动，只把说明拆成 鲜 / 快上 / 汤格 三个短词条
    soup: 'cross',
    kindBy: 'cat', // 种类按类别数（第 4 轮）；'food' = 以前按不同的食材数
    spice: { chili: 2, garlicOil: 4, salt: 2 }, // 背包里相邻的调料给食材的加成（蒜给的是过油时的饱腹）
    discards: 2, // 倒掉：每桌可以把手里的牌倒掉重摸几次（设成 0 就是没有这个功能）
    minDraw: 0, // 每回合至少摸几张（0 = 只补到手牌上限，留着的牌会占住摸牌的位置）
    hpScale: 2.4, // 十轮迭代第 1 轮：曲线改成按比例后从 1.7 提到 2.4（见 十轮迭代.md）。12-09 加了冷库合成后从 1.5 提到 1.7（模拟：会合成约六成通关，不合成约两成半）。 所有客人的胃口再乘这个数（多了席面这层乘数，用它整体校准；24 桌的曲线见上面 hpCurve）
  };

  // ---------- 成席（这一版新加的摆放规则） ----------
  // 菜板上横着或竖着连在一起的一排开格（至少 minLen 格）是一席。
  // 一席的每一格都放着菜才算数（障碍占住一格，这一席就废了），看各格的类别凑成什么：
  //   清一色：每格都是同一类；什锦：每格的类别都不同；主配：只有一格不是同一类（3 格的席不算，太好凑）。
  // 数组按「这一席有几格」取值：下标 3 / 4 / 5。席越长越难凑，给得越多。
  // 一格同时属于一行和一列；占多格的食材（五花肉 2×2）每一格都算它的类别。
  // 结算：总数 = 饱腹 × 倍率 × 席面；席面 = 1 + 每一席给的数相加。
  //   席面是单独的一层乘数（和小丑牌的牌型一样是底子），不和食材自己的倍率加在一起，所以后期也不会被稀释。
  // 十轮迭代第 2 轮（见 十轮迭代.md）：
  //   1) 席面按菜算（perDish）：每道菜只吃它所在那一横、一竖里最好的一席，饱腹 ×（1 + 横 + 竖）。
  //      以前是整块菜板共用一个席面，好菜放哪都一样，随手放和认真摆通关率差不多。
  //   2) 3 格的席只认清一色：随手放 3 格，有将近一半的机会凑成什锦（5 类里抽 3 个各不相同），等于白送。
  const SETS = {
    minLen: 3,
    perDish: true,
    flush: { name: '清一色', mult: [0, 0, 0, 1, 1.5, 2] },
    mix: { name: '什锦', mult: [0, 0, 0, 0, 0.8, 1.2] },
    near: { name: '主配', mult: [0, 0, 0, 0, 0.5, 0.8] },
    // 菜谱（黑市买）：这种菜式每学 1 次，每一席再加这么多（3 格的主配本来是 0，学了也还是 0）
    levelStep: { flush: 0.2, mix: 0.15, near: 0.1 },
  };
  // 类别：每样食材恰好属于一类（写在下面的 CAT_OF 里）。爱吃 / 忌口也按这个算。
  const CATS = {
    meat: { id: 'meat', label: '肉', short: '肉', color: '#E0705A' },
    veg: { id: 'veg', label: '菜', short: '菜', color: '#6CC47A' },
    shroom: { id: 'shroom', label: '菇', short: '菇', color: '#A884E0' },
    sea: { id: 'sea', label: '海鲜', short: '海', color: '#5FB4DA' },
    staple: { id: 'staple', label: '主食', short: '主', color: '#D9B25A' },
    // 百搭：只能在冷库里用酒曲串出来。成席时算任何一类
    any: { id: 'any', label: '百搭', short: '百', color: '#F7CF6A' },
  };
  const CAT_OF = {
    pork: 'meat', lard: 'meat', iron_bacon: 'meat', fire_heart: 'meat',
    greens: 'veg', tomato: 'veg', melon: 'veg', pickle: 'veg', snow_pear: 'veg',
    shroom: 'shroom', boss_shroom_leg: 'shroom',
    fish: 'sea', shrimp: 'sea', octopus: 'sea', roe: 'sea',
    rice_cake: 'staple', broth: 'staple', mix_pot: 'any', // 什锦锅：第 11 轮起算百搭（什么都放了一点），放进什锦席不会撞类别
    // 兼容牌（第 12 轮）：类别摊开，什锦也用得上
    chili_oil: 'veg', scallion_oil: 'veg', sweet_chili: 'veg', candied_haw: 'veg', braised_egg: 'meat',
    seafood_congee: 'staple', ice_jelly: 'staple', drunk_crab: 'sea', malatang: 'shroom', babao: 'sea',
    // 合成菜。'a|b' = 同时算两类（成席时按凑得最好的那一类算，爱吃 / 忌口两类都算）
    dish_hongshao: 'meat', dish_lurou: 'meat', dish_dunrou: 'meat|shroom',
    dish_shuangshu: 'veg', dish_liangban: 'veg',
    dish_suancai: 'sea|veg', dish_jiaoyan: 'sea', dish_niangao: 'staple',
  };

  // 背包里的食材越多，手牌上限越高（一回合能放几张看出手：SERVE.plays）
  const DECK_TIERS = [
    { minCards: 0, draw: 5, label: '1 档' },
    { minCards: 8, draw: 6, label: '2 档' },
    { minCards: 12, draw: 7, label: '3 档' },
  ];
  function getDeckTier(ingredientCount) {
    let cur = DECK_TIERS[0];
    let next = null;
    for (let i = 0; i < DECK_TIERS.length; i++) {
      if (ingredientCount >= DECK_TIERS[i].minCards) {
        cur = DECK_TIERS[i];
        next = DECK_TIERS[i + 1] || null;
      }
    }
    return { cur, next };
  }

  // 口味标签（爱吃 / 忌口）。ids：按食材算；辣看这道菜有没有辣。
  const TASTE_TAGS = {
    meat: { id: 'meat', label: '肉', ids: ['pork', 'iron_bacon', 'lard', 'braised_egg'] },
    veg: { id: 'veg', label: '菜', ids: ['greens', 'tomato', 'melon', 'pickle', 'snow_pear', 'chili_oil', 'scallion_oil', 'sweet_chili', 'candied_haw'] },
    shroom: { id: 'shroom', label: '菇', ids: ['shroom', 'boss_shroom_leg'] },
    sea: { id: 'sea', label: '海鲜', ids: ['fish', 'shrimp', 'octopus', 'roe'] },
    spicy: { id: 'spicy', label: '辣', ids: null },
  };
  // 一局：8 天 × 每天 3 桌（谁坐哪一桌见 engine.getTableCandidates）。
  //   每天打烊后才去黑市 / 事件 / 歇业；每隔一天的最后一桌，大胃王会来；最后一桌是头领。
  const DAYS = 8;
  const TABLES_PER_DAY = 3;
  const TABLE_COUNT = DAYS * TABLES_PER_DAY;
  const GLUTTON_TABLES = [5, 11, 17]; // 第 2、4、6 天的最后一桌：大胃王和一位散客里挑一位

  // Opening stock pick pool (开店进货): 5 of these are offered, pick 2
  const STOCK_POOL = ['pork', 'greens', 'tomato', 'shroom', 'lard', 'rice_cake', 'fish', 'shrimp', 'melon', 'pickle', 'spice_salt', 'spice_garlic', 'spice_chili', 'tool_oil', 'tool_flip', 'tool_bell'];
  // oil / stew / spicy / soak / fresh / calm: one starter per line is always on the opening shelf
  const STOCK_LINES = [['lard', 'pork'], ['shroom', 'pickle'], ['spice_chili'], ['rice_cake'], ['fish', 'shrimp'], ['melon', 'greens'], ['broth', 'babao']];
  const STOCK_EXTRA = ['tomato', 'spice_salt', 'spice_garlic', 'tool_oil', 'tool_flip', 'tool_bell'];
  // 开局货架：7 条线各出一样 + 1 样厨具 / 调料

  // 词条：卡面上只写词条和数字，解释只在悬停时出现。
  const KEYWORDS = [
    ['做熟', '在菜板上经过 N 次回合结束后变熟。没熟就上菜，饱腹减半。'],
    ['慢炖', '回合结束时，饱腹提高 N 点。'],
    ['收汁', '回合结束时，菜板上每有 1 道带慢炖的菜，这道菜的倍率提高 N。'],
    ['出手', '每回合能放 3 张食材牌。技能牌不占出手。'],
    ['快手', '放这张牌不占出手。'],
    ['入味', '上菜时，相邻每有 1 道菜，饱腹提高 N 点。'],
    ['鲜', '放上菜板的这一回合就上菜，饱腹提高 N 点。这一回合没上，就入味 +3。菜板上全是这样的菜时，可以快上。'],
    ['快上', '菜板上全是这回合放上的鲜菜时，上菜不算次数。上过的每件食材鲜永久 +2，占过的格子和四周变成汤格。'],
    ['回甘', '上菜时，它自己和相邻的菜每有 1 点安抚，饱腹提高 1 点。'],
    ['消耗', '这一桌内只能用 1 次。'],
    ['安抚', '回合结束时，抵消客人这一次的 N 点伤害。不保留到下一回合。'],
    ['出油', '回合结束时，这道菜占的格子变成油格。'],
    ['过油', '这道菜有任意一格压在油格上时生效。'],
    ['油格', '菜板上的特殊格子，这一桌内一直保留。菜压在上面，它的过油生效。'],
    ['汤格', '快上留下的格子，这一桌内一直保留。压在上面的菜入味翻倍。'],
    ['辣', '口味的一种。'],
    ['染辣', '自己是辣的时候，相邻的菜都算辣，不管是什么菜。染上的菜如果也会染，接着往外传。'],
    ['染甜', '自己是回甘的时候，相邻的菜都算回甘，不管是什么菜。染上的菜如果也会染，接着往外传。'],
    ['爱吃', '这类菜的饱腹提高 50%。'],
    ['忌口', '这类菜的饱腹减半。每端上 1 道，客人的下一次伤害提高 3 点。'],
    ['熟成', '每占 1 格，饱腹提高 1 点。每件食材最多 3 次。'],
    ['冰镇', '安抚提高 3 点。每件食材限 1 次。'],
    ['烟熏', '饱腹提高 2 点，变为辣。每件食材限 1 次。'],
    ['发酵', '这件食材多 1 张牌。每件食材限 1 次。'],
    ['串味', '引子放在冷库里才起作用。每过一桌，冷库里挨着引子的食材换成引子写的类别，再获得后面的效果。每件食材只串味 1 次。'],
    ['百搭', '成席时算任何一类。'],
    ['周围一圈', '器具四周挨着的格子，斜角也算。食材有任何一格在这一圈里就算。'],
  ];
  // 冷库发育：冷库 8×4 格。每喂倒一桌，留在冷库里的每件食材熟成 1 次；
  // 在器具周围一圈的食材另外获得器具写的那一种。调料和导管不变。
  // 数值只在这里写一遍，engine.growthOf 和界面文字都从这里取。
  const GROWTH = {
    agedMax: 3,
    aged: { dmg: 1 }, // 每次熟成
    // 冰镇：安抚 +3。第 6 轮试过改成「饱腹 +2」（不让人人都有安抚）：大家每桌多挨 5 点，只剩清淡能通关，又改回来了。
    //   清淡线吃安抚的效果改成只看自己和相邻的菜（见 回甘），冰柜的安抚就不会白送给它们。
    chilled: { blk: 3, dmg: 0 },
    smoked: { dmg: 2, burn: 0 }, // 烟熏：饱腹 +2，并变为辣
    fermented: { portions: 1 }, // 发酵
  };

  // 冷库器具（kind: 'gear'）：有大小的东西，放在冷库里。每过一桌，它周围一圈（上下左右和斜角，
  //   任何一格挨着就算）的食材获得 gear.grow 那一种发育。放在背包里没有用。
  //   来源：开局一台冰柜；客人倒下后可以留下它的座位（ENEMIES 的 seat）；黑市每晚一件。
  // 背包格子块（kind: 'bag'）：放进背包，背包就多出这些格子（照背包乱斗的包）。
  //   箱底 4×3 一直都在，别的格子都是格子块。来源：每喂倒一桌送一块小的（SERVE.winBags），黑市卖大的（SHOP.bag）。
  const GEAR_DEFS = {
    gear_ice: { name: '冰柜', icon: '❄️', shape: [[1, 1, 1], [1, 1, 1]], color: '#3B7FA6', grow: 'chilled', gain: '冰镇' },
    gear_smoke: { name: '熏架', icon: '🔥', shape: [[1, 1, 1]], color: '#B8582A', grow: 'smoked', gain: '烟熏' },
    gear_jar: { name: '发酵缸', icon: '⚱️', shape: [[1, 1], [1, 1]], color: '#5E8A3A', grow: 'fermented', gain: '发酵' },
  };
  const BAG_DEFS = {
    bag_1: { name: '小布兜', shape: [[1]] },
    bag_2: { name: '布袋', shape: [[1, 1]] },
    bag_l3: { name: '拐角袋', shape: [[1, 0], [1, 1]] },
    bag_3: { name: '长布袋', shape: [[1, 1, 1]] },
    bag_sq: { name: '方布袋', shape: [[1, 1], [1, 1]] },
    bag_l4: { name: 'L 形袋', shape: [[1, 0], [1, 0], [1, 1]] },
  };

  // 食材的字段（卡面文字由这些字段生成，不再手写说明）：
  //   baseDamage 饱腹；mult 倍率；calm 安抚 N；cook 做熟 N；grow 慢炖 N；
  //   oil 出油；onOil 过油时的效果 { sat } / { mult } / { xmult }；xmult 倍率 ×N；
  //   perSpicy 菜板上每道辣的菜倍率 +N；spicy 辣；rare 招牌（只能从客人身上留下或在黑市买）
  //   招牌的效果都跟着「同一套路的东西有多少」涨：油格数 / 慢炖的菜数 / 辣的菜数。
  //   onOil.multPerOil 过油时，菜板上每个油格倍率 +N；reduce 收汁 N
  const ITEM_DEFS = {
    pork: {
      id: 'pork', kind: 'ingredient', name: '五花肉', icon: '🥩',
      shape: [[1, 1], [1, 1]], portions: 2, color: '#D96B52',
      baseDamage: 14, cook: 1, oil: true, // 第 9 轮试过 18：五花肉人人都带，等于通用加强（什么都拿 0.05 → 0.38），改回 14，油线只加过油的效果
    },
    shroom: {
      id: 'shroom', kind: 'ingredient', name: '菌菇', icon: '🍄',
      shape: [[1]], portions: 2, color: '#9B72CF',
      baseDamage: 4, cook: 1, grow: 2,
    },
    greens: {
      id: 'greens', kind: 'ingredient', name: '青菜', icon: '🥬',
      shape: [[1, 1]], portions: 3, color: '#5CB86E',
      baseDamage: 5, calm: 2, onOil: { sat: 10 }, // 第 9 轮：过油 6 → 10
    },
    tomato: {
      id: 'tomato', kind: 'ingredient', name: '番茄', icon: '🍅',
      shape: [[1]], portions: 2, color: '#E05353',
      mult: 0.5, onOil: { mult: 1 }, // 第 9 轮：过油 0.5 → 1
    },
    lard: {
      id: 'lard', kind: 'ingredient', name: '肥膘', icon: '🥓',
      shape: [[1]], portions: 2, color: '#E8B48A',
      baseDamage: 3, oil: true,
    },

    // --- 只能从客人身上留下 ---
    boss_shroom_leg: {
      id: 'boss_shroom_leg', kind: 'ingredient', name: '孢子怪腿', icon: '🦵',
      shape: [[1, 1]], portions: 2, color: '#73C959',
      baseDamage: 6, cook: 1, grow: 4, reduce: 0.2, rare: true,
    },
    iron_bacon: {
      id: 'iron_bacon', kind: 'ingredient', name: '铁皮培根', icon: '🥓',
      shape: [[1, 1]], portions: 2, color: '#C78A4E',
      baseDamage: 9, cook: 1, onOil: { multPerOil: 0.4 }, rare: true, // 第 9 轮：0.3 → 0.4
    },
    fire_heart: {
      id: 'fire_heart', kind: 'ingredient', name: '爆椒心', icon: '🔥',
      shape: [[1]], portions: 2, color: '#F26B2E',
      perSpicy: 0.35, spicy: true, rare: true,
    },

    // --- 另外四条线的起手食材 ---
    //   soak 入味 N（相邻每道菜饱腹 +N）；fresh 鲜 N（当回合上菜饱腹 +N）；free 快手（不占出手）；
    //   sweet 回甘（菜板上每 1 点安抚饱腹 +1）
    rice_cake: {
      id: 'rice_cake', kind: 'ingredient', name: '年糕', icon: '🍘',
      shape: [[1]], portions: 3, color: '#D8C9A8',
      baseDamage: 4, soak: 6,
    },
    fish: {
      id: 'fish', kind: 'ingredient', name: '鱼片', icon: '🐟',
      shape: [[1, 1]], portions: 2, color: '#5FA8C9',
      baseDamage: 5, fresh: 10,
    },
    shrimp: {
      id: 'shrimp', kind: 'ingredient', name: '虾', icon: '🍤',
      shape: [[1]], portions: 3, color: '#E8875A',
      baseDamage: 3, fresh: 5, free: true,
    },
    melon: {
      id: 'melon', kind: 'ingredient', name: '蜜瓜', icon: '🍈',
      shape: [[1, 1]], portions: 2, color: '#9BCB6A',
      baseDamage: 3, calm: 2, sweet: true,
    },
    // 泡萝卜：慢炖和辣两条线都用得上
    pickle: {
      id: 'pickle', kind: 'ingredient', name: '泡萝卜', icon: '🥕',
      shape: [[1]], portions: 2, color: '#D9622E',
      baseDamage: 3, grow: 2, spicy: true,
    },

    // 高汤：什锦线的起手。菜板上的食材种类越多越值钱
    broth: {
      id: 'broth', kind: 'ingredient', name: '高汤', icon: '🍜',
      shape: [[1]], portions: 2, color: '#C9A25A',
      baseDamage: 2, perKindSat: 4, mixBonus: 0.8, // 第 4 轮：按类别数（最多 5–6 类），2 → 4。第 11 轮：配菜 0.5 → 0.8
    },

    // --- 兼容牌（第 12 轮。你说“要有兼容性的效果……体系之间不要过于互斥，允许两个体系互补”）：
    //   一种是同时带两条线的东西（两条线混着打，两边都数得到它）；
    //   一种是“染”：自己带着某个味的时候，把它传给相邻的菜，不管那是什么菜（别的线的菜也能吃到这条线的倍率）。
    //   染能连着传：葱油自己不辣，挨着红油就辣了，再传给它旁边的菜。
    chili_oil: {
      id: 'chili_oil', kind: 'ingredient', name: '红油', icon: '🥫', rare: true,
      shape: [[1]], portions: 2, color: '#C8321E',
      baseDamage: 3, spicy: true, oil: true, spreadSpicy: true,
    },
    scallion_oil: {
      id: 'scallion_oil', kind: 'ingredient', name: '葱油', icon: '🌿',
      shape: [[1]], portions: 2, color: '#8DBF4A',
      baseDamage: 4, oil: true, spreadSpicy: true,
    },
    sweet_chili: {
      id: 'sweet_chili', kind: 'ingredient', name: '甜辣酱', icon: '🍬',
      shape: [[1]], portions: 2, color: '#E0703A',
      baseDamage: 3, calm: 1, spicy: true, sweet: true,
    },
    candied_haw: {
      id: 'candied_haw', kind: 'ingredient', name: '糖葫芦', icon: '🍡', rare: true,
      shape: [[1]], portions: 2, color: '#D8324A',
      baseDamage: 3, calm: 1, sweet: true, spreadSweet: true,
    },
    braised_egg: {
      id: 'braised_egg', kind: 'ingredient', name: '卤蛋', icon: '🥚',
      shape: [[1]], portions: 2, color: '#9A6A3A',
      baseDamage: 4, grow: 1, soak: 3,
    },
    seafood_congee: {
      id: 'seafood_congee', kind: 'ingredient', name: '海鲜粥', icon: '🥣',
      shape: [[1]], portions: 2, color: '#E8DCC0',
      baseDamage: 3, fresh: 6, grow: 2,
    },
    ice_jelly: {
      id: 'ice_jelly', kind: 'ingredient', name: '冰粉', icon: '🍧',
      shape: [[1]], portions: 2, color: '#C9E4F2',
      baseDamage: 1, fresh: 4, calm: 3,
    },
    drunk_crab: {
      id: 'drunk_crab', kind: 'ingredient', name: '醉蟹', icon: '🦀',
      shape: [[1]], portions: 2, color: '#D86A3A',
      baseDamage: 3, soak: 3, fresh: 4,
    },
    malatang: {
      id: 'malatang', kind: 'ingredient', name: '麻辣烫', icon: '🍢',
      shape: [[1]], portions: 2, color: '#C9502E',
      baseDamage: 3, spicy: true, mixBonus: 0.6,
    },

    // --- 另外四条线的招牌（只能从客人身上留下或在黑市买） ---
    //   adjMult 相邻每道菜倍率 +N；perFresh 这回合放上的每道菜倍率 +N；
    //   perCalm 菜板上每 1 点安抚倍率 +N；perKind 菜板上每种不同的食材倍率 +N（混搭用）
    roe: {
      id: 'roe', kind: 'ingredient', name: '鱼子', icon: '🍣',
      shape: [[1]], portions: 2, color: '#E0703A',
      // 第 5 轮：相邻每道菜 +0.5 → 相邻每道带入味的菜 +0.8（以前菜板一满谁都吃得到，人人都带）
      adjMult: 0.8, adjSoak: true, rare: true,
    },
    octopus: {
      id: 'octopus', kind: 'ingredient', name: '活章鱼', icon: '🐙',
      shape: [[1]], portions: 2, color: '#B0508F',
      baseDamage: 3, fresh: 4, perFresh: 1, rare: true, // 第 5 轮：只数这回合放上的别的鲜菜（以前每道都算）；自己也带鲜。第 9 轮 0.6 → 1
    },
    snow_pear: {
      id: 'snow_pear', kind: 'ingredient', name: '冰梨', icon: '🍐',
      shape: [[1]], portions: 2, color: '#B9D98A',
      // 第 5 轮：每 1 点安抚倍率 +0.06 → 自己回甘，每道回甘的菜倍率 +0.4（冰柜、盐让谁都有安抚，以前人人都带）
      calm: 2, sweet: true, perSweet: 0.25, rare: true, // 第 9 轮：0.4 → 0.25（清淡通关 0.96，太强）
    },
    mix_pot: {
      id: 'mix_pot', kind: 'ingredient', name: '什锦锅', icon: '🍲',
      shape: [[1]], portions: 2, color: '#B8863A',
      // 第 5 轮：菜板上每类菜倍率 +N → 它所在的什锦席席面 +0.6（以前随便一块菜板都有四五类，人人都带）
      // 第 11 轮（什锦换机制）：先试了“它所在的一横、一竖都是什锦席时，总数 ×2”，模拟 190 次上菜只成了 1 次，太难凑，不算抉择。
      //   又试了“它所在的一横、一竖里每有 1 类菜，倍率 +0.3”（不管有没有重复 / 没有重复才算两版）：
      //   不是清一色的菜板本来就杂，油、炖顺手带它也有 8–14% 来自它，又成了通用件。
      //   定下来：算百搭；配菜 0.6；它所在的一横、一竖里每道别的配菜，倍率 +0.5（只数什锦线自己的牌，照第 5 轮的结论）。
      //   第 12 轮末：配菜和这一条加强（0.6 → 1、0.5 → 0.8）；只有什锦线带配菜，“什么都拿”没跟着涨（0.17）
      baseDamage: 4, mixBonus: 1, perMixLine: 0.8, rare: true,
    },
    babao: {
      // 第 11 轮：什锦线的普通货（配菜的类别要摊开，不然几张配菜放一席就撞类别）
      id: 'babao', kind: 'ingredient', name: '三鲜饺', icon: '🥟',
      shape: [[1]], portions: 2, color: '#E8D8B0',
      baseDamage: 4, mixBonus: 0.8, // 第 13 轮试过加鲜 4 当鲜和什锦之间的桥、试过算百搭：都没用（百搭还让“什么都拿”0.25 → 0.46），没留
    },

    // --- 合成菜：只能在冷库里合成（配方见 FUSIONS）。比招牌还强，而且带一条改成席规则的效果：
    //   lineBonus N：它所在的每一席（放满就算，散席也算），席面 +N
    //   nearAsFlush：它所在的席，凑成主配时按清一色算
    //   类别写在 CAT_OF，'a|b' 是同时算两类
    dish_hongshao: {
      id: 'dish_hongshao', kind: 'ingredient', name: '红烧肉', icon: '🍖', fused: true,
      shape: [[1, 1], [1, 1]], portions: 2, color: '#B8432E',
      // 第 4 轮：20 饱腹 + 过油倍率 +1 → 12 饱腹 + 过油时每个油格倍率 +0.25（只有油打法用得好）；第 9 轮 0.25 → 0.35
      baseDamage: 12, cook: 1, oil: true, onOil: { multPerOil: 0.35 }, lineBonus: 0.2, // 第 9 轮：0.25 → 0.35
    },
    dish_lurou: {
      id: 'dish_lurou', kind: 'ingredient', name: '卤肉', icon: '🍗', fused: true,
      shape: [[1, 1], [1, 1]], portions: 3, color: '#7A4A22',
      baseDamage: 18, cook: 1, lineBonus: 0.4, // 第 4 轮：26 → 18（纯数值大的菜谁都想带）
    },
    dish_dunrou: {
      id: 'dish_dunrou', kind: 'ingredient', name: '菌菇炖肉', icon: '🥘', fused: true,
      shape: [[1, 1], [1, 1]], portions: 2, color: '#8E5A9E',
      baseDamage: 12, cook: 1, grow: 5, reduce: 0.2,
    },
    dish_shuangshu: {
      id: 'dish_shuangshu', kind: 'ingredient', name: '炒双蔬', icon: '🥗', fused: true,
      shape: [[1, 1]], portions: 2, color: '#6AAE4E',
      baseDamage: 6, mult: 0.5, onOil: { sat: 6 }, nearAsFlush: true, // 材料最好凑：模拟里 3 张、倍率 +1 时每种打法都带它，削了
    },
    dish_liangban: {
      id: 'dish_liangban', kind: 'ingredient', name: '凉拌瓜', icon: '🥒', fused: true,
      shape: [[1, 1]], portions: 2, color: '#A9CF7A',
      baseDamage: 3, calm: 4, sweet: true, perSweet: 0.3, nearAsFlush: true, // 第 5 轮：perCalm 0.05 → 每道回甘的菜 +0.3
    },
    dish_suancai: {
      id: 'dish_suancai', kind: 'ingredient', name: '酸菜鱼', icon: '🍲', fused: true,
      shape: [[1, 1]], portions: 2, color: '#D9A23A',
      baseDamage: 8, fresh: 14, spicy: true,
    },
    dish_jiaoyan: {
      id: 'dish_jiaoyan', kind: 'ingredient', name: '椒盐虾', icon: '🦐', fused: true,
      shape: [[1]], portions: 3, color: '#E0663A',
      baseDamage: 4, fresh: 6, free: true, spicy: true, perSpicy: 0.25,
    },
    dish_niangao: {
      id: 'dish_niangao', kind: 'ingredient', name: '年糕汤', icon: '🍵', fused: true,
      shape: [[1]], portions: 3, color: '#D8B97A',
      baseDamage: 4, soak: 6, perKindSat: 3, lineBonus: 0.3, // 第 4 轮：按类别数，2 → 3。（第 11 轮试过改成配菜 0.5：入味 0.88 → 0.50，它是入味线自己的合成菜，改回）
    },

    // --- 引子：冷库培养用。放在冷库里，每过一桌让挨着它的食材「串味」（换类别 + 一样小本事）。
    //   不进牌组；放进背包没有用。starter：cat 串味后的类别（any = 百搭）；sat 饱腹 +N；grow 慢炖 +N；
    //   fresh 鲜 +N；spicy 变辣。卡面文字在文件末尾由这些字段生成。
    //   来源：四位散客各掉一种，大胃王掉酒曲；黑市每晚卖一种。
    starter_brine: {
      id: 'starter_brine', kind: 'starter', name: '老卤', icon: '🍯',
      shape: [[1]], color: '#8A5A2B', starter: { cat: 'meat', sat: 3 },
    },
    starter_pickle: {
      id: 'starter_pickle', kind: 'starter', name: '泡菜坛', icon: '🏺',
      shape: [[1]], color: '#5E9E4A', starter: { cat: 'veg', spicy: true },
    },
    starter_culture: {
      id: 'starter_culture', kind: 'starter', name: '菌种', icon: '🌱',
      shape: [[1]], color: '#7B55B8', starter: { cat: 'shroom', grow: 1 },
    },
    starter_salt: {
      id: 'starter_salt', kind: 'starter', name: '海盐', icon: '🌊',
      shape: [[1]], color: '#2E8FA8', starter: { cat: 'sea', fresh: 4 },
    },
    starter_yeast: {
      id: 'starter_yeast', kind: 'starter', name: '酒曲', icon: '🍶',
      shape: [[1]], color: '#C9A25A', starter: { cat: 'any' }, rare: true,
    },

    // --- 厨具：放进背包才带上场，每件变成几张技能牌。技能牌不占出手。 ---
    //   target：cell 选一个开着的格子；dish 选菜板上的一道菜或障碍；edge 选紧挨菜板的一格；none 不用选
    tool_oil: {
      id: 'tool_oil', kind: 'tool', name: '油壶', icon: '🫙',
      shape: [[1]], portions: 2, color: '#C99A2E', target: 'cell',
      shortDesc: '选 1 个格子，变成油格。',
    },
    tool_flip: {
      id: 'tool_flip', kind: 'tool', name: '锅铲', icon: '🥄',
      shape: [[1]], portions: 2, color: '#8A96A8', target: 'dish',
      shortDesc: '拿回 1 道菜，火候保留。<br>再放不占出手。<br>也能铲掉障碍。',
    },
    tool_board: {
      id: 'tool_board', kind: 'tool', name: '加长案板', icon: '🪵',
      shape: [[1, 1]], portions: 1, color: '#A87038', target: 'edge', exhaust: true,
      shortDesc: '这一桌内，菜板多开 1 格。<br>消耗。',
    },
    tool_bell: {
      id: 'tool_bell', kind: 'tool', name: '铜铃', icon: '🔔',
      shape: [[1]], portions: 2, color: '#D9A441', target: 'none', draw: 2, plays: 1, exhaust: true,
      shortDesc: '摸 2 张牌。<br>这回合出手 +1。<br>消耗。',
    },

    // --- 调料和导管：不进入牌组，给背包里相邻的食材加成 ---
    spice_chili: {
      id: 'spice_chili', kind: 'spice', name: '辣椒', icon: '🌶️',
      shape: [[1]], color: '#EF4444', enchantKey: 'burn',
      traits: [{ ico: 'ui_sword', t: '+2', k: 'dmg' }, { ico: 'ui_flame', t: '', k: 'burn' }],
      chips: [{ k: 'burn', t: '相邻：饱腹 +2，辣' }],
      shortDesc: '不进入牌组。<br>背包中相邻的食材饱腹 +2，变为辣。',
    },
    spice_salt: {
      id: 'spice_salt', kind: 'spice', name: '盐', icon: '🧂',
      shape: [[1]], color: '#60A5FA', enchantKey: 'salt',
      traits: [{ ico: 'ui_shield', t: '+2', k: 'blk' }],
      chips: [{ k: 'blk', t: '相邻：安抚 +2' }],
      shortDesc: '不进入牌组。<br>背包中相邻的食材安抚 +2。',
    },
    spice_garlic: {
      id: 'spice_garlic', kind: 'spice', name: '蒜', icon: '🧄',
      shape: [[1], [1]], color: '#F5C451', enchantKey: 'garlic',
      traits: [{ ico: 'ui_oil', t: '+4', k: 'fx' }],
      chips: [{ k: 'fx', t: '相邻：过油饱腹 +4' }],
      shortDesc: '不进入牌组。<br>背包中相邻的食材获得“过油：饱腹 +4”。',
    },
    conduit: {
      id: 'conduit', kind: 'conduit', name: '导管', icon: '⚡',
      shape: [[1]], color: '#38BDF8',
      traits: [{ ico: 'ui_bolt', t: '∞', k: 'ice' }],
      chips: [{ k: 'ice', t: '传导调料' }],
      shortDesc: '不进入牌组。<br>与导管相连的调料，对所有与导管相连的食材生效。',
    },
    // --- OBSTACLES (Thrown by diners or Burnt) ---
    dirty_plate: {
      id: 'dirty_plate',
      kind: 'obstacle',
      name: '脏盘',
      icon: '🍽️',
      shape: [[1, 1]],
      heavy: false,
      color: '#78716C',
      tag: '障碍',
      shortDesc: '障碍。占住菜板的格子。<br>上菜时清除。',
    },
    mud_spore: {
      id: 'mud_spore',
      kind: 'obstacle',
      name: '孢子',
      icon: '🦠',
      shape: [[1]],
      heavy: false,
      color: '#65A30D',
      tag: '障碍',
      shortDesc: '障碍。占住菜板的格子。<br>上菜时清除。',
    },
    burnt_char: {
      id: 'burnt_char',
      kind: 'obstacle',
      name: '焦炭',
      icon: '🪨',
      shape: [[1]],
      heavy: false,
      color: '#3F3F46',
      tag: '障碍',
      shortDesc: '障碍。占住菜板的格子。<br>上菜时清除。',
    },
  };

  // 类别只写一遍：食材定义和口味标签都从 CAT_OF 取
  for (const [id, cat] of Object.entries(CAT_OF)) if (ITEM_DEFS[id]) ITEM_DEFS[id].cat = cat;
  for (const t of ['meat', 'veg', 'shroom', 'sea']) TASTE_TAGS[t].ids = Object.keys(CAT_OF).filter((id) => CAT_OF[id] === t);
  // 引子的卡面文字：由 starter 字段生成
  for (const def of Object.values(ITEM_DEFS)) {
    if (def.kind !== 'starter') continue;
    const s = def.starter;
    const lines = [`串味：变成${CATS[s.cat].label}。`];
    if (s.sat) lines.push(`饱腹 +${s.sat}。`);
    if (s.grow) lines.push(`慢炖 +${s.grow}。`);
    if (s.fresh) lines.push(`鲜 +${s.fresh}。`);
    if (s.spicy) lines.push('变为辣。');
    lines.push('只在冷库里起作用。');
    def.shortDesc = lines.join('<br>');
  }
  // 冷库器具、背包格子块：写进 ITEM_DEFS，和别的东西一样能买、能留、能摆
  for (const [id, g] of Object.entries(GEAR_DEFS)) {
    ITEM_DEFS[id] = {
      id, kind: 'gear', name: g.name, icon: g.icon, shape: g.shape, color: g.color,
      gear: { grow: g.grow, gain: g.gain },
      shortDesc: `每过一桌，<b class="kw">周围一圈</b>的食材获得<b class="kw">${g.gain}</b>。<br>只在冷库里起作用。`,
    };
  }
  for (const [id, b] of Object.entries(BAG_DEFS)) {
    const n = b.shape.flat().filter(Boolean).length;
    ITEM_DEFS[id] = {
      id, kind: 'bag', name: b.name, icon: '👝', shape: b.shape, color: '#7A5A3A', cells: n,
      shortDesc: `拖进背包框的空地：<br>背包 +${n} 格。`,
    };
  }
  // 拼板（第 15 轮）：放在背包里，菜板可多开 board 格。不进牌组；拿出背包，多开的格子收回。
  ITEM_DEFS.slab = {
    id: 'slab', kind: 'slab', name: '拼板', icon: '🪵', shape: [[1]], color: '#A87038', board: 2,
    shortDesc: '放在背包里：<br>菜板可多开 2 格。',
  };
  // 冷库合成（照背包乱斗的配方）：配方上的两样东西在冷库里挨着（上下左右）过一桌，
  //   就合成右边那道菜（两样都用掉）。need：还得有这个引子挨着其中一样（引子不用掉；酒曲能顶任何引子）。
  //   要先学会配方：开店进货挑的两样，用到它们的配方开局就会（一道都没有就会炒双蔬）；其余在黑市买菜谱学。
  //   每件东西一桌只合成一次，按这里的先后。合成出来的是新东西，熟成之类从头算。
  const FUSIONS = [
    { id: 'f_dunrou', a: 'shroom', b: 'pork', out: 'dish_dunrou' },
    { id: 'f_shuangshu', a: 'tomato', b: 'greens', out: 'dish_shuangshu' },
    { id: 'f_hongshao', a: 'pork', b: 'lard', out: 'dish_hongshao' },
    { id: 'f_lurou', a: 'pork', b: 'pork', out: 'dish_lurou', need: 'starter_brine' },
    { id: 'f_suancai', a: 'fish', b: 'pickle', out: 'dish_suancai', need: 'starter_pickle' },
    { id: 'f_jiaoyan', a: 'shrimp', b: 'spice_chili', out: 'dish_jiaoyan' },
    { id: 'f_liangban', a: 'melon', b: 'spice_garlic', out: 'dish_liangban' },
    { id: 'f_niangao', a: 'rice_cake', b: 'broth', out: 'dish_niangao', need: 'starter_culture' },
  ];
  KEYWORDS.push(
    ['合成', '配方上的两样东西在冷库里挨着过一桌，合成一道新菜。有的配方还要一个引子挨着（引子不用掉，酒曲能顶任何引子）。'],
    ['配菜', '它所在的什锦席，席面提高 N。3 格的什锦本来不算，有配菜的也算。什锦线的牌。'],
    ['菜谱', '学会一道合成配方。'],
    ['店规', '挂在店里，整局一直生效。最多挂 3 块，在黑市买；不要了可以卖回半价。'],
    ['拼板', '放在背包里，菜板可多开 2 格：开桌后点菜板边上亮着的格子。拿出背包，多开的格子收回。']
  );
  // 挨着几个引子时，按这个先后取第一个
  const STARTER_ORDER =['starter_yeast', 'starter_brine', 'starter_pickle', 'starter_culture', 'starter_salt'];
  // 成席的词条说明由数值生成，改数字时文字跟着变
  {
    // 「+1 / +1.5 / +2（3 / 4 / 5 格的席）」；3 格不算的写在前面
    const m = (p) => {
      const v = [3, 4, 5].map((n) => SETS[p].mult[n]);
      const from = v.findIndex((x) => x > 0);
      const lens = [3, 4, 5].slice(from);
      return `${v.slice(from).map((x) => `+${x}`).join(' / ')}（${lens.join(' / ')} 格的席${from > 0 ? `；${[3, 4, 5].slice(0, from).join('、')} 格不算` : ''}）`;
    };
    KEYWORDS.push(
      ['成席', `菜板上横着或竖着连在一起的一排格子（至少 ${SETS.minLen} 格）是一席。每一格都放着菜才成席，按各格的类别凑成清一色、什锦或主配。障碍占住一格，这一席不成。占多格的食材每一格都算它的类别。`],
      ['席面', '每道菜吃它所在的那一横、一竖：横着、竖着各取最好的一席，这道菜的饱腹 ×（1 + 横 + 竖）。不在任何一席里的菜只算原样。'],
      ['清一色', `一席里每格都是同一类。${m('flush')}。`],
      ['什锦', `一席里每格的类别都不同。${m('mix')}。`],
      ['主配', `一席里只有一格不是同一类。${m('near')}。`],
      ['倒掉', `把手里的一张牌放进弃牌堆，再摸 1 张。每桌 ${SERVE.discards} 次。`]
    );
  }

  // 小费（照小丑牌：省下的出牌次数换钱）和价格
  const ECON = {
    tipWin: 8, tipPerServe: 3,
    restHeal: 25, // 十轮迭代第 3 轮：18 → 25（喂倒只回 8 了，歇业要更值）
    price: { common: 6, spice: 5, tool: 7, rare: 14, gear: 8, bag: 6, board: 5 /* 拼板 */, starter: 9, starterRare: 16, recipe: 10, rule: 10,
      reroll: 2, // 刷新一次的价钱，同一晚每刷一次再贵 1
    },
    sellRate: 0.5, // 卖回：按买价的一半（至少 1）
  };
  // 每样东西属于哪条线（十轮迭代第 7 轮：黑市照你手上的线进货用；界面不显示）
  const LINE_OF = {
    pork: 'oil', lard: 'oil', tomato: 'oil', iron_bacon: 'oil', spice_garlic: 'oil', tool_oil: 'oil', dish_hongshao: 'oil',
    shroom: 'stew', boss_shroom_leg: 'stew', dish_dunrou: 'stew', dish_lurou: 'stew', starter_culture: 'stew', starter_brine: 'stew',
    pickle: 'spicy', fire_heart: 'spicy', spice_chili: 'spicy', dish_jiaoyan: 'spicy', starter_pickle: 'spicy', gear_smoke: 'spicy',
    rice_cake: 'soak', roe: 'soak', dish_niangao: 'soak',
    fish: 'fresh', shrimp: 'fresh', octopus: 'fresh', dish_suancai: 'fresh', starter_salt: 'fresh', tool_bell: 'fresh',
    greens: 'calm', melon: 'calm', snow_pear: 'calm', spice_salt: 'calm', dish_liangban: 'calm',
    broth: 'mix', mix_pot: 'mix', babao: 'mix',
    // 兼容牌：两条线都算
    chili_oil: ['oil', 'spicy'], scallion_oil: ['oil', 'spicy'], sweet_chili: ['spicy', 'calm'], candied_haw: ['calm', 'mix'],
    braised_egg: ['stew', 'soak'], seafood_congee: ['fresh', 'stew'], ice_jelly: ['fresh', 'calm'], drunk_crab: ['soak', 'fresh'],
    malatang: ['spicy', 'mix'],
  };
  const SHOP = {
    // 第 7 轮：招牌、店规、引子按你手上（背包 + 冷库）各条线有几件来挑，多的那条线更容易进（不是一定）。
    //   以前全随机，多半进的是别的线的东西，黑市几乎没用（模拟：不去黑市，通关率不降反升）。
    biased: true,
    // 第 15 轮：每喂倒一桌都进黑市采购（以前一天三桌打完，才在黑市 / 有人敲门 / 歇业里挑一个）。
    //   一天的最后一桌之后，先在有人敲门和歇业里挑一个，再进黑市。false = 以前的走法（模拟对照用）
    everyTable: true,
    // 每桌都采购时一次摆几件（0 = 全摆 9 件）。模拟（各 48 局）：摆 9 件时鲜 0.33 → 0.75、慢炖 0.75 → 0.94，
    //   见店规的机会多了三倍；摆 5 件鲜 0.56、慢炖 0.90，摆 4 件和 5 件差不多。照背包乱斗一次 5 件。
    size: 5,
    common: [
      'pork', 'greens', 'tomato', 'shroom', 'lard', 'rice_cake', 'fish', 'shrimp', 'melon', 'pickle', 'broth', 'babao',
      'scallion_oil', 'sweet_chili', 'braised_egg', 'seafood_congee', 'ice_jelly', 'drunk_crab', 'malatang', // 兼容牌
      'spice_salt', 'spice_garlic', 'spice_chili', 'conduit', 'tool_oil', 'tool_flip', 'tool_board', 'tool_bell',
    ],
    rare: ['iron_bacon', 'fire_heart', 'boss_shroom_leg', 'roe', 'octopus', 'snow_pear', 'mix_pot', 'chili_oil', 'candied_haw'],
    starter: ['starter_brine', 'starter_pickle', 'starter_culture', 'starter_salt', 'starter_yeast'],
    gear: ['gear_ice', 'gear_smoke', 'gear_jar'],
    bag: ['bag_3', 'bag_sq', 'bag_l4'], // 黑市卖大的；小的每桌送
  };
  // 事件：打烊后的一个节点。几个选择，效果写在按钮上。
  //   fx：tips 小费；heal 生命；item 得到一件东西（进冷库）；board 菜板可多开几格
  const EVENTS = [
    {
      id: 'toll', title: '火鳞帮收保护费', text: '两只火鳞帮的小蜥蜴堵在后门，伸着爪子。',
      options: [
        { text: '交钱', fx: { tips: -5 } },
        { text: '轰出去', fx: { heal: -6, item: 'spice_chili' } },
      ],
    },
    {
      id: 'cub', title: '冷库里的幼菇', text: '一只走失的小菌菇躲在冷库里发抖。',
      options: [
        { text: '送它回家', fx: { item: 'starter_culture' } },
        { text: '下锅', fx: { item: 'boss_shroom_leg' } },
      ],
    },
    {
      id: 'caravan', title: '借宿的商队', text: '一支商队想借后院过夜。它们睡觉会拱墙。',
      options: [
        { text: '收留', fx: { heal: -5, item: 'lard' } },
        { text: '收过夜费', fx: { tips: 6 } },
      ],
    },
    {
      id: 'critic', title: '蒙面食评家', text: '一位蒙面客人只点了一杯水，一直盯着后厨。',
      options: [
        { text: '送一桌菜', fx: { tips: -5, item: 'slab' } },
        { text: '不理它', fx: {} },
      ],
    },
    {
      id: 'smuggler', title: '黑市贩子', text: '贩子掀开斗篷：一块来路不明的铁皮培根。',
      options: [
        { text: '买下', fx: { tips: -9, item: 'iron_bacon' } },
        { text: '不要', fx: {} },
      ],
    },
    {
      id: 'feast', title: '别家的宴席', text: '隔壁请你去掌勺一晚。灶很烫。',
      options: [
        { text: '去', fx: { tips: 8, heal: -6 } },
        { text: '推掉', fx: {} },
      ],
    },
    {
      id: 'spores', title: '菌丝', text: '有人想在你的菜板边上种一圈菌丝。',
      options: [
        { text: '答应', fx: { item: 'slab', heal: -4 } },
        { text: '铲掉', fx: { tips: 4 } },
      ],
    },
    {
      id: 'dock', title: '鱼贩', text: '鱼贩推来一车刚捞上来的货。',
      options: [
        { text: '买那只章鱼', fx: { tips: -7, item: 'octopus' } },
        { text: '只要虾', fx: { tips: -3, item: 'shrimp' } },
      ],
    },
  ];

  // ---------- 客人 ----------
  // 四位散客（minor）。数值写的是第 1 桌的样子，坐到后面的桌按 SERVE.hpCurve / dmgCurve 放大。
  // 谁坐哪一桌由 engine.getTableCandidates 决定：每桌两位里挑一位；最后一桌是开局抽好的那位头领。
  // 招式只写类型和数字，文字由下面几个小函数生成：调数值时只改数字。
  const atk = (damage) => ({ type: 'attack', damage, extraIco: null, short: `${damage} 伤害`, label: `造成 ${damage} 点伤害。` });
  const spawn = (damage, spawnId, ico, name) => ({
    type: 'attack_spawn', damage, spawnId, extraIco: ico,
    short: `${damage} 伤害 + ${name}`, label: `造成 ${damage} 点伤害。在菜板上放置 1 个${name}。`,
  });
  const steal = (damage) => ({
    type: 'steal_top', damage, extraIco: 'ui_eat',
    short: `${damage} 伤害 + 偷吃`, label: `造成 ${damage} 点伤害。吃掉菜板上饱腹最高的 1 道菜，不计入胃口。`,
  });
  const douse = (damage) => ({
    type: 'douse', damage, extraIco: 'ui_chill',
    short: `${damage} 伤害 + 泼水`, label: `造成 ${damage} 点伤害。菜板上的菜全部变回生的。`,
  });


  const ENEMIES = [
    {
      id: 'chili_lizard', name: '爆椒蜥', emoji: '🦎', minor: true,
      maxHp: 90, taste: { like: 'meat', hate: 'spicy' },
      dropPool: ['fire_heart', 'mix_pot', 'spice_chili', 'tomato', 'pickle', 'starter_pickle', 'chili_oil', 'malatang'], prize: ['fire_heart', 'mix_pot'], seat: 'gear_smoke',
      intents: [atk(4), atk(5), atk(7)],
    },
    {
      id: 'mud_shroom', name: '泥沼孢子怪', emoji: '🍄‍🟫', minor: true,
      spriteId: 'boss_mud_shroom', portrait: './assets/boss_mud_shroom.jpg',
      maxHp: 95, taste: { like: 'spicy', hate: 'shroom' },
      dropPool: ['boss_shroom_leg', 'spice_salt', 'rice_cake', 'pork', 'starter_culture', 'braised_egg', 'seafood_congee'], prize: ['boss_shroom_leg'], seat: 'gear_jar',
      intents: [spawn(4, 'mud_spore', 'ui_spore', '孢子'), atk(7), spawn(5, 'mud_spore', 'ui_spore', '孢子')],
    },
    {
      id: 'iron_boar', name: '铁皮猪', emoji: '🐗', minor: true,
      maxHp: 92, taste: { like: 'veg', hate: 'meat' },
      dropPool: ['iron_bacon', 'snow_pear', 'spice_garlic', 'greens', 'lard', 'melon', 'starter_brine', 'sweet_chili', 'candied_haw'], prize: ['iron_bacon', 'snow_pear'], seat: 'gear_ice',
      intents: [atk(4), atk(4), atk(7)],
    },
    {
      id: 'salt_crab', name: '咸水蟹', emoji: '🦀', minor: true,
      maxHp: 88, taste: { like: 'sea', hate: 'veg' },
      dropPool: ['octopus', 'roe', 'fish', 'shrimp', 'spice_salt', 'starter_salt', 'drunk_crab', 'ice_jelly'], prize: ['octopus', 'roe'], seat: 'gear_ice',
      intents: [atk(5), atk(4), steal(5)],
    },
    {
      id: 'glutton_plate', name: '暴食脏盘怪', emoji: '👾',
      spriteId: 'boss_glutton_plate', portrait: './assets/boss_glutton_plate.jpg',
      maxHp: 100, dmgOffset: -2, taste: { like: 'meat', hate: null }, // 胃口和散客一样走曲线；出手本来就比散客狠，所以伤害少加 2
      dropPool: ['mix_pot', 'roe', 'iron_bacon', 'fire_heart', 'boss_shroom_leg', 'octopus', 'snow_pear', 'spice_garlic', 'broth', 'babao', 'starter_yeast'], prize: ['mix_pot', 'roe', 'iron_bacon', 'fire_heart', 'boss_shroom_leg', 'octopus', 'snow_pear', 'starter_yeast'], seat: 'gear_jar',
      intents: [spawn(7, 'dirty_plate', 'ui_rock', '脏盘'), steal(6), atk(9)],
    },

    // --- 四位头领：开局抽一位，坐最后一桌 ---
    {
      id: 'iron_shroom_king', name: '铁甲菌菇王', emoji: '👑', boss: true,
      spriteId: 'boss_iron_king', portrait: './assets/boss_iron_king.jpg',
      maxHp: 180, dmgOffset: -2, taste: { like: 'meat', hate: null },
      dropPool: [],
      intents: [atk(7), douse(7), steal(9)],
    },
    {
      id: 'fire_queen', name: '熔鳞女王', emoji: '🐉', boss: true,
      maxHp: 180, dmgOffset: -2, taste: { like: 'meat', hate: null },
      dropPool: [],
      intents: [spawn(7, 'burnt_char', 'ui_flame', '焦炭'), atk(8), spawn(9, 'burnt_char', 'ui_flame', '焦炭')],
    },
    {
      id: 'iron_chief', name: '铁鬃寨主', emoji: '🐗', boss: true,
      maxHp: 180, dmgOffset: -2, taste: { like: 'veg', hate: null },
      dropPool: [],
      intents: [atk(7), steal(7), atk(10)],
    },
    {
      id: 'tide_whale', name: '吞潮鲸', emoji: '🐳', boss: true,
      maxHp: 180, dmgOffset: -2, taste: { like: 'sea', hate: null },
      dropPool: [],
      intents: [atk(6), spawn(8, 'dirty_plate', 'ui_rock', '脏盘'), douse(8)],
    },
  ];
  for (const e of ENEMIES) e.moves = `${e.intents.map((it) => it.short).join(' → ')}，循环`;

  // Approximate the weight, surface, and moisture of each food with short synthesized cues.
  const FOOD_SOUNDS = {
    meat:   { impact: 146, pitchEnd: 93,  contact: 1050, contactTime: 0.085, sizzle: 2130, crackle: 3900, plate: 250, ring: 1.46 },
    veg:    { impact: 350, pitchEnd: 365, contact: 4350, contactTime: 0.045, sizzle: 3710, crackle: 5250, plate: 480, ring: 1.96 },
    shroom: { impact: 245, pitchEnd: 130, contact: 1580, contactTime: 0.061, sizzle: 1480, crackle: 2280, plate: 322, ring: 1.56 },
    sea:    { impact: 380, pitchEnd: 655, contact: 3080, contactTime: 0.096, sizzle: 3100, crackle: 4500, plate: 580, ring: 1.63 },
    staple: { impact: 189, pitchEnd: 157, contact: 1910, contactTime: 0.047, sizzle: 1860, crackle: 2840, plate: 380, ring: 1.33 },
    mixed:  { impact: 208, pitchEnd: 174, contact: 2350, contactTime: 0.074, sizzle: 2660, crackle: 3350, plate: 426, ring: 1.66 },
  };

  function foodSound(defId) {
    const category = CAT_OF[defId];
    return FOOD_SOUNDS[category] || FOOD_SOUNDS.mixed;
  }

  // Short synthesized sounds share one mute bus.
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.bus = null;
      this.noiseBuffer = null;
      this.isMuted = window.GS_AUDIO?.readMute() ?? false;
      this.pageActive = window.GS_AUDIO?.visible() ?? true;
    }
    get muted() {
      return this.isMuted;
    }
    set muted(value) {
      this.isMuted = Boolean(value);
      window.GS_AUDIO?.writeMute(this.isMuted);
      this.updateVolume();
    }
    setPageActive(active) {
      this.pageActive = active;
      this.updateVolume();
    }
    updateVolume() {
      if (this.bus) this.bus.gain.setTargetAtTime(this.isMuted || !this.pageActive ? 0 : 0.68, this.ctx.currentTime, 0.012);
    }
    ensure() {
      if (this.muted || !this.pageActive) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.bus = this.ctx.createGain();
        this.bus.gain.value = 0.68;
        this.bus.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    envelope(ctx, at, duration, volume) {
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.0005, at);
      amp.gain.exponentialRampToValueAtTime(volume, at + 0.005);
      amp.gain.exponentialRampToValueAtTime(0.0005, at + duration);
      amp.connect(this.bus);
      return amp;
    }
    tone(freq, dur, type = 'triangle', gainVal = 0.08, endFreq = freq, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const at = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, at);
      osc.frequency.exponentialRampToValueAtTime(endFreq, at + dur);
      osc.connect(this.envelope(ctx, at, dur, gainVal));
      osc.start(at);
      osc.stop(at + dur);
    }
    noise(dur, gainVal = 0.07, filterFreq = 1400, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      if (!this.noiseBuffer) {
        this.noiseBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const at = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = filterFreq;
      src.connect(flt);
      flt.connect(this.envelope(ctx, at, dur, gainVal));
      src.start(at, Math.random() * 0.12, dur);
    }
    playPlace() {
      this.tone(215, 0.075, 'triangle', 0.11, 132);
      this.noise(0.13, 0.066, 2640, 0.012);
      this.noise(0.095, 0.029, 4300, 0.038);
    }
    playIngredientPlace(defId) {
      const sound = foodSound(defId);
      this.tone(sound.impact, 0.078, 'triangle', 0.11, sound.pitchEnd);
      this.noise(sound.contactTime, 0.085, sound.contact, 0.008);
      const family = CAT_OF[defId];
      if (family === 'sea') this.tone(610, 0.059, 'sine', 0.05, 345, 0.038);
      if (family === 'veg') this.noise(0.033, 0.048, 5080, 0.048);
      if (ITEM_DEFS[defId]?.fused || family === 'any') {
        this.tone(sound.impact * 2.7, 0.07, 'sine', 0.047, sound.impact * 1.65, 0.045);
      }
    }
    playPack() {
      this.noise(0.082, 0.041, 1020);
      this.tone(135, 0.052, 'triangle', 0.07, 88, 0.018);
      this.noise(0.044, 0.045, 2360, 0.05);
    }
    playCook(oiled, ingredientIds = []) {
      const weights = new Map();
      for (const id of ingredientIds) {
        const sound = foodSound(id);
        weights.set(sound, (weights.get(sound) || 0) + 1);
      }
      const active = [...weights].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([sound]) => sound);
      const [main, second] = active;
      this.noise(0.135, 0.072, main?.sizzle || (oiled ? 2920 : 1880));
      this.noise(0.051, 0.042, main?.crackle || 4200, 0.024);
      if (second) this.noise(0.056, 0.032, second.crackle, 0.075);
      else if (oiled) this.noise(0.048, 0.036, 4480, 0.071);
      if (main === FOOD_SOUNDS.sea || main === FOOD_SOUNDS.mixed) {
        this.tone(356, 0.064, 'sine', 0.035, 645, 0.028);
      }
    }
    playTool(id) {
      if (id === 'tool_oil') {
        this.noise(0.16, 0.061, 1540);
        this.playCook(true);
      } else if (id === 'tool_flip') {
        this.noise(0.079, 0.07, 2400);
        this.tone(630, 0.12, 'triangle', 0.055, 460, 0.025);
      } else if (id === 'tool_bell') {
        this.tone(874, 0.27, 'sine', 0.089);
        this.tone(1311, 0.21, 'sine', 0.044);
        this.tone(1748, 0.12, 'sine', 0.034);
      } else if (id === 'tool_board') {
        this.playPack();
      } else {
        this.playPop();
      }
    }
    playShove() {
      this.tone(180, 0.11, 'sawtooth', 0.07, 90);
      this.noise(0.08, 0.06, 900);
    }
    playDish() {
      this.tone(480, 0.1, 'triangle', 0.08, 610);
      this.tone(970, 0.16, 'sine', 0.085, 1040, 0.063);
    }
    playExplosion() {
      this.noise(0.32, 0.16, 480);
      this.tone(140, 0.28, 'sawtooth', 0.12, 42);
    }
    playPop() {
      this.tone(360, 0.12, 'square', 0.06, 620);
    }
    playWash() {
      this.noise(0.22, 0.08, 1800);
      this.tone(300, 0.15, 'sine', 0.06, 520);
    }
    playError() {
      window.GS_VFX?.vfx.reject();
      this.tone(215, 0.08, 'triangle', 0.08, 145);
      this.tone(150, 0.1, 'square', 0.024, 115, 0.065);
    }
    playSnap() {
      this.tone(540, 0.048, 'triangle', 0.07, 690);
      this.noise(0.036, 0.05, 1850);
    }
    playWin() {
      [523, 659, 784, 1046].forEach((f, idx) =>
        this.tone(f, 0.18, 'triangle', 0.07, f, idx * 0.075)
      );
    }
    playDraw(count) {
      for (let index = 0; index < Math.min(4, count); index++) {
        this.noise(0.05, 0.041, 1500 + index * 250, 0.17 + index * 0.035);
      }
    }
    playTurn() {
      this.tone(260, 0.07, 'triangle', 0.042, 340);
      this.noise(0.09, 0.034, 1250);
    }
    playStock() {
      this.noise(0.125, 0.035, 1200);
      this.tone(390, 0.16, 'triangle', 0.037, 530, 0.02);
      this.tone(770, 0.095, 'sine', 0.032, 880, 0.08);
    }
    playGuest(type, hit) {
      const filter = { douse: 1900, steal_top: 700, attack_spawn: 860 };
      this.noise(0.18, hit ? 0.11 : 0.065, filter[type] || 550, 0.045);
      this.tone(hit ? 175 : 560, 0.12, 'triangle', 0.09, hit ? 66 : 820, 0.055);
    }
    playLedger(kind) {
      const notes = {
        reroll: [330, 392], lock: [550, 542], sell: [780, 1047], buy: [698, 1047],
      }[kind];
      if (!notes) return;
      notes.forEach((freq, index) => this.tone(freq, 0.08, 'triangle', 0.065, freq, index * 0.05));
    }
    playScoreStep(kind, index = 0, change = 0, dish = null) {
      if (dish) {
        const sound = foodSound(dish.defId);
        const lift = { sat: 1, mult: 1.21, xmult: 1.41, rule: 1.09 }[kind] || 1;
        const pitch = sound.plate * lift * 2 ** (Math.min(index, 14) / 30);
        if (change < 0) {
          this.tone(pitch * 0.86, 0.07, 'triangle', 0.065, pitch * 0.64);
        } else {
          this.tone(pitch, 0.066, 'triangle', 0.069, pitch * 1.07);
          this.tone(pitch * sound.ring, 0.05, 'sine', 0.036);
        }
        if (dish.first) this.noise(0.041, 0.039, sound.contact, 0.006);
        return;
      }
      const start = { sat: 362, seat: 530, mult: 598, xmult: 686, rule: 510, total: 523 }[kind] || 440;
      const freq = start * 2 ** (Math.min(index, 16) / 24);
      if (change < 0) {
        this.tone(freq * 0.74, 0.105, 'triangle', 0.064, freq * 0.52);
        return;
      }
      this.tone(freq, 0.105, 'triangle', 0.068, freq * 1.05);
      this.tone(freq * 2, 0.062, 'sine', 0.028, freq * 2.03);
      if (kind === 'xmult' || kind === 'total') this.tone(1046, 0.19, 'triangle', 0.05, 1175, 0.07);
      if (kind === 'total') this.noise(0.13, 0.062, 1220, 0.09);
    }
  }

  const sfx = new SoundFX();

  // ---------- 店规（照小丑牌的小丑：挂在店里，整局一直生效，改的是规则） ----------
  // 最多挂 RULE_SLOTS 块。黑市每晚进 2 块，挂满了要先卖掉一块（卖回半价）。
  // 效果写在 engine 里（按 id 判断），这里只写名字、图标和规则文字。
  //   pair：和哪种打法搭（模拟器挑店规用，界面不显示）
  const RULE_SLOTS = 3;
  const RULES = {
    jiangjiu: { id: 'jiangjiu', name: '将就', icon: '🍚', text: '主配都算清一色。什锦不算成席。', pair: ['oil', 'stew'] },
    pinpan: { id: 'pinpan', name: '拼盘', icon: '🍱', text: '什锦的席，席面 ×3。清一色不算成席。', pair: ['mix', 'soak'] },
    reguo: { id: 'reguo', name: '热锅', icon: '🔥', text: '出油的菜一放上菜板就出油。', pair: ['oil', 'oilspicy'] },
    laohuo: { id: 'laohuo', name: '老火', icon: '🍲', text: '上菜时，带慢炖的菜再慢炖一次。', pair: ['stew'] },
    butiao: { id: 'butiao', name: '不挑食', icon: '😋', text: '忌口的菜不减半，客人也不生气。', pair: [] },
    huiguo: { id: 'huiguo', name: '回锅', icon: '♨️', text: '上菜后，饱腹最高的那道菜留在菜板上。', pair: ['stew', 'oil'] },
    // 第 8 轮：两块通用的削了（老字号每桌 +0.1 → +0.05，压轴 ×2 → ×1.5）：以前比各条线自己的店规强，挂店规也是“拿通用的”
    laozihao: { id: 'laozihao', name: '老字号', icon: '🏮', text: '倍率 +0.05。每喂倒一桌，再 +0.05。', grows: 0.05, pair: [] },
    yazhou: { id: 'yazhou', name: '压轴', icon: '🔔', text: '每桌最后一次上菜，总数 ×1.5。', pair: [] },
    zhaopai: { id: 'zhaopai', name: '招牌', icon: '🏆', text: '菜板上每道合成菜，席面 +0.3。', pair: [] },
    jiachuan: { id: 'jiachuan', name: '家传', icon: '📜', text: '冷库里每件串过味的食材，倍率 +0.2。', pair: [] },
    guoyin: { id: 'guoyin', name: '过瘾', icon: '🌶️', text: '辣的菜成席时算百搭。', pair: ['spicy', 'oilspicy'] },
    manhan: { id: 'manhan', name: '满汉', icon: '🀄', text: '5 格的席，席面翻倍。', pair: [] },
    liubai: { id: 'liubai', name: '留白', icon: '⬜', text: '菜板上不超过 3 道菜时，总数 ×1.5。', pair: ['oil'] },
    heqi: { id: 'heqi', name: '和气生财', icon: '🍵', text: '回合结束时，多出来的安抚每 3 点换 1 小费。', pair: ['calm'] },
    // 第 8 轮：入味、鲜、清淡以前没有自己的店规，各补一块（把这条线的关键词翻倍）
    banyun: { id: 'banyun', name: '拌匀', icon: '🥢', text: '入味翻倍。', pair: ['soak', 'seamix'] },
    xiansha: { id: 'xiansha', name: '现杀', icon: '🔪', text: '鲜翻倍。快上的总数 ×2。', x: 2, pair: ['fresh', 'seamix'] },
    qingkou: { id: 'qingkou', name: '清口', icon: '🍃', text: '回甘翻倍。', pair: ['calm'] },
  };

  let _uid = 1;
  function nextUid(prefix = 'u') {
    _uid += 1;
    return `${prefix}_${_uid}`;
  }

  return {
    BACKPACK_MAX_W,
    BACKPACK_MAX_H,
    GRIDDLE_SIZE,
    DECK_TIERS,
    SERVE,
    SETS,
    CATS,
    STARTER_ORDER,
    FUSIONS,
    RULES,
    RULE_SLOTS,
    TASTE_TAGS,
    TABLE_COUNT,
    DAYS,
    TABLES_PER_DAY,
    GLUTTON_TABLES,
    STOCK_POOL,
    STOCK_LINES,
    STOCK_EXTRA,
    ITEM_DEFS,
    KEYWORDS,
    GROWTH,
    ECON,
    SHOP,
    LINE_OF,
    EVENTS,
    ENEMIES,
    sfx,
    nextUid,
    createInitialUnlockedMask,
    getDeckTier,
  };
})();
