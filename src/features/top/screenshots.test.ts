import { findScreenshot } from './screenshots'

describe('findScreenshot', () => {
  it('存在しないファイルは、undefined', () => {
    expect(findScreenshot('no-such-file.webp')).toBeUndefined()
  })

  it('ファイル名の一部だけが一致しても、見つけない', () => {
    expect(findScreenshot('create-card.webp')).toBeUndefined()
  })
})
