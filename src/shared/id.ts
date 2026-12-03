const HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'))

/**
 * UUID(v4)を作る。
 * crypto.randomUUID は、http の端末などで使えないため、
 * 使えるときだけ使い、そうでなければ getRandomValues で作る
 */
export function generateId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40 // バージョン 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // バリアント

  const h = Array.from(bytes, (byte) => HEX[byte])
  return [
    h.slice(0, 4).join(''),
    h.slice(4, 6).join(''),
    h.slice(6, 8).join(''),
    h.slice(8, 10).join(''),
    h.slice(10, 16).join(''),
  ].join('-')
}
