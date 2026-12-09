import { CowImage } from '@/shared/components/CowImage'
import { LinkButton } from '@/shared/components/LinkButton'
import { CART_COPY } from '../content'

/** カートが空のとき:牛キャラ(正面)と、お買い物へのリンク */
export function EmptyCart() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-8 text-center">
      <CowImage pose="front" className="w-40" />
      <p className="text-lg font-bold">{CART_COPY.emptyMessage}</p>
      <LinkButton to="/shop">{CART_COPY.goShopping}</LinkButton>
    </div>
  )
}
