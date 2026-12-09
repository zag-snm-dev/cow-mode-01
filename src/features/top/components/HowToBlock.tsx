import type { HowToStep } from '../content'
import { findScreenshot } from '../screenshots'
import { ScreenshotFrame } from './ScreenshotFrame'

type HowToBlockProps = {
  /** 1 から始まる番号 */
  number: number
  step: HowToStep
}

/** 使い方の1ブロック(説明文 + スクリーンショット)。親の <ol> の中の <li> */
export function HowToBlock({ number, step }: HowToBlockProps) {
  return (
    <li className="grid items-center gap-4 md:grid-cols-2 md:gap-8">
      <div className="flex items-start gap-4">
        {/* 番号は、<ol> が読み上げるので、見た目だけにする */}
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold font-bold text-ink"
        >
          {number}
        </span>
        <p className="text-lg">{step.text}</p>
      </div>
      <ScreenshotFrame
        src={findScreenshot(step.screenshot.file)}
        alt={step.screenshot.alt}
        placeholder={step.screenshot.placeholder}
      />
    </li>
  )
}
