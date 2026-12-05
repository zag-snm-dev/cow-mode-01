import cowFront from '@/assets/images/cow-front.png'
import { NEED_CARD_COPY } from '@/features/card/content'
import { LinkButton } from '@/shared/components/LinkButton'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

/** カード未作成の人が /shop や /cart を開いたときに、その場に表示する */
export function NeedCardPage() {
  useDocumentTitle(NEED_CARD_COPY.heading)

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 text-center">
      {/* 画面の最初に見える牛なので、遅延読み込みにしない(CowImage は feature/top-page で作る) */}
      <img
        src={cowFront}
        alt={NEED_CARD_COPY.cowAlt}
        width={800}
        height={800}
        className="h-auto w-48"
      />
      <h1>{NEED_CARD_COPY.heading}</h1>
      <p>{NEED_CARD_COPY.body}</p>
      <LinkButton to="/">{NEED_CARD_COPY.link}</LinkButton>
    </div>
  )
}
