import { formatYen } from '@/shared/money'

/** 履歴がないまま /complete を開いたときに、/shop で添えるお知らせ */
export const NO_HISTORY_NOTICE = '履歴はありません。商品の決済をしてみましょう'

/** マイページの文言 */
export const MYPAGE_COPY = {
  title: 'マイページ',
  cardsLabel: 'カード',
  statsLabel: '集計',
  totalLabel: '総決済額',
  totalNote: '本物の財布から守られた金額',
  countLabel: '決済回数',
  historyHeading: '決済履歴',
  emptyMessage: '購入履歴がありません',
  emptyLink: '自分へのご褒美にお買い物を愉しむ',
  countText: (count: number) => `${count}回`,
  /** 例:¥3,800(3点) */
  orderSummary: (totalYen: number, quantity: number) => `${formatYen(totalYen)}(${quantity}点)`,
  /** 例:¥1,500 × 2 */
  unitTimes: (priceYen: number, quantity: number) => `${formatYen(priceYen)} × ${quantity}`,
} as const
