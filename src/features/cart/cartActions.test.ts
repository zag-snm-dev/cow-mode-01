import { createInitialAppData, type CartItem } from '@/shared/storage/schema'
import { load } from '@/shared/storage/storage'
import { getToast } from '@/shared/toast/toastStore'
import { SAMPLE_CARD } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { changeQuantityWithNotice, removeFromCartWithNotice } from './cartActions'
import { CART_COPY } from './content'

const NAME = 'app:main'

function line(productId: number, quantity = 1, name = `商品${productId}`): CartItem {
  return {
    productId,
    name,
    priceYen: 1000,
    quantity,
    imageUrl: `https://cdn.dummyjson.com/${productId}.webp`,
  }
}

function givenCart(cart: CartItem[]) {
  otherTab.write(NAME, { ...createInitialAppData(), card: SAMPLE_CARD, cart })
}

function failWritesWithQuota() {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })
}

describe('changeQuantityWithNotice', () => {
  it('数量を変えて保存し、成功しても通知しない', () => {
    givenCart([line(1, 2)])

    changeQuantityWithNotice(1, 3)

    expect(load(NAME).cart[0].quantity).toBe(3)
    expect(getToast()).toBeNull()
  })

  it('99にそろえたときは、「1商品あたり99個までです」を通知する', () => {
    givenCart([line(1, 2)])

    changeQuantityWithNotice(1, 500)

    expect(load(NAME).cart[0].quantity).toBe(99)
    expect(getToast()).toMatchObject({ kind: 'success', message: CART_COPY.limited })
  })

  it('容量がいっぱいのとき、エラーを通知し、数量は変わらない', () => {
    givenCart([line(1, 2)])
    load(NAME)
    failWritesWithQuota()

    expect(() => changeQuantityWithNotice(1, 3)).not.toThrow()

    expect(getToast()).toMatchObject({ kind: 'error', message: CART_COPY.changeFailedQuota })
    expect(load(NAME).cart[0].quantity).toBe(2)
  })

  it('想定外の失敗(不正な数量)でも、エラーを通知する(原因は、コンソールに残す)', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    givenCart([line(1, 2)])

    changeQuantityWithNotice(1, 0)

    expect(getToast()).toMatchObject({ kind: 'error', message: CART_COPY.changeFailed })
    expect(consoleError).toHaveBeenCalledTimes(1)
  })

  it('通知が届く前の、他のタブの変更を消さない', () => {
    load(NAME)
    givenCart([line(1, 2), line(2, 1)])

    changeQuantityWithNotice(1, 4)

    expect(load(NAME).cart).toEqual([line(1, 4), line(2, 1)])
  })
})

describe('removeFromCartWithNotice', () => {
  it('商品を取り除き、成功も通知して、true を返す', () => {
    givenCart([line(1, 1, 'うしのぬいぐるみ'), line(2)])

    const removed = removeFromCartWithNotice(line(1, 1, 'うしのぬいぐるみ'))

    expect(removed).toBe(true)
    expect(load(NAME).cart).toEqual([line(2)])
    expect(getToast()).toMatchObject({
      kind: 'success',
      message: '「うしのぬいぐるみ」をカートから削除しました',
    })
  })

  it('長い商品名は、20字で切って、通知に入れる(「…」を付ける)', () => {
    const name = 'あ'.repeat(25)
    givenCart([line(1, 1, name)])

    removeFromCartWithNotice(line(1, 1, name))

    expect(getToast()?.message).toBe(`「${'あ'.repeat(20)}…」をカートから削除しました`)
  })

  it('20字ちょうどの商品名は、そのまま', () => {
    const name = 'あ'.repeat(20)
    givenCart([line(1, 1, name)])

    removeFromCartWithNotice(line(1, 1, name))

    expect(getToast()?.message).toBe(`「${name}」をカートから削除しました`)
  })

  it('容量がいっぱいのとき、エラーを通知して、false を返し、カートは変わらない', () => {
    givenCart([line(1)])
    load(NAME)
    failWritesWithQuota()

    const removed = removeFromCartWithNotice(line(1))

    expect(removed).toBe(false)
    expect(getToast()).toMatchObject({ kind: 'error', message: CART_COPY.removeFailedQuota })
    expect(load(NAME).cart).toEqual([line(1)])
  })

  it('通知が届く前の、他のタブの変更を消さない', () => {
    load(NAME)
    givenCart([line(1), line(2), line(3)])

    removeFromCartWithNotice(line(2))

    expect(load(NAME).cart.map((item) => item.productId)).toEqual([1, 3])
  })
})
