import { CHECKOUT_DELAY_MS } from '@/shared/constants'

/**
 * 疑似の決済。実際の通信はせず、決まった時間(既定は1秒)、待つだけ。
 * テストでは、この関数を差し替えて、待ち時間をなくしたり、処理中の状態で止めたりする
 */
export function simulatePayment(delayMs: number = CHECKOUT_DELAY_MS): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs)
  })
}
