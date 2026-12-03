import { cardSchema, type Card } from '@/shared/storage/schema'
import { cardNameSchema } from './schema'

/**
 * カードを作る。名前は前後の空白を除き、できあがったカードも検証する。
 * 不正な値のときは、ZodError を投げる(画面では、先に cardNameSchema で確かめる)
 */
export function createCard(name: string, number: string, createdAt: number = Date.now()): Card {
  return cardSchema.parse({ name: cardNameSchema.parse(name), number, createdAt })
}
