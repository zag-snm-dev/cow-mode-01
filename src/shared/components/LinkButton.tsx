import type { ComponentProps } from 'react'
import { Link } from 'react-router'
import { buttonClassName, type ButtonVariant } from './buttonStyles'

type LinkButtonProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant
}

export function LinkButton({ variant = 'primary', className, ...props }: LinkButtonProps) {
  return <Link className={buttonClassName(variant, className)} {...props} />
}
