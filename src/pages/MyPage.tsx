import { useId } from 'react'
import { CardView } from '@/features/card/components/CardView'
import { useCard } from '@/features/card/useCard'
import { EmptyHistory } from '@/features/history/components/EmptyHistory'
import { OrderList } from '@/features/history/components/OrderList'
import { PurchaseStats } from '@/features/history/components/PurchaseStats'
import { MYPAGE_COPY } from '@/features/history/content'
import { summarizeHistory } from '@/features/history/selectors'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { useStorage } from '@/shared/storage/useStorage'

/**
 * マイページ:カード(表と裏を、横に並べる)・総決済額と決済回数・決済履歴(新しい順)。
 * 履歴が空のとき(カード未作成の人を含む)は、「購入履歴がありません」と、トップへのリンク。
 * 決済で履歴が増えると、開いたままでも、集計と一覧が、自動で更新される
 */
export function MyPage() {
  const { card } = useCard()
  const { history } = useStorage('app:main')
  const historyHeadingId = useId()
  useDocumentTitle(MYPAGE_COPY.title)

  const summary = summarizeHistory(history)

  return (
    <div className="space-y-8">
      <h1>{MYPAGE_COPY.title}</h1>

      {card !== null && (
        <section aria-label={MYPAGE_COPY.cardsLabel}>
          {/* 320px 幅でも、縦に積まず、2枚を横に並べる。幅が広いときは、2枚で 32rem まで */}
          <div className="mx-auto grid w-full max-w-lg grid-cols-2 gap-2">
            <CardView side="front" name={card.name} />
            <CardView side="back" number={card.number} />
          </div>
        </section>
      )}

      {history.length === 0 ? (
        <EmptyHistory />
      ) : (
        <>
          <PurchaseStats totalYen={summary.totalYen} orderCount={summary.orderCount} />

          <section aria-labelledby={historyHeadingId} className="space-y-4">
            <h2 id={historyHeadingId}>{MYPAGE_COPY.historyHeading}</h2>
            <OrderList history={history} />
          </section>
        </>
      )}
    </div>
  )
}
