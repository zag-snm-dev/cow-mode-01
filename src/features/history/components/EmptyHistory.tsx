import { LinkButton } from '@/shared/components/LinkButton'
import { MYPAGE_COPY } from '../content'

/** 履歴が空のとき(カード未作成の人を含む):メッセージと、トップへのリンク */
export function EmptyHistory() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-6 text-center">
      <p className="text-lg font-bold">{MYPAGE_COPY.emptyMessage}</p>
      <LinkButton to="/">{MYPAGE_COPY.emptyLink}</LinkButton>
    </div>
  )
}
