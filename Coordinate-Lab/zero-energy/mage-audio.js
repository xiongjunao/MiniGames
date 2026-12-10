"use strict";

const mageSound = (() => {
  const key = "coordinate-mage-audio";
  let enabled = true;
  try {
    enabled = JSON.parse(localStorage.getItem(key))?.effects !== false;
  } catch {}

  const volume = .23;
  let context;
  let bus;
  let noise;
  let paperVoice;

  function activate(event) {
    if (!enabled || event?.isTrusted === false) return;
    const AudioEngine = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioEngine) return;
    try {
      if (!context) {
        context = new AudioEngine();
        bus = context.createGain();
        bus.gain.value = volume;
        bus.connect(context.destination);
      }
      if (context.state !== "running") void context.resume().catch(() => {});
    } catch {}
  }

  function updateToggle(button) {
    button.setAttribute("aria-pressed", String(enabled));
    button.title = enabled ? "关闭音效" : "开启音效";
    const icon = button.querySelector("canvas.icon");
    const name = enabled ? "audio" : "audio-muted";
    if (icon.dataset.icon === name) return;
    icon.dataset.icon = name;
    delete icon.dataset.drawn;
  }

  function toggle(button) {
    enabled = !enabled;
    try { localStorage.setItem(key, JSON.stringify({ effects: enabled })); } catch {}
    onVisibility();
    if (enabled) {
      activate();
      cue("swap");
    }
    updateToggle(button);
    drawUiSketches(button);
  }

  function tone(at, midi, duration, strength, type = "sine", end = midi) {
    const wave = context.createOscillator();
    const envelope = context.createGain();
    wave.type = type;
    wave.frequency.setValueAtTime(440 * 2 ** ((midi - 69) / 12), at);
    if (end !== midi) wave.frequency.exponentialRampToValueAtTime(440 * 2 ** ((end - 69) / 12), at + duration);
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(strength, at + .008);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    wave.connect(envelope);
    envelope.connect(bus);
    wave.start(at);
    wave.stop(at + duration);
  }

  function dust(at, duration, strength, frequency) {
    if (!noise) {
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * .45), context.sampleRate);
      const buffer = noise.getChannelData(0);
      for (let i = 0; i < buffer.length; i++) buffer[i] = Math.random() * 2 - 1;
    }
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = .85;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(strength, at + .008);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(bus);
    source.start(at, Math.random() * .16, duration);
  }

  function chime(at, notes, step = .055, strength = .34) {
    notes.forEach((note, index) => {
      const tick = at + step * index;
      tone(tick, note, .19, strength, "triangle");
      tone(tick, note + 19, .065, strength * .15);
    });
  }

  // Each family uses a different envelope and texture, so related spells stay recognizable.
  const spellFamilies = {
    missile: ["needle", "flash", "chain", "volley", "resonant"],
    beam: ["sweep", "echo", "trail", "recite"],
    crystal: ["bolt", "condense", "gleanbolt"],
    slash: ["hone", "finale", "voidblade", "raze", "execute"],
    read: ["analyze", "peek", "pry", "glimpse", "expose", "feint"],
    drain: ["steal", "siphon", "pact", "manaburn"],
    ward: ["ward", "ripple", "scroll", "numshield", "bulwark", "emperor", "afterglow", "loopward", "bastion", "backflow"],
    refill: ["refill", "spark", "ponder", "resonate", "sagestone", "eureka"],
    unlock: ["unbound", "unink", "realedit", "reality", "mold", "unbindmana", "decimal", "carryup", "tenform"],
    shuffle: ["split", "shift", "invert", "infuse", "splice", "meld"],
    page: ["blank", "retrieve", "seek", "review", "transcribe", "improv", "stockpile", "glyphchain"],
    echoSpell: ["overture", "twincast", "encore"],
    quake: ["quake", "ley"],
    falling: ["meteor", "skyfall"],
    burst: ["grand", "allin", "reckon", "surgehit", "selfdestruct"],
    fire: ["embers"],
    rune: ["seal", "aimcarry"],
    coins: ["foolgold"],
    unlockBreak: ["shackle"]
  };
  const spellCue = new Map(Object.entries(spellFamilies).flatMap(([cue, keys]) => keys.map(key => [key, cue])));
  const operators = {
    add: [69, 76],
    sub: [76, 67],
    mul: [65, 72, 81],
    div: [76, 71, 64],
    eq: [72, 72],
    comp: [72, 70, 73],
    sq: [63, 68, 75, 84],
    sum: [65, 69, 72, 77],
    zero: [72, 60, 53]
  };
  const impactFamilies = {
    missile: "pop", crystal: "crystalHit", beam: "beamHit", slash: "sliceHit",
    drain: "drainHit", fire: "burn", quake: "groundHit", burst: "blast", falling: "groundHit"
  };

  const cues = {
    swap: t => { tone(t, 76, .095, .36, "sine", 58); chime(t + .046, [72, 79]); },
    carry: t => chime(t, [67, 74, 79, 84], .052),
    draw: t => { dust(t, .12, .42, 1450); tone(t + .026, 67, .075, .15, "triangle", 73); },
    discard: t => { dust(t, .14, .53, 830); tone(t + .032, 57, .075, .14, "sine", 49); },
    cast: t => { tone(t, 61, .21, .38, "triangle", 77); dust(t + .04, .14, .22, 2050); },
    missile: t => { tone(t, 74, .085, .39, "sine", 95); tone(t + .038, 88, .13, .17, "triangle", 77); },
    beam: t => { tone(t, 49, .24, .27, "sawtooth", 56); tone(t, 85, .21, .20, "triangle", 84); dust(t + .027, .19, .25, 2950); },
    crystal: t => chime(t, [78, 85, 90], .037, .27),
    slash: t => { dust(t, .15, .64, 3400); tone(t, 72, .14, .30, "triangle", 45); },
    read: t => { dust(t, .09, .34, 2100); chime(t + .042, [81, 78], .04, .22); },
    drain: t => { tone(t, 70, .21, .34, "triangle", 44); tone(t + .075, 49, .15, .24, "sine", 63); },
    ward: t => { tone(t, 50, .18, .33, "sine", 62); chime(t + .075, [69, 76, 81], .040, .26); },
    refill: t => {
      tone(t, 59, .12, .34, "sine", 78);
      tone(t + .09, 66, .16, .34, "sine", 85);
      chime(t + .15, [81, 88], .042, .21);
    },
    unlock: t => { dust(t, .028, .55, 1900); tone(t, 56, .070, .41, "triangle", 53); chime(t + .083, [74, 81], .045, .24); },
    unlockBreak: t => { dust(t, .13, .38, 920); chime(t + .06, [66, 61], .05, .24); },
    shuffle: t => { tone(t, 62, .13, .31, "sine", 86); tone(t + .066, 84, .12, .29, "sine", 63); },
    page: t => { dust(t, .15, .46, 1850); dust(t + .081, .085, .31, 1250); tone(t + .08, 74, .10, .23, "triangle"); },
    echoSpell: t => { tone(t, 79, .12, .34, "triangle"); tone(t + .095, 79, .16, .18, "triangle"); },
    quake: t => { tone(t, 39, .24, .69, "triangle", 31); dust(t + .020, .22, .44, 350); },
    falling: t => { tone(t, 84, .145, .39, "triangle", 43); dust(t + .045, .15, .46, 1400); },
    burst: t => { tone(t, 43, .15, .36, "triangle", 70); dust(t + .06, .17, .36, 1100); },
    fire: t => { dust(t, .18, .45, 1800); tone(t, 61, .12, .28, "sine", 81); },
    rune: t => { tone(t, 47, .13, .30, "triangle"); chime(t + .046, [70, 77], .04, .28); },
    coins: t => chime(t, [86, 94, 89], .039, .25),
    power: t => { tone(t, 53, .29, .34, "sine"); chime(t + .07, [65, 72, 77], .048, .28); },
    pop: t => { tone(t, 65, .062, .42, "sine", 46); dust(t, .06, .21, 1160); },
    crystalHit: t => { tone(t, 88, .079, .24, "triangle"); dust(t, .085, .35, 3200); },
    beamHit: t => { tone(t, 60, .12, .30, "triangle", 45); dust(t, .09, .30, 1720); },
    sliceHit: t => { dust(t, .085, .50, 2500); tone(t, 52, .10, .33, "triangle", 34); },
    drainHit: t => tone(t, 51, .15, .40, "sine", 35),
    groundHit: t => { tone(t, 44, .22, .64, "triangle", 29); dust(t, .21, .43, 640); },
    blast: t => { tone(t, 57, .18, .43, "triangle", 29); dust(t, .18, .59, 1000); },
    burn: t => { dust(t, .13, .31, 1770); dust(t + .035, .077, .44, 2490); dust(t + .087, .058, .33, 1320); },
    shock: t => { tone(t, 83, .083, .18, "sawtooth", 57); dust(t + .016, .09, .53, 3900); },
    pulse: t => { tone(t, 44, .15, .40, "sine", 31); tone(t + .044, 66, .11, .23, "triangle", 55); },
    thorns: t => { dust(t, .10, .51, 2840); tone(t + .012, 71, .06, .28, "triangle", 62); },
    erase: t => { dust(t, .14, .35, 760); tone(t, 69, .13, .31, "sine", 39); },
    hit: t => { dust(t, .11, .53, 710); tone(t, 52, .09, .44, "triangle", 35); },
    shield: t => { tone(t, 81, .11, .30, "triangle"); tone(t, 95, .073, .19); dust(t, .045, .40, 2800); },
    flap: t => { dust(t, .125, .57, 1300); tone(t, 66, .10, .19, "sine", 58); },
    ink: t => { tone(t, 59, .19, .45, "sine", 41); tone(t + .09, 61, .11, .19, "triangle", 68); },
    stomp: t => { tone(t, 40, .22, .64, "triangle", 25); dust(t + .012, .22, .49, 430); },
    curse: t => { tone(t, 63, .24, .33, "triangle", 55); tone(t + .075, 68, .18, .25, "triangle", 58); },
    grow: t => chime(t, [55, 60, 67], .065, .27),
    charge: t => { tone(t, 49, .225, .35, "triangle", 62); tone(t + .11, 61, .13, .22, "sine", 67); },
    stun: t => chime(t, [79, 77, 71], .042, .22),
    rob: t => { tone(t, 79, .145, .32, "triangle", 47); dust(t + .045, .12, .34, 1550); },
    step: t => { dust(t, .09, .23, 710); tone(t, 47, .09, .24, "sine", 39); },
    paper: t => { dust(t, .23, .5, 1600); tone(t, 71, .24, .28, "triangle", 44); },
    crumble: t => { tone(t, 50, .16, .38, "triangle", 32); dust(t + .08, .24, .48, 650); },
    rebirth: t => chime(t, [57, 64, 67, 74], .075, .32),
    gain: t => chime(t, [72, 76, 79], .06, .28),
    reward: t => chime(t, [65, 69, 72, 77, 81], .068, .35),
    loss: t => chime(t, [69, 67, 63, 57], .10, .29),
  };

  function cue(name, delay = 0, notes) {
    if (!enabled || !context || context.state === "closed" || document.hidden) return;
    const now = context.currentTime;
    // 手牌连续飞入时共用一声短纸响。
    if (name === "draw" || name === "discard") {
      if (paperVoice > now) return;
      paperVoice = now + .11;
    }
    const at = now + .012 + delay / 1000;
    if (notes) chime(at, notes, .049, .29);
    else cues[name]?.(at);
  }

  function spellFamily(key) {
    return spellCue.get(key) ?? (mageCards[key]?.type === "power" ? "power" : "cast");
  }

  function spell(key, delay) {
    const op = mageCards[key]?.p?.op;
    cue(spellFamily(key), delay, operators[op]);
  }

  function impact(key, hits, delay) {
    if (!hits.length) return;
    const landed = hits.filter(hit => !hit.blocked);
    if (landed.length) {
      // Multiple targets share one impact, with priority for triggered effects.
      const source = landed.find(hit => hit.source)?.source;
      const family = impactFamilies[spellFamily(key)];
      const heavy = landed.some(hit => hit.damage >= 20);
      cue(source ?? family ?? (heavy ? "groundHit" : "hit"), delay);
    }
    if (landed.length < hits.length) cue("shield", delay + (landed.length ? 24 : 0));
  }

  function onVisibility() {
    if (bus) bus.gain.value = enabled && !document.hidden ? volume : 0;
  }

  document.addEventListener("click", activate, true);
  document.addEventListener("keydown", activate, true);
  document.addEventListener("pointerdown", event => { if (event.pointerType === "mouse") activate(event); }, true);
  document.addEventListener("pointerup", event => { if (event.pointerType !== "mouse") activate(event); }, true);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", () => { if (bus) bus.gain.value = 0; });
  window.addEventListener("pageshow", onVisibility);
  return { cue, spell, impact, toggle, updateToggle };
})();
