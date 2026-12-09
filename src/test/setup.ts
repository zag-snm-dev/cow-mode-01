import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { resetStorageForTests } from '@/shared/storage/storage'
import { resetToastsForTests } from '@/shared/toast/toastStore'
import { server } from './msw/server'

// ★ jsdom には <dialog> の開閉がないので、最小限の代わりを足す(あれば、そのまま使う)
HTMLDialogElement.prototype.show ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '')
}
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '')
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement, returnValue?: string) {
  if (!this.hasAttribute('open')) return
  this.removeAttribute('open')
  if (returnValue !== undefined) this.returnValue = returnValue
  this.dispatchEvent(new Event('close'))
}

// モックにないリクエストは、黙って通さずエラーにする
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  server.resetHandlers()
  localStorage.clear()
  resetStorageForTests()
  resetToastsForTests()
})

afterAll(() => server.close())
