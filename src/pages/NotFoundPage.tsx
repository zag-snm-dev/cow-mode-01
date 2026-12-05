import { LinkButton } from '@/shared/components/LinkButton'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('ページが見つかりません')

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 text-center">
      <h1>ページが見つかりません</h1>
      <p>お探しのページは、見つかりませんでした。</p>
      <LinkButton to="/">トップページへ</LinkButton>
    </div>
  )
}
