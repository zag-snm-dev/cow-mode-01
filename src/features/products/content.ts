/** 商品一覧の文言 */
export const PRODUCTS_COPY = {
  heading: '商品一覧',
  loading: '商品を読み込み中です',
  loadError: '商品を取得できませんでした。時間をおいて、もう一度お試しください。',
  retry: '再試行',
  moreError: '続きの商品を取得できませんでした。「もっと見る」で、もう一度お試しください。',
  more: 'もっと見る',
  loadingMore: '読み込み中…',
  loadingMoreStatus: '続きの商品を読み込み中です',
  addToCart: 'カートに追加',
  /** ボタンの読み上げ(例:「商品名をカートに追加」) */
  addToCartLabel: (title: string) => `${title}をカートに追加`,
} as const
