import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/renderWithProviders'
import { MYPAGE_COPY } from '../content'
import { EmptyHistory } from './EmptyHistory'

describe('EmptyHistory', () => {
  it('「購入履歴がありません」を表示する', () => {
    renderWithProviders(<EmptyHistory />)

    expect(screen.getByText(MYPAGE_COPY.emptyMessage)).toBeInTheDocument()
  })

  it('ご褒美の文言のリンクは、トップ(/)へ向かう', () => {
    renderWithProviders(<EmptyHistory />)

    expect(screen.getByRole('link', { name: MYPAGE_COPY.emptyLink })).toHaveAttribute('href', '/')
  })
})
