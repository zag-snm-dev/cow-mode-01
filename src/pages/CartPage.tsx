import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

// 仮実装(feature/cart-page で作る)
export function CartPage() {
  useDocumentTitle('カート')
  return <h1>カート</h1>
}
