import { QUANTITY_MAX } from '@/shared/constants'

/** カートの機能の文言 */
export const CART_COPY = {
  // 追加の通知
  added: '商品をカートに追加しました',
  limited: `1商品あたり${QUANTITY_MAX}個までです`,
  addFailedQuota: 'カートに追加できませんでした。保存の容量がいっぱいです。',
  addFailed: 'カートに追加できませんでした。',

  // 数量変更・削除の通知
  changeFailedQuota: '数量を変更できませんでした。保存の容量がいっぱいです。',
  changeFailed: '数量を変更できませんでした。',
  removeFailedQuota: 'カートから削除できませんでした。保存の容量がいっぱいです。',
  removeFailed: 'カートから削除できませんでした。',
  removed: (name: string) => `「${name}」をカートから削除しました`,

  // カートページ
  title: 'カート',
  summaryHeading: 'お支払い',
  totalQuantityLabel: '点数',
  totalYenLabel: '合計',
  limitLabel: '利用上限',
  limitSymbol: '∞',
  limitSpoken: '上限なし',
  cardLabel: '使用カード',
  checkout: '決済する',
  checkoutProcessing: '決済中…',
  checkoutProcessingStatus: '決済中です。しばらくお待ちください',
  contentsLegend: 'カートの内容',
  remove: '削除',
  subtotalLabel: '小計',
  unitPriceLabel: '単価',
  emptyMessage: 'カートは空です',
  goShopping: 'お買い物へ',
  quantityText: (count: number) => `${count}点`,
  decreaseLabel: (name: string) => `${name}の数量を減らす`,
  increaseLabel: (name: string) => `${name}の数量を増やす`,
  quantitySpoken: (name: string, quantity: number) => `${name}の数量:${quantity}個`,
  removeLabel: (name: string) => `${name}をカートから削除`,
} as const
