import { StorageQuotaError } from '@/shared/storage/errors'
import type { CartItem } from '@/shared/storage/schema'
import { showToast } from '@/shared/toast/toastStore'
import { removeFromCart, setQuantity } from './cartStore'
import { CART_COPY } from './content'

// 通知に入れる商品名の長さ(長い名前で、通知が大きくならないように)
const NOTICE_NAME_MAX = 20

function shortenName(name: string): string {
  const chars = Array.from(name)
  return chars.length > NOTICE_NAME_MAX ? `${chars.slice(0, NOTICE_NAME_MAX).join('')}…` : name
}

/** 失敗をエラーの通知にする。想定外の失敗は、原因をコンソールに残す */
function notifyFailure(error: unknown, quotaMessage: string, genericMessage: string): void {
  if (error instanceof StorageQuotaError) {
    showToast('error', quotaMessage)
    return
  }
  console.error(error)
  showToast('error', genericMessage)
}

/**
 * 数量を変えて、保存する。
 * 成功しても、通知しない(画面の数字の変化が、そのまま読み上げられる)。
 * 失敗(容量超過など)と、99にそろえたときだけ、通知する
 */
export function changeQuantityWithNotice(productId: number, quantity: number): void {
  try {
    const { limited } = setQuantity(productId, quantity)
    if (limited) {
      showToast('success', CART_COPY.limited)
    }
  } catch (error) {
    notifyFailure(error, CART_COPY.changeFailedQuota, CART_COPY.changeFailed)
  }
}

/**
 * 商品を取り除いて、保存する。
 * 行が消えるので、成功も通知する。失敗したら、エラーを通知して false を返す
 */
export function removeFromCartWithNotice(item: CartItem): boolean {
  try {
    removeFromCart(item.productId)
    showToast('success', CART_COPY.removed(shortenName(item.name)))
    return true
  } catch (error) {
    notifyFailure(error, CART_COPY.removeFailedQuota, CART_COPY.removeFailed)
    return false
  }
}
