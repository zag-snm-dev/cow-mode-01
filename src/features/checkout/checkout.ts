import { generateId } from '@/shared/id'
import { calcTotal } from '@/shared/money'
import type { CartItem, Order } from '@/shared/storage/schema'
import { loadLatest, save } from '@/shared/storage/storage'
import { CheckoutError, toCheckoutError } from './errors'

/**
 * カートを、注文(決済時点のコピー)に変える。純粋関数。
 * 商品の行は複製するので、あとでカートが変わっても、注文は変わらない
 */
export function createOrder(
  cart: readonly CartItem[],
  options: { id: string; paidAt: number },
): Order {
  if (cart.length === 0) {
    throw new CheckoutError('empty-cart')
  }
  return {
    id: options.id,
    paidAt: options.paidAt,
    items: cart.map((item) => ({ ...item })),
    totalYen: calcTotal(cart),
  }
}

type CompleteCheckoutDeps = {
  now?: () => number
  createId?: () => string
}

/**
 * 決済を確定する。保存先の最新を読み直し(loadLatest)、
 * **注文の保存と、カートを空にする処理を、1回の保存で行う**
 * (途中で失敗しても、「注文だけ増えて、カートが残る」ような、中途半端な状態にならない)。
 * 失敗は、CheckoutError(カードなし・カートが空・容量超過・想定外)
 */
export function completeCheckout({
  now = Date.now,
  createId = generateId,
}: CompleteCheckoutDeps = {}): Order {
  const latest = loadLatest('app:main')

  if (latest.card === null) {
    throw new CheckoutError('no-card')
  }
  // 2回目の呼び出し(二重の決済)も、ここで止まる
  if (latest.cart.length === 0) {
    throw new CheckoutError('empty-cart')
  }

  const order = createOrder(latest.cart, { id: createId(), paidAt: now() })

  try {
    save('app:main', { ...latest, cart: [], history: [...latest.history, order] })
  } catch (error) {
    throw toCheckoutError(error)
  }
  return order
}
