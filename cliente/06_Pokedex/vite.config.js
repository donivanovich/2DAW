import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const DEFAULT_SITE_URL = 'https://pokedex.donivanovich.dev'

function normalizeOrigin(rawUrl) {
  if (!rawUrl) return ''
  const trimmed = rawUrl.trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

function absoluteSocialMetaPlugin(siteUrl) {
  return {
    name: 'absolute-social-meta',
    transformIndexHtml(html) {
      if (!siteUrl || siteUrl === DEFAULT_SITE_URL) return html
      return html.replaceAll(DEFAULT_SITE_URL, siteUrl)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl =
    normalizeOrigin(env.VITE_SITE_URL || process.env.VITE_SITE_URL) ||
    DEFAULT_SITE_URL

  return {
    plugins: [react(), absoluteSocialMetaPlugin(siteUrl)],
  }
})
