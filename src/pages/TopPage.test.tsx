import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CARD_COPY } from '@/features/card/content'
import { HOW_TO_STEPS, TOP_COPY } from '@/features/top/content'
import { COW_ALT } from '@/shared/constants'
import { renderApp } from '@/test/renderApp'

const NAME_LABEL = CARD_COPY.nameLabel

function findHeading(name: string, level = 1) {
  return screen.findByRole('heading', { level, name })
}

function readSavedCardName(): string | null {
  const raw = localStorage.getItem('app:main')
  return raw === null ? null : (JSON.parse(raw).card?.name ?? null)
}

describe('TopPage', () => {
  describe('表示', () => {
    it('h1 は 1つで、アプリ名', async () => {
      renderApp('/')

      expect(await findHeading(TOP_COPY.heading)).toBeInTheDocument()
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    })

    it('キャッチコピーと、正面の牛を表示する', async () => {
      renderApp('/')
      await findHeading(TOP_COPY.heading)

      expect(screen.getByText(TOP_COPY.catchCopy)).toBeInTheDocument()
      expect(screen.getByRole('img', { name: COW_ALT.front })).toBeInTheDocument()
    })

    it('タイトルは、アプリ名だけ', async () => {
      renderApp('/')
      await findHeading(TOP_COPY.heading)

      expect(document.title).toBe('COW MODE')
    })
  })

  describe('使い方の3ブロック', () => {
    it('「使い方」の見出しの下に、番号つきの3ブロックを、順番どおりに並べる', async () => {
      renderApp('/')
      await findHeading(TOP_COPY.howToHeading, 2)

      const blocks = within(screen.getByRole('list')).getAllByRole('listitem')
      expect(blocks).toHaveLength(3)
      HOW_TO_STEPS.forEach((step, index) => {
        expect(within(blocks[index]).getByText(step.text)).toBeInTheDocument()
        expect(within(blocks[index]).getByText(String(index + 1))).toBeInTheDocument()
      })
    })

    it('2番目は、お買い物ページの説明', async () => {
      renderApp('/')
      await findHeading(TOP_COPY.heading)

      expect(
        screen.getByText('お買い物ページで、欲しい商品を選んでカートに追加してください。'),
      ).toBeInTheDocument()
    })

    it('各ブロックに、スクリーンショット(まだなければ仮画像)があり、何が写っているかを読み上げる', async () => {
      renderApp('/')
      await findHeading(TOP_COPY.heading)

      for (const step of HOW_TO_STEPS) {
        expect(screen.getByRole('img', { name: step.screenshot.alt })).toBeInTheDocument()
      }
    })
  })

  describe('カードを作成する', () => {
    it('ボタンの近くに、「架空のカードです」と明記し、ボタンの説明としても読み上げる', async () => {
      renderApp('/')
      await findHeading(TOP_COPY.heading)

      expect(screen.getByText(TOP_COPY.fictionalNotice)).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: TOP_COPY.createButton }),
      ).toHaveAccessibleDescription(TOP_COPY.fictionalNotice)
    })

    it('押す前は、モーダルを表示しない', async () => {
      renderApp('/')
      await findHeading(TOP_COPY.heading)

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('ボタンを押すと、カード作成のモーダルだけが開く(ページは、移らない)', async () => {
      const user = userEvent.setup()
      const { router } = renderApp('/')
      await findHeading(TOP_COPY.heading)

      await user.click(screen.getByRole('button', { name: TOP_COPY.createButton }))

      expect(screen.getByRole('dialog', { name: CARD_COPY.createTitle })).toBeInTheDocument()
      expect(screen.getByLabelText(NAME_LABEL)).toHaveFocus()
      expect(router.state.location.pathname).toBe('/')
    })

    it('名前を入れて作成すると、カードが保存され、/shop へ自動で移る', async () => {
      const user = userEvent.setup()
      const { router } = renderApp('/')
      await findHeading(TOP_COPY.heading)

      await user.click(screen.getByRole('button', { name: TOP_COPY.createButton }))
      await user.type(screen.getByLabelText(NAME_LABEL), 'うし太郎')
      await user.click(screen.getByRole('button', { name: CARD_COPY.submit }))

      expect(await findHeading('お買い物')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/shop')
      expect(router.state.historyAction).toBe('REPLACE')
      expect(readSavedCardName()).toBe('うし太郎')
    })

    it('名前が空のまま作成しても、移らず、エラーを表示する', async () => {
      const user = userEvent.setup()
      const { router } = renderApp('/')
      await findHeading(TOP_COPY.heading)

      await user.click(screen.getByRole('button', { name: TOP_COPY.createButton }))
      await user.click(screen.getByRole('button', { name: CARD_COPY.submit }))

      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/')
      expect(readSavedCardName()).toBeNull()
    })

    it('モーダルを閉じて開き直すと、入力とエラーが空に戻る', async () => {
      const user = userEvent.setup()
      renderApp('/')
      await findHeading(TOP_COPY.heading)

      await user.click(screen.getByRole('button', { name: TOP_COPY.createButton }))
      await user.type(screen.getByLabelText(NAME_LABEL), 'あ'.repeat(11))
      await user.click(screen.getByRole('button', { name: CARD_COPY.submit }))
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByLabelText(NAME_LABEL)).toHaveValue('あ'.repeat(11))

      await user.click(screen.getByRole('button', { name: CARD_COPY.close }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: TOP_COPY.createButton }))

      expect(screen.getByLabelText(NAME_LABEL)).toHaveValue('')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})
