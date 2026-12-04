import type { Metadata } from 'next';
import Converter from './converter';

export const metadata: Metadata = {
  title: 'Conversor a MP3',
  description: 'Extrae el audio de tus videos con FFmpeg en el navegador, sin anuncios.',
};

export default function Page() {
  return <Converter />;
}
