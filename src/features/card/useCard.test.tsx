import { act, renderHook } from '@testing-library/react'
import { StorageQuotaError } from '@/shared/storage/errors'
import { createInitialAppData } from '@/shared/storage/schema'
import { SAMPLE_APP_DATA, SAMPLE_CARD, SAMPLE_CART_ITEM, SAMPLE_ORDER } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { useCard } from './useCard'

const NAME = 'app:main'

function readSaved() {
  return JSON.parse(localStorage.getItem(NAME) ?? 'null')
}

describe('useCard', () => {
  it('カードがないとき、null', () => {
    const { result } = renderHook(() => useCard())

    expect(result.current.card).toBeNull()
  })

  it('保存したカードを返し、保存先にも書く', () => {
    const { result } = renderHook(() => useCard())

    act(() => {
      result.current.saveCard(SAMPLE_CARD)
    })

    expect(result.current.card).toEqual(SAMPLE_CARD)
    expect(readSaved().card).toEqual(SAMPLE_CARD)
  })

  it('他のタブで作られたカードを、自動で反映する', () => {
    const { result } = renderHook(() => useCard())

    act(() => {
      otherTab.writeAndNotify(NAME, SAMPLE_APP_DATA)
    })

    expect(result.current.card).toEqual(SAMPLE_CARD)
  })

  it('通知が届く前の、他のタブのカート・履歴を消さない', () => {
    const { result } = renderHook(() => useCard())
    otherTab.write(NAME, {
      ...createInitialAppData(),
      cart: [SAMPLE_CART_ITEM],
      history: [SAMPLE_ORDER],
    })

    act(() => {
      result.current.saveCard(SAMPLE_CARD)
    })

    const saved = readSaved()
    expect(saved.card).toEqual(SAMPLE_CARD)
    expect(saved.cart).toEqual([SAMPLE_CART_ITEM])
    expect(saved.history).toEqual([SAMPLE_ORDER])
  })

  it('容量がいっぱいのとき、StorageQuotaError になり、カードは作られない', () => {
    const { result } = renderHook(() => useCard())
    // 保存先の判定が済んでから、書き込みを失敗させる
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    expect(() => result.current.saveCard(SAMPLE_CARD)).toThrow(StorageQuotaError)
    expect(result.current.card).toBeNull()
  })

  it('saveCard は、描画のたびに作り直されない', () => {
    const { result, rerender } = renderHook(() => useCard())
    const first = result.current.saveCard

    rerender()

    expect(result.current.saveCard).toBe(first)
  })
})
