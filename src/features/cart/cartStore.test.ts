import { StorageQuotaError } from '@/shared/storage/errors'
import { createInitialAppData, type CartItem } from '@/shared/storage/schema'
import { load } from '@/shared/storage/storage'
import { SAMPLE_APP_DATA, SAMPLE_CARD, SAMPLE_ORDER } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import {
  addItem,
  addToCart,
  changeQuantity,
  removeFromCart,
  removeItem,
  setQuantity,
} from './cartStore'

const NAME = 'app:main'

function line(productId: number, quantity = 1, overrides: Partial<CartItem> = {}): CartItem {
  return {
    productId,
    name: `商品${productId}`,
    priceYen: 1000 + productId,
    quantity,
    imageUrl: `https://cdn.dummyjson.com/${productId}.webp`,
    ...overrides,
  }
}

function deepFreeze<T>(value: T): T {
  Object.freeze(value)
  for (const child of Object.values(value as object)) {
    if (typeof child === 'object' && child !== null) deepFreeze(child)
  }
  return value
}

function readSaved() {
  return JSON.parse(localStorage.getItem(NAME) ?? 'null')
}

function givenCart(cart: CartItem[]) {
  otherTab.write(NAME, { ...createInitialAppData(), card: SAMPLE_CARD, cart })
}

describe('addItem', () => {
  it('空のカートに、商品を足す', () => {
    expect(addItem([], line(1))).toEqual({ cart: [line(1)], limited: false })
  })

  it('別の商品は、末尾に足す', () => {
    const { cart } = addItem([line(1)], line(2))

    expect(cart.map((item) => item.productId)).toEqual([1, 2])
  })

  it('同じ商品は、行を増やさず、数量を増やす', () => {
    const { cart, limited } = addItem([line(1, 1)], line(1, 1))

    expect(cart).toEqual([line(1, 2)])
    expect(limited).toBe(false)
  })

  it('同じ商品の、名前・価格・画像は、最初のまま(あとから違う値で足しても)', () => {
    const later = line(1, 1, {
      name: '改名',
      priceYen: 9999,
      imageUrl: 'https://cdn.dummyjson.com/new.webp',
    })

    const { cart } = addItem([line(1, 1)], later)

    expect(cart).toEqual([line(1, 2)])
  })

  describe('数量の上限(99)', () => {
    it('99 ちょうどまでは、そのまま', () => {
      const { cart, limited } = addItem([line(1, 98)], line(1, 1))

      expect(cart[0].quantity).toBe(99)
      expect(limited).toBe(false)
    })

    it('99 を超えるときは、99 にそろえて、limited にする', () => {
      const { cart, limited } = addItem([line(1, 99)], line(1, 1))

      expect(cart[0].quantity).toBe(99)
      expect(limited).toBe(true)
    })

    it('大きく超えても、99 にそろえる', () => {
      const { cart, limited } = addItem([line(1, 90)], line(1, 20))

      expect(cart[0].quantity).toBe(99)
      expect(limited).toBe(true)
    })

    it('新しい商品でも、99 を超える数量は 99 にそろえる', () => {
      const { cart, limited } = addItem([], line(1, 100))

      expect(cart[0].quantity).toBe(99)
      expect(limited).toBe(true)
    })
  })

  it.each([0, -1, 1.5, NaN, Infinity])('数量 %s は、エラー', (quantity) => {
    expect(() => addItem([], line(1, quantity))).toThrow(RangeError)
  })

  it('元の配列と、その中の商品を、変えない', () => {
    const cart = deepFreeze([line(1, 2), line(2, 1)])

    expect(() => addItem(cart, line(1, 1))).not.toThrow()
    expect(() => addItem(cart, line(3, 1))).not.toThrow()
    expect(cart).toEqual([line(1, 2), line(2, 1)])
  })
})

describe('changeQuantity', () => {
  it('数量を、指定の値にする', () => {
    const { cart, limited } = changeQuantity([line(1, 2), line(2, 1)], 2, 7)

    expect(cart.map((item) => item.quantity)).toEqual([2, 7])
    expect(limited).toBe(false)
  })

  it('ほかの商品は、同じオブジェクトのまま', () => {
    const first = line(1, 2)

    const { cart } = changeQuantity([first, line(2, 1)], 2, 7)

    expect(cart[0]).toBe(first)
  })

  it('名前・価格・画像は、変えない', () => {
    const { cart } = changeQuantity([line(1, 2)], 1, 5)

    expect(cart[0]).toEqual(line(1, 5))
  })

  it('99 を超えるときは、99 にそろえて、limited にする', () => {
    const { cart, limited } = changeQuantity([line(1, 2)], 1, 150)

    expect(cart[0].quantity).toBe(99)
    expect(limited).toBe(true)
  })

  it('ない商品なら、何も変えない(limited にもしない)', () => {
    const cart = [line(1, 2)]

    expect(changeQuantity(cart, 9, 5)).toEqual({ cart, limited: false })
    expect(changeQuantity(cart, 9, 150).limited).toBe(false)
  })

  it.each([0, -1, 1.5, NaN, Infinity])('数量 %s は、エラー(0 にしたいときは、削除)', (quantity) => {
    expect(() => changeQuantity([line(1, 2)], 1, quantity)).toThrow(RangeError)
  })

  it('元の配列を、変えない', () => {
    const cart = deepFreeze([line(1, 2)])

    expect(() => changeQuantity(cart, 1, 5)).not.toThrow()
    expect(cart[0].quantity).toBe(2)
  })
})

describe('removeItem', () => {
  it('商品を取り除く', () => {
    expect(removeItem([line(1), line(2)], 1)).toEqual([line(2)])
  })

  it('ない商品なら、そのまま', () => {
    expect(removeItem([line(1)], 9)).toEqual([line(1)])
  })

  it('元の配列を、変えない', () => {
    const cart = deepFreeze([line(1), line(2)])

    expect(() => removeItem(cart, 1)).not.toThrow()
    expect(cart).toHaveLength(2)
  })
})

describe('addToCart(保存)', () => {
  it('カートに足して、保存する', () => {
    const result = addToCart(line(1))

    expect(result).toEqual({ limited: false })
    expect(load(NAME).cart).toEqual([line(1)])
    expect(readSaved().cart).toEqual([line(1)])
  })

  it('同じ商品は、数量を増やし、価格は最初のまま', () => {
    addToCart(line(1, 1, { priceYen: 100 }))

    addToCart(line(1, 1, { priceYen: 200 }))

    expect(readSaved().cart).toEqual([line(1, 2, { priceYen: 100 })])
  })

  it('99 を超えるときは、99 にそろえて、limited を返す', () => {
    givenCart([line(1, 99)])

    expect(addToCart(line(1))).toEqual({ limited: true })
    expect(readSaved().cart[0].quantity).toBe(99)
  })

  it('通知が届く前の、他のタブのカートを消さない', () => {
    load(NAME)
    givenCart([line(1)])

    addToCart(line(2))

    expect(readSaved().cart.map((item: CartItem) => item.productId)).toEqual([1, 2])
  })

  it('カードと履歴を、そのまま残す', () => {
    otherTab.write(NAME, SAMPLE_APP_DATA)

    addToCart(line(5))

    const saved = readSaved()
    expect(saved.card).toEqual(SAMPLE_CARD)
    expect(saved.history).toEqual([SAMPLE_ORDER])
    expect(saved.cart).toHaveLength(SAMPLE_APP_DATA.cart.length + 1)
  })

  it('容量がいっぱいのとき、StorageQuotaError になり、カートは変わらない', () => {
    givenCart([line(1)])
    load(NAME)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    expect(() => addToCart(line(2))).toThrow(StorageQuotaError)
    expect(load(NAME).cart).toEqual([line(1)])
  })

  it('不正な商品は、保存しない', () => {
    expect(() => addToCart(line(1, 1, { imageUrl: 'http://cdn.dummyjson.com/a.webp' }))).toThrow()
    expect(localStorage.getItem(NAME)).toBeNull()
  })
})

describe('setQuantity(保存)', () => {
  it('数量を変えて、保存する', () => {
    givenCart([line(1, 2), line(2, 1)])

    expect(setQuantity(2, 5)).toEqual({ limited: false })
    expect(readSaved().cart.map((item: CartItem) => item.quantity)).toEqual([2, 5])
  })

  it('99 を超えるときは、99 にそろえて、limited を返す', () => {
    givenCart([line(1, 2)])

    expect(setQuantity(1, 500)).toEqual({ limited: true })
    expect(readSaved().cart[0].quantity).toBe(99)
  })

  it('不正な数量は、エラーにして、保存し直さない', () => {
    givenCart([line(1, 2)])
    const before = localStorage.getItem(NAME)

    expect(() => setQuantity(1, 0)).toThrow(RangeError)
    expect(localStorage.getItem(NAME)).toBe(before)
  })

  it('通知が届く前の、他のタブの変更を消さない', () => {
    load(NAME)
    givenCart([line(1, 2), line(2, 1)])

    setQuantity(1, 4)

    expect(readSaved().cart).toEqual([line(1, 4), line(2, 1)])
  })
})

describe('removeFromCart(保存)', () => {
  it('商品を取り除いて、保存する', () => {
    givenCart([line(1), line(2)])

    removeFromCart(1)

    expect(readSaved().cart).toEqual([line(2)])
  })

  it('通知が届く前の、他のタブの変更を消さない', () => {
    load(NAME)
    givenCart([line(1), line(2), line(3)])

    removeFromCart(2)

    expect(readSaved().cart.map((item: CartItem) => item.productId)).toEqual([1, 3])
  })

  it('容量がいっぱいのとき、StorageQuotaError になる', () => {
    givenCart([line(1)])
    load(NAME)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    expect(() => removeFromCart(1)).toThrow(StorageQuotaError)
    expect(load(NAME).cart).toEqual([line(1)])
  })
})
