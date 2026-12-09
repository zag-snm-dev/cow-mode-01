import { useCallback, useRef } from 'react'
import { useMutation } from '@tanstack/react-query'
import type { Order } from '@/shared/storage/schema'
import { completeCheckout } from './checkout'
import { checkoutErrorMessage, toCheckoutError } from './errors'
import { simulatePayment } from './simulatePayment'

type UseCheckoutOptions = {
  /** 決済が確定したとき(保存は済んでいる) */
  onSuccess?: (order: Order) => void
}

/**
 * 決済の実行。疑似の待ち時間のあと、決済を確定する。
 * 二重の実行は、ref で止める(処理中の再呼び出しは、無視する)
 */
export function useCheckout({ onSuccess }: UseCheckoutOptions = {}) {
  // state ではなく ref:同じ瞬間の2回目の呼び出しを、再描画を待たずに止める
  const inFlight = useRef(false)

  const mutation = useMutation({
    mutationFn: async () => {
      await simulatePayment()
      return completeCheckout()
    },
    onSuccess: (order) => {
      onSuccess?.(order)
    },
    onError: (error) => {
      // 想定外の失敗は、原因を残す
      if (toCheckoutError(error).code === 'unknown') {
        console.error(error)
      }
    },
    onSettled: () => {
      inFlight.current = false
    },
  })

  const { mutate } = mutation
  const checkout = useCallback(() => {
    if (inFlight.current) return
    inFlight.current = true
    mutate()
  }, [mutate])

  return {
    checkout,
    isPending: mutation.isPending,
    /** 失敗したときの、画面に出す文言(なければ null) */
    errorMessage: mutation.isError ? checkoutErrorMessage(mutation.error) : null,
  }
}
