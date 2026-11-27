import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

const DEFAULT_SITE_URL = 'https://nbahub.donivanovich.dev'

function normalizeOrigin(rawUrl: string | undefined): string {
  if (!rawUrl) return ''
  const trimmed = rawUrl.trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

function resolveSiteUrl(env: Record<string, string>): string {
  return (
    normalizeOrigin(env.VITE_SITE_URL || process.env.VITE_SITE_URL) ||
    DEFAULT_SITE_URL
  )
}

const config = defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl = resolveSiteUrl(env)

  return {
    resolve: { tsconfigPaths: true },
    define: {
      'import.meta.env.VITE_SITE_URL': JSON.stringify(siteUrl),
    },
    plugins: [
      devtools(),
      nitro({ rollupConfig: { external: [/^@sentry\//] } }),
      tailwindcss(),
      tanstackStart(),
      viteReact(),
    ],
  }
})

export default config
