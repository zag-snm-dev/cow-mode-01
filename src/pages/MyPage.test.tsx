import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CARD_COPY } from '@/features/card/content'
import { MYPAGE_COPY } from '@/features/history/content'
import { formatDateTime } from '@/shared/date'
import { createInitialAppData, type CartItem, type Card, type Order } from '@/shared/storage/schema'
import { SAMPLE_CARD } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { renderApp } from '@/test/renderApp'

const NAME = 'app:main'

function line(productId: number, name: string, priceYen: number, quantity: number): CartItem {
  return {
    productId,
    name,
    priceYen,
    quantity,
    imageUrl: `https://cdn.dummyjson.com/${productId}.webp`,
  }
}

// 3,800円・3点
const ORDER_OLD: Order = {
  id: '11111111-1111-4111-8111-111111111111',
  paidAt: 1_700_000_000_000,
  items: [line(1, 'Item A', 1500, 2), line(2, 'Item B', 800, 1)],
  totalYen: 3800,
}

// 1,000円・1点
const ORDER_NEW: Order = {
  id: '22222222-2222-4222-8222-222222222222',
  paidAt: 1_700_100_000_000,
  items: [line(3, 'Item C', 1000, 1)],
  totalYen: 1000,
}

// ORDER_NEW と同じ日時で、あとから保存した。1,000円・2点
const ORDER_SAME_TIME: Order = {
  id: '33333333-3333-4333-8333-333333333333',
  paidAt: 1_700_100_000_000,
  items: [line(4, 'Item D', 500, 2)],
  totalYen: 1000,
}

function givenData(history: Order[], card: Card | null = SAMPLE_CARD) {
  otherTab.write(NAME, { ...createInitialAppData(), card, history })
}

async function renderMyPage() {
  const rendered = renderApp('/mypage')
  await screen.findByRole('heading', { level: 1, name: MYPAGE_COPY.title })
  return rendered
}

function getRowSummaries() {
  return screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent ?? '')
}

function getRowToggle(summary: string) {
  return screen.getByRole('button', { name: (name) => name.includes(summary) })
}

describe('MyPage', () => {
  describe('カードの表示', () => {
    it('カードの表と裏を、表示する', async () => {
      givenData([])
      await renderMyPage()

      const region = screen.getByRole('region', { name: MYPAGE_COPY.cardsLabel })
      expect(within(region).getByRole('img', { name: CARD_COPY.frontAlt })).toBeInTheDocument()
      expect(within(region).getByRole('img', { name: CARD_COPY.backAlt })).toBeInTheDocument()
      expect(within(region).getByText(SAMPLE_CARD.name)).toBeInTheDocument()
      expect(within(region).getByText(SAMPLE_CARD.number)).toBeInTheDocument()
    })

    it('表と裏を、横に並べる(縦に積まない)', async () => {
      givenData([ORDER_OLD])
      await renderMyPage()

      const region = screen.getByRole('region', { name: MYPAGE_COPY.cardsLabel })
      const [first, second] = within(region).getAllByRole('img')
      expect(first).toHaveAccessibleName(CARD_COPY.frontAlt)
      expect(second).toHaveAccessibleName(CARD_COPY.backAlt)
      const layout = region.firstElementChild
      expect(layout).toHaveClass('grid', 'grid-cols-2')
      expect(layout?.className).not.toMatch(/grid-cols-1|flex-col/)
    })

    it('2枚をあわせた幅に、上限(32rem)がある', async () => {
      givenData([])
      await renderMyPage()

      const region = screen.getByRole('region', { name: MYPAGE_COPY.cardsLabel })
      expect(region.firstElementChild).toHaveClass('max-w-lg')
    })

    it('履歴があるときも、ないときも、カードは同じように表示する', async () => {
      givenData([ORDER_OLD])
      await renderMyPage()

      expect(screen.getByRole('region', { name: MYPAGE_COPY.cardsLabel })).toBeInTheDocument()
    })
  })

  describe('履歴がないとき', () => {
    it('カードがあれば、カードと「購入履歴がありません」を表示し、集計と一覧は出さない', async () => {
      givenData([])
      await renderMyPage()

      expect(screen.getByText(MYPAGE_COPY.emptyMessage)).toBeInTheDocument()
      expect(screen.getByRole('region', { name: MYPAGE_COPY.cardsLabel })).toBeInTheDocument()
      expect(screen.queryByRole('region', { name: MYPAGE_COPY.statsLabel })).not.toBeInTheDocument()
      expect(
        screen.queryByRole('heading', { level: 2, name: MYPAGE_COPY.historyHeading }),
      ).not.toBeInTheDocument()
    })

    it('カードがなくても(未作成の人)、「購入履歴がありません」を表示し、カードは出さない', async () => {
      // 保存がない状態(カードも履歴もない)
      const { router } = await renderMyPage()

      expect(screen.getByText(MYPAGE_COPY.emptyMessage)).toBeInTheDocument()
      expect(screen.queryByRole('region', { name: MYPAGE_COPY.cardsLabel })).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/mypage')
    })

    it('ご褒美のリンクは、トップ(/)へ向かう', async () => {
      givenData([])
      await renderMyPage()

      expect(screen.getByRole('link', { name: MYPAGE_COPY.emptyLink })).toHaveAttribute('href', '/')
    })

    it('カードがある人が、リンクを押すと、お買い物ページへ移る', async () => {
      const user = userEvent.setup()
      givenData([])
      const { router } = await renderMyPage()

      await user.click(screen.getByRole('link', { name: MYPAGE_COPY.emptyLink }))

      expect(await screen.findByRole('heading', { level: 1, name: 'お買い物' })).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/shop')
    })

    it('カードがない人が、リンクを押すと、トップページへ移る', async () => {
      const user = userEvent.setup()
      const { router } = await renderMyPage()

      await user.click(screen.getByRole('link', { name: MYPAGE_COPY.emptyLink }))

      expect(await screen.findByRole('heading', { level: 1, name: 'COW MODE' })).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/')
    })
  })

  describe('集計', () => {
    it('総決済額と決済回数を、履歴から計算して表示する', async () => {
      givenData([ORDER_OLD, ORDER_NEW])
      await renderMyPage()

      const stats = within(screen.getByRole('region', { name: MYPAGE_COPY.statsLabel }))
      const values = stats.getAllByRole('definition')
      expect(values[0]).toHaveTextContent('\u00A54,800')
      expect(values[1]).toHaveTextContent('2回')
    })

    it('「本物の財布から守られた金額」を添える', async () => {
      givenData([ORDER_OLD])
      await renderMyPage()

      expect(screen.getByText(MYPAGE_COPY.totalNote)).toBeInTheDocument()
    })
  })

  describe('決済履歴', () => {
    it('「決済履歴」の見出し(h2)の下に、新しい順で並べる', async () => {
      givenData([ORDER_OLD, ORDER_NEW])
      await renderMyPage()

      expect(
        screen.getByRole('heading', { level: 2, name: MYPAGE_COPY.historyHeading }),
      ).toBeInTheDocument()
      const summaries = getRowSummaries()
      expect(summaries).toHaveLength(2)
      expect(summaries[0]).toContain(formatDateTime(ORDER_NEW.paidAt))
      expect(summaries[0]).toContain('\u00A51,000(1点)')
      expect(summaries[1]).toContain(formatDateTime(ORDER_OLD.paidAt))
      expect(summaries[1]).toContain('\u00A53,800(3点)')
    })

    it('保存の順番が、新しい順でなくても、新しい順に並ぶ', async () => {
      givenData([ORDER_NEW, ORDER_OLD])
      await renderMyPage()

      const summaries = getRowSummaries()
      expect(summaries[0]).toContain('\u00A51,000(1点)')
      expect(summaries[1]).toContain('\u00A53,800(3点)')
    })

    it('決済日時が同じなら、あとから保存したものを、先にする', async () => {
      givenData([ORDER_NEW, ORDER_SAME_TIME])
      await renderMyPage()

      const summaries = getRowSummaries()
      expect(summaries[0]).toContain('\u00A51,000(2点)')
      expect(summaries[1]).toContain('\u00A51,000(1点)')
    })

    it('はじめは、すべて閉じている', async () => {
      givenData([ORDER_OLD, ORDER_NEW])
      await renderMyPage()

      for (const button of screen.getAllByRole('button', { expanded: false })) {
        expect(button).toHaveAttribute('aria-expanded', 'false')
      }
      expect(screen.getByText('Item A')).not.toBeVisible()
    })

    it('開くと、商品の画像・名前・円の単価 × 数量・小計が見える', async () => {
      const user = userEvent.setup()
      givenData([ORDER_OLD])
      await renderMyPage()

      await user.click(getRowToggle('\u00A53,800(3点)'))

      expect(screen.getByText('Item A')).toBeVisible()
      expect(screen.getByText('\u00A51,500 × 2')).toBeVisible()
      expect(screen.getByText('\u00A53,000')).toBeVisible()
      expect(screen.getByText('Item B')).toBeVisible()
      expect(screen.getByText('\u00A5800 × 1')).toBeVisible()
      expect(
        document.querySelector('img[src="https://cdn.dummyjson.com/1.webp"]'),
      ).toBeInTheDocument()
    })

    it('ほかの行は、閉じたまま', async () => {
      const user = userEvent.setup()
      givenData([ORDER_OLD, ORDER_NEW])
      await renderMyPage()

      await user.click(getRowToggle('\u00A53,800(3点)'))

      expect(screen.getByText('Item A')).toBeVisible()
      expect(screen.getByText('Item C')).not.toBeVisible()
    })
  })

  describe('履歴が増えたとき', () => {
    it('開いたままでも、集計と一覧が、自動で更新される', async () => {
      const user = userEvent.setup()
      givenData([ORDER_OLD])
      await renderMyPage()
      await user.click(getRowToggle('\u00A53,800(3点)'))

      act(() => {
        otherTab.writeAndNotify(NAME, {
          ...createInitialAppData(),
          card: SAMPLE_CARD,
          history: [ORDER_OLD, ORDER_NEW],
        })
      })

      const stats = within(screen.getByRole('region', { name: MYPAGE_COPY.statsLabel }))
      expect(stats.getAllByRole('definition')[0]).toHaveTextContent('\u00A54,800')
      expect(stats.getAllByRole('definition')[1]).toHaveTextContent('2回')
      const summaries = getRowSummaries()
      expect(summaries[0]).toContain('\u00A51,000(1点)') // 新しい決済が、先頭に入る
      expect(summaries[1]).toContain('\u00A53,800(3点)')
    })

    it('開いていた行は、開いたまま', async () => {
      const user = userEvent.setup()
      givenData([ORDER_OLD])
      await renderMyPage()
      await user.click(getRowToggle('\u00A53,800(3点)'))

      act(() => {
        otherTab.writeAndNotify(NAME, {
          ...createInitialAppData(),
          card: SAMPLE_CARD,
          history: [ORDER_OLD, ORDER_NEW],
        })
      })

      expect(getRowToggle('\u00A53,800(3点)')).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByText('Item A')).toBeVisible()
      expect(getRowToggle('\u00A51,000(1点)')).toHaveAttribute('aria-expanded', 'false')
    })

    it('履歴がなかった状態から、増えると、「購入履歴がありません」が、集計と一覧に変わる', async () => {
      givenData([])
      await renderMyPage()
      expect(screen.getByText(MYPAGE_COPY.emptyMessage)).toBeInTheDocument()

      act(() => {
        otherTab.writeAndNotify(NAME, {
          ...createInitialAppData(),
          card: SAMPLE_CARD,
          history: [ORDER_OLD],
        })
      })

      expect(screen.queryByText(MYPAGE_COPY.emptyMessage)).not.toBeInTheDocument()
      expect(screen.getByRole('region', { name: MYPAGE_COPY.statsLabel })).toBeInTheDocument()
      expect(getRowSummaries()).toHaveLength(1)
    })
  })

  it('h1 は 1つで、タイトルは「マイページ | COW MODE」', async () => {
    givenData([ORDER_OLD])
    await renderMyPage()

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(document.title).toBe('マイページ | COW MODE')
  })
})
