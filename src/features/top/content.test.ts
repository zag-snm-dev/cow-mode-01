import { HOW_TO_STEPS, TOP_COPY } from './content'

describe('HOW_TO_STEPS', () => {
  it('3つのステップで、順番は カード作成 → お買い物 → カート・決済', () => {
    expect(HOW_TO_STEPS.map((step) => step.text)).toEqual([
      '名前を入力してカードを作成してください。',
      'お買い物ページで、欲しい商品を選んでカートに追加してください。',
      'カート画面で内容を確認して決済して、物欲を解放してください。',
    ])
  })

  it('スクリーンショットのファイル名が、決めたとおり', () => {
    expect(HOW_TO_STEPS.map((step) => step.screenshot.file)).toEqual([
      'how-to-1-create-card.webp',
      'how-to-2-add-to-cart.webp',
      'how-to-3-checkout.webp',
    ])
  })

  it('id・ファイル名が、重ならない', () => {
    expect(new Set(HOW_TO_STEPS.map((step) => step.id)).size).toBe(3)
    expect(new Set(HOW_TO_STEPS.map((step) => step.screenshot.file)).size).toBe(3)
  })

  it('代替テキストは、説明文とは別の、画面の見た目の説明になっている', () => {
    for (const step of HOW_TO_STEPS) {
      expect(step.screenshot.alt).not.toBe(step.text)
      expect(step.screenshot.alt.length).toBeGreaterThan(step.text.length / 2)
    }
  })

  it('仮画像の枠に出す名前が、空ではない', () => {
    for (const step of HOW_TO_STEPS) {
      expect(step.screenshot.placeholder).not.toBe('')
    }
  })
})

describe('TOP_COPY', () => {
  it('見出しは、アプリ名', () => {
    expect(TOP_COPY.heading).toBe('COW MODE')
  })

  it('架空のカードで、実際の決済は行われないことを、明記している', () => {
    expect(TOP_COPY.fictionalNotice).toContain('架空のカードです')
    expect(TOP_COPY.fictionalNotice).toContain('実際の決済は行われません')
  })
})
