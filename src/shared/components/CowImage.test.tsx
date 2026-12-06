import { render, screen } from '@testing-library/react'
import { COW_ALT } from '@/shared/constants'
import { CowImage } from './CowImage'

describe('CowImage', () => {
  it('正面の牛を、代替テキストつきで表示する', () => {
    render(<CowImage pose="front" />)

    const image = screen.getByRole('img', { name: COW_ALT.front })
    expect(image).toHaveAttribute('src', expect.stringContaining('cow-front'))
  })

  it('お辞儀の牛を、代替テキストつきで表示する', () => {
    render(<CowImage pose="bow" />)

    const image = screen.getByRole('img', { name: COW_ALT.bow })
    expect(image).toHaveAttribute('src', expect.stringContaining('cow-bow'))
  })

  it('縦横の大きさを指定している(読み込み前から場所を確保する)', () => {
    render(<CowImage pose="front" />)

    const image = screen.getByRole('img', { name: COW_ALT.front })
    expect(image).toHaveAttribute('width', '800')
    expect(image).toHaveAttribute('height', '800')
  })

  it('lazy のときは、近くに来てから読み込む', () => {
    render(<CowImage pose="front" eager={false} />)

    const image = screen.getByRole('img', { name: COW_ALT.front })
    expect(image).toHaveAttribute('loading', 'lazy')
    expect(image).not.toHaveAttribute('fetchPriority')
  })

  it('規定では、すぐに、優先して読み込む', () => {
    render(<CowImage pose="front" eager />)

    const image = screen.getByRole('img', { name: COW_ALT.front })
    expect(image).toHaveAttribute('loading', 'eager')
    expect(image).toHaveAttribute('fetchPriority', 'high')
  })

  it('className を付けられる', () => {
    render(<CowImage pose="front" className="w-48" />)

    expect(screen.getByRole('img', { name: COW_ALT.front })).toHaveClass('w-48')
  })
})
