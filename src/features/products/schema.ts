import { z } from 'zod'
import { PRICE_YEN_MAX, YEN_PER_USD } from '@/shared/constants'
import { cartItemSchema, httpsUrlSchema } from '@/shared/storage/schema'

/** ドルの価格の上限。円にしたとき、カートの価格の上限(PRICE_YEN_MAX)を超えない値 */
export const MAX_PRODUCT_PRICE_USD = Math.floor(PRICE_YEN_MAX / YEN_PER_USD)

/** DummyJSON の商品(アプリが使う4項目だけ。ほかの項目は、捨てる) */
export const productSchema = z.object({
  id: z.int(),
  // カートに入れるときの商品名と、同じ決まり(1〜200字)にする
  title: cartItemSchema.shape.name,
  /** ドルの価格。画面には、円に換算して出す */
  price: z.number().min(0).max(MAX_PRODUCT_PRICE_USD),
  /** 画像の URL(https だけ) */
  thumbnail: httpsUrlSchema,
})

/** 一覧の応答(`/products?limit=5&skip=0` の形) */
export const productsResponseSchema = z.object({
  products: z.array(productSchema),
  total: z.int().min(0),
  skip: z.int().min(0),
  limit: z.int().min(0),
})

export type Product = z.infer<typeof productSchema>
export type ProductsResponse = z.infer<typeof productsResponseSchema>
