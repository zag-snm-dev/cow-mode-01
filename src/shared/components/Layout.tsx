import { useEffect, useRef, type RefObject } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { sumQuantity } from '@/shared/money'
import { useStorage } from '@/shared/storage/useStorage'
import { ToastViewer } from '@/shared/toast/ToastViewer'
import { Header } from './Header'
import { LAYOUT_COPY } from './layoutCopy'
import { readNotice } from './notice'
import { TabBar } from './TabBar'

const MAIN_ID = 'main-content'

/**
 * 画面(パス)が切り替わったとき、本文にフォーカスを移す
 * (押したリンクが消えても、フォーカスを見失わないため)。
 * 最初の表示や、操作なしの自動の移動(最初の / からの転送など)では、奪わない
 */
function useFocusMainOnNavigate(mainRef: RefObject<HTMLElement | null>, pathname: string) {
  const previousPathname = useRef(pathname)
  const interacted = useRef(false)

  useEffect(() => {
    const markInteracted = () => {
      interacted.current = true
    }
    document.addEventListener('pointerdown', markInteracted, true)
    document.addEventListener('keydown', markInteracted, true)
    return () => {
      document.removeEventListener('pointerdown', markInteracted, true)
      document.removeEventListener('keydown', markInteracted, true)
    }
  }, [])

  useEffect(() => {
    if (previousPathname.current === pathname) return
    previousPathname.current = pathname
    if (interacted.current) {
      mainRef.current?.focus()
    }
  }, [pathname, mainRef])
}

/** 全ページ共通の枠:本文へ移動のリンク・ヘッダー・お知らせ・本文・タブバー */
export function Layout() {
  const { card, cart } = useStorage('app:main')
  const location = useLocation()
  const navigate = useNavigate()
  const mainRef = useRef<HTMLElement>(null)

  const hasCard = card !== null
  const cartCount = sumQuantity(cart)
  const notice = readNotice(location.state)

  useFocusMainOnNavigate(mainRef, location.pathname)

  function dismissNotice() {
    // お知らせは、履歴の state に載っているので、消した状態で置き換える(再読み込みで復活しない)
    navigate(
      { pathname: location.pathname, search: location.search, hash: location.hash },
      { replace: true, state: null },
    )
    // 押したボタンが消えるので、フォーカスを本文に移す
    mainRef.current?.focus()
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href={`#${MAIN_ID}`}
        onClick={(event) => {
          event.preventDefault()
          mainRef.current?.focus()
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-button focus:bg-gold focus:px-4 focus:py-2 focus:font-bold focus:text-ink"
      >
        {LAYOUT_COPY.skipToMain}
      </a>

      <ToastViewer />

      <Header showNav={hasCard} cartCount={cartCount} />

      {/* 読み上げの領域は、中身が空のときも置いておく(あとから入った文言が、読み上げられるように) */}
      <div role="status" aria-label={LAYOUT_COPY.notice} className="mx-auto w-full max-w-6xl px-4">
        {notice !== null && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-card border border-gold bg-surface px-4 py-3">
            <p>{notice}</p>
            <button
              type="button"
              onClick={dismissNotice}
              className="min-h-11 shrink-0 rounded-button border-2 border-gold px-4 font-bold text-gold transition-colors hover:bg-gold/10"
            >
              {LAYOUT_COPY.closeNotice}
            </button>
          </div>
        )}
      </div>

      <main
        id={MAIN_ID}
        ref={mainRef}
        tabIndex={-1}
        className={`mx-auto w-full max-w-6xl flex-1 px-4 py-6 outline-none ${
          hasCard ? 'pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-6' : ''
        }`}
      >
        <Outlet />
      </main>

      {hasCard && <TabBar cartCount={cartCount} />}
    </div>
  )
}
