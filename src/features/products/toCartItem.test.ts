import { PRICE_YEN_MAX, QUANTITY_MAX } from '@/shared/constants'
import { calcSubtotal } from '@/shared/money'
import { cartItemSchema } from '@/shared/storage/schema'
import { PRODUCTS } from '@/test/fixtures'
import { MAX_PRODUCT_PRICE_USD, type Product } from './schema'
import { productToCartItem } from './toCartItem'

const PRODUCT: Product = {
  id: 7,
  title: 'Essence Mascara Lash Princess',
  price: 9.99,
  thumbnail: 'https://cdn.dummyjson.com/product-images/test/7/thumbnail.webp',
}

describe('productToCartItem', () => {
  it('商品の id・名前・画像を、カートの行に写す', () => {
    const item = productToCartItem(PRODUCT)

    expect(item.productId).toBe(7)
    expect(item.name).toBe('Essence Mascara Lash Princess')
    expect(item.imageUrl).toBe(PRODUCT.thumbnail)
  })

  it('価格は、追加した時点の円(四捨五入した整数)で確定する', () => {
    expect(productToCartItem(PRODUCT).priceYen).toBe(1499) // 9.99 × 150 = 1498.5
    expect(productToCartItem({ ...PRODUCT, price: 0.41 }).priceYen).toBe(62) // 61.5(誤差で 61 にしない)
  })

  it('数量は、省くと 1', () => {
    expect(productToCartItem(PRODUCT).quantity).toBe(1)
    expect(productToCartItem(PRODUCT, 3).quantity).toBe(3)
  })

  it('できあがった行は、保存データのスキーマを満たす', () => {
    expect(cartItemSchema.safeParse(productToCartItem(PRODUCT)).success).toBe(true)
  })

  it('取得した商品が、すべて、カートに入れられる行になる', () => {
    for (const product of PRODUCTS) {
      expect(cartItemSchema.safeParse(productToCartItem(product)).success).toBe(true)
    }
  })

  it('元の商品を、あとから変えても、できた行は変わらない', () => {
    const product = { ...PRODUCT }
    const item = productToCartItem(product)

    product.price = 100
    product.title = '改名'

    expect(item.priceYen).toBe(1499)
    expect(item.name).toBe('Essence Mascara Lash Princess')
  })

  it('価格の上限の商品でも、カートの価格の上限に収まり、数量99の小計も、正確に扱える整数', () => {
    const item = productToCartItem({ ...PRODUCT, price: MAX_PRODUCT_PRICE_USD }, QUANTITY_MAX)

    expect(item.priceYen).toBeLessThanOrEqual(PRICE_YEN_MAX)
    expect(cartItemSchema.safeParse(item).success).toBe(true)
    expect(Number.isSafeInteger(calcSubtotal(item))).toBe(true)
  })
})
