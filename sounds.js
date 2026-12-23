// Subtle hover "tap" for links and buttons, synthesized with the Web Audio API.
// Aims for a fingertip pad tapping paper: short, muffled, no crisp edge.
// Opt an element out with data-hover-sound="off". Mute globally with hoverSound.mute().
(() => {
  const config = {
    selector: 'a[href], button:not([disabled]), summary, [role="button"]',
    volume: 0.22,         // overall loudness
    muffle: 900,          // low-pass cutoff in Hz; lower = more muffled
    duration: 0.035,      // seconds; keep short or it turns into a "whump"
    attack: 0.004,        // fade-in in seconds; higher = softer onset
    body: 0.35,           // 0-1, how much soft low "weight" sits under the paper texture
    bodyPitch: 190,       // Hz of that weight
    pitchVariation: 0.2,  // random +/- detune, in octaves, so repeats don't sound identical
    cooldownMs: 45,
  };

  let ctx = null;
  let noise = null;
  let muted = false;
  let last = 0;

  const getCtx = () => (ctx ??= new AudioContext());

  // One short buffer of noise, reused for every tap.
  const getNoise = (ac) => {
    if (noise) return noise;
    const len = Math.ceil(ac.sampleRate * 0.1);
    noise = ac.createBuffer(1, len, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noise;
  };

  // A smooth rise-then-fall envelope with no hard edges.
  const envelope = (ac, t, peak, attack, duration) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    return g;
  };

  const play = (el) => {
    if (muted || el?.dataset.hoverSound === 'off') return;
    const now = performance.now();
    if (now - last < config.cooldownMs) return;
    last = now;

    const ac = getCtx();
    if (ac.state !== 'running') return; // not unlocked by a user gesture yet

    const t = ac.currentTime;
    const shift = 2 ** ((Math.random() * 2 - 1) * config.pitchVariation);
    const end = t + config.duration + 0.02;

    // Shared muffling filter: two gentle low-passes stacked strip any crispness.
    const lp1 = ac.createBiquadFilter();
    lp1.type = 'lowpass';
    lp1.frequency.value = config.muffle * shift;
    lp1.Q.value = 0.5;
    const lp2 = ac.createBiquadFilter();
    lp2.type = 'lowpass';
    lp2.frequency.value = config.muffle * shift;
    lp2.Q.value = 0.5;
    lp1.connect(lp2).connect(ac.destination);

    // Paper texture: a brief puff of filtered noise.
    const src = ac.createBufferSource();
    src.buffer = getNoise(ac);
    src.connect(envelope(ac, t, config.volume, config.attack, config.duration)).connect(lp1);
    src.start(t);
    src.stop(end);

    // Soft weight of the fingertip: a quiet low sine that dips slightly in pitch.
    if (config.body > 0) {
      const osc = ac.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(config.bodyPitch * shift * 1.3, t);
      osc.frequency.exponentialRampToValueAtTime(config.bodyPitch * shift, t + config.duration);
      osc
        .connect(envelope(ac, t, config.volume * config.body, config.attack * 1.5, config.duration))
        .connect(lp1);
      osc.start(t);
      osc.stop(end);
    }
  };

  // Browsers only allow audio after the visitor interacts with the page.
  const unlock = () => getCtx().resume().catch(() => {});
  document.addEventListener('pointerdown', unlock, { once: true, capture: true });
  document.addEventListener('keydown', unlock, { once: true, capture: true });

  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch' || !(e.target instanceof Element)) return;
    const el = e.target.closest(config.selector);
    if (!el || el.contains(e.relatedTarget)) return;
    play(el);
  });

  window.hoverSound = {
    configure: (opts) => Object.assign(config, opts),
    mute: (on = true) => { muted = on; },
    play,
  };
})();
