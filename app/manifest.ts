import type { MetadataRoute } from 'next';

// Permite instalar o Life Control na tela inicial do celular, abrindo em tela cheia.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Life Control',
    short_name: 'Life Control',
    description: 'Central de comando pessoal, financeira e profissional.',
    lang: 'pt-BR',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0a0a0b',
    theme_color: '#0a0a0b',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
