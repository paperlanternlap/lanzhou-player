export default function Pager({ paged }) {
  if (!paged.items?.length) return null
  return (
    <div className="pv-pages">
      <button type="button" disabled={paged.page === 1} onClick={() => paged.go(paged.page - 1)} aria-label="หน้าก่อนหน้า">‹</button>
      <span>{paged.page} / {paged.total}</span>
      <button type="button" disabled={paged.page === paged.total} onClick={() => paged.go(paged.page + 1)} aria-label="หน้าถัดไป">›</button>
    </div>
  )
}
