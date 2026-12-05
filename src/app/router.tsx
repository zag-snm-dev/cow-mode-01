import type { RouteObject } from 'react-router'
import { CartPage } from '@/pages/CartPage'
import { CompletePage } from '@/pages/CompletePage'
import { MyPage } from '@/pages/MyPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ShopPage } from '@/pages/ShopPage'
import { TopPage } from '@/pages/TopPage'
import { Layout } from '@/shared/components/Layout'
import { HomeRoute, RequireCard, RequireHistory } from './guards'

/** ルート定義。本番(createBrowserRouter)とテスト(createMemoryRouter)で、同じものを使う */
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      {
        path: '/',
        element: (
          <HomeRoute>
            <TopPage />
          </HomeRoute>
        ),
      },
      {
        path: '/shop',
        element: (
          <RequireCard>
            <ShopPage />
          </RequireCard>
        ),
      },
      {
        path: '/cart',
        element: (
          <RequireCard>
            <CartPage />
          </RequireCard>
        ),
      },
      {
        path: '/complete',
        element: (
          <RequireHistory>
            <CompletePage />
          </RequireHistory>
        ),
      },
      // カード未作成でも、飛ばさない(履歴がない表示は、feature/mypage で作る)
      { path: '/mypage', element: <MyPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
