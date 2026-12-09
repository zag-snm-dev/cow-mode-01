import type { CartItem } from '@/shared/storage/schema'
import { load } from '@/shared/storage/storage'
import { getToast } from '@/shared/toast/toastStore'
import { createInitialAppData } from '@/shared/storage/schema'
import { SAMPLE_CARD } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { addToCartWithNotice } from './addToCartWithNotice'
import { CART_COPY } from './content'

const NAME = 'app:main'

function line(productId: number, quantity = 1, overrides: Partial<CartItem> = {}): CartItem {
  return {
    productId,
    name: `商品${productId}`,
    priceYen: 1000,
    quantity,
    imageUrl: `https://cdn.dummyjson.com/${productId}.webp`,
    ...overrides,
  }
}

function givenCart(cart: CartItem[]) {
  otherTab.write(NAME, { ...createInitialAppData(), card: SAMPLE_CARD, cart })
}

describe('addToCartWithNotice', () => {
  it('カートに足して、「商品をカートに追加しました」を出す', () => {
    addToCartWithNotice(line(1))

    expect(load(NAME).cart).toEqual([line(1)])
    expect(getToast()).toMatchObject({ kind: 'success', message: CART_COPY.added })
  })

  it('同じ商品を足すと、数量が増え、同じ通知を出す', () => {
    addToCartWithNotice(line(1))
    addToCartWithNotice(line(1))

    expect(load(NAME).cart).toEqual([line(1, 2)])
    expect(getToast()).toMatchObject({ kind: 'success', message: CART_COPY.added })
  })

  it('99 を超えるときは、99 にそろえて、「1商品あたり99個までです」を出す', () => {
    givenCart([line(1, 99)])

    addToCartWithNotice(line(1))

    expect(load(NAME).cart[0].quantity).toBe(99)
    expect(getToast()).toMatchObject({ kind: 'success', message: '1商品あたり99個までです' })
  })

  it('同じ商品の価格は、最初のまま', () => {
    addToCartWithNotice(line(1, 1, { priceYen: 100 }))

    addToCartWithNotice(line(1, 1, { priceYen: 999 }))

    expect(load(NAME).cart[0].priceYen).toBe(100)
  })

  it('容量がいっぱいのとき、エラーの通知を出し、カートは変わらない', () => {
    givenCart([line(1)])
    load(NAME)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    expect(() => addToCartWithNotice(line(2))).not.toThrow()

    expect(getToast()).toMatchObject({ kind: 'error', message: CART_COPY.addFailedQuota })
    expect(load(NAME).cart).toEqual([line(1)])
  })

  it('想定外の失敗(不正な商品)でも、エラーの通知を出す(原因は、コンソールに残す)', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    addToCartWithNotice(line(1, 0))

    expect(getToast()).toMatchObject({ kind: 'error', message: CART_COPY.addFailed })
    expect(consoleError).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem(NAME)).toBeNull()
  })

  it('新しい通知が、前の通知を置き換える', () => {
    addToCartWithNotice(line(1))
    const first = getToast()

    addToCartWithNotice(line(2))

    expect(getToast()?.id).not.toBe(first?.id)
  })
})
