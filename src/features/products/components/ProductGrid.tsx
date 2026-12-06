import type { Product } from '../schema'
import { ProductCard } from './ProductCard'
import { PRODUCT_GRID_CLASS } from './productGridClass'

type ProductGridProps = {
  products: readonly Product[]
  onAdd?: (product: Product) => void
}

export function ProductGrid({ products, onAdd }: ProductGridProps) {
  return (
    <ul className={PRODUCT_GRID_CLASS}>
      {products.map((product) => (
        <li key={product.id} className="flex">
          <ProductCard product={product} onAdd={onAdd} />
        </li>
      ))}
    </ul>
  )
}
