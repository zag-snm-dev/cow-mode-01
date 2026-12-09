import { Button } from '@/shared/components/Button'
import { formatYen, usdToYen } from '@/shared/money'
import { PRODUCTS_COPY } from '../content'
import type { Product } from '../schema'

type ProductCardProps = {
  product: Product
  /** 「カートに追加」を押したとき。なければ、ボタンは押せない */
  onAdd?: (product: Product) => void
}

/** 商品1つ:画像・名前・円の金額・「カートに追加」。ドルや為替レートは出さない */
export function ProductCard({ product, onAdd }: ProductCardProps) {
  return (
    <article className="flex w-full flex-col overflow-hidden rounded-card border border-gold/40 bg-surface">
      {/* すぐ隣に商品名があるので、画像は飾りとして扱う(alt は空) */}
      <img
        src={product.thumbnail}
        alt=""
        width={300}
        height={300}
        loading="lazy"
        decoding="async"
        className="aspect-square w-full bg-ink object-cover"
      />
      <div className="flex flex-1 flex-col gap-2 p-3">
        {/* 最大3行。名前が1〜2行でも、3行分の高さを取り、価格とボタンの位置をそろえる(leading-6 × 3 = min-h-18) */}
        <h3 className="line-clamp-3 min-h-18 font-sans text-base leading-6 font-bold text-ivory">
          {product.title}
        </h3>
        <p className="mt-auto text-lg font-bold text-gold">{formatYen(usdToYen(product.price))}</p>
        <Button
          className="w-full"
          disabled={onAdd === undefined}
          aria-label={PRODUCTS_COPY.addToCartLabel(product.title)}
          onClick={() => onAdd?.(product)}
        >
          {PRODUCTS_COPY.addToCart}
        </Button>
      </div>
    </article>
  )
}
