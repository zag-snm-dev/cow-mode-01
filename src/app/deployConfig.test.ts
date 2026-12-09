/// <reference types="node" />
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { z } from 'zod'

const ROOT = process.cwd()

function readText(path: string): string {
  return readFileSync(resolve(ROOT, path), 'utf-8')
}

const vercelSchema = z.object({
  rewrites: z.array(z.object({ source: z.string(), destination: z.string() })),
  headers: z.array(
    z.object({
      source: z.string(),
      headers: z.array(z.object({ key: z.string(), value: z.string() })),
    }),
  ),
})
const config = vercelSchema.parse(JSON.parse(readText('vercel.json')))

/** 今、出しているCSPのヘッダー名。本物に切り替えるときは 'Content-Security-Policy' にする */
const CSP_HEADER = 'Content-Security-Policy-Report-Only' as const
const OTHER_CSP_HEADER =
  CSP_HEADER === 'Content-Security-Policy-Report-Only'
    ? 'Content-Security-Policy'
    : 'Content-Security-Policy-Report-Only'

const IMAGE_HOST = 'https://cdn.dummyjson.com'
const API_HOST = 'https://dummyjson.com'

function globalHeaders(): Record<string, string> {
  const rule = config.headers.find((item) => item.source === '/(.*)')
  if (!rule) throw new Error('vercel.json に、全パス(/(.*))のヘッダーがありません')
  return Object.fromEntries(rule.headers.map((header) => [header.key, header.value]))
}

function parseCsp(value: string): Map<string, string[]> {
  const directives = new Map<string, string[]>()
  for (const part of value.split(';')) {
    const [name, ...sources] = part.trim().split(/\s+/)
    if (name) directives.set(name, sources)
  }
  return directives
}

describe('vercel.json の rewrite', () => {
  const rewrite = config.rewrites.find((item) => item.destination === '/index.html')
  const matches = (path: string) => new RegExp(`^${rewrite?.source ?? '(?!)'}$`).test(path)

  it('index.html を返す設定がある', () => {
    expect(rewrite).toBeDefined()
  })

  it.each(['/', '/shop', '/cart', '/complete', '/mypage', '/unknown/deep'])(
    '%s は、index.html に向ける',
    (path) => {
      expect(matches(path)).toBe(true)
    },
  )

  it.each([
    '/favicon-32.png',
    '/og-image.png',
    '/site.webmanifest',
    '/assets/index-abc123.js',
    '/nope.png',
  ])('ファイルのパス %s は、向けない(HTMLを返さない)', (path) => {
    expect(matches(path)).toBe(false)
  })
})

describe('セキュリティヘッダー', () => {
  it('CSPは、Report-Only か本物のどちらか1つだけを出す', () => {
    const headers = globalHeaders()
    expect(headers[CSP_HEADER]).toBeDefined()
    expect(headers[OTHER_CSP_HEADER]).toBeUndefined()
  })

  it('その他のヘッダーが、そろっている', () => {
    const headers = globalHeaders()
    expect(headers['X-Content-Type-Options']).toBe('nosniff')
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    expect(headers['X-Frame-Options']).toBe('DENY')
  })

  it.each(['camera=()', 'microphone=()', 'geolocation=()'])(
    'Permissions-Policy は、%s を含む',
    (item) => {
      expect(globalHeaders()['Permissions-Policy']).toContain(item)
    },
  )
})

describe('CSP', () => {
  const csp = parseCsp(globalHeaders()[CSP_HEADER] ?? '')

  it.each<[string, string[]]>([
    ['default-src', ["'self'"]],
    ['script-src', ["'self'"]],
    ['style-src', ["'self'"]],
    ['connect-src', ["'self'", API_HOST]],
    ['object-src', ["'none'"]],
    ['base-uri', ["'self'"]],
    ['form-action', ["'self'"]],
    ['frame-ancestors', ["'none'"]],
  ])('%s', (name, sources) => {
    expect(csp.get(name)).toEqual(sources)
  })

  it('img-src は、自分と画像の配信元だけ(data: は、警告が出たときだけ足してよい)', () => {
    const sources = csp.get('img-src') ?? []
    expect(sources).toContain("'self'")
    expect(sources).toContain(IMAGE_HOST)
    for (const source of sources) {
      expect(["'self'", IMAGE_HOST, 'data:']).toContain(source)
    }
  })

  it('eval・ワイルドカード・blob: は、許可しない', () => {
    for (const sources of csp.values()) {
      expect(sources).not.toContain("'unsafe-eval'")
      expect(sources).not.toContain('*')
      expect(sources).not.toContain('blob:')
    }
  })

  it('script-src は、インラインのスクリプトを許可しない', () => {
    expect(csp.get('script-src')).not.toContain("'unsafe-inline'")
  })
})

describe('public のファイル', () => {
  it('必要なファイルだけがある(テンプレートの画像などが、残っていない)', () => {
    const files = readdirSync(resolve(ROOT, 'public'))
      .filter((name) => !name.startsWith('.'))
      .sort()
    expect(files).toEqual([
      'apple-touch-icon.png',
      'favicon-32.png',
      'icon-192.png',
      'icon-512.png',
      'og-image.png',
      'site.webmanifest',
    ])
  })

  it('manifest のアイコンが、実在する', () => {
    const manifest = z
      .object({ icons: z.array(z.object({ src: z.string() })) })
      .parse(JSON.parse(readText('public/site.webmanifest')))
    for (const icon of manifest.icons) {
      expect(existsSync(resolve(ROOT, 'public', icon.src.replace(/^\//, '')))).toBe(true)
    }
  })
})

describe('index.html', () => {
  const doc = new DOMParser().parseFromString(readText('index.html'), 'text/html')
  const content = (selector: string) => doc.head.querySelector(selector)?.getAttribute('content')

  it('基本のタグ', () => {
    expect(doc.documentElement.lang).toBe('ja')
    expect(doc.title).toBe('COW MODE')
    expect(content('meta[name="description"]')).toBeTruthy()
    expect(content('meta[name="theme-color"]')).toBe('#00111f')
    expect(content('meta[name="color-scheme"]')).toBe('dark')
  })

  it('拡大を禁止していない', () => {
    expect(content('meta[name="viewport"]')).not.toMatch(/user-scalable|maximum-scale/)
  })

  it('favicon・apple-touch-icon・manifest の参照先が、public に実在する', () => {
    const links = [...doc.head.querySelectorAll('link[href^="/"]')]
    expect(links.length).toBeGreaterThanOrEqual(3)
    for (const link of links) {
      const href = link.getAttribute('href') ?? ''
      expect(existsSync(resolve(ROOT, 'public', href.slice(1))), href).toBe(true)
    }
  })

  it('OGPの基本タグ', () => {
    expect(content('meta[property="og:type"]')).toBe('website')
    expect(content('meta[property="og:site_name"]')).toBe('COW MODE')
    expect(content('meta[property="og:title"]')).toBeTruthy()
    expect(content('meta[property="og:description"]')).toBeTruthy()
    expect(content('meta[property="og:locale"]')).toBe('ja_JP')
    expect(content('meta[name="twitter:card"]')).toBe('summary_large_image')
  })

  it('OGPの画像とURLは、本番のURL(https の絶対URL)で、そろっている', () => {
    const ogUrl = new URL(content('meta[property="og:url"]') ?? '')
    expect(ogUrl.protocol).toBe('https:')
    expect(ogUrl.hostname).not.toBe('localhost')

    const ogImage = content('meta[property="og:image"]')
    expect(ogImage).toBe(`${ogUrl.origin}/og-image.png`)
    expect(content('meta[name="twitter:image"]')).toBe(ogImage)
    expect(content('meta[property="og:image:width"]')).toBe('1200')
    expect(content('meta[property="og:image:height"]')).toBe('630')
    expect(content('meta[property="og:image:alt"]')).toBeTruthy()
  })
})
