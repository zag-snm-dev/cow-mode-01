import { z } from 'zod'
import { cardSchema } from '@/shared/storage/schema'

/**
 * カードの名前(入力用)。前後の空白を除いてから、1〜10字かを確かめる。
 * 文字数の決まりは、保存データの検証(cardSchema)と同じものを使う
 */
export const cardNameSchema = z.string().trim().pipe(cardSchema.shape.name)
