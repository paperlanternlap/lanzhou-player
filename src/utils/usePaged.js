import { useState } from 'react'

export function usePaged(list, size) {
  const [page, setPage] = useState(1)
  const total = Math.max(1, Math.ceil(list.length / size))
  const current = Math.min(page, total)
  return {
    items: list.slice((current - 1) * size, current * size),
    page: current,
    total,
    multi: total > 1,
    go: (next) => setPage(Math.max(1, Math.min(total, next))),
  }
}
