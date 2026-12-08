import type { Order } from '@/shared/storage/schema'

/**
 * いちばん新しい決済。決済日時が同じなら、あとから保存したもの(配列の後ろ)を選ぶ。
 * 履歴がなければ undefined
 */
export function latestOrder(history: readonly Order[]): Order | undefined {
  let latest: Order | undefined
  for (const order of history) {
    if (latest === undefined || order.paidAt >= latest.paidAt) {
      latest = order
    }
  }
  return latest
}
