"use client";
// Bütün sesler tarayıcıda üretiliyor; telif ya da dosya derdi yok.
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let muted = false;

export function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = muted ? 0 : 0.5;
    out.connect(ctx.destination);
  }
  ctx.resume();
}
export function setMuted(m: boolean) { muted = m; if (out) out.gain.value = m ? 0 : 0.5; }

function tone(f: number, t: number, d: number, type: OscillatorType = "triangle", v = 0.25, to?: number) {
  if (!ctx || !out) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + t;
  o.type = type;
  o.frequency.setValueAtTime(f, s);
  if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
  g.gain.setValueAtTime(0.0001, s);
  g.gain.exponentialRampToValueAtTime(v, s + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  o.connect(g).connect(out);
  o.start(s); o.stop(s + d + 0.05);
}
let noiseBuf: AudioBuffer | null = null;
function noise(t: number, d: number, freq: number, v = 0.2, q = 0.8) {
  if (!ctx || !out) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const a = noiseBuf.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  }
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), s = ctx.currentTime + t;
  n.buffer = noiseBuf; n.loop = true;
  f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(v, s);
  g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  n.connect(f).connect(g).connect(out);
  n.start(s, Math.random() * 0.5); n.stop(s + d + 0.02);
}

export const sfx = {
  tick: () => tone(1250, 0, 0.05, "square", 0.09),
  pop: () => tone(420, 0, 0.12, "sine", 0.2, 880),
  whoosh: () => { noise(0, 0.35, 900, 0.25, 0.5); noise(0.05, 0.3, 2400, 0.12, 0.6); },
  splat: () => { noise(0, 0.13, 520, 0.55, 0.7); tone(210, 0, 0.12, "sine", 0.35, 70); },
  ordek: () => { tone(620, 0, 0.09, "square", 0.12, 1150); tone(1050, 0.1, 0.13, "square", 0.1, 560); },
  ding: () => { tone(988, 0, 0.35, "triangle", 0.2); tone(1319, 0.09, 0.6, "triangle", 0.2); },
  // Haber jeneriği tadında açılış
  jingle: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.13, 0.3, "sawtooth", 0.1)); [523, 659, 784, 1047].forEach((f) => tone(f, 0.55, 1.4, "sawtooth", 0.07)); noise(0.55, 0.7, 5200, 0.12, 0.4); },
  applause: (d = 3) => { for (let i = 0; i < d * 55; i++) noise(Math.random() * d, 0.05 + Math.random() * 0.04, 1000 + Math.random() * 1600, 0.13 * (1 - i / (d * 90)), 1.4); },
  fanfare: () => {
    ([[523, 0], [523, 0.16], [523, 0.32], [698, 0.48], [880, 0.84], [784, 1.02], [1047, 1.2]] as const).forEach(([f, t], i) => {
      tone(f, t, i === 6 ? 1.5 : 0.28, "sawtooth", 0.12); tone(f / 2, t, i === 6 ? 1.5 : 0.28, "square", 0.05);
    });
    [523, 659, 784].forEach((f) => tone(f, 1.2, 1.5, "sawtooth", 0.06));
    noise(1.2, 1.3, 6000, 0.16, 0.3);
  },
  sad: () => [392, 370, 349, 330].forEach((f, i) => tone(f, i * 0.3, i === 3 ? 1.1 : 0.28, "sawtooth", 0.12)),
  davul: () => { tone(190, 0, 0.16, "sine", 0.5, 110); noise(0, 0.08, 400, 0.3); tone(140, 0.2, 0.18, "sine", 0.55, 80); noise(0.2, 0.08, 300, 0.3); noise(0.46, 0.9, 6500, 0.35, 0.3); },
  korna: () => [0, 0.17, 0.34].forEach((t, i) => [466, 470, 588].forEach((f) => tone(f, t, i === 2 ? 0.9 : 0.13, "sawtooth", 0.14))),
  cirtlak: () => { for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) tone(4300, k * 0.65 + i * 0.055, 0.045, "sine", 0.12); },
  boom: () => { noise(0, 1.8, 120, 1, 0.4); noise(0, 0.9, 700, 0.6, 0.3); tone(110, 0, 1.4, "sine", 0.9, 28); },
  drumroll: () => {
    const hit = () => noise(0, 0.07, 230 + Math.random() * 60, 0.5, 0.9);
    hit();
    const t = setInterval(hit, 48);
    return () => { clearInterval(t); noise(0, 0.6, 4500, 0.25, 0.3); tone(80, 0, 0.4, "sine", 0.5, 45); };
  },
};

/** Sunucunun sahneye çıkış müziği */
const INTRO: Record<string, () => void> = {
  rock: () => {
    const riff = [82, 82, 98, 82, 110, 98, 82, 123, 82, 82, 98, 82, 147, 123, 110, 165];
    riff.forEach((f, i) => { const t = i * 0.21, d = i === 15 ? 1.6 : 0.2; tone(f * 2, t, d, "sawtooth", 0.13); tone(f * 3, t, d, "sawtooth", 0.08); tone(f, t, d, "square", 0.08); });
    for (let i = 0; i < 16; i++) { noise(i * 0.21, 0.04, 8000, 0.1); if (i % 4 === 0) tone(120, i * 0.21, 0.18, "sine", 0.6, 45); if (i % 4 === 2) noise(i * 0.21, 0.14, 1900, 0.4); }
    noise(3.15, 1.4, 6000, 0.3, 0.3);
  },
  halay: () => {
    [587, 622, 740, 784, 740, 622, 587, 622, 740, 784, 880, 784, 740, 622, 587, 587].forEach((f, i) => tone(f, i * 0.26, 0.25, "sawtooth", 0.1));
    for (let i = 0; i < 16; i++) { const t = i * 0.26; if (i % 4 === 0 || i % 4 === 3) { tone(105, t, 0.22, "sine", 0.65, 52); noise(t, 0.05, 260, 0.3); } else noise(t, 0.05, 2600, 0.22, 1.5); }
  },
  dram: () => {
    [[196, 0], [196, 0.22], [196, 0.44], [156, 0.66], [175, 1.9], [175, 2.12], [175, 2.34], [147, 2.56]].forEach(([f, t], i) => { const d = i % 4 === 3 ? 1.15 : 0.18; [1, 2, 0.5].forEach((k) => tone(f * k, t, d, "sawtooth", 0.1)); });
    noise(2.56, 1.2, 180, 0.35);
  },
  uzay: () => {
    for (let i = 0; i < 24; i++) tone([262, 392, 523, 659, 784, 659, 523, 392][i % 8] * (i > 15 ? 1.5 : 1), i * 0.14, 0.3, "triangle", 0.13);
    tone(65, 0, 3.6, "sawtooth", 0.12, 131); noise(3.3, 1.2, 3000, 0.2, 0.3); [523, 784, 1047].forEach((f) => tone(f, 3.36, 1.5, "sine", 0.12));
  },
};
export const playIntro = (id?: string) => { const f = id ? INTRO[id] : undefined; f?.(); return Boolean(f); };

const BY_ID: Record<string, () => void> = {
  davul: sfx.davul, trombon: sfx.sad, korna: sfx.korna, cirtlak: sfx.cirtlak, alkis: () => sfx.applause(3), konfeti: () => { sfx.pop(); sfx.ding(); noise(0.05, 0.7, 5000, 0.25, 0.3); },
  gerilim: () => { for (let i = 0; i < 9; i++) { const t = i * (0.42 - i * 0.026); tone(82, t, 0.2, "sawtooth", 0.16); tone(87, t + 0.12, 0.2, "sawtooth", 0.14); } tone(110, 2, 1.4, "sawtooth", 0.12, 440); },
};
export const playSound = (id?: string) => { if (id) BY_ID[id]?.(); };
