import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CART_COPY } from '../content'
import { CartSummary } from './CartSummary'

function renderSummary(props: Partial<Parameters<typeof CartSummary>[0]> = {}) {
  return render(
    <CartSummary
      totalQuantity={5}
      totalYen={6100}
      cardPreview={<p>カードの縮小表示</p>}
      {...props}
    />,
  )
}

describe('CartSummary', () => {
  it('「お支払い」の見出しの領域に、まとめる', () => {
    renderSummary()

    const region = screen.getByRole('region', { name: CART_COPY.summaryHeading })
    expect(within(region).getByRole('heading', { level: 2 })).toBeInTheDocument()
  })

  it('点数・合計・利用上限を、項目名つきで表示する', () => {
    renderSummary()

    const terms = screen.getAllByRole('term').map((term) => term.textContent)
    expect(terms).toEqual([
      CART_COPY.totalQuantityLabel,
      CART_COPY.totalYenLabel,
      CART_COPY.limitLabel,
    ])
    const values = screen.getAllByRole('definition')
    expect(values[0]).toHaveTextContent('5点')
    expect(values[1]).toHaveTextContent('\u00A56,100')
  })

  it('利用上限は「∞」と表示し、読み上げは「上限なし」', () => {
    renderSummary()

    const value = screen.getAllByRole('definition')[2]
    expect(within(value).getByText(CART_COPY.limitSymbol)).toHaveAttribute('aria-hidden', 'true')
    expect(within(value).getByText(CART_COPY.limitSpoken)).toBeInTheDocument()
  })

  it('使用カードの縮小表示を、親から受け取って表示する', () => {
    renderSummary()

    expect(screen.getByText(CART_COPY.cardLabel)).toBeInTheDocument()
    expect(screen.getByText('カードの縮小表示')).toBeInTheDocument()
  })

  it('合計は、数量の上限 × 価格の上限でも、正確に表示する', () => {
    renderSummary({ totalYen: 989_999_999_901 })

    expect(screen.getByText('\u00A5989,999,999,901')).toBeInTheDocument()
  })

  describe('決済ボタン', () => {
    it('onCheckout がなければ、押せない', () => {
      renderSummary()

      expect(screen.getByRole('button', { name: CART_COPY.checkout })).toBeDisabled()
    })

    it('onCheckout があれば、押せて、押すと呼ばれる', async () => {
      const user = userEvent.setup()
      const onCheckout = vi.fn()
      renderSummary({ onCheckout })

      await user.click(screen.getByRole('button', { name: CART_COPY.checkout }))

      expect(onCheckout).toHaveBeenCalledTimes(1)
    })
  })
})
