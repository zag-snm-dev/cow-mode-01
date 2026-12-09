import { http, HttpResponse } from 'msw'
import { PRODUCTS_URL } from '@/features/products/api'
import { PRODUCTS } from '../fixtures'

export { PRODUCTS_URL }

export const handlers = [
  // GET /products?limit=5&skip=0(本物と同じく、limit の初期値は 30)
  http.get(PRODUCTS_URL, ({ request }) => {
    const params = new URL(request.url).searchParams
    const limit = Number(params.get('limit') ?? 30)
    const skip = Number(params.get('skip') ?? 0)

    return HttpResponse.json({
      products: PRODUCTS.slice(skip, skip + limit),
      total: PRODUCTS.length,
      skip,
      limit,
    })
  }),
]
