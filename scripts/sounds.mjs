// Writes the reminder tunes to assets/sounds: three tunes, each at five levels from quiet (1) to loud (5). Made here from plain sine
// waves, so there is nothing to license. Run `node scripts/sounds.mjs` after changing a tune, then rebuild the app.
import { writeFileSync } from 'node:fs';

const RATE = 22050;
// Each note: [start s, frequency Hz, strength]. `partials`: [multiple, strength, decay s].
const TUNES = {
  chime: { seconds: 3.5, notes: [[0, 659.25, 1], [0.45, 987.77, 0.9], [1.5, 659.25, 0.8], [1.95, 987.77, 0.7]], partials: [[1, 1, 0.9], [2, 0.35, 0.5], [3, 0.12, 0.3]] },
  bells: { seconds: 4, notes: [[0, 1046.5, 1], [0.35, 880, 1], [0.7, 698.46, 1], [1.05, 523.25, 1], [2, 698.46, 0.8], [2.35, 523.25, 0.8]], partials: [[1, 1, 0.7], [2.76, 0.3, 0.25], [5.4, 0.1, 0.12]] },
  bowl: { seconds: 5, notes: [[0, 392, 1], [2.2, 392, 0.8]], partials: [[1, 1, 1.8], [1.004, 0.8, 1.8], [2.71, 0.45, 1.1], [5.1, 0.12, 0.5]] },
};
// `drive` squeezes the peaks so the tune sounds fuller, not only taller.
// Each level is about 7 dB above the one before, so every step is clearly heard.
const LEVELS = { 1: { peak: 0.05, drive: 1 }, 2: { peak: 0.11, drive: 1 }, 3: { peak: 0.25, drive: 1 }, 4: { peak: 0.55, drive: 1.6 }, 5: { peak: 0.95, drive: 3 } };

for (const [name, tune] of Object.entries(TUNES)) {
  const n = Math.round(tune.seconds * RATE);
  const wave = new Float64Array(n);
  for (const [start, freq, strength] of tune.notes) {
    for (let i = Math.round(start * RATE); i < n; i++) {
      const t = i / RATE - start;
      const attack = Math.min(1, t / 0.008);
      for (const [mult, amp, decay] of tune.partials) wave[i] += strength * amp * attack * Math.exp(-t / decay) * Math.sin(2 * Math.PI * freq * mult * t);
    }
  }
  for (let i = 0; i < n; i++) wave[i] *= Math.min(1, (n - i) / (0.3 * RATE)); // fade out, no click at the end
  const top = wave.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  for (const [level, { peak, drive }] of Object.entries(LEVELS)) {
    const b = Buffer.alloc(44 + n * 2);
    b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
    b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28);
    b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) b.writeInt16LE(Math.round((32767 * peak * Math.tanh((drive * wave[i]) / top)) / Math.tanh(drive)), 44 + i * 2);
    writeFileSync(`assets/sounds/${name}_${level}.wav`, b);
  }
}
