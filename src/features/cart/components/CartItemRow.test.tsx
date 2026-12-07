import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LAYOUT_COPY } from '@/shared/components/layoutCopy'
import type { CartItem } from '@/shared/storage/schema'
import { CART_COPY } from '../content'
import { CartItemRow } from './CartItemRow'

const ITEM: CartItem = {
  productId: 7,
  name: 'Essence Mascara Lash Princess',
  priceYen: 1500,
  quantity: 2,
  imageUrl: 'https://cdn.dummyjson.com/product-images/test/7/thumbnail.webp',
}

/** <li> は、<ul> の中に置く */
function renderRow(props: Partial<Parameters<typeof CartItemRow>[0]> = {}) {
  const onChangeQuantity = vi.fn()
  const onRemove = vi.fn()
  const result = render(
    <ul>
      <CartItemRow item={ITEM} onChangeQuantity={onChangeQuantity} onRemove={onRemove} {...props} />
    </ul>,
  )
  return { onChangeQuantity, onRemove, ...result }
}

describe('CartItemRow', () => {
  it('商品名を、見出し(h2)で、最大3行で表示する', () => {
    renderRow()

    const heading = screen.getByRole('heading', { level: 2, name: ITEM.name })
    expect(heading).toHaveClass('line-clamp-3')
  })

  it('単価・数量・小計を、円で表示する', () => {
    renderRow()

    expect(screen.getByText('\u00A51,500')).toBeInTheDocument()
    expect(screen.getByText(CART_COPY.quantitySpoken(ITEM.name, 2))).toBeInTheDocument()
    expect(screen.getByText('小計 \u00A53,000')).toBeInTheDocument()
  })

  it('単価と小計が同じ金額(数量1)でも、別の文として、取り違えない', () => {
    renderRow({ item: { ...ITEM, quantity: 1 } })

    expect(screen.getByText('\u00A51,500')).toBeInTheDocument()
    expect(screen.getByText('小計 \u00A51,500')).toBeInTheDocument()
  })

  it('小計は、価格の上限 × 数量の上限でも、正確に表示する', () => {
    renderRow({ item: { ...ITEM, priceYen: 9_999_999_999, quantity: 99 } })

    expect(screen.getByText('小計 \u00A5989,999,999,901')).toBeInTheDocument()
  })

  it('画像は、飾りとして表示する(alt は空)', () => {
    const { container } = renderRow()

    expect(container.querySelector('img')).toHaveAttribute('src', ITEM.imageUrl)
    expect(container.querySelector('img')).toHaveAttribute('alt', '')
  })

  it('画像の読み込みに失敗したら、「画像なし」の枠を出す', () => {
    const { container } = renderRow()

    fireEvent.error(container.querySelector('img') as HTMLImageElement)

    expect(screen.getByText(LAYOUT_COPY.noImage)).toBeInTheDocument()
  })

  it('「+」で、商品の id と、増やした数量を渡す', async () => {
    const user = userEvent.setup()
    const { onChangeQuantity } = renderRow()

    await user.click(screen.getByRole('button', { name: CART_COPY.increaseLabel(ITEM.name) }))

    expect(onChangeQuantity).toHaveBeenCalledWith(7, 3)
  })

  it('「−」で、商品の id と、減らした数量を渡す', async () => {
    const user = userEvent.setup()
    const { onChangeQuantity } = renderRow()

    await user.click(screen.getByRole('button', { name: CART_COPY.decreaseLabel(ITEM.name) }))

    expect(onChangeQuantity).toHaveBeenCalledWith(7, 1)
  })

  it('「削除」で、その行の商品を渡す(読み上げは、商品名つき)', async () => {
    const user = userEvent.setup()
    const { onRemove } = renderRow()

    const button = screen.getByRole('button', { name: CART_COPY.removeLabel(ITEM.name) })
    expect(button).toHaveTextContent(CART_COPY.remove)
    await user.click(button)

    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onRemove).toHaveBeenCalledWith(ITEM)
  })

  it('数量1のとき、「−」は押せない', () => {
    renderRow({ item: { ...ITEM, quantity: 1 } })

    expect(screen.getByRole('button', { name: CART_COPY.decreaseLabel(ITEM.name) })).toBeDisabled()
  })

  it('disabled のとき、数量の増減も削除も、押せない', async () => {
    const user = userEvent.setup()
    const { onChangeQuantity, onRemove } = renderRow({ disabled: true })

    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled()
      await user.click(button)
    }

    expect(onChangeQuantity).not.toHaveBeenCalled()
    expect(onRemove).not.toHaveBeenCalled()
  })
})
