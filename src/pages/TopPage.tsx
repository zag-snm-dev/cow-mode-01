import { useId, useState } from 'react'
import { CreateCardModal } from '@/features/card/components/CreateCardModal'
import { Hero } from '@/features/top/components/Hero'
import { HowToBlock } from '@/features/top/components/HowToBlock'
import { HOW_TO_STEPS, TOP_COPY } from '@/features/top/content'
import { Button } from '@/shared/components/Button'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

/**
 * トップ:ヒーロー → 使い方の3ブロック → 「カードを作成する」。
 * カード作成のあと、/shop へは移らない(保存で、/ の門番が、自動で移す)
 */
export function TopPage() {
  const [modalOpen, setModalOpen] = useState(false)
  const howToHeadingId = useId()
  const noticeId = useId()
  useDocumentTitle()

  return (
    <div className="space-y-16">
      <Hero />

      <section aria-labelledby={howToHeadingId} className="space-y-8">
        <h2 id={howToHeadingId}>{TOP_COPY.howToHeading}</h2>
        {/* リストの意味が、list-style: none で消えないよう、role を付ける */}
        <ol role="list" className="space-y-12">
          {HOW_TO_STEPS.map((step, index) => (
            <HowToBlock key={step.id} number={index + 1} step={step} />
          ))}
        </ol>
      </section>

      <div className="flex flex-col items-center gap-3 pb-4 text-center">
        <p id={noticeId}>{TOP_COPY.fictionalNotice}</p>
        <Button aria-describedby={noticeId} onClick={() => setModalOpen(true)}>
          {TOP_COPY.createButton}
        </Button>
      </div>

      <CreateCardModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  )
}
