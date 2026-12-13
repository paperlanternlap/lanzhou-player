import { lazy } from 'react'

/** โหลดหน้าต่างหรือหน้าเมื่อใช้ ถ้าเน็ตสะดุดลองใหม่หนึ่งครั้งก่อนปล่อยให้ ErrorBoundary รับช่วง */
export function lazyLoad(load) {
  return lazy(() => load().catch(async () => {
    await new Promise((resolve) => setTimeout(resolve, 800))
    return load()
  }))
}
