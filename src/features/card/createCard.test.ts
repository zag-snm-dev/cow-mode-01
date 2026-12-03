import { cardSchema } from '@/shared/storage/schema'
import { createCard } from './createCard'

const NUMBER = '12345-1234567-12345'

afterEach(() => {
  vi.useRealTimers()
})

describe('createCard', () => {
  it('名前・番号・作成時刻のカードを作る', () => {
    expect(createCard('うし太郎', NUMBER, 1_700_000_000_000)).toEqual({
      name: 'うし太郎',
      number: NUMBER,
      createdAt: 1_700_000_000_000,
    })
  })

  it('名前の前後の空白を除く', () => {
    expect(createCard('  うし太郎  ', NUMBER, 1).name).toBe('うし太郎')
  })

  it('作成時刻を省くと、いまの時刻になる', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(1_700_000_000_000))

    expect(createCard('うし太郎', NUMBER).createdAt).toBe(1_700_000_000_000)
  })

  it('できあがったカードは、保存データのスキーマを満たす', () => {
    expect(cardSchema.safeParse(createCard('うし太郎', NUMBER, 1)).success).toBe(true)
  })

  it('名前が不正なら、エラーにする', () => {
    expect(() => createCard('', NUMBER, 1)).toThrow()
    expect(() => createCard('   ', NUMBER, 1)).toThrow()
    expect(() => createCard('あ'.repeat(11), NUMBER, 1)).toThrow()
  })

  it('番号の形式が不正なら、エラーにする', () => {
    expect(() => createCard('うし太郎', '1234', 1)).toThrow()
  })
})
