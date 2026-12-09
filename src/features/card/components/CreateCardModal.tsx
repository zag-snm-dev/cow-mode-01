import { useEffect, useId, useRef, useState, type SubmitEvent, type RefObject } from 'react'
import { Button } from '@/shared/components/Button'
import { STORAGE_QUOTA_MESSAGE } from '@/shared/constants'
import { StorageQuotaError } from '@/shared/storage/errors'
import { CARD_COPY } from '../content'
import { createCard } from '../createCard'
import { generateCardNumber } from '../generateCardNumber'
import { cardNameSchema } from '../schema'
import { useCard } from '../useCard'
import { CardView } from './CardView'

type CreateCardModalProps = {
  open: boolean
  onClose: () => void
}

/**
 * カード作成のモーダル(ブラウザ標準の <dialog>)。
 * フォーカスの閉じ込めと Esc で閉じる動作は、ブラウザに任せる
 */
export function CreateCardModal({ open, onClose }: CreateCardModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return

    if (open && !dialog.open) {
      dialog.showModal()
      // showModal は、先頭の「閉じる」ボタンにフォーカスするので、入力欄に移す
      nameInputRef.current?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[90dvh] w-[min(92vw,44rem)] overflow-y-auto rounded-card border border-gold bg-surface p-5 text-ivory shadow-glow backdrop:bg-black/70"
    >
      {/* 開くたびに作り直す(入力・エラー・カード番号が、新しくなる) */}
      {open && <CreateCardForm titleId={titleId} nameInputRef={nameInputRef} onClose={onClose} />}
    </dialog>
  )
}

type CreateCardFormProps = {
  titleId: string
  nameInputRef: RefObject<HTMLInputElement | null>
  onClose: () => void
}

function CreateCardForm({ titleId, nameInputRef, onClose }: CreateCardFormProps) {
  const { saveCard } = useCard()
  // プレビューに出す番号と、保存される番号は、同じ
  const [number] = useState(generateCardNumber)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const inputId = useId()
  const hintId = useId()
  const errorId = useId()

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    const result = cardNameSchema.safeParse(name)
    if (!result.success) {
      setError(result.error.issues[0].message)
      nameInputRef.current?.focus()
      return
    }

    try {
      saveCard(createCard(result.data, number))
    } catch (caught) {
      if (caught instanceof StorageQuotaError) {
        setError(STORAGE_QUOTA_MESSAGE)
        return
      }
      throw caught
    }
    // 保存でカードができると、トップの門番が、お買い物ページへ自動で移す
    onClose()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId}>{CARD_COPY.createTitle}</h2>
        <button
          type="button"
          aria-label={CARD_COPY.close}
          onClick={onClose}
          className="min-h-11 min-w-11 rounded-button text-2xl text-gold transition-colors hover:bg-gold/10"
        >
          ×
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <CardView side="front" name={name.trim()} />
        <CardView side="back" number={number} />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1">
          <label htmlFor={inputId} className="block font-bold">
            {CARD_COPY.nameLabel}
          </label>
          <input
            id={inputId}
            ref={nameInputRef}
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setError(null)
            }}
            autoComplete="off"
            aria-invalid={error !== null}
            aria-describedby={error === null ? hintId : `${hintId} ${errorId}`}
            className="min-h-11 w-full rounded-card border border-gold bg-ink px-3 py-2 text-ivory aria-invalid:border-pink"
          />
          <p id={hintId} className="text-sm text-ivory/80">
            {CARD_COPY.nameHint}
          </p>
          {error !== null && (
            <p id={errorId} role="alert" className="text-pink">
              {error}
            </p>
          )}
        </div>

        <p className="text-sm">{CARD_COPY.fictionalNotice}</p>

        <div className="flex justify-center">
          <Button type="submit">{CARD_COPY.submit}</Button>
        </div>
      </form>
    </div>
  )
}
