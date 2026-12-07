import { StorageQuotaError } from '@/shared/storage/errors'
import type { CartItem } from '@/shared/storage/schema'
import { showToast } from '@/shared/toast/toastStore'
import { addToCart } from './cartStore'
import { CART_COPY } from './content'

/**
 * カートに足して、結果を通知する。
 * 成功:「商品をカートに追加しました」/ 99にそろえたとき:「1商品あたり99個までです」/
 * 失敗(容量超過など):エラーの通知(成功より長く出る)
 */
export function addToCartWithNotice(item: CartItem): void {
  try {
    const { limited } = addToCart(item)
    showToast('success', limited ? CART_COPY.limited : CART_COPY.added)
  } catch (error) {
    if (error instanceof StorageQuotaError) {
      showToast('error', CART_COPY.addFailedQuota)
      return
    }
    // 想定外の失敗は、原因を残しつつ、画面には、エラーの通知を出す
    console.error(error)
    showToast('error', CART_COPY.addFailed)
  }
}
