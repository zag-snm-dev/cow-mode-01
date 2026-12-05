// screenshots フォルダにある画像を、ビルドのときに集める。
// フォルダが空の間は、空のまま(画像を置けば、自動で見つかる)
const screenshotUrls = import.meta.glob<string>('../../assets/images/screenshots/*.webp', {
  eager: true,
  import: 'default',
})

/** ファイル名から、画像の URL を探す(まだなければ undefined → 仮画像を出す) */
export function findScreenshot(file: string): string | undefined {
  const entry = Object.entries(screenshotUrls).find(([path]) => path.endsWith(`/${file}`))
  return entry?.[1]
}
