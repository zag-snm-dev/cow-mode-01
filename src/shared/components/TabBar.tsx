import { LAYOUT_COPY } from './layoutCopy'
import { NAV_ITEMS, navBadge } from './navItems'
import { NavLinkItem } from './NavLinkItem'

type TabBarProps = {
  cartCount: number
}

/** 下部のタブバー。スマホ(md 未満)だけ表示し、iPhone のホームバーに隠れない */
export function TabBar({ cartCount }: TabBarProps) {
  return (
    <nav
      aria-label={LAYOUT_COPY.tabBar}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-gold/40 bg-ink pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex">
        {NAV_ITEMS.map((item) => (
          <li key={item.to} className="flex flex-1">
            <NavLinkItem
              to={item.to}
              label={item.label}
              badge={navBadge(item, cartCount)}
              variant="tab"
            />
          </li>
        ))}
      </ul>
    </nav>
  )
}
