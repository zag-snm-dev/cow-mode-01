import { useSyncExternalStore } from 'react'
import { load, subscribe } from './storage'
import type { StorageName, StorageValue } from './schema'

/**
 * 保存の内容を読む。自分のタブと他のタブの変更で、自動で再描画される。
 * load はキャッシュを返すので、変更がない限り、同じオブジェクトになる
 */
export function useStorage<N extends StorageName>(name: N): StorageValue<N> {
  return useSyncExternalStore(subscribe, () => load(name))
}
