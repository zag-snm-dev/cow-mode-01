import cardBackImage from '@/assets/images/card-back.png'
import cardFrontImage from '@/assets/images/card-front.png'
import { CARD_COPY } from '../content'

// 画像の縦横の大きさ(縦横比を決めて、読み込み前から場所を確保する)。実際の画像に合わせる
const IMAGE_WIDTH = 1000
const IMAGE_HEIGHT = 630

// 文字の位置と大きさは、カード幅に対する割合(% と cqw)で指定する。
// 画面の幅が変わっても、画像に対して、ずれない。実際の画像に合わせて直す
// (cqw = カード(.@container)の幅の 1%)
const LAYOUT = {
  // 表:下部の余白に、名前
  name: 'absolute bottom-[19%] left-[12%] block w-[86%] truncate text-[length:max(10px,5.5cqw)] font-bold text-ink',
  // 裏:番号(小さなカードでも、省略せず、1行で見せる)
  number:
    'absolute left-[12.5%] bottom-[17%] block whitespace-nowrap font-mono text-[length:max(10px,6.2cqw)] tracking-wide text-ink',
}

type CardViewProps = ({ side: 'front'; name: string } | { side: 'back'; number: string }) & {
  /** 大きさ(幅)などを、親から指定する */
  className?: string
}

/** カードの表(名前を文字で重ねる)と裏(番号と利用上限)。文字は、画像に焼き込まない */
export function CardView(props: CardViewProps) {
  const { className = '' } = props

  return (
    <div className={`@container relative overflow-hidden ${className}`}>
      <img
        src={props.side === 'front' ? cardFrontImage : cardBackImage}
        alt={props.side === 'front' ? CARD_COPY.frontAlt : CARD_COPY.backAlt}
        width={IMAGE_WIDTH}
        height={IMAGE_HEIGHT}
        loading="lazy"
        decoding="async"
        className="block h-auto w-full"
      />
      {props.side === 'front' ? (
        <span className={LAYOUT.name}>{props.name}</span>
      ) : (
        <>
          <span className={LAYOUT.number}>{props.number}</span>
        </>
      )}
    </div>
  )
}
