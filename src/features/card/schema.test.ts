import { cardNameSchema } from './schema'

describe('cardNameSchema', () => {
  it('前後の空白を除いた名前を返す', () => {
    expect(cardNameSchema.parse('  うし太郎  ')).toBe('うし太郎')
  })

  it('全角の空白も、前後は除く', () => {
    expect(cardNameSchema.parse('　うし太郎　')).toBe('うし太郎')
  })

  it('名前の間の空白は、そのまま残す', () => {
    expect(cardNameSchema.parse('う し')).toBe('う し')
  })

  it('1〜10字を受け付ける', () => {
    expect(cardNameSchema.safeParse('あ').success).toBe(true)
    expect(cardNameSchema.safeParse('あ'.repeat(10)).success).toBe(true)
  })

  it.each([
    ['空文字', ''],
    ['半角の空白だけ', '   '],
    ['全角の空白だけ', '　　　'],
    ['11字', 'あ'.repeat(11)],
  ])('%s は受け付けない', (_label, value) => {
    expect(cardNameSchema.safeParse(value).success).toBe(false)
  })

  it('空白を除いた長さで数える(空白を含めて11字でも、除いて10字なら受け付ける)', () => {
    expect(cardNameSchema.safeParse(`  ${'あ'.repeat(10)}  `).success).toBe(true)
  })

  it('絵文字は、1つを1字と数える', () => {
    expect(cardNameSchema.safeParse('🐮'.repeat(10)).success).toBe(true)
    expect(cardNameSchema.safeParse('🐮'.repeat(11)).success).toBe(false)
  })

  it('エラーの文言は、1〜10文字を知らせる', () => {
    const result = cardNameSchema.safeParse('')

    expect(result.error?.issues[0]?.message).toBe('1〜10文字で入力してください')
  })
})
