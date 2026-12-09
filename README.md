# COW MODE

![COW MODE](public/og-image.png)

架空のクレジットカード(上限なし)で、物欲を思いきり解放する、疑似ショッピングアプリです。実際の決済は行いません。

- 公開URL: https://cow-mode-01.vercel.app

## なぜ作ったか

給与が上がらない一方で、魅力的なコンテンツや商品はあふれています。「欲しいけれど買えない」人が多い中で、せめて物欲だけでも解放できる場所があれば、と考えて作りました。

アプリ名は、「買うモード」と「モードな牛(cow mode)」をかけています。牛のキャラクターを目印にして、遊び心のある見た目にしています。

一方で、作りの面では、次のことを目標にしました。

- 外部APIの応答・フォームの入力・保存データを、境界ですべて検証する
- 保存先(localStorage)を、1か所の窓口にまとめ、複数のタブでも壊れない
- 機能ごとに短いブランチを切り、テストとCIを通して、1つずつ統合する

## できること

| 画面       | パス        | 内容                                              |
| ---------- | ----------- | ------------------------------------------------- |
| トップ     | `/`         | 使い方(3ステップ)と、「カードを作成する」ボタン   |
| お買い物   | `/shop`     | 商品の一覧(5件ずつ、続きを読み込む)。カートに追加 |
| カート     | `/cart`     | 数量の変更・削除・合計の確認・決済(疑似)          |
| 決済後     | `/complete` | 決済の完了の表示                                  |
| マイページ | `/mypage`   | カードの表と裏、購入の集計、決済の履歴(新しい順)  |

- 初回に、名前(10字まで)を入力して、架空のクレジットカードを作ります(番号は自動で生成。上限なし)。
- 商品は、外部API([DummyJSON](https://dummyjson.com))から取得します。価格は、裏で 1ドル=150円 に換算した、円で表示します。
- 決済は、1秒待つ疑似処理です。成功すると、カートが空になり、履歴に残ります。
- データは、このブラウザの `localStorage` だけに保存します(サーバーには送りません)。

### 画面

| 1. カードを作る                                                                  | 2. お買い物                                                                | 3. カートで決済                                                       |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| ![カード作成のモーダル](src/assets/images/screenshots/how-to-1-create-card.webp) | ![お買い物ページ](src/assets/images/screenshots/how-to-2-add-to-cart.webp) | ![カートページ](src/assets/images/screenshots/how-to-3-checkout.webp) |

## どう設計したか

### 層を分けて、依存を一方向にする

`pages` → `features` → `shared` の一方向にしています。`shared` は `features` を参照せず、`features` 同士も直接は参照しません。つなぐのは、上の層の `pages` です。たとえば、カートの部品は、カードの画像を自分で読み込まず、親から受け取ります。

### 保存の窓口を1つにする(`src/shared/storage`)

画面から `localStorage` を直接触らず、専用の窓口だけを通します。

- 読み出すとき、保存するときの両方で、zod で形を検証します。壊れたデータや古い版のデータは、消して初期化します。
- 読み出した値をキャッシュし、変更がない限り同じオブジェクトを返します。これで、`useSyncExternalStore` の無限の再描画を防ぎます。
- 容量超過は専用のエラーにして、保存前の状態を保ちます。`localStorage` が使えない環境(プライベートブラウズなど)では、メモリ上で動かし、「閉じるとデータが消えます」と表示します。
- 将来、サーバー(BaaS)に切り替えるときも、窓口の中だけを差し替えられる形です。

### 複数のタブで、データを壊さない

- 他のタブの変更は、`storage` イベントで反映します。
- ただし、通知が届く前に書き込むと、古い内容で他のタブの変更を消してしまいます。そこで、書き換える処理(カードの保存・カートの操作・決済)は、すべて、書き換える直前に保存先から最新を読み直します(`loadLatest`)。
- 裏に回っていたタブや、「戻る」で復元されたページは、通知を受け取れていないことがあります。そのため、再び見える状態になったとき(`visibilitychange`・`pageshow`)にも、再同期します。
- 残る限界: 2つのタブがまったく同時に書き込むと、後から書いたほうが勝ちます(localStorage に排他の仕組みがないため)。

### 決済を、壊れにくくする

- 注文の保存と、カートを空にする処理を、**1回の保存でまとめて**行います。途中で失敗しても、カートは残ります。
- 二重決済は、3つの層で防ぎます: 画面のボタンを無効にする / 処理中の記録で2回目を止める / 「カートが空なら決済しない」(別のタブで先に決済されていても、保存先の最新を読み直すので、止まります)。
- 保存した瞬間に、一瞬「カートは空です」が見えないよう、処理中は直前のカートを表示し、画面の移動は履歴を置き換えます。

### お金を、誤差なく扱う

DummyJSON の価格はドルです。いったんセント(整数)にして、固定レートで円に換算し、四捨五入します。小数の誤差を避けるため、金額は整数の `number` で扱います。表示は、環境で全角になる `Intl` の通貨表示を使わず、半角の `¥` と桁区切りにしています。

### テスト

- 単体テスト: 金額、カート操作、カード番号の生成、zod のスキーマ、保存の窓口、決済、集計、日時の表示。
- 画面のテスト: 本物のルート定義で、URL を開いた状態から操作します。外部API は msw で差し替えます。
- 複数タブのテスト: 別のタブの書き込みを再現し、他のタブの変更を消さないこと・画面に反映されることを確かめます(`src/app/multiTab*.test.ts(x)`)。
- 設定のテスト: `vercel.json` のヘッダー・CSP・rewrite、`index.html` のOGP、`public` のファイルを見張ります(`src/app/deployConfig.test.ts`)。

### セキュリティ・配信

- `vercel.json` で、全パスを `index.html` へ向ける rewrite(ファイルの拡張子があるパスは対象外)と、セキュリティヘッダー(CSP・`X-Content-Type-Options`・`Referrer-Policy`・`X-Frame-Options`・`Permissions-Policy`)を設定しています。
- CSP は、最初は Report-Only で出し、すべての操作で警告が出ないことを確認してから、本物に切り替えました。`eval` の許可やワイルドカードは使いません。
- `dangerouslySetInnerHTML` は使いません。画像の URL は `https` のみ受け付けます。

### 開発の進め方

- `main`(本番)/ `develop`(統合)/ 作業ブランチの3層です。作業ブランチは `develop` から切り、1つの目的だけを行い、CI(`ci`)が緑になってから、squash merge で `develop` に入れます。リリースでは、`develop` を `main` に merge commit で入れます。
- GitHub の Rulesets で、PR を必須にし、CI の通過を必須にして、強制 push と削除を禁止しています。
- Dependabot で、npm と GitHub Actions の更新を、毎週確認します。

## 技術

| 区分           | 使っている物                                             |
| -------------- | -------------------------------------------------------- |
| フロント       | React 19、TypeScript(6.0系に固定)、Vite、Tailwind CSS v4 |
| ルーティング   | React Router v7                                          |
| サーバー状態   | TanStack Query v5(`useInfiniteQuery`・`useMutation`)     |
| 検証           | zod v4(外部APIの応答・フォーム入力・保存データ)          |
| テスト         | Vitest、React Testing Library、user-event、msw v2、jsdom |
| 品質           | ESLint(typescript-eslint)、Prettier                      |
| パッケージ管理 | pnpm(`packageManager` で版を固定)                        |
| CI             | GitHub Actions(lint・format・typecheck・test・build)     |
| 依存の更新     | Dependabot(npm・GitHub Actions)                          |
| 配信           | Vercel(静的サイト。Express などのサーバーは使いません)   |
| 保存先         | localStorage                                             |
| 外部API        | [DummyJSON](https://dummyjson.com)(商品一覧)             |

## 起動方法

必要な物: Node.js 24、pnpm(版は `package.json` の `packageManager`)

```bash
git clone https://github.com/
cd cow-mode
pnpm install
pnpm dev          # http://localhost:5173
```

| コマンド                            | 内容                                        |
| ----------------------------------- | ------------------------------------------- |
| `pnpm dev`                          | 開発サーバー                                |
| `pnpm build`                        | 型の検査 + 本番用のビルド(`dist/`)          |
| `pnpm preview`                      | ビルドしたものの確認(http://localhost:4173) |
| `pnpm lint`                         | ESLint                                      |
| `pnpm format` / `pnpm format:check` | Prettier(整形 / 確認)                       |
| `pnpm typecheck`                    | TypeScript の型の検査                       |
| `pnpm test` / `pnpm test:run`       | Vitest(監視 / 1回だけ)                      |

環境変数は、ありません。商品の取得には、インターネットへの接続が必要です。

## ディレクトリ構成

テストは、対象のファイルの隣に `*.test.ts(x)` として置いています(下の図では省略)。

```
cow-mode/
├─ .github/
│  ├─ workflows/ci.yml            CI(lint・format・typecheck・test・build)
│  ├─ dependabot.yml
│  └─ pull_request_template.md
├─ .vscode/                       エディタの設定
├─ docs/
│  ├─ multi-tab-check.md          複数タブの手動確認の記録
├─ public/                        favicon・apple-touch-icon・OGP画像・manifest
├─ tools/make-icons.html          アイコン・OGP画像を作る開発用ページ
├─ src/
│  ├─ app/                        アプリの組み立て
│  │  ├─ App.tsx / providers.tsx  ルートの部品・各種のプロバイダー
│  │  ├─ router.tsx / guards.tsx  ルート定義・アクセス制御(カードの有無で出し分け)
│  │  └─ multiTab*.test.ts(x), deployConfig.test.ts   複数タブ・設定のテスト
│  ├─ assets/images/              カード・牛の画像、screenshots/(使い方の3枚)
│  ├─ features/                   機能ごとのまとまり(features 同士は参照しない)
│  │  ├─ card/                    カードの作成(createCard・generateCardNumber・schema・useCard・CardView・CreateCardModal)
│  │  ├─ cart/                    カート(cartStore・cartActions・addToCartWithNotice・useCart・CartItemRow・CartSummary・QuantityStepper)
│  │  ├─ checkout/                決済(checkout・simulatePayment・errors・useCheckout)
│  │  ├─ history/                 履歴と集計(selectors・OrderList・OrderRow・PurchaseStats)
│  │  ├─ products/                商品の取得(api・schema・toCartItem・useProducts・ProductCard・ProductGrid・ProductSection)
│  │  └─ top/                     トップ(Hero・HowToBlock・ScreenshotFrame・screenshots・content)
│  ├─ pages/                      画面(Top・Shop・Cart・Complete・MyPage・NeedCard・NotFound)
│  ├─ shared/                     全体で使う物(features を参照しない)
│  │  ├─ components/              Button・Layout・Header・TabBar・CowImage・ItemImage など
│  │  ├─ hooks/                   useDocumentTitle
│  │  ├─ storage/                 保存の窓口(storage・schema・useStorage・availability・errors)
│  │  ├─ toast/                   通知(toastStore・ToastViewer)
│  │  └─ constants・money・date・id   定数・金額・日時・ID
│  ├─ test/                       テストの道具(setup・renderApp・renderWithProviders・fixtures・otherTab・msw/)
│  ├─ index.css                   Tailwind と、色・角丸・影の定義(`@theme`)
│  └─ main.tsx
├─ index.html                     タイトル・説明・OGP・favicon
├─ vercel.json                    rewrite・セキュリティヘッダー・CSP
├─ vite.config.ts                 Vite と Vitest の設定
├─ eslint.config.js / .prettierrc / tsconfig*.json
└─ package.json / pnpm-lock.yaml
```

## 制限と今後の課題

### 制限

- データは、このブラウザの `localStorage` だけに保存します。別の端末やブラウザとは共有されず、ブラウザのデータを消すと消えます。
- `localStorage` が使えない環境(プライベートブラウズなど)では、メモリ上で動き、閉じるとデータが消えます。
- 2つのタブがまったく同時に書き込むと、後から書いたほうが勝ちます。決済の二重化は、「カートが空なら決済しない」ルールで防いでいます。
- 為替レートは、固定(1ドル=150円)です。商品は、DummyJSON のデータで、価格や在庫は実際の物ではありません。
- 決済は、疑似です。本物のカード情報は、入力も、保存も、しません。
- 履歴の削除、商品の検索・絞り込み、「もう一度購入」、ログインは、作っていません。

### 今後の課題

- 保存の窓口を差し替え、BaaS(サーバー)に保存して、端末をまたいで使えるようにする。
- 商品の検索・絞り込みと、履歴の削除。
- 為替レートの取得(為替API)。
- ブラウザを使った、画面全体のテスト(E2E)の追加。
- アクセシビリティの自動チェックの追加。
- typescript-eslint が TypeScript 7 に対応したら、TypeScript を上げる。

## 画像とライセンス

- カード・牛のキャラクターなどの画像は、ChatGPT(OpenAI)で生成しました。人が描いた物ではありません。
- コードと画像は、閲覧・学習の目的で公開しています。無断での再配布・商用利用は、お控えください(All rights reserved)。
- 商品のデータと画像は、[DummyJSON](https://dummyjson.com) から取得しています。

## ドキュメント

- [複数タブの手動確認の記録](docs/multi-tab-check.md)
