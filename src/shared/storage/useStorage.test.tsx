import { act, renderHook } from '@testing-library/react'
import { SAMPLE_APP_DATA } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { createInitialAppData } from './schema'
import { save } from './storage'
import { useStorage } from './useStorage'

const NAME = 'app:main'

describe('useStorage', () => {
  it('保存がないとき、初期値を返す', () => {
    const { result } = renderHook(() => useStorage(NAME))

    expect(result.current).toEqual(createInitialAppData())
  })

  it('保存済みの内容を返す', () => {
    otherTab.write(NAME, SAMPLE_APP_DATA)

    const { result } = renderHook(() => useStorage(NAME))

    expect(result.current).toEqual(SAMPLE_APP_DATA)
  })

  it('このタブで保存されると、再描画して、新しい値になる', () => {
    const { result } = renderHook(() => useStorage(NAME))

    act(() => {
      save(NAME, SAMPLE_APP_DATA)
    })

    expect(result.current).toEqual(SAMPLE_APP_DATA)
  })

  it('他のタブの変更(storage イベント)で、自動で再描画される', () => {
    const { result } = renderHook(() => useStorage(NAME))

    act(() => {
      otherTab.writeAndNotify(NAME, SAMPLE_APP_DATA)
    })

    expect(result.current).toEqual(SAMPLE_APP_DATA)
  })

  it('変更がなければ、再描画しても同じオブジェクトで、描画が増え続けない', () => {
    let renderCount = 0
    const { result, rerender } = renderHook(() => {
      renderCount++
      return useStorage(NAME)
    })
    const first = result.current

    rerender()

    expect(result.current).toBe(first)
    expect(renderCount).toBe(2)
  })

  it('アンマウントしたあとは、変更を受け取らない', () => {
    let renderCount = 0
    const { unmount } = renderHook(() => {
      renderCount++
      return useStorage(NAME)
    })
    unmount()
    const countAfterUnmount = renderCount

    save(NAME, SAMPLE_APP_DATA)

    expect(renderCount).toBe(countAfterUnmount)
  })

  it('2か所で使っても、同じ内容になる', () => {
    const a = renderHook(() => useStorage(NAME))
    const b = renderHook(() => useStorage(NAME))

    act(() => {
      save(NAME, SAMPLE_APP_DATA)
    })

    expect(a.result.current).toBe(b.result.current)
  })
})
