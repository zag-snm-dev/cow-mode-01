import { CARD_NAME_MAX_LENGTH, CARD_NAME_MIN_LENGTH } from '@/shared/constants'

/** カードの機能で使う文言(部品に直接書かず、ここにまとめる) */
export const CARD_COPY = {
  createTitle: 'カードを作成',
  close: '閉じる',
  nameLabel: '名前 / ニックネーム',
  nameHint: `${CARD_NAME_MIN_LENGTH}〜${CARD_NAME_MAX_LENGTH}字`,
  fictionalNotice: '※架空のカードです。本物のカード情報は入力しないでください',
  submit: '作成してお買い物へ',
  frontAlt: 'カードの表',
  backAlt: 'カードの裏',
  limit: '利用上限 ∞',
} as const

/** 「カードを作成してください」ページの文言(最終の文面は、chore/assets-final で確認する) */
export const NEED_CARD_COPY = {
  heading: 'カードを作成してください',
  body: 'COW MODEを使うには、まずカードが必要です。トップページでカードを作成すると、お買い物を始められます。',
  link: 'トップページへ',
  cowAlt: '正面を向いた牛のキャラクター',
} as const
