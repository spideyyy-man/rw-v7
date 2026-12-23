#!/usr/bin/env node
// Cuts the looping clips in assets/clips from the school's own films, and gives every clip and photo a section colour taken
// from the picture itself.   node lab/clips.mjs [id ...]   (no id: all; "tones": colours only). Needs ffmpeg and the school films in ../rightway-media-library.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util'; import sharp from 'sharp';
const run = promisify(execFile), ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SRC = path.resolve(ROOT, '../rightway-media-library/source_videos'), OUT = path.join(ROOT, 'assets/clips');
const file = path.join(ROOT, 'lab/clips.json'), clips = JSON.parse(fs.readFileSync(file)), want = process.argv.slice(2), FADE = 0.2;

/** clips.json "cut": [film, from, to, speed, "w:h:x:y" of the 1920×1080 picture that is used]; "focus": 0–100, what a phone keeps in the middle. */
async function cut(id) {
  const c = clips[id], [v, a, b, speed, crop] = c.cut, len = (b - a) / speed, o = path.join(OUT, id);
  // the end melts into the start, so the loop has no jump
  const base = `crop=${crop},setpts=(PTS-STARTPTS)/${speed},fps=25,scale=1280:720:flags=lanczos,${c.grade ? c.grade + ',' : ''}format=yuv420p`;
  const loop = `[0:v]${base},split[x][y];[x]trim=${FADE},setpts=PTS-STARTPTS[m];[y]trim=0:${FADE},setpts=PTS-STARTPTS[h];[m][h]xfade=duration=${FADE}:offset=${(len - 2 * FADE).toFixed(2)}[l];[l]split[w][q];[q]crop=540:720:${Math.round((c.focus ?? 50) / 100 * 740)}:0[p]`;
  const x264 = ['-c:v', 'libx264', '-preset', 'slow', '-crf', String(c.crf ?? 28), '-movflags', '+faststart', '-an'];
  await run('ffmpeg', ['-v', 'error', '-y', '-threads', '2', '-ss', a, '-t', b - a, '-i', path.join(SRC, v + '.mp4'), '-filter_complex', loop, '-map', '[w]', ...x264, o + '.mp4', '-map', '[p]', ...x264, o + '-p.mp4'].map(String));
  for (const s of ['', '-p']) { await run('ffmpeg', ['-v', 'error', '-y', '-i', o + s + '.mp4', '-frames:v', '1', o + s + '.png']); await sharp(o + s + '.png').webp({ quality: 74 }).toFile(o + s + '.webp'); fs.unlinkSync(o + s + '.png'); }
}
/** The strongest colour in a picture, taken down to a depth that carries cream text. */
async function tone(f, set) {
  const { data } = await sharp(f).resize(48, 48, { fit: 'cover' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), bins = Array.from({ length: 24 }, () => [0, 0, 0]);
  const lin = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = [lin(data[i]), lin(data[i + 1]), lin(data[i + 2])], l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
    const A = 1.978 * l - 2.4286 * m + 0.4506 * s, B = 0.026 * l + 0.7828 * m - 0.8087 * s, C = Math.hypot(A, B); if (C < 0.02) continue;
    const q = bins[Math.floor((Math.atan2(B, A) / Math.PI + 1) * 12) % 24]; q[0] += C; q[1] += A; q[2] += B;
  }
  // yellow turns to mud when it is darkened, so another colour in the picture speaks for it when there is one
  const best = (l) => l.reduce((x, y) => (y[0] > x[0] ? y : x), [0, 0, 0]), hue = (b) => Math.atan2(b[2], b[1]) * 180 / Math.PI, all = best(bins), rest = best(bins.filter((b) => b[0] && !(hue(b) > 72 && hue(b) < 128)));
  const top = rest[0] > all[0] * 0.1 ? rest : all; if (!top[0]) return '#17382F';
  let deg = hue(top); if (deg > 35 && deg < 128) deg = 38; // sand, skin and dust all become the red earth of the ground
  if (set !== undefined) deg = set; // clips.json "hue": chosen by eye from the picture, so neighbours differ
  const h = deg * Math.PI / 180, L = 0.31, C = 0.075, a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + 0.3963 * a + 0.2158 * b) ** 3, m = (L - 0.1056 * a - 0.0639 * b) ** 3, s = (L - 0.0895 * a - 1.2915 * b) ** 3, hex = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))).toString(16).padStart(2, '0');
  return '#' + hex(4.0767 * l - 3.3077 * m + 0.2309 * s) + hex(-1.2684 * l + 2.6098 * m - 0.3413 * s) + hex(-0.0042 * l - 0.7034 * m + 1.7076 * s);
}
const ids = want.includes('tones') ? [] : want.length ? want : Object.keys(clips);
await Promise.all([0, 1, 2].map(async () => { for (let id; (id = ids.shift());) { await cut(id); console.log('cut', id); } })); // three at a time leaves the computer usable
for (const id in clips) clips[id].tone = await tone(path.join(OUT, id + '.webp'), clips[id].hue);
fs.writeFileSync(file, JSON.stringify(clips, null, 1));
const pf = path.join(ROOT, 'lab/photos.json'), photos = JSON.parse(fs.readFileSync(pf)); for (const id in photos) photos[id].tone = await tone(path.join(ROOT, `assets/img/${id}-1280.jpg`));
fs.writeFileSync(pf, JSON.stringify(photos, null, 1));
