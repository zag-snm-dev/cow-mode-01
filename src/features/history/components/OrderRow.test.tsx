import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LAYOUT_COPY } from '@/shared/components/layoutCopy'
import { formatDateTime } from '@/shared/date'
import type { CartItem, Order } from '@/shared/storage/schema'
import { OrderRow } from './OrderRow'

function line(productId: number, name: string, priceYen: number, quantity: number): CartItem {
  return {
    productId,
    name,
    priceYen,
    quantity,
    imageUrl: `https://cdn.dummyjson.com/${productId}.webp`,
  }
}

// 2026-11-06 05:30 UTC = 東京の 14:30。3,800円・3点
const ORDER: Order = {
  id: '11111111-1111-4111-8111-111111111111',
  paidAt: Date.UTC(2026, 10, 6, 5, 30),
  items: [line(1, 'Essence Mascara', 1500, 2), line(2, 'Eyeshadow Palette', 800, 1)],
  totalYen: 3800,
}

function renderRow(order: Order = ORDER) {
  return render(
    <ul>
      <OrderRow order={order} timeZone="Asia/Tokyo" />
    </ul>,
  )
}

function getToggle() {
  return screen.getByRole('button', { name: (name) => name.includes('\u00A53,800(3点)') })
}

describe('OrderRow', () => {
  describe('見出し(閉じているとき)', () => {
    it('決済日時と、金額・点数を、見出し(h3)の中のボタンに出す', () => {
      renderRow()

      const heading = screen.getByRole('heading', { level: 3 })
      const toggle = within(heading).getByRole('button')
      expect(toggle).toHaveTextContent('2026/11/06 14:30')
      expect(toggle).toHaveTextContent('\u00A53,800(3点)')
    })

    it('点数は、数量の合計(行の数ではない)', () => {
      renderRow({ ...ORDER, items: [line(1, 'A', 1000, 2)], totalYen: 2000 })

      expect(screen.getByText('\u00A52,000(2点)')).toBeInTheDocument()
    })

    it('0時は、「00:00」と表示する', () => {
      renderRow({ ...ORDER, paidAt: Date.UTC(2026, 10, 6, 15, 0) }) // 東京の 11/07 0時

      expect(screen.getByText('2026/11/07 00:00')).toBeInTheDocument()
    })

    it('日時は、時間帯の指定どおりに表示する', () => {
      expect(formatDateTime(ORDER.paidAt, 'Asia/Tokyo')).toBe('2026/11/06 14:30')
      renderRow()

      expect(screen.getByText('2026/11/06 14:30')).toBeInTheDocument()
    })

    it('はじめは閉じていて、aria-expanded は false。中身は見えない', () => {
      renderRow()

      expect(getToggle()).toHaveAttribute('aria-expanded', 'false')
      expect(screen.getByText('Essence Mascara')).not.toBeVisible()
    })

    it('ボタンの aria-controls は、中身の領域を指す(閉じているときも)', () => {
      renderRow()

      const panelId = getToggle().getAttribute('aria-controls')
      expect(panelId).not.toBeNull()
      expect(document.getElementById(panelId as string)).toContainElement(
        screen.getByText('Essence Mascara'),
      )
    })
  })

  describe('開閉', () => {
    it('押すと開き、aria-expanded は true になり、商品が見える', async () => {
      const user = userEvent.setup()
      renderRow()

      await user.click(getToggle())

      expect(getToggle()).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByText('Essence Mascara')).toBeVisible()
      expect(screen.getByText('Eyeshadow Palette')).toBeVisible()
    })

    it('もう一度押すと、閉じる', async () => {
      const user = userEvent.setup()
      renderRow()

      await user.click(getToggle())
      await user.click(getToggle())

      expect(getToggle()).toHaveAttribute('aria-expanded', 'false')
      expect(screen.getByText('Essence Mascara')).not.toBeVisible()
    })

    it('キーボード(Enter)でも、開ける', async () => {
      const user = userEvent.setup()
      renderRow()

      getToggle().focus()
      await user.keyboard('{Enter}')

      expect(getToggle()).toHaveAttribute('aria-expanded', 'true')
    })
  })

  describe('開いたときの中身', () => {
    it('商品ごとに、名前・単価 × 数量・小計を表示する', async () => {
      const user = userEvent.setup()
      renderRow()

      await user.click(getToggle())

      expect(screen.getByText('\u00A51,500 × 2')).toBeVisible()
      expect(screen.getByText('\u00A53,000')).toBeVisible()
      expect(screen.getByText('\u00A5800 × 1')).toBeVisible()
      expect(screen.getByText('\u00A5800')).toBeVisible()
    })

    it('商品名は、最大3行で、高さは名前の長さに合わせる(高さを固定しない)', () => {
      renderRow()

      const name = screen.getByText('Essence Mascara')
      expect(name).toHaveClass('line-clamp-3')
      expect(name.className).not.toMatch(/min-h|h-\d/)
    })

    it('画像は、決済時に保存した URL で、飾りとして表示する(alt は空)', () => {
      const { container } = renderRow()

      const images = container.querySelectorAll('img')
      expect(images).toHaveLength(2)
      expect(images[0]).toHaveAttribute('src', 'https://cdn.dummyjson.com/1.webp')
      expect(images[0]).toHaveAttribute('alt', '')
    })

    it('画像の読み込みに失敗したら、「画像なし」の枠を出す', async () => {
      const user = userEvent.setup()
      const { container } = renderRow()
      await user.click(getToggle())

      fireEvent.error(container.querySelectorAll('img')[0])

      expect(screen.getByText(LAYOUT_COPY.noImage)).toBeVisible()
    })

    it('価格の上限 × 数量の上限の行でも、小計を正確に表示する', async () => {
      const user = userEvent.setup()
      renderRow({
        ...ORDER,
        items: [line(1, 'Max', 9_999_999_999, 99)],
        totalYen: 989_999_999_901,
      })

      await user.click(screen.getByRole('button'))

      expect(screen.getAllByText('\u00A5989,999,999,901').length).toBeGreaterThan(0)
      expect(screen.getByText('\u00A59,999,999,999 × 99')).toBeVisible()
    })

    it('決済した時点のコピーを表示する(渡した注文の内容が、そのまま出る)', async () => {
      const user = userEvent.setup()
      renderRow({ ...ORDER, items: [line(1, '決済時の名前', 1234, 1)], totalYen: 1234 })

      await user.click(screen.getByRole('button'))

      expect(screen.getByText('決済時の名前')).toBeVisible()
      expect(screen.getByText('\u00A51,234 × 1')).toBeVisible()
    })
  })
})
