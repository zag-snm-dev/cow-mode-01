import { STORAGE_QUOTA_MESSAGE } from '@/shared/constants'

/** localStorage の容量がいっぱいで、保存できなかった */
export class StorageQuotaError extends Error {
  constructor(options?: ErrorOptions) {
    super(STORAGE_QUOTA_MESSAGE, options)
    this.name = 'StorageQuotaError'
  }
}

/** 容量超過のエラーかどうか(ブラウザごとに名前やコードが違う) */
export function isQuotaExceededError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  )
}
