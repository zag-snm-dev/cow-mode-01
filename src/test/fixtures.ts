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
