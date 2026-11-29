// モックサーバーの起動・リセット・終了と、テスト環境の初期化を自動で行う
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { server } from './msw/server'

// モックにないリクエストは、黙って通さずエラーにする
beforeAll(() => server.listen({ onUnhandledRequest: 'error' } as any))

afterEach(() => {
  cleanup()
  server.resetHandlers()
  localStorage.clear()
})

afterAll(() => server.close())
