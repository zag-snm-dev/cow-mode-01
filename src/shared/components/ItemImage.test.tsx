import { fireEvent, render, screen } from '@testing-library/react'
import { ItemImage } from './ItemImage'
import { LAYOUT_COPY } from './layoutCopy'

const SRC = 'https://cdn.dummyjson.com/product-images/test/1/thumbnail.webp'

describe('ItemImage', () => {
  it('画像を表示する(alt は空。画像として読み上げない)', () => {
    const { container } = render(<ItemImage src={SRC} />)

    const image = container.querySelector('img')
    expect(image).toHaveAttribute('src', SRC)
    expect(image).toHaveAttribute('alt', '')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByText(LAYOUT_COPY.noImage)).not.toBeInTheDocument()
  })

  it('縦横の大きさと、遅延読み込みを指定している', () => {
    const { container } = render(<ItemImage src={SRC} />)

    const image = container.querySelector('img')
    expect(image).toHaveAttribute('width', '300')
    expect(image).toHaveAttribute('height', '300')
    expect(image).toHaveAttribute('loading', 'lazy')
  })

  it('読み込みに失敗したら、画像をやめて、「画像なし」の枠を出す', () => {
    const { container } = render(<ItemImage src={SRC} />)

    fireEvent.error(container.querySelector('img') as HTMLImageElement)

    expect(screen.getByText(LAYOUT_COPY.noImage)).toBeInTheDocument()
    expect(container.querySelector('img')).not.toBeInTheDocument()
  })

  it('src が変わったら、もう一度、画像を試す', () => {
    const { container, rerender } = render(<ItemImage src={SRC} />)
    fireEvent.error(container.querySelector('img') as HTMLImageElement)
    expect(screen.getByText(LAYOUT_COPY.noImage)).toBeInTheDocument()

    rerender(<ItemImage src="https://cdn.dummyjson.com/product-images/test/2/thumbnail.webp" />)

    expect(container.querySelector('img')).toBeInTheDocument()
    expect(screen.queryByText(LAYOUT_COPY.noImage)).not.toBeInTheDocument()
  })

  it.each([
    ['画像のとき', false],
    ['「画像なし」のとき', true],
  ])('%s も、className を付けられる', (_label, failed) => {
    const { container } = render(<ItemImage src={SRC} className="size-20" />)
    if (failed) fireEvent.error(container.querySelector('img') as HTMLImageElement)

    expect(container.firstElementChild).toHaveClass('size-20')
  })
})
