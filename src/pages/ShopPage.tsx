import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

// 仮実装(feature/products で商品一覧を作る)
export function ShopPage() {
  useDocumentTitle('お買い物')
  return <h1>お買い物</h1>
}
