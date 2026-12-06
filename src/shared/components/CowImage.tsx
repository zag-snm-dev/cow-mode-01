import cowBowImage from '@/assets/images/cow-bow.png'
import cowFrontImage from '@/assets/images/cow-front.png'
import { COW_ALT } from '@/shared/constants'

// 画像の縦横の大きさ(場所を、読み込み前から確保する)
const IMAGE_SIZE = 800

const IMAGES = {
  front: cowFrontImage,
  bow: cowBowImage,
}

type CowImageProps = {
  /** front:正面 / bow:お辞儀(決済のあと) */
  pose: 'front' | 'bow'
  /** 画面の最初に見える牛は、すぐに読み込む。それ以外は、近くに来てから読み込む */
  eager?: boolean
  /** 幅(w-48 など)は、親から指定する */
  className?: string
}

/** 牛キャラ。内容を伝える画像なので、代替テキストを付ける */
export function CowImage({ pose, eager = true, className = '' }: CowImageProps) {
  return (
    <img
      src={IMAGES[pose]}
      alt={COW_ALT[pose]}
      width={IMAGE_SIZE}
      height={IMAGE_SIZE}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      className={`block h-auto max-w-full ${className}`}
    />
  )
}
