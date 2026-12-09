import { TOAST_ERROR_MS, TOAST_EXIT_MS, TOAST_SUCCESS_MS } from '@/shared/constants'

export type ToastKind = 'success' | 'error'

export type Toast = {
  id: number
  kind: ToastKind
  message: string
  /** 消える動きの最中(動きが終わると、取り除かれる) */
  leaving: boolean
}

type Listener = () => void

const listeners = new Set<Listener>()
let current: Toast | null = null
let nextId = 1
let leaveTimer: ReturnType<typeof setTimeout> | undefined
let removeTimer: ReturnType<typeof setTimeout> | undefined

/** 表示する時間。エラーは、成功より長い */
export function toastDuration(kind: ToastKind): number {
  return kind === 'error' ? TOAST_ERROR_MS : TOAST_SUCCESS_MS
}

function notify(): void {
  for (const listener of [...listeners]) {
    listener()
  }
}

function clearTimers(): void {
  clearTimeout(leaveTimer)
  clearTimeout(removeTimer)
  leaveTimer = undefined
  removeTimer = undefined
}

function startLeaving(): void {
  if (current === null) return
  current = { ...current, leaving: true }
  notify()
  removeTimer = setTimeout(() => {
    current = null
    notify()
  }, TOAST_EXIT_MS)
}

/** 通知を出す。いま出ている通知があれば、置き換える(重ねない) */
export function showToast(kind: ToastKind, message: string): void {
  clearTimers()
  current = { id: nextId++, kind, message, leaving: false }
  notify()
  leaveTimer = setTimeout(startLeaving, toastDuration(kind))
}

/** いま出ている通知(なければ null)。変わらない間は、同じオブジェクトを返す */
export function getToast(): Toast | null {
  return current
}

export function subscribeToast(listener: Listener): () => void {
  // 同じ関数を2回購読しても、別々に解除できるよう、包んで登録する
  const wrapped: Listener = () => listener()
  listeners.add(wrapped)
  return () => {
    listeners.delete(wrapped)
  }
}

/** テスト用:通知とタイマーを、すべて捨てる */
export function resetToastsForTests(): void {
  clearTimers()
  current = null
  nextId = 1
  listeners.clear()
}
