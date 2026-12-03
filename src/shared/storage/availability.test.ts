import { createMemoryStore, isLocalStorageAvailable } from './availability'

describe('isLocalStorageAvailable', () => {
  it('使えるとき、true で、確認用のデータを残さない', () => {
    expect(isLocalStorageAvailable()).toBe(true)
    expect(localStorage.length).toBe(0)
  })

  it('書き込みで例外になるとき、false', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError')
    })

    expect(isLocalStorageAvailable()).toBe(false)
  })
})

describe('createMemoryStore', () => {
  it('書いた値を読め、ないキーは null', () => {
    const store = createMemoryStore()
    store.setItem('key', 'value')

    expect(store.getItem('key')).toBe('value')
    expect(store.getItem('missing')).toBeNull()
  })

  it('removeItem で消せる', () => {
    const store = createMemoryStore()
    store.setItem('key', 'value')
    store.removeItem('key')

    expect(store.getItem('key')).toBeNull()
  })

  it('空文字も、値として保持する(null と区別する)', () => {
    const store = createMemoryStore()
    store.setItem('key', '')

    expect(store.getItem('key')).toBe('')
  })

  it('別のメモリの保存先とは、共有しない', () => {
    const a = createMemoryStore()
    const b = createMemoryStore()
    a.setItem('key', 'value')

    expect(b.getItem('key')).toBeNull()
  })
})
