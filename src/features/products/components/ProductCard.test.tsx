import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { formatYen, usdToYen } from '@/shared/money'
import { PRODUCTS_COPY } from '../content'
import type { Product } from '../schema'
import { ProductCard } from './ProductCard'

const PRODUCT: Product = {
  id: 1,
  title: 'Essence Mascara Lash Princess',
  price: 9.99,
  thumbnail: 'https://cdn.dummyjson.com/product-images/test/1/thumbnail.webp',
}

describe('ProductCard', () => {
  it('商品名を、見出し(h3)で表示する', () => {
    render(<ProductCard product={PRODUCT} />)

    expect(screen.getByRole('heading', { level: 3, name: PRODUCT.title })).toBeInTheDocument()
  })

  it('金額は、円に換算して表示する(ドルや為替レートは出さない)', () => {
    const { container } = render(<ProductCard product={PRODUCT} />)

    expect(screen.getByText(formatYen(usdToYen(9.99)))).toBeInTheDocument()
    expect(screen.getByText('\u00A51,499')).toBeInTheDocument()
    expect(container).not.toHaveTextContent('$')
    expect(container).not.toHaveTextContent('9.99')
    expect(container).not.toHaveTextContent('150')
  })

  it('画像は飾りとして扱う(alt が空で、画像として読み上げない)', () => {
    const { container } = render(<ProductCard product={PRODUCT} />)

    expect(container.querySelector('img')).toHaveAttribute('alt', '')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('画像に、縦横の大きさと、遅延読み込みを指定している', () => {
    const { container } = render(<ProductCard product={PRODUCT} />)

    const image = container.querySelector('img')
    expect(image).toHaveAttribute('src', PRODUCT.thumbnail)
    expect(image).toHaveAttribute('width')
    expect(image).toHaveAttribute('height')
    expect(image).toHaveAttribute('loading', 'lazy')
  })

  it('商品名は最大3行で、高さは常に3行分', () => {
    render(<ProductCard product={PRODUCT} />)

    const title = screen.getByRole('heading', { level: 3 })
    expect(title).toHaveClass('line-clamp-3')
    expect(title).toHaveClass('min-h-18')
  })

  describe('「カートに追加」', () => {
    it('見た目の文字は「カートに追加」で、読み上げは「(商品名)をカートに追加」', () => {
      render(<ProductCard product={PRODUCT} onAdd={vi.fn()} />)

      const button = screen.getByRole('button', {
        name: PRODUCTS_COPY.addToCartLabel(PRODUCT.title),
      })
      expect(button).toHaveTextContent(PRODUCTS_COPY.addToCart)
    })

    it('押すと、その商品を、onAdd に渡す(1回だけ)', async () => {
      const user = userEvent.setup()
      const onAdd = vi.fn()
      render(<ProductCard product={PRODUCT} onAdd={onAdd} />)

      await user.click(screen.getByRole('button'))

      expect(onAdd).toHaveBeenCalledTimes(1)
      expect(onAdd).toHaveBeenCalledWith(PRODUCT)
    })

    it('onAdd がなければ、押せない', async () => {
      const user = userEvent.setup()
      render(<ProductCard product={PRODUCT} />)

      const button = screen.getByRole('button')
      expect(button).toBeDisabled()
      await user.click(button)
    })
  })
})
