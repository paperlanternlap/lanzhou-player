import { useCallback, useSyncExternalStore } from 'react'

function useMedia(query) {
  const subscribe = useCallback((callback) => {
    const list = window.matchMedia(query)
    list.addEventListener('change', callback)
    return () => list.removeEventListener('change', callback)
  }, [query])
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}

// จอคอมที่จัดหน้าตำหนักเป็น 3 คอลัมน์
export function useWide() {
  return useMedia('(min-width: 1000px)')
}

// จอคอมที่สูงพอให้กล่องผลสำรวจแสดงได้หน้าละสองเรื่อง
export function useTall() {
  return useMedia('(min-height: 901px)')
}
