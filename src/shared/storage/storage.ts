import { createMemoryStore, isLocalStorageAvailable, type KeyValueStore } from './availability'
import { isQuotaExceededError, StorageQuotaError } from './errors'
import {
  isStorageName,
  storageRegistry,
  STORAGE_NAMES,
  type StorageName,
  type StorageValue,
} from './schema'

type Listener = () => void
type StoredValue = StorageValue<StorageName>

/** キャッシュ。raw は保存先の文字列(なければ null)。変更がない限り value は同じオブジェクト */
type CacheEntry = { raw: string | null; value: StoredValue }

const listeners = new Set<Listener>()
const cache = new Map<StorageName, CacheEntry>()
let backend: KeyValueStore | null = null
let memoryMode = false
let detachWindowListeners: (() => void) | null = null

/** 保存先を決める(初回だけ、書き込みテストで判定する) */
function getBackend(): KeyValueStore {
  if (backend === null) {
    if (isLocalStorageAvailable()) {
      backend = window.localStorage
      memoryMode = false
    } else {
      backend = createMemoryStore()
      memoryMode = true
    }
  }
  return backend
}

function notify(): void {
  // 通知の途中で購読が解除されても大丈夫なよう、コピーしてから呼ぶ
  for (const listener of [...listeners]) {
    listener()
  }
}

function parseStored(
  name: StorageName,
  raw: string,
): { ok: true; value: StoredValue } | { ok: false } {
  try {
    const result = storageRegistry[name].schema.safeParse(JSON.parse(raw))
    return result.success ? { ok: true, value: result.data } : { ok: false }
  } catch {
    return { ok: false }
  }
}

/** 保存先の文字列を検証して、キャッシュの形にする。失敗したら保存データを消して初期化する */
function interpret(name: StorageName, raw: string | null): CacheEntry {
  if (raw !== null) {
    const parsed = parseStored(name, raw)
    if (parsed.ok) {
      return { raw, value: parsed.value }
    }
    try {
      getBackend().removeItem(name)
    } catch {
      // 消せなくても、初期値で動く
    }
  }
  return { raw: null, value: storageRegistry[name].createInitial() }
}

function getEntry(name: StorageName): CacheEntry {
  let entry = cache.get(name)
  if (entry === undefined) {
    entry = interpret(name, getBackend().getItem(name))
    cache.set(name, entry)
  }
  return entry
}

/** 保存先と見比べて、違っていれば読み直す。画面に見える内容が変わったら true */
function refresh(name: StorageName): boolean {
  const previous = cache.get(name)
  const raw = getBackend().getItem(name)
  if (previous !== undefined && previous.raw === raw) {
    return false
  }
  const next = interpret(name, raw)
  cache.set(name, next)
  return previous !== undefined && previous.raw !== next.raw
}

/** 画面の表示用に読む。キャッシュを使い、検証に失敗したら初期化して初期値を返す */
export function load<N extends StorageName>(name: N): StorageValue<N> {
  return getEntry(name).value as StorageValue<N>
}

/**
 * 書き換える前に使う。保存先と見比べ、違っていれば読み直し、画面にも通知する
 * (他のタブの通知が、まだ届いていなくても、古い内容を元に上書きしないため)
 */
export function loadLatest<N extends StorageName>(name: N): StorageValue<N> {
  if (refresh(name)) {
    notify()
  }
  return getEntry(name).value as StorageValue<N>
}

/** 検証して書き込み、キャッシュを更新して通知する。容量超過は StorageQuotaError */
export function save<N extends StorageName>(name: N, value: StorageValue<N>): void {
  const parsed = storageRegistry[name].schema.parse(value)
  const raw = JSON.stringify(parsed)
  try {
    getBackend().setItem(name, raw)
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new StorageQuotaError({ cause: error })
    }
    throw error
  }
  cache.set(name, { raw, value: parsed })
  notify()
}

/** 初期状態に戻す(name を省くと、すべて) */
export function clear(name?: StorageName): void {
  const names = name === undefined ? STORAGE_NAMES : [name]
  for (const target of names) {
    try {
      getBackend().removeItem(target)
    } catch {
      // 消せなくても、初期値で動く
    }
    cache.set(target, { raw: null, value: storageRegistry[target].createInitial() })
  }
  notify()
}

/** 他のタブで変わっていないかを確かめ、変わっていれば通知する */
export function syncWithStorage(): void {
  let changed = false
  for (const name of cache.keys()) {
    if (refresh(name)) {
      changed = true
    }
  }
  if (changed) {
    notify()
  }
}

/** localStorage が使えず、メモリ上で動いているか */
export function isMemoryMode(): boolean {
  getBackend()
  return memoryMode
}

/** 変更の通知を受け取る。戻り値は、購読を解除する関数 */
export function subscribe(listener: Listener): () => void {
  // 同じ関数を2回購読しても、別々に解除できるよう、包んで登録する
  const wrapped: Listener = () => listener()
  listeners.add(wrapped)
  attachWindowListeners()
  return () => {
    listeners.delete(wrapped)
    if (listeners.size === 0) {
      detachWindowListeners?.()
    }
  }
}

/** 購読者がいる間だけ、ブラウザのイベントで他のタブの変更を拾う */
function attachWindowListeners(): void {
  if (detachWindowListeners !== null) {
    return
  }

  const onStorage = (event: StorageEvent) => {
    if (isMemoryMode() || event.storageArea !== window.localStorage) {
      return
    }
    // key が null は、他のタブが clear() したとき
    if (event.key !== null && !isStorageName(event.key)) {
      return
    }
    syncWithStorage()
  }
  // 裏に回っていたタブが、再び見える状態になったとき
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      syncWithStorage()
    }
  }
  // 「戻る」で、ページが復元されたとき
  const onPageShow = (event: PageTransitionEvent) => {
    if (event.persisted) {
      syncWithStorage()
    }
  }

  window.addEventListener('storage', onStorage)
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pageshow', onPageShow)

  detachWindowListeners = () => {
    window.removeEventListener('storage', onStorage)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('pageshow', onPageShow)
    detachWindowListeners = null
  }
}

/** テスト用:状態をすべて捨てる(キャッシュ・購読・保存先の判定) */
export function resetStorageForTests(): void {
  detachWindowListeners?.()
  listeners.clear()
  cache.clear()
  backend = null
  memoryMode = false
}
