const ERROR_HINT = /ขออภัย|ไม่เพียงพอ|ไม่พอ|ไม่สำเร็จ|ไม่ได้|ระงับ|หมดแล้ว|ยังไม่|สูงสุดแล้ว/

export function toast(message, kind) {
  const text = String(message ?? '')
  window.dispatchEvent(new CustomEvent('pv-toast', {
    detail: { id: Date.now() + Math.random(), text, kind: kind || (ERROR_HINT.test(text) ? 'error' : 'ok') },
  }))
}
