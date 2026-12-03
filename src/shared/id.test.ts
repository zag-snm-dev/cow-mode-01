import { generateId } from './id'

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('generateId', () => {
  it('UUID(v4)の形式で、毎回違う値になる', () => {
    const ids = Array.from({ length: 100 }, () => generateId())

    expect(ids.every((id) => UUID_V4.test(id))).toBe(true)
    expect(new Set(ids).size).toBe(100)
  })

  describe('crypto.randomUUID が使えない環境', () => {
    it('代わりの方法で、UUID(v4)の形式の値を作る', () => {
      const original = globalThis.crypto
      vi.stubGlobal('crypto', { getRandomValues: original.getRandomValues.bind(original) })

      expect('randomUUID' in crypto).toBe(false)
      const ids = Array.from({ length: 100 }, () => generateId())

      expect(ids.every((id) => UUID_V4.test(id))).toBe(true)
      expect(new Set(ids).size).toBe(100)
    })

    it('バージョンとバリアントの印を、乱数の上に重ねる', () => {
      // 乱数がすべて 0xff でも、バージョンは 4、バリアントは 8〜b になる
      vi.stubGlobal('crypto', { getRandomValues: (bytes: Uint8Array) => bytes.fill(0xff) })

      expect(generateId()).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff')
    })

    it('乱数がすべて 0 でも、形式が崩れない', () => {
      vi.stubGlobal('crypto', { getRandomValues: (bytes: Uint8Array) => bytes.fill(0) })

      expect(generateId()).toBe('00000000-0000-4000-8000-000000000000')
    })
  })
})
