import type { MetadataRoute } from 'next'

const PWA_ICONS_BASE = '/brand/pwa'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PC&Peripherals',
    short_name: 'PC&Peripherals',
    description: '专业的电脑硬件与周边选购与装机指南',
    start_url: '/',
    display: 'standalone',
    background_color: '#0B1220',
    theme_color: '#22D3EE',
    icons: [
      {
        src: `${PWA_ICONS_BASE}/icon-192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${PWA_ICONS_BASE}/icon-512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${PWA_ICONS_BASE}/icon-192-maskable.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: `${PWA_ICONS_BASE}/icon-512-maskable.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
