import { PRODUCTS_URL } from './handlers'

type ProductsResponse = {
  products: { id: number; title: string }[]
  total: number
  skip: number
  limit: number
}

async function fetchProducts(query: string) {
  const res = await fetch(`${PRODUCTS_URL}?${query}`)
  return (await res.json()) as ProductsResponse
}

describe('DummyJSON /products のモック', () => {
  it('ハンドラーのないリクエストはエラーにする', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      await expect(fetch('http://127.0.0.1:49153/unhandled')).rejects.toMatchObject({
        cause: expect.objectContaining({
          message: expect.stringContaining('Cannot bypass a request'),
        }),
      })
    } finally {
      error.mockRestore()
    }
  })

  it('limit と skip に応じて、先頭の5件を返す', async () => {
    const data = await fetchProducts('limit=5&skip=0')

    expect(data.products.map((p) => p.id)).toEqual([1, 2, 3, 4, 5])
    expect(data).toMatchObject({ total: 12, skip: 0, limit: 5 })
  })

  it('skip を進めると、続きを返す', async () => {
    const data = await fetchProducts('limit=5&skip=5')

    expect(data.products.map((p) => p.id)).toEqual([6, 7, 8, 9, 10])
  })

  it('最後のページは、残りだけを返す', async () => {
    const data = await fetchProducts('limit=5&skip=10')

    expect(data.products.map((p) => p.id)).toEqual([11, 12])
  })

  it('skip が total 以上なら、空にする', async () => {
    const data = await fetchProducts('limit=5&skip=12')

    expect(data.products).toEqual([])
  })
})
