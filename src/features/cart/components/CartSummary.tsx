import { useId, type ReactNode } from 'react'
import { Button } from '@/shared/components/Button'
import { formatYen } from '@/shared/money'
import { CART_COPY } from '../content'

type CartSummaryProps = {
  /** 数量の合計(行の数ではない) */
  totalQuantity: number
  totalYen: number
  /**
   * 使用カードの縮小表示。カードの機能(features/card)を、ここで参照しないよう、
   * 親(ページ)から受け取る
   */
  cardPreview: ReactNode
  /** 決済ボタンを押したとき。なければ、押せない */
  onCheckout?: () => void
}

/** お支払い:点数・合計・利用上限(∞)・使用カード・決済ボタン */
export function CartSummary({
  totalQuantity,
  totalYen,
  cardPreview,
  onCheckout,
}: CartSummaryProps) {
  const headingId = useId()

  return (
    <section
      aria-labelledby={headingId}
      className="space-y-4 rounded-card border border-gold/40 bg-surface p-4"
    >
      <h2 id={headingId}>{CART_COPY.summaryHeading}</h2>

      <dl className="space-y-2">
        <div className="flex items-baseline justify-between gap-4">
          <dt>{CART_COPY.totalQuantityLabel}</dt>
          <dd>{CART_COPY.quantityText(totalQuantity)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt>{CART_COPY.totalYenLabel}</dt>
          <dd className="text-xl font-bold text-gold">{formatYen(totalYen)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt>{CART_COPY.limitLabel}</dt>
          <dd>
            <span aria-hidden="true">{CART_COPY.limitSymbol}</span>
            <span className="sr-only">{CART_COPY.limitSpoken}</span>
          </dd>
        </div>
      </dl>

      <div className="space-y-2">
        <p className="font-bold">{CART_COPY.cardLabel}</p>
        {cardPreview}
      </div>

      <Button className="w-full" disabled={onCheckout === undefined} onClick={onCheckout}>
        {CART_COPY.checkout}
      </Button>
    </section>
  )
}
