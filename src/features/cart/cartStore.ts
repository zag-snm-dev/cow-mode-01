import { QUANTITY_MAX, QUANTITY_MIN } from '@/shared/constants'
import type { CartItem } from '@/shared/storage/schema'
import { loadLatest, save } from '@/shared/storage/storage'

/** カートの変更の結果。limited は、数量の上限(99)にそろえたとき true */
export type CartChange = { cart: CartItem[]; limited: boolean }

/** 数量が、1 以上の整数であることを確かめる(0 にしたいときは、削除を使う) */
function assertValidQuantity(quantity: number): void {
  if (!Number.isInteger(quantity) || quantity < QUANTITY_MIN) {
    throw new RangeError(
      `数量は ${QUANTITY_MIN} 以上の整数にしてください(受け取った値:${quantity})`,
    )
  }
}

/** 上限(99)を超えるときは、99 にそろえる */
function clampQuantity(quantity: number): { quantity: number; limited: boolean } {
  return quantity > QUANTITY_MAX
    ? { quantity: QUANTITY_MAX, limited: true }
    : { quantity, limited: false }
}

/**
 * 商品を足す。同じ商品(productId)は、数量を増やし、名前・価格・画像は最初のまま。
 * 元の配列は、変えない
 */
export function addItem(cart: readonly CartItem[], item: CartItem): CartChange {
  assertValidQuantity(item.quantity)

  const existing = cart.find((line) => line.productId === item.productId)
  if (existing === undefined) {
    const { quantity, limited } = clampQuantity(item.quantity)
    return { cart: [...cart, { ...item, quantity }], limited }
  }

  const { quantity, limited } = clampQuantity(existing.quantity + item.quantity)
  return {
    cart: cart.map((line) => (line === existing ? { ...line, quantity } : line)),
    limited,
  }
}

/** 数量を、指定の値にする(1〜99。99を超えるときは99)。ない商品なら、変えない */
export function changeQuantity(
  cart: readonly CartItem[],
  productId: number,
  quantity: number,
): CartChange {
  assertValidQuantity(quantity)

  const clamped = clampQuantity(quantity)
  return {
    cart: cart.map((line) =>
      line.productId === productId ? { ...line, quantity: clamped.quantity } : line,
    ),
    limited: clamped.limited && cart.some((line) => line.productId === productId),
  }
}

/** 商品を取り除く */
export function removeItem(cart: readonly CartItem[], productId: number): CartItem[] {
  return cart.filter((line) => line.productId !== productId)
}

// 以下は、保存する関数。どれも、書き換える直前に、保存先の最新を読み直す(loadLatest)ので、
// 他のタブのカートや、カード・履歴を、古い内容で上書きして消さない。
// 容量超過は StorageQuotaError

/** カートに足して、保存する */
export function addToCart(item: CartItem): { limited: boolean } {
  const latest = loadLatest('app:main')
  const { cart, limited } = addItem(latest.cart, item)
  save('app:main', { ...latest, cart })
  return { limited }
}

/** 数量を変えて、保存する */
export function setQuantity(productId: number, quantity: number): { limited: boolean } {
  const latest = loadLatest('app:main')
  const { cart, limited } = changeQuantity(latest.cart, productId, quantity)
  save('app:main', { ...latest, cart })
  return { limited }
}

/** 商品を取り除いて、保存する */
export function removeFromCart(productId: number): void {
  const latest = loadLatest('app:main')
  save('app:main', { ...latest, cart: removeItem(latest.cart, productId) })
}
