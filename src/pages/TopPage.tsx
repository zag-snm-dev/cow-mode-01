import { useState } from 'react'
import { CreateCardModal } from '@/features/card/components/CreateCardModal'
import { Button } from '@/shared/components/Button'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

// 仮実装:カード作成のモーダルまでをつなぐ。使い方のブロックなどは feature/top-page で作る
export function TopPage() {
  const [modalOpen, setModalOpen] = useState(false)
  useDocumentTitle()

  return (
    <div className="space-y-4">
      <h1>COW MODE</h1>
      <p>欲しい物を、好きなだけカートへ。</p>
      <Button onClick={() => setModalOpen(true)}>カードを作成する</Button>
      <CreateCardModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  )
}
