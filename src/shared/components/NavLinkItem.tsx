import { NavLink } from 'react-router'
import { badgeSpokenText } from './layoutCopy'

type NavLinkItemProps = {
  to: string
  label: string
  /** 数量バッジの数(省くと、出さない) */
  badge?: number
  /** header:ヘッダーのナビ / tab:下部のタブバー */
  variant: 'header' | 'tab'
}

const BADGE_MAX = 99

const baseClass = {
  header: 'inline-flex min-h-11 items-center rounded-button px-4 font-bold transition-colors',
  tab: 'flex min-h-14 flex-1 items-center justify-center gap-1 border-t-2 border-transparent px-2 text-sm font-bold transition-colors',
}
const activeClass = {
  header: 'bg-gold/15 text-gold',
  tab: 'border-gold text-gold',
}
const inactiveClass = {
  header: 'text-ivory hover:text-gold',
  tab: 'text-ivory/80 hover:text-gold',
}

/** ナビのリンク。いまのページのときは、NavLink が aria-current="page" を付ける */
export function NavLinkItem({ to, label, badge, variant }: NavLinkItemProps) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        [baseClass[variant], isActive ? activeClass[variant] : inactiveClass[variant]].join(' ')
      }
    >
      {label}
      {badge !== undefined && (
        <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-pink px-1.5 text-xs font-bold text-ink">
          <span aria-hidden="true">{badge > BADGE_MAX ? `${BADGE_MAX}+` : badge}</span>
          <span className="sr-only">{badgeSpokenText(badge)}</span>
        </span>
      )}
    </NavLink>
  )
}
