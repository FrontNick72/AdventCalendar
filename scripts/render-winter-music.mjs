// Original instrumental sketch for this project: celesta, soft keys and a waltz bass.
// No samples or third-party recordings. Render: node scripts/render-winter-music.mjs
// AAC conversion uses macOS afconvert; the temporary PCM file is removed on success.
import { mkdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const rate = 44100;
const bakery = process.argv.includes('--ours');
const track = bakery ? 'ours-after-snow' : 'winter-house';
const beat = 60 / (bakery ? 76 : 72);
const duration = bakery ? 16 * 4 * beat : 32 * 3 * beat;
const length = Math.round(duration * rate);
const left = new Float32Array(length);
const right = new Float32Array(length);
const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);

function note(midi, start, seconds, gain, pan, bell = false) {
  const count = Math.floor(seconds * rate);
  const offset = Math.round(start * rate);
  const f = frequency(midi);
  for (let i = 0; i < count; i++) {
    const t = i / rate;
    const attack = 1 - Math.exp(-t / (bell ? 0.012 : 0.035));
    const release = Math.min(1, (seconds - t) / 0.18);
    const envelope = attack * release * Math.exp(-t / (bell ? 1.3 : 1.05));
    const phase = 2 * Math.PI * f * t;
    const tone = bell
      ? Math.sin(phase) + 0.23 * Math.sin(phase * 2.004) * Math.exp(-t * 2) + 0.06 * Math.sin(phase * 4.01) * Math.exp(-t * 4)
      : Math.sin(phase) + 0.17 * Math.sin(phase * 2) + 0.035 * Math.sin(phase * 3);
    const sample = gain * tone * envelope;
    const index = (offset + i) % length;
    left[index] += sample * Math.sqrt((1 - pan) / 2);
    right[index] += sample * Math.sqrt((1 + pan) / 2);
  }
}

// Sixteen original bars in C major, repeated with a lighter upper voice.
const harmony = [
  [48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69], [40, 59, 64, 67],
  [41, 60, 65, 69], [48, 60, 64, 67], [50, 60, 65, 69], [43, 59, 62, 67],
  [48, 60, 64, 67], [47, 59, 62, 67], [45, 60, 64, 69], [43, 59, 62, 67],
  [41, 60, 65, 69], [50, 60, 65, 69], [43, 59, 62, 67], [48, 60, 64, 67],
];
const melody = [
  [76, 79, 83], [81, 79, 74], [76, 81, 79], [76, 74, 71],
  [72, 77, 81], [79, 76, 74], [77, 76, 72], [74, 71, 79],
  [84, 83, 79], [81, 79, 74], [76, 79, 81], [83, 79, 74],
  [81, 77, 76], [77, 74, 72], [71, 74, 79], [76, 74, 72],
];
function renderWinter() {
  for (let bar = 0; bar < 32; bar++) {
    const start = bar * 3 * beat;
    const chord = harmony[bar % 16];
    note(chord[0], start, 2.4, 0.19, -0.1);
    for (const tick of [1, 2]) {
      chord.slice(1).forEach((pitch, i) => note(pitch, start + tick * beat + i * 0.027, 2, 0.065, (i - 1) * 0.3));
    }
    melody[bar % 16].forEach((pitch, i) => {
      note(pitch, start + i * beat, 3.7, bar < 16 ? 0.15 : 0.12, 0.15, true);
      if (bar >= 16 && i === 0) note(pitch + 12, start, 3, 0.025, -0.4, true);
    });
  }
}

// A quiet 4/4 piano ballad in D. The answering string phrase enters in bar five.
function renderBakery() {
  const chords = [
    [50,57,61,64,66], [49,57,59,64,69], [47,54,57,61,62], [45,52,55,59,62],
    [43,50,54,57,59], [42,50,57,61,66], [40,52,55,59,62], [45,52,57,59,64],
    [50,57,61,64,66], [49,57,61,64,69], [47,54,57,61,66], [42,52,57,61,64],
    [43,50,54,57,62], [40,52,55,59,66], [45,52,55,59,62], [50,57,61,64,66],
  ];
  // Melody entries are beat offset, MIDI pitch and sounding length in beats.
  const phrases = [
    [[.5,69,1],[1.75,73,.65],[2.5,74,1.3]], [[0,73,1.6],[2,69,.65],[3,66,.8]],
    [[0,66,2],[2.75,69,.7],[3.5,71,.45]], [[0,69,2.4],[3,64,.85]],
    [[.5,66,.8],[1.5,69,.8],[2.5,71,1.35]], [[0,69,1.5],[1.75,66,.85],[3,62,.85]],
    [[0,64,1.35],[1.5,66,.7],[2.5,67,1.2]], [[0,69,2.5]],
    [[.5,69,.85],[1.5,73,.85],[2.5,74,.7],[3.25,78,.65]], [[0,76,1.6],[2,73,1.5]],
    [[0,74,1.6],[2,73,.75],[3,71,.9]], [[0,69,2.1],[2.75,66,1]],
    [[0,71,1.35],[1.5,69,.8],[2.5,66,1.3]], [[0,67,1.6],[2,66,1.35]],
    [[0,64,1.6],[2,61,1.35]], [[0,62,2.8]],
  ];
  function strings(pitch, start, seconds) {
    const f = frequency(pitch);
    for (let i = 0; i < Math.floor(seconds * rate); i++) {
      const t = i / rate;
      const envelope = Math.min(1,t/.55,(seconds-t)/.8) * .037;
      const phase = 2*Math.PI*f*t + .12*Math.sin(2*Math.PI*4.7*t);
      const index = (Math.round(start*rate)+i) % length;
      left[index] += envelope*(Math.sin(phase)+.22*Math.sin(2*phase));
      right[index] += envelope*(Math.sin(phase*1.001)+.22*Math.sin(2.002*phase));
    }
  }
  chords.forEach(([bass, ...upper], bar) => {
    const start = bar*4*beat;
    note(bass, start, 2.8*beat, .13, -.15);
    [0,1,2,1,3].forEach((voice, i) => {
      note(upper[voice], start+[0,.52,1.52,2.48,3.52][i]*beat, 1.65*beat, i===0?.077:.053, -.28+voice*.12);
    });
    phrases[bar].forEach(([offset,pitch,hold]) => note(pitch,start+offset*beat,hold*beat+.23,.17,.12));
    if (bar >= 4) strings(upper[2],start,3.95*beat);
  });
}

if (bakery) renderBakery();
else renderWinter();

// A circular room tail keeps the rendered loop continuous at the seam.
const dryLeft = left.slice();
const dryRight = right.slice();
for (let i = 0; i < length; i++) {
  for (const [delay, gain] of [[0.173, 0.17], [0.337, 0.12], [0.571, 0.08], [0.919, 0.045]]) {
    const source = (i - Math.round(delay * rate) + length) % length;
    left[i] += dryRight[source] * gain;
    right[i] += dryLeft[source] * gain;
  }
}
let peak = 0;
for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
const pcm = Buffer.alloc(44 + length * 4);
pcm.write('RIFF', 0); pcm.writeUInt32LE(pcm.length - 8, 4); pcm.write('WAVEfmt ', 8);
pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22);
pcm.writeUInt32LE(rate, 24); pcm.writeUInt32LE(rate * 4, 28);
pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(length * 4, 40);
for (let i = 0; i < length; i++) {
  pcm.writeInt16LE(Math.round(left[i] / peak * 0.32 * 32767), 44 + i * 4);
  pcm.writeInt16LE(Math.round(right[i] / peak * 0.32 * 32767), 46 + i * 4);
}
const directory = fileURLToPath(new URL('../public/audio/', import.meta.url));
mkdirSync(directory, { recursive: true });
const wav = `${directory}${track}.wav`;
writeFileSync(wav, pcm);
const result = spawnSync('/usr/bin/afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '96000', wav, `${directory}${track}.m4a`], { stdio: 'inherit' });
if (result.status !== 0) throw new Error('AAC conversion failed; PCM source kept in public/audio.');
unlinkSync(wav);
console.log(`Rendered ${duration.toFixed(0)}s original loop to public/audio/${track}.m4a`);
