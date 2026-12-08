import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { COMPLETE_COPY } from '@/features/checkout/content'
import { COW_ALT } from '@/shared/constants'
import { createInitialAppData, type CartItem, type Order } from '@/shared/storage/schema'
import { SAMPLE_CARD } from '@/test/fixtures'
import { otherTab } from '@/test/otherTab'
import { renderApp } from '@/test/renderApp'

function line(productId: number, quantity: number, priceYen: number): CartItem {
  return {
    productId,
    name: `商品${productId}`,
    priceYen,
    quantity,
    imageUrl: `https://cdn.dummyjson.com/${productId}.webp`,
  }
}

// 3,800円・3点(2点 + 1点)
const OLD_ORDER: Order = {
  id: '11111111-1111-4111-8111-111111111111',
  paidAt: 1_700_000_000_000,
  items: [line(1, 2, 1500), line(2, 1, 800)],
  totalYen: 3800,
}

// 1,000円・1点
const NEW_ORDER: Order = {
  id: '22222222-2222-4222-8222-222222222222',
  paidAt: 1_700_000_100_000,
  items: [line(3, 1, 1000)],
  totalYen: 1000,
}

function givenHistory(history: Order[]) {
  otherTab.write('app:main', { ...createInitialAppData(), card: SAMPLE_CARD, history })
}

describe('CompletePage', () => {
  it('お辞儀の牛・決済完了のメッセージ・「トップに戻る」を表示する', async () => {
    givenHistory([OLD_ORDER])
    renderApp('/complete')

    expect(
      await screen.findByRole('heading', { level: 1, name: COMPLETE_COPY.heading }),
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: COW_ALT.bow })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: COMPLETE_COPY.back })).toHaveAttribute('href', '/')
  })

  it('直近の決済額と点数を表示する(点数は、数量の合計)', async () => {
    givenHistory([OLD_ORDER])
    renderApp('/complete')

    expect(await screen.findByText('今回の決済額 \u00A53,800(3点)')).toBeInTheDocument()
  })

  it('履歴が複数あるときは、いちばん新しい決済を表示する(並びの順番に関わらず)', async () => {
    givenHistory([NEW_ORDER, OLD_ORDER])
    renderApp('/complete')

    expect(await screen.findByText('今回の決済額 \u00A51,000(1点)')).toBeInTheDocument()
    expect(screen.queryByText(/3,800/)).not.toBeInTheDocument()
  })

  it('タイトルは「決済完了 | COW MODE」', async () => {
    givenHistory([OLD_ORDER])
    renderApp('/complete')
    await screen.findByRole('heading', { level: 1, name: COMPLETE_COPY.heading })

    expect(document.title).toBe('決済完了 | COW MODE')
  })

  it('「トップに戻る」を押すと、カードがあるので、/shop へ移る', async () => {
    const user = userEvent.setup()
    givenHistory([OLD_ORDER])
    const { router } = renderApp('/complete')

    await user.click(await screen.findByRole('link', { name: COMPLETE_COPY.back }))

    expect(await screen.findByRole('heading', { level: 1, name: 'お買い物' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/shop')
  })

  it('履歴がなければ、表示せず、/shop へ飛ばす(門番)', async () => {
    givenHistory([])
    const { router } = renderApp('/complete')

    expect(await screen.findByRole('heading', { level: 1, name: 'お買い物' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/shop')
    expect(screen.queryByText(COMPLETE_COPY.heading)).not.toBeInTheDocument()
  })

  it('他のタブで決済が増えると、表示が自動で、新しい決済に変わる', async () => {
    givenHistory([OLD_ORDER])
    renderApp('/complete')
    await screen.findByText('今回の決済額 \u00A53,800(3点)')

    otherTab.writeAndNotify('app:main', {
      ...createInitialAppData(),
      card: SAMPLE_CARD,
      history: [OLD_ORDER, NEW_ORDER],
    })

    expect(await screen.findByText('今回の決済額 \u00A51,000(1点)')).toBeInTheDocument()
  })
})
