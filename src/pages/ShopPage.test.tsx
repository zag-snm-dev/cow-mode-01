import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CART_COPY } from '@/features/cart/content'
import { PRODUCTS_COPY } from '@/features/products/content'
import { LAYOUT_COPY } from '@/shared/components/layoutCopy'
import { createInitialAppData, type CartItem } from '@/shared/storage/schema'
import { PRODUCTS, SAMPLE_CARD } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { renderApp } from '@/test/renderApp'

const NAME = 'app:main'
const FIRST = PRODUCTS[0]
const SECOND = PRODUCTS[1]

function givenCard(cart: CartItem[] = []) {
  otherTab.write(NAME, { ...createInitialAppData(), card: SAMPLE_CARD, cart })
}

function readSavedCart(): CartItem[] {
  return JSON.parse(localStorage.getItem(NAME) ?? 'null').cart
}

function getAddButton(product: { title: string }) {
  return screen.getByRole('button', { name: PRODUCTS_COPY.addToCartLabel(product.title) })
}

function getToastStatus() {
  return screen.getByRole('status', { name: LAYOUT_COPY.toast })
}

function getCartLink() {
  return within(screen.getByRole('navigation', { name: LAYOUT_COPY.mainNav })).getByRole('link', {
    name: /^カート/,
  })
}

async function renderShop() {
  const rendered = renderApp('/shop')
  await screen.findAllByRole('article')
  return rendered
}

describe('ShopPage', () => {
  describe('表示', () => {
    it('見出しと、商品5件と、「もっと見る」を表示する', async () => {
      givenCard()
      renderApp('/shop')

      expect(await screen.findByRole('heading', { level: 1, name: 'お買い物' })).toBeInTheDocument()
      expect(await screen.findAllByRole('article')).toHaveLength(5)
      expect(screen.getByRole('button', { name: PRODUCTS_COPY.more })).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { level: 2, name: PRODUCTS_COPY.heading }),
      ).toBeInTheDocument()
    })

    it('商品は、円で表示する(ドルは出さない)', async () => {
      givenCard()
      const { container } = renderApp('/shop')
      await screen.findAllByRole('article')

      expect(container).not.toHaveTextContent('$')
      expect(screen.getByText('\u00A51,649')).toBeInTheDocument()
    })

    it('「カートに追加」を押せる', async () => {
      givenCard()
      await renderShop()

      expect(getAddButton(FIRST)).toBeEnabled()
    })
  })

  describe('カートに追加', () => {
    it('押すと、通知が出て、カートに保存され、バッジが増える(ページは移らない)', async () => {
      const user = userEvent.setup()
      givenCard()
      const { router } = await renderShop()

      await user.click(getAddButton(FIRST))

      expect(getToastStatus()).toHaveTextContent(CART_COPY.added)
      expect(readSavedCart()).toEqual([
        {
          productId: FIRST.id,
          name: FIRST.title,
          priceYen: 1649,
          quantity: 1,
          imageUrl: FIRST.thumbnail,
        },
      ])
      expect(getCartLink()).toHaveAccessibleName(/\(1点\)/)
      expect(router.state.location.pathname).toBe('/shop')
    })

    it('同じ商品をもう一度押すと、行は増えず、数量が増える', async () => {
      const user = userEvent.setup()
      givenCard()
      await renderShop()

      await user.click(getAddButton(FIRST))
      await user.click(getAddButton(FIRST))

      expect(readSavedCart()).toHaveLength(1)
      expect(readSavedCart()[0].quantity).toBe(2)
      expect(getCartLink()).toHaveAccessibleName(/\(2点\)/)
    })

    it('別の商品を足すと、行が増え、バッジは数量の合計になる', async () => {
      const user = userEvent.setup()
      givenCard()
      await renderShop()

      await user.click(getAddButton(FIRST))
      await user.click(getAddButton(FIRST))
      await user.click(getAddButton(SECOND))

      expect(readSavedCart().map((item) => item.productId)).toEqual([FIRST.id, SECOND.id])
      expect(getCartLink()).toHaveAccessibleName(/\(3点\)/)
    })

    it('すでに入っている商品の価格は、最初のまま', async () => {
      const user = userEvent.setup()
      givenCard([
        {
          productId: FIRST.id,
          name: FIRST.title,
          priceYen: 100,
          quantity: 1,
          imageUrl: FIRST.thumbnail,
        },
      ])
      await renderShop()

      await user.click(getAddButton(FIRST))

      expect(readSavedCart()[0]).toMatchObject({ priceYen: 100, quantity: 2 })
    })

    it('99個を超えるときは、99のままで、「1商品あたり99個までです」を出す', async () => {
      const user = userEvent.setup()
      givenCard([
        {
          productId: FIRST.id,
          name: FIRST.title,
          priceYen: 100,
          quantity: 99,
          imageUrl: FIRST.thumbnail,
        },
      ])
      await renderShop()

      await user.click(getAddButton(FIRST))

      expect(getToastStatus()).toHaveTextContent(CART_COPY.limited)
      expect(readSavedCart()[0].quantity).toBe(99)
    })

    it('別のタブで、通知が届く前にカートが変わっていても、その変更を消さない', async () => {
      const user = userEvent.setup()
      givenCard()
      await renderShop()
      otherTab.write(NAME, {
        ...createInitialAppData(),
        card: SAMPLE_CARD,
        cart: [
          {
            productId: 999,
            name: '別のタブの商品',
            priceYen: 500,
            quantity: 1,
            imageUrl: 'https://cdn.dummyjson.com/999.webp',
          },
        ],
      })

      await user.click(getAddButton(FIRST))

      expect(readSavedCart().map((item) => item.productId)).toEqual([999, FIRST.id])
    })

    it('容量がいっぱいのとき、エラーの通知を出し、カートは変わらない', async () => {
      const user = userEvent.setup()
      givenCard()
      await renderShop()
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError')
      })

      await user.click(getAddButton(FIRST))

      expect(screen.getByRole('alert')).toHaveTextContent(CART_COPY.addFailedQuota)
      expect(getCartLink()).toHaveAccessibleName('カート')
      vi.restoreAllMocks()
      expect(readSavedCart()).toEqual([])
    })
  })
})
