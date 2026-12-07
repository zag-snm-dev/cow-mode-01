import { QUANTITY_MAX } from '@/shared/constants'

/** カートの機能の文言 */
export const CART_COPY = {
  added: '商品をカートに追加しました',
  limited: `1商品あたり${QUANTITY_MAX}個までです`,
  addFailedQuota: 'カートに追加できませんでした。保存の容量がいっぱいです。',
  addFailed: 'カートに追加できませんでした。',
} as const
