import { usdToYen } from '@/shared/money'
import type { CartItem } from '@/shared/storage/schema'
import type { Product } from './schema'

/**
 * 商品を、カートの行にする。
 * 価格は、この時点の円に換算して確定する(あとで為替や商品の価格が変わっても、カートの価格は変わらない)
 */
export function productToCartItem(product: Product, quantity = 1): CartItem {
  return {
    productId: product.id,
    name: product.title,
    priceYen: usdToYen(product.price),
    quantity,
    imageUrl: product.thumbnail,
  }
}
