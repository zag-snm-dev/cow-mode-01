import { ProductSection } from '@/features/products/components/ProductSection'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

// 「カートに追加」は、feature/cart-store で、onAdd をつなぐ(それまでは押せない)
export function ShopPage() {
  useDocumentTitle('お買い物')

  return (
    <div className="space-y-6">
      <h1>お買い物</h1>
      <ProductSection />
    </div>
  )
}
