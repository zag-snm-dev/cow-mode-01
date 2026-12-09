import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { PRODUCTS } from '@/test/fixtures'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/renderWithProviders'
import { PRODUCTS_URL } from '../api'
import { PRODUCTS_COPY } from '../content'
import { ProductSection } from './ProductSection'

function findCards() {
  return screen.findAllByRole('article')
}

function getMoreButton() {
  return screen.getByRole('button', { name: PRODUCTS_COPY.more })
}

describe('ProductSection', () => {
  describe('読み込み中', () => {
    it('動きのない枠(スケルトン)と、読み上げ用の「読み込み中」を出す', async () => {
      const { container } = renderWithProviders(<ProductSection />)

      expect(screen.getByRole('status')).toHaveTextContent(PRODUCTS_COPY.loading)
      expect(container.querySelectorAll('ul[aria-hidden="true"] > li')).toHaveLength(5)
      expect(screen.getByRole('region', { name: PRODUCTS_COPY.heading })).toHaveAttribute(
        'aria-busy',
        'true',
      )
      expect(screen.queryByRole('article')).not.toBeInTheDocument()

      await findCards()
    })

    it('終わると、枠は消え、商品が出る', async () => {
      const { container } = renderWithProviders(<ProductSection />)

      await findCards()

      expect(container.querySelector('ul[aria-hidden="true"]')).not.toBeInTheDocument()
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      expect(screen.getByRole('region', { name: PRODUCTS_COPY.heading })).toHaveAttribute(
        'aria-busy',
        'false',
      )
    })
  })

  describe('一覧と追加読み込み', () => {
    it('はじめは 5件を並べ、「もっと見る」を出す', async () => {
      renderWithProviders(<ProductSection />)

      const cards = await findCards()

      expect(cards).toHaveLength(5)
      expect(
        within(cards[0]).getByRole('heading', { level: 3, name: PRODUCTS[0].title }),
      ).toBeInTheDocument()
      expect(getMoreButton()).toBeInTheDocument()
    })

    it('「もっと見る」で、5件ずつ足し、全件(12件)になったら、ボタンを消す', async () => {
      const user = userEvent.setup()
      renderWithProviders(<ProductSection />)
      await findCards()

      await user.click(getMoreButton())
      await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(10))
      expect(getMoreButton()).toBeInTheDocument()

      await user.click(getMoreButton())
      await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(12))
      expect(screen.queryByRole('button', { name: PRODUCTS_COPY.more })).not.toBeInTheDocument()
    })

    it('足したあとも、最初の商品は、そのまま残る(順番どおり)', async () => {
      const user = userEvent.setup()
      renderWithProviders(<ProductSection />)
      await findCards()

      await user.click(getMoreButton())

      await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(10))
      const titles = screen
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent)
      expect(titles).toEqual(PRODUCTS.slice(0, 10).map((product) => product.title))
    })

    it('追加の読み込み中は、表示が「読み込み中…」になり、押し直しても、取得は増えない', async () => {
      const user = userEvent.setup()
      renderWithProviders(<ProductSection />)
      await findCards()
      let secondPageRequests = 0
      server.use(
        http.get(PRODUCTS_URL, async ({ request }) => {
          if (new URL(request.url).searchParams.get('skip') === '5') {
            secondPageRequests++
            await delay('infinite')
          }
        }),
      )

      await user.click(getMoreButton())
      const loading = await screen.findByRole('button', { name: PRODUCTS_COPY.loadingMore })
      await user.click(loading)

      expect(loading).toHaveAttribute('aria-disabled', 'true')
      expect(screen.getByRole('status')).toHaveTextContent(PRODUCTS_COPY.loadingMoreStatus)
      expect(screen.getAllByRole('article')).toHaveLength(5)
      expect(secondPageRequests).toBe(1)
    })
  })

  describe('最初の取得の失敗', () => {
    it('エラーと再試行ボタンを出し、商品も「もっと見る」も出さない', async () => {
      server.use(http.get(PRODUCTS_URL, () => HttpResponse.json({}, { status: 500 })))
      renderWithProviders(<ProductSection />)

      const alert = await screen.findByRole('alert')

      expect(alert).toHaveTextContent(PRODUCTS_COPY.loadError)
      expect(within(alert).getByRole('button', { name: PRODUCTS_COPY.retry })).toBeInTheDocument()
      expect(screen.queryByRole('article')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: PRODUCTS_COPY.more })).not.toBeInTheDocument()
    })

    it('再試行で取り直せたら、商品が出て、エラーは消える', async () => {
      const user = userEvent.setup()
      server.use(
        http.get(PRODUCTS_URL, () => HttpResponse.json({}, { status: 500 }), { once: true }),
      )
      renderWithProviders(<ProductSection />)
      await screen.findByRole('alert')

      await user.click(screen.getByRole('button', { name: PRODUCTS_COPY.retry }))

      expect(await findCards()).toHaveLength(5)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('応答の形が想定と違うときも、同じエラーを出す(画像が https ではない)', async () => {
      const broken = { ...PRODUCTS[0], thumbnail: 'http://cdn.dummyjson.com/a.webp' }
      server.use(
        http.get(PRODUCTS_URL, () =>
          HttpResponse.json({ products: [broken], total: 1, skip: 0, limit: 5 }),
        ),
      )
      renderWithProviders(<ProductSection />)

      expect(await screen.findByRole('alert')).toHaveTextContent(PRODUCTS_COPY.loadError)
      expect(screen.queryByRole('article')).not.toBeInTheDocument()
    })

    it('通信エラーのときも、同じエラーを出す', async () => {
      server.use(http.get(PRODUCTS_URL, () => HttpResponse.error()))
      renderWithProviders(<ProductSection />)

      expect(await screen.findByRole('alert')).toHaveTextContent(PRODUCTS_COPY.loadError)
    })
  })

  describe('続きの取得の失敗', () => {
    it('表示済みの商品は残し、メッセージを足す。「もっと見る」で、もう一度取れる', async () => {
      const user = userEvent.setup()
      renderWithProviders(<ProductSection />)
      await findCards()
      let failSecondPage = true
      server.use(
        http.get(PRODUCTS_URL, ({ request }) => {
          const skip = new URL(request.url).searchParams.get('skip')
          if (failSecondPage && skip === '5') return HttpResponse.json({}, { status: 500 })
          // それ以外は、既定のハンドラに任せる
        }),
      )

      await user.click(getMoreButton())

      expect(await screen.findByRole('alert')).toHaveTextContent(PRODUCTS_COPY.moreError)
      expect(screen.getAllByRole('article')).toHaveLength(5)
      expect(getMoreButton()).toBeInTheDocument()

      failSecondPage = false
      await user.click(getMoreButton())

      await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(10))
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('最初の取得のエラー(全面のエラー)とは、別の表示になる(再試行ボタンを出さない)', async () => {
      const user = userEvent.setup()
      renderWithProviders(<ProductSection />)
      await findCards()
      server.use(
        http.get(PRODUCTS_URL, ({ request }) => {
          if (new URL(request.url).searchParams.get('skip') === '5') {
            return HttpResponse.json({}, { status: 500 })
          }
        }),
      )

      await user.click(getMoreButton())
      await screen.findByRole('alert')

      expect(screen.queryByRole('button', { name: PRODUCTS_COPY.retry })).not.toBeInTheDocument()
      expect(screen.queryByText(PRODUCTS_COPY.loadError)).not.toBeInTheDocument()
    })
  })

  describe('カートに追加', () => {
    it('onAdd があれば、押した商品を渡す', async () => {
      const user = userEvent.setup()
      const onAdd = vi.fn()
      renderWithProviders(<ProductSection onAdd={onAdd} />)
      await findCards()

      await user.click(
        screen.getByRole('button', { name: PRODUCTS_COPY.addToCartLabel(PRODUCTS[1].title) }),
      )

      expect(onAdd).toHaveBeenCalledTimes(1)
      expect(onAdd).toHaveBeenCalledWith(PRODUCTS[1])
    })

    it('onAdd がなければ、すべての「カートに追加」が押せない', async () => {
      renderWithProviders(<ProductSection />)
      await findCards()

      const buttons = screen.getAllByRole('button', { name: /をカートに追加$/ })
      expect(buttons).toHaveLength(5)
      for (const button of buttons) {
        expect(button).toBeDisabled()
      }
    })
  })
})
