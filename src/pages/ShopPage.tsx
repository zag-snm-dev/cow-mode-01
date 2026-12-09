import { addToCartWithNotice } from '@/features/cart/addToCartWithNotice'
import { ProductSection } from '@/features/products/components/ProductSection'
import type { Product } from '@/features/products/schema'
import { productToCartItem } from '@/features/products/toCartItem'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

// 商品(products)をカートの行(cart)にするのは、両方を知っているページの役目
function handleAdd(product: Product) {
  addToCartWithNotice(productToCartItem(product))
}

export function ShopPage() {
  useDocumentTitle('お買い物')

  return (
    <div className="space-y-6">
      <h1>お買い物</h1>
      <ProductSection onAdd={handleAdd} />
    </div>
  )
}
