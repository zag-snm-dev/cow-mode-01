import { useInfiniteQuery } from '@tanstack/react-query'
import { PRODUCTS_STALE_TIME_MS } from '@/shared/constants'
import { fetchProducts } from './api'
import type { ProductsResponse } from './schema'

export const productsQueryKey = ['products'] as const

/**
 * 次に取得する位置(skip)。残りがなければ undefined(「もっと見る」を出さない)。
 * 応答の skip と、返ってきた件数から決める
 */
export function getNextPageParam(lastPage: ProductsResponse): number | undefined {
  // 商品が 0 件なのに、残りがあることになっていても、同じ位置を取り続けない
  if (lastPage.products.length === 0) return undefined

  const next = lastPage.skip + lastPage.products.length
  return next < lastPage.total ? next : undefined
}

/** 商品の一覧。「もっと見る」で5件ずつ足し、ページを1本の配列にまとめて返す */
export function useProducts() {
  return useInfiniteQuery({
    queryKey: productsQueryKey,
    queryFn: ({ pageParam, signal }) => fetchProducts(pageParam, signal),
    initialPageParam: 0,
    getNextPageParam,
    select: (data) => data.pages.flatMap((page) => page.products),
    // 5分間は覚えておき、お買い物とカートを行き来しても、取り直さない
    staleTime: PRODUCTS_STALE_TIME_MS,
  })
}
