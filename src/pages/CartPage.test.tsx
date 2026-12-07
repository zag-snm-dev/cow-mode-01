import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CARD_COPY } from '@/features/card/content'
import { CART_COPY } from '@/features/cart/content'
import { LAYOUT_COPY } from '@/shared/components/layoutCopy'
import { COW_ALT } from '@/shared/constants'
import { createInitialAppData, type CartItem } from '@/shared/storage/schema'
import { SAMPLE_CARD } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { renderApp } from '@/test/renderApp'

const NAME = 'app:main'

function line(productId: number, name: string, priceYen: number, quantity: number): CartItem {
  return {
    productId,
    name,
    priceYen,
    quantity,
    imageUrl: `https://cdn.dummyjson.com/${productId}.webp`,
  }
}

// A:1,500円 × 2 = 3,000円 / B:800円 × 2 = 1,600円 → 合計 4,600円・4点
const A = line(1, 'Item A', 1500, 2)
const B = line(2, 'Item B', 800, 2)

function givenCart(cart: CartItem[]) {
  otherTab.write(NAME, { ...createInitialAppData(), card: SAMPLE_CARD, cart })
}

function readSavedCart(): CartItem[] {
  return JSON.parse(localStorage.getItem(NAME) ?? 'null').cart
}

async function renderCart() {
  const rendered = renderApp('/cart')
  await screen.findByRole('heading', { level: 1, name: CART_COPY.title })
  return rendered
}

function getRow(name: string) {
  const row = screen.getByRole('heading', { level: 2, name }).closest('li')
  if (row === null) throw new Error(`行が見つかりません:${name}`)
  return within(row)
}

function getSummary() {
  return within(screen.getByRole('region', { name: CART_COPY.summaryHeading }))
}

function getCartLink() {
  return within(screen.getByRole('navigation', { name: LAYOUT_COPY.mainNav })).getByRole('link', {
    name: /^カート/,
  })
}

function getToastStatus() {
  return screen.getByRole('status', { name: LAYOUT_COPY.toast })
}

describe('CartPage', () => {
  describe('表示', () => {
    it('商品ごとに、名前・単価・数量・小計・削除を表示する', async () => {
      givenCart([A, B])
      await renderCart()

      const row = getRow('Item A')
      expect(row.getByText('\u00A51,500')).toBeInTheDocument()
      expect(row.getByText(CART_COPY.quantitySpoken('Item A', 2))).toBeInTheDocument()
      expect(row.getByText('小計 \u00A53,000')).toBeInTheDocument()
      expect(row.getByRole('button', { name: CART_COPY.removeLabel('Item A') })).toBeInTheDocument()
      expect(getRow('Item B').getByText('小計 \u00A51,600')).toBeInTheDocument()
    })

    it('点数・合計・利用上限(∞)・使用カードを、お支払いに表示する', async () => {
      givenCart([A, B])
      await renderCart()

      const summary = getSummary()
      const values = summary.getAllByRole('definition')
      expect(values[0]).toHaveTextContent('4点')
      expect(values[1]).toHaveTextContent('\u00A54,600')
      expect(summary.getByText(CART_COPY.limitSymbol)).toBeInTheDocument()
      expect(summary.getByRole('img', { name: CARD_COPY.frontAlt })).toBeInTheDocument()
      expect(summary.getByText(SAMPLE_CARD.name)).toBeInTheDocument()
    })

    it('ヘッダーのバッジは、数量の合計', async () => {
      givenCart([A, B])
      await renderCart()

      expect(getCartLink()).toHaveAccessibleName(/\(4点\)/)
    })

    it('決済ボタンは、まだ押せない(決済は、次のブランチ)', async () => {
      givenCart([A])
      await renderCart()

      expect(screen.getByRole('button', { name: CART_COPY.checkout })).toBeDisabled()
    })

    it('タイトルは「カート | COW MODE」', async () => {
      givenCart([A])
      await renderCart()

      await waitFor(() => expect(document.title).toBe('カート | COW MODE'))
    })
  })

  describe('数量の変更', () => {
    it('「+」で、数量・小計・合計・点数・バッジ・保存が、同時に更新される', async () => {
      const user = userEvent.setup()
      givenCart([A, B])
      await renderCart()

      await user.click(
        getRow('Item A').getByRole('button', { name: CART_COPY.increaseLabel('Item A') }),
      )

      const row = getRow('Item A')
      expect(row.getByText(CART_COPY.quantitySpoken('Item A', 3))).toBeInTheDocument()
      expect(row.getByText('小計 \u00A54,500')).toBeInTheDocument()
      const values = getSummary().getAllByRole('definition')
      expect(values[0]).toHaveTextContent('5点')
      expect(values[1]).toHaveTextContent('\u00A56,100')
      expect(getCartLink()).toHaveAccessibleName(/\(5点\)/)
      expect(readSavedCart().map((item) => item.quantity)).toEqual([3, 2])
    })

    it('「−」で、同じように更新される', async () => {
      const user = userEvent.setup()
      givenCart([A, B])
      await renderCart()

      await user.click(
        getRow('Item B').getByRole('button', { name: CART_COPY.decreaseLabel('Item B') }),
      )

      expect(getRow('Item B').getByText(CART_COPY.quantitySpoken('Item B', 1))).toBeInTheDocument()
      expect(getSummary().getAllByRole('definition')[1]).toHaveTextContent('\u00A53,800')
      expect(getCartLink()).toHaveAccessibleName(/\(3点\)/)
      expect(readSavedCart().map((item) => item.quantity)).toEqual([2, 1])
    })

    it('数量1のとき「−」、99のとき「+」は押せない', async () => {
      givenCart([line(1, 'Item A', 1500, 1), line(2, 'Item B', 800, 99)])
      await renderCart()

      expect(
        getRow('Item A').getByRole('button', { name: CART_COPY.decreaseLabel('Item A') }),
      ).toBeDisabled()
      expect(
        getRow('Item B').getByRole('button', { name: CART_COPY.increaseLabel('Item B') }),
      ).toBeDisabled()
    })

    it('成功しても、通知は出さない', async () => {
      const user = userEvent.setup()
      givenCart([A])
      await renderCart()

      await user.click(
        getRow('Item A').getByRole('button', { name: CART_COPY.increaseLabel('Item A') }),
      )

      expect(getToastStatus()).toBeEmptyDOMElement()
    })

    it('価格・名前・画像は、変わらない', async () => {
      const user = userEvent.setup()
      givenCart([A])
      await renderCart()

      await user.click(
        getRow('Item A').getByRole('button', { name: CART_COPY.increaseLabel('Item A') }),
      )

      expect(readSavedCart()[0]).toEqual({ ...A, quantity: 3 })
    })

    it('容量がいっぱいのとき、エラーを通知し、表示も保存も変わらない', async () => {
      const user = userEvent.setup()
      givenCart([A])
      await renderCart()
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError')
      })

      await user.click(
        getRow('Item A').getByRole('button', { name: CART_COPY.increaseLabel('Item A') }),
      )

      expect(screen.getByRole('alert')).toHaveTextContent(CART_COPY.changeFailedQuota)
      expect(getRow('Item A').getByText('小計 \u00A53,000')).toBeInTheDocument()
      vi.restoreAllMocks()
      expect(readSavedCart()[0].quantity).toBe(2)
    })

    it('通知が届く前の、他のタブの変更を消さない', async () => {
      const user = userEvent.setup()
      givenCart([A])
      await renderCart()
      givenCart([A, line(3, 'Item C', 500, 1)])

      await user.click(
        getRow('Item A').getByRole('button', { name: CART_COPY.increaseLabel('Item A') }),
      )

      expect(readSavedCart().map((item) => [item.productId, item.quantity])).toEqual([
        [1, 3],
        [3, 1],
      ])
    })
  })

  describe('削除', () => {
    it('行が消え、合計・点数・バッジ・保存が更新され、通知が出る', async () => {
      const user = userEvent.setup()
      givenCart([A, B])
      await renderCart()

      await user.click(
        getRow('Item A').getByRole('button', { name: CART_COPY.removeLabel('Item A') }),
      )

      expect(screen.queryByRole('heading', { level: 2, name: 'Item A' })).not.toBeInTheDocument()
      const values = getSummary().getAllByRole('definition')
      expect(values[0]).toHaveTextContent('2点')
      expect(values[1]).toHaveTextContent('\u00A51,600')
      expect(getCartLink()).toHaveAccessibleName(/\(2点\)/)
      expect(readSavedCart().map((item) => item.productId)).toEqual([2])
      expect(getToastStatus()).toHaveTextContent(CART_COPY.removed('Item A'))
    })

    it('押した「削除」は消えるので、フォーカスは、見出しに移る', async () => {
      const user = userEvent.setup()
      givenCart([A, B])
      await renderCart()

      await user.click(
        getRow('Item A').getByRole('button', { name: CART_COPY.removeLabel('Item A') }),
      )

      expect(screen.getByRole('heading', { level: 1, name: CART_COPY.title })).toHaveFocus()
    })

    it('最後の1つを削除すると、空のカートの表示になる', async () => {
      const user = userEvent.setup()
      givenCart([A])
      await renderCart()

      await user.click(
        getRow('Item A').getByRole('button', { name: CART_COPY.removeLabel('Item A') }),
      )

      expect(screen.getByText(CART_COPY.emptyMessage)).toBeInTheDocument()
      expect(
        screen.queryByRole('region', { name: CART_COPY.summaryHeading }),
      ).not.toBeInTheDocument()
      expect(readSavedCart()).toEqual([])
    })

    it('削除に失敗したら、エラーを通知し、行は残る', async () => {
      const user = userEvent.setup()
      givenCart([A])
      await renderCart()
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError')
      })

      await user.click(
        getRow('Item A').getByRole('button', { name: CART_COPY.removeLabel('Item A') }),
      )

      expect(screen.getByRole('alert')).toHaveTextContent(CART_COPY.removeFailedQuota)
      expect(screen.getByRole('heading', { level: 2, name: 'Item A' })).toBeInTheDocument()
    })
  })

  describe('空のカート', () => {
    it('牛と「カートは空です」と「お買い物へ」を表示し、点数・合計の領域は出さない', async () => {
      givenCart([])
      await renderCart()

      expect(screen.getByRole('img', { name: COW_ALT.front })).toBeInTheDocument()
      expect(screen.getByText(CART_COPY.emptyMessage)).toBeInTheDocument()
      expect(
        screen.queryByRole('region', { name: CART_COPY.summaryHeading }),
      ).not.toBeInTheDocument()
      expect(getCartLink()).toHaveAccessibleName('カート')
    })

    it('「お買い物へ」を押すと、/shop へ移る', async () => {
      const user = userEvent.setup()
      givenCart([])
      const { router } = await renderCart()

      await user.click(screen.getByRole('link', { name: CART_COPY.goShopping }))

      expect(await screen.findByRole('heading', { level: 1, name: 'お買い物' })).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/shop')
    })
  })

  describe('他のタブの変更', () => {
    it('他のタブでカートが変わると、行も合計も、自動で更新される', async () => {
      givenCart([A])
      await renderCart()

      act(() => {
        otherTab.writeAndNotify(NAME, {
          ...createInitialAppData(),
          card: SAMPLE_CARD,
          cart: [A, B],
        })
      })

      expect(screen.getByRole('heading', { level: 2, name: 'Item B' })).toBeInTheDocument()
      expect(getSummary().getAllByRole('definition')[1]).toHaveTextContent('\u00A54,600')
    })

    it('他のタブでカートが空になると、空のカートの表示になる', async () => {
      givenCart([A])
      await renderCart()

      act(() => {
        otherTab.writeAndNotify(NAME, { ...createInitialAppData(), card: SAMPLE_CARD, cart: [] })
      })

      expect(screen.getByText(CART_COPY.emptyMessage)).toBeInTheDocument()
    })
  })
})
