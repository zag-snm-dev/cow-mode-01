/** localStorage と同じ形の、最小の保存先 */
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const PROBE_KEY = '__storage_probe__'

/**
 * localStorage が使えるかを、実際に書き込んで確かめる
 * (プライベートブラウズなどでは、参照や書き込みで例外になる)
 */
export function isLocalStorageAvailable(): boolean {
  try {
    const store = window.localStorage
    store.setItem(PROBE_KEY, '1')
    store.removeItem(PROBE_KEY)
    return true
  } catch {
    return false
  }
}

/** localStorage が使えないときの、メモリ上の保存先(閉じると消える) */
export function createMemoryStore(): KeyValueStore {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}
