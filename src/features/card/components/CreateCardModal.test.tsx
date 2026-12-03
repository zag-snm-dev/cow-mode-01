import { useState } from 'react'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { STORAGE_QUOTA_MESSAGE } from '@/shared/constants'
import { renderWithProviders } from '@/test/renderWithProviders'
import { CARD_COPY } from '../content'
import { CreateCardModal } from './CreateCardModal'

const NUMBER_PATTERN = /^\d{5}-\d{7}-\d{5}$/
const NAME_ERROR = '1〜10文字で入力してください'

function getNameInput() {
  return screen.getByLabelText(CARD_COPY.nameLabel)
}

function readSavedCard(): { name: string; number: string; createdAt: number } | null {
  const raw = localStorage.getItem('app:main')
  return raw === null ? null : JSON.parse(raw).card
}

/** 開く・閉じるを、繰り返せる親 */
function Harness() {
  const [open, setOpen] = useState(true)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        開く
      </button>
      <CreateCardModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}

describe('CreateCardModal', () => {
  describe('表示', () => {
    it('閉じているとき、ダイアログを表示しない', () => {
      renderWithProviders(<CreateCardModal open={false} onClose={vi.fn()} />)

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('開くと、見出し・表裏のカード・番号・注意書きを表示する', () => {
      renderWithProviders(<CreateCardModal open onClose={vi.fn()} />)

      expect(screen.getByRole('dialog', { name: CARD_COPY.createTitle })).toBeInTheDocument()
      expect(screen.getByRole('img', { name: CARD_COPY.frontAlt })).toBeInTheDocument()
      expect(screen.getByRole('img', { name: CARD_COPY.backAlt })).toBeInTheDocument()
      expect(screen.getByText(NUMBER_PATTERN)).toBeInTheDocument()
      expect(screen.getByText(CARD_COPY.fictionalNotice)).toBeInTheDocument()
    })

    it('開いたとき、名前の入力欄にフォーカスがある', () => {
      renderWithProviders(<CreateCardModal open onClose={vi.fn()} />)

      expect(getNameInput()).toHaveFocus()
    })

    it('入力した名前が、表のカードに文字として重なる', async () => {
      const user = userEvent.setup()
      renderWithProviders(<CreateCardModal open onClose={vi.fn()} />)

      await user.type(getNameInput(), 'うし太郎')

      expect(screen.getByText('うし太郎')).toBeInTheDocument()
    })
  })

  describe('入力の検証', () => {
    it.each([
      ['空のまま', ''],
      ['空白だけ', '   '],
      ['11字', 'あ'.repeat(11)],
    ])('%s で作成すると、エラーを表示して、保存しない', async (_label, value) => {
      const user = userEvent.setup()
      const onClose = vi.fn()
      renderWithProviders(<CreateCardModal open onClose={onClose} />)

      if (value !== '') await user.type(getNameInput(), value)
      await user.click(screen.getByRole('button', { name: CARD_COPY.submit }))

      const alert = screen.getByRole('alert')
      expect(alert).toHaveTextContent(NAME_ERROR)
      expect(getNameInput()).toHaveAttribute('aria-invalid', 'true')
      expect(getNameInput().getAttribute('aria-describedby')).toContain(alert.id)
      expect(readSavedCard()).toBeNull()
      expect(onClose).not.toHaveBeenCalled()
    })

    it('入力し直すと、エラーが消える', async () => {
      const user = userEvent.setup()
      renderWithProviders(<CreateCardModal open onClose={vi.fn()} />)
      await user.click(screen.getByRole('button', { name: CARD_COPY.submit }))
      expect(screen.getByRole('alert')).toBeInTheDocument()

      await user.type(getNameInput(), 'う')

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(getNameInput()).toHaveAttribute('aria-invalid', 'false')
    })
  })

  describe('保存', () => {
    it('前後の空白を除いた名前で保存し、表示していた番号と同じ番号になる', async () => {
      const user = userEvent.setup()
      const onClose = vi.fn()
      renderWithProviders(<CreateCardModal open onClose={onClose} />)
      const shownNumber = screen.getByText(NUMBER_PATTERN).textContent

      await user.type(getNameInput(), '  うし太郎  ')
      await user.click(screen.getByRole('button', { name: CARD_COPY.submit }))

      expect(readSavedCard()).toMatchObject({ name: 'うし太郎', number: shownNumber })
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  describe('容量超過', () => {
    it('エラーを表示し、カードを作らず、閉じない。空きができたら、もう一度作れる', async () => {
      const user = userEvent.setup()
      const onClose = vi.fn()
      renderWithProviders(<CreateCardModal open onClose={onClose} />)
      await user.type(getNameInput(), 'うし太郎')
      // 保存先の判定が済んでから、書き込みを失敗させる
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError')
      })

      await user.click(screen.getByRole('button', { name: CARD_COPY.submit }))

      expect(screen.getByRole('alert')).toHaveTextContent(STORAGE_QUOTA_MESSAGE)
      expect(onClose).not.toHaveBeenCalled()

      vi.restoreAllMocks()
      expect(readSavedCard()).toBeNull()

      await user.click(screen.getByRole('button', { name: CARD_COPY.submit }))

      expect(readSavedCard()).toMatchObject({ name: 'うし太郎' })
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  describe('閉じる', () => {
    it('「閉じる」ボタンで、保存せずに閉じる', async () => {
      const user = userEvent.setup()
      const onClose = vi.fn()
      renderWithProviders(<CreateCardModal open onClose={onClose} />)
      await user.type(getNameInput(), 'うし太郎')

      await user.click(screen.getByRole('button', { name: CARD_COPY.close }))

      expect(onClose).toHaveBeenCalledTimes(1)
      expect(readSavedCard()).toBeNull()
    })

    it('ブラウザがダイアログを閉じたとき(Esc など)も、閉じたことを伝える', () => {
      const onClose = vi.fn()
      renderWithProviders(<CreateCardModal open onClose={onClose} />)

      fireEvent(screen.getByRole('dialog'), new Event('close'))

      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('閉じて開き直すと、入力・エラー・カード番号が新しくなる', async () => {
      const user = userEvent.setup()
      renderWithProviders(<Harness />)
      const firstNumber = screen.getByText(NUMBER_PATTERN).textContent
      await user.type(getNameInput(), 'うし太郎')
      await user.clear(getNameInput())
      await user.click(screen.getByRole('button', { name: CARD_COPY.submit }))
      expect(screen.getByRole('alert')).toBeInTheDocument()
      await user.type(getNameInput(), 'うし太郎')

      await user.click(screen.getByRole('button', { name: CARD_COPY.close }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: '開く' }))

      expect(getNameInput()).toHaveValue('')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getByText(NUMBER_PATTERN).textContent).not.toBe(firstNumber)
      expect(getNameInput()).toHaveFocus()
    })
  })
})
