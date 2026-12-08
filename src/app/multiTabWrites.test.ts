import { addToCart, removeFromCart, setQuantity } from '@/features/cart/cartStore'
import { saveCard } from '@/features/card/useCard'
import { completeCheckout } from '@/features/checkout/checkout'
import { CheckoutError } from '@/features/checkout/errors'
import { createInitialAppData, type AppData } from '@/shared/storage/schema'
import { load, loadLatest } from '@/shared/storage/storage'
import { SAMPLE_CARD, SAMPLE_CART_ITEM, SAMPLE_CART_ITEM_2, SAMPLE_ORDER } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'

const NAME = 'app:main'
const ORDER_ID = '22222222-2222-4222-8222-222222222222'
const PAID_AT = 1_700_000_200_000

function data(patch: Partial<AppData>): AppData {
  return { ...createInitialAppData(), ...patch }
}

/**
 * 「自分のタブは、古い内容(before)を持っている。
 *  そこへ別のタブが、通知なしで after を書き込んだ」状態を作る
 */
function givenStaleTab(before: Partial<AppData>, after: Partial<AppData> | 'removed') {
  otherTab.write(NAME, data(before))
  load(NAME) // 自分のタブのキャッシュに、古い内容が入る
  if (after === 'removed') {
    otherTab.remove(NAME)
  } else {
    otherTab.write(NAME, data(after)) // 通知(storage イベント)は、まだ届かない
  }
}

function checkout() {
  return completeCheckout({ now: () => PAID_AT, createId: () => ORDER_ID })
}

function catchCheckoutError(): CheckoutError {
  try {
    checkout()
  } catch (error) {
    if (error instanceof CheckoutError) return error
    throw error
  }
  throw new Error('決済が失敗するはずが、成功した')
}

function readSaved(): AppData {
  return JSON.parse(localStorage.getItem(NAME) ?? 'null')
}

describe('通知が届く前の書き込み:カード', () => {
  it('カードの保存は、別のタブが入れたカート・履歴を消さない', () => {
    givenStaleTab({}, { cart: [SAMPLE_CART_ITEM], history: [SAMPLE_ORDER] })

    saveCard(SAMPLE_CARD)

    expect(readSaved()).toEqual(
      data({ card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM], history: [SAMPLE_ORDER] }),
    )
  })

  it('別のタブが全消去したあとの保存は、消えたカート・履歴をよみがえらせない', () => {
    givenStaleTab({ cart: [SAMPLE_CART_ITEM], history: [SAMPLE_ORDER] }, 'removed')

    saveCard(SAMPLE_CARD)

    expect(readSaved()).toEqual(data({ card: SAMPLE_CARD }))
  })
})

describe('通知が届く前の書き込み:カート', () => {
  it('追加は、別のタブが入れた商品を消さない', () => {
    givenStaleTab({ card: SAMPLE_CARD }, { card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] })

    addToCart(SAMPLE_CART_ITEM_2)

    expect(readSaved().cart.map((line) => line.productId)).toEqual([
      SAMPLE_CART_ITEM.productId,
      SAMPLE_CART_ITEM_2.productId,
    ])
  })

  it('追加は、別のタブが入れたカード・履歴を消さない', () => {
    givenStaleTab({}, { card: SAMPLE_CARD, history: [SAMPLE_ORDER] })

    addToCart(SAMPLE_CART_ITEM)

    const saved = readSaved()
    expect(saved.card).toEqual(SAMPLE_CARD)
    expect(saved.history).toEqual([SAMPLE_ORDER])
    expect(saved.cart).toEqual([SAMPLE_CART_ITEM])
  })

  it('数量の変更は、別のタブが足した別の商品を消さない', () => {
    givenStaleTab(
      { card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] },
      { card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM, SAMPLE_CART_ITEM_2] },
    )

    setQuantity(SAMPLE_CART_ITEM.productId, 5)

    const { cart } = readSaved()
    expect(cart).toHaveLength(2)
    expect(cart.find((line) => line.productId === SAMPLE_CART_ITEM.productId)?.quantity).toBe(5)
    expect(cart.find((line) => line.productId === SAMPLE_CART_ITEM_2.productId)).toEqual(
      SAMPLE_CART_ITEM_2,
    )
  })

  it('削除は、別のタブが足した別の商品を消さない', () => {
    givenStaleTab(
      { card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] },
      { card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM, SAMPLE_CART_ITEM_2] },
    )

    removeFromCart(SAMPLE_CART_ITEM.productId)

    expect(readSaved().cart).toEqual([SAMPLE_CART_ITEM_2])
  })

  it('別のタブが全消去したあとの追加は、消えたカードや履歴をよみがえらせない', () => {
    givenStaleTab(
      { card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM], history: [SAMPLE_ORDER] },
      'removed',
    )

    addToCart(SAMPLE_CART_ITEM_2)

    expect(readSaved()).toEqual(data({ cart: [SAMPLE_CART_ITEM_2] }))
  })

  it('書き込み前に、最新を読み直した内容を、画面側の購読にも伝える', () => {
    givenStaleTab({ card: SAMPLE_CARD }, { card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] })
    expect(load(NAME).cart).toEqual([]) // 通知前は、古いまま

    loadLatest(NAME)

    expect(load(NAME).cart).toEqual([SAMPLE_CART_ITEM])
  })
})

describe('通知が届く前の書き込み:決済', () => {
  it('別のタブが入れたカートの中身で、決済が確定する', () => {
    givenStaleTab(
      { card: SAMPLE_CARD },
      { card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM, SAMPLE_CART_ITEM_2] },
    )

    const order = checkout()

    expect(order.items.map((line) => line.productId)).toEqual([
      SAMPLE_CART_ITEM.productId,
      SAMPLE_CART_ITEM_2.productId,
    ])
    expect(readSaved().cart).toEqual([])
    expect(readSaved().history).toEqual([order])
  })

  it('決済は、別のタブが入れた過去の履歴を消さない', () => {
    givenStaleTab(
      { card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] },
      { card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM], history: [SAMPLE_ORDER] },
    )

    checkout()

    expect(readSaved().history.map((order) => order.id)).toEqual([SAMPLE_ORDER.id, ORDER_ID])
  })

  it('別のタブが先に決済したあとの決済は、二重決済にならない(empty-cart)', () => {
    // 自分のタブはカートあり。その間に別のタブが決済を済ませた
    givenStaleTab(
      { card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] },
      { card: SAMPLE_CARD, cart: [], history: [SAMPLE_ORDER] },
    )

    const error = catchCheckoutError()

    expect(error.code).toBe('empty-cart')
    expect(readSaved().history).toEqual([SAMPLE_ORDER]) // 1件のまま
    expect(readSaved().cart).toEqual([])
  })

  it('同じタブで続けて 2 回決済しても、2 回目は失敗し、履歴は 1 件のまま', () => {
    otherTab.write(NAME, data({ card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] }))

    checkout()
    const error = catchCheckoutError()

    expect(error.code).toBe('empty-cart')
    expect(readSaved().history).toHaveLength(1)
  })

  it('別のタブが全消去したあとの決済は、カードなしで失敗し、何も書かない', () => {
    givenStaleTab({ card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] }, 'removed')

    const error = catchCheckoutError()

    expect(error.code).toBe('no-card')
    expect(localStorage.getItem(NAME)).toBeNull()
  })
})
