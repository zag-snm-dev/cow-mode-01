import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

// 仮実装(feature/checkout で作る)
export function CompletePage() {
  useDocumentTitle('決済完了')
  return <h1>決済が完了しました</h1>
}
