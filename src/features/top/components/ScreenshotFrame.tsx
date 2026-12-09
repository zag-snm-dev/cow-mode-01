import { TOP_COPY } from '../content'

// 4:3(1200×900)。読み込み前から、場所を確保する
const IMAGE_WIDTH = 1200
const IMAGE_HEIGHT = 900

type ScreenshotFrameProps = {
  /** 画像の URL(まだなければ、仮画像の枠を出す) */
  src?: string
  /** 何が写っているか */
  alt: string
  /** 仮画像の枠に出す、写る予定の画面の名前 */
  placeholder: string
}

/** 使い方のスクリーンショットの枠。画像があれば表示し、なければ仮画像を出す */
export function ScreenshotFrame({ src, alt, placeholder }: ScreenshotFrameProps) {
  return (
    <figure className="overflow-hidden rounded-card border border-gold/60 bg-surface">
      <div className="aspect-4/3">
        {src === undefined ? (
          // 仮画像でも、画像として読み上げられるよう、同じ代替テキストを付ける
          <div
            role="img"
            aria-label={alt}
            className="flex h-full flex-col items-center justify-center gap-1 p-4 text-center text-ivory/80"
          >
            <span aria-hidden="true" className="font-bold text-gold">
              {TOP_COPY.placeholderLabel}
            </span>
            <span aria-hidden="true">{placeholder}</span>
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            width={IMAGE_WIDTH}
            height={IMAGE_HEIGHT}
            loading="eager"
            decoding="async"
            className="block h-full w-full object-cover"
          />
        )}
      </div>
    </figure>
  )
}
