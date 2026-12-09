import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useCard } from '@/features/card/useCard'
import { NO_HISTORY_NOTICE } from '@/features/history/content'
import { NeedCardPage } from '@/pages/NeedCardPage'
import { noticeState } from '@/shared/components/notice'
import { useStorage } from '@/shared/storage/useStorage'

type GuardProps = {
  children: ReactNode
}

/** `/`:カードがあれば、トップを出さず /shop へ(履歴を置き換える) */
export function HomeRoute({ children }: GuardProps) {
  const { card } = useCard()

  if (card !== null) {
    return <Navigate to="/shop" replace />
  }
  return <>{children}</>
}

/** `/shop` `/cart`:カードがなければ、その場に「カードを作成してください」を出す(自動では飛ばさない) */
export function RequireCard({ children }: GuardProps) {
  const { card } = useCard()

  if (card === null) {
    return <NeedCardPage />
  }
  return <>{children}</>
}

/** `/complete`:履歴がなければ、お知らせを添えて /shop へ(履歴を置き換える) */
export function RequireHistory({ children }: GuardProps) {
  const { history } = useStorage('app:main')

  if (history.length === 0) {
    return <Navigate to="/shop" replace state={noticeState(NO_HISTORY_NOTICE)} />
  }
  return <>{children}</>
}
