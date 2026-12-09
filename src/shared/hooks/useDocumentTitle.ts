import { useEffect } from 'react'
import { APP_NAME } from '@/shared/constants'

/** ページごとにタイトルを切り替える(例:「お買い物 | COW MODE」)。省くと、アプリ名だけ */
export function useDocumentTitle(title?: string): void {
  useEffect(() => {
    document.title = title === undefined || title === '' ? APP_NAME : `${title} | ${APP_NAME}`
  }, [title])
}
