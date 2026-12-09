import { useSyncExternalStore } from 'react'
import { LAYOUT_COPY } from '@/shared/components/layoutCopy'
import { getToast, subscribeToast, type Toast } from './toastStore'

function ToastBody({ toast }: { toast: Toast }) {
  const isError = toast.kind === 'error'

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 rounded-card border-2 bg-surface px-4 py-3 shadow-glow motion-reduce:animate-none ${
        toast.leaving ? 'animate-toast-out' : 'animate-toast-in'
      } ${isError ? 'border-pink' : 'border-gold'}`}
    >
      <span aria-hidden="true" className={`font-bold ${isError ? 'text-pink' : 'text-gold'}`}>
        {isError ? '!' : '✓'}
      </span>
      <p>{toast.message}</p>
    </div>
  )
}

/**
 * 通知(Toast)を、画面の上部に出す。1つだけ(新しい通知が、置き換える)。
 * 成功は role="status"(領域は、通知がないときも置いておく)、
 * エラーは role="alert"(エラーのときだけ出す)で、読み上げる。
 * 動きを減らす設定のときは、動きを付けず、表示・非表示だけにする
 */
export function ToastViewer() {
  const toast = useSyncExternalStore(subscribeToast, getToast)

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-[calc(0.75rem+env(safe-area-inset-top))]">
      <div role="status" aria-label={LAYOUT_COPY.toast} className="max-w-md">
        {toast?.kind === 'success' && <ToastBody toast={toast} />}
      </div>
      {toast?.kind === 'error' && (
        <div role="alert" className="max-w-md">
          <ToastBody toast={toast} />
        </div>
      )}
    </div>
  )
}
