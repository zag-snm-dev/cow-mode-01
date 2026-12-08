import { sortOrdersNewestFirst } from '../selectors'
import type { Order } from '@/shared/storage/schema'
import { OrderRow } from './OrderRow'

type OrderListProps = {
  /** 保存されている履歴(並び順は、問わない) */
  history: readonly Order[]
  /** 日時の時間帯(省くと、ブラウザの時間帯) */
  timeZone?: string
}

/** 決済履歴の一覧。新しい順(同じ日時なら、あとから保存したものが先)。開閉の状態は、注文ごと */
export function OrderList({ history, timeZone }: OrderListProps) {
  return (
    <ul role="list" className="space-y-3">
      {sortOrdersNewestFirst(history).map((order) => (
        // key を注文の id にするので、履歴が増えても、開いている行は、開いたまま
        <OrderRow key={order.id} order={order} timeZone={timeZone} />
      ))}
    </ul>
  )
}
