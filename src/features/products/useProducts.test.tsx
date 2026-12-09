import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { PRODUCTS } from '@/test/fixtures'
import { server } from '@/test/msw/server'
import { PRODUCTS_URL } from './api'
import type { ProductsResponse } from './schema'
import { getNextPageParam, useProducts } from './useProducts'

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
}

function createWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

function page(skip: number, count: number, total = 12): ProductsResponse {
  return { products: PRODUCTS.slice(skip, skip + count), total, skip, limit: 5 }
}

describe('getNextPageParam', () => {
  it('残りがあれば、次の skip を返す', () => {
    expect(getNextPageParam(page(0, 5))).toBe(5)
    expect(getNextPageParam(page(5, 5))).toBe(10)
  })

  it('最後のページ(残りの件数が、5件に足りない)は、undefined', () => {
    expect(getNextPageParam(page(10, 2))).toBeUndefined()
  })

  it('ちょうど全件に達したら、undefined', () => {
    expect(getNextPageParam(page(5, 5, 10))).toBeUndefined()
  })

  it('商品が 0 件なら、残りがあることになっていても、undefined(同じ位置を取り続けない)', () => {
    expect(getNextPageParam({ products: [], total: 12, skip: 5, limit: 5 })).toBeUndefined()
  })

  it('応答の skip から数える(件数だけを足さない)', () => {
    expect(getNextPageParam(page(5, 3))).toBe(8)
  })
})

describe('useProducts', () => {
  it('はじめは 5件。続きを取るたびに 10件 → 12件(全件)になる', async () => {
    const client = createClient()
    const { result } = renderHook(() => useProducts(), { wrapper: createWrapper(client) })

    await waitFor(() => expect(result.current.data).toHaveLength(5))
    expect(result.current.hasNextPage).toBe(true)

    await act(async () => {
      await result.current.fetchNextPage()
    })
    await waitFor(() => expect(result.current.data).toHaveLength(10))
    expect(result.current.hasNextPage).toBe(true)

    await act(async () => {
      await result.current.fetchNextPage()
    })
    await waitFor(() => expect(result.current.data).toHaveLength(12))
    expect(result.current.hasNextPage).toBe(false)
  })

  it('ページではなく、1本の商品の配列で返す(順番どおり)', async () => {
    const client = createClient()
    const { result } = renderHook(() => useProducts(), { wrapper: createWrapper(client) })

    await waitFor(() => expect(result.current.data).toHaveLength(5))
    await act(async () => {
      await result.current.fetchNextPage()
    })

    await waitFor(() => expect(result.current.data).toHaveLength(10))
    expect(result.current.data?.map((product) => product.id)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ])
    expect(result.current.data?.[0]).toEqual(PRODUCTS[0])
  })

  it('覚えている間は、使い直して、取り直さない(お買い物とカートを行き来しても)', async () => {
    let requestCount = 0
    server.use(
      http.get(PRODUCTS_URL, () => {
        requestCount++
        return HttpResponse.json(page(0, 5))
      }),
    )
    const client = createClient()
    const first = renderHook(() => useProducts(), { wrapper: createWrapper(client) })
    await waitFor(() => expect(first.result.current.data).toHaveLength(5))
    first.unmount()

    const second = renderHook(() => useProducts(), { wrapper: createWrapper(client) })

    // すぐに、覚えていた商品が出る(読み込み中にならない)
    expect(second.result.current.data).toHaveLength(5)
    expect(second.result.current.isPending).toBe(false)
    expect(requestCount).toBe(1)
  })

  it('最初の取得に失敗したら、エラーになり、再試行で取り直せる', async () => {
    server.use(http.get(PRODUCTS_URL, () => HttpResponse.json({}, { status: 500 }), { once: true }))
    const client = createClient()
    const { result } = renderHook(() => useProducts(), { wrapper: createWrapper(client) })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.data).toBeUndefined()

    await act(async () => {
      await result.current.refetch()
    })

    await waitFor(() => expect(result.current.data).toHaveLength(5))
    expect(result.current.isError).toBe(false)
  })

  it('続きの取得に失敗しても、表示済みの商品は残り、もう一度取れる', async () => {
    let failSecondPage = true

    server.use(
      http.get(PRODUCTS_URL, ({ request }) => {
        const params = new URL(request.url).searchParams
        const skip = params.get('skip') ?? '0'
        const limit = Number(params.get('limit') ?? 30)

        if (failSecondPage && skip === '5') {
          return HttpResponse.json({ message: 'fail second page' }, { status: 500 })
        }

        const numSkip = Number(skip)
        return HttpResponse.json({
          products: PRODUCTS.slice(numSkip, numSkip + limit),
          total: PRODUCTS.length,
          skip: numSkip,
          limit,
        })
      }),
    )

    const client = createClient()
    const { result } = renderHook(() => useProducts(), { wrapper: createWrapper(client) })
    await waitFor(() => expect(result.current.data).toHaveLength(5))

    let nextPageOutcome: Awaited<ReturnType<typeof result.current.fetchNextPage>> | undefined
    await act(async () => {
      nextPageOutcome = await result.current.fetchNextPage()
    })

    expect(nextPageOutcome?.isFetchNextPageError).toBe(true)
    expect(nextPageOutcome?.data).toHaveLength(5)
    expect(nextPageOutcome?.hasNextPage).toBe(true)

    failSecondPage = false
    await act(async () => {
      await result.current.fetchNextPage()
    })

    await waitFor(() => expect(result.current.data).toHaveLength(10))
    expect(result.current.data).toHaveLength(10)
  })

  it('応答の形が想定と違うとき(画像が https ではない)、エラーになる', async () => {
    const broken = { ...PRODUCTS[0], thumbnail: 'http://cdn.dummyjson.com/a.webp' }
    server.use(
      http.get(PRODUCTS_URL, () =>
        HttpResponse.json({ products: [broken], total: 1, skip: 0, limit: 5 }),
      ),
    )
    const client = createClient()
    const { result } = renderHook(() => useProducts(), { wrapper: createWrapper(client) })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.data).toBeUndefined()
  })
})
