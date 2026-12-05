export const NAV_ITEMS = [
  { to: '/shop', label: 'お買い物' },
  { to: '/cart', label: 'カート' },
  { to: '/mypage', label: 'マイページ' },
] as const

export type NavItem = (typeof NAV_ITEMS)[number]

/** 数量バッジに出す数。カートだけに付け、0 のときは出さない */
export function navBadge(item: NavItem, cartCount: number): number | undefined {
  return item.to === '/cart' && cartCount > 0 ? cartCount : undefined
}
