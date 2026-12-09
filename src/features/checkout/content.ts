import { formatYen } from '@/shared/money'

/** 決済後ページの文言 */
export const COMPLETE_COPY = {
  title: '決済完了',
  heading: '決済が完了しました',
  back: 'トップに戻る',
  /** 例:今回の決済額 ¥3,800(3点) */
  amount: (totalYen: number, quantity: number) =>
    `今回の決済額 ${formatYen(totalYen)}(${quantity}点)`,
} as const
