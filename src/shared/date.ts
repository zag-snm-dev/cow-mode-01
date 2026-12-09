const formatters = new Map<string, Intl.DateTimeFormat>()

function getFormatter(timeZone: string | undefined): Intl.DateTimeFormat {
  const key = timeZone ?? ''
  let formatter = formatters.get(key)
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat('ja-JP', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      // 0時を「24:00」ではなく「00:00」と表示する(hour12: false だと、環境によって 24 になる)
      hourCycle: 'h23',
    })
    formatters.set(key, formatter)
  }
  return formatter
}

/**
 * 日時を「2026/11/06 14:30」の形にする。
 * timeZone を省くと、実行している環境(ブラウザ)の時間帯。テストでは、時間帯を指定して、環境に左右されないようにする
 */
export function formatDateTime(timestamp: number, timeZone?: string): string {
  const parts = Object.fromEntries(
    getFormatter(timeZone)
      .formatToParts(timestamp)
      .map((part) => [part.type, part.value]),
  )
  return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}`
}
