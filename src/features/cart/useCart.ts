import { calcTotal, sumQuantity } from '@/shared/money'
import { useStorage } from '@/shared/storage/useStorage'
import { addToCart, removeFromCart, setQuantity } from './cartStore'

/** カートの中身と、点数・合計(円)・空かどうか、カートの操作 */
export function useCart() {
  const { cart } = useStorage('app:main')

  return {
    cart,
    /** 数量の合計(行の数ではない) */
    totalQuantity: sumQuantity(cart),
    totalYen: calcTotal(cart),
    isEmpty: cart.length === 0,
    addToCart,
    setQuantity,
    removeFromCart,
  }
}
