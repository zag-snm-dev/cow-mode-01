/** 乱数のバイト列を返す関数(テストで差し替える) */
export type RandomBytes = (length: number) => Uint8Array

const defaultRandomBytes: RandomBytes = (length) => crypto.getRandomValues(new Uint8Array(length))

const GROUPS = [5, 7, 5]
const DIGIT_COUNT = GROUPS.reduce((total, size) => total + size, 0)

// 0〜255 を 10 で割ると、0〜5 が 1 回多く出る(256 は 10 で割り切れない)。
// 偏りを出さないよう、250 以上は捨てて、引き直す
const REJECT_FROM = 250

/** Luhn 検算(カード番号の検算)に通るか */
export function isLuhnValid(digits: string): boolean {
  let sum = 0
  let doubled = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = digits.charCodeAt(i) - 48
    if (doubled) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    doubled = !doubled
  }
  return sum % 10 === 0
}

/** 偏りのない、0〜9 の数字を count 個(文字列)作る */
export function randomDigits(count: number, randomBytes: RandomBytes = defaultRandomBytes): string {
  let digits = ''
  while (digits.length < count) {
    for (const byte of randomBytes(count * 2)) {
      if (byte >= REJECT_FROM) continue
      digits += String(byte % 10)
      if (digits.length === count) break
    }
  }
  return digits
}

/**
 * 架空のカード番号(5桁-7桁-5桁)を作る。
 * 暗号論的乱数を使い、Luhn 検算に通らない番号だけを返す
 * (実在するカード番号と、偶然一致しないようにするため)
 */
export function generateCardNumber(randomBytes: RandomBytes = defaultRandomBytes): string {
  let digits: string
  do {
    digits = randomDigits(DIGIT_COUNT, randomBytes)
  } while (isLuhnValid(digits))

  const [first, second] = GROUPS
  return [
    digits.slice(0, first),
    digits.slice(first, first + second),
    digits.slice(first + second),
  ].join('-')
}
