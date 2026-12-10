// Pixel silhouettes for the grids and illustrated surfaces for cards and portraits.

window.GS_SPRITES = (() => {
  const CACHE = new Map();

  function pixelRuns(rows, palette) {
    const h = rows.length;
    const w = rows[0].length;
    let rects = '';
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      let x = 0;
      while (x < w) {
        const ch = row[x];
        const color = palette[ch];
        if (!color) {
          x += 1;
          continue;
        }
        let run = 1;
        while (x + run < w && row[x + run] === ch) run += 1;
        rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${color}"/>`;
        x += run;
      }
    }
    return rects;
  }

  function compilePixelSVG(rows, palette, extraClass = '') {
    return artFrame(rows[0].length, rows.length, extraClass, pixelRuns(rows, palette));
  }

  const SPRITE_DEFS = {
    // ========================
    // 24x24 / 32x16 HIGH-DETAIL GAME ITEMS
    // ========================

    // 2x2 Marbled Pork Belly (24x24, rich hue-shifted crimson->plum shadows + golden crispy skin)
    pork: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#542438', d: '#813341', r: '#b94b4c', s: '#e36f62',
        n: '#f48b73', f: '#c48878', c: '#efb396', w: '#ffe4b3', h: '#ffefd0', a: '#aa632d',
        b: '#df9c46',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '.......kkkkkkkkkkk......',
        '......kkrrrrrrrrrdd.....',
        '.....kkrshnnnnhnrrdd....',
        '....kkrssnncnnnnnfrdd...',
        '...kkrssnccnnnhffrrrdd..',
        '..kkrrsccnnccffsrrrrdck.',
        '.kkrrrnnnhcssrrrrrddcbk.',
        '.kdrrrnccsrrrrrrrddcbdk.',
        '.kcdrrrrrrrrrrddddcbdak.',
        '.kcwcddrrrdddddcccbdadk.',
        '.kccwwcdddcccccwwbdaduk.',
        '.kdsccwwcchwhwwccdaduuk.',
        '.kddsscchwwccccrraduukk.',
        '.kddddssccdrrrrddduukk..',
        '..kdcdddrrrddddffuukk...',
        '...kuccddddffffuuukk....',
        '.....kuccffuuuuuukk.....',
        '...zzzkkkkkkkkkkkkzzz...',
        '..zzzzzzzzzzzzzzzzzzzz..',
        '...zzzzzzzzzzzzzzzzzz...',
        '........................',
      ],
    },

    // Shrunk 1x1 Seared Sizzling Pork Cube (18x18)
    pork_shrunk: {
      palette: {
        k: '#0e0814',
        u: '#381214',
        d: '#70241c',
        m: '#ab4026',
        o: '#de722c',
        g: '#f5b842',
        y: '#fff08a',
        w: '#ffffff',
        z: 'rgba(9,5,14,0.45)',
      },
      rows: [
        '.....kkkkkkkk.....',
        '...kkggyyyyggkk...',
        '..kgwwgggggyyggk..',
        '.kggooommmmoogggk.',
        '.kgoommddddmmoogk.',
        'kgoommdmmmmmdmoogk',
        'kgoomdmmggmmmdmogk',
        'kgoomdmgyygmdmmogk',
        'kgommmdmggmdmmmogk',
        'kgommmddddmmmmmdgk',
        '.kdommddddddmmdok.',
        '.kudddddddddddduk.',
        '..kuuddddddddduk..',
        '...kkuuuuuuuukk...',
        '.....kkkkkkkk.....',
        '...zzzzzzzzzzzz...',
        '.....zzzzzzzz.....',
        '..................',
      ],
    },

    // Bioluminescent Expanding Mushroom (20x20)
    shroom: {
      palette: {
        k: '#160f19', z: '#0b0915a0', d: '#66436b', m: '#a2688d', p: '#c97e9f', h: '#f7b4c4',
        a: '#784a47', b: '#bd8167', c: '#ecc09a', w: '#ffe3b7', g: '#31544a', t: '#5fa290',
      },
      rows: [
        '....................',
        '....................',
        '......kkkkkkkk......',
        '.....kkdmmmmmkk.....',
        '....kdmpppppmmdk.t..',
        '...kdmpphmmmmmmdkg..',
        '..kdmmhhmmmhmmmmdk..',
        '..kdmmmmmmmmmmhhddk.',
        '.kddhmhmmmmmmmddddk.',
        '.kddddmmmmddaaaaadk.',
        '.kkaacaaaaaaacacakk.',
        '..kkaaacacacaaaakk..',
        '....kkkkkkkkkkkk....',
        '......bbwbcbkk......',
        '..gt.kbbwbcbak......',
        '....kkbbwbcbkak.....',
        '....kkbbwbcbbakk....',
        '..zzzkkkkkkkkkzzzz..',
        '..zzzzzzzzzzzzzzzz..',
        '.......zzzzzz.......',
      ],
    },

    // Supercharged Compressed Crit Mushroom (20x20)
    shroom_crit: {
      palette: {
        k: '#0e0814',
        u: '#3b0b4f',
        d: '#781891',
        p: '#c92ec9',
        v: '#ff66e8',
        l: '#ffc2fb',
        b: '#26d9ff',
        c: '#99ffff',
        w: '#ffffff',
        g: '#63295e',
        s: '#a68ba8',
        t: '#ebd6ed',
        h: '#ffffff',
        z: 'rgba(9,5,14,0.45)',
      },
      rows: [
        '....c.kkkkkkkk.c....',
        '...wkkllvvvvvvkkw...',
        '..ckllvbcwvvppvvkc..',
        '..klvvbbccvpppvvpk..',
        '.klvvvvbvvppbcwpppk.',
        '.kvvvvvvvppbbccppdk.',
        'kvvppvvvppppbbppdddk',
        'kvpppvvpppppppppdddk',
        'kppddppppppppddddduk',
        'kddddggggggggggddduk',
        '.kkkggggggggggggkkk.',
        '...kggsthhhhtssgk...',
        '....kksthhhhtskk....',
        '.....kstthhhtsk.....',
        '.....kstthhhtsk.....',
        '....ksstthhhtssk....',
        '....ksssttttsssk....',
        '.....kkkkkkkkkk.....',
        '...zzzzzzzzzzzzzz...',
        '.....zzzzzzzzzz.....',
      ],
    },

    // Crisp Layered Bok Choy Greens (30x16)
    greens: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#163d36', d: '#235c46', g: '#358357', l: '#62ad66',
        t: '#9dd47a', w: '#f3e6b4', c: '#b9ce91', n: '#6c9672',
      },
      rows: [
        '..............................',
        '................kkk...kkkkk...',
        '..............kkkuudkkkuuuuk..',
        '.............kkkuudgduuddggdk.',
        '.............kkuuddggtdggtddk.',
        '.........kkkkwwuddtggglllgduk.',
        '.....kkkkwwwwcwdddggllltgtdkk.',
        '....kkwwwwwccwddtgllllggdduk..',
        '...kwwwwwcccwddllccllnnddukk..',
        '..kwwwccccwdddccclnnnnddukk...',
        '.kwwwccccuucccnnnnnnnuuukk....',
        '.kwwwcwkcccnnnnnnnnuuuuk......',
        '.kkwwwccnnnnnnnnnkkkkkk.......',
        '..kkkkknnnnnkkkkzzzzzzzzzzz...',
        '...zzzzzzzzzzzzzzzzzzzzzzzz...',
        '........zzzzzzzzzzzzzz........',
      ],
    },

    // Frosted Ice Tomato (20x20)
    tomato: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#501e2e', d: '#8b2935', r: '#c44444', s: '#e46e4f',
        h: '#fcae74', w: '#ffe0a7', a: '#264b39', g: '#4e8554', t: '#9dbe6d',
      },
      rows: [
        '....................',
        '........kk..........',
        '........ktk.........',
        '.....k.kkakkkkk.....',
        '.....kkggataggkk....',
        '....uuukagggtkkk....',
        '...urskkksskkkduk...',
        '...rsskkssssrrrdu...',
        '..urswhhssssrrrrdk..',
        '..urshhssssrrrrrdu..',
        '..drssssssrrrwrrdu..',
        '..drrsssrrrrrrwddu..',
        '..ddrrrrrrrrrrdddk..',
        '...ddrrrrrrrrdddu...',
        '...uddrrrrddddsuk...',
        '....uuudddddsuuk....',
        '.....uuusuuuuuk.....',
        '..zzzzzkkkkkkzzzzz..',
        '..zzzzzzzzzzzzzzzz..',
        '....................',
      ],
    },

    // Monster Drop: Toxic Shroom King Leg (30x16)
    boss_shroom_leg: {
      palette: {
        k: '#0e0814',
        h: '#ffffff',
        w: '#f0e7d5',
        s: '#aba08b',
        u: '#1c3318',
        d: '#2f5e24',
        g: '#52a832',
        l: '#99f054',
        p: '#8a3cd6',
        v: '#d996ff',
        z: 'rgba(9,5,14,0.42)',
      },
      rows: [
        '..........kkkkkkkkkkkkk.......',
        '..kkk...kklllgggggggggllkk....',
        '.khhwk.kllgppvggggggppvgllk...',
        'khhwwsklgppvvvgggggppvvggglk..',
        'kwwssskgggggggggggggggggggdgk.',
        '.kwwwskgggdgggggdggggggggddduk',
        '.ksssskggggppgggggggppgggddduk',
        'ksswwwkggppvvgggggppvvgggddduk',
        'khhwwskgggddgggggggddgggdddukk',
        '.kwwsk.kggddddgggggddddddddukk',
        '..kkk...kkddddddddddddddddkk..',
        '..........kkuuuuuuuuuuuukk....',
        '............kkkkkkkkkkkk......',
        '..............................',
        '....zzzzzzzzzzzzzzzzzzzzz.....',
        '.......zzzzzzzzzzzzzzz........',
      ],
    },

    // Monster Drop: Iron-Crust Armor Bacon (30x16)
    iron_bacon: {
      palette: {
        k: '#0e0814',
        u: '#242938',
        i: '#465066',
        m: '#7f8ea8',
        h: '#d9e5f7',
        w: '#ffffff',
        d: '#6e1920',
        r: '#b53131',
        l: '#eb5e4f',
        f: '#f7d8a8',
        z: 'rgba(9,5,14,0.42)',
      },
      rows: [
        '..kkkkkkkkkkkkkkkkkkkkkkkkkk..',
        '.khhwmmmmmmmmmmmmmmmmmmmmwhhk.',
        'kmhiiiiiiiiiiiiiiiiiiiiiiiihmk',
        'kmuiiiihiiiiiiihiiiiiiihiiiimk',
        'kfrrrrllllffffrrrrllllffffrrmk',
        'kfwrrrrlllffwwffrrrlllffwwrrmk',
        'kffrrrrllllfffwrrrrllllfffddmk',
        'kfrrrrrlllffffrrrrrlllffffddmk',
        'kfwrrrrlllffwwffrrrlllffwwddmk',
        'kmuiiiihiiiiiiihiiiiiiihiiiimk',
        'kmmiiiiiiiiiiiiiiiiiiiiiiiimmk',
        '.khhmmhmmmmmmmmmmmmmmmmhmmhhk.',
        '..kkuuuuuuuuuuuuuuuuuuuuuukk..',
        '....kkkkkkkkkkkkkkkkkkkkkk....',
        '...zzzzzzzzzzzzzzzzzzzzzzzz...',
        '......zzzzzzzzzzzzzzzzzz......',
      ],
    },

    // Monster Drop: Volcanic Flame Pepper Heart (20x20)
    fire_heart: {
      palette: {
        k: '#0e0814',
        w: '#ffffff',
        y: '#fff27a',
        o: '#ff9626',
        r: '#e03626',
        d: '#8f171b',
        u: '#4a0b14',
        z: 'rgba(9,5,14,0.45)',
      },
      rows: [
        '.........kk.........',
        '........kyyk........',
        '......kkyooyk.......',
        '.....kyyoooyyk......',
        '...kkyoorrrooyk.....',
        '..koorrrryyrrrok....',
        '.korrryywwyyrrrok...',
        'korrryywwwwyyrrrok..',
        'korrryyywwyyyrrrok..',
        'kdrrrooyyyyoorrrdk..',
        'kdrrrroooooorrrrdk..',
        '.kdrrrrrrrrrrrrdk...',
        '.kudrrrrrrrrrrduk...',
        '..kuddrrrrrrdduk....',
        '...kudddrrrddduk....',
        '....kuudddduuk......',
        '......kkkkkkk.......',
        '....................',
        '....zzzzzzzzzzzz....',
        '......zzzzzzzz......',
      ],
    },

    // Non-deck Spice: Devil Chili (20x20)
    spice_chili: {
      palette: {
        k: '#0e0814',
        e: '#1d5e29',
        g: '#42ad49',
        l: '#8df06e',
        u: '#4d0b15',
        d: '#8f1522',
        r: '#db2531',
        b: '#ff5947',
        w: '#ffd9cc',
        y: '#ffe666',
        o: '#ff9224',
        z: 'rgba(9,5,14,0.42)',
      },
      rows: [
        '............kkk.....',
        '...........kglgk....',
        '..........kgglgk....',
        '.........kegkk......',
        '........kglk...y....',
        '.......krrrk..o.....',
        '......krbbbrk.......',
        '.....krbwbbbrk......',
        '....krbwbbbrrrk.....',
        '....krbbbbrrrdk.....',
        '...krbbbrrrrddk.....',
        '...krrrrrrrdddk..y..',
        '...krrrrrrddduk.....',
        '....krrrrddduk......',
        '....krrrddduk.......',
        '.....krddduk........',
        '......kduuk.........',
        '.......kkk..........',
        '....zzzzzzzzzz......',
        '....................',
      ],
    },

    // Non-deck Spice: Faceted Rock Salt Crystal (20x20)
    spice_salt: {
      palette: {
        k: '#0e0814',
        u: '#213859',
        d: '#3d6899',
        b: '#6fb8f2',
        c: '#b8e8ff',
        w: '#ffffff',
        z: 'rgba(9,5,14,0.42)',
      },
      rows: [
        '.........kk.........',
        '........kwwk........',
        '.......kwccwk.......',
        '......kwccbbwk......',
        '....kkwccbbbbk......',
        '...kwwkccbbbbkk.....',
        '..kwcckcbddbbwwk....',
        '..kccbkcbddbccwwk...',
        '.kwcbdkcbbddccbbk...',
        '.kcbddkcbdddcbbdk...',
        '.kcbddkcbdddcbbdk...',
        '.kcbddkbbdddcbbdk...',
        '..kbdukbbdddbddk....',
        '..kduukbddddduuk....',
        '...kkuukduuuuuk.....',
        '....kkkkkkkkkk......',
        '....................',
        '...zzzzzzzzzzzzzz...',
        '.....zzzzzzzzzz.....',
        '....................',
      ],
    },

    // Non-deck Spice: Twin Braided Garlic (16x26)
    spice_garlic: {
      palette: {
        k: '#0e0814',
        u: '#663c1d',
        t: '#a86e3b',
        g: '#e3ad5b',
        s: '#9e8873',
        m: '#d9c5ae',
        w: '#f7ebd9',
        h: '#ffffff',
        z: 'rgba(9,5,14,0.42)',
      },
      rows: [
        '......kkkk......',
        '.....kggggk.....',
        '.....kttttk.....',
        '.....kmmmmk.....',
        '....kmwmmwmk....',
        '...kmhwmmhwmk...',
        '..kmhwwmmwwhmk..',
        '.kmhwwwmmwwwhmk.',
        '.kmwwwmmmmwwwmk.',
        '.kmsmmssssmmmsk.',
        '..ksssmmmmsssk..',
        '...kkttttttkk...',
        '.....kggggk.....',
        '.....kttttk.....',
        '....kmmmmmmk....',
        '...kmhwmmhwmk...',
        '..kmhwwmmwwhmk..',
        '.kmhwwwmmwwwhmk.',
        '.kmwwwmmmmwwwmk.',
        '.kmwwwmmmmwwwmk.',
        '.kmsmmssssmmmsk.',
        '..ksssmmmmsssk..',
        '...kkkkkkkkkk...',
        '................',
        '...zzzzzzzzzz...',
        '................',
      ],
    },

    // Non-deck Flavor Conduit (Unpowered vs Powered) (20x20)
    conduit: {
      palette: {
        k: '#0e0814',
        u: '#362118',
        d: '#663f28',
        b: '#a86b3a',
        g: '#ebb15b',
        y: '#ffe899',
        c: '#1b495c',
        l: '#3588a8',
        w: '#7ad4ed',
      },
      rows: [
        '......kkkkkkkk......',
        '.....kgyyyyyygk.....',
        '.....kbbbbbbbbk.....',
        '......kddddddk......',
        '......kclllcck......',
        '.kkkk.kclwwlck.kkkk.',
        'kgybkkkcwwwwckkkbygk',
        'kgbdkcclwwwwlcckdbgk',
        'kgbdkcclwwwwlcckdbgk',
        'kgbdkcclwwwwlcckdbgk',
        'kdbukccllwwllcckubdk',
        'kuubkkkccllcckkkbuuk',
        '.kkkk.kcllllck.kkkk.',
        '......kddddddk......',
        '.....kbbbbbbbbk.....',
        '.....kguuuuuugk.....',
        '......kkkkkkkk......',
        '....................',
        '....................',
        '....................',
      ],
    },

    conduit_on: {
      palette: {
        k: '#0e0814',
        u: '#362118',
        d: '#663f28',
        b: '#b8763e',
        g: '#f5be62',
        y: '#fff2a8',
        c: '#22b8eb',
        l: '#7ef0ff',
        w: '#ffffff',
      },
      rows: [
        '......kkkkkkkk......',
        '.....kgyyyyyygk.....',
        '.....kbbbbbbbbk.....',
        '......kddddddk......',
        '......kclllcck......',
        '.kkkk.kclwwlck.kkkk.',
        'kgybkkkcwwwwckkkbygk',
        'kgbdkcclwwwwlcckdbgk',
        'kgbdkclwwwwwwlckdbgk',
        'kgbdkcclwwwwlcckdbgk',
        'kdbukccllwwllcckubdk',
        'kuubkkkccllcckkkbuuk',
        '.kkkk.kcllllck.kkkk.',
        '......kddddddk......',
        '.....kbbbbbbbbk.....',
        '.....kguuuuuugk.....',
        '......kkkkkkkk......',
        '....................',
        '....................',
        '....................',
      ],
    },

    // Obstacle: Cracked Dirty Plate (30x16)
    dirty_plate: {
      palette: {
        k: '#0e0814',
        h: '#ffffff',
        w: '#e6e1d3',
        g: '#aba496',
        d: '#6b655a',
        u: '#3d372e',
        p: '#6b3278',
        s: '#ad50c2',
        l: '#df94f0',
        z: 'rgba(9,5,14,0.45)',
      },
      rows: [
        '.....kkkkkkkkkkkkkkkkkkkk.....',
        '...kkhhhhwwwwkwwwwwwwhhhhkk...',
        '..khhwwgggggkwggggggpppswwhk..',
        '.kwwgggddddkwwddddppsllspggwk.',
        'kwgggdddduukddddddppsssppdggwk',
        'kwgggddduuudddppppssspppddggwk',
        '.kwwgggggddddpppppspppdddggwk.',
        '..kwwggggggddddppppddddgggwk..',
        '...kkddddddddddddddddddddkk...',
        '.....kkuuuuuuuuuuuuuuuukk.....',
        '.......kkkkkkkkkkkkkkkk.......',
        '..............................',
        '....zzzzzzzzzzzzzzzzzzzzzz....',
        '.......zzzzzzzzzzzzzzzz.......',
        '..............................',
        '..............................',
      ],
    },

    // Obstacle: Mud Spore Slime (20x20)
    mud_spore: {
      palette: {
        k: '#0e0814',
        u: '#2e1f16',
        b: '#4f3626',
        m: '#785538',
        d: '#386e19',
        g: '#6ec42b',
        l: '#c4ff5c',
        y: '#fff466',
        w: '#ffffff',
        z: 'rgba(9,5,14,0.45)',
      },
      rows: [
        '....................',
        '......kkkkkkkk......',
        '....kkggggggggkk....',
        '...kgglllggdddggk...',
        '..kggllggggddggggk..',
        '.kgglgggggggggggggk.',
        '.kgkkwygkggkkywkggk.',
        'kggkkyygkggkkyykgggk',
        'kgmggggggggggggggmgk',
        'kmmddggggggggggddmmk',
        'kmmmdddggggggdddmmmk',
        'kbmmbddddddddddmmmbk',
        'kbbbbmmmmmmmmmmbbbbk',
        '.kbbubbbbbbbbbbbubk.',
        '..kkuuuuuuuuuuuukk..',
        '....kkkkkkkkkkkk....',
        '....................',
        '...zzzzzzzzzzzzzz...',
        '.....zzzzzzzzzz.....',
        '....................',
      ],
    },

    // Obstacle: Burnt Charcoal (20x20)
    burnt_char: {
      palette: {
        k: '#0a080d',
        u: '#1c1921',
        d: '#2f2a36',
        m: '#4a4354',
        l: '#6e657a',
        r: '#bf341b',
        o: '#f26a24',
        y: '#ffcf59',
        z: 'rgba(9,5,14,0.45)',
      },
      rows: [
        '......kk............',
        '.....kllk....kk.....',
        '....kmmmmk..kllk....',
        '...kmmddmmkkdmmk....',
        '..kmmddrrddmmmmk....',
        '..kmdrooyyorddmk....',
        '.kmmddrooordddmmk...',
        '.kmddddrrrddddmmk...',
        '.kdddddrorddddmmk...',
        '.kdddrooyordddduk...',
        '..kddddrordddduk....',
        '..kuddddddddduuk....',
        '...kkuuuuuuuukk.....',
        '.....kkkkkkkk.......',
        '....................',
        '....zzzzzzzzzzzz....',
        '....................',
        '....................',
        '....................',
        '....................',
      ],
    },

    // ========================
    // TILE SURFACE PIXEL ART
    // ========================
    tile_oil: {
      palette: {
        k: '#4a2906',
        d: '#9c5b0e',
        m: '#de9218',
        l: '#ffcf40',
        w: '#fff8bf',
      },
      rows: [
        '......kkkkkkkk......',
        '...kkkmmmmmmmmkkk...',
        '..kmmlllwwlllllmmk..',
        '.kmmlwwllmmmmmmmmmk.',
        'kmmmwllmmmmmmmmllmmk',
        'kmmmmmmmmmmmmmmlwmmk',
        'kmmmddddmmmmmmmmmmmk',
        '.kmmddddddddddddmdk.',
        '..kkddddddddddddkk..',
        '....kkkkkkkkkkkk....',
      ],
    },

    tile_water: {
      palette: {
        k: '#0b3854',
        d: '#176691',
        m: '#2eb5eb',
        l: '#8ce3ff',
        w: '#f0fdff',
      },
      rows: [
        '......kkkkkkkk......',
        '...kkkmmmmmmmmkkk...',
        '..kmmlllwwlllllmmk..',
        '.kmmlwwllmmmmmmmmmk.',
        'kmmmwllmmmmmmmmllmmk',
        'kmmmmmmmmmmmmmmlwmmk',
        'kmmmddddmmmmmmmmmmmk',
        '.kmmddddddddddddmdk.',
        '..kkddddddddddddkk..',
        '....kkkkkkkkkkkk....',
      ],
    },

    // ========================
    // CRISP 12x12 PIXEL UI ICONS (ZERO OS EMOJIS!)
    // ========================
    // ========================
    // CHUNKY 16-BIT PIXEL BOSSES & MONSTERS (Matches item pixel density!)
    // ========================

    // Stage 1: Mud Spore Slime-Shroom (28x28 chunky pixel art)
    boss_mud_shroom: {
      palette: {
        k: '#0e0814', // bold outline
        u: '#261a14', // deep mud shadow
        b: '#523826', // mud brown
        m: '#7d5938', // warm mud light
        d: '#2c5e1a', // dark moss green
        g: '#58b028', // vibrant toxic green
        l: '#a8f042', // highlight lime
        s: '#d8ff78', // spore sparkle
        e: '#ff9624', // glowing amber eye
        y: '#fff066', // eye core
        w: '#ffffff', // teeth/glint
        r: '#3d241c', // gill shadow
      },
      rows: [
        '....s...................s...',
        '..........kkkkkkkk..........',
        '.......kkkggggggggkkk.......',
        '.....kkggllggggggbbggkk.....',
        '....kgglsllgggggbbmbgggk....',
        '...kgggllggggggggbbggdggk...',
        '..kgggggggbbmggggggggdgggk..',
        '.kggllgggbbbbggggllggddgggk.',
        '.kglglggggbbgggglslggddgggk.',
        'kggggggggggggggggllggddggggk',
        'kggddddggggggggggggggdddgggk',
        'kdgkrrrrrrrrrrrrrrrrrrrrkgdk',
        'kdkrrrkrrrrrrrrrrrrrrkrrrkdk',
        '.kkrbbkrrrkkkkkkkkrrrkbbkrk.',
        '..kgbbkbbbmggggggmbbbkbbgk..',
        '...kkgbbbmkeeyyeekmbbbgkk...',
        '....kbbmmkeeywyeekmmbbk.....',
        '....kbbmmkkeeekkeekmbbk.....',
        '...kbbmmmggmmmmmmggmmbbk....',
        '...kbbmmkwkwkwkwkwkmbbbk....',
        '...kbbmmkgkkkkkkkgkmbbbk....',
        '..kubbmmgggllggllggmmbbuk...',
        '..kubbbmgglglggglggmbbbuk...',
        '.kudbbbmgggdggggdggmbbbdmk..',
        '.kuddbbbbmmggggggmmbbbbddk..',
        '..kudddbbbbmmmmmmbbbbdddk...',
        '...kkuuuudddddddddduuuukk...',
        '.....kkkkkkkkkkkkkkkkkk.....',
      ],
    },

    // Stage 2: Glutton Dirty-Plate Mimic (28x28 chunky pixel art)
    boss_glutton_plate: {
      palette: {
        k: '#0e0814',
        u: '#3a3442', // deep plate shadow
        d: '#6e6a7a', // plate dark grey
        g: '#a8a5b5', // plate mid
        w: '#e8e6f0', // plate porcelain
        h: '#ffffff', // crisp shine
        p: '#4a1b5c', // purple grease dark
        v: '#8c36ad', // purple grease mid
        m: '#d273f5', // purple grease highlight
        y: '#ffe642', // wild yellow eyes
        o: '#ff9c24', // rim torchlight
        t: '#f5e8c8', // fang teeth
        s: '#8a95a8', // cutlery silver
      },
      rows: [
        '.......kkkkkkkkkkkkkk.......',
        '....kkkhhhhwwwwwwwwhhkkk....',
        '...khhwwgggggggggggggwwhk...',
        '..kwwgggddddddddddddgggowk..',
        '...kkddddddddddddddddodkk...',
        '....kwwwwggggggggggggwwk....',
        '...kwwgkkkkkkkkkkkkkkgowk...',
        '..kwwgkppppppppppppppkgowk..',
        '..kddgkppkyykppkyykppkgddk..',
        '...kkdkppkyykppkyykppkdkk...',
        '.kk.kwwggggggggggggggwwk.kk.',
        'kshkkwwgkkkkkkkkkkkkkgwkkhsk',
        '.kskkddktkktkktkktkktkdkksk.',
        '..kskkpktttktttktttkpkpksk..',
        '...kkvpkppppppppppppkpvkk...',
        '.kkkvvpkppvvvvvvvvppkpvvkkk.',
        'kshkvvpkpttktttktttkkpvvkhsk',
        '.kskvvpkkkkkkkkkkkkkkpvvksk.',
        '..kkwwggvvvvmmvvvmmvggwwkk..',
        '...kwwggddvvmmvvvvddggowk...',
        '..kwwgggdddvvvvvvdddgggowk..',
        '...kkdddddvvvmmvvddddodkk...',
        '...kwwggggddvvvvddggggowk...',
        '..kwwgggddddvvvvddddgggowk..',
        '...kkddddddddvvddddddodkk...',
        '....kkuuuuuuuvvuuuuuuokk....',
        '......kkkkkkkkkkkkkkkk......',
        '............................',
      ],
    },

    // Stage 3: Iron-Armored Shroom King (32x32 chunky pixel art)
    boss_iron_king: {
      palette: {
        k: '#0e0814',
        u: '#241438', // deep purple cap
        d: '#4d227a', // mid purple cap
        p: '#8838cf', // bright purple cap
        l: '#d178ff', // glowing violet spots
        c: '#7ef0ff', // cyan spot spark
        a: '#282936', // dark iron armor
        i: '#4a4d61', // mid iron armor
        m: '#8288a1', // iron highlight
        h: '#d8e0f2', // metallic specular
        b: '#a86b2d', // brass trim
        g: '#f5c451', // gold/eye glow
        y: '#fff48a', // bright yellow eye/fire
        r: '#e03e1f', // red-hot spatula
        o: '#ff8a24', // orange-hot spatula
        w: '#ffffff', // white hot glint
      },
      rows: [
        '............kkkkkkkkkk..........',
        '..........kkhhhhmmmmhhkk........',
        '.........khmiiiiiiiiiiimkk..kk..',
        '.kkkkk...kmiaaaaaaaaaaiimkkhmhk.',
        'koorook..kmbbbbbbbbbbbbimkmiik..',
        'korwrok.kkkbgbggbbggbgbkkkkk....',
        'koryrok.kpppllppppppplllppk.....',
        'korkrok.kpplclppddppplclppk.....',
        'kororokkkppppppddddpppppppkk....',
        'korkrokkpddllppddddppllddppk....',
        '.koorokkpddllppddddppllddppk....',
        '..kork.kppddddppppppddddpppuk...',
        '..kork.kddddduuuuuuuuuudddduk...',
        '..kork..kkkkkkkkkkkkkkkkkkkk....',
        '..kork....kuudddddddddddduk.....',
        '..kork...kudkgyykkddkgyykduk....',
        '..kork...kudkgyykkddkgyykduk....',
        '..kork..kkimkddddddddddddmikk...',
        '.kkork.kmihmiibbbbbbbbiimhimk...',
        '.kmhmk.kmiiiiaaaiiiiaaaiiiimk...',
        '.kmiikkmiaaaiibbbbbbbbiiaaaimk..',
        '.kkikkkmiaaaiiaaiiiiaaiiaaaimk..',
        '..kork.kmiaiiiaaiiiiaaiiiiaimk..',
        '..kork.kmihiiiaahiiihaaiihimk...',
        '..kork..kmiiiiaaiiiiaaiiiimk....',
        '..kork..kmiaaaiibbbbbbiiaimk....',
        '..kork..kmiaaaiiaaiiaaiiaimk....',
        '..kork..kmaaaaiiaaiiaaiaaamk....',
        '..kork...kmaaaaiaaaiaaaaamk.....',
        '..kork...kkaaakkkkkkkkaaakk.....',
        '..kkkk....kkkk.......kkkk.......',
        '................................',
      ],
    },

    // --- Minimalist Fixed-Slot Stat & Intent Pixel Icons (12x12) ---
    // Market ingredients, prepared dishes, tools, and diners.
    fish: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#252b47', d: '#385477', b: '#4d83a2', t: '#67b5b1',
        g: '#a0d2bc', w: '#e6f1cf', s: '#cc766e',
      },
      rows: [
        '..............................',
        '................d.............',
        '...........kkkkddd............',
        '.......kkkkuuuddddd.........k.',
        '....kkkkuuubbbdduukkkk....kkk.',
        '...kkuuubbbtttttbdddukk..kkuk.',
        '..kkudbbdtttgtttgtbbddukkuutk.',
        '.kkudwttdtgtttgttbbbbduuuttuk.',
        '.kudbkttdttgbbbbbgbbduuuubuuk.',
        '.kdbbbbdsbbbbbbbdwwuuuukkubuk.',
        '.kudkwwdwswwwwwwwwuuukk..kkbk.',
        '..kkwwwwwwwwwwuuuukkk.....kkk.',
        '....kkkkkuuuuuukkkzzz.......k.',
        '...zzzzzzkkkkkkzzzzzzzzzzzz...',
        '...zzzzzzzzzzzzzzzzzzzzzzzz...',
        '..............................',
      ],
    },

    shrimp: {
      palette: {
        k: '#160f19', z: '#0b0915a0', d: '#9d4249', r: '#c5564c', o: '#e87554', p: '#fa9f69',
        w: '#ffe2a6', g: '#6cb584',
      },
      rows: [
        '........................',
        '........................',
        '.......kkkk.............',
        '.....kkddddkkkk.....g...',
        '....kdooooooodkk...gw...',
        '...kdoppwwwppookk.......',
        '..kdoopppooppwpokk....g.',
        '.kdowoowooooopwwrrk.....',
        '.kdokooodkddoorrpok.....',
        '.koookodk.kddoppoodk....',
        '.kooordk....ddooorrk....',
        '.kdpork.....ddorrokk....',
        '..pddr.......dooodk.....',
        '..pkr.......dooodkk.....',
        '.p..r.....kdorrdkk......',
        '.........kdooddrr.......',
        '........kdokkkkk........',
        '........kdkkkkk.........',
        '........kdkkwkkkk..kk...',
        '....zzzzzddkkkkkkkkkdk..',
        '..zzzzzzzzdddkkkkdddddk.',
        '....zzzzzzzdddkkkkdddk..',
        '............z.....kkk...',
        '........................',
      ],
    },

    rice_cake: {
      palette: {
        k: '#160f19', z: '#0b0915a0', d: '#a78a71', c: '#dac29a', w: '#f6dfb7', h: '#fff2ce',
        a: '#8b532f', b: '#bf7943', g: '#65a578',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '......g......kkkkkkk....',
        '....kkkkkkk.kccccccck...',
        '...kccccccckcchhhhhhck..',
        '..kcchhhhhhkcccbccccck..',
        '..kcccbcccckdwwwwwbwdk..',
        '..kdwwwwwbwkddcccccddk..',
        '..kddccckkkkkkkabaaagk..',
        '..kddaakccccccckdddkk...',
        '...kdgkcchhhhhhckkgk....',
        '....kkkcccbccccck.......',
        '......kdwwwwwbwdk.......',
        '......kddcccccddk.g.....',
        '......kddaabaaadk.......',
        '.......kddddddkk........',
        '....zzzzkkkkkkkzzzzzz...',
        '..zzzzzzzzzzzzzzzzzzzzz.',
        '....zzzzzzzzzzzzzzzzz...',
        '........................',
        '........................',
      ],
    },

    lard: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#805158', d: '#b4786a', r: '#db9d7e', c: '#edc29a',
        w: '#ffeac4', h: '#fff4db',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '...........kkkkk........',
        '.........kkkcccckkkkk...',
        '.......kkkccwwwwwwcckk..',
        '......kkcwwwwwwwhhwcuk..',
        '.....kcwwwwwhhhhwwwccuk.',
        '....kcwwwwhhwwwwwwcrruk.',
        '...kcwwwwhwwwwwrwccrruk.',
        '..kcwwwhhwwwwrwwccrrrk..',
        '..kcwwhwwwrwwwcccrrrrk..',
        '..kccwwwrwwwwccrrrrduk..',
        '..krccwwwccccrrrrrduk...',
        '..krrrcccrrrrrrrdduuk...',
        '..kurrrrrrrcccrdruuk....',
        '...kurrrcccrrrruuuk.....',
        '....kurrrrrrruuuuk......',
        '.....kkuuuuuuuuukzz.....',
        '...zzzkkkkkkkkkkzzzzzz..',
        '...zzzzzzzzzzzzzzzzzzz..',
        '......zzzzzzzzzzzzz.....',
        '........................',
        '........................',
      ],
    },

    chili_oil: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#612240', v: '#a33732', g: '#ef8951', b: '#a8644c',
        t: '#d38a55', a: '#ecd39b', h: '#ffefc0', q: '#ad572f', m: '#722236',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '......kkkkkkkkkkkk......',
        '......thhhhhhhhhtt......',
        '.....ktaattttttttt......',
        '.....kbaabbbbbbbbbk.....',
        '.....kbaabbbbbbbbbk.....',
        '....kubbbbbbbbbbbbk.....',
        '...kuvvvvvvvvvvvvvuk....',
        '..kuvvggggvvvvvvvvvuk...',
        '..kuvgvvvvvvvvvvvvvvuk..',
        '..kuvgvqaaaaaaaaqvvtuk..',
        '..kuvgvqhhaammaaqvvvuk..',
        '..kuvgvqmmmmtmaaqvvvuk..',
        '..kuvgvqmmttmaaaqvvvuk..',
        '..kutgvqmtmmaaaaqvvvuk..',
        '..kuvvvqaaaaaaaaqvvuuk..',
        '..kuuvvqqqqqqqqqqvuukk..',
        '...kuuvvvvvvvtvvvuukk...',
        '....kuuuuuuuuuuuuukk....',
        '....zkkkkkkkkkkkkkkzz...',
        '.....zzzzzzzzzzzzzzz....',
        '........................',
      ],
    },

    scallion_oil: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#25483a', v: '#50794d', g: '#a5b56f', b: '#a8644c',
        t: '#d38a55', a: '#ecd39b', h: '#ffefc0', q: '#687844', m: '#3e775b', j: '#9fb96b',
      },
      rows: [
        '........................',
        '.........kkkkkk.........',
        '.........hhhhhb.........',
        '........kbttttt.........',
        '........kbbbbbbk........',
        '........kbbbbbbk........',
        '........kuvvvvuk........',
        '........kuvvvvuk........',
        '.......kkuvvvvukk.......',
        '......kkuugvvvuukk......',
        '.....kkuvgvvvvvuukk.....',
        '....kuuvgvvvvvvvvukk....',
        '...kuuvgvvvvvvvvvjukk...',
        '...kuvvqhhaaaaaaqvvuk...',
        '...kuvgqaaaajmjaqvvuk...',
        '...kuvgqaajamamaqvvuk...',
        '...kuvgqaammmmaaqvvjk...',
        '...kuvgqamamaaaaqvvuk...',
        '...kuuvqqqqqqqqqqvukk...',
        '...kkuuvvvvvvvvvvukk....',
        '....kkuuuuuuuuuuukkz....',
        '....zkkkkkkkkkkkkkzzz...',
        '.....zzzzzzzzzzzzzzz....',
        '........................',
      ],
    },

    sweet_chili: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#4a1f3a', v: '#8b3656', g: '#de7d85', b: '#a8644c',
        t: '#d38a55', a: '#ecd39b', h: '#ffefc0', q: '#ab4959', m: '#b54c55', j: '#ffd2a2',
      },
      rows: [
        '........................',
        '.........kkkkkk.........',
        '.........hhhhhb.........',
        '........kbttttt.........',
        '........kbbbbbbk........',
        '........kbbbbbbk........',
        '........kuvvvvuk........',
        '........kuvvvvuk........',
        '.......kkuvvvvukk.......',
        '......kkuugvvvuukk......',
        '.....kkuvgvvvvvjukk.....',
        '....kuuvgvvvvvvvvukk....',
        '...kuuvgvvvvvvvvvvukk...',
        '...kuvvqhmaaamaaqvvuk...',
        '...kuvgqmmjammjaqvvuk...',
        '...kuvjqammmmmmaqvvuk...',
        '...kuvgqaammmmaaqvvuk...',
        '...kuvgqaaammaaaqvvuk...',
        '...kuuvqqqqqqqqqqvukk...',
        '...kkuuvvvvvvvvvvukk....',
        '....kkuuuuuuuuuuukkz....',
        '....zkkkkkkkkkkkkkzzz...',
        '.....zzzzzzzzzzzzzzz....',
        '........................',
      ],
    },

    starter_brine: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#513027', v: '#865138', g: '#c18b5a', b: '#a8644c',
        t: '#d38a55', a: '#ecd39b', h: '#ffefc0', q: '#895436', m: '#6b4538',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '......kkkkkkkkkkkk......',
        '......thhhhhhhhhtt......',
        '.....ktaattttttttt......',
        '.....kbaabbbbbbbbbk.....',
        '.....kbaabbbbbbbbbk.....',
        '....kubbbbbbbbbbbbk.....',
        '...kuvvvvvvvvvvvvvuk....',
        '..kuvvggggvvvvvvvvvuk...',
        '..kuvgvvvvvvvvvvvvvvuk..',
        '..kuvgvqaaaaaaaaqvvvuk..',
        '..kuvgvqhhaaaaaaqvvvuk..',
        '..kuvgvqhmmmmmmaqvvvuk..',
        '..kuvgvqhaaaaataqvvvuk..',
        '..kuvgvqhtmmmmaaqvvvuk..',
        '..kuvvvqaaaaaaaaqvvuuk..',
        '..kuuvvqqqqqqqqqqvuukk..',
        '...kuuvvvvvvvvvvvuukk...',
        '....kuuuuuuuuuuuuukk....',
        '....zkkkkkkkkkkkkkkzz...',
        '.....zzzzzzzzzzzzzzz....',
        '........................',
      ],
    },

    starter_pickle: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#33463a', v: '#606b4b', g: '#aba65e', b: '#a8644c',
        t: '#d38a55', a: '#ecd39b', h: '#ffefc0', q: '#7c623d', m: '#6c743e', j: '#c6b46d',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '......kkkkkkkkkkkk......',
        '......thhhhhhhhhtt......',
        '.....ktaattttttttt......',
        '.....kbaabbbbbbbbbk.....',
        '.....kbaabbbbbbbbbk.....',
        '....kubbbbbbbbbbbbk.....',
        '...kuvvvvvvvvvvvvvuk....',
        '..kuvvggggvvvvvvvvvuk...',
        '..kuvgvvvvvvvvvvvvvvuk..',
        '..kuvgvqaaaaaaaaqvjvuk..',
        '..kuvgvqhhmmmaaaqvvvuk..',
        '..kuvgvqhmmjmmaaqvvvuk..',
        '..kuvgvqhmmmmjaaqvvvuk..',
        '..kuvgvqhamjmaaaqvvvuk..',
        '..kuvvvqaaaaaaaaqvvuuk..',
        '..kuuvvqqqqqqqqqqvuukk..',
        '...kuuvvvvvvvvvvvuukk...',
        '....kuuuuuuuuuuuuukk....',
        '....zkkkkkkkkkkkkkkzz...',
        '.....zzzzzzzzzzzzzzz....',
        '........................',
      ],
    },

    starter_culture: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#3e304c', v: '#685179', g: '#ae83a0', b: '#a8644c',
        t: '#d38a55', a: '#ecd39b', h: '#ffefc0', q: '#7d597e', m: '#64466f', j: '#dcacc7',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '......kkkkkkkkkkkk......',
        '......thhhhhhhhhtt......',
        '.....ktaattttttttt......',
        '.....kbaabbbbbbbbbk.....',
        '.....kbaabbbbbbbbbk.....',
        '....kubbbbbbbbbbbbk.....',
        '...kuvvvvvvvvvvvvvuk....',
        '..kuvvggggvvvvvvvvvuk...',
        '..kuvgvvvvvvvvvvvvvvuk..',
        '..kuvgvqaaaaaaaaqvjvuk..',
        '..kuvgvqhhmmmmaaqvvvuk..',
        '..kuvgvqhmmmmjmaqvvvuk..',
        '..kuvgvqmmjmmmmjqvvvuk..',
        '..kuvgvqhaaamaaaqvvvuk..',
        '..kuvvvqaaaamaaaqvvuuk..',
        '..kuuvvqqqqqqqqqqvuukk..',
        '...kuuvvvvvvvvvvvuukk...',
        '....kuuuuuuuuuuuuukk....',
        '....zkkkkkkkkkkkkkkzz...',
        '.....zzzzzzzzzzzzzzz....',
        '........................',
      ],
    },

    starter_salt: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#2e485a', v: '#557a88', g: '#9bd1c5', b: '#a8644c',
        t: '#d38a55', a: '#ecd39b', h: '#ffefc0', q: '#5f8f8d', m: '#457779', j: '#d3f1da',
      },
      rows: [
        '........................',
        '.........kkkkkk.........',
        '.........hhhhhb.........',
        '........kbttttt.........',
        '........kbbbbbbk........',
        '........kbbbbbbk........',
        '........kuvvvvuk........',
        '........kuvvvvuk........',
        '.......kkuvvvvukk.......',
        '......kkuugvvvuukk......',
        '.....kkuvgvvvvvuukk.....',
        '....kuuvgvvvvvvvvjkk....',
        '...kuuvgvvvvvvvvvvukk...',
        '...kuvvvvvvmvvvvvvvuk...',
        '...kuvgvvvmmjvvvvvvuk...',
        '...kuvgqqmmjmmqqqvvuk...',
        '...kuvgqqmmmjmqqqqvuk...',
        '...kuvgqammmmajaaqvuk...',
        '...kuuvqqqqqqqqqqqukk...',
        '...kkuuvvvvvvvvvvukk....',
        '....kkuuuuuuuuuuukkz....',
        '....zkkkkkkkkkkkkkzzz...',
        '.....zzzzzzzzzzzzzzz....',
        '........................',
      ],
    },

    starter_yeast: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#55434e', v: '#a78366', g: '#e5c598', b: '#a8644c',
        t: '#d38a55', a: '#ecd39b', h: '#ffefc0', q: '#7a5350', m: '#895340',
      },
      rows: [
        '........................',
        '.........kkkkkk.........',
        '.........hhhhhb.........',
        '........kbttttt.........',
        '........kbbbbbbk........',
        '........kbbbbbbk........',
        '........kuvvvvuk........',
        '........kuvvvvuk........',
        '.......kkuvvvvukk.......',
        '......kkuugvvvuukk......',
        '.....kkuvgvvvvvuukk.....',
        '....kuuvgvvvvvvvvukk....',
        '...kuuvgvvvvvvvvhvukk...',
        '...kuvvqhhaamaaaqvvuk...',
        '...kuvgqaammmmmaqvhuk...',
        '...kuvgqaaaamaaaqvvuk...',
        '...kuvgqaaaamaaaqvvuk...',
        '...kuvgqaammmmmaqvvuk...',
        '...kuuvqqqqqqqqqqvukk...',
        '...kkuuvvvvvvvvvvukk....',
        '....kkuuuuuuuuuuukkz....',
        '....zkkkkkkkkkkkkkzzz...',
        '.....zzzzzzzzzzzzzzz....',
        '........................',
      ],
    },

    braised_egg: {
      palette: {
        k: '#160f19', z: '#0b0915a0', d: '#88503d', a: '#b77748', c: '#e2a46c', w: '#ffe3ad',
        h: '#fff0cf', s: '#f3c15e', o: '#dc954e',
      },
      rows: [
        '........................',
        '........................',
        '.........kkkkkk.........',
        '........kdaaddkk........',
        '.......kdaahaadkk.......',
        '......kdahwaaaadkk......',
        '.....kdacwaaahaadk......',
        '.....kdawaahaaaadk......',
        '....kdacaaaaaaaadk......',
        '....kdacaaaaaaaadkk.....',
        '...kdaaaaaaaaaaakkk.....',
        '...kdaaaaaaaakkkkaakk...',
        '...kdaahaaaakkwwwwwakk..',
        '...kdaaaaaakkwwwwwwwakk.',
        '...kdaaaaaakwwwwwwwhwkk.',
        '...kddaaaakwwwhshsswwak.',
        '....kdddddawwosssssowak.',
        '.....kkkdkawwhsssssoakk.',
        '........kkkawwooooohakk.',
        '....zzzzzzkkawwwwaaakk..',
        '..zzzzzzzzzkkkaaaaakkzz.',
        '....zzzzzzzzzzkkkkzzz...',
        '........................',
        '........................',
      ],
    },

    melon: {
      palette: {
        k: '#160f19', z: '#0b0915a0', d: '#427554', m: '#77a35e', t: '#a2bb73', c: '#ccd689',
        h: '#fff0b2', s: '#daa56c', g: '#f0c382',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '....................k...',
        '...................kk...',
        '....kkkkkkkkkkkkkkddkk..',
        '...kdmmmmmmmmmmmmmmmdk..',
        '..kdmmcccccccccccccmdk..',
        '..kdmccgghhhcccggcmmdk..',
        '..kdmchhhggggsggccmmdk..',
        '..kmccggggsgggsccmmddk..',
        '..kmcggggggsggccmmdddk..',
        '..kmccgggggggccmmdddk...',
        '..kdtccgggggccmmddtk....',
        '...ktmccccccchmddddk....',
        '...kdmmcccmhhmddddk.....',
        '....kdmmmhhmmddtdk......',
        '.....ktmmmddddddk.......',
        '......kddtdddddk........',
        '....zzzkkkkkkkkzzzzzz...',
        '.zzzzzzzzzzzzzzzzzzzzzzz',
        '....zzzzzzzzzzzzzzzzz...',
        '........................',
        '........................',
      ],
    },

    pickle: {
      palette: {
        k: '#160f19', z: '#0b0915a0', d: '#a75555', m: '#d77c65', s: '#ebaa7b', w: '#ffe4ac',
        h: '#fff2ce', g: '#67a282', a: '#54845a',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '........................',
        '.............kkkkkk.....',
        '........aag.kssssssk....',
        '.......aaa.ksshhhhhsk...',
        '......aaa..kssgsssssdk..',
        '.....gaa...ksgwwwwwddk..',
        '....aaakkk.kgsssdddddk..',
        '...kaammmmkgddddddddka..',
        '..kmmhhhhhmkkddddddka...',
        '..kmmmmmmmmkkkkkkkkga...',
        '..kmwwwwwwkssssssk.a....',
        '..kdmmmddksshhhhhsa.....',
        '..kddddddkssssssssdk....',
        '...kdddddkswwgwwwddk....',
        '....kkkkkkdsssdddddk....',
        '.........kddddddddk.....',
        '....zzzzzzkddddddkzzz...',
        '..zzzzzzzzzkkkkkkzzzzzz.',
        '....zzzzzzzzzzzzzzzzz...',
        '........................',
        '........................',
      ],
    },

    snow_pear: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#4a5362', d: '#768f8a', m: '#b7c89a', w: '#e9e9ac',
        h: '#fff5cf', s: '#896447', g: '#6daf8c', i: '#9be3d9',
      },
      rows: [
        '........................',
        '..........k.............',
        '..........ksk...........',
        '..........ksk...gg......',
        '..........ksk.gggg......',
        '........kkksggggg.i.....',
        '........kuusggg...i.....',
        '........kmmmmdk.iiiii...',
        '....i...kmmmmduk..i.....',
        '........kdhwmmuk..i.....',
        '.......kuwwwmmuk........',
        '......kumwwwmmduk...i...',
        '.....kumwwwwwmmduk......',
        '....kudwwwwwwmmmduk.....',
        '....kdmwhwwwmmmmmduk....',
        '...kudmmmmmmmmmmdduk....',
        '...kudmmmmmmmmmmdduuk...',
        '...kuddmmmmmmhddduuk....',
        '....kudddddddddduik.....',
        '.....kuuuuuuuuuuuk......',
        '......kkkkkkkkkkkzz.....',
        '....zzzzzzzzzzzzzzzzz...',
        '......zzzzzzzzzzzzz.....',
        '........................',
      ],
    },

    candied_haw: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#681e38', d: '#a03743', m: '#d54d50', s: '#eb7960',
        w: '#ffd89a', h: '#fff3ce', a: '#a06940',
      },
      rows: [
        '........................',
        '........................',
        '..................k.....',
        '................kuuukkk.',
        '...............kmwmwdkk.',
        '..............kmhmmmduk.',
        '..............kmmmmmduk.',
        '.............kkummmdduk.',
        '...........kuuukuddduk..',
        '..........kmwmwdkuuuk...',
        '.....s...kmhmmmdukk.....',
        '.........kmmmmmduk..s...',
        '........kkummmdduk......',
        '......kuuukuddduk.......',
        '.....kmwmwdkuuuk........',
        '....kmhmmmdukk..........',
        '....kmmmmmduk.s.........',
        '...skummmdduk...........',
        '.....kuddduk............',
        '.....akuuukzzzzzzzz.....',
        '....akkzkzzzzzzzzzzzz...',
        '....kkzzzzzzzzzzzzz.....',
        '........................',
        '........................',
      ],
    },

    babao: {
      palette: {
        k: '#160f19', z: '#0b0915a0', d: '#c19175', c: '#ebc693', w: '#ffdfae', h: '#fff2ce',
        g: '#83ac72', a: '#6b9074',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '........................',
        '..........kk............',
        '........kdddkkk.........',
        '.....g.kddcwwddk........',
        '......gkdcwwwhcdk.......',
        '....kdddkkkwwwhcdk......',
        '...kddcwwddkwwhwcdk.....',
        '..kddcwwwhcdkwwccdk.....',
        '..kdcwhwwwhcdkcccdk.....',
        '.kdcwwwhwwhwcdkcddk.....',
        '.kdcwwwhwwwccdkddk..ag..',
        '.kdccwwwwwcccdkdk.agaa..',
        '.kkcccccccccddkkagaaa...',
        '..kccccccccddk..aaa.....',
        '..kdcccdddddk...........',
        '...kddddkkkk............',
        '....kkkkzzzzzzzzzzzzz...',
        '..zzzzzzzzzzzzzzzzzzzzz.',
        '....zzzzzzzzzzzzzzzzz...',
        '........................',
        '........................',
      ],
    },

    broth: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#8c5339', b: '#b9845b', h: '#eed095', d: '#b46745',
        m: '#e6ab61', t: '#6ab589', w: '#ffe3b1', a: '#ddd2b7',
      },
      rows: [
        '............................',
        '............a...............',
        '...........a...h............',
        '..........a.....h...........',
        '.........kkakkkkhk..........',
        '......kkkkhahhhhhhkkk.......',
        '....kkkhhhdddddddddhhkk.....',
        '...kkhhddwwddddddmmddhhk....',
        '..kkhhdwwddmmddddddmmdhhk...',
        '..khhdddmmmdddddwwdtddhhhk..',
        '..kuhhtddtdddwwwdddddhhhuk..',
        '...kbhhdmmmmmdddddhhhwhbk...',
        '...kubhhhhhhhmmmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    seafood_congee: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#27485b', b: '#4c7c83', h: '#a8c6ab', d: '#bd7358',
        m: '#edd2a3', t: '#76ab8b', w: '#ffe3b1',
      },
      rows: [
        '............................',
        '............................',
        '.......................h....',
        '......................ht....',
        '.........kkkkkkkkk...ht.....',
        '......kkkkhhhhhhhhkkht......',
        '....kkkhhhdddddddddhtkk.....',
        '...kkhhddwwmmmwmddhtdhhk....',
        '..kkhhdmmmmmmmmmmhtmddhhk...',
        '..khhdmmwmmmmmmmmmmtmdhhhk..',
        '..kuhhtmmtmmwmmmwmmmdhhhuk..',
        '...kbhhdmmmmmmmmddhhhwhbk...',
        '...kubhhhhhhhmmmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    ice_jelly: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#334760', b: '#61749b', h: '#bbd4bf', d: '#a35562',
        m: '#dfa178', t: '#85c7bb', w: '#ffe3b1',
      },
      rows: [
        '............................',
        '............................',
        '............................',
        '............................',
        '.........kkkkkkkkk..........',
        '......kkktthhhhhhttkk.......',
        '....kkkhtttwtdddtttwtkk.....',
        '...kkhhdtwwttttmtwwtthhk....',
        '..kkhhdmtttttttwtttttmhhk...',
        '..khhddddttttwwtttttddhhhk..',
        '..kuhhtddtmdtttttddmdhhhuk..',
        '...kbhhdmmmmmtttddhhhwhbk...',
        '...kubhhhhhhhmmmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    malatang: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#5d303d', b: '#985052', h: '#eab075', d: '#a73d3e',
        m: '#e47952', t: '#78ab6e', w: '#ffe3b1',
      },
      rows: [
        '............................',
        '............................',
        '........................w...',
        '.......................w....',
        '.........kkkkkkkkk....w..m..',
        '......kkkmwwhhhhhhkkk.w.m...',
        '....kkkmwwmmmmddmwwhhwkm....',
        '...kkhhmmdddmmmwwmmmwhmk....',
        '..kkhhdmmddmmmmmdddwmmhhk...',
        '..khhddddmmmmmmmddmtmdhhhk..',
        '..kuhhtddtddddddmmmmmhhhuk..',
        '...kbhhdmmmmmdddddhhhwhbk...',
        '...kubhhhhhhhmmmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    mix_pot: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#433444', b: '#854c44', h: '#c9a07e', d: '#926443',
        m: '#d3ab6a', t: '#78ab6e', w: '#ffe3b1', a: '#ddd2b7',
      },
      rows: [
        '............................',
        '............a...............',
        '...........a...h............',
        '..........a.....h...........',
        '.........kkakkkkhk..........',
        '......kkkkhahhhhhhkkk.......',
        '....kkkhhwwddddddddwhkk.....',
        '...kkhhwwmmmddtddwwwwwhk....',
        '..kkhhdmmmmmttmttwmwwwhhk...',
        '..khhddmmmmmtttttwwtwwhhhk..',
        '..kuhhtddtddtttttmdwdhhhuk..',
        '...kbhhdmmmmmdtdddhhhwhbk...',
        '...kubhhhhhhhmmmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    dish_hongshao: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#54303b', b: '#a5685b', h: '#ecd09f', d: '#ac5042',
        m: '#df8456', t: '#76ac76', w: '#ffe3b1', v: '#543343',
      },
      rows: [
        '............................',
        '............................',
        '............................',
        '............................',
        '.........kkkkkkkkk..........',
        '......kkkkhhhhhhhhkkk.......',
        '....kkkhhhmwdddddddmwkk.....',
        '...kkhhdmwwmvddddmwwmvhk....',
        '..kkhhdwvvvvvddmwvvvvvhhk...',
        '..khhdddddvvdmwwmvdtvdhhhk..',
        '..kuhhtddtdddvvvvvdddhhhuk..',
        '...kbhhdmmmmmddvvdhhhwhbk...',
        '...kubhhhhhhhmmmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    dish_lurou: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#42434f', b: '#706d77', h: '#c1b0a1', d: '#995642',
        m: '#db925f', t: '#6b9b76', w: '#ffe3b1', v: '#543343',
      },
      rows: [
        '............................',
        '............................',
        '............................',
        '............................',
        '.........kkkkkkkkk..........',
        '......kkkkhhhhhhhhkkk.......',
        '....kkkhhhmwdddddddmwkk.....',
        '...kkhhdmwwmvddddmwwmvhk....',
        '..kkhhdwvvvvvddmwvvvvvhhk...',
        '..khhdddddvvdmwwmvdtvdhhhk..',
        '..kuhhtddtdddvvvvvdddhhhuk..',
        '...kbhhdmmmmmddvvdhhhwhbk...',
        '...kubhhhhhhhmmmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    dish_dunrou: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#422f38', b: '#7d5e52', h: '#d3ae8a', d: '#865755',
        m: '#d29a7b', t: '#9d9e77', w: '#ffe3b1', v: '#543343', a: '#ddd2b7',
      },
      rows: [
        '............................',
        '............a...............',
        '...........a...h............',
        '..........a.....h...........',
        '.........kkakkkkhk..........',
        '......kkkkhahhhhhhkkk.......',
        '....kkkhaaawdddddddmwkk.....',
        '...kkhhaaaaavddddmwwmvhk....',
        '..kkhhdwatavvddmwvvvvvhhk...',
        '..khhdddddvvdmwwmvdtvdhhhk..',
        '..kuhhtddtdddvvvvvdddhhhuk..',
        '...kbhhdmmmmmddvvdhhhwhbk...',
        '...kubhhhhhhhmmmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    dish_shuangshu: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#395548', b: '#5e8368', h: '#b2c68b', d: '#55955e',
        m: '#d3bb75', t: '#87b96f', w: '#ffe3b1', v: '#543343',
      },
      rows: [
        '............................',
        '............................',
        '............................',
        '............................',
        '.........kkkkkkkkk..........',
        '......kkkkhhhhhhhhkkk.......',
        '....kkkhhhdddddddddhtwk.....',
        '...kkhhddwwtwddddddwwthk....',
        '..kkhhdwwdwwtdddtwwtvdhhk...',
        '..khhddddwtvdddwwtttddhhhk..',
        '..kuhhtdtttdddwtvttddhhhuk..',
        '...kbhhdttmmmtttddhhhwhbk...',
        '...kubhhhhhhhttmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    dish_liangban: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#34455a', b: '#547782', h: '#bad1b4', d: '#749d58',
        m: '#d8d589', t: '#8dc27e', w: '#ffe3b1', v: '#543343',
      },
      rows: [
        '............................',
        '............................',
        '............................',
        '............................',
        '.........kkkkkkkkk..........',
        '......kkkkhhhhhhhhkkk.......',
        '....kkkhhhdddddddddhtwk.....',
        '...kkhhddwwtwddddddwwthk....',
        '..kkhhdwwdwwtdddtwwtvdhhk...',
        '..khhddddwtvdddwwtttddhhhk..',
        '..kuhhtdtttdddwtvttddhhhuk..',
        '...kbhhdttmmmtttddhhhwhbk...',
        '...kubhhhhhhhttmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    dish_suancai: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#344e59', b: '#60848b', h: '#cdcfa7', d: '#869270',
        m: '#e9be82', t: '#85af76', w: '#ffe3b1', v: '#543343',
      },
      rows: [
        '............................',
        '............................',
        '............................',
        '............................',
        '.........kkkkkkkkk..........',
        '......kkkkhhhmmmhhkkk.......',
        '....kkkhhhmmmmmmmmdhmmk.....',
        '...kkhhddmmmmmwwwwmmmmhk....',
        '..kkhhdwmmwwwwmmmmmmmmhhk...',
        '..khhdddmmmvmmmwwmdtddhhhk..',
        '..kuhhtddtmmmwwmmddddhhhuk..',
        '...kbhhdmmmmmdddddhhhwhbk...',
        '...kubhhhhhhhmmmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    dish_jiaoyan: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#50374b', b: '#805b75', h: '#d3b5a4', d: '#ae554f',
        m: '#f4895b', t: '#8ab16c', w: '#ffe3b1',
      },
      rows: [
        '............................',
        '............................',
        '............................',
        '............................',
        '.........kkkkkkkkk..........',
        '......kkkmwwhhhhhhkkk.......',
        '....kkkmwwmmmmddmwwhhkk.....',
        '...kkhhmmdddmmmwwmmmmhhk....',
        '..kkhhdmmddmmmmmdddmmdhhk...',
        '..khhddddmmmmmmmddmtmdhhhk..',
        '..kuhhtddtddddddmmmmmhhhuk..',
        '...kbhhdmmmmmdddddhhhwhbk...',
        '...kubhhhhhhhmmmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    dish_niangao: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#395951', b: '#6a8b73', h: '#bfcfa1', d: '#9a765c',
        m: '#e8cf9c', t: '#68a779', w: '#ffe3b1',
      },
      rows: [
        '............................',
        '............................',
        '............................',
        '............................',
        '.........kkkkkkkkk..........',
        '......kkkkhhhhhhhhkkk.......',
        '....kkkhhhdddddddddhhkk.....',
        '...kkhhddwwddddwwmmddhhk....',
        '..kkhhdwwwwmmddmmmmdddhhk...',
        '..khhddddmmmmdddddwtmmhhhk..',
        '..kuhhtddtddwwmmddmmmmhhuk..',
        '...kbhhdmmmmmmmmddhhhwhbk...',
        '...kubhhhhhhhmmmmmmhhhbuk...',
        '...kubbhwhhhhhhhhwhbbbbuk...',
        '...kubbbbbbbbbbbbbbbbbbuk...',
        '...kuubhhhhhhhhhhhhhhhbk....',
        '....kubhbbuuuuuuuuuubbuk....',
        '....kubbbbbbbbbbbbbbhuk.....',
        '.....kubuuuuuuuuuuuuuk......',
        '......kuuuuuuuuuuuukk.......',
        '....zzzkkkkkkkkkkkkkzzzz....',
        '..zzzzzzzzzzzzzzzzzzzzzzzz..',
        '....zzzzzzzzzzzzzzzzzzzz....',
        '............................',
      ],
    },

    roe: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#252f3e', d: '#3c474d', t: '#60705b', s: '#9d454c',
        m: '#e07449', h: '#ffb36a', w: '#ffe9aa',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '.....kssssssssssss......',
        '....sssshmmhwmhmmsss....',
        '...sshmmmmmmmmmmmhmms...',
        '..kssmmmwmmmmmmmmmmmsk..',
        '..sssmmhmmhmmhmmwmmmss..',
        '..kssssmmmmmmmmmmmmssk..',
        '..kssssmmmmmmmmmmmmssk..',
        '..kussssssssssssssssuk..',
        '..kudtssssssssssssdduk..',
        '..kudtddddddddddddtduk..',
        '..kudtdtddddddddddtduk..',
        '..kuutdtddddddddddtuuk..',
        '..kuutdtdddddddduutukk..',
        '..kkuuutuuuuuuuuuuukk...',
        '...kkuuuuuuuuuuuuukkz...',
        '..zzkkkkkkkkkkkkkkkzzzz.',
        '....zzzzzzzzzzzzzzzzz...',
        '........................',
        '........................',
      ],
    },

    octopus: {
      palette: {
        k: '#160f19', z: '#0b0915a0', d: '#734269', m: '#ac6186', p: '#d8859e', h: '#ffb8b7',
        w: '#ffdab7',
      },
      rows: [
        '............................',
        '............................',
        '..............kkk...........',
        '...........kkkdddkkk........',
        '..........kddmpppmdkk.......',
        '.........kdmmpppppmdkk......',
        '.........kmmpphpppmmdkk.....',
        '........kdmphhpppmmmmdk.....',
        '........kdmmppmmmmmmmdk.....',
        '........kmmmmmwmmmwmddk.....',
        '.......kkmmmmmkmmmkmddk.....',
        '.......kkmmmpmmmmmmpddk.....',
        '.......kddmmmmmmpmdddk......',
        '.......kdddmmmmmmdddk...kk..',
        '..kk..kkddddddddddddk..kkkk.',
        '.kdkk.kddddddddddddddkkkddk.',
        '.kddkkkdddddddddddddddkddk..',
        '.kdpddddkddddkkddpdkpppppk..',
        '.kkdhpdkddpdk.kdpdk.kdhkk...',
        '..kkzzzkphdkzzkphdzzzkkz....',
        '..zzzzzkkdkzzzkddkzzzzzzzz..',
        '....zzzzkkzzzzkkkzzzzzzz....',
        '............................',
        '............................',
      ],
    },

    drunk_crab: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#622d46', d: '#9c4c4d', m: '#cc634f', h: '#ec8866',
        a: '#f5ac73', c: '#f4c68b', w: '#ffe5b1', t: '#9a585b',
      },
      rows: [
        '............................',
        '............................',
        '...k...................k....',
        '..kkk.................kkk...',
        '.kkkk..k..........kk..kkkk..',
        '.kdkk.kdk.........kkk.kddk..',
        '.kdmkkddkcw......wckkkkdmk..',
        '.kdmdddddkk......kkkddddmk..',
        '.kdmdddddkkkkkkkkkkkddddmk..',
        '.kddhdadkkkahhhahkkkdadhdk..',
        '.kddahdkmhkkhhhhhkkmkdhadk..',
        '.kddddkkhakkhhhhhakmkkddkk..',
        '..kkddkmmmhhhhhhhhmmmkkkk...',
        '..dkkkkummmttttttmmmukkdddk.',
        '..kkkkkummmmuuuummmmukkkkkk.',
        '.....dkkummmmmmmmmmukkdk....',
        '.ddddkkkuuuummmmuuuukkkddddk',
        '.kkkkk..kkuuuuuuuukk...kkkkk',
        '.......ddkkkkkkkkkkddk......',
        '....zddkkkzzzzzzzzzkkddkz...',
        '..zzdkkkzzzzzzzzzzzzzkkdkzz.',
        '....kkzzzzzzzzzzzzzzzzzkk...',
        '..............z.............',
        '............................',
      ],
    },

    salt_crab: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#402a4d', d: '#685273', m: '#95717f', h: '#d1a397',
        a: '#dfac66', c: '#f1cf8a', w: '#ffedae', t: '#b16f56',
      },
      rows: [
        '............................',
        '............................',
        '...k...................k....',
        '..kkk.................kkk...',
        '.kkkk..k..........kk..kkkk..',
        '.kdkk.kdk.........kkk.kddk..',
        '.kdmkkddkcw......wckkkkdmk..',
        '.kdmdddddkk......kkkddddmk..',
        '.kdmdddddkkkkkkkkkkkddddmk..',
        '.kddhdadkkkahhhahkkkdadhdk..',
        '.kddahdkmhkcchhhcckmkdhadk..',
        '.kddddkkhcckhhhhhacckkddkk..',
        '..kkddkmmmhhhhhhhhmmmkkkk...',
        '..dkkkkummmttttttmmmukkdddk.',
        '..kkkkkummmmuuuummmmukkkkkk.',
        '.....dkkummammmmmamukkdk....',
        '.ddddkkkuuuummmmuuuukkkddddk',
        '.kkkkk..kkuuuuuuuukk...kkkkk',
        '.......ddkkkkkkkkkkddk......',
        '....zddkkkzzzzzzzzzkkddkz...',
        '..zzdkkkzzzzzzzzzzzzzkkdkzz.',
        '....kkzzzzzzzzzzzzzzzzzkk...',
        '..............z.............',
        '............................',
      ],
    },

    tool_oil: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#3d3045', d: '#624246', b: '#9a5b48', t: '#c9874d',
        a: '#eab969', w: '#ffe1a0', g: '#7e9f80',
      },
      rows: [
        '........................',
        '........................',
        '......................g.',
        '......................g.',
        '........................',
        '.....................k..',
        '....kkkk............kkk.',
        '...kkktkk.......kkkkka..',
        '...kktutkk.....kkkkkab..',
        '....tuuut.....kkkkkabb..',
        '.....tutk....kkkkkabb...',
        '.....kddddddddkkkabb....',
        '....kdbbbbbbbbdkabb.....',
        '...kdbbbbbaaaabdbb......',
        '...kbbaatabbbtbbd.......',
        '...kbbbwwwwwwbbbdd......',
        '..kdbtbbbbbbbbtbbd......',
        '..kdbtbbbbbbbbbbddd.....',
        '..kdbtbbbbbbbbbddddk....',
        '..kkdbbbbbbbbbtdddkk....',
        '...kkddddddddddddkkzz...',
        '..zzkkkkkkkkkkkkkkzzzzz.',
        '....zzzzzzzzzzzzzzzzz...',
        '........................',
      ],
    },

    tool_flip: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#342b44', d: '#4e5964', a: '#77918d', h: '#b8c2a6',
        w: '#efe6b7', b: '#804a3e', r: '#bb7556', t: '#e7ac72',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '...................tbrkk',
        '..................bbrrkk',
        '.................trrrrkk',
        '................trrrrkkk',
        '...............trrrrkkk.',
        '..............trrrrkkk..',
        '.............drrrrkkk...',
        '............dwrrrkkk....',
        '.....kkk...dwdkkkkk.....',
        '...kkkddk.dddkkkkk......',
        '..kkddaadkddkkkk........',
        '..kdwahhadkkkkk.........',
        '.kdwhhaaaadkkk..........',
        '.kdaaauuaadkk...........',
        '.kdauuaaaadk............',
        '.kdaaaauuddk............',
        '.kdaauuaddkzzzzzzz......',
        '.kddddddwkzzzzzzzzzzz...',
        '..kkkkkkkzzzzzzzzz......',
        '........................',
        '........................',
      ],
    },

    tool_board: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#523544', d: '#694940', r: '#956142', t: '#c48d53',
        a: '#ecc490', h: '#ffdfa6', g: '#688e76',
      },
      rows: [
        '............................',
        '............................',
        '............................',
        '............................',
        '............................',
        '..............kkkkkkk.......',
        '.......kkkkkkktttttttkk.....',
        '......kkttttttaaaaaatttkkk..',
        '.....kkttaaaaaaaaaaaaattdkk.',
        '....ktttaaaaaaaaaaaaaathtuk.',
        '...ktttaaaaattaagaaaatdthuk.',
        '..ktttaattttagaaaagrrttuuuk.',
        '.kttttttaaaaaaarrrrtttuutuk.',
        '.kttaaaaaaarhrratttttuutuuk.',
        '.kttttharrrttttthhhtuttuukk.',
        '.kuuttttttthhhhhuuuutuuukk..',
        '.kuuuuuthhhuuuuuuuuuuuukk...',
        '.kkuuuuuuuuuuurrrruuuukk....',
        '..kkkuuuuurrrruuuuuuukk.....',
        '....kkuuuuuuuuuuuuuukkzz....',
        '...zzzkkuuuuuukkkkkkkzzzzz..',
        '.....zzzkkkkkkkzzzzzzzzz....',
        '............................',
        '............................',
      ],
    },

    tool_bell: {
      palette: {
        k: '#160f19', z: '#0b0915a0', d: '#875239', r: '#b77440', t: '#d79656', a: '#f0bc77',
        h: '#fff0b7', g: '#8ab58b',
      },
      rows: [
        '........................',
        '..........kkkk..........',
        '.........rhhhr..........',
        '.........rrrrrk.........',
        '........kddddddk.....a..',
        '.......kdrrrrrddk...g...',
        '......kdrrtttrrddk..a...',
        '.....kdrrthtttrrddk.....',
        '.....kdrrhtttttrrdk.....',
        '....akdrtttttttrrdd.....',
        '.....kdrattttttrrddk....',
        '....kdrrattttttrrrdk....',
        '....kdrrattttttrrrdk....',
        '....kdrrttttttrrrrdk....',
        '...kkdrrtttttrrrrrdkk...',
        '..kkddrrrrrrrrrrrrdkkk..',
        '.kkddaaaaaaaaaaaaaadkkk.',
        '.kkhhhhhhhhhhhhhhhhhkkk.',
        '..kkdddddddddddddddkkk..',
        '.....kkkkkttatkkkkkkk...',
        '.....zzzkkttttkkkkzz....',
        '...zzzzzkkttttkkzzzzzz..',
        '.....zzzzkkkkkkzzzzz....',
        '........................',
      ],
    },

    gear_ice: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#302b3f', d: '#444856', w: '#ead6a9', g: '#527a80',
        b: '#678994', h: '#a5d0bb',
      },
      rows: [
        '........................',
        '........................',
        '.......kkkkkkkkkkkkk....',
        '.....kkgggggggggggggk...',
        '...kgggggggggggggggggk..',
        '..kggwggggggggggwgggguk.',
        '..kgghhhhhhhhhhhhhhguuk.',
        '..kgggggggggggggggguuuk.',
        '..kbgbbbbbbbbbbbbbduuuk.',
        '..kbgbuuuuuuuuuuuwduuuk.',
        '..kbgbudbbbbbbbbubduuuk.',
        '..kbgbudddddddddubduuuk.',
        '..kbgbuddgdhdgddubduuuk.',
        '..kbgbudddghgdddubduuuk.',
        '..kbgbuddhhghhddubduuuk.',
        '..kbgbudddghgdddubduuuk.',
        '..kbgbuddgdhdgddubduuuk.',
        '..kbgbuddddhddddubduwuk.',
        '..kbgbudddddddddubduukk.',
        '..kbgbuuuuuuuuuuubdukk..',
        '..kbbbbbbbbbbbbbbbdbk...',
        '..zkkkkkkkkkkkkkkkkkzzz.',
        '....zzzzzzzzzzzzzzzzz...',
        '............z...........',
      ],
    },

    gear_smoke: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#302b3f', d: '#444856', w: '#ead6a9', s: '#b6a080',
        g: '#a2785a', b: '#8a6155', h: '#deaa71',
      },
      rows: [
        '........................',
        '........................',
        '.......kkkkkkkkkkkkk....',
        '.....kkgggggggggggggk...',
        '...kgggggggggggggggggk..',
        '..kggwggggggggggwgggguk.',
        '..kgghhhhhhhhhhhhhhguuk.',
        '..kgggggggggggggggguuuk.',
        '..kbgbbbbbbbbbbbbbduuuk.',
        '..kbgbdddddddddddwduuuk.',
        '..kbgbduuuuuuuuudbduuuk.',
        '..kbgbduuuubbuuudbduuuk.',
        '..kbgbduubbuuuuudbduuuk.',
        '..kbgbdusssssssudbduuuk.',
        '..kbgbduuuuuuuuudbduuuk.',
        '..kbgbduuuuubbbudbduuuk.',
        '..kbgbduuuuuuuuudbduuuk.',
        '..kbgbdusssssssudbduwuk.',
        '..kbgbduuuuuuuuudbduukk.',
        '..kbgbdddddddddddbdukk..',
        '..kbbbbbbbbbbbbbbbdbk...',
        '..zkkkkkkkkkkkkkkkkkzzz.',
        '....zzzzzzzzzzzzzzzzz...',
        '............z...........',
      ],
    },

    chili_lizard: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#274a3c', d: '#3e7356', m: '#689655', h: '#93ad61',
        a: '#d6a564', c: '#f0ca76', w: '#fff0ad', t: '#895043', g: '#76394b',
      },
      rows: [
        '................................',
        '................................',
        '................................',
        '.............kkk................',
        '............kkguk....k..........',
        '............kcgguk..kuk.........',
        '............kcgggukkuuuka.......',
        '............caagduuuuuuk........',
        '..........kaaudmhhhmmuuk.a......',
        '........kkuuudhhhhmhhhukk.......',
        '........kkuudhhhhkkkkmmmukkk....',
        '.........kuumhhhmkckakmmmhduk...',
        '.......a.kuumhmmmkkkcmmmmmhduk..',
        '.........kuummmmmmkkmmmmummuduk.',
        '........akummmmmmmmdddmmmmdduuk.',
        '........kkummmmmmmdddddddddduuk.',
        '......kkkuummmmumddddddddkkkkuk.',
        '....kkkkuuummmmdddddukkwkwuuuk..',
        '...kkkuuuudmdddddddaauaaaaauk...',
        '..kkuuuuddhddddhdaauuukkkkkk....',
        '..kuuuddhddddddaaduuukk.........',
        '..kuuhdtttddhdddduuuuk..........',
        '...kkuudddtttddduuuuk...........',
        '.....kkkkkuuuuuuukkkzzzzzz......',
        '..zzzzzzzzkkkkkkkzzzzzzzzzzzzz..',
        '..zzzzzzzzzzzzzzzzzzzzzzzzzzzz..',
        '.......zzzzzzzzzzzzzzzzzz.......',
        '................................',
      ],
    },

    fire_queen: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#602648', d: '#a4404d', m: '#d16751', h: '#f29365',
        a: '#efb964', c: '#f5db8a', w: '#fff1bd', t: '#99565d',
      },
      rows: [
        '................................',
        '................k...............',
        '...............kkk..............',
        '...............kakk.............',
        '...............kcak.............',
        '.....k........kkcak.............',
        '....kkk.......kkcak.............',
        '....kkk.......kccak.............',
        '....kkkk......kcaakk............',
        '....kkukk.....kcaaak......c.....',
        '....kkuuk.....kcaaak............',
        '....kkuhuk..kkkaaaaak....a......',
        '....kkuhhukkkkuuuuuuuk..........',
        '....kkkuhhukkuudddddduk....a....',
        '....kkkkhhuuudmmmmmmmduk........',
        '....kkkkkuhudmmhhhhhmhdu........',
        '.....kkakkudmmmhhhkkcmmdk.......',
        '......kkkkudmmmmmmkkkmhdukk.....',
        '........kkudmmmmmmmmmmmmduukkk..',
        '.........kkummhhdmmmmmmmmmmuuuk.',
        '..........kuummmddammmmmmmmuumuk',
        '..........kuummdddddaammmmmkmmuk',
        '...h.....kuuuhmddduuuaaddmmmduk.',
        '.....a...kuuumdmmukkuuaaawaaawk.',
        '..dd.....uuummdduhkkkuuaaaaaukk.',
        '........uuttmddtukk.kkuuuuukkk..',
        '.....kkuuttattttkkk..kkkkkkk....',
        '...kkkuuutaaawttkkk.............',
        '..kkkuuudtaaattttkkk............',
        '.kkkuuuddttatttttttkkkk.........',
        '.kkuuudddutttttttuuuddkk........',
        '..kkkkkkkkkkkkkkkkkkkkkkk.......',
      ],
    },

    iron_boar: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#303140', d: '#595565', m: '#817a81', h: '#ada299',
        a: '#8b6a61', c: '#c5956e', w: '#f7d6a7', t: '#7c5559', g: '#464f5d',
      },
      rows: [
        '................................',
        '........k.......................',
        '........kkkk....................',
        '........kuukkk..................',
        '.........uuuuuk.................',
        '.........uuuuuuk................',
        '........kugggghukkkk............',
        '......kkuuuddmmgguuukkkkk.......',
        '.....kkuuddmhhmmmghddddukk......',
        '.....kuudchhchhhmmmcmmhdduk.....',
        '.....kuddhchhhhhmmmmmmcmdduk....',
        '.....kudmhhhhhhkkkmmmmmmmdduk...',
        '.....kummhhhhkkkkkkmmmmmmdddk...',
        '.kk..kummhhhhkkwkkwkaaaaaadduk..',
        '..kukkdmmmmmmmkkkckaaccccccauk..',
        '..kuukwmmmmmmmkkkkmaaaaahhhaak..',
        '..kkukkcmmmmmmmmmmmaahhhuuaaau..',
        '...kuukwcmmmhmmmmmmmaaaauuaauak.',
        '...kuukwwckkkkkkmmdddaaauuattuk.',
        '....kuukwwcwwwwkddddddaatttaukk.',
        '....kuuukwwcwwwkddddduuuuaaukk..',
        '....kkuuudkkkduuuuuuuuuuuuuuk...',
        '.....kkuuuuggggggggguuuuuuuk....',
        '......kkkuuuuuuuuuuukkkkkkk.....',
        '...zzzzzzkkkkkkkkkkkzzzzzzzzzz..',
        '...zzzzzzzzzzzzzzzzzzzzzzzzzzz..',
        '......zzzzzzzzzzzzzzzzzzzzz.....',
        '................................',
      ],
    },

    iron_chief: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#3f283a', d: '#6f4c53', m: '#527773', h: '#80a39a',
        a: '#ad654b', c: '#e7ab6b', w: '#ffe1a4', t: '#a87e6f', g: '#344752',
      },
      rows: [
        '................................',
        '................................',
        '................................',
        '...............kkkkkk...........',
        '.............kkgggggkk..........',
        '....k.......kkggmmmmgkk.........',
        '....kkk.....kgmmhhhhmgkkkk......',
        '....kukk...kgmmhhcchmmggggk.....',
        '....kuuuk..gmmhhhhhhhmmmmggk....',
        '....kuuauk.gmchhhhhhhchhmmgk....',
        '....kkuaaukgmhhhhhhhhhmmmagk....',
        '....kkuaaaggmhhmmmmmmmmmggk.....',
        '.....kuaaaggmhmmmgggmmmgggk.....',
        '.....kkaaaggmmmmgaaggggggkk.....',
        '.....kkkaddggmmgaaaaaaggkkk.....',
        '......kkudddaggaaaaaaaaadkkk....',
        '......kkudddaaaaaakwwkaaddkkk...',
        '......kkuddaaaaaaauaadaaadddkkk.',
        '......kuccdaaaaaaaaaaaaaacccddk.',
        '.....kkuddaaaaaaaaaaaaaachhhhcdk',
        '.....kkudaaaacaaaaaaaaacccuccudk',
        '.....kkudddaaaaaaaaawaacccuccuck',
        '.....kkudddddaaaaaawwaacccccccuk',
        '....kkuddddwdddaaawwdaaacccccauk',
        '...kkugggggwwddwwwwuudaaaaaadduk',
        '..kkugggagggwwwwwwukkuuddddduukk',
        '..kkggmmmgggdwwdukkkkkkuuuuuukk.',
        '..kggmmhhmmgguuukkkggggkkkkkkk..',
        '.kkgmmmmmmmmgggkkkggmmggkkk.....',
        '.kgmcmmmmmmaagggggmmaahgg.......',
        '.kgggggggggggmgggmmmmmmm........',
        '.kgggggggggggggggggggggg........',
      ],
    },

    tide_whale: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#2a2f49', d: '#3d6077', m: '#5a8e9a', h: '#8db8af',
        c: '#cde1c2', w: '#eef3c5', g: '#72aeb5',
      },
      rows: [
        '................................',
        '...........w...g................',
        '...........g..g.................',
        '.........g.gcwgg................',
        '............cg..................',
        '............cg............g.....',
        '.........kkkkkkkkkk.............',
        '....g.kkkkuuuuuuuuukkk......g...',
        '.....kkuuuummmmmddddukk.....kk..',
        '....kuummmmhhhhmmmmdddkk...kkuk.',
        '...kudmhhhhhhhhhmmmmdddkk.kkuuk.',
        '..kudmhhhhhhhhhmmmmmmdddkkuuduk.',
        '..kdmhhhhhhhmmmmmmgmmdddduddduk.',
        '.kummmhhkwkkmmmmmmmmmmdddddduuk.',
        '.kdmmmmmkkkkmmmmgmmmgddddddduuk.',
        'kummmmgmmmmmmmmmmmmmuduuudduuk..',
        'kuudmmmmmmmmmmmmmmuuuuuuuduuk...',
        'kuuhhduuuuuuuuuuuuuuuuudduuu....',
        '.kudhhhhwdwdwdwhhhuuddduuuuk....',
        '.kuuhcchhhhhhhhccuuuuumuuuk.....',
        '..kuuhhcchhhhhhhhuuummuuukk.....',
        '...kuuuhhcccccccchuuuuuukk......',
        '....kkkuuuuuuuuuuuuuuuuk........',
        '.......kkkuuuuuuukkkkkk.........',
        '.....zzzzzkkkkkkkzzzzzzzzzz.....',
        '.zzzzzzzzzzzzzzzzzzzzzzzzzzzzzz.',
        '.....zzzzzzzzzzzzzzzzzzzzzz.....',
        '................................',
      ],
    },

    bag_1: {
      palette: {
        k: '#160f19', z: '#0b0915a0', d: '#91604a', m: '#ad825c', l: '#ca9e69', w: '#e7c594',
        a: '#9f7772',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '.........kkkkkkkk.......',
        '.........kdlllllk.......',
        '.........klwmwmdk.......',
        '.........klmmamdk.......',
        '.........klwammdk.......',
        '.........klmmamdk.......',
        '........zkldddddk.......',
        '.........kkkkkkkk.......',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
      ],
    },

    bag_2: {
      palette: {
        k: '#160f19', d: '#91604a', m: '#ad825c', l: '#ca9e69', w: '#e7c594', a: '#9f7772',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '......kkkkkkkkkkkkkk....',
        '......kdllllkdlllllk....',
        '......klwmwmklwmwmdk....',
        '......klmmamklmmamdk....',
        '......klwammklwammdk....',
        '......klmmamklmmamdk....',
        '......klddddkldddddk....',
        '......kkkkkkkkkkkkkk....',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
      ],
    },

    bag_l3: {
      palette: {
        k: '#160f19', d: '#91604a', m: '#ad825c', l: '#ca9e69', w: '#e7c594', a: '#9f7772',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '......kkkkkkkk..........',
        '......kdlllllk..........',
        '......klwmwmdk..........',
        '......klmmamdk..........',
        '......klwammdk..........',
        '......klmmamdk..........',
        '......kkkkkkkkkkkkkk....',
        '......kdllllkdlllllk....',
        '......klwmwmklwmwmdk....',
        '......klmmamklmmamdk....',
        '......klwammklwammdk....',
        '......klmmamklmmamdk....',
        '......klddddkldddddk....',
        '......kkkkkkkkkkkkkk....',
        '........................',
        '........................',
        '........................',
        '........................',
      ],
    },

    bag_3: {
      palette: {
        k: '#160f19', z: '#0b0915a0', d: '#91604a', m: '#ad825c', l: '#ca9e69', w: '#e7c594',
        a: '#9f7772',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '...kkkkkkkkkkkkkkkkkkkk.',
        '...kdllllkdllllkdlllllk.',
        '...klwmwmklwmwmklwmwmdk.',
        '...klmmamklmmamklmmamdk.',
        '...klwammklwammklwammdk.',
        '...klmmamklmmamklmmamdk.',
        '..zklddddklddddkldddddk.',
        '...kkkkkkkkkkkkkkkkkkkk.',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
      ],
    },

    bag_sq: {
      palette: {
        k: '#160f19', d: '#91604a', m: '#ad825c', l: '#ca9e69', w: '#e7c594', a: '#9f7772',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
        '......kkkkkkkkkkkkkk....',
        '......kdllllkdlllllk....',
        '......klwmwmklwmwmdk....',
        '......klmmamklmmamdk....',
        '......klwammklwammdk....',
        '......klmmamklmmamdk....',
        '......kkkkkkkkkkkkkk....',
        '......kdllllkdlllllk....',
        '......klwmwmklwmwmdk....',
        '......klmmamklmmamdk....',
        '......klwammklwammdk....',
        '......klmmamklmmamdk....',
        '......klddddkldddddk....',
        '......kkkkkkkkkkkkkk....',
        '........................',
        '........................',
        '........................',
        '........................',
      ],
    },

    bag_l4: {
      palette: {
        k: '#160f19', d: '#91604a', m: '#ad825c', l: '#ca9e69', w: '#e7c594', a: '#9f7772',
      },
      rows: [
        '........................',
        '........................',
        '........................',
        '......kkkkkkkk..........',
        '......kdlllllk..........',
        '......klwmwmdk..........',
        '......klmmamdk..........',
        '......klwammdk..........',
        '......klmmamdk..........',
        '......kkkkkkkk..........',
        '......kdlllllk..........',
        '......klwmwmdk..........',
        '......klmmamdk..........',
        '......klwammdk..........',
        '......klmmamdk..........',
        '......kkkkkkkkkkkkkk....',
        '......kdllllkdlllllk....',
        '......klwmwmklwmwmdk....',
        '......klmmamklmmamdk....',
        '......klwammklwammdk....',
        '......klmmamklmmamdk....',
        '......klddddkldddddk....',
        '......kkkkkkkkkkkkkk....',
        '........................',
      ],
    },

    vendor: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#302b45', d: '#4f4055', b: '#704b4d', c: '#9c634f',
        a: '#c78563', h: '#f0ba81', t: '#dcc4a0', w: '#f4deb1', g: '#62908a', m: '#3c635e',
        s: '#a9aca0',
      },
      rows: [
        '................................',
        '................................',
        '..............kkk...............',
        '............kkwwkk..............',
        '..........kkwwtthhkk............',
        '........kkttwhhccbhkk...........',
        '.......kttwttcchccbbkk..........',
        '.....kkttttcccttcchbbkk.........',
        '...kkwttttttccccccbbaaakk.......',
        '..ktwwttttcctttcccttccccckk.....',
        '..kkbbbbbbbbbbbbbbbbbbbbbkkk....',
        '....kkkbbbbbbbbbbbbbbbbkk.......',
        '.......kkkbbbaahhacbbbbkkk......',
        '.......kkkbaahhaaaaaccbbk.......',
        '........kkbcauuaaaauuccbk.......',
        '........kkbccaaaaaaaaacbk.......',
        '.........kbccaaaahhaacbk........',
        '.........kkbcaaaaaaahcbk........',
        '..........kkbcaabbbccbbk........',
        '.........kkkbbccccccbmmkk.......',
        '.......kmmmmmbbbbbbbmtmmmk......',
        '......mmmggggwkkkmmmttmmmmkk....',
        '....kmmgggggtwttttttttwmgmmkk...',
        '...kmmggggggwtttttttwwtmmggmk...',
        '..kmmgggggwttttttttwtttmmmmmmk..',
        '..kmmggggggtsssssttttttmmmmmuk..',
        '..kkmmgggggtttttttwttttmmmuuk...',
        '...kkmmmmmtttttwwwwwwwmmuummk...',
        '....kkkkkkkkkkkkkkkkkkkkkkkk....',
        '...zzzzzzzzzzzzzzzzzzzzzzzzzz...',
        '.....zzzzzzzzzzzzzzzzzzzzzz.....',
        '................................',
      ],
    },

    gear_jar: {
      palette: {
        k: '#160f19', z: '#0b0915a0', u: '#302b3f', d: '#444856', w: '#ead6a9', g: '#77936a',
        b: '#566f5e', h: '#c0bc80',
      },
      rows: [
        '........................',
        '........................',
        '.......kkkkkkkkkkkkk....',
        '.....kkgggggggggggggk...',
        '...kgggggggggggggggggk..',
        '..kggwggggggggggwgggguk.',
        '..kgghhhhhhhhhhhhhhguuk.',
        '..kgggggggggggggggguuuk.',
        '..kbgbbbbbbbbbbbbbduuuk.',
        '..kbgbbbbbbubbbbbwduuuk.',
        '..kbgbbbuuuduuubbbduuuk.',
        '..kbgbbuuhhddduubbduuuk.',
        '..kbgbbudddddddubbduuuk.',
        '..kbgbbugggggggubbduuuk.',
        '..kbgbudddhdddddubduuuk.',
        '..kbgbbugggggggubbduuuk.',
        '..kbgbbuddddhddubbduuuk.',
        '..kbgbbuuddddduubbduwuk.',
        '..kbgbbbuuuduuubbbduukk.',
        '..kbgbbbbbbubbbbbbdukk..',
        '..kbbbbbbbbbbbbbbbdbk...',
        '..zkkkkkkkkkkkkkkkkkzzz.',
        '....zzzzzzzzzzzzzzzzz...',
        '............z...........',
      ],
    },
  };

  const GLYPH_PALETTE = {
    k: '#101d23', d: '#374a50', g: '#4f7a69', h: '#88bc90', c: '#bfe0ac',
    b: '#53889d', a: '#87c7ce', w: '#fff4d1', s: '#e9bd77', m: '#ba8551',
    o: '#8c5036', r: '#d76b51', p: '#f7ac8b', v: '#77537b',
  };

  function glyph(pattern) {
    const rows = pattern.trim().split(/\s+/);
    return { rows, palette: GLYPH_PALETTE };
  }

  const UI_GLYPHS = {
    ui_heart: glyph(`
      ............ .kk....kk... krpk..kpkk.. krpokkrrpk.. krpprrprrk.. .kprrpprk...
      ..kprprk.... ...krpk..... ....rk...... ....k....... ............ ............
    `),
    ui_coin: glyph(`
      .....kk..... ...kksskk... ..ksmssosk.. .kswsmsosok. .kswswsosok. .kswswssook.
      .kswswsomok. .ksssmsoook. ..ksssoook.. ...kkkkkk... ............ ............
    `),
    ui_receipt: glyph(`
      ...kkkkkk... ..kswwwwk... ..ksddswk... ..kswwwwk... ..ksdsdwk... ..kswwwwk...
      ..ksdddsk... ..kswwswk... .kwkswswk... .kskkkkkk... ..kk........ ............
    `),
    ui_rest: glyph(`
      ............ ....kk...... ...ksk...... ..ksk..k.... ..ksk.kk.... ..ksskk.....
      ...kssssk... ....kkkk.... .kkk...kkk.. kdgkk.kddgk. kkkkkkkkkkk. ............
    `),
    ui_market: glyph(`
      ............ ..kkkkkkkk.. .krrprrprrk. krpprrprrprk kswksskkswwk .kwkkk..kwk.
      .kwkod..kwk. .kwkoowwkwk. .kwkkkkkkwk. .kkkkkkkkkk. ............ ............
    `),
    ui_cart: glyph(`
      ............ ...kkkkkkk.. ..kghghghgk. ..kkkkkkkkk. ...k....k... ..ksssssssk.
      kkkmmmmmmmk. ..kooooodok. ...kkkkkkk.. ...kmk.kmk.. ....k...k... ............
    `),
    ui_cards: glyph(`
      ....kkkkkk.. ...kdwwwk... ..kwkbwwk... .kwwwkbwk... .kwbwkbwk... .kwabkbwk...
      .kwbwkksk... .kwwwwkk.... .kswwwk..... .kkkkkk..... ............ ............
    `),
    ui_discard: glyph(`
      .....kk..... ....ksmk.... ..kkkkkkkk.. .kmmmmmmmmk. .kkkkkkkkkk. ..kdoodok...
      ..kdomook... ..kdomook... ..kdooodk... ..kkkkkkk... ............ ............
    `),
    ui_chill: glyph(`
      ............ .....a...... ..a..a..a... ...a.a.a.... ....aaa..... .aaawaaaw...
      ....aaa..... ...a.a.a.... ..a..a..a... .....a...... ............ ............
    `),
    ui_spark: glyph(`
      ............ ......w..... ......w..... ..s...w..... .....waw.... ...wwaaaww..
      .....waw.... ......w..... ...s..w..s.. ......w..... ............ ............
    `),
    ui_flag: glyph(`
      ............ .kk......... .kckkkkkk... .kcprrrrk... .kcrrpprk... .kckrrrkk...
      .kc.kkkk.... .kc......... .kc......... kkkk........ ............ ............
    `),
    ui_bolt: glyph(`
      ............ .....kkk.... ....kwwk.... ...kwwk..... ..kwwk...... ..kwwkk.....
      ...ksswk.... ....ksk..... ...ksk...... ...kk....... ............ ............
    `),
    ui_shield: glyph(`
      ............ ..kkkkkkkk.. .kswwwwmsk.. .ksabbbmsk.. .ksabbbmsk.. .ksabwamsk..
      .ksabbbmsk.. ..kabamk.... ...ksmk..... ....kk...... ............ ............
    `),
    ui_flame: glyph(`
      ............ ......k..... .....krk.... ....krok.... ...krwrrk... ..krwwrrk...
      ..krwwrrrk.. .krpsswrrk.. .krrssrrrk.. ..kkkkkkk... ............ ............
    `),
    ui_bag: glyph(`
      ............ ....kkkk.... ...ksmook... ...ksmook... ..kkkkkkkk.. .ksmmmoodok.
      .ksmksskoak. .ksmksskoak. .ksmmmmodok. ..kkkkkkkk.. ............ ............
    `),
    ui_crate: glyph(`
      ............ ...kkkkkkk.. ..ksmmmmmsk. .ksmmmmmskk. .kkkkkkkkok. .ksmoommsok.
      .ksmkmmmsok. .ksmmkmmsok. .ksmmmmmsok. .kkkkkkkkk.. ............ ............
    `),
    ui_dish: glyph(`
      ............ ....kk...... ...kssk..... ...kkkk..... ..kwwsak.... .kwwwsaak...
      .kwwsaaak... kkkkkkkkkkk. .kssmsssmk.. ..kkkkkkk... ............ ............
    `),
    ui_warn: glyph(`
      ............ .....kk..... ....kssk.... ....ksdk.... ...ksswsk... ...ksswsk...
      ..kssssssk.. ..ksswsssk.. .kssssssssk. .kkkkkkkkkk. ............ ............
    `),
    ui_book: glyph(`
      ............ ...kkkkkkk.. ..kswwwwwk.. .kskddswk... .kskwwwwk... .kskdwwwk...
      .kskwwwwk... .kskswwkk... .ksssskk.... .kkkkkk..... ............ ............
    `),
    ui_rock: glyph(`
      ............ ....kkk..... ...kdddk.... ..kddwddk... .kdddadddk.. .kdbbadbdk..
      .kddddbbdk.. .kddgddbdk.. ..kddddkk... ...kkkk..... ............ ............
    `),
    ui_eat: glyph(`
      ............ ....kkkk.... ..kkrrrrkk.. .kprpppprrk. .krwkwkwkrk. .krkkkkkkrk.
      .krrkkkkrrk. .krwkwkwkrk. ..kprrrrkk.. ...kkkkkk... ............ ............
    `),
    ui_poison: glyph(`
      ............ ....g....... ...g.h...... ....g....... ..kkkkkkkk.. .kghcchggk..
      .kgggchggk.. ..kghgggk... ..kgggggk... ...kkkkk.... ............ ............
    `),
    ui_spore: glyph(`
      ............ .....k...... ....khk..... ...khcgk.... ..khcgggk... ..khcgggk...
      .khggghggk.. .kgghggggk.. ..kgggggk... ...kkkkk.... ............ ............
    `),
    ui_shovel: glyph(`
      ............ ........k... .......kmk.. ......kwmk.. ......kmk... .....kmk....
      ..kkkmk..... .kwbadk..... .kwaddk..... .kkkkk...... ............ ............
    `),
    ui_reset: glyph(`
      ............ ....hhhhh... ...h.....h.. ..h......hh. ..h.......h. ..h.........
      .hh.......h. .hh......hh. ..h.....hh.. ...hhhhh.... ............ ............
    `),
    ui_sword: glyph(`
      ............ ........kk.. .......kaw.. ......kawk.. .....kawk... ....kawk....
      .kkkawk..... ..kmkk...... .ksmk....... .kkkk....... ............ ............
    `),
    ui_oil: glyph(`
      ............ ......k..... .....ksk.... ....ksmk.... ...ksmmok... ...kwmmok...
      ..kwsmmook.. ..kwsmmook.. ...ksssok... ....kkkk.... ............ ............
    `),
    ui_wash: glyph(`
      ............ .....k...... ....kak..... ...kaabk.... ..kwaabbk... ..kwaabbk...
      .kwaaabbbk.. .kaawabbak.. ..kaaabbk... ...kkkkk.... ............ ............
    `),
    ui_sound_on: glyph(`
      ............ .....k..a... ....ksk..a.. ...kssk...a. .kksssk.a.a. .ksswsk.a.a.
      .ksswsk.a.a. .kksssk...a. ...kssk..a.. ....ksk.a... .....k...... ............
    `),
    ui_sound_off: glyph(`
      ............ .....k...... ....ksk.r.r. ...kssk..r.. .kksssk.r.r. .ksswsk.....
      .ksswsk..... .kksssk..... ...kssk..... ....ksk..... .....k...... ............
    `),
    ui_dna: glyph(`
      ............ ..a....m.... ..a....m.... ...ahsm..... ....ams..... ....hma.....
      ...shma..... ..m....a.... ..m....a.... ...msah..... ............ ............
    `),
    ui_push: glyph(`
      ............ ......kk.... ......ksk... ..kkkkkssk.. .kssssssssk. .kswsssmmok.
      .kssmmmook.. ..kkkkkook.. ......kok... ......kk.... ............ ............
    `),
    ui_boom: glyph(`
      ............ ......s..... ..r...s.a... ...r.sss.... ....swssr... ....wwss....
      .rrrsssrrr.. ....rws..... ...r.s.s.... ..r..s..s... ............ ............
    `),
    ui_heavy: glyph(`
      ............ ....kkkk.... ...kwwssk... ...kwsssk... ...kkkkkk... ...kbdddk...
      ..kbdddddk.. .kbdddddddk. .kbdddddddk. .kkkkkkkkkk. ............ ............
    `),
  };

  const RULE_GLYPHS = {
    jiangjiu: glyph(`
      ............ ............ ...kkkkk.... ..kwwwwwk... .kwwswwswk.. kwswsswswwk.
      .kkkkkkkkk.. .kbaabaaak.. ..kabaak.... ...kkkk..... ............ ............
    `),
    pinpan: glyph(`
      ............ ............ ..kkkkkkkk.. .ksmrsghmk.. .kprrkchmk.. .kkkkkkkkk..
      .kwbbkspmk.. .kwabkssmk.. .kmmmmmook.. ..kkkkkkkk.. ............ ............
    `),
    reguo: glyph(`
      ............ .....k...... ....krk..... ...krwk..... ...kpsrk.... ..krswprk...
      .krswwsrk... .krrpsrrk... ..kkkkkk.... ............ ............ ............
    `),
    laohuo: glyph(`
      ............ ....a..a.... ...a..a..... ....a..a.... ...kkkkkk... .kksssskkkk.
      kkommmoodkk. ..kmmoook... ..kooodok... ...kkkkk.... ............ ............
    `),
    butiao: glyph(`
      ............ ...kkkkk.... ..ksppssk... .kppwppspk.. .kpkpskspk.. .kpspppspk..
      .kprkkkrpk.. ..ksrpssk... ...kkkkk.... ............ ............ ............
    `),
    huiguo: glyph(`
      ............ ...aaaa..... ..aa...a.... .aa....aaa.. .a......a... .........a..
      ...a.....a.. ..aaa...aa.. ...a...aa... ....aaaa.... ............ ............
    `),
    laozihao: glyph(`
      ............ .....w...... ...kkkkk.... ..kprrsrk... .kprpsprsk.. .kprpsprsk..
      .krrmrmrrk.. ..krrrrrk... ...kkkkk.... .....s...... .....m...... ............
    `),
    yazhou: glyph(`
      ............ .....kk..... ....kssk.... ...kswmsk... ...kswmsk... ..kswmmsmk..
      ..kswmoomk.. .ksssssmmok. ..kkkkkkkk.. .....kk..... ............ ............
    `),
    zhaopai: glyph(`
      ............ ...kkkkkk... .kksswwskkk. .kswsmmsksk. .ksksmmsksk. ..kkmmomkk..
      ....kssk.... ....kssk.... ...kssmmk... ..kkkkkkkk.. ............ ............
    `),
    jiachuan: glyph(`
      ............ ..kkkkkk.... .kswwwwsk... .ksdswwsk... ..kswddwsk.. ..kswwwwsk..
      ..ksdwwdsk.. ...kswwwwsk. ...ksssmmsk. ....kkkkkk.. ............ ............
    `),
    guoyin: glyph(`
      ............ .......gg... ......gh.... .....gg..... ....krrk.... ...kprrrk...
      ...krprrk... ..krprrk.... .krrrkk..... kkrrk....... .kkk........ ............
    `),
    manhan: glyph(`
      ............ ..kkkkkkkk.. .kwssmsssk.. .kwrmrmrsk.. .kwsmrmssk.. .kwrmmmrrk..
      .kwsssssmk.. .kwrmmmrrk.. .kssssmmok.. ..kkkkkkkk.. ............ ............
    `),
    liubai: glyph(`
      ............ ...kkkkkk... ..kabbbbak.. .kaawwwaak.. .kawwwwwak.. .kawwwwwak..
      .kaawwwaak.. ..kabbbbak.. ...kkkkkk... ............ ............ ............
    `),
    heqi: glyph(`
      ............ ....a..a.... ...a..a..... ....a..a.... ..kkkkkkkk.. .khcchghgkk.
      .khgccgggkk. ..kgghggk... ...kkkkk.... ..ksssssk... ...kkkkk.... ............
    `),
    banyun: glyph(`
      ............ ........k... ......kssk.. .....kssk... ....kssk..k. ...kssk.ksk.
      ..kssk.ksk.. .kssk.ksk... .ksk.ksk.... .kk.ksk..... ....kk...... ............
    `),
    xiansha: glyph(`
      ............ .......kkk.. ......kadk.. .....kaadk.. ....kwaddk.. ...kwaddk...
      ..kwaddk.... .kwwddk..... .kkwkk...... ..komk...... ..kkk....... ............
    `),
    qingkou: glyph(`
      ............ .......kkh.. ......khck.. .....khcgk.. ....khcggk.. ...khhghk...
      ..khhhgk.... ..khhgk..... .kggkk...... .kgk........ .kk......... ............
    `),
  };

  const TRAY_PALETTES = {
    meat: ['#30252b', '#4a3032', '#6b3b37', '#be7858', '#bf965e'],
    veg: ['#172b27', '#294139', '#3c5a43', '#78915b', '#b1c47a'],
    shroom: ['#252438', '#3c314b', '#594361', '#9872a4', '#ccb0cd'],
    sea: ['#162933', '#213e48', '#2f5964', '#6496a0', '#a5ccbf'],
    staple: ['#302a28', '#4c3b31', '#6b5540', '#b29a67', '#e4bd79'],
    any: ['#282832', '#413644', '#5d4b50', '#a387a1', '#e1be76'],
    prep: ['#1c2b30', '#2d4148', '#42535a', '#828d84', '#cfa675'],
    cold: ['#18282f', '#294048', '#34565f', '#739ca5', '#afdada'],
    carry: ['#28282b', '#3d3831', '#554630', '#97784d', '#cfaa6a'],
  };

  function artFrame(width, height, className, pixels) {
    return `<svg class="px-svg ${className}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges" aria-hidden="true">${pixels}</svg>`;
  }

  function stamp(x, y, w, h, ink) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ink}"/>`;
  }

  function artTray(item, width, height) {
    const category = item.cat?.split('|')[0] || item.starter?.cat;
    const shelf = { tool: 'prep', gear: 'cold', bag: 'carry', spice: 'carry', starter: 'carry' };
    const kind = shelf[item.kind] || category || 'prep';
    const [shade, mid, lit, rim, gleam] = TRAY_PALETTES[kind] || TRAY_PALETTES.prep;
    let art = stamp(0, 0, width, height, shade)
      + stamp(2, 2, width - 4, height - 4, mid)
      + stamp(4, 4, width - 8, height - 8, shade)
      + stamp(4, 4, width - 8, 1, lit)
      + stamp(6, 6, width - 12, 1, mid);
    for (const x of [2, width - 5]) {
      for (const y of [2, height - 4]) {
        art += stamp(x, y, 3, 2, rim) + stamp(x, y, 1, 1, gleam);
      }
    }
    // Each tray has small silhouettes of its workspace along the margins.
    if (kind === 'cold' || kind === 'sea') {
      for (const [x, y] of [[7, 12], [15, 8], [width - 19, 14], [width - 13, 10]]) {
        art += stamp(x, y, 4, 1, lit) + stamp(x + 1, y - 1, 3, 1, mid);
      }
      for (const [x, y] of [[10, 24], [width - 14, 20], [width - 10, 23]]) {
        art += stamp(x, y, 3, 1, rim) + stamp(x + 1, y - 1, 1, 3, rim);
      }
    } else if (kind === 'veg' || kind === 'shroom') {
      for (const [x, y, flip] of [[11, 22, -1], [15, 18, -1], [width - 15, 21, 1], [width - 12, 25, 1]]) {
        art += stamp(x + flip, y - 3, 2, 3, mid) + stamp(x + 2 * flip, y - 5, 3, 1, lit)
          + stamp(x - 2, y, 4, 1, lit);
      }
    } else {
      for (const [x, y] of [[8, 10], [13, 16], [width - 21, 12], [width - 14, 20]]) {
        art += stamp(x, y, 6, 1, mid) + stamp(x + 2, y - 1, 1, 1, lit);
      }
    }
    // Illustrated key light and serving surface, with an off-centre steam cluster.
    art += stamp(width / 2 - 13, 9, 26, 15, mid)
      + stamp(width / 2 - 16, 13, 32, 8, mid)
      + stamp(width / 2 - 19, 25, 38, 3, shade)
      + stamp(width / 2 - 21, 27, 42, 3, lit)
      + stamp(width / 2 - 17, 30, 34, 2, shade)
      + stamp(width / 2 - 15, 27, 30, 1, rim);
    if (item.fused || item.rare) {
      art += stamp(16, 10, 5, 1, gleam) + stamp(18, 8, 1, 5, gleam)
        + stamp(width - 21, 17, 3, 1, gleam) + stamp(width - 20, 16, 1, 3, gleam)
        + stamp(width - 14, 7, 1, 1, rim);
    } else if (item.kind === 'ingredient' && kind !== 'sea') {
      art += stamp(19, 11, 2, 3, lit) + stamp(21, 9, 2, 2, lit)
        + stamp(width - 20, 12, 2, 3, lit) + stamp(width - 18, 15, 2, 1, mid);
    }
    const places = {
      gear: [[9, 22], [11, 19], [width - 14, 24]], spice: [[10, 25], [12, 24], [width - 12, 25]],
      starter: [[12, 23], [13, 21], [width - 13, 25]],
    };
    for (const [x, y] of places[item.kind] || []) art += stamp(x, y, 2, 1, rim);
    return art;
  }

  function artSubject(id, box, numberOfPixels, verticalFill = 1) {
    const def = UI_GLYPHS[id] || SPRITE_DEFS[id];
    if (!def) return '';
    const { rows, palette } = def;
    const sourceWidth = rows[0].length;
    const sourceHeight = rows.length;
    const scale = Math.min(numberOfPixels / sourceWidth, numberOfPixels * verticalFill / sourceHeight);
    const x = Math.round(box.x + (box.width - sourceWidth * scale) / 2);
    const y = Math.round(box.y + (box.height - sourceHeight * scale) / 2);
    return `<g transform="translate(${x} ${y}) scale(${scale.toFixed(5)})">${pixelRuns(rows, palette)}</g>`;
  }

  function cardArt(id) {
    const item = window.GS_DATA?.ITEM_DEFS[id];
    if (!item) return getSprite(id);
    const key = `card-art-${id}`;
    if (CACHE.has(key)) return CACHE.get(key);
    const width = 64;
    const height = 36;
    const background = artTray(item, width, height);
    const pixels = item.kind === 'gear' || item.kind === 'bag' ? 36 : 39;
    const subject = artSubject(id, { x: 11, y: 0, width: 42, height: 36 }, pixels, .89);
    const svg = artFrame(width, height, 'px-card-illustration', background + subject);
    CACHE.set(key, svg);
    return svg;
  }

  function ruleArt(id, size) {
    const def = RULE_GLYPHS[id];
    if (!def) return size ? icon('ui_receipt', size) : getSprite('ui_receipt');
    const key = `rule-art-${id}`;
    if (!CACHE.has(key)) {
      const paper = stamp(1, 1, 18, 18, '#152427')
        + stamp(2, 2, 16, 16, '#ad825c') + stamp(3, 3, 14, 14, '#33463f')
        + stamp(4, 4, 12, 12, '#223531') + stamp(3, 3, 1, 1, '#e7bd79')
        + stamp(16, 16, 1, 1, '#7e583d');
      const ink = `<g transform="translate(4 4)">${pixelRuns(def.rows, def.palette)}</g>`;
      CACHE.set(key, artFrame(20, 20, 'px-rule-illustration', paper + ink));
    }
    const svg = CACHE.get(key);
    return size ? `<span class="px-ico" style="width:${size}px;height:${size}px;">${svg}</span>` : svg;
  }

  const PORTRAIT_PALETTES = {
    chili_lizard: 'veg', boss_mud_shroom: 'shroom', iron_boar: 'meat',
    salt_crab: 'sea', boss_glutton_plate: 'staple', boss_iron_king: 'shroom',
    fire_queen: 'meat', iron_chief: 'carry', tide_whale: 'sea', vendor: 'prep',
  };

  function portraitArt(id) {
    const key = `portrait-art-${id}`;
    if (CACHE.has(key)) return CACHE.get(key);
    if (!PORTRAIT_PALETTES[id]) return getSprite(id);
    const [shade, mid, lit, rim, gleam] = TRAY_PALETTES[PORTRAIT_PALETTES[id]];
    let scene = stamp(0, 0, 48, 48, shade) + stamp(3, 3, 42, 42, mid)
      + stamp(7, 7, 34, 31, shade) + stamp(10, 7, 28, 26, lit)
      + stamp(7, 12, 34, 16, lit) + stamp(7, 34, 34, 5, mid);
    for (const [x, y, length] of [[2, 11, 11], [31, 7, 14], [36, 30, 9], [4, 34, 8], [5, 41, 12], [29, 42, 14]]) {
      scene += stamp(x, y, length, 1, rim) + stamp(x + 1, y + 1, length - 2, 1, shade);
    }
    for (const [x, y] of [[6, 5], [39, 18], [8, 26], [38, 37]]) {
      scene += stamp(x, y, 2, 1, gleam);
    }
    const hero = artSubject(id, { x: 2, y: 1, width: 44, height: 46 }, 44);
    const svg = artFrame(48, 48, 'px-diner-illustration', scene + hero);
    CACHE.set(key, svg);
    return svg;
  }


  function getSprite(id, opts = {}) {
    let key = id;
    if (id === 'pork' && opts.shrunk) key = 'pork_shrunk';
    if (id === 'shroom' && opts.compressedCrit) key = 'shroom_crit';
    if (id === 'conduit' && opts.powered) key = 'conduit_on';
    const cacheKey = `${key}_${opts.extraClass || ''}`;
    if (CACHE.has(cacheKey)) return CACHE.get(cacheKey);
    const def = UI_GLYPHS[key] || SPRITE_DEFS[key];
    if (!def) {
      // 还没画像素图的食材：用它的 emoji 顶上（做成 svg，跟其他图一样随格子缩放）
      const item = window.GS_DATA && window.GS_DATA.ITEM_DEFS[id];
      if (!item || !item.icon) return '';
      const emoji = `<svg class="px-svg emoji-svg ${opts.extraClass || ''}" viewBox="0 0 16 16" aria-hidden="true"><text x="8" y="12.4" font-size="12" text-anchor="middle">${item.icon}</text></svg>`;
      CACHE.set(cacheKey, emoji);
      return emoji;
    }
    const svg = compilePixelSVG(def.rows, def.palette, opts.extraClass || '');
    CACHE.set(cacheKey, svg);
    return svg;
  }

  function icon(name, size = 14) {
    const svg = getSprite(name);
    if (!svg) return '';
    return `<span class="px-ico" style="width:${size}px;height:${size}px;">${svg}</span>`;
  }

  return { getSprite, icon, cardArt, ruleArt, portraitArt };
})();
