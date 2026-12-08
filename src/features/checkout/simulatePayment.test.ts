import { CHECKOUT_DELAY_MS } from '@/shared/constants'
import { simulatePayment } from './simulatePayment'

beforeEach(() => {
  vi.useFakeTimers()
})

describe('simulatePayment', () => {
  it('既定の待ち時間は、1秒', () => {
    expect(CHECKOUT_DELAY_MS).toBe(1000)
  })

  it('1秒たつまで、終わらない', async () => {
    let done = false
    void simulatePayment().then(() => {
      done = true
    })

    await vi.advanceTimersByTimeAsync(CHECKOUT_DELAY_MS - 1)
    expect(done).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    expect(done).toBe(true)
  })

  it('待ち時間を、引数で指定できる', async () => {
    let done = false
    void simulatePayment(50).then(() => {
      done = true
    })

    await vi.advanceTimersByTimeAsync(49)
    expect(done).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    expect(done).toBe(true)
  })

  it('何も返さずに終わる(成功だけ。失敗はしない)', async () => {
    const promise = simulatePayment(10)

    await vi.advanceTimersByTimeAsync(10)

    await expect(promise).resolves.toBeUndefined()
  })
})
