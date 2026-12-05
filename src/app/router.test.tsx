import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NEED_CARD_COPY } from '@/features/card/content'
import { saveCard } from '@/features/card/useCard'
import { NO_HISTORY_NOTICE } from '@/features/history/content'
import { LAYOUT_COPY } from '@/shared/components/layoutCopy'
import { createInitialAppData } from '@/shared/storage/schema'
import { SAMPLE_APP_DATA, SAMPLE_CARD } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { renderApp } from '@/test/renderApp'

const NAME = 'app:main'

/** カードだけある(カート・履歴は空) */
function givenCard() {
  otherTab.write(NAME, { ...createInitialAppData(), card: SAMPLE_CARD })
}

/** カード・カート・履歴が、すべてある */
function givenHistory() {
  otherTab.write(NAME, SAMPLE_APP_DATA)
}

function findHeading(name: string) {
  return screen.findByRole('heading', { level: 1, name })
}

describe('アクセス制御', () => {
  describe('/(トップ)', () => {
    it('カードがあれば、トップを出さず /shop を開く(履歴を置き換える)', async () => {
      givenCard()
      const { router } = renderApp('/')

      expect(await findHeading('お買い物')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/shop')
      expect(router.state.historyAction).toBe('REPLACE')
    })

    it('カードがなければ、トップを表示する', async () => {
      renderApp('/')

      expect(await findHeading('COW MODE')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'カードを作成する' })).toBeInTheDocument()
    })

    it('カードを保存すると、トップから /shop へ自動で移る', async () => {
      const { router } = renderApp('/')
      await findHeading('COW MODE')

      act(() => {
        saveCard(SAMPLE_CARD)
      })

      expect(await findHeading('お買い物')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/shop')
    })

    it('別のタブでカードが作られても、トップから /shop へ自動で移る', async () => {
      const { router } = renderApp('/')
      await findHeading('COW MODE')

      act(() => {
        otherTab.writeAndNotify(NAME, { ...createInitialAppData(), card: SAMPLE_CARD })
      })

      expect(await findHeading('お買い物')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/shop')
    })
  })

  describe.each(['/shop', '/cart'])('%s', (route) => {
    it('カードがなければ、「カードを作成してください」をその場に表示し、自動では飛ばさない', async () => {
      const { router } = renderApp(route)

      expect(await findHeading(NEED_CARD_COPY.heading)).toBeInTheDocument()
      expect(screen.getByText(NEED_CARD_COPY.body)).toBeInTheDocument()
      expect(screen.getByRole('link', { name: NEED_CARD_COPY.link })).toHaveAttribute('href', '/')
      expect(router.state.location.pathname).toBe(route)
    })

    it('カードがなければ、ナビもタブバーも出さない', async () => {
      renderApp(route)
      await findHeading(NEED_CARD_COPY.heading)

      expect(
        screen.queryByRole('navigation', { name: LAYOUT_COPY.mainNav }),
      ).not.toBeInTheDocument()
      expect(screen.queryByRole('navigation', { name: LAYOUT_COPY.tabBar })).not.toBeInTheDocument()
    })

    it('カードがあれば、そのページを表示する', async () => {
      givenCard()
      const { router } = renderApp(route)

      expect(await findHeading(route === '/shop' ? 'お買い物' : 'カート')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe(route)
    })
  })

  it('「トップページへ」のリンクを押すと、トップへ移る', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/shop')
    await findHeading(NEED_CARD_COPY.heading)

    await user.click(screen.getByRole('link', { name: NEED_CARD_COPY.link }))

    expect(await findHeading('COW MODE')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  describe('/mypage', () => {
    it('カードがなくても、飛ばさずに表示する', async () => {
      const { router } = renderApp('/mypage')

      expect(await findHeading('マイページ')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/mypage')
    })

    it('カードがあれば、表示する', async () => {
      givenCard()
      renderApp('/mypage')

      expect(await findHeading('マイページ')).toBeInTheDocument()
    })
  })

  describe('/complete', () => {
    it('履歴がなければ、お知らせを添えて /shop へ飛ばす(履歴を置き換える)', async () => {
      givenCard()
      const { router } = renderApp('/complete')

      expect(await findHeading('お買い物')).toBeInTheDocument()
      expect(screen.getByRole('status', { name: LAYOUT_COPY.notice })).toHaveTextContent(
        NO_HISTORY_NOTICE,
      )
      expect(router.state.location.pathname).toBe('/shop')
      expect(router.state.historyAction).toBe('REPLACE')
    })

    it('履歴があれば、表示する', async () => {
      givenHistory()
      const { router } = renderApp('/complete')

      expect(await findHeading('決済が完了しました')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/complete')
      expect(screen.getByRole('status', { name: LAYOUT_COPY.notice })).toBeEmptyDOMElement()
    })

    it('お知らせを閉じると、消える', async () => {
      const user = userEvent.setup()
      givenCard()
      renderApp('/complete')
      await findHeading('お買い物')

      await user.click(screen.getByRole('button', { name: LAYOUT_COPY.closeNotice }))

      await waitFor(() =>
        expect(screen.getByRole('status', { name: LAYOUT_COPY.notice })).toBeEmptyDOMElement(),
      )
    })
  })
})

describe('存在しないパス', () => {
  it('「ページが見つかりません」と、トップへのリンクを表示する', async () => {
    const { router } = renderApp('/unknown')

    expect(await findHeading('ページが見つかりません')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'トップページへ' })).toHaveAttribute('href', '/')
    expect(router.state.location.pathname).toBe('/unknown')
  })
})

describe('ページのタイトル', () => {
  it.each([
    ['/shop', 'お買い物 | COW MODE'],
    ['/cart', 'カート | COW MODE'],
    ['/complete', '決済完了 | COW MODE'],
    ['/mypage', 'マイページ | COW MODE'],
    ['/unknown', 'ページが見つかりません | COW MODE'],
  ])('%s のタイトルは「%s」', async (route, title) => {
    givenHistory()
    renderApp(route)

    await waitFor(() => expect(document.title).toBe(title))
  })

  it('トップは、アプリ名だけ', async () => {
    renderApp('/')

    await waitFor(() => expect(document.title).toBe('COW MODE'))
  })

  it('カードが必要なページは、「カードを作成してください」のタイトル', async () => {
    renderApp('/shop')

    await waitFor(() => expect(document.title).toBe(`${NEED_CARD_COPY.heading} | COW MODE`))
  })

  it('ページを移ると、タイトルも切り替わる', async () => {
    const user = userEvent.setup()
    givenCard()
    renderApp('/shop')
    await waitFor(() => expect(document.title).toBe('お買い物 | COW MODE'))

    await user.click(screen.getAllByRole('link', { name: 'マイページ' })[0])

    await waitFor(() => expect(document.title).toBe('マイページ | COW MODE'))
  })
})

describe('画面の切り替えとフォーカス', () => {
  it('最初に開いたときは、転送されても、本文にフォーカスを奪わない', async () => {
    givenCard()
    renderApp('/')
    await findHeading('お買い物')

    expect(screen.getByRole('main')).not.toHaveFocus()
  })
})
