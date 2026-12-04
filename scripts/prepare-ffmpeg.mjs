import { copyFileSync, mkdirSync } from 'node:fs';

const source = new URL('../node_modules/@ffmpeg/ffmpeg/dist/esm/', import.meta.url);
const target = new URL('../public/conversor-mp3-worker/', import.meta.url);

mkdirSync(target, { recursive: true });
for (const file of ['worker.js', 'const.js', 'errors.js']) {
  copyFileSync(new URL(file, source), new URL(file, target));
}
