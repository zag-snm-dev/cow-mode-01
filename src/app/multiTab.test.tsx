import { act, screen, waitFor } from '@testing-library/react'
import { NEED_CARD_COPY } from '@/features/card/content'
import { CART_COPY } from '@/features/cart/content'
import { MYPAGE_COPY } from '@/features/history/content'
import { createInitialAppData, type AppData } from '@/shared/storage/schema'
import { SAMPLE_CARD, SAMPLE_CART_ITEM, SAMPLE_ORDER } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { renderApp } from '@/test/renderApp'

const NAME = 'app:main'

function data(patch: Partial<AppData>): AppData {
  return { ...createInitialAppData(), ...patch }
}

function findHeading(name: string) {
  return screen.findByRole('heading', { level: 1, name })
}

describe('別のタブの変更が、画面に反映される', () => {
  describe('カート', () => {
    it('別のタブが商品を足すと、空のカートに商品が出る', async () => {
      otherTab.write(NAME, data({ card: SAMPLE_CARD }))
      renderApp('/cart')
      expect(await screen.findByText(CART_COPY.emptyMessage)).toBeInTheDocument()

      act(() => {
        otherTab.writeAndNotify(NAME, data({ card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] }))
      })

      expect(await screen.findByText(SAMPLE_CART_ITEM.name)).toBeInTheDocument()
      expect(screen.queryByText(CART_COPY.emptyMessage)).not.toBeInTheDocument()
    })

    it('別のタブが数量を変えると、数量の読み上げ文言も変わる', async () => {
      otherTab.write(NAME, data({ card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] }))
      renderApp('/cart')
      expect(
        await screen.findByText(CART_COPY.quantitySpoken(SAMPLE_CART_ITEM.name, 2)),
      ).toBeInTheDocument()

      act(() => {
        otherTab.writeAndNotify(
          NAME,
          data({ card: SAMPLE_CARD, cart: [{ ...SAMPLE_CART_ITEM, quantity: 7 }] }),
        )
      })

      expect(
        await screen.findByText(CART_COPY.quantitySpoken(SAMPLE_CART_ITEM.name, 7)),
      ).toBeInTheDocument()
    })

    it('別のタブが商品を消すと、カートが空になる', async () => {
      otherTab.write(NAME, data({ card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] }))
      renderApp('/cart')
      await screen.findByText(SAMPLE_CART_ITEM.name)

      act(() => {
        otherTab.writeAndNotify(NAME, data({ card: SAMPLE_CARD }))
      })

      expect(await screen.findByText(CART_COPY.emptyMessage)).toBeInTheDocument()
    })
  })

  describe('決済', () => {
    it('別のタブが決済すると、カートが空になる', async () => {
      otherTab.write(NAME, data({ card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] }))
      renderApp('/cart')
      await screen.findByText(SAMPLE_CART_ITEM.name)

      act(() => {
        otherTab.writeAndNotify(NAME, data({ card: SAMPLE_CARD, history: [SAMPLE_ORDER] }))
      })

      expect(await screen.findByText(CART_COPY.emptyMessage)).toBeInTheDocument()
    })

    it('別のタブが決済すると、マイページの決済回数が増える', async () => {
      otherTab.write(NAME, data({ card: SAMPLE_CARD }))
      renderApp('/mypage')
      await findHeading(MYPAGE_COPY.title)

      act(() => {
        otherTab.writeAndNotify(NAME, data({ card: SAMPLE_CARD, history: [SAMPLE_ORDER] }))
      })

      expect(await screen.findByText(MYPAGE_COPY.countText(1))).toBeInTheDocument()
      expect(screen.queryByText(MYPAGE_COPY.emptyMessage)).not.toBeInTheDocument()
    })
  })

  describe('全消去', () => {
    it('別のタブが全消去(key が null)すると、カードが必要な画面は「カードを作成してください」になる', async () => {
      otherTab.write(NAME, data({ card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] }))
      renderApp('/cart')
      await screen.findByText(SAMPLE_CART_ITEM.name)

      act(() => {
        otherTab.remove(NAME)
        otherTab.notify(null)
      })

      expect(await findHeading(NEED_CARD_COPY.heading)).toBeInTheDocument()
    })

    it('別のタブが全消去すると、マイページの履歴が空になる', async () => {
      otherTab.write(NAME, data({ card: SAMPLE_CARD, history: [SAMPLE_ORDER] }))
      renderApp('/mypage')
      await screen.findByText(MYPAGE_COPY.countText(1))

      act(() => {
        otherTab.remove(NAME)
        otherTab.notify(null)
      })

      expect(await screen.findByText(MYPAGE_COPY.emptyMessage)).toBeInTheDocument()
    })
  })

  describe('離れていたタブへの復帰(通知は届いていない)', () => {
    it('タブが表示に戻ると(visibilitychange)、最新に追いつく', async () => {
      otherTab.write(NAME, data({ card: SAMPLE_CARD }))
      renderApp('/cart')
      await screen.findByText(CART_COPY.emptyMessage)

      otherTab.write(NAME, data({ card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] })) // 通知なし
      expect(screen.getByText(CART_COPY.emptyMessage)).toBeInTheDocument()

      act(() => {
        document.dispatchEvent(new Event('visibilitychange'))
      })

      expect(await screen.findByText(SAMPLE_CART_ITEM.name)).toBeInTheDocument()
    })

    it('bfcache から戻ると(pageshow persisted)、最新に追いつく', async () => {
      otherTab.write(NAME, data({ card: SAMPLE_CARD }))
      renderApp('/cart')
      await screen.findByText(CART_COPY.emptyMessage)

      otherTab.write(NAME, data({ card: SAMPLE_CARD, cart: [SAMPLE_CART_ITEM] })) // 通知なし

      act(() => {
        window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
      })

      await waitFor(() => expect(screen.getByText(SAMPLE_CART_ITEM.name)).toBeInTheDocument())
    })
  })
})
