import { z } from 'zod'
import {
  CARD_NAME_MAX_LENGTH,
  CARD_NAME_MIN_LENGTH,
  PRICE_YEN_MAX,
  PRICE_YEN_MIN,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_NAME_MIN_LENGTH,
  QUANTITY_MAX,
  QUANTITY_MIN,
} from '@/shared/constants'

/** 保存データの形式の版。形式を変えたら上げる(v1 の間は、移行処理を作らない) */
export const STORAGE_VERSION = 1

/** 文字数(サロゲートペアの絵文字を、1文字と数える) */
function charLength(value: string): number {
  return Array.from(value).length
}

function textSchema(min: number, max: number) {
  return z.string().refine(
    (value) => {
      const length = charLength(value)
      return length >= min && length <= max
    },
    { message: `${min}〜${max}文字で入力してください` },
  )
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

/** https の URL だけを受け付ける(http・javascript: などは不可) */
export const httpsUrlSchema = z
  .string()
  .refine(isHttpsUrl, { message: 'https の URL を指定してください' })

export const cardSchema = z.object({
  name: textSchema(CARD_NAME_MIN_LENGTH, CARD_NAME_MAX_LENGTH),
  /** 5桁-7桁-5桁 */
  number: z.string().regex(/^\d{5}-\d{7}-\d{5}$/),
  /** 作成した時刻(ミリ秒) */
  createdAt: z.int().min(0),
})

export const cartItemSchema = z.object({
  productId: z.int(),
  name: textSchema(PRODUCT_NAME_MIN_LENGTH, PRODUCT_NAME_MAX_LENGTH),
  priceYen: z.int().min(PRICE_YEN_MIN).max(PRICE_YEN_MAX),
  quantity: z.int().min(QUANTITY_MIN).max(QUANTITY_MAX),
  imageUrl: httpsUrlSchema,
})

export const orderSchema = z.object({
  id: z.uuid(),
  /** 決済した時刻(ミリ秒) */
  paidAt: z.int().min(0),
  /** 決済した時点のコピー */
  items: z.array(cartItemSchema).min(1),
  totalYen: z.int().min(0),
})

/** localStorage の `app:main` に保存するデータ全体 */
export const appDataSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  card: cardSchema.nullable(),
  cart: z.array(cartItemSchema),
  history: z.array(orderSchema),
})

export type Card = z.infer<typeof cardSchema>
export type CartItem = z.infer<typeof cartItemSchema>
export type Order = z.infer<typeof orderSchema>
export type AppData = z.infer<typeof appDataSchema>

/** 初期値。呼ぶたびに新しいオブジェクトを返す(共有して書き換えないため) */
export function createInitialAppData(): AppData {
  return { version: STORAGE_VERSION, card: null, cart: [], history: [] }
}

/** 保存の名前(キー)ごとの、値の型 */
type StorageValues = {
  'app:main': AppData
}

export type StorageName = keyof StorageValues
export type StorageValue<N extends StorageName> = StorageValues[N]

type RegistryEntry<N extends StorageName> = {
  schema: z.ZodType<StorageValue<N>>
  createInitial: () => StorageValue<N>
}

/** 保存の名前ごとの、検証のスキーマと初期値 */
export const storageRegistry: { [N in StorageName]: RegistryEntry<N> } = {
  'app:main': { schema: appDataSchema, createInitial: createInitialAppData },
}

export const STORAGE_NAMES = Object.keys(storageRegistry) as StorageName[]

export function isStorageName(value: string): value is StorageName {
  return Object.hasOwn(storageRegistry, value)
}
