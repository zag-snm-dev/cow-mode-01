import { useRef } from 'react'
import { CardView } from '@/features/card/components/CardView'
import { useCard } from '@/features/card/useCard'
import { changeQuantityWithNotice, removeFromCartWithNotice } from '@/features/cart/cartActions'
import { CartItemRow } from '@/features/cart/components/CartItemRow'
import { CartSummary } from '@/features/cart/components/CartSummary'
import { EmptyCart } from '@/features/cart/components/EmptyCart'
import { CART_COPY } from '@/features/cart/content'
import { useCart } from '@/features/cart/useCart'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import type { CartItem } from '@/shared/storage/schema'

/**
 * カートページ。数量の変更・削除は、保存の窓口を通るので、
 * 小計・合計・点数・ヘッダーのバッジ・保存が、同時に更新される。
 * 使用カードの縮小表示は、ここ(ページ)で作って、CartSummary に渡す
 * (features/cart が、features/card を参照しないため)。
 * 決済ボタンは、feature/checkout でつなぐ(それまでは、押せない)
 */
export function CartPage() {
  const { cart, totalQuantity, totalYen, isEmpty } = useCart()
  const { card } = useCard()
  const headingRef = useRef<HTMLHeadingElement>(null)
  useDocumentTitle(CART_COPY.title)

  function handleRemove(item: CartItem) {
    // 押した「削除」が消えるので、成功したら、見出しにフォーカスを移す
    if (removeFromCartWithNotice(item)) {
      headingRef.current?.focus()
    }
  }

  return (
    <div className="space-y-6">
      <h1 ref={headingRef} tabIndex={-1} className="outline-none">
        {CART_COPY.title}
      </h1>

      {isEmpty ? (
        <EmptyCart />
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
          <ul role="list" className="divide-y divide-gold/30">
            {cart.map((item) => (
              <CartItemRow
                key={item.productId}
                item={item}
                onChangeQuantity={changeQuantityWithNotice}
                onRemove={handleRemove}
              />
            ))}
          </ul>

          <CartSummary
            totalQuantity={totalQuantity}
            totalYen={totalYen}
            cardPreview={
              card === null ? null : <CardView side="front" name={card.name} className="w-40" />
            }
          />
        </div>
      )}
    </div>
  )
}
