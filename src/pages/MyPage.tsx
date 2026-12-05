import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

// 仮実装(feature/mypage で作る)
export function MyPage() {
  useDocumentTitle('マイページ')
  return <h1>マイページ</h1>
}
