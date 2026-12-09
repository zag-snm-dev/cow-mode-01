import { PRODUCTS_PAGE_SIZE } from '@/shared/constants'
import { PRODUCT_GRID_CLASS } from './productGridClass'

type ProductSkeletonProps = {
  count?: number
}

/** 読み込み中の枠。商品カードと同じ並び・同じ高さで、動きはつけない */
export function ProductSkeleton({ count = PRODUCTS_PAGE_SIZE }: ProductSkeletonProps) {
  return (
    <ul aria-hidden="true" className={PRODUCT_GRID_CLASS}>
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="flex">
          <div className="flex w-full flex-col overflow-hidden rounded-card border border-gold/20 bg-surface">
            <div className="aspect-square w-full bg-ink" />
            <div className="flex flex-col gap-2 p-3">
              <div className="min-h-18 space-y-2 pt-1">
                <div className="h-4 w-full rounded bg-ink" />
                <div className="h-4 w-2/3 rounded bg-ink" />
              </div>
              <div className="h-6 w-1/2 rounded bg-ink" />
              <div className="h-11 w-full rounded-button bg-ink" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
