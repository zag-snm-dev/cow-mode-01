import { PRICE_YEN_MAX, QUANTITY_MAX } from './constants'
import { calcSubtotal, calcTotal, formatYen, sumQuantity, usdToYen } from './money'

describe('usdToYen', () => {
  it.each([
    [0, 0],
    [1, 150],
    [100, 15000],
    [9.99, 1499], // 1498.5 → 切り上げ
    [0.01, 2], // 1.5 → 切り上げ
    [0.03, 5], // 4.5 → 切り上げ
    [0.02, 3], // ちょうど 3
  ])('%d ドルは %d 円', (usd, yen) => {
    expect(usdToYen(usd)).toBe(yen)
  })

  it('小数の誤差で、四捨五入がずれない', () => {
    // Math.round(usd * 150) とすると、次の値は 1 円ずれる
    // (例:0.41 * 150 は 61.5 ではなく 61.49999… になる)
    expect(usdToYen(0.41)).toBe(62)
    expect(usdToYen(0.57)).toBe(86)
    expect(usdToYen(1.13)).toBe(170)
    expect(usdToYen(19.99)).toBe(2999)
  })

  it('0.00〜1000.00 ドルの、すべてのセントで、正しい整数になる', () => {
    // 1セント = 1.5円。偶数セントはちょうど、奇数セントは 0.5 を切り上げた値になる
    for (let cents = 0; cents <= 100_000; cents++) {
      const expected = Math.floor((3 * cents + 1) / 2)
      expect(usdToYen(cents / 100)).toBe(expected)
    }
  })
})

describe('formatYen', () => {
  it.each([
    [0, '\u00A50'],
    [999, '\u00A5999'],
    [1000, '\u00A51,000'],
    [1234567, '\u00A51,234,567'],
    [PRICE_YEN_MAX, '\u00A59,999,999,999'],
  ])('%d は %s と表示する', (yen, expected) => {
    expect(formatYen(yen)).toBe(expected)
  })

  it('全角の ￥ を使わない', () => {
    expect(formatYen(1000)).not.toContain('\uFFE5')
  })
})

describe('calcSubtotal', () => {
  it('価格 × 数量', () => {
    expect(calcSubtotal({ priceYen: 1499, quantity: 3 })).toBe(4497)
  })

  it('価格が 0 円なら、0 円', () => {
    expect(calcSubtotal({ priceYen: 0, quantity: 99 })).toBe(0)
  })

  it('価格の上限 × 数量の上限が、正確に扱える整数に収まる', () => {
    const subtotal = calcSubtotal({ priceYen: PRICE_YEN_MAX, quantity: QUANTITY_MAX })

    expect(Number.isSafeInteger(subtotal)).toBe(true)
    expect(subtotal).toBe(989_999_999_901)
  })
})

describe('calcTotal', () => {
  it('カートが空なら、0 円', () => {
    expect(calcTotal([])).toBe(0)
  })

  it('各行の小計を足す', () => {
    const items = [
      { priceYen: 1499, quantity: 2 },
      { priceYen: 300, quantity: 1 },
    ]

    expect(calcTotal(items)).toBe(3298)
  })

  it('上限の行を複数足しても、正確に扱える整数に収まる', () => {
    const items = Array.from({ length: 10 }, () => ({
      priceYen: PRICE_YEN_MAX,
      quantity: QUANTITY_MAX,
    }))
    const total = calcTotal(items)

    expect(Number.isSafeInteger(total)).toBe(true)
    expect(total).toBe(9_899_999_999_010)
  })
})

describe('sumQuantity', () => {
  it('カートが空なら、0', () => {
    expect(sumQuantity([])).toBe(0)
  })

  it('数量を足す(行の数ではない)', () => {
    expect(sumQuantity([{ quantity: 2 }, { quantity: 3 }, { quantity: 1 }])).toBe(6)
  })
})
