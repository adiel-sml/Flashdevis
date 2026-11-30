import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Appli installable sur l'écran d'accueil (téléphone, tablette, ordinateur) ; une nouvelle version s'installe toute seule
import { readFileSync, writeFileSync } from 'node:fs'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

// Version affichée dans Profil : celle de package.json (à augmenter à chaque mise en ligne) et la date de construction
// Numéro de construction, unique à chaque mise en ligne : l'appli le compare à /version.json pour se mettre à jour toute seule
const build = `${version}-${Date.now().toString(36)}`

export default defineConfig({
  // En production, aucun message de console dans l'appli (le détail des erreurs n'apparaît qu'en développement)
  esbuild: process.argv.includes('build') ? { drop: ['console', 'debugger'] } : {},
  define: { __BUILD__: JSON.stringify(build), __VERSION__: JSON.stringify(version), __DATE_VERSION__: JSON.stringify(new Date().toISOString().slice(0, 10)) },
  plugins: [
    react(),
    { name: 'version-json', apply: 'build', closeBundle() { writeFileSync('dist/version.json', JSON.stringify({ build, version })) } },
    VitePWA({
      registerType: 'prompt',   // la mise à jour est chargée par src/lib/maj.ts, jamais pendant une saisie
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'FlashDevis',
        short_name: 'FlashDevis',
        description: 'Dictez votre devis sur le chantier, votre client signe sur son téléphone.',
        lang: 'fr',
        start_url: '/app',
        scope: '/',
        display: 'standalone',
        // Android et ordinateur (Chrome, Edge) : un lien vers flashdevis.opsvera.fr s'ouvre dans l'appli installée plutôt que dans le navigateur
        ...({ handle_links: 'preferred', launch_handler: { client_mode: ['focus-existing', 'auto'] } } as Record<string, unknown>),
        orientation: 'portrait',
        background_color: '#f5f3ee',
        theme_color: '#f5f3ee',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//],   // les fonctions serveur ne passent jamais par le cache
        importScripts: ['push-sw.js'],   // affichage des notifications push
      },
    }),
  ],
})
