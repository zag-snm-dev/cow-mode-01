import type { Order } from '@/shared/storage/schema'
import { SAMPLE_CART_ITEM } from '@/test/fixtures'
import { latestOrder } from './selectors'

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
