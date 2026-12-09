import { TOAST_ERROR_MS, TOAST_EXIT_MS, TOAST_SUCCESS_MS } from '@/shared/constants'
import { getToast, showToast, subscribeToast, toastDuration } from './toastStore'

beforeEach(() => {
  vi.useFakeTimers()
})

describe('toastStore', () => {
  describe('表示', () => {
    it('通知がないとき、null', () => {
      expect(getToast()).toBeNull()
    })

    it('showToast した通知を、種類・文言つきで返す(消える動きの最中ではない)', () => {
      showToast('success', '商品をカートに追加しました')

      expect(getToast()).toMatchObject({
        kind: 'success',
        message: '商品をカートに追加しました',
        leaving: false,
      })
    })

    it('変わらない間は、同じオブジェクトを返す', () => {
      showToast('success', 'a')

      expect(getToast()).toBe(getToast())
    })

    it('通知のたびに、新しい id になる', () => {
      showToast('success', 'a')
      const first = getToast()?.id
      showToast('success', 'b')

      expect(getToast()?.id).not.toBe(first)
    })
  })

  describe('消える時間', () => {
    it('成功は 3秒後に消え始め、0.2秒の動きのあと、取り除かれる', () => {
      showToast('success', 'a')

      vi.advanceTimersByTime(TOAST_SUCCESS_MS - 1)
      expect(getToast()?.leaving).toBe(false)

      vi.advanceTimersByTime(1)
      expect(getToast()?.leaving).toBe(true)

      vi.advanceTimersByTime(TOAST_EXIT_MS - 1)
      expect(getToast()).not.toBeNull()

      vi.advanceTimersByTime(1)
      expect(getToast()).toBeNull()
    })

    it('エラーは 8秒後に消え始める', () => {
      showToast('error', 'e')

      vi.advanceTimersByTime(TOAST_ERROR_MS - 1)
      expect(getToast()?.leaving).toBe(false)

      vi.advanceTimersByTime(1)
      expect(getToast()?.leaving).toBe(true)

      vi.advanceTimersByTime(TOAST_EXIT_MS)
      expect(getToast()).toBeNull()
    })

    it('エラーは、成功より長く表示する', () => {
      expect(toastDuration('success')).toBe(3000)
      expect(toastDuration('error')).toBe(8000)
      expect(toastDuration('error')).toBeGreaterThan(toastDuration('success'))
    })

    it('成功の通知が消えたあとも、エラーの通知は、まだ残っている', () => {
      showToast('error', 'e')

      vi.advanceTimersByTime(TOAST_SUCCESS_MS + TOAST_EXIT_MS)

      expect(getToast()).toMatchObject({ kind: 'error', leaving: false })
    })
  })

  describe('置き換え', () => {
    it('新しい通知は、いまの通知を置き換える(重ねない)', () => {
      showToast('success', 'A')
      showToast('error', 'B')

      expect(getToast()).toMatchObject({ kind: 'error', message: 'B' })
    })

    it('前の通知の消えるタイマーは、止まる(新しい通知を、早く消さない)', () => {
      showToast('success', 'A')
      vi.advanceTimersByTime(1000)
      showToast('success', 'B')

      vi.advanceTimersByTime(TOAST_SUCCESS_MS - 1)
      expect(getToast()).toMatchObject({ message: 'B', leaving: false })

      vi.advanceTimersByTime(1)
      expect(getToast()?.leaving).toBe(true)
    })

    it('消える動きの最中に置き換えると、新しい通知は、消えない状態で出る', () => {
      showToast('success', 'A')
      vi.advanceTimersByTime(TOAST_SUCCESS_MS)
      expect(getToast()?.leaving).toBe(true)

      showToast('success', 'B')
      vi.advanceTimersByTime(TOAST_EXIT_MS + 50)

      expect(getToast()).toMatchObject({ message: 'B', leaving: false })
    })
  })

  describe('購読', () => {
    it('出たとき・消え始めたとき・取り除かれたときに、通知する', () => {
      const listener = vi.fn()
      subscribeToast(listener)

      showToast('success', 'a')
      expect(listener).toHaveBeenCalledTimes(1)

      vi.advanceTimersByTime(TOAST_SUCCESS_MS)
      expect(listener).toHaveBeenCalledTimes(2)

      vi.advanceTimersByTime(TOAST_EXIT_MS)
      expect(listener).toHaveBeenCalledTimes(3)
    })

    it('解除したあとは、通知しない', () => {
      const listener = vi.fn()
      const unsubscribe = subscribeToast(listener)

      unsubscribe()
      showToast('success', 'a')

      expect(listener).not.toHaveBeenCalled()
    })

    it('同じ関数を2回購読しても、片方の解除で、もう片方は残る', () => {
      const listener = vi.fn()
      const unsubscribeFirst = subscribeToast(listener)
      subscribeToast(listener)

      unsubscribeFirst()
      showToast('success', 'a')

      expect(listener).toHaveBeenCalledTimes(1)
    })
  })
})
