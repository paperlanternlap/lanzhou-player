import { useSyncExternalStore } from 'react'

const QUERY = '(min-width: 1000px)'
const subscribe = (callback) => {
  const list = window.matchMedia(QUERY)
  list.addEventListener('change', callback)
  return () => list.removeEventListener('change', callback)
}

// จอคอมที่จัดหน้าตำหนักเป็น 3 คอลัมน์
export function useWide() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false)
}
