import type { Order } from '@/shared/storage/schema'
import { SAMPLE_CART_ITEM } from '@/test/fixtures'
import { latestOrder, sortOrdersNewestFirst, summarizeHistory } from './selectors'

function order(id: string, paidAt: number): Order {
  return { id, paidAt, items: [SAMPLE_CART_ITEM], totalYen: 1000 }
}

describe('latestOrder', () => {
  it('履歴がなければ、undefined', () => {
    expect(latestOrder([])).toBeUndefined()
  })

  it('1件なら、その注文', () => {
    const only = order('a', 5)

    expect(latestOrder([only])).toBe(only)
  })

  it('決済日時がいちばん新しい注文を選ぶ(並びの順番に関わらず)', () => {
    const old = order('old', 1)
    const newest = order('newest', 9)
    const middle = order('middle', 5)

    expect(latestOrder([old, newest, middle])).toBe(newest)
    expect(latestOrder([newest, middle, old])).toBe(newest)
    expect(latestOrder([middle, old, newest])).toBe(newest)
  })

  it('決済日時が同じなら、あとから保存した(後ろの)注文を選ぶ', () => {
    const first = order('first', 9)
    const second = order('second', 9)

    expect(latestOrder([first, second])).toBe(second)
    expect(latestOrder([second, first])).toBe(first)
  })

  it('元の配列を、変えない', () => {
    const history = Object.freeze([order('a', 2), order('b', 1)])

    expect(() => latestOrder(history)).not.toThrow()
    expect(history.map((entry) => entry.id)).toEqual(['a', 'b'])
  })
})

describe('sortOrdersNewestFirst', () => {
  it('履歴が空なら、空', () => {
    expect(sortOrdersNewestFirst([])).toEqual([])
  })

  it('決済日時の新しい順に並べる', () => {
    const history = [order('old', 1), order('newest', 9), order('middle', 5)]

    expect(sortOrdersNewestFirst(history).map((entry) => entry.id)).toEqual([
      'newest',
      'middle',
      'old',
    ])
  })

  it('決済日時が同じなら、あとから保存した(後ろの)注文を先にする', () => {
    const history = [order('first', 9), order('second', 9), order('third', 9)]

    expect(sortOrdersNewestFirst(history).map((entry) => entry.id)).toEqual([
      'third',
      'second',
      'first',
    ])
  })

  it('同じ日時と、ちがう日時が混ざっていても、規則どおりに並ぶ', () => {
    const history = [order('a', 5), order('b', 9), order('c', 9), order('d', 1)]

    expect(sortOrdersNewestFirst(history).map((entry) => entry.id)).toEqual(['c', 'b', 'a', 'd'])
  })

  it('元の配列を、変えない(注文のオブジェクトも、そのまま)', () => {
    const first = order('a', 2)
    const history = Object.freeze([first, order('b', 9)])

    const sorted = sortOrdersNewestFirst(history)

    expect(history.map((entry) => entry.id)).toEqual(['a', 'b'])
    expect(sorted[1]).toBe(first)
  })
})

describe('summarizeHistory', () => {
  it('履歴がなければ、0回・0円', () => {
    expect(summarizeHistory([])).toEqual({ orderCount: 0, totalYen: 0 })
  })

  it('決済回数と、総決済額(各注文の合計の和)を出す', () => {
    const history = [
      { ...order('a', 1), totalYen: 3800 },
      { ...order('b', 2), totalYen: 1000 },
      { ...order('c', 3), totalYen: 200 },
    ]

    expect(summarizeHistory(history)).toEqual({ orderCount: 3, totalYen: 5000 })
  })

  it('大きな金額を、たくさん足しても、正確に扱える整数に収まる', () => {
    const history = Array.from({ length: 10 }, (_, index) => ({
      ...order(`o${index}`, index),
      totalYen: 989_999_999_901,
    }))

    const { totalYen } = summarizeHistory(history)

    expect(totalYen).toBe(9_899_999_999_010)
    expect(Number.isSafeInteger(totalYen)).toBe(true)
  })

  it('元の配列を、変えない', () => {
    const history = Object.freeze([order('a', 1)])

    expect(() => summarizeHistory(history)).not.toThrow()
  })
})
