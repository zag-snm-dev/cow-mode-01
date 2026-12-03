import {
  generateCardNumber,
  isLuhnValid,
  randomDigits,
  type RandomBytes,
} from './generateCardNumber'

/** 呼ばれるたびに、決めておいたバイト列を、1つずつ返す乱数 */
function fromChunks(chunks: number[][]): RandomBytes {
  let index = 0
  return () => {
    const chunk = chunks[index++]
    if (chunk === undefined) throw new Error('用意した乱数を、使いきった')
    return Uint8Array.from(chunk)
  }
}

describe('isLuhnValid', () => {
  it.each(['79927398713', '4539578763621486', '12345123456712347'])('%s は通る', (digits) => {
    expect(isLuhnValid(digits)).toBe(true)
  })

  it.each(['79927398710', '4539578763621487', '31415926535897932'])('%s は通らない', (digits) => {
    expect(isLuhnValid(digits)).toBe(false)
  })
})

describe('randomDigits', () => {
  it('250 以上のバイトは捨て、残りは 10 で割った余りを数字にする', () => {
    // 255・250・254 は捨てる。243 → 3、249 → 9(250 の手前までは使う)
    const bytes = [255, 250, 254, 243, 1, 4, 1, 5, 249, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2]

    expect(randomDigits(17, fromChunks([bytes]))).toBe('31415926535897932')
  })

  it('0〜255 を同じ回数ずつ出す乱数でも、各数字が同じ回数になる(偏りがない)', () => {
    // 単純に「バイトを 10 で割った余り」にすると、0〜5 が 26 回、6〜9 が 25 回になる
    const all = Array.from({ length: 25_600 }, (_, i) => i % 256)
    const digits = randomDigits(25_000, fromChunks([all]))

    const counts = Array.from({ length: 10 }, (_, digit) => digits.split(String(digit)).length - 1)
    expect(counts).toEqual(Array.from({ length: 10 }, () => 2500))
  })

  it('乱数が足りなければ、続けて受け取る', () => {
    const chunks = [
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 0],
      [255, 1, 2, 3, 4, 5, 6, 7],
    ]

    expect(randomDigits(17, fromChunks(chunks))).toBe('12345678901234567')
  })
})

describe('generateCardNumber', () => {
  it('5桁-7桁-5桁の形式になる', () => {
    for (let i = 0; i < 1000; i++) {
      expect(generateCardNumber()).toMatch(/^\d{5}-\d{7}-\d{5}$/)
    }
  })

  it('Luhn 検算に、通らない', () => {
    for (let i = 0; i < 1000; i++) {
      const digits = generateCardNumber().replaceAll('-', '')

      expect(isLuhnValid(digits)).toBe(false)
    }
  })

  it('Luhn 検算に通る番号ができたら、捨てて、引き直す', () => {
    const valid = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 6, 7, 1, 2, 3, 4, 7]
    const invalid = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2]

    expect(isLuhnValid(valid.join(''))).toBe(true)
    expect(generateCardNumber(fromChunks([valid, invalid]))).toBe('31415-9265358-97932')
  })

  it('Math.random は使わない(暗号論的乱数を使う)', () => {
    vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('Math.random は使わない')
    })

    expect(() => {
      for (let i = 0; i < 50; i++) generateCardNumber()
    }).not.toThrow()
  })

  it('毎回違う番号になる', () => {
    const numbers = Array.from({ length: 100 }, () => generateCardNumber())

    expect(new Set(numbers).size).toBe(100)
  })
})
