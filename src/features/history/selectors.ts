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

/**
 * 新しい順に並べる(元の配列は、変えない)。
 * 決済日時が同じなら、あとから保存したもの(配列の後ろ)を先にする
 */
export function sortOrdersNewestFirst(history: readonly Order[]): Order[] {
  return history
    .map((order, index) => ({ order, index }))
    .sort((a, b) => b.order.paidAt - a.order.paidAt || b.index - a.index)
    .map(({ order }) => order)
}

export type HistorySummary = {
  /** 決済回数 */
  orderCount: number
  /** 総決済額(円) */
  totalYen: number
}

/** 履歴の集計。合計は保存せず、履歴から、そのつど計算する */
export function summarizeHistory(history: readonly Order[]): HistorySummary {
  return {
    orderCount: history.length,
    totalYen: history.reduce((total, order) => total + order.totalYen, 0),
  }
}
