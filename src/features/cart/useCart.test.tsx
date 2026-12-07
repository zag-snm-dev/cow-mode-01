import { act, renderHook } from '@testing-library/react'
import { createInitialAppData, type CartItem } from '@/shared/storage/schema'
import { SAMPLE_CARD } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { useCart } from './useCart'

const NAME = 'app:main'

function line(productId: number, quantity: number, priceYen: number): CartItem {
  return {
    productId,
    name: `商品${productId}`,
    priceYen,
    quantity,
    imageUrl: `https://cdn.dummyjson.com/${productId}.webp`,
  }
}

describe('useCart', () => {
  it('カートが空のとき、空で、点数も合計も 0', () => {
    const { result } = renderHook(() => useCart())

    expect(result.current.cart).toEqual([])
    expect(result.current.isEmpty).toBe(true)
    expect(result.current.totalQuantity).toBe(0)
    expect(result.current.totalYen).toBe(0)
  })

  it('点数は数量の合計、合計は小計の合計', () => {
    otherTab.write(NAME, {
      ...createInitialAppData(),
      card: SAMPLE_CARD,
      cart: [line(1, 2, 1500), line(2, 1, 800)],
    })

    const { result } = renderHook(() => useCart())

    expect(result.current.isEmpty).toBe(false)
    expect(result.current.totalQuantity).toBe(3)
    expect(result.current.totalYen).toBe(3800)
  })

  it('addToCart すると、再描画して、カート・点数・合計が変わる', () => {
    const { result } = renderHook(() => useCart())

    act(() => {
      result.current.addToCart(line(1, 1, 1500))
    })
    act(() => {
      result.current.addToCart(line(1, 1, 1500))
    })

    expect(result.current.cart).toEqual([line(1, 2, 1500)])
    expect(result.current.totalQuantity).toBe(2)
    expect(result.current.totalYen).toBe(3000)
  })

  it('setQuantity・removeFromCart も、画面に反映される', () => {
    otherTab.write(NAME, {
      ...createInitialAppData(),
      card: SAMPLE_CARD,
      cart: [line(1, 1, 1500), line(2, 1, 800)],
    })
    const { result } = renderHook(() => useCart())

    act(() => {
      result.current.setQuantity(1, 3)
    })
    expect(result.current.totalQuantity).toBe(4)

    act(() => {
      result.current.removeFromCart(2)
    })
    expect(result.current.cart).toEqual([line(1, 3, 1500)])
    expect(result.current.totalYen).toBe(4500)
  })

  it('他のタブでカートが変わると、自動で反映される', () => {
    const { result } = renderHook(() => useCart())

    act(() => {
      otherTab.writeAndNotify(NAME, {
        ...createInitialAppData(),
        card: SAMPLE_CARD,
        cart: [line(3, 2, 500)],
      })
    })

    expect(result.current.totalQuantity).toBe(2)
    expect(result.current.totalYen).toBe(1000)
  })

  it('操作の関数は、描画のたびに作り直されない', () => {
    const { result, rerender } = renderHook(() => useCart())
    const first = result.current

    rerender()

    expect(result.current.addToCart).toBe(first.addToCart)
    expect(result.current.setQuantity).toBe(first.setQuantity)
    expect(result.current.removeFromCart).toBe(first.removeFromCart)
  })
})
