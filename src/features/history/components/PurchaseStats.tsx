import { formatYen } from '@/shared/money'
import { MYPAGE_COPY } from '../content'

type PurchaseStatsProps = {
  totalYen: number
  orderCount: number
}

/** 総決済額と、決済回数。総決済額は「本物の財布から守られた金額」として見せる */
export function PurchaseStats({ totalYen, orderCount }: PurchaseStatsProps) {
  return (
    <section
      aria-label={MYPAGE_COPY.statsLabel}
      className="space-y-3 rounded-card border border-gold/40 bg-surface p-4"
    >
      <dl className="grid grid-cols-2 gap-4">
        <div>
          <dt className="text-sm text-ivory/80">{MYPAGE_COPY.totalLabel}</dt>
          <dd className="text-2xl font-bold wrap-break-words text-gold">{formatYen(totalYen)}</dd>
        </div>
        <div>
          <dt className="text-sm text-ivory/80">{MYPAGE_COPY.countLabel}</dt>
          <dd className="text-2xl font-bold text-gold">{MYPAGE_COPY.countText(orderCount)}</dd>
        </div>
      </dl>
      <p className="text-sm">{MYPAGE_COPY.totalNote}</p>
    </section>
  )
}
