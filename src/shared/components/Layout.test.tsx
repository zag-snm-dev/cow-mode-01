import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { createInitialAppData, type CartItem } from '@/shared/storage/schema'
import { save } from '@/shared/storage/storage'
import { SAMPLE_APP_DATA, SAMPLE_CARD, SAMPLE_CART_ITEM, SAMPLE_CART_ITEM_2 } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { Layout } from './Layout'
import { LAYOUT_COPY } from './layoutCopy'
import { noticeState } from './notice'
import { showToast } from '@/shared/toast/toastStore'

const NAME = 'app:main'

function givenCard(cart: CartItem[] = []) {
  otherTab.write(NAME, { ...createInitialAppData(), card: SAMPLE_CARD, cart })
}

function renderLayout(entry: string | { pathname: string; state: unknown } = '/shop') {
  const router = createMemoryRouter(
    [
      {
        element: <Layout />,
        children: [
          { path: '/', element: <p>top page</p> },
          { path: '/shop', element: <p>shop page</p> },
          { path: '/cart', element: <p>cart page</p> },
          { path: '/mypage', element: <p>mypage page</p> },
        ],
      },
    ],
    { initialEntries: [entry] },
  )
  render(<RouterProvider router={router} />)
  return router
}

function getHeaderNav() {
  return screen.getByRole('navigation', { name: LAYOUT_COPY.mainNav })
}

function getTabBar() {
  return screen.getByRole('navigation', { name: LAYOUT_COPY.tabBar })
}

describe('Layout', () => {
  describe('ナビ・タブバー', () => {
    it('カードがあるとき、ヘッダーのナビとタブバーに、3つのリンクを出す', () => {
      givenCard()
      renderLayout()

      for (const nav of [getHeaderNav(), getTabBar()]) {
        const links = within(nav).getAllByRole('link')
        expect(links.map((link) => link.textContent)).toEqual(['お買い物', 'カート', 'マイページ'])
        expect(links.map((link) => link.getAttribute('href'))).toEqual([
          '/shop',
          '/cart',
          '/mypage',
        ])
      }
    })

    it('カードがないとき、ナビもタブバーも出さない(ロゴは出す)', () => {
      renderLayout()

      expect(
        screen.queryByRole('navigation', { name: LAYOUT_COPY.mainNav }),
      ).not.toBeInTheDocument()
      expect(screen.queryByRole('navigation', { name: LAYOUT_COPY.tabBar })).not.toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'COW MODE' })).toHaveAttribute('href', '/')
    })

    it('いまのページのリンクだけに、aria-current="page" が付く', () => {
      givenCard()
      renderLayout('/cart')

      for (const nav of [getHeaderNav(), getTabBar()]) {
        expect(within(nav).getByRole('link', { name: 'カート' })).toHaveAttribute(
          'aria-current',
          'page',
        )
        expect(within(nav).getByRole('link', { name: 'お買い物' })).not.toHaveAttribute(
          'aria-current',
        )
        expect(within(nav).getByRole('link', { name: 'マイページ' })).not.toHaveAttribute(
          'aria-current',
        )
      }
    })

    it('リンクを押すと、そのページに移る', async () => {
      const user = userEvent.setup()
      givenCard()
      const router = renderLayout('/shop')

      await user.click(within(getHeaderNav()).getByRole('link', { name: 'マイページ' }))

      expect(await screen.findByText('mypage page')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/mypage')
    })
  })

  describe('数量バッジ', () => {
    it('カートの数量の合計を、カートのリンクに出す(行の数ではない)', () => {
      givenCard([SAMPLE_CART_ITEM, SAMPLE_CART_ITEM_2]) // 2個 + 1個
      renderLayout()

      for (const nav of [getHeaderNav(), getTabBar()]) {
        const link = within(nav).getByRole('link', { name: /^カート\s*\(3点\)$/ })
        expect(within(link).getByText('3')).toBeInTheDocument()
      }
    })

    it('カートが空なら、バッジを出さない', () => {
      givenCard([])
      renderLayout()

      expect(within(getHeaderNav()).getByRole('link', { name: 'カート' })).toBeInTheDocument()
      expect(screen.queryByText(/点\)$/)).not.toBeInTheDocument()
    })

    it('カート以外のリンクには、バッジを出さない', () => {
      givenCard([SAMPLE_CART_ITEM])
      renderLayout()

      expect(within(getHeaderNav()).getByRole('link', { name: 'お買い物' })).toBeInTheDocument()
      expect(within(getHeaderNav()).getByRole('link', { name: 'マイページ' })).toBeInTheDocument()
    })

    it('99 を超えるときは、見た目は「99+」で、読み上げは本当の数', () => {
      givenCard([
        { ...SAMPLE_CART_ITEM, quantity: 99 },
        { ...SAMPLE_CART_ITEM_2, quantity: 99 },
      ])
      renderLayout()

      expect(within(getHeaderNav()).getByText('99+')).toBeInTheDocument()
      expect(
        within(getHeaderNav()).getByRole('link', { name: /^カート\s*\(198点\)$/ }),
      ).toBeInTheDocument()
    })

    it('カートが変わると、バッジも変わる', async () => {
      givenCard([SAMPLE_CART_ITEM])
      renderLayout()
      expect(
        within(getHeaderNav()).getByRole('link', { name: /^カート\s*\(2点\)$/ }),
      ).toBeInTheDocument()

      act(() => {
        save(NAME, { ...SAMPLE_APP_DATA, cart: [SAMPLE_CART_ITEM, SAMPLE_CART_ITEM_2] })
      })

      expect(
        await within(getHeaderNav()).findByRole('link', { name: /^カート\s*\(3点\)$/ }),
      ).toBeInTheDocument()
    })
  })

  describe('お知らせ', () => {
    it('移動に添えられたお知らせを、「お知らせ」の領域に表示する', () => {
      renderLayout({ pathname: '/shop', state: noticeState('履歴はありません') })

      const status = screen.getByRole('status', { name: LAYOUT_COPY.notice })
      expect(status).toHaveTextContent('履歴はありません')
    })

    it('お知らせがなければ、領域は空', () => {
      renderLayout()

      expect(screen.getByRole('status', { name: LAYOUT_COPY.notice })).toBeEmptyDOMElement()
    })

    it('閉じるボタンで消え、履歴の state も消え、フォーカスは本文に移る', async () => {
      const user = userEvent.setup()
      const router = renderLayout({ pathname: '/shop', state: noticeState('履歴はありません') })

      await user.click(screen.getByRole('button', { name: LAYOUT_COPY.closeNotice }))

      await waitFor(() => expect(screen.queryByText('履歴はありません')).not.toBeInTheDocument())
      expect(router.state.location.state).toBeNull()
      expect(router.state.historyAction).toBe('REPLACE')
      expect(router.state.location.pathname).toBe('/shop')
      expect(screen.getByRole('main')).toHaveFocus()
    })

    it('ほかのページへ移ると、お知らせは消える', async () => {
      const user = userEvent.setup()
      givenCard()
      renderLayout({ pathname: '/shop', state: noticeState('履歴はありません') })

      await user.click(within(getHeaderNav()).getByRole('link', { name: 'マイページ' }))

      await waitFor(() => expect(screen.queryByText('履歴はありません')).not.toBeInTheDocument())
    })
  })

  describe('本文へ移動', () => {
    it('Tab キーで最初に着くのは、「本文へ移動」のリンク', async () => {
      const user = userEvent.setup()
      givenCard()
      renderLayout()

      await user.tab()

      expect(screen.getByRole('link', { name: LAYOUT_COPY.skipToMain })).toHaveFocus()
    })

    it('Enter で、本文にフォーカスが移る(URL は変わらない)', async () => {
      const user = userEvent.setup()
      givenCard()
      const router = renderLayout()

      await user.tab()
      await user.keyboard('{Enter}')

      expect(screen.getByRole('main')).toHaveFocus()
      expect(router.state.location.hash).toBe('')
    })

    it('本文は、main ランドマークで、1つだけある', () => {
      renderLayout()

      expect(screen.getAllByRole('main')).toHaveLength(1)
    })
  })

  describe('画面が切り替わったときのフォーカス', () => {
    it('最初の表示では、本文にフォーカスを奪わない', () => {
      givenCard()
      renderLayout()

      expect(screen.getByRole('main')).not.toHaveFocus()
    })

    it('リンクを押して画面が切り替わったら、本文にフォーカスが移る', async () => {
      const user = userEvent.setup()
      givenCard()
      renderLayout('/shop')

      await user.click(within(getHeaderNav()).getByRole('link', { name: 'カート' }))

      await screen.findByText('cart page')
      expect(screen.getByRole('main')).toHaveFocus()
    })

    it('操作のない自動の移動(転送など)では、フォーカスを奪わない', async () => {
      givenCard()
      const router = renderLayout('/shop')

      await act(async () => {
        await router.navigate('/mypage')
      })

      expect(await screen.findByText('mypage page')).toBeInTheDocument()
      expect(screen.getByRole('main')).not.toHaveFocus()
    })

    it('同じ画面の中での変更(お知らせの表示など)では、フォーカスを動かさない', () => {
      givenCard()
      renderLayout('/shop')

      expect(document.body).toHaveFocus()
    })
  })

  describe('通知(Toast)', () => {
    it('通知の領域を、通知がないときも置いている', () => {
      renderLayout()

      expect(screen.getByRole('status', { name: LAYOUT_COPY.toast })).toBeEmptyDOMElement()
    })

    it('showToast した通知を、どのページでも出す', () => {
      renderLayout()

      act(() => showToast('success', '追加しました'))

      expect(screen.getByRole('status', { name: LAYOUT_COPY.toast })).toHaveTextContent(
        '追加しました',
      )
    })

    it('エラーの通知は、alert で出す', () => {
      renderLayout()

      act(() => showToast('error', '失敗しました'))

      expect(screen.getByRole('alert')).toHaveTextContent('失敗しました')
    })

    it('お知らせ(ページ移動に添える文)とは、別の領域', () => {
      renderLayout({ pathname: '/shop', state: noticeState('履歴はありません') })

      act(() => showToast('success', '追加しました'))

      expect(screen.getByRole('status', { name: LAYOUT_COPY.notice })).toHaveTextContent(
        '履歴はありません',
      )
      expect(screen.getByRole('status', { name: LAYOUT_COPY.toast })).toHaveTextContent(
        '追加しました',
      )
    })
  })
})
