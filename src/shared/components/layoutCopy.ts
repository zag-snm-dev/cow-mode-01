/** 共通レイアウトの文言 */
export const LAYOUT_COPY = {
  skipToMain: '本文へ移動',
  mainNav: 'メイン',
  tabBar: 'タブバー',
  notice: 'お知らせ',
  closeNotice: '閉じる',
  toast: '通知',
  noImage: '画像なし',
} as const

/** 数量バッジの、読み上げ用の文言(例:(3点)) */
export function badgeSpokenText(count: number): string {
  return `(${count}点)`
}
