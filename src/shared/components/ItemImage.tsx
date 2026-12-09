import { useState } from 'react'
import { LAYOUT_COPY } from './layoutCopy'

// 画像の縦横の大きさ(場所を、読み込み前から確保する)
const IMAGE_SIZE = 300

type ItemImageProps = {
  src: string
  /** 大きさ(size-20 など)は、親から指定する */
  className?: string
}

/**
 * 商品の画像(カートと履歴で使う)。すぐ隣に商品名があるので、alt は空にする。
 * 読み込みに失敗したときは、「画像なし」の枠を出す
 */
export function ItemImage({ src, className = '' }: ItemImageProps) {
  // 失敗した URL を覚える(src が変わったら、もう一度、画像を試す)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (failedSrc === src) {
    return (
      <div
        className={`flex aspect-square items-center justify-center rounded-card border border-gold/30 bg-ink p-1 text-center text-xs text-ivory/80 ${className}`}
      >
        {LAYOUT_COPY.noImage}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt=""
      width={IMAGE_SIZE}
      height={IMAGE_SIZE}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={`aspect-square rounded-card bg-ink object-cover ${className}`}
    />
  )
}
