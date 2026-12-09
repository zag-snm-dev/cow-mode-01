import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { CartItem, Order } from '@/shared/storage/schema'
import { OrderList } from './OrderList'

function line(productId: number, name: string): CartItem {
  return {
    productId,
    name,
    priceYen: 1000,
    quantity: 1,
    imageUrl: `https://cdn.dummyjson.com/${productId}.webp`,
  }
}

function order(id: string, paidAt: number, itemName: string, totalYen: number): Order {
  return { id, paidAt, items: [line(Number(id), itemName)], totalYen }
}

const OLD = order('1', Date.UTC(2026, 10, 5, 10, 0), '古い商品', 1000)
const NEW = order('2', Date.UTC(2026, 10, 6, 10, 0), '新しい商品', 2000)
const SAME_FIRST = order('3', Date.UTC(2026, 10, 7, 10, 0), '同時刻の先', 3000)
const SAME_SECOND = order('4', Date.UTC(2026, 10, 7, 10, 0), '同時刻のあと', 4000)

function getSummaries() {
  return screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent ?? '')
}

describe('OrderList', () => {
  it('新しい順に並べる(渡された順番に関わらず)', () => {
    render(<OrderList history={[OLD, NEW]} timeZone="UTC" />)

    const summaries = getSummaries()
    expect(summaries[0]).toContain('2026/11/06 10:00')
    expect(summaries[1]).toContain('2026/11/05 10:00')
  })

  it('決済日時が同じなら、あとから保存した(後ろの)注文を先にする', () => {
    render(<OrderList history={[SAME_FIRST, SAME_SECOND]} timeZone="UTC" />)

    const summaries = getSummaries()
    expect(summaries[0]).toContain('\u00A54,000')
    expect(summaries[1]).toContain('\u00A53,000')
  })

  it('履歴の件数だけ、行を表示する', () => {
    render(<OrderList history={[OLD, NEW, SAME_FIRST]} timeZone="UTC" />)

    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3)
  })

  it('履歴が空なら、行を出さない', () => {
    render(<OrderList history={[]} />)

    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument()
  })

  it('行の開閉は、注文ごと(1つ開いても、ほかは閉じたまま)', async () => {
    const user = userEvent.setup()
    render(<OrderList history={[OLD, NEW]} timeZone="UTC" />)

    await user.click(screen.getAllByRole('button')[0])

    const buttons = screen.getAllByRole('button')
    expect(buttons[0]).toHaveAttribute('aria-expanded', 'true')
    expect(buttons[1]).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('新しい商品')).toBeVisible()
    expect(screen.getByText('古い商品')).not.toBeVisible()
  })

  it('履歴が増えても、開いていた行は、開いたまま', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<OrderList history={[OLD]} timeZone="UTC" />)
    await user.click(screen.getByRole('button'))

    rerender(<OrderList history={[OLD, NEW]} timeZone="UTC" />)

    const buttons = screen.getAllByRole('button')
    expect(buttons[0]).toHaveAttribute('aria-expanded', 'false') // 新しい行
    expect(buttons[1]).toHaveAttribute('aria-expanded', 'true') // 開いていた行
    expect(screen.getByText('古い商品')).toBeVisible()
  })

  it('元の配列を、並べ替えない', () => {
    const history = Object.freeze([OLD, NEW])

    expect(() => render(<OrderList history={history} timeZone="UTC" />)).not.toThrow()
    expect(history.map((entry) => entry.id)).toEqual(['1', '2'])
  })
})
