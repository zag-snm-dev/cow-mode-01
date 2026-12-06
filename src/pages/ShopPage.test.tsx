import { screen } from '@testing-library/react'
import { PRODUCTS_COPY } from '@/features/products/content'
import { createInitialAppData } from '@/shared/storage/schema'
import { SAMPLE_CARD } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { renderApp } from '@/test/renderApp'

function givenCard() {
  otherTab.write('app:main', { ...createInitialAppData(), card: SAMPLE_CARD })
}

describe('ShopPage', () => {
  it('見出しと、商品5件と、「もっと見る」を表示する', async () => {
    givenCard()
    renderApp('/shop')

    expect(await screen.findByRole('heading', { level: 1, name: 'お買い物' })).toBeInTheDocument()
    expect(await screen.findAllByRole('article')).toHaveLength(5)
    expect(screen.getByRole('button', { name: PRODUCTS_COPY.more })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: PRODUCTS_COPY.heading }),
    ).toBeInTheDocument()
  })

  it('商品は、円で表示する(ドルは出さない)', async () => {
    givenCard()
    const { container } = renderApp('/shop')
    await screen.findAllByRole('article')

    expect(container).not.toHaveTextContent('$')
    expect(screen.getByText('\u00A51,649')).toBeInTheDocument() // 10.99 ドル → 1,648.5 → 1,649 ではなく、先頭の商品の値で確かめる
  })

  // feature/cart-store で、onAdd をつなぐときに、このテストを置き換える
  it('「カートに追加」は、まだ押せない', async () => {
    givenCard()
    renderApp('/shop')
    await screen.findAllByRole('article')

    for (const button of screen.getAllByRole('button', { name: /をカートに追加$/ })) {
      expect(button).toBeDisabled()
    }
  })
})
