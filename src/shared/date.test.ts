import { formatDateTime } from './date'

// 2026-11-06 05:30 UTC
const T = Date.UTC(2026, 10, 6, 5, 30)

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

describe('formatDateTime', () => {
  describe('時間帯を指定する(環境の時間帯に、左右されない)', () => {
    it('Asia/Tokyo(UTC+9)', () => {
      expect(formatDateTime(T, 'Asia/Tokyo')).toBe('2026/11/06 14:30')
    })

    it('UTC', () => {
      expect(formatDateTime(T, 'UTC')).toBe('2026/11/06 05:30')
    })

    it('America/Los_Angeles(11月は、標準時の UTC-8)で、前の日になる', () => {
      expect(formatDateTime(T, 'America/Los_Angeles')).toBe('2026/11/05 21:30')
    })
  })

  describe('0時', () => {
    it('0時は、「24:00」ではなく「00:00」', () => {
      expect(formatDateTime(Date.UTC(2026, 10, 6, 0, 0), 'UTC')).toBe('2026/11/06 00:00')
    })

    it('東京の0時(UTC の15時)も、「00:00」で、日付は進む', () => {
      expect(formatDateTime(Date.UTC(2026, 10, 6, 15, 0), 'Asia/Tokyo')).toBe('2026/11/07 00:00')
    })

    it('0時台の分も、そのまま', () => {
      expect(formatDateTime(Date.UTC(2026, 10, 6, 0, 5), 'UTC')).toBe('2026/11/06 00:05')
    })

    it('12時と23時59分も、正しい', () => {
      expect(formatDateTime(Date.UTC(2026, 10, 6, 12, 0), 'UTC')).toBe('2026/11/06 12:00')
      expect(formatDateTime(Date.UTC(2026, 10, 6, 23, 59), 'UTC')).toBe('2026/11/06 23:59')
    })
  })

  it('月・日・時・分は、2桁にそろえる', () => {
    expect(formatDateTime(Date.UTC(2026, 0, 2, 3, 4), 'UTC')).toBe('2026/01/02 03:04')
  })

  it('年をまたぐ(東京の元日の0時)', () => {
    expect(formatDateTime(Date.UTC(2026, 11, 31, 15, 0), 'Asia/Tokyo')).toBe('2027/01/01 00:00')
  })

  it('時間帯を省くと、実行している環境の時間帯になる', () => {
    const date = new Date(T)
    const expected = `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`

    expect(formatDateTime(T)).toBe(expected)
  })

  it('同じ時間帯で、何度呼んでも、同じ結果', () => {
    expect(formatDateTime(T, 'Asia/Tokyo')).toBe(formatDateTime(T, 'Asia/Tokyo'))
  })
})
