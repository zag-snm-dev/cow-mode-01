import { SAMPLE_APP_DATA, SAMPLE_CART_ITEM, SAMPLE_CART_ITEM_2 } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { StorageQuotaError } from './errors'
import { createInitialAppData } from './schema'
import {
  clear,
  isMemoryMode,
  load,
  loadLatest,
  save,
  subscribe,
  syncWithStorage,
} from './storage'

const NAME = 'app:main'

/** localStorage への書き込みを、すべて失敗させる(容量超過) */
function failWritesWithQuota(name = 'QuotaExceededError') {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', name)
  })
}

/** localStorage が使えない状態にする(プライベートブラウズなど) */
function makeLocalStorageUnavailable() {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('denied', 'SecurityError')
  })
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })
}

afterEach(() => {
  // setVisibility で上書きしたものを、元に戻す
  Reflect.deleteProperty(document, 'visibilityState')
})

describe('load', () => {
  it('保存がないとき、初期値を返し、保存先には書かない', () => {
    expect(load(NAME)).toEqual(createInitialAppData())
    expect(localStorage.getItem(NAME)).toBeNull()
  })

  it('保存済みのデータを読む', () => {
    otherTab.write(NAME, SAMPLE_APP_DATA)

    expect(load(NAME)).toEqual(SAMPLE_APP_DATA)
  })

  it('変更がない限り、同じオブジェクトを返す(再描画が止まらなくならない)', () => {
    expect(load(NAME)).toBe(load(NAME))

    otherTab.write(NAME, SAMPLE_APP_DATA)
    const first = load(NAME)

    expect(load(NAME)).toBe(first)
  })
})

describe('検証に失敗したとき', () => {
  it.each([
    ['壊れた JSON', '{broken'],
    ['形が違うデータ', '{"foo":1}'],
    ['旧バージョン', JSON.stringify({ ...SAMPLE_APP_DATA, version: 0 })],
    [
      'https ではない画像 URL',
      JSON.stringify({
        ...SAMPLE_APP_DATA,
        cart: [{ ...SAMPLE_CART_ITEM, imageUrl: 'http://cdn.dummyjson.com/a.webp' }],
      }),
    ],
  ])('%s は、保存データを消して、初期値にする', (_label, raw) => {
    otherTab.writeRaw(NAME, raw)

    expect(load(NAME)).toEqual(createInitialAppData())
    expect(localStorage.getItem(NAME)).toBeNull()
  })
})

describe('save', () => {
  it('保存して、読める', () => {
    save(NAME, SAMPLE_APP_DATA)

    expect(load(NAME)).toEqual(SAMPLE_APP_DATA)
    expect(JSON.parse(localStorage.getItem(NAME) ?? 'null')).toEqual(SAMPLE_APP_DATA)
  })

  it('購読者に、1回通知する', () => {
    const listener = vi.fn()
    subscribe(listener)

    save(NAME, SAMPLE_APP_DATA)

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('書き込む前に検証して、不正な値は保存しない', () => {
    const broken = { ...SAMPLE_APP_DATA, cart: [{ ...SAMPLE_CART_ITEM, quantity: 0 }] }

    expect(() => save(NAME, broken)).toThrow()
    expect(localStorage.getItem(NAME)).toBeNull()
    expect(load(NAME)).toEqual(createInitialAppData())
  })

  it('余計な項目は、保存しない', () => {
    save(NAME, { ...SAMPLE_APP_DATA, extra: 'x' } as typeof SAMPLE_APP_DATA)

    expect(JSON.parse(localStorage.getItem(NAME) ?? 'null')).toEqual(SAMPLE_APP_DATA)
  })
})

describe('容量超過', () => {
  it('StorageQuotaError になり、保存前の状態のまま', () => {
    save(NAME, SAMPLE_APP_DATA)
    const before = localStorage.getItem(NAME)
    const listener = vi.fn()
    subscribe(listener)
    failWritesWithQuota()

    expect(() => save(NAME, createInitialAppData())).toThrow(StorageQuotaError)
    expect(load(NAME)).toEqual(SAMPLE_APP_DATA)
    expect(localStorage.getItem(NAME)).toBe(before)
    expect(listener).not.toHaveBeenCalled()
  })

  it('Firefox の古い版の名前でも、StorageQuotaError になる', () => {
    save(NAME, SAMPLE_APP_DATA)
    failWritesWithQuota('NS_ERROR_DOM_QUOTA_REACHED')

    expect(() => save(NAME, createInitialAppData())).toThrow(StorageQuotaError)
  })

  it('容量超過以外のエラーは、そのまま投げる', () => {
    save(NAME, SAMPLE_APP_DATA)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('boom')
    })

    let caught: unknown
    try {
      save(NAME, createInitialAppData())
    } catch (error) {
      caught = error
    }

    expect(caught).toBeInstanceOf(Error)
    expect(caught).not.toBeInstanceOf(StorageQuotaError)
    expect((caught as Error).message).toBe('boom')
  })
})

describe('clear', () => {
  it('名前を指定して、初期状態に戻し、通知する', () => {
    save(NAME, SAMPLE_APP_DATA)
    const listener = vi.fn()
    subscribe(listener)

    clear(NAME)

    expect(load(NAME)).toEqual(createInitialAppData())
    expect(localStorage.getItem(NAME)).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('名前を省くと、すべて初期状態に戻す', () => {
    save(NAME, SAMPLE_APP_DATA)

    clear()

    expect(load(NAME)).toEqual(createInitialAppData())
    expect(localStorage.getItem(NAME)).toBeNull()
  })
})

describe('localStorage が使えないとき(メモリ)', () => {
  it('使えるとき、メモリモードではない', () => {
    expect(isMemoryMode()).toBe(false)
  })

  it('メモリモードになり、保存と読み込みができる', () => {
    makeLocalStorageUnavailable()

    expect(isMemoryMode()).toBe(true)
    save(NAME, SAMPLE_APP_DATA)
    expect(load(NAME)).toEqual(SAMPLE_APP_DATA)

    vi.restoreAllMocks()
    expect(localStorage.getItem(NAME)).toBeNull()
  })

  it('clear で、初期状態に戻せる', () => {
    makeLocalStorageUnavailable()
    save(NAME, SAMPLE_APP_DATA)

    clear()

    expect(load(NAME)).toEqual(createInitialAppData())
  })

  it('保存した内容を、購読者に通知する', () => {
    makeLocalStorageUnavailable()
    const listener = vi.fn()
    subscribe(listener)

    save(NAME, SAMPLE_APP_DATA)

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('storage イベントは、無視する', () => {
    makeLocalStorageUnavailable()
    load(NAME)
    const listener = vi.fn()
    subscribe(listener)
    vi.restoreAllMocks()

    otherTab.writeAndNotify(NAME, SAMPLE_APP_DATA)

    expect(listener).not.toHaveBeenCalled()
    expect(load(NAME)).toEqual(createInitialAppData())
  })
})

describe('subscribe', () => {
  it('解除したあとは、通知しない', () => {
    const listener = vi.fn()
    const unsubscribe = subscribe(listener)

    unsubscribe()
    save(NAME, SAMPLE_APP_DATA)

    expect(listener).not.toHaveBeenCalled()
  })

  it('複数の購読者に、すべて通知する', () => {
    const a = vi.fn()
    const b = vi.fn()
    subscribe(a)
    subscribe(b)

    save(NAME, SAMPLE_APP_DATA)

    expect(a).toHaveBeenCalledTimes(1)
    expect(b).toHaveBeenCalledTimes(1)
  })

  it('同じ関数を2回購読しても、片方の解除で、もう片方は残る', () => {
    const listener = vi.fn()
    const unsubscribeFirst = subscribe(listener)
    subscribe(listener)

    unsubscribeFirst()
    save(NAME, SAMPLE_APP_DATA)

    expect(listener).toHaveBeenCalledTimes(1)
  })
})

describe('他のタブの変更の反映(storage イベント)', () => {
  it('変更を反映して、通知する', () => {
    load(NAME)
    const listener = vi.fn()
    subscribe(listener)

    otherTab.writeAndNotify(NAME, SAMPLE_APP_DATA)

    expect(listener).toHaveBeenCalledTimes(1)
    expect(load(NAME)).toEqual(SAMPLE_APP_DATA)
  })

  it('通知が届くまでは、キャッシュの内容のまま', () => {
    load(NAME)

    otherTab.write(NAME, SAMPLE_APP_DATA)

    expect(load(NAME)).toEqual(createInitialAppData())
  })

  it('他のタブが全消去(key が null)したときも、反映する', () => {
    save(NAME, SAMPLE_APP_DATA)
    const listener = vi.fn()
    subscribe(listener)

    otherTab.remove(NAME)
    otherTab.notify(null)

    expect(listener).toHaveBeenCalledTimes(1)
    expect(load(NAME)).toEqual(createInitialAppData())
  })

  it('関係のないキーのイベントは、無視する', () => {
    load(NAME)
    const listener = vi.fn()
    subscribe(listener)
    otherTab.write(NAME, SAMPLE_APP_DATA)

    window.dispatchEvent(new StorageEvent('storage', { key: 'other', storageArea: localStorage }))

    expect(listener).not.toHaveBeenCalled()
    expect(load(NAME)).toEqual(createInitialAppData())
  })

  it('sessionStorage のイベントは、無視する', () => {
    load(NAME)
    const listener = vi.fn()
    subscribe(listener)
    otherTab.write(NAME, SAMPLE_APP_DATA)

    window.dispatchEvent(new StorageEvent('storage', { key: NAME, storageArea: sessionStorage }))

    expect(listener).not.toHaveBeenCalled()
  })

  it('内容が変わっていなければ、通知しない', () => {
    save(NAME, SAMPLE_APP_DATA)
    const listener = vi.fn()
    subscribe(listener)

    otherTab.notify(NAME)

    expect(listener).not.toHaveBeenCalled()
  })

  it('購読者がいなくなったら、イベントを受け取らない', () => {
    load(NAME)
    const listener = vi.fn()
    const unsubscribe = subscribe(listener)
    unsubscribe()

    otherTab.writeAndNotify(NAME, SAMPLE_APP_DATA)

    expect(listener).not.toHaveBeenCalled()
    expect(load(NAME)).toEqual(createInitialAppData())
  })
})

describe('loadLatest', () => {
  it('通知が届く前の、他のタブの変更を読み直し、画面にも通知する', () => {
    load(NAME)
    otherTab.write(NAME, SAMPLE_APP_DATA)
    const listener = vi.fn()
    subscribe(listener)

    expect(load(NAME)).toEqual(createInitialAppData())
    const latest = loadLatest(NAME)

    expect(latest).toEqual(SAMPLE_APP_DATA)
    expect(listener).toHaveBeenCalledTimes(1)
    expect(load(NAME)).toBe(latest)
  })

  it('変わっていなければ、同じオブジェクトを返し、通知しない', () => {
    save(NAME, SAMPLE_APP_DATA)
    const listener = vi.fn()
    subscribe(listener)
    const cached = load(NAME)

    expect(loadLatest(NAME)).toBe(cached)
    expect(listener).not.toHaveBeenCalled()
  })

  it('一度も読んでいなくても、保存先の内容を返す', () => {
    otherTab.write(NAME, SAMPLE_APP_DATA)

    expect(loadLatest(NAME)).toEqual(SAMPLE_APP_DATA)
  })

  it('他のタブが保存データを壊していたら、初期化して通知する', () => {
    save(NAME, SAMPLE_APP_DATA)
    const listener = vi.fn()
    subscribe(listener)
    otherTab.writeRaw(NAME, '{broken')

    expect(loadLatest(NAME)).toEqual(createInitialAppData())
    expect(localStorage.getItem(NAME)).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('読み直した内容を元に保存すれば、他のタブの変更を消さない', () => {
    load(NAME)
    otherTab.write(NAME, { ...createInitialAppData(), cart: [SAMPLE_CART_ITEM] })

    const latest = loadLatest(NAME)
    save(NAME, { ...latest, cart: [...latest.cart, SAMPLE_CART_ITEM_2] })

    const saved = JSON.parse(localStorage.getItem(NAME) ?? 'null')
    expect(saved.cart).toEqual([SAMPLE_CART_ITEM, SAMPLE_CART_ITEM_2])
  })

  it('(比較)古いキャッシュを元に保存すると、他のタブの変更が消える', () => {
    const stale = load(NAME)
    otherTab.write(NAME, { ...createInitialAppData(), cart: [SAMPLE_CART_ITEM] })

    save(NAME, { ...stale, cart: [SAMPLE_CART_ITEM_2] })

    const saved = JSON.parse(localStorage.getItem(NAME) ?? 'null')
    expect(saved.cart).toEqual([SAMPLE_CART_ITEM_2])
  })
})

describe('見える状態に戻ったときの再同期', () => {
  it('タブが見える状態に戻ったとき、再同期して通知する', () => {
    load(NAME)
    const listener = vi.fn()
    subscribe(listener)
    otherTab.write(NAME, SAMPLE_APP_DATA)

    setVisibility('visible')
    document.dispatchEvent(new Event('visibilitychange'))

    expect(listener).toHaveBeenCalledTimes(1)
    expect(load(NAME)).toEqual(SAMPLE_APP_DATA)
  })

  it('タブが裏に回ったときは、何もしない', () => {
    load(NAME)
    const listener = vi.fn()
    subscribe(listener)
    otherTab.write(NAME, SAMPLE_APP_DATA)

    setVisibility('hidden')
    document.dispatchEvent(new Event('visibilitychange'))

    expect(listener).not.toHaveBeenCalled()
    expect(load(NAME)).toEqual(createInitialAppData())
  })

  it('「戻る」でページが復元されたとき(persisted)、再同期して通知する', () => {
    load(NAME)
    const listener = vi.fn()
    subscribe(listener)
    otherTab.write(NAME, SAMPLE_APP_DATA)

    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))

    expect(listener).toHaveBeenCalledTimes(1)
    expect(load(NAME)).toEqual(SAMPLE_APP_DATA)
  })

  it('通常の表示(persisted が false)では、何もしない', () => {
    load(NAME)
    const listener = vi.fn()
    subscribe(listener)
    otherTab.write(NAME, SAMPLE_APP_DATA)

    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: false }))

    expect(listener).not.toHaveBeenCalled()
  })

  it('syncWithStorage は、変わっていれば通知し、変わっていなければ通知しない', () => {
    load(NAME)
    const listener = vi.fn()
    subscribe(listener)

    syncWithStorage()
    expect(listener).not.toHaveBeenCalled()

    otherTab.write(NAME, SAMPLE_APP_DATA)
    syncWithStorage()
    expect(listener).toHaveBeenCalledTimes(1)
  })
})