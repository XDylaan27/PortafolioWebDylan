import type { FFmpeg } from '@ffmpeg/ffmpeg';

const CORE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm/ffmpeg-core';
export const MAX_FILE_BYTES = 100 * 1024 * 1024;

export function isYouTubeVideo(value: string) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) return false;
    const parts = url.pathname.split('/').filter(Boolean);
    const id = url.hostname === 'youtu.be'
      ? parts[0]
      : ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(url.hostname)
        ? url.pathname === '/watch'
          ? url.searchParams.get('v')
          : ['shorts', 'live', 'embed'].includes(parts[0]) ? parts[1] : null
        : null;
    return /^[\w-]{11}$/.test(id ?? '');
  } catch {
    return false;
  }
}

export async function convertToMp3(
  ffmpeg: FFmpeg,
  file: File,
  bitrate: number,
  onStart: () => void,
) {
  try {
    await ffmpeg.load({
      classWorkerURL: new URL('/conversor-mp3-worker/worker.js', window.location.origin).href,
      coreURL: `${CORE}.js`,
      wasmURL: `${CORE}.wasm`,
    }, { signal: AbortSignal.timeout(120_000) });
  } catch {
    throw new Error('No se pudo cargar FFmpeg. Revisa tu conexión e inténtalo de nuevo.');
  }

  onStart();
  await ffmpeg.writeFile('input', new Uint8Array(await file.arrayBuffer()));
  let missingAudio = false;
  ffmpeg.on('log', ({ message }) => {
    if (message.includes("matches no streams")) missingAudio = true;
  });
  const exitCode = await ffmpeg.exec([
    '-i', 'input', '-map', '0:a:0', '-vn', '-map_metadata', '-1',
    '-codec:a', 'libmp3lame', '-b:a', `${bitrate}k`, 'output.mp3',
  ], 300_000);
  if (exitCode !== 0) {
    throw new Error(missingAudio
      ? 'El video no contiene una pista de audio.'
      : 'No se pudo convertir el archivo. Prueba con otro video o con un clip más corto.');
  }
  const data = await ffmpeg.readFile('output.mp3');
  if (typeof data === 'string' || data.byteLength === 0) {
    throw new Error('El conversor no generó audio. Prueba con otro archivo.');
  }
  return new Blob([new Uint8Array(data)], { type: 'audio/mpeg' });
}
