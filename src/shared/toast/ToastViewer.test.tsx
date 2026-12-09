import { act, render, screen } from '@testing-library/react'
import { LAYOUT_COPY } from '@/shared/components/layoutCopy'
import { TOAST_ERROR_MS, TOAST_EXIT_MS, TOAST_SUCCESS_MS } from '@/shared/constants'
import { ToastViewer } from './ToastViewer'
import { showToast } from './toastStore'

function getStatus() {
  return screen.getByRole('status', { name: LAYOUT_COPY.toast })
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
})

describe('ToastViewer', () => {
  it('通知がないとき、「通知」の領域は空で、エラーの領域は出ない', () => {
    render(<ToastViewer />)

    expect(getStatus()).toBeEmptyDOMElement()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('成功の通知を、「通知」の領域に出す(alert にはしない)', () => {
    render(<ToastViewer />)

    act(() => showToast('success', '商品をカートに追加しました'))

    expect(getStatus()).toHaveTextContent('商品をカートに追加しました')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('エラーの通知を、role="alert" で出す(「通知」の領域は空のまま)', () => {
    render(<ToastViewer />)

    act(() => showToast('error', 'カートに追加できませんでした'))

    expect(screen.getByRole('alert')).toHaveTextContent('カートに追加できませんでした')
    expect(getStatus()).toBeEmptyDOMElement()
  })

  it('画面の上部に固定して出す', () => {
    const { container } = render(<ToastViewer />)

    expect(container.firstElementChild).toHaveClass('fixed', 'top-0')
  })

  describe('消える', () => {
    it('成功は 3秒後に消える動きになり、0.2秒後に消える', () => {
      render(<ToastViewer />)
      act(() => showToast('success', '追加しました'))

      advance(TOAST_SUCCESS_MS - 1)
      expect(getStatus()).toHaveTextContent('追加しました')

      advance(1)
      expect(getStatus()).toHaveTextContent('追加しました') // 消える動きの最中

      advance(TOAST_EXIT_MS)
      expect(getStatus()).toBeEmptyDOMElement()
    })

    it('エラーは、成功より長く出て、8秒後に消える', () => {
      render(<ToastViewer />)
      act(() => showToast('error', '失敗しました'))

      advance(TOAST_SUCCESS_MS + TOAST_EXIT_MS)
      expect(screen.getByRole('alert')).toBeInTheDocument()

      advance(TOAST_ERROR_MS - TOAST_SUCCESS_MS)
      advance(TOAST_EXIT_MS)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('置き換え', () => {
    it('新しい通知が、いまの通知を置き換える(1つだけ出る)', () => {
      render(<ToastViewer />)
      act(() => showToast('success', 'A'))

      act(() => showToast('success', 'B'))

      expect(getStatus()).toHaveTextContent('B')
      expect(getStatus()).not.toHaveTextContent('A')
    })

    it('エラーが、成功の通知を置き換える(逆も)', () => {
      render(<ToastViewer />)
      act(() => showToast('success', 'A'))

      act(() => showToast('error', 'B'))
      expect(screen.getByRole('alert')).toHaveTextContent('B')
      expect(getStatus()).toBeEmptyDOMElement()

      act(() => showToast('success', 'C'))
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(getStatus()).toHaveTextContent('C')
    })
  })

  describe('動き', () => {
    it('出るときは「出る動き」、消えるときは「消える動き」を付ける', () => {
      render(<ToastViewer />)
      act(() => showToast('success', '追加しました'))
      const body = () => getStatus().firstElementChild

      expect(body()).toHaveClass('animate-toast-in')
      expect(body()).not.toHaveClass('animate-toast-out')

      advance(TOAST_SUCCESS_MS)

      expect(body()).toHaveClass('animate-toast-out')
      expect(body()).not.toHaveClass('animate-toast-in')
    })

    it('動きを減らす設定のときは、動きを付けない(motion-reduce:animate-none)', () => {
      render(<ToastViewer />)
      act(() => showToast('success', '追加しました'))

      expect(getStatus().firstElementChild).toHaveClass('motion-reduce:animate-none')
    })
  })

  it('アンマウントしたあとに通知が出ても、エラーにならない', () => {
    const { unmount } = render(<ToastViewer />)
    unmount()

    expect(() => act(() => showToast('success', 'a'))).not.toThrow()
  })
})
