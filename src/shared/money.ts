import { YEN_PER_USD } from './constants'

const CENTS_PER_USD = 100

// 半角の ¥(U+00A5)。Intl の通貨表示は環境で全角の ￥ になることがあるため使わない
const YEN_SIGN = '\u00A5'

// 桁区切りだけを Intl に任せる
const numberFormatter = new Intl.NumberFormat('en-US')

/** 金額を持つ行(CartItem などが当てはまる) */
export type PricedItem = {
  priceYen: number
  quantity: number
}

/**
 * ドルを円に換算する(四捨五入した整数)。
 * いったんセント(整数)にしてから円にして、小数の誤差で丸めがずれるのを避ける
 */
export function usdToYen(usd: number): number {
  const cents = Math.round(usd * CENTS_PER_USD)
  return Math.round((cents * YEN_PER_USD) / CENTS_PER_USD)
}

/** 円の表示(例:¥1,234) */
export function formatYen(yen: number): string {
  return `${YEN_SIGN}${numberFormatter.format(yen)}`
}

/** 1行の小計 */
export function calcSubtotal(item: PricedItem): number {
  return item.priceYen * item.quantity
}

/** カート全体の合計 */
export function calcTotal(items: readonly PricedItem[]): number {
  return items.reduce((total, item) => total + calcSubtotal(item), 0)
}

/** カート全体の点数(数量の合計) */
export function sumQuantity(items: readonly Pick<PricedItem, 'quantity'>[]): number {
  return items.reduce((total, item) => total + item.quantity, 0)
}
