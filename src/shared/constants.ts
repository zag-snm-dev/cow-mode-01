/** 為替レート(1ドル = 150円)。 */
export const YEN_PER_USD = 150

/** カードの名前の長さ */
export const CARD_NAME_MIN_LENGTH = 1
export const CARD_NAME_MAX_LENGTH = 10

/** 商品名(外部API)の長さ */
export const PRODUCT_NAME_MIN_LENGTH = 1
export const PRODUCT_NAME_MAX_LENGTH = 200

/**
 * 価格(円)の範囲。
 * 数量の上限(99)を掛けても、number で正確に扱える整数に収まる値
 */
export const PRICE_YEN_MIN = 0
export const PRICE_YEN_MAX = 9_999_999_999

/** 1商品あたりの数量 */
export const QUANTITY_MIN = 1
export const QUANTITY_MAX = 99

/** 商品を1回に取得する件数 */
export const PRODUCTS_PAGE_SIZE = 5

/** 疑似決済の待ち時間(ミリ秒) */
export const CHECKOUT_DELAY_MS = 1000

/** 保存の容量がいっぱいのときの表示 */
export const STORAGE_QUOTA_MESSAGE = '容量がいっぱいです'

/** アプリ名 */
export const APP_NAME = 'COW MODE'

/** 牛キャラの代替テキスト */
export const COW_ALT = {
  front: '正面を向いた牛のキャラクター',
  bow: 'お辞儀をする牛のキャラクター',
} as const

/** 商品の取得結果を覚えておく時間(5分)。この間は、同じ棚の情報を取り直さない */
export const PRODUCTS_STALE_TIME_MS = 5 * 60 * 1000

/** 通知(Toast)の表示時間。エラーは、成功より長く出す */
export const TOAST_SUCCESS_MS = 3000
export const TOAST_ERROR_MS = 8000

/** 通知が消える動きの長さ(index.css の --animate-toast-out と、そろえる) */
export const TOAST_EXIT_MS = 200
