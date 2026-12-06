import { render, screen } from '@testing-library/react'
import { TOP_COPY } from '../content'
import { ScreenshotFrame } from './ScreenshotFrame'

const ALT = 'お買い物ページ。商品が並んでいる'

describe('ScreenshotFrame', () => {
  describe('画像がないとき', () => {
    it('仮画像の枠を出し、写る予定の画面の名前を見せる', () => {
      render(<ScreenshotFrame alt={ALT} placeholder="お買い物ページ" />)

      expect(screen.getByText(TOP_COPY.placeholderLabel)).toBeInTheDocument()
      expect(screen.getByText('お買い物ページ')).toBeInTheDocument()
    })

    it('画像として読み上げられ、代替テキストは本物の画像と同じ', () => {
      render(<ScreenshotFrame alt={ALT} placeholder="お買い物ページ" />)

      expect(screen.getByRole('img', { name: ALT })).toBeInTheDocument()
    })
  })

  describe('画像があるとき', () => {
    it('画像を、代替テキスト・縦横の大きさ・遅延読み込みなしで表示する', () => {
      render(<ScreenshotFrame src="/shot.webp" alt={ALT} placeholder="お買い物ページ" />)

      const image = screen.getByRole('img', { name: ALT })
      expect(image.tagName).toBe('IMG')
      expect(image).toHaveAttribute('src', '/shot.webp')
      expect(image).toHaveAttribute('width', '1200')
      expect(image).toHaveAttribute('height', '900')
      expect(image).toHaveAttribute('loading', 'eager')
    })

    it('仮画像の文字は、出さない', () => {
      render(<ScreenshotFrame src="/shot.webp" alt={ALT} placeholder="お買い物ページ" />)

      expect(screen.queryByText(TOP_COPY.placeholderLabel)).not.toBeInTheDocument()
    })
  })

  it.each([
    ['画像がないとき', undefined],
    ['画像があるとき', '/shot.webp'],
  ])('%s も、4:3の枠で、場所を確保する', (_label, src) => {
    render(<ScreenshotFrame src={src} alt={ALT} placeholder="お買い物ページ" />)

    expect(screen.getByRole('figure').firstElementChild).toHaveClass('aspect-4/3')
  })
})
