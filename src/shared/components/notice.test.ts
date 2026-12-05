import { noticeState, readNotice } from './notice'

describe('notice', () => {
  it('noticeState で包んだ文言を、readNotice で取り出せる', () => {
    expect(readNotice(noticeState('履歴はありません'))).toBe('履歴はありません')
  })

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['文字列', 'notice'],
    ['数値', 1],
    ['空のオブジェクト', {}],
    ['notice が文字列ではない', { notice: 1 }],
    ['notice が空文字', { notice: '' }],
    ['配列', []],
  ])('%s は、お知らせではない', (_label, state) => {
    expect(readNotice(state)).toBeNull()
  })

  it('他の項目が混ざっていても、notice を取り出す', () => {
    expect(readNotice({ notice: '文言', other: 1 })).toBe('文言')
  })
})
