/**
 * The site's sounds: a few short ticks and one breath of noise, all made in the browser, with no
 * audio files. The tick recipes (layers of a swept sine or triangle and a pinch of filtered noise,
 * each with its own envelope) follow the interface sounds of recent.design, used with their
 * makers' permission. They are quiet on purpose, and the header has a switch that turns them off;
 * the choice is remembered in the browser.
 */

interface Layer {
  wave: 'sine' | 'triangle' | 'noise';
  /** Hz: one number, or where the pitch starts and ends. For noise, the center of its band. */
  freq: number | [start: number, end: number];
  /** Seconds. */
  attack?: number;
  decay: number;
  release: number;
  delay?: number;
  gain: number;
  /** A low-pass over the layer, Hz. */
  soften?: number;
}

const SOUNDS = {
  /** A sheet is flipped: a soft, low tap. */
  tap: [
    { wave: 'noise', freq: 1980, decay: 0.007, release: 0.003, gain: 0.111 },
    {
      wave: 'sine',
      freq: [760, 580],
      attack: 0.001,
      decay: 0.034,
      release: 0.012,
      gain: 0.576,
      soften: 2600,
    },
    { wave: 'sine', freq: [1420, 1100], attack: 0.001, decay: 0.016, release: 0.006, gain: 0.155 },
  ],
  on: [
    { wave: 'sine', freq: 520, attack: 0.001, decay: 0.065, release: 0.02, gain: 0.315 },
    {
      wave: 'sine',
      freq: 760,
      attack: 0.001,
      decay: 0.07,
      release: 0.02,
      delay: 0.035,
      gain: 0.315,
    },
  ],
  off: [
    { wave: 'sine', freq: 620, attack: 0.001, decay: 0.055, release: 0.018, gain: 0.352 },
    {
      wave: 'sine',
      freq: 410,
      attack: 0.001,
      decay: 0.055,
      release: 0.018,
      delay: 0.03,
      gain: 0.352,
    },
  ],
} satisfies Record<string, Layer[]>;

export type SoundName = keyof typeof SOUNDS;

const STORAGE_KEY = 'wds-sound';
const VOLUME = 0.3; // master, over every sound
const SILENT = 0.0001;

let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let enabled: boolean | null = null;
const listeners = new Set<() => void>();

export function soundEnabled() {
  if (enabled === null) {
    try {
      enabled = window.localStorage.getItem(STORAGE_KEY) !== 'off';
    } catch {
      enabled = true;
    }
  }
  return enabled;
}

export function setSoundEnabled(next: boolean) {
  enabled = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
  } catch {
    // Storage is blocked: the choice lasts until the page is closed.
  }
  for (const listener of listeners) listener();
}

export function onSoundChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The audio context starts on the first sound, which always follows a click or a drag. */
function audio() {
  context ??= new AudioContext();
  if (context.state === 'suspended') {
    context.resume().catch(() => {
      // The browser would not start audio: stay silent.
    });
  }
  if (!noise) {
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return { ctx: context, noise };
}

/** Plays one of the ticks. `force` plays it even when sound is off: the switch's own "on". */
export function play(name: SoundName, force = false) {
  if (!force && !soundEnabled()) return;
  try {
    const { ctx, noise: buffer } = audio();
    const now = ctx.currentTime;
    for (const layer of SOUNDS[name] as Layer[]) {
      const at = now + (layer.delay ?? 0);
      const peak = at + (layer.attack ?? 0);
      const end = peak + layer.decay + layer.release;
      const [from, to] = typeof layer.freq === 'number' ? [layer.freq, layer.freq] : layer.freq;

      let source: AudioScheduledSourceNode;
      let out: AudioNode;
      if (layer.wave === 'noise') {
        const node = ctx.createBufferSource();
        node.buffer = buffer;
        const band = ctx.createBiquadFilter();
        band.type = 'bandpass';
        band.frequency.value = from;
        band.Q.value = 0.85;
        node.connect(band);
        source = node;
        out = band;
      } else {
        const node = ctx.createOscillator();
        node.type = layer.wave;
        node.frequency.setValueAtTime(from, at);
        if (to !== from) node.frequency.exponentialRampToValueAtTime(to, end);
        source = node;
        out = node;
      }
      if (layer.soften) {
        const low = ctx.createBiquadFilter();
        low.type = 'lowpass';
        low.frequency.value = layer.soften;
        out.connect(low);
        out = low;
      }
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(layer.attack ? SILENT : layer.gain * VOLUME, at);
      if (layer.attack) gain.gain.exponentialRampToValueAtTime(layer.gain * VOLUME, peak);
      gain.gain.exponentialRampToValueAtTime(SILENT, end);
      out.connect(gain).connect(ctx.destination);
      source.start(at);
      source.stop(end + 0.02);
    }
  } catch {
    // No audio here (an old browser, a locked-down page): silence.
  }
}

const WHOOSH_PEAK = 0.05; // of full volume, at strength 1
const WHOOSH_LENGTH = 0.34; // seconds

/**
 * A sheet thrown into a spin: a breath of noise whose band rises and falls as the sheet passes
 * edge-on.
 * @param strength 0..1, how hard the sheet was turned
 * @param direction -1 turns to the left, 1 to the right: the sound crosses the same way
 */
export function whoosh(strength = 1, direction = 1) {
  if (!soundEnabled()) return;
  try {
    const { ctx, noise: buffer } = audio();
    const now = ctx.currentTime;
    const power = Math.min(1, Math.max(0.25, strength));
    // No two turns sound quite the same.
    const tune = 0.85 + Math.random() * 0.3;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 0.8;
    band.frequency.setValueAtTime(420 * tune, now);
    band.frequency.exponentialRampToValueAtTime(1900 * tune * (0.7 + 0.3 * power), now + 0.13);
    band.frequency.exponentialRampToValueAtTime(520 * tune, now + WHOOSH_LENGTH);

    const soften = ctx.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 3200;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(SILENT, now);
    gain.gain.exponentialRampToValueAtTime(WHOOSH_PEAK * power, now + 0.11);
    gain.gain.exponentialRampToValueAtTime(SILENT, now + WHOOSH_LENGTH);

    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(-0.35 * direction, now);
    pan.pan.linearRampToValueAtTime(0.35 * direction, now + WHOOSH_LENGTH);

    source.connect(band).connect(soften).connect(gain).connect(pan).connect(ctx.destination);
    source.start(now, Math.random() * 0.5);
    source.stop(now + WHOOSH_LENGTH + 0.02);
  } catch {
    // No audio here: the sheet turns in silence.
  }
}
