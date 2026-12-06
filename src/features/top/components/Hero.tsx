import { CowImage } from '@/shared/components/CowImage'
import { TOP_COPY } from '../content'

/** 見出し(h1)・キャッチコピー・牛キャラ。lg 以上は左に文字・右に牛、それより狭いときは牛を上にして中央揃え */
export function Hero() {
  return (
    <section className="grid items-center gap-8 lg:grid-cols-2">
      <div className="space-y-4 text-center lg:text-left">
        <h1 className="lg:text-5xl">{TOP_COPY.heading}</h1>
        <p className="text-lg md:text-xl">{TOP_COPY.catchCopy}</p>
      </div>
      {/* 文字を先に置き(読み上げの順)、見た目だけ、狭いときは牛を上にする */}
      <div className="relative isolate order-first lg:order-last">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 -z-10 rounded-full bg-gold/30 blur-3xl"
        />
        <CowImage pose="front" eager className="mx-auto w-56 lg:w-80" />
      </div>
    </section>
  )
}
