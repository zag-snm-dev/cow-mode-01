import { useQuery } from '@tanstack/react-query'
import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { useLocation } from 'react-router'
import { PRODUCTS_URL } from './msw/handlers'
import { server } from './msw/server'
import { renderWithProviders } from './renderWithProviders'

function CurrentPath() {
  const { pathname } = useLocation()
  return <p>{pathname}</p>
}

function FirstProductTitle() {
  const query = useQuery({
    queryKey: ['first-product'],
    queryFn: async () => {
      const res = await fetch(`${PRODUCTS_URL}?limit=1`)
      if (!res.ok) throw new Error('取得に失敗しました')
      const data = (await res.json()) as { products: { title: string }[] }
      return data.products[0].title
    },
  })

  if (query.isError) return <p>エラー</p>
  if (query.isPending) return <p>読み込み中</p>
  return <p>{query.data}</p>
}

describe('renderWithProviders', () => {
  it('route で、最初のパスを指定できる', () => {
    renderWithProviders(<CurrentPath />, { route: '/shop' })

    expect(screen.getByText('/shop')).toBeInTheDocument()
  })

  it('mswのモックから、商品を取得できる', async () => {
    renderWithProviders(<FirstProductTitle />)

    expect(await screen.findByText('Sample Product 1')).toBeInTheDocument()
  })

  it('取得に失敗したとき、再試行せずにエラーになる', async () => {
    server.use(http.get(PRODUCTS_URL, () => HttpResponse.error()))

    renderWithProviders(<FirstProductTitle />)

    expect(await screen.findByText('エラー')).toBeInTheDocument()
  })
})
