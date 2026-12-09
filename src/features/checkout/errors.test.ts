import { StorageQuotaError } from '@/shared/storage/errors'
import {
  CHECKOUT_ERROR_MESSAGES,
  CheckoutError,
  checkoutErrorMessage,
  toCheckoutError,
  type CheckoutErrorCode,
} from './errors'

const CODES: CheckoutErrorCode[] = ['no-card', 'empty-cart', 'quota', 'unknown']

describe('CheckoutError', () => {
  it.each(CODES)('%s は、code と、その種類の文言を持つ', (code) => {
    const error = new CheckoutError(code)

    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('CheckoutError')
    expect(error.code).toBe(code)
    expect(error.message).toBe(CHECKOUT_ERROR_MESSAGES[code])
  })

  it('原因(cause)を残せる', () => {
    const cause = new Error('原因')

    expect(new CheckoutError('unknown', { cause }).cause).toBe(cause)
  })

  it('文言は、種類ごとに違い、空ではない', () => {
    const messages = CODES.map((code) => CHECKOUT_ERROR_MESSAGES[code])

    expect(new Set(messages).size).toBe(4)
    for (const message of messages) {
      expect(message).not.toBe('')
    }
  })

  it('容量超過と想定外の文言は、カートが残っていることを伝える', () => {
    expect(CHECKOUT_ERROR_MESSAGES.quota).toContain('カートはそのまま')
    expect(CHECKOUT_ERROR_MESSAGES.unknown).toContain('カートはそのまま')
  })
})

describe('toCheckoutError', () => {
  it('CheckoutError は、そのまま返す', () => {
    const error = new CheckoutError('no-card')

    expect(toCheckoutError(error)).toBe(error)
  })

  it('StorageQuotaError は、quota にする(原因を残す)', () => {
    const cause = new StorageQuotaError()

    const error = toCheckoutError(cause)

    expect(error.code).toBe('quota')
    expect(error.cause).toBe(cause)
  })

  it('それ以外のエラーは、unknown にする(原因を残す)', () => {
    const cause = new Error('boom')

    const error = toCheckoutError(cause)

    expect(error.code).toBe('unknown')
    expect(error.cause).toBe(cause)
  })

  it('エラーではない値(文字列など)も、unknown にする', () => {
    expect(toCheckoutError('失敗').code).toBe('unknown')
    expect(toCheckoutError(undefined).code).toBe('unknown')
  })
})

describe('checkoutErrorMessage', () => {
  it('失敗に合った文言を選ぶ', () => {
    expect(checkoutErrorMessage(new CheckoutError('empty-cart'))).toBe(
      CHECKOUT_ERROR_MESSAGES['empty-cart'],
    )
    expect(checkoutErrorMessage(new StorageQuotaError())).toBe(CHECKOUT_ERROR_MESSAGES.quota)
    expect(checkoutErrorMessage(new Error('boom'))).toBe(CHECKOUT_ERROR_MESSAGES.unknown)
  })
})
