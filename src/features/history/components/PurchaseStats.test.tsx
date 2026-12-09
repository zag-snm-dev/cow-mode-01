import { render, screen, within } from '@testing-library/react'
import { MYPAGE_COPY } from '../content'
import { PurchaseStats } from './PurchaseStats'

describe('PurchaseStats', () => {
  it('総決済額と決済回数を、項目名つきで表示する', () => {
    render(<PurchaseStats totalYen={123_456} orderCount={5} />)

    const terms = screen.getAllByRole('term').map((term) => term.textContent)
    expect(terms).toEqual([MYPAGE_COPY.totalLabel, MYPAGE_COPY.countLabel])
    const values = screen.getAllByRole('definition')
    expect(values[0]).toHaveTextContent('\u00A5123,456')
    expect(values[1]).toHaveTextContent('5回')
  })

  it('「本物の財布から守られた金額」を、添える', () => {
    render(<PurchaseStats totalYen={1000} orderCount={1} />)

    expect(screen.getByText(MYPAGE_COPY.totalNote)).toBeInTheDocument()
  })

  it('「集計」の領域にまとめる', () => {
    render(<PurchaseStats totalYen={1000} orderCount={1} />)

    const region = screen.getByRole('region', { name: MYPAGE_COPY.statsLabel })
    expect(within(region).getAllByRole('definition')).toHaveLength(2)
  })

  it('大きな金額も、桁区切りで、正確に表示する', () => {
    render(<PurchaseStats totalYen={9_899_999_999_010} orderCount={10} />)

    expect(screen.getAllByRole('definition')[0]).toHaveTextContent('\u00A59,899,999,999,010')
  })

  it('0円・0回も、表示できる', () => {
    render(<PurchaseStats totalYen={0} orderCount={0} />)

    expect(screen.getAllByRole('definition')[0]).toHaveTextContent('\u00A50')
    expect(screen.getAllByRole('definition')[1]).toHaveTextContent('0回')
  })
})
