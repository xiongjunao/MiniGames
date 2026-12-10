// Chunky, high-craft 16-bit Pixel Art STONE STOVE (石头炉子) scenes
// Pixel resolution intentionally low (~160x56 & 110x26) so every stone pixel matches the chunky crispness of the food & boss sprites!

window.GS_SCENES = (() => {
  function seeded(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // Helper: draw a chunky beveled pixel stone block
  function stoneBlock(x, y, w, h, base, hi, lo, warmRim = false) {
    let s = '';
    // Mortar gap / dark ink outline
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#120e17"/>`;
    // Main stone face
    s += `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" fill="${base}"/>`;
    // Crisp pixel top-left highlight bevel
    s += `<rect x="${x + 1}" y="${y + 1}" width="${w - 3}" height="1" fill="${hi}"/>`;
    s += `<rect x="${x + 1}" y="${y + 2}" width="1" height="${Math.max(1, h - 4)}" fill="${hi}"/>`;
    // Bottom-right shadow bevel
    s += `<rect x="${x + 2}" y="${y + h - 2}" width="${w - 3}" height="1" fill="${warmRim ? '#8f3f26' : lo}"/>`;
    s += `<rect x="${x + w - 2}" y="${y + 2}" width="1" height="${Math.max(1, h - 3)}" fill="${lo}"/>`;
    // Subtle carved stone speckle pixel
    if (w >= 10 && h >= 6) {
      s += `<rect x="${x + 3}" y="${y + 3}" width="1" height="1" fill="${lo}"/>`;
      s += `<rect x="${x + w - 4}" y="${y + 2}" width="1" height="1" fill="${hi}"/>`;
    }
    return s;
  }

  // 1. Chunky Stone Stove Backwall & Arched Chimney (160x54 — muted dark stone so foreground Boss & UI pop!)
  function buildDungeonStageSVG() {
    const W = 160;
    const H = 54;
    let out = `<rect width="${W}" height="${H}" fill="#0d0a12"/>`;

    // Muted dark-slate cobblestone wall courses
    const tones = [
      { b: '#1f1c29', h: '#2e293b', l: '#14111a' },
      { b: '#24202e', h: '#332e42', l: '#17141f' },
      { b: '#1a1724', h: '#282336', l: '#110e17' },
      { b: '#272230', h: '#383145', l: '#191521' },
    ];
    let seed = 11;
    for (let row = 0; row < 6; row++) {
      const y = row * 9;
      let x = row % 2 === 0 ? -4 : -10;
      while (x < W) {
        seed += 1;
        const bw = 13 + Math.floor(seeded(seed) * 6);
        const t = tones[Math.floor(seeded(seed + 19) * tones.length)];
        const warmRim = row >= 5;
        out += stoneBlock(x, y, bw, 9, t.b, t.h, t.l, warmRim);
        x += bw;
      }
    }

    // Thick Riveted Cast-Iron Stone Chimney Mantel across top (y:0..6)
    out += `<rect x="0" y="0" width="${W}" height="6" fill="#15121c"/>`;
    out += `<rect x="0" y="1" width="${W}" height="1" fill="#322d3d"/>`;
    out += `<rect x="0" y="5" width="${W}" height="1" fill="#09060d"/>`;
    for (let rx = 5; rx < W; rx += 14) {
      out += `<rect x="${rx}" y="2" width="2" height="2" fill="#5e4120"/>`;
      out += `<rect x="${rx}" y="2" width="1" height="1" fill="#9e7438"/>`;
    }

    // Stone Alcove Framing Boss on Left (x:6..66)
    out += `<rect x="6" y="7" width="60" height="47" fill="#0a070f"/>`;
    for (let ax = 4; ax <= 62; ax += 8) {
      out += stoneBlock(ax, 6, 8, 5, '#2a2536', '#3e374f', '#17131f', false);
    }
    for (let ay = 11; ay < H; ay += 8) {
      out += stoneBlock(3, ay, 5, 8, '#262230', '#383247', '#14111c', false);
      out += stoneBlock(64, ay, 5, 8, '#262230', '#383247', '#14111c', false);
    }

    // Subdued Hanging Cast-Iron Pot & Kettle on Stone Wall (receded into shadow)
    out += `<rect x="74" y="10" width="80" height="2" fill="#181521"/>`;
    out += `<rect x="74" y="10" width="80" height="1" fill="#373145"/>`;
    // Skillet 1
    out += `<rect x="82" y="12" width="2" height="4" fill="#4f485e"/>`;
    out += `<rect x="78" y="16" width="10" height="9" fill="#0e0b14"/>`;
    out += `<rect x="79" y="17" width="8" height="7" fill="#211d2b"/>`;
    out += `<rect x="80" y="18" width="2" height="2" fill="#3d374d"/>`;
    // Dimmed Copper Kettle 2
    out += `<rect x="98" y="12" width="2" height="3" fill="#4f485e"/>`;
    out += `<rect x="93" y="15" width="12" height="9" fill="#0e0b14"/>`;
    out += `<rect x="94" y="16" width="10" height="7" fill="#6b371b"/>`;
    out += `<rect x="95" y="17" width="3" height="4" fill="#9c5a2c"/>`;
    out += `<rect x="94" y="15" width="10" height="1" fill="#b87b3e"/>`;

    // Softened Wall Torches
    [71, 151].forEach((tx) => {
      out += `<rect x="${tx - 5}" y="14" width="12" height="12" fill="rgba(215,82,30,0.09)"/>`;
      out += `<rect x="${tx - 2}" y="17" width="6" height="6" fill="rgba(240,165,58,0.13)"/>`;
      out += `<rect x="${tx}" y="22" width="2" height="7" fill="#3a3447"/>`;
      out += `<rect x="${tx - 1}" y="21" width="4" height="2" fill="#5e5670"/>`;
      out += `<g class="torch-flame">`;
      out += `<rect x="${tx - 1}" y="17" width="4" height="4" fill="#b8321a"/>`;
      out += `<rect x="${tx}" y="15" width="2" height="5" fill="#de7c21"/>`;
      out += `<rect x="${tx}" y="18" width="2" height="2" fill="#ebd463"/>`;
      out += `</g>`;
    });

    // Subtle warm reflection along bottom edge
    out += `<rect x="0" y="${H - 6}" width="${W}" height="6" fill="rgba(210,78,28,0.1)"/>`;
    out += `<rect x="0" y="${H - 2}" width="${W}" height="2" fill="rgba(235,148,54,0.14)"/>`;

    return `<svg class="scene-bg-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;
  }

  // 2. Chunky Carved STONE STOVE Arched Firebox (112x26 — darker stone piers & balanced cozy hearth fire!)
  function buildStoveFireboxSVG() {
    const W = 112;
    const H = 26;
    let out = `<rect width="${W}" height="${H}" fill="#0d0a12"/>`;

    // Thick Iron Stove Ledge under the 5x5 griddle
    out += `<rect x="0" y="0" width="${W}" height="3" fill="#211d2b"/>`;
    out += `<rect x="0" y="0" width="${W}" height="1" fill="#464057"/>`;
    out += `<rect x="0" y="2" width="${W}" height="1" fill="#09060d"/>`;

    // Left & Right Darker Stone Masonry Piers
    out += stoneBlock(0, 3, 14, 8, '#292433', '#3e374d', '#16121f', false);
    out += stoneBlock(14, 3, 12, 8, '#231f2e', '#363045', '#14101c', true);
    out += stoneBlock(0, 11, 10, 8, '#241f2e', '#383247', '#14101c', false);
    out += stoneBlock(10, 11, 16, 8, '#2c2738', '#423b52', '#171421', true);
    out += stoneBlock(0, 19, 15, 7, '#1f1b29', '#322c40', '#120e17', false);
    out += stoneBlock(15, 19, 11, 7, '#272233', '#3b344a', '#15121d', true);

    out += stoneBlock(86, 3, 12, 8, '#231f2e', '#363045', '#14101c', true);
    out += stoneBlock(98, 3, 14, 8, '#292433', '#3e374d', '#16121f', false);
    out += stoneBlock(86, 11, 16, 8, '#2c2738', '#423b52', '#171421', true);
    out += stoneBlock(102, 11, 10, 8, '#241f2e', '#383247', '#14101c', false);
    out += stoneBlock(86, 19, 11, 7, '#272233', '#3b344a', '#15121d', true);
    out += stoneBlock(97, 19, 15, 7, '#1f1b29', '#322c40', '#120e17', false);

    // Subdued Cast-Iron Draft Vents
    [7, 94].forEach((vx) => {
      out += `<rect x="${vx}" y="12" width="11" height="8" fill="#0b080f"/>`;
      out += `<rect x="${vx + 1}" y="13" width="9" height="6" fill="#211d2b"/>`;
      out += `<rect x="${vx + 2}" y="14" width="7" height="1" fill="#8f2c14"/>`;
      out += `<rect x="${vx + 2}" y="16" width="7" height="1" fill="#bd561c"/>`;
      out += `<rect x="${vx + 4}" y="18" width="3" height="1" fill="#b38834"/>`;
    });

    // Center Chunky Keystone Stone Arch Surround (x:26..86)
    out += `<rect x="26" y="3" width="60" height="23" fill="#0b0709"/>`;
    out += stoneBlock(26, 3, 10, 5, '#332c3d', '#4c4359', '#1a1621', true);
    out += stoneBlock(36, 3, 12, 4, '#383142', '#524861', '#1d1926', true);
    out += stoneBlock(48, 3, 16, 4, '#3f374a', '#5c516b', '#211c2b', true);
    out += stoneBlock(64, 3, 12, 4, '#383142', '#524861', '#1d1926', true);
    out += stoneBlock(76, 3, 10, 5, '#332c3d', '#4c4359', '#1a1621', true);

    // Cozy Smoldering Hearth Cavity
    out += `<rect x="28" y="8" width="56" height="17" fill="#21090a"/>`;
    out += `<rect x="30" y="12" width="52" height="13" fill="#47120f"/>`;
    for (let cx = 30; cx < 80; cx += 5) {
      out += `<rect x="${cx}" y="20" width="4" height="5" fill="#170b0d"/>`;
      out += `<rect x="${cx + 1}" y="20" width="2" height="2" fill="#d4551c"/>`;
      if (cx % 10 === 0) out += `<rect x="${cx + 1}" y="21" width="2" height="1" fill="#e6b84c"/>`;
    }

    // Balanced Warm Pixel Flames (toned down from pure white so they don't compete with the griddle!)
    out += `<g class="firebox-flames-a">`;
    [32, 43, 53, 64, 74].forEach((fx, i) => {
      const fh = i % 2 === 0 ? 10 : 8;
      out += `<rect x="${fx}" y="${22 - fh}" width="7" height="${fh}" fill="#b82e16"/>`;
      out += `<rect x="${fx + 1}" y="${20 - fh}" width="5" height="${fh}" fill="#db701f"/>`;
      out += `<rect x="${fx + 2}" y="${23 - fh}" width="3" height="${fh - 3}" fill="#f0c854"/>`;
    });
    out += `</g>`;

    // Heavy Iron Grate Bars
    for (let bx = 35; bx <= 77; bx += 7) {
      out += `<rect x="${bx}" y="7" width="2" height="18" fill="#120e17"/>`;
      out += `<rect x="${bx}" y="7" width="1" height="18" fill="#2a2433" opacity="0.7"/>`;
    }

    out += `<rect x="26" y="24" width="60" height="2" fill="#342e40"/>`;
    out += `<rect x="26" y="25" width="60" height="1" fill="#09060d"/>`;

    return `<svg class="firebox-svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;
  }

  // 3. Chunky Stone Pantry Workshop Banner (160x34 — darker stone)
  function buildWorkshopHeaderSVG() {
    const W = 160;
    const H = 34;
    let out = `<rect width="${W}" height="${H}" fill="#0d0a12"/>`;

    const tones = [
      { b: '#1e1b26', h: '#2c2738', l: '#13101a' },
      { b: '#231f2e', h: '#332d40', l: '#16131f' },
      { b: '#191621', h: '#262133', l: '#100d17' },
    ];
    let seed = 43;
    for (let row = 0; row < 4; row++) {
      const y = row * 9;
      let x = row % 2 === 0 ? -3 : -9;
      while (x < W) {
        seed += 1;
        const bw = 14 + Math.floor(seeded(seed) * 5);
        const t = tones[Math.floor(seeded(seed + 7) * tones.length)];
        out += stoneBlock(x, y, bw, 9, t.b, t.h, t.l, false);
        x += bw;
      }
    }

    [38, 122].forEach((lx) => {
      out += `<polygon points="${lx - 5},6 ${lx + 5},6 ${lx + 24},34 ${lx - 24},34" fill="rgba(240,180,72,0.09)"/>`;
      out += `<rect x="${lx - 1}" y="0" width="2" height="4" fill="#3e374d"/>`;
      out += `<rect x="${lx - 5}" y="4" width="10" height="2" fill="#8c5f24"/>`;
      out += `<rect x="${lx - 4}" y="4" width="8" height="1" fill="#c79e4a"/>`;
      out += `<rect x="${lx - 3}" y="6" width="6" height="2" fill="#e6d085"/>`;
    });

    [64, 76, 88, 100].forEach((cx, i) => {
      out += `<rect x="${cx}" y="0" width="1" height="17" fill="#6b4e34"/>`;
      for (let py = 3; py < 16; py += 4) {
        const isGarlic = i % 2 === 1;
        out += `<rect x="${cx - 2}" y="${py}" width="5" height="3" fill="#0e0b14"/>`;
        out += `<rect x="${cx - 1}" y="${py + 1}" width="3" height="1" fill="${isGarlic ? '#bfa98e' : '#a8252c'}"/>`;
      }
    });

    return `<svg class="scene-bg-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;
  }

  // 4. Chunky Carved Stone Stove Countertop behind the 5x5 Griddle (160x96 — deep low-contrast stone!)
  function buildStoneCounterSVG() {
    const W = 160;
    const H = 96;
    let out = `<rect width="${W}" height="${H}" fill="#0d0a12"/>`;
    const tones = [
      { b: '#1b1824', h: '#272233', l: '#120f18' },
      { b: '#1f1b29', h: '#2c273b', l: '#14111c' },
      { b: '#17141f', h: '#221e2e', l: '#0f0c14' },
    ];
    let seed = 71;
    for (let row = 0; row < 8; row++) {
      const y = row * 12;
      let x = row % 2 === 0 ? -4 : -12;
      while (x < W) {
        seed += 1;
        const bw = 18 + Math.floor(seeded(seed) * 7);
        const t = tones[Math.floor(seeded(seed + 13) * tones.length)];
        out += stoneBlock(x, y, bw, 12, t.b, t.h, t.l, false);
        x += bw;
      }
    }
    // Gentle warm ambient hearth spill right around the iron griddle
    out += `<rect x="34" y="8" width="92" height="80" fill="rgba(215,80,30,0.06)"/>`;
    out += `<rect x="44" y="16" width="72" height="68" fill="rgba(240,140,48,0.06)"/>`;
    return `<svg class="scene-bg-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;
  }

  return {
    dungeonStageSVG: buildDungeonStageSVG(),
    stoveFireboxSVG: buildStoveFireboxSVG(),
    stoneCounterSVG: buildStoneCounterSVG(),
    workshopHeaderSVG: buildWorkshopHeaderSVG(),
  };
})();
