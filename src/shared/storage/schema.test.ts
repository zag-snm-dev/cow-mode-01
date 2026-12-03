import type { ZodType } from 'zod'
import { PRICE_YEN_MAX } from '@/shared/constants'
import { SAMPLE_APP_DATA, SAMPLE_CARD, SAMPLE_CART_ITEM, SAMPLE_ORDER } from '@/test/fixtures'
import {
  type AppData,
  appDataSchema,
  cardSchema,
  cartItemSchema,
  createInitialAppData,
  httpsUrlSchema,
  orderSchema,
} from './schema'

function isValid(schema: ZodType, value: unknown): boolean {
  return schema.safeParse(value).success
}

describe('httpsUrlSchema', () => {
  it('https の URL を受け付ける', () => {
    expect(isValid(httpsUrlSchema, 'https://cdn.dummyjson.com/a.webp')).toBe(true)
  })

  it.each([
    ['http', 'http://cdn.dummyjson.com/a.webp'],
    ['javascript:', 'javascript:alert(1)'],
    ['data:', 'data:image/png;base64,AAAA'],
    ['URL ではない文字列', 'not a url'],
    ['空文字', ''],
  ])('%s は受け付けない', (_label, value) => {
    expect(isValid(httpsUrlSchema, value)).toBe(false)
  })
})

describe('cardSchema', () => {
  it('正常なカードを受け付ける', () => {
    expect(isValid(cardSchema, SAMPLE_CARD)).toBe(true)
  })

  it('名前は 1〜10 文字', () => {
    expect(isValid(cardSchema, { ...SAMPLE_CARD, name: 'あ' })).toBe(true)
    expect(isValid(cardSchema, { ...SAMPLE_CARD, name: 'あ'.repeat(10) })).toBe(true)
    expect(isValid(cardSchema, { ...SAMPLE_CARD, name: '' })).toBe(false)
    expect(isValid(cardSchema, { ...SAMPLE_CARD, name: 'あ'.repeat(11) })).toBe(false)
  })

  it('絵文字は、1つを 1 文字と数える', () => {
    expect(isValid(cardSchema, { ...SAMPLE_CARD, name: '🐮'.repeat(10) })).toBe(true)
    expect(isValid(cardSchema, { ...SAMPLE_CARD, name: '🐮'.repeat(11) })).toBe(false)
  })

  it.each([
    ['桁が足りない', '1234-1234567-12345'],
    ['ハイフンがない', '12345123456712345'],
    ['数字ではない', 'abcde-abcdefg-abcde'],
  ])('番号が不正(%s)なら受け付けない', (_label, number) => {
    expect(isValid(cardSchema, { ...SAMPLE_CARD, number })).toBe(false)
  })

  it('作成時刻は、0 以上の整数', () => {
    expect(isValid(cardSchema, { ...SAMPLE_CARD, createdAt: -1 })).toBe(false)
    expect(isValid(cardSchema, { ...SAMPLE_CARD, createdAt: 1.5 })).toBe(false)
  })
})

describe('cartItemSchema', () => {
  it('正常な商品を受け付ける', () => {
    expect(isValid(cartItemSchema, SAMPLE_CART_ITEM)).toBe(true)
  })

  it('価格は 0〜9,999,999,999 の整数', () => {
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, priceYen: 0 })).toBe(true)
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, priceYen: PRICE_YEN_MAX })).toBe(true)
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, priceYen: -1 })).toBe(false)
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, priceYen: PRICE_YEN_MAX + 1 })).toBe(
      false,
    )
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, priceYen: 99.5 })).toBe(false)
  })

  it('数量は 1〜99 の整数', () => {
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, quantity: 1 })).toBe(true)
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, quantity: 99 })).toBe(true)
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, quantity: 0 })).toBe(false)
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, quantity: 100 })).toBe(false)
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, quantity: 1.5 })).toBe(false)
  })

  it('商品名は 1〜200 文字', () => {
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, name: 'a'.repeat(200) })).toBe(true)
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, name: '' })).toBe(false)
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, name: 'a'.repeat(201) })).toBe(false)
  })

  it('画像の URL が https でなければ、受け付けない', () => {
    expect(
      isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, imageUrl: 'http://cdn.dummyjson.com/a.webp' }),
    ).toBe(false)
  })

  it('商品 ID が整数でなければ、受け付けない', () => {
    expect(isValid(cartItemSchema, { ...SAMPLE_CART_ITEM, productId: 1.5 })).toBe(false)
  })
})

describe('orderSchema', () => {
  it('正常な注文を受け付ける', () => {
    expect(isValid(orderSchema, SAMPLE_ORDER)).toBe(true)
  })

  it('商品が 1 件もなければ、受け付けない', () => {
    expect(isValid(orderSchema, { ...SAMPLE_ORDER, items: [] })).toBe(false)
  })

  it('id が UUID でなければ、受け付けない', () => {
    expect(isValid(orderSchema, { ...SAMPLE_ORDER, id: 'abc' })).toBe(false)
  })

  it('合計は、0 以上の整数', () => {
    expect(isValid(orderSchema, { ...SAMPLE_ORDER, totalYen: 0 })).toBe(true)
    expect(isValid(orderSchema, { ...SAMPLE_ORDER, totalYen: -1 })).toBe(false)
    expect(isValid(orderSchema, { ...SAMPLE_ORDER, totalYen: 1.5 })).toBe(false)
  })
})

describe('appDataSchema', () => {
  it('正常なデータを受け付ける', () => {
    expect(isValid(appDataSchema, SAMPLE_APP_DATA)).toBe(true)
  })

  it('初期値は、スキーマを満たす', () => {
    const initial = createInitialAppData()

    expect(initial).toEqual({ version: 1, card: null, cart: [], history: [] })
    expect(isValid(appDataSchema, initial)).toBe(true)
  })

  it('初期値は、呼ぶたびに別のオブジェクト', () => {
    expect(createInitialAppData()).not.toBe(createInitialAppData())
  })

  it('旧バージョン・未来のバージョンは、受け付けない', () => {
    expect(isValid(appDataSchema, { ...SAMPLE_APP_DATA, version: 0 })).toBe(false)
    expect(isValid(appDataSchema, { ...SAMPLE_APP_DATA, version: 2 })).toBe(false)
  })

  it('version がなければ、受け付けない', () => {
    const withoutVersion: Partial<AppData> = { ...SAMPLE_APP_DATA }
    delete withoutVersion.version

    expect(isValid(appDataSchema, withoutVersion)).toBe(false)
  })

  it('カートの中に不正な商品があれば、受け付けない', () => {
    const broken = { ...SAMPLE_APP_DATA, cart: [{ ...SAMPLE_CART_ITEM, quantity: 0 }] }

    expect(isValid(appDataSchema, broken)).toBe(false)
  })

  it('オブジェクトではない値は、受け付けない', () => {
    expect(isValid(appDataSchema, null)).toBe(false)
    expect(isValid(appDataSchema, 'text')).toBe(false)
    expect(isValid(appDataSchema, [])).toBe(false)
  })
})
