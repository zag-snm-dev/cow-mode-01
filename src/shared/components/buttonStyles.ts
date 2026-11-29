export type ButtonVariant = 'primary' | 'secondary'

// 44px 四方以上(min-h-11 / min-w-11)
const base =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-button px-6 py-2 font-bold transition-colors'

const variants: Record<ButtonVariant, string> = {
  // ゴールドの塗り
  primary: 'bg-gold text-ink shadow-glow not-disabled:hover:bg-gold/85',
  // ゴールドの枠線
  secondary: 'border-2 border-gold text-gold not-disabled:hover:bg-gold/10',
}

const disabled = 'disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none'

export function buttonClassName(variant: ButtonVariant = 'primary', className = ''): string {
  return [base, variants[variant], disabled, className].filter(Boolean).join(' ')
}
