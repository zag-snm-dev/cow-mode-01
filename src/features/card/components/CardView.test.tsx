import { render, screen } from '@testing-library/react'
import { CARD_COPY } from '../content'
import { CardView } from './CardView'

describe('CardView', () => {
  describe('表', () => {
    it('表の画像に、名前を文字として重ねて表示する', () => {
      render(<CardView side="front" name="うし太郎" />)

      const image = screen.getByRole('img', { name: CARD_COPY.frontAlt })
      expect(image).toHaveAttribute('src', expect.stringContaining('card-front'))
      expect(screen.getByText('うし太郎')).toBeInTheDocument()
    })

    it('利用上限は、表示しない', () => {
      render(<CardView side="front" name="うし太郎" />)

      expect(screen.queryByText(CARD_COPY.limit)).not.toBeInTheDocument()
    })

    it('名前が空でも、画像は表示する', () => {
      render(<CardView side="front" name="" />)

      expect(screen.getByRole('img', { name: CARD_COPY.frontAlt })).toBeInTheDocument()
    })
  })

  describe('裏', () => {
    it('裏の画像に、番号を重ねて表示する', () => {
      render(<CardView side="back" number="12345-1234567-12345" />)

      const image = screen.getByRole('img', { name: CARD_COPY.backAlt })
      expect(image).toHaveAttribute('src', expect.stringContaining('card-back'))
      expect(screen.getByText('12345-1234567-12345')).toBeInTheDocument()
    })
  })

  it('画像に、縦横の大きさを指定している(読み込み前から場所を確保する)', () => {
    render(<CardView side="front" name="うし太郎" />)

    const image = screen.getByRole('img', { name: CARD_COPY.frontAlt })
    expect(Number(image.getAttribute('width'))).toBeGreaterThan(0)
    expect(Number(image.getAttribute('height'))).toBeGreaterThan(0)
  })

  it('className を、いちばん外側に付ける', () => {
    const { container } = render(<CardView side="front" name="うし太郎" className="w-40" />)

    expect(container.firstElementChild).toHaveClass('w-40')
  })

  it('文字の位置と大きさは、カード幅に対する割合で指定している', () => {
    const { container } = render(<CardView side="front" name="うし太郎" />)

    const text = screen.getByText('うし太郎')
    expect(container.firstElementChild).toHaveClass('@container')
    expect(text.className).toMatch(/text-\[length:max\(10px,[\d.]+cqw\)\]/)
    expect(text.className).toMatch(/left-\[[\d.]+%\]/)
  })

  it('文字の大きさには、10px の下限がある(表も裏も)', () => {
    render(
      <>
        <CardView side="front" name="うし太郎" />
        <CardView side="back" number="12345-1234567-12345" />
      </>,
    )

    for (const text of [screen.getByText('うし太郎'), screen.getByText('12345-1234567-12345')]) {
      expect(text.className).toMatch(/text-\[length:max\(10px,[\d.]+cqw\)\]/)
    }
  })

  it('裏の番号は、小さなカードでも、省略せず1行で見せる', () => {
    render(<CardView side="back" number="12345-1234567-12345" />)

    const number = screen.getByText('12345-1234567-12345')
    expect(number).toHaveClass('whitespace-nowrap')
    expect(number).not.toHaveClass('truncate')
  })
})
