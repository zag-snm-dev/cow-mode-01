import type { StorageName, StorageValue } from '@/shared/storage/schema'

// 「別のタブ」の書き込みを再現する補助。
// 同じタブの localStorage への書き込みでは storage イベントが起きないので、
// 「書き込み済みだが、通知がまだ届いていない」状態と、「通知が届いた」状態を、別々に作れる

/** 別のタブが書き込んだ状態にする(通知はまだ届かない) */
function write<N extends StorageName>(name: N, value: StorageValue<N>): void {
  localStorage.setItem(name, JSON.stringify(value))
}

/** 別のタブが、検証に通らない文字列を書き込んだ状態にする */
function writeRaw(name: StorageName, raw: string): void {
  localStorage.setItem(name, raw)
}

/** 別のタブが、データを消した状態にする(通知はまだ届かない) */
function remove(name: StorageName): void {
  localStorage.removeItem(name)
}

/** 通知(storage イベント)が届いた状態にする。key が null は、全消去 */
function notify(key: string | null): void {
  window.dispatchEvent(
    new StorageEvent('storage', {
      key,
      newValue: key === null ? null : localStorage.getItem(key),
      storageArea: localStorage,
    }),
  )
}

/** 書き込みと、通知の到着を、続けて再現する */
function writeAndNotify<N extends StorageName>(name: N, value: StorageValue<N>): void {
  write(name, value)
  notify(name)
}

export const otherTab = { write, writeRaw, remove, notify, writeAndNotify }
