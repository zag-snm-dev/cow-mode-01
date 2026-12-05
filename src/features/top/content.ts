/** トップの使い方の1ステップ */
export type HowToStep = {
  id: string
  /** 説明文 */
  text: string
  screenshot: {
    /** src/assets/images/screenshots/ のファイル名(あれば表示し、なければ仮画像) */
    file: string
    /** 何が写っているか(画面の見た目を、文字で伝える) */
    alt: string
    /** 仮画像の枠に出す、写る予定の画面の名前 */
    placeholder: string
  }
}

/** トップの文言(キャッチコピーの最終の文面は、chore/assets-final で確認する) */
export const TOP_COPY = {
  heading: 'COW MODE',
  catchCopy: '欲しい物を、好きなだけカートへ。上限なしの架空のカードで、物欲を思いきり解放しよう。',
  howToHeading: '使い方',
  fictionalNotice: '※架空のカードです。実際の決済は行われません',
  createButton: 'カードを作成する',
  placeholderLabel: '仮画像',
} as const

/** 使い方の3ステップ(順番どおりに表示する) */
export const HOW_TO_STEPS: readonly HowToStep[] = [
  {
    id: 'create-card',
    text: '名前を入力してカードを作成してください。',
    screenshot: {
      file: 'how-to-1-create-card.webp',
      alt: 'カード作成のモーダル。カードの表と裏のプレビュー、名前の入力欄、「作成してお買い物へ」のボタンが表示されている',
      placeholder: 'カード作成のモーダル',
    },
  },
  {
    id: 'add-to-cart',
    text: 'お買い物ページで、欲しい商品を選んでカートに追加してください。',
    screenshot: {
      file: 'how-to-2-add-to-cart.webp',
      alt: 'お買い物ページ。商品の画像・名前・円の価格が並び、それぞれにカートへ追加するボタンがある',
      placeholder: 'お買い物ページ',
    },
  },
  {
    id: 'checkout',
    text: 'カート画面で内容を確認して決済して、物欲を解放してください。',
    screenshot: {
      file: 'how-to-3-checkout.webp',
      alt: 'カートページ。商品ごとの数量と小計、合計金額、「利用上限 ∞」、決済するボタンが表示されている',
      placeholder: 'カートページ',
    },
  },
]
