import { Button } from '@/shared/components/Button'
import { ItemImage } from '@/shared/components/ItemImage'
import { calcSubtotal, formatYen } from '@/shared/money'
import type { CartItem } from '@/shared/storage/schema'
import { CART_COPY } from '../content'
import { QuantityStepper } from './QuantityStepper'

type CartItemRowProps = {
  item: CartItem
  onChangeQuantity: (productId: number, quantity: number) => void
  onRemove: (item: CartItem) => void
  /** 決済の処理中など、数量の変更と削除を、できなくする */
  disabled?: boolean
}

/** カートの1行:画像・名前(最大3行)・単価・数量の増減・小計・削除。親の <ul> の中の <li> */
export function CartItemRow({
  item,
  onChangeQuantity,
  onRemove,
  disabled = false,
}: CartItemRowProps) {
  return (
    <li className="flex gap-4 py-4">
      <ItemImage src={item.imageUrl} className="size-20 shrink-0 md:size-24" />

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <h2 className="line-clamp-3 min-w-0 font-sans text-base leading-6 font-bold wrap-break-words text-ivory">
            {item.name}
          </h2>
          <Button
            variant="secondary"
            className="shrink-0"
            disabled={disabled}
            aria-label={CART_COPY.removeLabel(item.name)}
            onClick={() => onRemove(item)}
          >
            {CART_COPY.remove}
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-ivory/90">
            <span className="sr-only">{CART_COPY.unitPriceLabel}</span>
            {formatYen(item.priceYen)}
          </p>
          <QuantityStepper
            name={item.name}
            quantity={item.quantity}
            disabled={disabled}
            onChange={(quantity) => onChangeQuantity(item.productId, quantity)}
          />
          <p className="font-bold text-gold">
            {`${CART_COPY.subtotalLabel} ${formatYen(calcSubtotal(item))}`}
          </p>
        </div>
      </div>
    </li>
  )
}
