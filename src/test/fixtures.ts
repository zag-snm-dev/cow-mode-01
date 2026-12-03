import type { AppData, Card, CartItem, Order } from '@/shared/storage/schema'

// DummyJSON の商品(アプリが使う項目だけ)。12件
export const PRODUCTS = Array.from({ length: 12 }, (_, i) => {
  const id = i + 1
  return {
    id,
    title: `Sample Product ${id}`,
    price: id * 10 + 0.99,
    thumbnail: `https://cdn.dummyjson.com/product-images/test/${id}/thumbnail.webp`,
  }
})

// 保存データのサンプル(スキーマを満たす値)
export const SAMPLE_CARD: Card = {
  name: 'うし太郎',
  number: '12345-1234567-12345',
  createdAt: 1_700_000_000_000,
}

export const SAMPLE_CART_ITEM: CartItem = {
  productId: 1,
  name: 'Sample Product 1',
  priceYen: 1499,
  quantity: 2,
  imageUrl: 'https://cdn.dummyjson.com/product-images/test/1/thumbnail.webp',
}

export const SAMPLE_CART_ITEM_2: CartItem = {
  productId: 2,
  name: 'Sample Product 2',
  priceYen: 300,
  quantity: 1,
  imageUrl: 'https://cdn.dummyjson.com/product-images/test/2/thumbnail.webp',
}

export const SAMPLE_ORDER: Order = {
  id: '11111111-1111-4111-8111-111111111111',
  paidAt: 1_700_000_100_000,
  items: [SAMPLE_CART_ITEM],
  totalYen: 2998,
}

export const SAMPLE_APP_DATA: AppData = {
  version: 1,
  card: SAMPLE_CARD,
  cart: [SAMPLE_CART_ITEM_2],
  history: [SAMPLE_ORDER],
}
