/** ページ移動に添えるお知らせ。react-router の location.state に載せて、Layout が表示する */
export type NoticeState = { notice: string }

export function noticeState(message: string): NoticeState {
  return { notice: message }
}

/** location.state から、お知らせの文言を取り出す(なければ null) */
export function readNotice(state: unknown): string | null {
  if (
    typeof state === 'object' &&
    state !== null &&
    'notice' in state &&
    typeof state.notice === 'string' &&
    state.notice !== ''
  ) {
    return state.notice
  }
  return null
}
