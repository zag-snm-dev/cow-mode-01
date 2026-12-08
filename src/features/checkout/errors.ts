import { StorageQuotaError } from '@/shared/storage/errors'

export type CheckoutErrorCode = 'no-card' | 'empty-cart' | 'quota' | 'unknown'

/** 失敗の種類ごとの、画面に出す文言 */
export const CHECKOUT_ERROR_MESSAGES: Record<CheckoutErrorCode, string> = {
  'no-card': 'カードが作成されていません。トップページでカードを作成してください。',
  'empty-cart': 'カートが空です。商品を追加してから、決済してください。',
  quota: '保存の容量がいっぱいで、決済できませんでした。カートはそのまま残っています。',
  unknown: '決済に失敗しました。カートはそのまま残っています。もう一度お試しください。',
}

/** 決済に失敗した。code で、失敗の種類が分かる。message は、画面に出せる文言 */
export class CheckoutError extends Error {
  readonly code: CheckoutErrorCode

  constructor(code: CheckoutErrorCode, options?: { cause?: unknown }) {
    super(CHECKOUT_ERROR_MESSAGES[code], options)
    this.name = 'CheckoutError'
    this.code = code
  }
}

/** どんな失敗も、CheckoutError にそろえる(容量超過は quota、それ以外の想定外は unknown) */
export function toCheckoutError(error: unknown): CheckoutError {
  if (error instanceof CheckoutError) return error
  if (error instanceof StorageQuotaError) return new CheckoutError('quota', { cause: error })
  return new CheckoutError('unknown', { cause: error })
}

/** 失敗に合った、画面に出す文言を選ぶ */
export function checkoutErrorMessage(error: unknown): string {
  return toCheckoutError(error).message
}
