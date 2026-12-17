import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // PWA: deixa o site "instalável" no celular e guarda os arquivos para abrir sem internet
    VitePWA({
      registerType: 'autoUpdate', // quando publicar versão nova, o app se atualiza sozinho
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'AGRODEMANDA – Santa Cruz do Capibaribe',
        short_name: 'AGRODEMANDA',
        description: 'A demanda da comunidade na palma da mão. Registre e acompanhe pedidos à Secretaria de Agricultura.',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone', // abre em tela cheia, sem a barra do navegador
        background_color: '#fdf8f3',
        theme_color: '#166534',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            // Listas públicas usadas no formulário (comunidades, serviços, associações):
            // tenta a internet primeiro; sem sinal, usa a última cópia guardada
            urlPattern: ({ url }) =>
              url.hostname.endsWith('.supabase.co') && /\/rest\/v1\/(comunidades|tipos_servico|associacoes)/.test(url.pathname),
            handler: 'NetworkFirst',
            options: { cacheName: 'catalogos', networkTimeoutSeconds: 5, expiration: { maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
          {
            // Pedaços do mapa já vistos ficam guardados para aparecer sem internet
            urlPattern: ({ url }) => url.hostname.endsWith('tile.openstreetmap.org'),
            handler: 'CacheFirst',
            options: { cacheName: 'mapa', expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
        ],
      },
    }),
  ],
})
