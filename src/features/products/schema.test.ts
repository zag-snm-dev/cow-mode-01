import { PRICE_YEN_MAX } from '@/shared/constants'
import { usdToYen } from '@/shared/money'
import { PRODUCTS } from '@/test/fixtures'
import { MAX_PRODUCT_PRICE_USD, productSchema, productsResponseSchema } from './schema'

const PRODUCT = PRODUCTS[0]

describe('productSchema', () => {
  it('正常な商品を受け付ける', () => {
    expect(productSchema.safeParse(PRODUCT).success).toBe(true)
  })

  it('使う4項目だけを残し、ほかの項目は捨てる', () => {
    const parsed = productSchema.parse({ ...PRODUCT, brand: 'x', reviews: [{ rating: 5 }] })

    expect(Object.keys(parsed).sort()).toEqual(['id', 'price', 'thumbnail', 'title'])
  })

  it('画像の URL は、https だけ受け付ける', () => {
    expect(
      productSchema.safeParse({ ...PRODUCT, thumbnail: 'http://cdn.dummyjson.com/a.webp' }).success,
    ).toBe(false)
    expect(productSchema.safeParse({ ...PRODUCT, thumbnail: 'javascript:alert(1)' }).success).toBe(
      false,
    )
    expect(productSchema.safeParse({ ...PRODUCT, thumbnail: '' }).success).toBe(false)
  })

  it('商品名は、1〜200字', () => {
    expect(productSchema.safeParse({ ...PRODUCT, title: 'a'.repeat(200) }).success).toBe(true)
    expect(productSchema.safeParse({ ...PRODUCT, title: '' }).success).toBe(false)
    expect(productSchema.safeParse({ ...PRODUCT, title: 'a'.repeat(201) }).success).toBe(false)
  })

  it('価格は、0 以上で、上限まで', () => {
    expect(productSchema.safeParse({ ...PRODUCT, price: 0 }).success).toBe(true)
    expect(productSchema.safeParse({ ...PRODUCT, price: MAX_PRODUCT_PRICE_USD }).success).toBe(true)
    expect(productSchema.safeParse({ ...PRODUCT, price: -0.01 }).success).toBe(false)
    expect(productSchema.safeParse({ ...PRODUCT, price: MAX_PRODUCT_PRICE_USD + 1 }).success).toBe(
      false,
    )
  })

  it('価格の上限でも、円にすると、カートの価格の上限に収まる', () => {
    expect(usdToYen(MAX_PRODUCT_PRICE_USD)).toBeLessThanOrEqual(PRICE_YEN_MAX)
    expect(usdToYen(MAX_PRODUCT_PRICE_USD + 1)).toBeGreaterThan(PRICE_YEN_MAX)
  })

  it.each([
    ['id が小数', { id: 1.5 }],
    ['id が文字列', { id: '1' }],
    ['価格が文字列', { price: '9.99' }],
    ['価格が null', { price: null }],
    ['商品名が数値', { title: 1 }],
  ])('%s は受け付けない', (_label, patch) => {
    expect(productSchema.safeParse({ ...PRODUCT, ...patch }).success).toBe(false)
  })

  it.each(['id', 'title', 'price', 'thumbnail'])('%s がなければ、受け付けない', (key) => {
    const rest = { ...PRODUCT }
    delete rest[key as keyof typeof PRODUCT]

    expect(productSchema.safeParse(rest).success).toBe(false)
  })
})

describe('productsResponseSchema', () => {
  const response = { products: PRODUCTS.slice(0, 5), total: 12, skip: 0, limit: 5 }

  it('正常な応答を受け付ける', () => {
    expect(productsResponseSchema.safeParse(response).success).toBe(true)
  })

  it('商品が 0 件でも、受け付ける(最後のページの先)', () => {
    expect(productsResponseSchema.safeParse({ ...response, products: [], skip: 12 }).success).toBe(
      true,
    )
  })

  it('商品が 1 件でも不正なら、応答全体を受け付けない', () => {
    const broken = [
      ...response.products.slice(0, 4),
      { ...PRODUCT, thumbnail: 'http://x.com/a.png' },
    ]

    expect(productsResponseSchema.safeParse({ ...response, products: broken }).success).toBe(false)
  })

  it.each(['products', 'total', 'skip', 'limit'])('%s がなければ、受け付けない', (key) => {
    const rest = { ...response }
    delete rest[key as keyof typeof response]

    expect(productsResponseSchema.safeParse(rest).success).toBe(false)
  })

  it('products が配列でなければ、受け付けない', () => {
    expect(productsResponseSchema.safeParse({ ...response, products: 'x' }).success).toBe(false)
  })

  it('total・skip が負の数なら、受け付けない', () => {
    expect(productsResponseSchema.safeParse({ ...response, total: -1 }).success).toBe(false)
    expect(productsResponseSchema.safeParse({ ...response, skip: -1 }).success).toBe(false)
  })
})
