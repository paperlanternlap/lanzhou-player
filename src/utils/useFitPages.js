import { useCallback, useState } from 'react'

function fit(heights, room) {
  const sizes = []
  let used = 0
  heights.forEach((height) => {
    if (sizes.length && used + height <= room) { sizes[sizes.length - 1] += 1; used += height }
    else { sizes.push(1); used = height }
  })
  return sizes
}

// แบ่งหน้าตามความสูงจริงของกล่อง แต่ละหน้าใส่เท่าที่พอดี จะได้ไม่ต้องเลื่อน
// measureRef ติดกับสำเนารายการที่ซ่อนไว้ ซึ่งต้องอยู่ในกล่องที่สูงคงที่
export function useFitPages(list, enabled, fallbackSize) {
  const [page, setPage] = useState(1)
  const [sizes, setSizes] = useState([])

  const measureRef = useCallback((node) => {
    if (!node) return undefined
    const panel = node.closest('.pv-panel')
    const measure = () => {
      const heights = [...node.children].map((child) => child.getBoundingClientRect().height)
      const next = fit(heights, panel.clientHeight)
      setSizes((current) => (current.join() === next.join() ? current : next))
    }
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    observer.observe(panel)
    return () => observer.disconnect()
  }, [])

  const pages = []
  let start = 0
  for (let index = 0; start < list.length; index += 1) {
    const size = (enabled && sizes[index]) || fallbackSize
    pages.push(list.slice(start, start + size))
    start += size
  }
  const total = Math.max(1, pages.length)
  const current = Math.min(page, total)
  const paged = {
    items: pages[current - 1] || [],
    page: current,
    total,
    multi: total > 1,
    go: (next) => setPage(Math.max(1, Math.min(total, next))),
  }
  return [paged, measureRef]
}
