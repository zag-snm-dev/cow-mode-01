import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { CardView } from '@/features/card/components/CardView'
import { useCard } from '@/features/card/useCard'
import { changeQuantityWithNotice, removeFromCartWithNotice } from '@/features/cart/cartActions'
import { CartItemRow } from '@/features/cart/components/CartItemRow'
import { CartSummary } from '@/features/cart/components/CartSummary'
import { EmptyCart } from '@/features/cart/components/EmptyCart'
import { CART_COPY } from '@/features/cart/content'
import { useCart } from '@/features/cart/useCart'
import { useCheckout } from '@/features/checkout/useCheckout'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { calcTotal, sumQuantity } from '@/shared/money'
import type { CartItem } from '@/shared/storage/schema'

/**
 * カートページ。数量の変更・削除は、保存の窓口を通るので、
 * 小計・合計・点数・ヘッダーのバッジ・保存が、同時に更新される。
 * 使用カードの縮小表示は、ここ(ページ)で作って、CartSummary に渡す
 * (features/cart が、features/card を参照しないため)。
 *
 * 決済:押すと、処理中になり(数量の変更・削除・決済ボタンを、まとめて止める)、
 * 成功したら /complete へ(replace)。失敗したら、エラーを出して、カートは残る
 */
export function CartPage() {
  const { cart } = useCart()
  const { card } = useCard()
  const navigate = useNavigate()
  const headingRef = useRef<HTMLHeadingElement>(null)
  // 決済を押した時点のカート。処理中は、これを表示する
  // (保存でカートが空になってから、/complete へ移るまでの間に、「カートは空です」を見せないため)
  const [frozenCart, setFrozenCart] = useState<readonly CartItem[] | null>(null)
  const { checkout, isPending, errorMessage } = useCheckout({
    // 履歴に残さず(replace)、決済後のページへ。「戻る」で、空のカートに戻らない
    onSuccess: () => navigate('/complete', { replace: true }),
  })
  useDocumentTitle(CART_COPY.title)

  const shownCart = (isPending || errorMessage !== null) && frozenCart !== null ? frozenCart : cart
  // 処理中は、空の表示を出さない
  const isEmpty = shownCart.length === 0 && !isPending && !errorMessage

  function handleRemove(item: CartItem) {
    // 押した「削除」が消えるので、成功したら、見出しにフォーカスを移す
    if (removeFromCartWithNotice(item)) {
      headingRef.current?.focus()
    }
  }

  function handleCheckout() {
    setFrozenCart(cart)
    checkout()
  }

  return (
    <div className="space-y-6">
      <h1 ref={headingRef} tabIndex={-1} className="outline-none">
        {CART_COPY.title}
      </h1>

      {isEmpty ? (
        <EmptyCart />
      ) : (
        // 処理中は、中の操作(ボタン)を、まとめて止める
        <fieldset disabled={isPending} className="min-w-0">
          <legend className="sr-only">{CART_COPY.contentsLegend}</legend>
          <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
            <ul role="list" className="divide-y divide-gold/30">
              {shownCart.map((item) => (
                <CartItemRow
                  key={item.productId}
                  item={item}
                  onChangeQuantity={changeQuantityWithNotice}
                  onRemove={handleRemove}
                  disabled={isPending}
                />
              ))}
            </ul>

            <CartSummary
              totalQuantity={sumQuantity(shownCart)}
              totalYen={calcTotal(shownCart)}
              cardPreview={
                card === null ? null : <CardView side="front" name={card.name} className="w-40" />
              }
              onCheckout={handleCheckout}
              isCheckingOut={isPending}
              checkoutError={errorMessage}
            />
          </div>
        </fieldset>
      )}
    </div>
  )
}
