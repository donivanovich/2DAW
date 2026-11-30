export const SITE_NAME = 'NBA Hub'
export const DEFAULT_SITE_URL = 'https://nbahub.donivanovich.dev'
export const DEFAULT_TITLE = 'NBA Hub — 30 Teams · Their Stars · Their Numbers'
export const DEFAULT_DESCRIPTION =
  'Explore all 30 NBA teams across seasons 25-26 and 26-27, browse rosters, analyze player stats and shooting splits, and build your Dream Five.'
export const DEFAULT_OG_IMAGE = '/og-image.jpg'
export const DEFAULT_OG_IMAGE_ALT =
  'NBA Hub — 30 teams, their stars, their numbers, and Build Your Dream Five'

interface SeoHeadOptions {
  title?: string
  description?: string
  path?: string
  image?: string
  imageAlt?: string
  type?: 'website' | 'profile'
}

type MetaEntry =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string }

type LinkEntry = {
  rel: string
  href: string
}

function normalizeOrigin(rawUrl: string | undefined): string {
  if (!rawUrl) return ''
  const trimmed = rawUrl.trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

export function getSiteUrl(): string {
  const raw = import.meta.env.VITE_SITE_URL
  return (
    normalizeOrigin(typeof raw === 'string' ? raw : undefined) ||
    DEFAULT_SITE_URL
  )
}

export function toAbsoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const siteUrl = getSiteUrl()
  return siteUrl ? `${siteUrl}${normalizedPath}` : normalizedPath
}

export function buildSeoHead({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  path,
  image = DEFAULT_OG_IMAGE,
  imageAlt = DEFAULT_OG_IMAGE_ALT,
  type = 'website',
}: SeoHeadOptions = {}): { meta: MetaEntry[]; links: LinkEntry[] } {
  const siteUrl = getSiteUrl()
  const imageUrl = toAbsoluteUrl(image)
  const isDefaultBanner = image === DEFAULT_OG_IMAGE
  const imageMime = image.toLowerCase().endsWith('.png')
    ? 'image/png'
    : 'image/jpeg'
  const normalizedPath = path
    ? path.startsWith('/')
      ? path
      : `/${path}`
    : ''
  const canonicalUrl = siteUrl && normalizedPath ? `${siteUrl}${normalizedPath}` : ''

  const meta: MetaEntry[] = [
    { title },
    { name: 'description', content: description },
    { property: 'og:type', content: type },
    { property: 'og:locale', content: 'en_US' },
    { property: 'og:site_name', content: SITE_NAME },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:image', content: imageUrl },
    { property: 'og:image:secure_url', content: imageUrl },
    { property: 'og:image:type', content: imageMime },
    ...(isDefaultBanner
      ? [
          { property: 'og:image:width', content: '1200' },
          { property: 'og:image:height', content: '630' },
        ]
      : []),
    { property: 'og:image:alt', content: imageAlt },
    ...(canonicalUrl ? [{ property: 'og:url', content: canonicalUrl }] : []),
    { name: 'twitter:card', content: 'summary_large_image' },
    ...(canonicalUrl ? [{ name: 'twitter:url', content: canonicalUrl }] : []),
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: imageUrl },
    { name: 'twitter:image:alt', content: imageAlt },
  ]

  const links: LinkEntry[] = canonicalUrl
    ? [{ rel: 'canonical', href: canonicalUrl }]
    : []

  return { meta, links }
}
