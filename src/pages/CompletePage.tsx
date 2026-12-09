import { COMPLETE_COPY } from '@/features/checkout/content'
import { latestOrder } from '@/features/history/selectors'
import { CowImage } from '@/shared/components/CowImage'
import { LinkButton } from '@/shared/components/LinkButton'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { sumQuantity } from '@/shared/money'
import { useStorage } from '@/shared/storage/useStorage'

/**
 * 決済後のページ:お辞儀の牛・決済完了・直近の決済額と点数・トップへ戻るリンク。
 * 履歴がないときは、/complete の門番(RequireHistory)が、/shop へ飛ばすので、ここには来ない
 */
export function CompletePage() {
  const { history } = useStorage('app:main')
  const order = latestOrder(history)
  useDocumentTitle(COMPLETE_COPY.title)

  if (order === undefined) {
    return null
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-6 text-center">
      <CowImage pose="bow" eager className="w-48" />
      <h1>{COMPLETE_COPY.heading}</h1>
      <p className="text-lg">{COMPLETE_COPY.amount(order.totalYen, sumQuantity(order.items))}</p>
      <LinkButton to="/">{COMPLETE_COPY.back}</LinkButton>
    </div>
  )
}
