import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { resetStorageForTests } from '@/shared/storage/storage' // ★
import { server } from './msw/server'

// モックにないリクエストは、黙って通さずエラーにする
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  server.resetHandlers()
  localStorage.clear()
  resetStorageForTests()
})

afterAll(() => server.close())
