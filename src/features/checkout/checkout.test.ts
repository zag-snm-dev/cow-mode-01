import { PRICE_YEN_MAX, QUANTITY_MAX } from '@/shared/constants'
import { calcSubtotal } from '@/shared/money'
import {
  createInitialAppData,
  orderSchema,
  type AppData,
  type CartItem,
  type Order,
} from '@/shared/storage/schema'
import { load } from '@/shared/storage/storage'
import { SAMPLE_CARD, SAMPLE_ORDER } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { completeCheckout, createOrder } from './checkout'
import { CheckoutError } from './errors'

const NAME = 'app:main'
const ID = '11111111-1111-4111-8111-111111111111'
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

function line(productId: number, quantity = 1, priceYen = 1000): CartItem {
  return {
    productId,
    name: `商品${productId}`,
    priceYen,
    quantity,
    imageUrl: `https://cdn.dummyjson.com/${productId}.webp`,
  }
}

function givenData(patch: Partial<AppData>) {
  otherTab.write(NAME, { ...createInitialAppData(), ...patch })
}

function readSaved(): AppData {
  return JSON.parse(localStorage.getItem(NAME) ?? 'null')
}

function catchError(fn: () => unknown): unknown {
  try {
    fn()
  } catch (error) {
    return error
  }
  return undefined
}

describe('createOrder', () => {
  it('カートを、id・決済日時・合計つきの注文にする', () => {
    const cart = [line(1, 2, 1500), line(2, 2, 800)]

    const order = createOrder(cart, { id: ID, paidAt: 1_700_000_000_000 })

    expect(order).toEqual({
      id: ID,
      paidAt: 1_700_000_000_000,
      items: cart,
      totalYen: 4600,
    })
  })

  it('できあがった注文は、保存データのスキーマを満たす', () => {
    expect(orderSchema.safeParse(createOrder([line(1)], { id: ID, paidAt: 1 })).success).toBe(true)
  })

  it('商品の行は、複製する(あとでカートが変わっても、注文は変わらない)', () => {
    const cart = [line(1, 2)]

    const order = createOrder(cart, { id: ID, paidAt: 1 })
    cart[0].quantity = 99

    expect(order.items[0]).not.toBe(cart[0])
    expect(order.items[0].quantity).toBe(2)
  })

  it('価格の上限 × 数量の上限の行でも、合計を正確に出す', () => {
    const order = createOrder([line(1, QUANTITY_MAX, PRICE_YEN_MAX)], { id: ID, paidAt: 1 })

    expect(order.totalYen).toBe(calcSubtotal(order.items[0]))
    expect(Number.isSafeInteger(order.totalYen)).toBe(true)
  })

  it('カートが空なら、エラー', () => {
    const error = catchError(() => createOrder([], { id: ID, paidAt: 1 }))

    expect(error).toBeInstanceOf(CheckoutError)
    expect(error).toMatchObject({ code: 'empty-cart' })
  })
})

describe('completeCheckout', () => {
  describe('成功', () => {
    it('注文を履歴に足し、カートを空にして、その注文を返す', () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1, 2, 1500), line(2, 1, 800)] })

      const order = completeCheckout({ now: () => 99, createId: () => ID })

      expect(order).toMatchObject({ id: ID, paidAt: 99, totalYen: 3800 })
      const saved = readSaved()
      expect(saved.cart).toEqual([])
      expect(saved.history).toEqual([order])
    })

    it('保存は1回だけ(注文の保存とカートを空にする処理を、まとめて行う)', () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })
      load(NAME)
      const setItem = vi.spyOn(Storage.prototype, 'setItem')

      completeCheckout()

      const writes = setItem.mock.calls.filter(([key]) => key === NAME)
      expect(writes).toHaveLength(1)
      const written = JSON.parse(writes[0][1])
      expect(written.cart).toEqual([])
      expect(written.history).toHaveLength(1)
    })

    it('前の履歴を残し、新しい注文を、後ろに足す', () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)], history: [SAMPLE_ORDER] })

      const order = completeCheckout()

      expect(readSaved().history.map((entry: Order) => entry.id)).toEqual([
        SAMPLE_ORDER.id,
        order.id,
      ])
    })

    it('カードは、そのまま残す', () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })

      completeCheckout()

      expect(readSaved().card).toEqual(SAMPLE_CARD)
    })

    it('画面に反映されている内容(キャッシュ)も、更新する', () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })
      load(NAME)

      const order = completeCheckout()

      expect(load(NAME).cart).toEqual([])
      expect(load(NAME).history).toEqual([order])
    })

    it('通知が届く前の、他のタブのカートの変更も、含めて決済する(最新を読み直す)', () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })
      load(NAME)
      givenData({ card: SAMPLE_CARD, cart: [line(1), line(3, 4, 500)] })

      const order = completeCheckout()

      expect(order.items.map((item) => item.productId)).toEqual([1, 3])
      expect(order.totalYen).toBe(3000)
    })

    it('id と時刻は、指定がなければ、UUID と、いまの時刻', () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(1_700_000_000_000))
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })

      const order = completeCheckout()

      expect(order.id).toMatch(UUID_V4)
      expect(order.paidAt).toBe(1_700_000_000_000)
    })
  })

  describe('失敗(何も変わらない)', () => {
    it('カードがなければ、no-card', () => {
      givenData({ cart: [line(1)] })
      const before = localStorage.getItem(NAME)

      const error = catchError(() => completeCheckout())

      expect(error).toBeInstanceOf(CheckoutError)
      expect(error).toMatchObject({ code: 'no-card' })
      expect(localStorage.getItem(NAME)).toBe(before)
    })

    it('カートが空なら、empty-cart', () => {
      givenData({ card: SAMPLE_CARD, cart: [] })
      const before = localStorage.getItem(NAME)

      const error = catchError(() => completeCheckout())

      expect(error).toMatchObject({ code: 'empty-cart' })
      expect(localStorage.getItem(NAME)).toBe(before)
    })

    it('2回目の呼び出しは、empty-cart になり、注文は1件のまま', () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })

      completeCheckout()
      const error = catchError(() => completeCheckout())

      expect(error).toMatchObject({ code: 'empty-cart' })
      expect(readSaved().history).toHaveLength(1)
    })

    it('容量がいっぱいなら、quota になり、カートも履歴も、変わらない', () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)], history: [SAMPLE_ORDER] })
      load(NAME)
      const before = localStorage.getItem(NAME)
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError')
      })

      const error = catchError(() => completeCheckout())

      expect(error).toBeInstanceOf(CheckoutError)
      expect(error).toMatchObject({ code: 'quota' })
      expect(localStorage.getItem(NAME)).toBe(before)
      expect(load(NAME).cart).toEqual([line(1)])
      expect(load(NAME).history).toEqual([SAMPLE_ORDER])
    })

    it('想定外の失敗(不正な id)は、unknown になり、何も変わらない', () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })
      const before = localStorage.getItem(NAME)

      const error = catchError(() => completeCheckout({ createId: () => 'not-a-uuid' }))

      expect(error).toMatchObject({ code: 'unknown' })
      expect((error as CheckoutError).cause).toBeDefined()
      expect(localStorage.getItem(NAME)).toBe(before)
    })

    it('失敗のあと、空きができれば、もう一度、決済できる', () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })
      load(NAME)
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError')
      })
      expect(catchError(() => completeCheckout())).toBeInstanceOf(CheckoutError)

      vi.restoreAllMocks()
      const order = completeCheckout()

      expect(readSaved().history).toEqual([order])
      expect(readSaved().cart).toEqual([])
    })
  })
})
