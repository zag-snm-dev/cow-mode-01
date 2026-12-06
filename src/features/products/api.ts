import { PRODUCTS_PAGE_SIZE } from '@/shared/constants'
import { productsResponseSchema, type ProductsResponse } from './schema'

export const PRODUCTS_URL = 'https://dummyjson.com/products'

// 使う4項目だけを、取得する(応答を小さくする)
const SELECT_FIELDS = 'id,title,price,thumbnail'

/** 商品の取得に失敗した(通信・HTTP・応答の形のどれか) */
export class ProductsApiError extends Error {
  /** HTTP エラーのときの、ステータス */
  readonly status?: number

  constructor(message: string, options?: { status?: number; cause?: unknown }) {
    super(message, { cause: options?.cause })
    this.name = 'ProductsApiError'
    this.status = options?.status
  }
}

function isAbortError(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true
  if (error instanceof Error && error.name === 'AbortError') return true
  if (typeof error === 'object' && error !== null && 'name' in error) {
    return (error as { name?: unknown }).name === 'AbortError'
  }
  return false
}

/** 商品を、skip 件目から PRODUCTS_PAGE_SIZE 件、取得する。応答は、zod で検証してから返す */
export async function fetchProducts(skip: number, signal?: AbortSignal): Promise<ProductsResponse> {
  const url = new URL(PRODUCTS_URL)
  url.searchParams.set('limit', String(PRODUCTS_PAGE_SIZE))
  url.searchParams.set('skip', String(skip))
  url.searchParams.set('select', SELECT_FIELDS)

  let response: Response
  try {
    response = await fetch(url, { signal })
  } catch (error) {
    // 中止(画面を離れたなど)は、失敗ではないので、そのまま投げる
    if (isAbortError(error, signal)) throw error
    throw new ProductsApiError('商品を取得できませんでした(通信エラー)', { cause: error })
  }

  if (!response.ok) {
    throw new ProductsApiError(`商品を取得できませんでした(HTTP ${response.status})`, {
      status: response.status,
    })
  }

  let json: unknown
  try {
    json = await response.json()
  } catch (error) {
    throw new ProductsApiError('商品の応答が、JSON ではありません', { cause: error })
  }

  const result = productsResponseSchema.safeParse(json)
  if (!result.success) {
    throw new ProductsApiError('商品の応答の形が、想定と違います', { cause: result.error })
  }
  return result.data
}
