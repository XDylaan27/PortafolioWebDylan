'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { FFmpeg } from '@ffmpeg/ffmpeg';
import { ArrowUpRight, AudioLines, Download, FileVideo, Link2, ShieldCheck } from 'lucide-react';
import { convertToMp3, isYouTubeVideo, MAX_FILE_BYTES } from './media';

const qualities = [
  { bitrate: 128, label: 'Ligera' },
  { bitrate: 192, label: 'Equilibrada' },
  { bitrate: 320, label: 'Alta' },
];

const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-5 font-semibold text-neutral-950 transition hover:bg-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-50';

export default function Converter() {
  const [url, setUrl] = useState('');
  const [linkStatus, setLinkStatus] = useState<'invalid' | 'valid'>();
  const [file, setFile] = useState<File>();
  const [bitrate, setBitrate] = useState(192);
  const [phase, setPhase] = useState<'loading' | 'converting'>();
  const [progress, setProgress] = useState<number>();
  const [error, setError] = useState('');
  const [download, setDownload] = useState<{ href: string; name: string }>();
  const active = useRef<AbortController | null>(null);
  const worker = useRef<FFmpeg | null>(null);

  useEffect(() => {
    return () => {
      active.current?.abort();
      worker.current?.terminate();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (download) URL.revokeObjectURL(download.href);
    };
  }, [download]);

  function checkLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLinkStatus(isYouTubeVideo(url.trim()) ? 'valid' : 'invalid');
  }

  async function convert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || active.current) return;

    const controller = new AbortController();
    active.current = controller;
    setDownload(undefined);
    setError('');
    setProgress(undefined);
    setPhase('loading');

    try {
      const { FFmpeg } = await import('@ffmpeg/ffmpeg');
      if (controller.signal.aborted) return;
      const ffmpeg = new FFmpeg();
      worker.current = ffmpeg;
      ffmpeg.on('progress', ({ progress }) => {
        if (Number.isFinite(progress) && progress > 0) {
          setProgress(previous => Math.max(previous ?? 0, Math.min(99, Math.round(progress * 100))));
        }
      });
      const blob = await convertToMp3(ffmpeg, file, bitrate, () => setPhase('converting'));
      if (controller.signal.aborted) return;
      const name = file.name.replace(/\.[^.]+$/, '') || 'audio';
      setDownload({ href: URL.createObjectURL(blob), name: `${name}.mp3` });
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure instanceof Error && /^(No se pudo|El video|El conversor)/.test(failure.message)
          ? failure.message
          : 'La conversión se interrumpió. Prueba con un archivo más pequeño o en otro navegador.');
      }
    } finally {
      worker.current?.terminate();
      worker.current = null;
      active.current = null;
      if (!controller.signal.aborted) setPhase(undefined);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-20">
      <header className="mb-9 max-w-2xl">
        <div className="mb-5 inline-flex rounded-2xl border border-cyan-300/20 bg-cyan-300/10 p-3 text-cyan-300">
          <AudioLines aria-hidden="true" className="size-7" />
        </div>
        <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl">Conversor a MP3</h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-neutral-400 sm:text-lg">
          Extrae el audio de tus videos. Gratis, sin anuncios y desde tu navegador.
        </p>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-labelledby="file-title" className="rounded-3xl border border-neutral-800 bg-neutral-900/45 p-5 sm:p-8">
          <h2 id="file-title" className="text-xl font-semibold text-white">Convertir un archivo</h2>
          <form onSubmit={convert} className="mt-5 space-y-6">
            <fieldset disabled={!!phase} className="min-w-0 space-y-6">
              <label className="relative flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-neutral-700 bg-neutral-950 p-5 text-center hover:border-cyan-300 focus-within:border-cyan-300">
                <FileVideo aria-hidden="true" className="size-6 text-cyan-300" />
                <span className="max-w-full break-all font-medium text-white">{file?.name ?? 'Seleccionar un video'}</span>
                <span className="text-sm text-neutral-400">MP4, MOV, WebM, MKV o AVI · Hasta 100 MiB</span>
                <input
                  type="file"
                  aria-label="Seleccionar un video"
                  accept="video/*,.mp4,.mov,.webm,.mkv,.avi"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-wait"
                  onChange={event => {
                    const selected = event.target.files?.[0];
                    if (!selected) return;
                    event.target.value = '';
                    setDownload(undefined);
                    setError('');
                    setFile(undefined);
                    if (!selected.size || selected.size > MAX_FILE_BYTES) {
                      setError(selected.size ? 'El archivo supera el límite de 100 MiB.' : 'El archivo está vacío.');
                      return;
                    }
                    setFile(selected);
                  }}
                />
              </label>

              <fieldset>
                <legend className="mb-3 text-sm font-medium text-white">Calidad de salida</legend>
                <div className="grid grid-cols-3 gap-2">
                  {qualities.map(option => (
                    <label key={option.bitrate} className="relative flex min-w-0 cursor-pointer flex-col rounded-xl border border-neutral-800 p-2 text-center has-checked:border-cyan-300/60 has-checked:bg-cyan-300/10 has-focus-visible:outline-2 has-focus-visible:outline-cyan-300 sm:p-3">
                      <input
                        className="sr-only"
                        type="radio"
                        name="bitrate"
                        checked={bitrate === option.bitrate}
                        onChange={() => {
                          setBitrate(option.bitrate);
                          setDownload(undefined);
                        }}
                      />
                      <span className="text-sm font-semibold text-white">{option.bitrate} kbps</span>
                      <span className="mt-1 text-xs text-neutral-400">{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </fieldset>

            {phase && (
              <div className="space-y-2 text-sm text-neutral-300">
                <p role="status">{phase === 'loading' ? 'Cargando FFmpeg…' : 'Convirtiendo el audio…'}</p>
                <progress aria-label="Progreso aproximado de conversión" max={100} value={progress} className="block h-2 w-full accent-cyan-300" />
              </div>
            )}
            {error && <p role="alert" className="rounded-xl bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}

            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={!file || !!phase} className={primary}>
                <AudioLines aria-hidden="true" className="size-4" />
                Convertir a MP3
              </button>
              {download && (
                <a download={download.name} href={download.href} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-cyan-300/50 px-4 font-semibold text-cyan-200 hover:bg-cyan-300/10">
                  <Download aria-hidden="true" className="size-4" />
                  Descargar MP3
                </a>
              )}
            </div>
            {download && <p role="status" className="break-all text-sm text-neutral-300">Listo para descargar: {download.name}</p>}
          </form>

          <p className="mt-6 flex items-start gap-2 border-t border-neutral-800 pt-5 text-sm text-neutral-400">
            <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-cyan-300" />
            El archivo se procesa en tu dispositivo. Usa videos propios o archivos que tengas permiso para convertir.
          </p>
        </section>

        <section aria-labelledby="youtube-title" className="rounded-3xl border border-neutral-800 bg-neutral-900/45 p-5 sm:p-8">
          <Link2 aria-hidden="true" className="mb-3 size-5 text-cyan-300" />
          <h2 id="youtube-title" className="text-xl font-semibold text-white">¿Tu video está en YouTube?</h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-400">
            El enlace sirve para orientarte. Para convertir, selecciona el archivo original o exporta tu video desde YouTube Studio.
          </p>
          <form onSubmit={checkLink} className="mt-5 space-y-3" noValidate>
            <label htmlFor="youtube-url" className="block text-sm font-medium text-white">URL del video</label>
            <input
              id="youtube-url"
              type="url"
              value={url}
              aria-invalid={linkStatus === 'invalid'}
              aria-describedby={linkStatus ? 'youtube-result' : undefined}
              onChange={event => {
                setUrl(event.target.value);
                setLinkStatus(undefined);
              }}
              placeholder="https://www.youtube.com/watch?v=..."
              className="min-h-12 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 text-sm text-white placeholder:text-neutral-500 focus:border-cyan-300 focus:outline-none"
            />
            <button type="submit" className="min-h-11 rounded-xl border border-neutral-700 px-4 text-sm font-medium text-white hover:border-cyan-300">Revisar enlace</button>
            {linkStatus && (
              <p id="youtube-result" role={linkStatus === 'invalid' ? 'alert' : 'status'} className={linkStatus === 'invalid' ? 'text-sm text-red-200' : 'text-sm text-cyan-200'}>
                {linkStatus === 'invalid'
                  ? 'Pega una URL válida de un video, Short o directo de YouTube.'
                  : 'El formato del enlace es válido. Si subiste el video, abre YouTube Studio y ve a Contenido. En el menú del video, elige Descargar. Luego selecciona el MP4 en el conversor.'}
              </p>
            )}
          </form>
          <a href="https://studio.youtube.com/" target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-cyan-200 hover:underline">
            Abrir YouTube Studio <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
          <p className="mt-5 border-t border-neutral-800 pt-4 text-sm leading-relaxed text-neutral-400">
            YouTube restringe las descargas a los métodos autorizados. Consulta sus{' '}
            <a href="https://www.youtube.com/t/terms?hl=es" target="_blank" rel="noreferrer" className="text-cyan-200 underline underline-offset-2">términos del servicio</a>.
          </p>
        </section>
      </div>
    </div>
  );
}
