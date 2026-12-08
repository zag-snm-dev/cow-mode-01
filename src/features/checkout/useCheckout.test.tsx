import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { createInitialAppData, type AppData, type CartItem } from '@/shared/storage/schema'
import { load } from '@/shared/storage/storage'
import { SAMPLE_CARD } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { CHECKOUT_ERROR_MESSAGES } from './errors'
import { simulatePayment } from './simulatePayment'
import { useCheckout } from './useCheckout'

vi.mock('./simulatePayment', () => ({ simulatePayment: vi.fn() }))

const NAME = 'app:main'

function line(productId: number, quantity = 1): CartItem {
  return {
    productId,
    name: `商品${productId}`,
    priceYen: 1000,
    quantity,
    imageUrl: `https://cdn.dummyjson.com/${productId}.webp`,
  }
}

function givenData(patch: Partial<AppData>) {
  otherTab.write(NAME, { ...createInitialAppData(), ...patch })
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

/** 待ち時間を、自分で終わらせられるようにする */
function holdPayment() {
  let release!: () => void
  const promise = new Promise<void>((resolve) => {
    release = resolve
  })
  vi.mocked(simulatePayment).mockReturnValueOnce(promise)
  return { release: () => release() }
}

beforeEach(() => {
  vi.mocked(simulatePayment).mockReset()
  vi.mocked(simulatePayment).mockResolvedValue(undefined)
})

describe('useCheckout', () => {
  it('はじめは、処理中でも、エラーでもない', () => {
    const { result } = renderHook(() => useCheckout(), { wrapper })

    expect(result.current.isPending).toBe(false)
    expect(result.current.errorMessage).toBeNull()
  })

  it('実行すると処理中になり、待ち時間のあとで確定して、onSuccess に注文を渡す', async () => {
    givenData({ card: SAMPLE_CARD, cart: [line(1, 2)] })
    const onSuccess = vi.fn()
    const payment = holdPayment()
    const { result } = renderHook(() => useCheckout({ onSuccess }), { wrapper })

    act(() => {
      result.current.checkout()
    })

    await waitFor(() => expect(result.current.isPending).toBe(true))
    expect(onSuccess).not.toHaveBeenCalled()
    expect(load(NAME).cart).toHaveLength(1) // 待ち時間の間は、まだ確定していない

    await act(async () => {
      payment.release()
    })

    await waitFor(() => expect(result.current.isPending).toBe(false))
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(onSuccess).toHaveBeenCalledWith(expect.objectContaining({ totalYen: 2000 }))
    expect(load(NAME).cart).toEqual([])
    expect(load(NAME).history).toHaveLength(1)
    expect(result.current.errorMessage).toBeNull()
  })

  describe('二重の実行', () => {
    it('同じ瞬間に2回呼んでも、決済は1回', async () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })
      const { result } = renderHook(() => useCheckout(), { wrapper })

      act(() => {
        result.current.checkout()
        result.current.checkout()
      })

      await waitFor(() => expect(result.current.isPending).toBe(false))
      expect(simulatePayment).toHaveBeenCalledTimes(1)
      expect(load(NAME).history).toHaveLength(1)
    })

    it('処理中に、もう一度呼んでも、無視する', async () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })
      const payment = holdPayment()
      const { result } = renderHook(() => useCheckout(), { wrapper })
      act(() => {
        result.current.checkout()
      })

      act(() => {
        result.current.checkout()
      })
      await act(async () => {
        payment.release()
      })

      await waitFor(() => expect(result.current.isPending).toBe(false))
      expect(simulatePayment).toHaveBeenCalledTimes(1)
      expect(load(NAME).history).toHaveLength(1)
    })

    it('終わったあとに呼んでも、決済しない(カートが空)', async () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })
      const { result } = renderHook(() => useCheckout(), { wrapper })
      act(() => {
        result.current.checkout()
      })
      await waitFor(() => expect(result.current.isPending).toBe(false))

      act(() => {
        result.current.checkout()
      })

      await waitFor(() =>
        expect(result.current.errorMessage).toBe(CHECKOUT_ERROR_MESSAGES['empty-cart']),
      )
      expect(load(NAME).history).toHaveLength(1)
    })
  })

  describe('失敗', () => {
    it('カードがなければ、その文言を返し、onSuccess は呼ばない', async () => {
      givenData({ cart: [line(1)] })
      const onSuccess = vi.fn()
      const { result } = renderHook(() => useCheckout({ onSuccess }), { wrapper })

      act(() => {
        result.current.checkout()
      })

      await waitFor(() =>
        expect(result.current.errorMessage).toBe(CHECKOUT_ERROR_MESSAGES['no-card']),
      )
      expect(result.current.isPending).toBe(false)
      expect(onSuccess).not.toHaveBeenCalled()
      expect(load(NAME).cart).toHaveLength(1)
    })

    it('容量がいっぱいなら、その文言を返し、カートは残る。空きができたら、再試行で成功する', async () => {
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })
      load(NAME)
      const onSuccess = vi.fn()
      const { result } = renderHook(() => useCheckout({ onSuccess }), { wrapper })
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError')
      })

      act(() => {
        result.current.checkout()
      })

      await waitFor(() => expect(result.current.errorMessage).toBe(CHECKOUT_ERROR_MESSAGES.quota))
      expect(load(NAME).cart).toEqual([line(1)])
      expect(load(NAME).history).toEqual([])
      expect(onSuccess).not.toHaveBeenCalled()

      vi.restoreAllMocks()
      vi.mocked(simulatePayment).mockResolvedValue(undefined)
      act(() => {
        result.current.checkout()
      })

      // 再試行が始まると、前のエラーは消える
      await waitFor(() => expect(result.current.errorMessage).toBeNull())
      await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
      expect(load(NAME).cart).toEqual([])
      expect(result.current.errorMessage).toBeNull()
    })

    it('想定外の失敗は、一般的な文言を返し、原因をコンソールに残す', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      givenData({ card: SAMPLE_CARD, cart: [line(1)] })
      vi.mocked(simulatePayment).mockRejectedValueOnce(new Error('boom'))
      const { result } = renderHook(() => useCheckout(), { wrapper })

      act(() => {
        result.current.checkout()
      })

      await waitFor(() => expect(result.current.errorMessage).toBe(CHECKOUT_ERROR_MESSAGES.unknown))
      expect(consoleError).toHaveBeenCalledTimes(1)
      expect(load(NAME).cart).toHaveLength(1)
    })

    it('失敗のあとも、もう一度実行できる(処理中の印が、残らない)', async () => {
      givenData({ cart: [line(1)] })
      const { result } = renderHook(() => useCheckout(), { wrapper })
      act(() => {
        result.current.checkout()
      })
      await waitFor(() => expect(result.current.errorMessage).not.toBeNull())

      const payment = holdPayment()
      act(() => {
        result.current.checkout()
      })

      await waitFor(() => expect(result.current.isPending).toBe(true))

      await act(async () => {
        payment.release()
      })

      await waitFor(() => expect(result.current.isPending).toBe(false))
      expect(simulatePayment).toHaveBeenCalledTimes(2)
    })
  })

  it('checkout の関数は、描画のたびに作り直されない', () => {
    const { result, rerender } = renderHook(() => useCheckout(), { wrapper })
    const first = result.current.checkout

    rerender()

    expect(result.current.checkout).toBe(first)
  })
})
