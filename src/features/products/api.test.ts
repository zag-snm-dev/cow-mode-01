import { delay, http, HttpResponse } from 'msw'
import { PRODUCTS } from '@/test/fixtures'
import { server } from '@/test/msw/server'
import { fetchProducts, PRODUCTS_URL, ProductsApiError } from './api'

describe('fetchProducts', () => {
  describe('クエリの送信', () => {
    it('limit・skip・select を、クエリで送る', async () => {
      const requests: URL[] = []
      server.use(
        http.get(PRODUCTS_URL, ({ request }) => {
          requests.push(new URL(request.url))
          return HttpResponse.json({ products: [], total: 0, skip: 10, limit: 5 })
        }),
      )

      await fetchProducts(10)

      expect(requests).toHaveLength(1)
      const params = requests[0].searchParams
      expect(params.get('limit')).toBe('5')
      expect(params.get('skip')).toBe('10')
      expect(params.get('select')).toBe('id,title,price,thumbnail')
    })

    it('skip を変えると、続きの商品を取得する', async () => {
      const first = await fetchProducts(0)
      const second = await fetchProducts(5)

      expect(first.products.map((p) => p.id)).toEqual([1, 2, 3, 4, 5])
      expect(second.products.map((p) => p.id)).toEqual([6, 7, 8, 9, 10])
    })

    it('最後のページは、残りだけ。total は全件の数', async () => {
      const last = await fetchProducts(10)

      expect(last.products.map((p) => p.id)).toEqual([11, 12])
      expect(last.total).toBe(12)
    })
  })

  describe('失敗', () => {
    it.each([404, 500, 503])('HTTP %d は、status つきの ProductsApiError', async (status) => {
      server.use(http.get(PRODUCTS_URL, () => HttpResponse.json({ message: 'x' }, { status })))

      const error = await fetchProducts(0).catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ProductsApiError)
      expect(error).toMatchObject({ name: 'ProductsApiError', status })
    })

    it('通信エラーは、status のない ProductsApiError(原因を残す)', async () => {
      server.use(http.get(PRODUCTS_URL, () => HttpResponse.error()))

      const error = await fetchProducts(0).catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ProductsApiError)
      expect((error as ProductsApiError).status).toBeUndefined()
      expect((error as ProductsApiError).cause).toBeDefined()
    })

    it('JSON ではない応答は、ProductsApiError', async () => {
      server.use(http.get(PRODUCTS_URL, () => new HttpResponse('not json', { status: 200 })))

      await expect(fetchProducts(0)).rejects.toBeInstanceOf(ProductsApiError)
    })

    it('応答の形が違うとき(項目が足りない)、ProductsApiError', async () => {
      server.use(
        http.get(PRODUCTS_URL, () =>
          HttpResponse.json({ products: [{ id: 1, price: 9.99 }], total: 1, skip: 0, limit: 5 }),
        ),
      )

      const error = await fetchProducts(0).catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ProductsApiError)
      expect((error as ProductsApiError).cause).toBeDefined()
    })

    it('画像の URL が https ではないとき、ProductsApiError', async () => {
      const broken = { ...PRODUCTS[0], thumbnail: 'http://cdn.dummyjson.com/a.webp' }
      server.use(
        http.get(PRODUCTS_URL, () =>
          HttpResponse.json({ products: [broken], total: 1, skip: 0, limit: 5 }),
        ),
      )

      await expect(fetchProducts(0)).rejects.toBeInstanceOf(ProductsApiError)
    })

    it('応答がオブジェクトではないとき、ProductsApiError', async () => {
      server.use(http.get(PRODUCTS_URL, () => HttpResponse.json([])))

      await expect(fetchProducts(0)).rejects.toBeInstanceOf(ProductsApiError)
    })
  })

  it('中止されたときは、ProductsApiError にせず、AbortError のまま投げる', async () => {
    server.use(
      http.get(PRODUCTS_URL, async () => {
        await delay('infinite')
      }),
    )
    const controller = new AbortController()

    const promise = fetchProducts(0, controller.signal)
    controller.abort()

    await expect(promise).rejects.toMatchObject({ name: 'AbortError' })
  })
})
