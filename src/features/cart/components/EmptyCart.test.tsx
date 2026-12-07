import { screen } from '@testing-library/react'
import { COW_ALT } from '@/shared/constants'
import { renderWithProviders } from '@/test/renderWithProviders'
import { CART_COPY } from '../content'
import { EmptyCart } from './EmptyCart'

describe('EmptyCart', () => {
  it('正面の牛と、「カートは空です」を表示する', () => {
    renderWithProviders(<EmptyCart />)

    expect(screen.getByRole('img', { name: COW_ALT.front })).toBeInTheDocument()
    expect(screen.getByText(CART_COPY.emptyMessage)).toBeInTheDocument()
  })

  it('「お買い物へ」のリンクは、/shop へ向かう', () => {
    renderWithProviders(<EmptyCart />)

    expect(screen.getByRole('link', { name: CART_COPY.goShopping })).toHaveAttribute(
      'href',
      '/shop',
    )
  })
})
