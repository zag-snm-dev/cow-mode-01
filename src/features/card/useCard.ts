import type { Card } from '@/shared/storage/schema'
import { loadLatest, save } from '@/shared/storage/storage'
import { useStorage } from '@/shared/storage/useStorage'

/**
 * カードを保存する。書き換える直前に、保存先の最新を読み直すので、
 * 他のタブのカート・履歴を、古い内容で上書きして消さない。
 * 容量超過は StorageQuotaError
 */
export function saveCard(card: Card): void {
  const latest = loadLatest('app:main')
  save('app:main', { ...latest, card })
}

/** 保存されているカード(なければ null)と、保存する関数 */
export function useCard() {
  const { card } = useStorage('app:main')
  return { card, saveCard }
}
