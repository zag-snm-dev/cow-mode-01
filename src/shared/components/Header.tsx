import { Link } from 'react-router'
import { APP_NAME } from '@/shared/constants'
import { LAYOUT_COPY } from './layoutCopy'
import { NAV_ITEMS, navBadge } from './navItems'
import { NavLinkItem } from './NavLinkItem'

type HeaderProps = {
  /** カードがあるときだけ、ナビを出す */
  showNav: boolean
  cartCount: number
}

/** ヘッダー。ナビは、幅が広いとき(md 以上)だけ表示する */
export function Header({ showNav, cartCount }: HeaderProps) {
  return (
    <header className="border-b border-gold/40 bg-ink pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-button font-serif text-xl font-bold text-gold"
        >
          {APP_NAME}
        </Link>

        {showNav && (
          <nav aria-label={LAYOUT_COPY.mainNav} className="hidden md:block">
            <ul className="flex items-center gap-2">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLinkItem
                    to={item.to}
                    label={item.label}
                    badge={navBadge(item, cartCount)}
                    variant="header"
                  />
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </header>
  )
}
